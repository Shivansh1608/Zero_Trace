import { useEffect, useRef, useState } from 'react';
import { Crosshair, RefreshCw, Shield, ZoomIn, ZoomOut } from 'lucide-react';
import { getFileDefinition, isNodeAccessible } from '../engine/networkGenerator';
import { useGameStore } from '../store/useGameStore';
import type { NodeStatus, RuntimeNode } from '../types/game';

const STATUS_COLORS: Record<NodeStatus, string> = {
  unknown: '#64748b',
  scanned: '#22d3ee',
  compromised: '#22ff88',
  locked: '#f43f5e',
};

export function NetworkMap() {
  const network = useGameStore((s) => s.runtimeNetwork);
  const traceLevel = useGameStore((s) => s.traceLevel);
  const theme = useGameStore((s) => s.settings.theme);
  const selectNetworkNode = useGameStore((s) => s.selectNetworkNode);
  const runCommand = useGameStore((s) => s.runCommand);
  const openWindow = useGameStore((s) => s.openWindow);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [showSubnets, setShowSubnets] = useState(true);
  const [showLabels, setShowLabels] = useState(true);

  const selectedNode: RuntimeNode | null =
    network && network.selectedNodeId && network.nodes[network.selectedNodeId]
      ? network.nodes[network.selectedNodeId]!
      : null;

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(300, Math.floor(rect.width * dpr));
      canvas.height = Math.max(220, Math.floor(rect.height * dpr));
    };
    resize();

    const observer = new ResizeObserver(resize);
    observer.observe(container);

    let rafId = 0;
    const accentHex =
      theme === 'magenta' ? '#f43fff' : theme === 'cyan' ? '#22d3ee' : '#22ff88';

    const render = (timeMs: number) => {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const dpr = window.devicePixelRatio || 1;
        const width = canvas.width / dpr;
        const height = canvas.height / dpr;

        ctx.save();
        ctx.scale(dpr, dpr);

        // Background
        ctx.fillStyle = '#05090d';
        ctx.fillRect(0, 0, width, height);

        // Background grid
        ctx.strokeStyle = 'rgba(255,255,255,0.035)';
        ctx.lineWidth = 1;
        const gridStep = 28;
        for (let gx = 0; gx < width; gx += gridStep) {
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, height);
          ctx.stroke();
        }
        for (let gy = 0; gy < height; gy += gridStep) {
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.lineTo(width, gy);
          ctx.stroke();
        }

        if (!network) {
          // Idle standby radar sweep
          const cx = width / 2;
          const cy = height / 2;
          const r = Math.min(width, height) * 0.28;
          ctx.strokeStyle = `${accentHex}33`;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx, cy, r * 0.55, 0, Math.PI * 2);
          ctx.stroke();

          const angle = (timeMs / 1000) * 1.1;
          ctx.strokeStyle = accentHex;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r);
          ctx.stroke();

          ctx.fillStyle = accentHex;
          ctx.font = '12px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.fillText('NO TARGET NETWORK LOCKED // ACCEPT A CONTRACT IN [CONTRACTS]', cx, cy + r + 28);
          ctx.restore();
          rafId = window.requestAnimationFrame(render);
          return;
        }

        const scaleX = (width / 1000) * zoom;
        const scaleY = (height / 520) * zoom;
        const offsetX = (width - 1000 * scaleX) / 2;
        const offsetY = (height - 520 * scaleY) / 2;

        const mapX = (x: number) => offsetX + x * scaleX;
        const mapY = (y: number) => offsetY + y * scaleY;

        // Draw Subnets
        if (showSubnets) {
          for (const sub of network.definition.subnets) {
            const bx = mapX(sub.bounds.x);
            const by = mapY(sub.bounds.y);
            const bw = sub.bounds.width * scaleX;
            const bh = sub.bounds.height * scaleY;

            ctx.fillStyle = 'rgba(15, 28, 36, 0.35)';
            ctx.fillRect(bx, by, bw, bh);
            ctx.strokeStyle = `${accentHex}33`;
            ctx.setLineDash([4, 4]);
            ctx.strokeRect(bx, by, bw, bh);
            ctx.setLineDash([]);

            ctx.fillStyle = `${accentHex}aa`;
            ctx.font = '10px JetBrains Mono, monospace';
            ctx.textAlign = 'left';
            ctx.fillText(`[${sub.id}] ${sub.label}`, bx + 8, by + 16);
          }
        }

        // Draw Links + Animated Packets
        const drawnEdges = new Set<string>();
        const nodeValues = Object.values(network.nodes);
        for (const node of nodeValues) {
          for (const targetId of node.linksTo) {
            const target = network.nodes[targetId];
            if (!target) continue;
            const edgeKey = [node.id, target.id].sort().join('--');
            if (drawnEdges.has(edgeKey)) continue;
            drawnEdges.add(edgeKey);

            const x1 = mapX(node.position.x);
            const y1 = mapY(node.position.y);
            const x2 = mapX(target.position.x);
            const y2 = mapY(target.position.y);

            const bothKnown = node.status !== 'unknown' && target.status !== 'unknown';
            ctx.strokeStyle = bothKnown ? `${accentHex}66` : 'rgba(148,163,184,0.22)';
            ctx.lineWidth = bothKnown ? 1.6 : 1;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();

            // Moving packet pulse
            if (bothKnown) {
              const t = ((timeMs * 0.00055 + (node.position.x % 7) * 0.13) % 1 + 1) % 1;
              const px = x1 + (x2 - x1) * t;
              const py = y1 + (y2 - y1) * t;
              ctx.fillStyle = accentHex;
              ctx.beginPath();
              ctx.arc(px, py, 2.3, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }

        // Draw Nodes
        for (const node of nodeValues) {
          const nx = mapX(node.position.x);
          const ny = mapY(node.position.y);
          const color = STATUS_COLORS[node.status];
          const isSelected = network.selectedNodeId === node.id;
          const isConnected = network.connectedNodeId === node.id;

          if (isConnected) {
            const pulseR = 19 + Math.sin(timeMs * 0.006) * 3.5;
            ctx.strokeStyle = '#22ff88aa';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(nx, ny, pulseR, 0, Math.PI * 2);
            ctx.stroke();
          }

          if (isSelected) {
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(nx, ny, 16, 0, Math.PI * 2);
            ctx.stroke();
          }

          ctx.fillStyle = '#070c10';
          ctx.beginPath();
          ctx.arc(nx, ny, 11.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = color;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(nx, ny, 11.5, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(nx, ny, 4, 0, Math.PI * 2);
          ctx.fill();

          if (showLabels) {
            ctx.fillStyle = node.status === 'unknown' ? '#94a3b8' : '#e2e8f0';
            ctx.font = '10px JetBrains Mono, monospace';
            ctx.textAlign = 'center';
            ctx.fillText(node.status === 'unknown' ? '???' : node.name, nx, ny + 25);
            ctx.fillStyle = `${color}cc`;
            ctx.font = '9px JetBrains Mono, monospace';
            ctx.fillText(`${node.ip} [S${node.securityLevel}]`, nx, ny + 36);
          }
        }

        ctx.restore();
      }
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [network, zoom, showSubnets, showLabels, theme]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !network) return;
    const rect = canvas.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;

    const scaleX = (rect.width / 1000) * zoom;
    const scaleY = (rect.height / 520) * zoom;
    const offsetX = (rect.width - 1000 * scaleX) / 2;
    const offsetY = (rect.height - 520 * scaleY) / 2;

    let closest: RuntimeNode | null = null;
    let bestDist = 26;
    for (const node of Object.values(network.nodes)) {
      const nx = offsetX + node.position.x * scaleX;
      const ny = offsetY + node.position.y * scaleY;
      const d = Math.hypot(cx - nx, cy - ny);
      if (d < bestDist) {
        bestDist = d;
        closest = node;
      }
    }

    if (closest) {
      selectNetworkNode(closest.id);
    }
  };

  return (
    <div className="flex h-full flex-col bg-[#04080b] text-xs">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--os-border)] bg-[var(--os-panel)] px-3 py-1.5 text-[10px]">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => runCommand('scan')}
            className="flex items-center gap-1 border border-[var(--os-accent)] bg-[var(--os-accent)]/15 px-2 py-0.5 font-bold text-[var(--os-accent)] hover:bg-[var(--os-accent)] hover:text-black"
          >
            <RefreshCw className="h-3 w-3" /> SCAN
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.15).toFixed(2))))}
            className="border border-[var(--os-border)] px-1.5 py-0.5 hover:border-[var(--os-accent)]"
          >
            <ZoomIn className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.15).toFixed(2))))}
            className="border border-[var(--os-border)] px-1.5 py-0.5 hover:border-[var(--os-accent)]"
          >
            <ZoomOut className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="border border-[var(--os-border)] px-2 py-0.5 hover:border-[var(--os-accent)]"
          >
            FIT
          </button>
          <button
            type="button"
            onClick={() => setShowSubnets((s) => !s)}
            className={`border px-2 py-0.5 ${
              showSubnets ? 'border-[var(--os-accent)] text-[var(--os-accent)]' : 'border-[var(--os-border)] opacity-60'
            }`}
          >
            SUBNETS
          </button>
          <button
            type="button"
            onClick={() => setShowLabels((s) => !s)}
            className={`border px-2 py-0.5 ${
              showLabels ? 'border-[var(--os-accent)] text-[var(--os-accent)]' : 'border-[var(--os-border)] opacity-60'
            }`}
          >
            LABELS
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#22d3ee]" /> SCANNED
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#22ff88]" /> OWNED
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#f43f5e]" /> LOCKED
          </span>
          <span className={`font-bold ${traceLevel >= 75 ? 'text-rose-400' : 'text-[var(--os-accent)]'}`}>
            TRACE {traceLevel.toFixed(0)}%
          </span>
        </div>
      </div>

      {/* Canvas + Node Inspector */}
      <div className="flex min-h-0 flex-1">
        <div ref={containerRef} className="relative min-w-0 flex-1">
          <canvas
            ref={canvasRef}
            onClick={handleCanvasClick}
            className="h-full w-full cursor-crosshair"
          />
        </div>

        <aside className="flex w-60 shrink-0 flex-col border-l border-[var(--os-border)] bg-[var(--os-surface)] p-3">
          <div className="mb-2 flex items-center gap-1.5 border-b border-[var(--os-border)] pb-2 text-[11px] font-bold tracking-wider text-[var(--os-accent)]">
            <Crosshair className="h-3.5 w-3.5" />
            NODE INTEL
          </div>

          {!network ? (
            <div className="space-y-3 text-[11px] opacity-75">
              <p>Accept a contract to map a corporate subnet.</p>
              <button
                type="button"
                onClick={() => openWindow('missions')}
                className="w-full border border-[var(--os-accent)] bg-[var(--os-accent)]/15 py-1.5 font-semibold text-[var(--os-accent)]"
              >
                OPEN CONTRACTS
              </button>
            </div>
          ) : !selectedNode ? (
            <div className="text-[11px] opacity-65">Click any node on the map to inspect.</div>
          ) : (
            <div className="flex flex-1 flex-col justify-between text-[11px]">
              <div className="space-y-2">
                <div>
                  <div className="font-bold text-[var(--os-accent)]">{selectedNode.name}</div>
                  <div className="opacity-70">
                    {selectedNode.ip} &bull; {selectedNode.type.toUpperCase()}
                  </div>
                </div>

                <div className="space-y-1 border border-[var(--os-border)]/70 bg-black/45 p-2 text-[10px]">
                  <div className="flex justify-between">
                    <span>STATUS</span>
                    <span className="font-bold uppercase">{selectedNode.status}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>SECURITY</span>
                    <span>TIER {selectedNode.securityLevel}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>FIREWALL</span>
                    <span className={selectedNode.firewallBypassed ? 'text-emerald-300' : 'text-amber-300'}>
                      {selectedNode.firewallBypassed ? 'CLEAR' : 'ACTIVE'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>AUTH</span>
                    <span className={selectedNode.passwordCracked ? 'text-emerald-300' : 'text-amber-300'}>
                      {selectedNode.passwordCracked ? 'CRACKED' : 'LOCKED'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>LOGS</span>
                    <span className={selectedNode.logsCleaned ? 'text-emerald-300' : 'text-rose-300'}>
                      {selectedNode.logsCleaned ? 'CLEAN' : 'DIRTY'}
                    </span>
                  </div>
                </div>

                {selectedNode.fileIds.length > 0 && (
                  <div>
                    <div className="mb-1 text-[10px] uppercase opacity-65">Files</div>
                    {selectedNode.fileIds.map((fid) => (
                      <div key={fid} className="truncate text-[10px] text-cyan-300">
                        &bull; {getFileDefinition(fid)?.filename ?? fid}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-1.5 pt-2">
                <button
                  type="button"
                  onClick={() => runCommand(`probe ${selectedNode.name}`)}
                  className="w-full border border-[var(--os-border)] bg-black/50 py-1 text-[10px] hover:border-[var(--os-accent)] hover:text-[var(--os-accent)]"
                >
                  PROBE NODE
                </button>
                {!selectedNode.firewallBypassed && (
                  <button
                    type="button"
                    onClick={() => runCommand(`bypass ${selectedNode.name}`)}
                    className="flex w-full items-center justify-center gap-1 border border-amber-400/70 bg-amber-400/15 py-1 text-[10px] font-bold text-amber-300 hover:bg-amber-400 hover:text-black"
                  >
                    <Shield className="h-3 w-3" /> BYPASS FIREWALL
                  </button>
                )}
                {selectedNode.firewallBypassed && !selectedNode.passwordCracked && (
                  <button
                    type="button"
                    onClick={() => runCommand(`crack ${selectedNode.name}`)}
                    className="w-full border border-cyan-400/70 bg-cyan-400/15 py-1 text-[10px] font-bold text-cyan-300 hover:bg-cyan-400 hover:text-black"
                  >
                    CRACK PASSWORD
                  </button>
                )}
                {isNodeAccessible(selectedNode) && network.connectedNodeId !== selectedNode.id && (
                  <button
                    type="button"
                    onClick={() => {
                      runCommand(`connect ${selectedNode.name}`);
                      openWindow('terminal');
                    }}
                    className="w-full border border-[var(--os-accent)] bg-[var(--os-accent)]/20 py-1 text-[10px] font-bold text-[var(--os-accent)] hover:bg-[var(--os-accent)] hover:text-black"
                  >
                    CONNECT SHELL
                  </button>
                )}
                {network.connectedNodeId === selectedNode.id && !selectedNode.logsCleaned && (
                  <button
                    type="button"
                    onClick={() => runCommand(`cleanlogs ${selectedNode.name}`)}
                    className="w-full border border-emerald-400/70 bg-emerald-400/15 py-1 text-[10px] font-bold text-emerald-300 hover:bg-emerald-400 hover:text-black"
                  >
                    CLEAN LOGS
                  </button>
                )}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
