import networksData from '../data/networks.json';
import filesData from '../data/files.json';
import type {
  NetworkDefinition,
  RuntimeNetwork,
  RuntimeNode,
  VirtualFileDefinition,
} from '../types/game';
import { caesarShiftText } from './cipherUtils';

export function getAllNetworks(): NetworkDefinition[] {
  return networksData as NetworkDefinition[];
}

export function getNetworkDefinition(networkId: string): NetworkDefinition | undefined {
  return (networksData as NetworkDefinition[]).find((n) => n.id === networkId);
}

export function getFileDefinition(fileId: string): VirtualFileDefinition | undefined {
  const file = (filesData as VirtualFileDefinition[]).find((f) => f.id === fileId);
  if (!file) return undefined;
  if (file.encrypted && file.cipherShift) {
    return {
      ...file,
      encryptedContent: caesarShiftText(file.content, file.cipherShift),
    };
  }
  return file;
}

export function getAllFileDefinitions(): VirtualFileDefinition[] {
  return (filesData as VirtualFileDefinition[]).map((f) =>
    f.encrypted && f.cipherShift
      ? { ...f, encryptedContent: caesarShiftText(f.content, f.cipherShift) }
      : f
  );
}

export function buildRuntimeNetwork(networkId: string): RuntimeNetwork | null {
  const def = getNetworkDefinition(networkId);
  if (!def) return null;

  const nodes: Record<string, RuntimeNode> = {};
  let entryId: string | null = null;

  for (const nodeDef of def.nodes) {
    if (nodeDef.entryPoint && !entryId) {
      entryId = nodeDef.id;
    }
    const isEntry = Boolean(nodeDef.entryPoint);
    nodes[nodeDef.id] = {
      ...nodeDef,
      status: isEntry ? 'scanned' : 'unknown',
      firewallBypassed: !nodeDef.hasFirewall,
      passwordCracked: !nodeDef.hasPassword,
      probed: isEntry,
      logsCleaned: !nodeDef.logsPresent,
      downloadedFileIds: [],
    };
  }

  return {
    definition: def,
    nodes,
    connectedNodeId: null,
    selectedNodeId: entryId,
    scannedAtLeastOnce: false,
  };
}

export function resolveNodeByQuery(
  network: RuntimeNetwork,
  query: string
): RuntimeNode | undefined {
  const q = query.trim().toLowerCase();
  if (!q) return undefined;
  return Object.values(network.nodes).find(
    (n) =>
      n.id.toLowerCase() === q ||
      n.name.toLowerCase() === q ||
      n.ip.toLowerCase() === q
  );
}

export function isNodeAccessible(node: RuntimeNode): boolean {
  return node.firewallBypassed && node.passwordCracked;
}
