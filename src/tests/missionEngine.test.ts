import { describe, expect, it } from 'vitest';
import {
  areAllRequiredObjectivesDone,
  getAllMissions,
  isMissionUnlocked,
  updateObjectivesForEvent,
} from '../engine/missionEngine';
import { getFileDefinition, getNetworkDefinition } from '../engine/networkGenerator';
import { getShopItemById } from '../engine/toolUtils';
import type { PlayerProfile } from '../types/game';

const BASE_PLAYER: PlayerProfile = {
  handle: 'TESTER',
  level: 1,
  xp: 0,
  credits: 250,
  heat: 0,
  spoofedIp: '10.44.8.19',
  cpuUsage: 10,
  ramUsage: 30,
  cyberdeckTier: 1,
  equippedHardware: {
    cpu: 'hw-cpu-1',
    ram: 'hw-ram-1',
    nic: 'hw-nic-1',
    proxy: 'hw-proxy-1',
  },
  ownedItemIds: [
    'hw-cpu-1',
    'hw-ram-1',
    'hw-nic-1',
    'hw-proxy-1',
    'tool-scanner-v1',
    'tool-cracker-v1',
    'tool-bypass-v1',
    'tool-decrypt-v1',
  ],
  completedMissionIds: [],
  unlockedAchievementIds: [],
  endingReached: null,
  createdAt: '2026-01-01T00:00:00.000Z',
};

describe('missionEngine & campaign integrity', () => {
  it('validates all 13 missions reference valid networks, nodes, files, and tools (zero dead ends)', () => {
    const missions = getAllMissions();
    expect(missions.length).toBeGreaterThanOrEqual(12);

    for (const mission of missions) {
      const net = getNetworkDefinition(mission.networkId);
      expect(net, `Missing network ${mission.networkId}`).toBeDefined();

      for (const toolId of mission.requiredToolIds) {
        expect(getShopItemById(toolId), `Missing tool ${toolId}`).toBeDefined();
      }

      for (const obj of mission.objectives) {
        if (obj.targetNodeId && net) {
          expect(
            net.nodes.some((n) => n.id === obj.targetNodeId),
            `Missing node ${obj.targetNodeId} in ${mission.networkId}`
          ).toBe(true);
        }
        if (obj.targetFileId) {
          expect(
            getFileDefinition(obj.targetFileId),
            `Missing file ${obj.targetFileId}`
          ).toBeDefined();
        }
      }
    }
  });

  it('enforces mission prerequisites, level, and tool gates', () => {
    const missions = getAllMissions();
    const m1 = missions[0]!;
    const m2 = missions[1]!;

    expect(isMissionUnlocked(m1, BASE_PLAYER).unlocked).toBe(true);
    expect(isMissionUnlocked(m2, BASE_PLAYER).unlocked).toBe(false);

    const afterM1: PlayerProfile = {
      ...BASE_PLAYER,
      completedMissionIds: [m1.id],
      ownedItemIds: [...BASE_PLAYER.ownedItemIds, 'tool-log-cleaner'],
    };
    expect(isMissionUnlocked(m2, afterM1).unlocked).toBe(true);
  });

  it('tracks mission objectives sequentially to completion', () => {
    const m1 = getAllMissions()[0]!;
    let objs = m1.objectives;

    objs = updateObjectivesForEvent(objs, 'SCAN_SUBNET', {}).updated;
    expect(areAllRequiredObjectivesDone(objs)).toBe(false);

    objs = updateObjectivesForEvent(objs, 'COMPROMISE_NODE', { nodeId: 'k-srv' }).updated;
    objs = updateObjectivesForEvent(objs, 'DOWNLOAD_FILE', {
      nodeId: 'k-srv',
      fileId: 'file-kestrel-manifest',
    }).updated;

    expect(areAllRequiredObjectivesDone(objs)).toBe(true);
  });
});
