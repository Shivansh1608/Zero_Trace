import { parseCommand } from '../commandParser';
import { getFileDefinition, isNodeAccessible, resolveNodeByQuery } from '../networkGenerator';
import { computeEffectiveDeckStats, getAllShopItems } from '../toolUtils';
import type {
  MissionDefinition,
  ObjectiveType,
  PlayerProfile,
  PuzzleSession,
  RuntimeNetwork,
  RuntimeNode,
  TerminalLine,
  TerminalTone,
} from '../../types/game';

export interface CommandActions {
  appendLines: (lines: Array<{ text: string; tone?: TerminalTone }>) => void;
  clearTerminal: () => void;
  setTerminalCwd: (cwd: '~' | 'downloads' | 'remote') => void;
  setNetworkState: (network: RuntimeNetwork) => void;
  setTraceSpike: (baseSpike: number) => void;
  applyTraceDrop: (amount: number) => void;
  addDownloadedFile: (fileId: string) => void;
  markFileDecrypted: (fileId: string) => void;
  openPuzzle: (puzzle: PuzzleSession) => void;
  recordObjectiveEvent: (type: ObjectiveType, ref: { nodeId?: string; fileId?: string }) => void;
  unlockAchievement: (id: string) => void;
  playSound: (kind: 'key' | 'success' | 'error' | 'scan' | 'alarm') => void;
}

export interface CommandContext {
  player: PlayerProfile;
  traceLevel: number;
  cwd: '~' | 'downloads' | 'remote';
  activeMission: MissionDefinition | null;
  network: RuntimeNetwork | null;
  downloadedFileIds: string[];
  decryptedFileIds: string[];
}

