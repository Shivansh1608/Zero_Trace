export const TERMINAL_COMMANDS = [
  'help',
  'ls',
  'cd',
  'cat',
  'scan',
  'connect',
  'disconnect',
  'probe',
  'crack',
  'bypass',
  'decrypt',
  'download',
  'cleanlogs',
  'whoami',
  'status',
  'tools',
  'clear',
] as const;

export type TerminalCommandName = (typeof TERMINAL_COMMANDS)[number];

export interface ParsedCommand {
  raw: string;
  command: string;
  args: string[];
  valid: boolean;
}

export function parseCommand(rawInput: string): ParsedCommand {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { raw: rawInput, command: '', args: [], valid: false };
  }

  const tokens: string[] = [];
  let current = '';
  let inQuotes = false;
  let quoteChar = '';

  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i]!;
    if ((ch === '"' || ch === "'") && (!inQuotes || ch === quoteChar)) {
      if (inQuotes) {
        inQuotes = false;
        quoteChar = '';
      } else {
        inQuotes = true;
        quoteChar = ch;
      }
      continue;
    }

    if (/\s/.test(ch) && !inQuotes) {
      if (current.length > 0) {
        tokens.push(current);
        current = '';
      }
      continue;
    }

    current += ch;
  }

  if (current.length > 0) {
    tokens.push(current);
  }

  const command = (tokens[0] ?? '').toLowerCase();
  const args = tokens.slice(1);

  return {
    raw: rawInput,
    command,
    args,
    valid: command.length > 0,
  };
}

export interface AutocompleteContext {
  nodeNames: string[];
  nodeIps: string[];
  filenames: string[];
}

export function getAutocompleteSuggestions(
  input: string,
  context: AutocompleteContext
): string[] {
  const hasTrailingSpace = /\s$/.test(input);
  const parts = input.trimStart().split(/\s+/);

  if (parts.length <= 1 && !hasTrailingSpace) {
    const prefix = (parts[0] ?? '').toLowerCase();
    return TERMINAL_COMMANDS.filter((c) => c.startsWith(prefix));
  }

  const cmd = (parts[0] ?? '').toLowerCase();
  const partialArg = hasTrailingSpace ? '' : (parts[parts.length - 1] ?? '').toLowerCase();

  let candidates: string[] = [];
  if (['connect', 'probe', 'crack', 'bypass', 'cleanlogs'].includes(cmd)) {
    candidates = [...context.nodeNames, ...context.nodeIps];
  } else if (['cat', 'download', 'decrypt'].includes(cmd)) {
    candidates = [...context.filenames];
  } else if (cmd === 'cd') {
    candidates = ['~', 'downloads', 'remote', '..'];
  }

  return candidates.filter((c) => c.toLowerCase().startsWith(partialArg));
}
