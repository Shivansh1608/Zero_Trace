import missionsData from '../data/missions.json';
import type {
  AchievementDefinition,
  MissionDefinition,
  MissionObjective,
  ObjectiveType,
  PlayerProfile,
} from '../types/game';

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'ach-first-breach',
    title: 'First Blood',
    description: 'Complete your first infiltration contract.',
  },
  {
    id: 'ach-ghost-clean',
    title: 'Zero Footprint',
    description: 'Scrub logs on a compromised server.',
  },
  {
    id: 'ach-cipher-breaker',
    title: 'Codebreaker',
    description: 'Decrypt an encrypted corporate file.',
  },
  {
    id: 'ach-ch2',
    title: 'Into Blackglass',
    description: 'Unlock Chapter 2 by breaching NEXARA Regional Proxy.',
  },
  {
    id: 'ach-ch3',
    title: 'Lazarus Unveiled',
    description: 'Reach Chapter 3 by extracting the Sub-Grid 7 blueprint.',
  },
  {
    id: 'ach-legend',
    title: 'Ghost Legend',
    description: 'Complete Project LAZARUS and reach an ending.',
  },
  {
    id: 'ach-hardware',
    title: 'Overclocked Rig',
    description: 'Upgrade at least 4 cyberdeck modules in Deck Shop.',
  },
];

export function getAllMissions(): MissionDefinition[] {
  return missionsData as MissionDefinition[];
}

export function getMissionById(id: string): MissionDefinition | undefined {
  return (missionsData as MissionDefinition[]).find((m) => m.id === id);
}

export function isMissionUnlocked(
  mission: MissionDefinition,
  player: PlayerProfile
): { unlocked: boolean; reason?: string } {
  for (const prereq of mission.prerequisites) {
    if (!player.completedMissionIds.includes(prereq)) {
      const reqMission = getMissionById(prereq);
      return {
        unlocked: false,
        reason: `Requires completing "${reqMission?.title ?? prereq}"`,
      };
    }
  }
  if (player.level < mission.requiredLevel) {
    return {
      unlocked: false,
      reason: `Requires Operator Level ${mission.requiredLevel}`,
    };
  }
  for (const toolId of mission.requiredToolIds) {
    if (!player.ownedItemIds.includes(toolId)) {
      return {
        unlocked: false,
        reason: `Missing required tool (${toolId.replace('tool-', '')}) in Deck Shop`,
      };
    }
  }
  return { unlocked: true };
}

export function updateObjectivesForEvent(
  objectives: MissionObjective[],
  eventType: ObjectiveType,
  ref: { nodeId?: string; fileId?: string }
): { updated: MissionObjective[]; newlyCompletedIds: string[] } {
  const newlyCompletedIds: string[] = [];

  const updated = objectives.map((obj) => {
    if (obj.completed) return obj;
    if (obj.type !== eventType) return obj;

    const nodeMatch = !obj.targetNodeId || obj.targetNodeId === ref.nodeId;
    const fileMatch = !obj.targetFileId || obj.targetFileId === ref.fileId;

    if (nodeMatch && fileMatch) {
      newlyCompletedIds.push(obj.id);
      return { ...obj, completed: true };
    }
    return obj;
  });

  return { updated, newlyCompletedIds };
}

export function areAllRequiredObjectivesDone(objectives: MissionObjective[]): boolean {
  return objectives.every((o) => !o.required || o.completed);
}
