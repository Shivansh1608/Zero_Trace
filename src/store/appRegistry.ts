import type { AppId, WindowState } from '../types/game';

export interface DesktopAppMeta {
  id: AppId;
  label: string;
  shortLabel: string;
  group: 'CORE' | 'OPS' | 'SYSTEM' | 'UTILITY';
  description: string;
  defaultWidth: number;
  defaultHeight: number;
  minWidth: number;
  minHeight: number;
  defaultX: number;
  defaultY: number;
  phaseReady: 1 | 2 | 3 | 4;
}

export const DESKTOP_APPS: DesktopAppMeta[] = [
  {
    id: 'terminal',
    label: 'TERMINAL',
    shortLabel: 'TERM',
    group: 'CORE',
    description: 'Command-line shell & darknet console',
    defaultWidth: 680,
    defaultHeight: 430,
    minWidth: 420,
    minHeight: 280,
    defaultX: 310,
    defaultY: 42,
    phaseReady: 2,
  },
  {
    id: 'netmap',
    label: 'NETMAP',
    shortLabel: 'MAP',
    group: 'CORE',
    description: 'Interactive subnet topology scanner',
    defaultWidth: 740,
    defaultHeight: 470,
    minWidth: 460,
    minHeight: 320,
    defaultX: 340,
    defaultY: 64,
    phaseReady: 2,
  },
  {
    id: 'mailbox',
    label: 'MAILBOX',
    shortLabel: 'MAIL',
    group: 'CORE',
    description: 'Encrypted relay inbox & story feeds',
    defaultWidth: 680,
    defaultHeight: 440,
    minWidth: 440,
    minHeight: 300,
    defaultX: 320,
    defaultY: 52,
    phaseReady: 1,
  },
  {
    id: 'missions',
    label: 'CONTRACTS',
    shortLabel: 'JOBS',
    group: 'OPS',
    description: 'Underground contract board',
    defaultWidth: 660,
    defaultHeight: 440,
    minWidth: 440,
    minHeight: 300,
    defaultX: 350,
    defaultY: 74,
    phaseReady: 3,
  },
  {
    id: 'files',
    label: 'FILES',
    shortLabel: 'DATA',
    group: 'OPS',
    description: 'Exfiltrated documents & payloads',
    defaultWidth: 580,
    defaultHeight: 390,
    minWidth: 380,
    minHeight: 260,
    defaultX: 390,
    defaultY: 88,
    phaseReady: 3,
  },
  {
    id: 'shop',
    label: 'DECK SHOP',
    shortLabel: 'SHOP',
    group: 'SYSTEM',
    description: 'Hardware rigs & exploit modules',
    defaultWidth: 660,
    defaultHeight: 440,
    minWidth: 440,
    minHeight: 300,
    defaultX: 370,
    defaultY: 70,
    phaseReady: 4,
  },
  {
    id: 'wallet',
    label: 'WALLET',
    shortLabel: 'CRDT',
    group: 'UTILITY',
    description: 'Anonymous crypto ledger',
    defaultWidth: 500,
    defaultHeight: 350,
    minWidth: 340,
    minHeight: 240,
    defaultX: 420,
    defaultY: 102,
    phaseReady: 3,
  },
  {
    id: 'settings',
    label: 'SETTINGS',
    shortLabel: 'CONF',
    group: 'UTILITY',
    description: 'Display, CRT, audio & save state',
    defaultWidth: 540,
    defaultHeight: 420,
    minWidth: 380,
    minHeight: 300,
    defaultX: 400,
    defaultY: 82,
    phaseReady: 1,
  },
];

export function createInitialWindows(): Record<AppId, WindowState> {
  const result = {} as Record<AppId, WindowState>;
  DESKTOP_APPS.forEach((app, idx) => {
    result[app.id] = {
      id: app.id,
      title: app.label,
      x: app.defaultX,
      y: app.defaultY,
      width: app.defaultWidth,
      height: app.defaultHeight,
      minWidth: app.minWidth,
      minHeight: app.minHeight,
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      zIndex: 10 + idx,
    };
  });
  return result;
}
