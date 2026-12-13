import { describe, expect, it } from 'vitest';
import { getAutocompleteSuggestions, parseCommand } from '../engine/commandParser';

describe('commandParser', () => {
  it('parses command names and positional arguments cleanly', () => {
    const res = parseCommand('  CONNECT   Manifest_Server  ');
    expect(res.valid).toBe(true);
    expect(res.command).toBe('connect');
    expect(res.args).toEqual(['Manifest_Server']);
  });

  it('supports quoted arguments', () => {
    const res = parseCommand('cat "freight manifest.txt"');
    expect(res.command).toBe('cat');
    expect(res.args).toEqual(['freight manifest.txt']);
  });

  it('marks empty input as invalid', () => {
    expect(parseCommand('   ').valid).toBe(false);
  });

  it('autocompletes command names and node arguments', () => {
    const cmds = getAutocompleteSuggestions('cle', {
      nodeNames: ['Manifest_Server'],
      nodeIps: ['10.12.1.50'],
      filenames: [],
    });
    expect(cmds).toEqual(['cleanlogs', 'clear']);

    const nodes = getAutocompleteSuggestions('connect Man', {
      nodeNames: ['Edge_Router_01', 'Manifest_Server'],
      nodeIps: ['10.12.0.1', '10.12.1.50'],
      filenames: [],
    });
    expect(nodes).toEqual(['Manifest_Server']);
  });
});