export function formatLine(text: string, tone: TerminalTone = 'default'): TerminalLine {
  return {
    id: `term-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    text,
    tone,
  };
}

export function executeTerminalCommand(
  rawInput: string,
  ctx: CommandContext,
  actions: CommandActions
): void {
  const parsed = parseCommand(rawInput);
  if (!parsed.valid) return;

  const { command, args } = parsed;
  const stats = computeEffectiveDeckStats(ctx.player.ownedItemIds);

  const requireActiveNetwork = (): RuntimeNetwork | null => {
    if (!ctx.network) {
      actions.appendLines([
        {
          text: '[!] No active target network. Accept a contract in [CONTRACTS] first.',
          tone: 'warn',
        },
      ]);
      actions.playSound('error');
      return null;
    }
    return ctx.network;
  };

  const getTargetNode = (net: RuntimeNetwork, arg?: string): RuntimeNode | null => {
    if (arg) {
      const resolved = resolveNodeByQuery(net, arg);
      if (!resolved) {
        actions.appendLines([
          { text: `[!] Node "${arg}" not found. Run 'scan' to list nodes.`, tone: 'error' },
        ]);
        actions.playSound('error');
        return null;
      }
      return resolved;
    }
    if (net.connectedNodeId && net.nodes[net.connectedNodeId]) {
      return net.nodes[net.connectedNodeId]!;
    }
    if (net.selectedNodeId && net.nodes[net.selectedNodeId]) {
      return net.nodes[net.selectedNodeId]!;
    }
    actions.appendLines([
      { text: '[!] Specify a target node (name or IP) or select one on NetMap.', tone: 'warn' },
    ]);
    actions.playSound('error');
    return null;
  };

  switch (command) {
    case 'clear': {
      actions.clearTerminal();
      return;
    }

    case 'help': {
      actions.appendLines([
        { text: 'ZERO_OS SHELL // AVAILABLE COMMANDS', tone: 'accent' },
        { text: '  help                 Show this command reference', tone: 'default' },
        { text: '  whoami / status      Show operator profile, deck tier & trace', tone: 'default' },
        { text: '  tools                List installed hacking tools & clearance', tone: 'default' },
        { text: '  scan                 Discover nodes in the active target network', tone: 'default' },
        { text: '  probe <node>         Inspect ports, security tier, firewall & files', tone: 'default' },
        { text: '  bypass <node>        Launch Firewall Bypass challenge on a node', tone: 'default' },
        { text: '  crack <node>         Launch Password Cracker puzzle on a node', tone: 'default' },
        { text: '  connect <node>       Open shell link to a compromised/open node', tone: 'default' },
        { text: '  disconnect           Close current node link (stops trace buildup)', tone: 'default' },
        { text: '  ls / cd / cat        Browse & read local or remote node files', tone: 'default' },
        { text: '  download <file>      Exfiltrate a file from the connected node', tone: 'default' },
        { text: '  decrypt <file>       Launch cipher puzzle on a downloaded .enc file', tone: 'default' },
        { text: '  cleanlogs [node]     Erase audit trail & reduce trace (needs Log Cleaner)', tone: 'default' },
        { text: '  clear                Clear terminal output', tone: 'default' },
      ]);
      return;
    }

    case 'whoami': {
      actions.appendLines([
        {
          text: `OPERATOR: ${ctx.player.handle} | LVL ${ctx.player.level} (${ctx.player.xp} XP) | CREDITS: ₵${ctx.player.credits} | HEAT: ${ctx.player.heat}`,
          tone: 'accent',
        },
        { text: `SPOOFED RELAY IP: ${ctx.player.spoofedIp}`, tone: 'info' },
      ]);
      return;
    }

    case 'status': {
      const netName = ctx.network ? ctx.network.definition.name : 'OFFLINE';
      const conn =
        ctx.network?.connectedNodeId && ctx.network.nodes[ctx.network.connectedNodeId]
          ? `${ctx.network.nodes[ctx.network.connectedNodeId]!.name} (${ctx.network.nodes[ctx.network.connectedNodeId]!.ip})`
          : 'NONE';
      actions.appendLines([
        { text: '--- SYSTEM STATUS ---', tone: 'accent' },
        { text: `Active Contract : ${ctx.activeMission?.title ?? 'None'}`, tone: 'default' },
        { text: `Target Network  : ${netName}`, tone: 'default' },
        { text: `Connected Node  : ${conn}`, tone: 'default' },
        {
          text: `Global Trace    : ${ctx.traceLevel.toFixed(1)}%`,
          tone: ctx.traceLevel >= 75 ? 'error' : ctx.traceLevel >= 40 ? 'warn' : 'success',
        },
        {
          text: `Clearance Tiers : SCAN=${stats.scanTier} | CRACK=${stats.crackTier} | BYPASS=${stats.bypassTier}`,
          tone: 'info',
        },
      ]);
      return;
    }

    case 'tools': {
      const owned = getAllShopItems().filter((i) => ctx.player.ownedItemIds.includes(i.id));
      actions.appendLines([{ text: '--- INSTALLED CYBERDECK MODULES ---', tone: 'accent' }]);
      owned.forEach((item) => {
        actions.appendLines([
          {
            text: `  [${item.category.toUpperCase()} T${item.tier}] ${item.name} — ${item.description}`,
            tone: item.category === 'software' ? 'info' : 'default',
          },
        ]);
      });
      return;
    }

    case 'scan': {
      const net = requireActiveNetwork();
      if (!net) return;

      const updatedNodes = { ...net.nodes };
      const lines: Array<{ text: string; tone?: TerminalTone }> = [
        { text: `[*] Scanning ${net.definition.name} (${net.definition.organization})...`, tone: 'info' },
      ];

      Object.values(updatedNodes).forEach((node) => {
        if (node.status === 'unknown') {
          updatedNodes[node.id] = {
            ...node,
            status: node.securityLevel <= stats.scanTier ? 'scanned' : 'locked',
          };
        } else if (node.status === 'locked' && node.securityLevel <= stats.scanTier) {
          updatedNodes[node.id] = { ...node, status: 'scanned' };
        }
        const curr = updatedNodes[node.id]!;
        const secWarning = curr.securityLevel > stats.scanTier ? ' [SCANNER UPGRADE REQ]' : '';
        lines.push({
          text: `  ${curr.ip.padEnd(13)} ${curr.name.padEnd(23)} [${curr.type.toUpperCase().padEnd(11)}] SEC:${curr.securityLevel} STATUS:${curr.status.toUpperCase()}${secWarning}`,
          tone:
            curr.status === 'compromised'
              ? 'success'
              : curr.status === 'locked'
                ? 'warn'
                : 'default',
        });
      });

      actions.setNetworkState({
        ...net,
        nodes: updatedNodes,
        scannedAtLeastOnce: true,
      });
      actions.recordObjectiveEvent('SCAN_SUBNET', {});
      actions.appendLines(lines);
      actions.playSound('scan');
      return;
    }

    case 'probe': {
      const net = requireActiveNetwork();
      if (!net) return;
      const node = getTargetNode(net, args[0]);
      if (!node) return;
      if (node.securityLevel > stats.scanTier) {
        actions.appendLines([
          {
            text: `[!] Security tier ${node.securityLevel} exceeds your Scanner tier (${stats.scanTier}). Upgrade Scanner in [DECK SHOP].`,
            tone: 'error',
          },
        ]);
        actions.playSound('error');
        return;
      }

      const updatedNode: RuntimeNode = {
        ...node,
        probed: true,
        status: node.status === 'unknown' || node.status === 'locked' ? 'scanned' : node.status,
      };
      actions.setNetworkState({
        ...net,
        selectedNodeId: node.id,
        nodes: { ...net.nodes, [node.id]: updatedNode },
      });

      const fileList = node.fileIds
        .map((fid) => getFileDefinition(fid)?.filename ?? fid)
        .join(', ');

      actions.appendLines([
        { text: `[+] PROBE REPORT: ${node.name} (${node.ip})`, tone: 'accent' },
        {
          text: `    Type: ${node.type.toUpperCase()} | Security: ${node.securityLevel} | Open Ports: ${node.openPorts.join(', ')}`,
          tone: 'default',
        },
        {
          text: `    Firewall: ${updatedNode.firewallBypassed ? 'BYPASSED / NONE' : 'ACTIVE (run bypass)'} | Auth: ${updatedNode.passwordCracked ? 'CRACKED / NONE' : 'LOCKED (run crack)'}`,
          tone: isNodeAccessible(updatedNode) ? 'success' : 'warn',
        },
        {
          text: `    Logs: ${updatedNode.logsCleaned ? 'CLEAN' : 'RECORDED'} | Files: ${fileList || 'None'}`,
          tone: 'info',
        },
      ]);
      actions.playSound('scan');
      return;
    }

    case 'bypass': {
      const net = requireActiveNetwork();
      if (!net) return;
      const node = getTargetNode(net, args[0]);
      if (!node) return;

      if (node.securityLevel > stats.bypassTier) {
        actions.appendLines([
          {
            text: `[!] ${node.name} firewall is Tier ${node.securityLevel}. Your Bypass module supports up to Tier ${stats.bypassTier}. Upgrade in [DECK SHOP].`,
            tone: 'error',
          },
        ]);
        actions.playSound('error');
        return;
      }
      if (node.firewallBypassed) {
        actions.appendLines([
          { text: `[*] ${node.name} has no active firewall.`, tone: 'info' },
        ]);
        return;
      }

      actions.appendLines([
        { text: `[*] Launching Firewall Bypass matrix for ${node.name}...`, tone: 'info' },
      ]);
      actions.openPuzzle({
        kind: 'bypass',
        nodeId: node.id,
        nodeName: node.name,
        securityLevel: node.securityLevel,
      });
      return;
    }

    case 'crack': {
      const net = requireActiveNetwork();
      if (!net) return;
      const node = getTargetNode(net, args[0]);
      if (!node) return;

      if (node.securityLevel > stats.crackTier) {
        actions.appendLines([
          {
            text: `[!] ${node.name} auth is Tier ${node.securityLevel}. Your Cracker module supports up to Tier ${stats.crackTier}. Upgrade in [DECK SHOP].`,
            tone: 'error',
          },
        ]);
        actions.playSound('error');
        return;
      }
      if (!node.firewallBypassed) {
        actions.appendLines([
          {
            text: `[!] Active firewall blocks auth handshake on ${node.name}. Run 'bypass ${node.name}' first.`,
            tone: 'warn',
          },
        ]);
        actions.setTraceSpike(4);
        actions.playSound('error');
        return;
      }
      if (node.passwordCracked) {
        actions.appendLines([
          { text: `[*] ${node.name} credentials already cracked.`, tone: 'info' },
        ]);
        return;
      }

      actions.appendLines([
        { text: `[*] Launching Password Cracker for ${node.name}...`, tone: 'info' },
      ]);
      actions.openPuzzle({
        kind: 'crack',
        nodeId: node.id,
        nodeName: node.name,
        securityLevel: node.securityLevel,
      });
      return;
    }

    case 'connect': {
      const net = requireActiveNetwork();
      if (!net) return;
      if (!args[0] && !net.selectedNodeId) {
        actions.appendLines([{ text: '[!] Usage: connect <nodeName | IP>', tone: 'warn' }]);
        return;
      }
      const node = getTargetNode(net, args[0]);
      if (!node) return;

      if (!node.firewallBypassed) {
        actions.appendLines([
          {
            text: `[!] Connection refused by firewall on ${node.name}. Run 'bypass ${node.name}'.`,
            tone: 'error',
          },
        ]);
        actions.setTraceSpike(3);
        actions.playSound('error');
        return;
      }
      if (!node.passwordCracked) {
        actions.appendLines([
          {
            text: `[!] Authentication required on ${node.name}. Run 'crack ${node.name}'.`,
            tone: 'error',
          },
        ]);
        actions.setTraceSpike(3);
        actions.playSound('error');
        return;
      }

      const updatedNode: RuntimeNode = {
        ...node,
        status: 'compromised',
      };
      actions.setNetworkState({
        ...net,
        connectedNodeId: node.id,
        selectedNodeId: node.id,
        nodes: { ...net.nodes, [node.id]: updatedNode },
      });
      actions.setTerminalCwd('remote');
      actions.recordObjectiveEvent('CONNECT_NODE', { nodeId: node.id });
      actions.recordObjectiveEvent('COMPROMISE_NODE', { nodeId: node.id });
      actions.appendLines([
        { text: `[+] Shell established on ${node.name} (${node.ip})`, tone: 'success' },
        { text: `    Type 'ls' to inspect files or 'cleanlogs' when done.`, tone: 'dim' },
      ]);
      actions.playSound('success');
      return;
    }

    case 'disconnect': {
      const net = requireActiveNetwork();
      if (!net) return;
      if (!net.connectedNodeId) {
        actions.appendLines([{ text: '[*] Not currently connected to a remote node.', tone: 'dim' }]);
        return;
      }
      const prev = net.nodes[net.connectedNodeId];
      actions.setNetworkState({ ...net, connectedNodeId: null });
      actions.setTerminalCwd('downloads');
      actions.appendLines([
        {
          text: `[*] Closed tunnel to ${prev?.name ?? 'remote host'}. Trace accumulation paused.`,
          tone: 'info',
        },
      ]);
      return;
    }

    case 'cd': {
      const dest = (args[0] ?? '~').toLowerCase();
      if (dest === '~' || dest === '/' || dest === '..') {
        actions.setTerminalCwd('downloads');
        actions.appendLines([{ text: 'cwd -> ~/downloads', tone: 'dim' }]);
        return;
      }
      if (dest === 'downloads') {
        actions.setTerminalCwd('downloads');
        actions.appendLines([{ text: 'cwd -> ~/downloads', tone: 'dim' }]);
        return;
      }
      if (dest === 'remote') {
        if (!ctx.network?.connectedNodeId) {
          actions.appendLines([{ text: '[!] No active remote connection.', tone: 'warn' }]);
          return;
        }
        actions.setTerminalCwd('remote');
        actions.appendLines([{ text: 'cwd -> /remote', tone: 'dim' }]);
        return;
      }
      actions.appendLines([{ text: `[!] Unknown directory "${args[0]}". Try '~', 'downloads', or 'remote'.`, tone: 'error' }]);
      return;
    }

    case 'ls': {
      if (ctx.cwd === 'remote' && ctx.network?.connectedNodeId) {
        const node = ctx.network.nodes[ctx.network.connectedNodeId]!;
        if (node.fileIds.length === 0) {
          actions.appendLines([{ text: `(empty directory on ${node.name})`, tone: 'dim' }]);
          return;
        }
        actions.appendLines([
          { text: `REMOTE FILES ON ${node.name}:`, tone: 'accent' },
          ...node.fileIds.map((fid) => {
            const f = getFileDefinition(fid);
            return {
              text: `  ${f?.filename ?? fid} (${f?.sizeKb ?? 0} KB)${f?.encrypted ? ' [ENCRYPTED]' : ''}`,
              tone: (f?.encrypted ? 'warn' : 'default') as TerminalTone,
            };
          }),
        ]);
        return;
      }

      if (ctx.downloadedFileIds.length === 0) {
        actions.appendLines([{ text: '~/downloads is empty.', tone: 'dim' }]);
        return;
      }
      actions.appendLines([
        { text: 'LOCAL DOWNLOADS (~/downloads):', tone: 'accent' },
        ...ctx.downloadedFileIds.map((fid) => {
          const f = getFileDefinition(fid);
          const isDecrypted = ctx.decryptedFileIds.includes(fid);
          return {
            text: `  ${f?.filename ?? fid} (${f?.sizeKb ?? 0} KB)${
              f?.encrypted ? (isDecrypted ? ' [DECRYPTED]' : ' [ENCRYPTED]') : ''
            }`,
            tone: (isDecrypted ? 'success' : f?.encrypted ? 'warn' : 'default') as TerminalTone,
          };
        }),
      ]);
      return;
    }

    case 'cat': {
      const targetName = args[0];
      if (!targetName) {
        actions.appendLines([{ text: '[!] Usage: cat <filename>', tone: 'warn' }]);
        return;
      }

      const searchIds =
        ctx.cwd === 'remote' && ctx.network?.connectedNodeId
          ? ctx.network.nodes[ctx.network.connectedNodeId]!.fileIds
          : ctx.downloadedFileIds;

      const file = searchIds
        .map((id) => getFileDefinition(id))
        .find((f) => f && f.filename.toLowerCase() === targetName.toLowerCase());

      if (!file) {
        actions.appendLines([{ text: `[!] File "${targetName}" not found in current directory.`, tone: 'error' }]);
        actions.playSound('error');
        return;
      }

      const decrypted = !file.encrypted || ctx.decryptedFileIds.includes(file.id);
      const body = decrypted ? file.content : (file.encryptedContent ?? file.content);
      actions.appendLines([
        { text: `=== ${file.filename} ${decrypted ? '' : '[ENCRYPTED]'} ===`, tone: 'accent' },
        ...body.split('\n').map((line) => ({
          text: line,
          tone: (decrypted ? 'default' : 'warn') as TerminalTone,
        })),
      ]);
      return;
    }

    case 'download': {
      const net = requireActiveNetwork();
      if (!net) return;
      if (!net.connectedNodeId) {
        actions.appendLines([
          { text: "[!] Connect to a compromised node first ('connect <node>').", tone: 'warn' },
        ]);
        return;
      }
      const node = net.nodes[net.connectedNodeId]!;
      const targetName = args[0];
      if (!targetName) {
        actions.appendLines([{ text: '[!] Usage: download <filename>', tone: 'warn' }]);
        return;
      }

      const file = node.fileIds
        .map((id) => getFileDefinition(id))
        .find((f) => f && f.filename.toLowerCase() === targetName.toLowerCase());

      if (!file) {
        actions.appendLines([
          { text: `[!] File "${targetName}" not found on ${node.name}.`, tone: 'error' },
        ]);
        actions.playSound('error');
        return;
      }

      actions.addDownloadedFile(file.id);
      actions.recordObjectiveEvent('DOWNLOAD_FILE', { nodeId: node.id, fileId: file.id });
      actions.appendLines([
        { text: `[+] Exfiltrated ${file.filename} (${file.sizeKb} KB) to ~/downloads.`, tone: 'success' },
        ...(file.encrypted
          ? [{ text: `    File is encrypted. Run 'decrypt ${file.filename}' to decode.`, tone: 'info' as TerminalTone }]
          : []),
      ]);
      actions.playSound('success');
      return;
    }

    case 'decrypt': {
      const targetName = args[0];
      if (!targetName) {
        actions.appendLines([{ text: '[!] Usage: decrypt <filename>', tone: 'warn' }]);
        return;
      }

      const file = ctx.downloadedFileIds
        .map((id) => getFileDefinition(id))
        .find((f) => f && f.filename.toLowerCase() === targetName.toLowerCase());

      if (!file) {
        actions.appendLines([
          {
            text: `[!] Download "${targetName}" first before decrypting.`,
            tone: 'error',
          },
        ]);
        actions.playSound('error');
        return;
      }

      if (!file.encrypted || ctx.decryptedFileIds.includes(file.id)) {
        actions.appendLines([{ text: `[*] ${file.filename} is already readable.`, tone: 'info' }]);
        return;
      }

      actions.openPuzzle({
        kind: 'decrypt',
        fileId: file.id,
        filename: file.filename,
        cipherType: file.cipherType ?? 'caesar',
        cipherShift: file.cipherShift ?? 3,
        encryptedContent: file.encryptedContent ?? file.content,
        plainContent: file.content,
      });
      return;
    }

    case 'cleanlogs': {
      if (!stats.hasLogCleaner) {
        actions.appendLines([
          {
            text: '[!] TraceScrub v1 (Log Cleaner) not installed. Purchase it in [DECK SHOP].',
            tone: 'error',
          },
        ]);
        actions.playSound('error');
        return;
      }
      const net = requireActiveNetwork();
      if (!net) return;
      const node = getTargetNode(net, args[0]);
      if (!node) return;
      if (node.status !== 'compromised' && net.connectedNodeId !== node.id) {
        actions.appendLines([
          { text: `[!] Compromise or connect to ${node.name} before wiping its logs.`, tone: 'warn' },
        ]);
        return;
      }
      if (node.logsCleaned) {
        actions.appendLines([{ text: `[*] Audit logs on ${node.name} are already clean.`, tone: 'info' }]);
        return;
      }

      const updatedNode: RuntimeNode = { ...node, logsCleaned: true };
      actions.setNetworkState({
        ...net,
        nodes: { ...net.nodes, [node.id]: updatedNode },
      });
      actions.applyTraceDrop(stats.traceFlatReduction);
      actions.recordObjectiveEvent('CLEAN_LOGS', { nodeId: node.id });
      actions.unlockAchievement('ach-ghost-clean');
      actions.appendLines([
        {
          text: `[+] Wiped access logs on ${node.name}. Trace reduced by ${stats.traceFlatReduction}%.`,
          tone: 'success',
        },
      ]);
      actions.playSound('success');
      return;
    }

    default: {
      actions.appendLines([
        {
          text: `[!] Unknown command "${command}". Type 'help' for available commands.`,
          tone: 'error',
        },
      ]);
      actions.playSound('error');
    }
  }
}
