import { useState } from 'react';
import { Briefcase, CheckCircle2, Clock, Lock, Play, XCircle } from 'lucide-react';
import { getAllMissions, isMissionUnlocked } from '../engine/missionEngine';
import { useGameStore } from '../store/useGameStore';

export function MissionBoard() {
  const player = useGameStore((s) => s.player);
  const activeMission = useGameStore((s) => s.activeMission);
  const activeObjectives = useGameStore((s) => s.activeObjectives);
  const missionTimeRemaining = useGameStore((s) => s.missionTimeRemaining);
  const acceptMission = useGameStore((s) => s.acceptMission);
  const abandonMission = useGameStore((s) => s.abandonMission);
  const openWindow = useGameStore((s) => s.openWindow);

  const [chapterFilter, setChapterFilter] = useState<'ALL' | 1 | 2 | 3>('ALL');
  const [feedback, setFeedback] = useState<string | null>(null);

  const missions = getAllMissions().filter((m) =>
    chapterFilter === 'ALL' ? true : m.chapter === chapterFilter
  );

  return (
    <div className="flex h-full flex-col bg-black/60 text-xs">
      {/* Header + Chapter Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--os-border)] bg-[var(--os-panel)] px-3 py-2">
        <div className="flex items-center gap-2 font-bold tracking-wider text-[var(--os-accent)]">
          <Briefcase className="h-4 w-4" />
          UNDERGROUND CONTRACT BOARD
        </div>
        <div className="flex gap-1 text-[10px]">
          {(['ALL', 1, 2, 3] as const).map((ch) => (
            <button
              key={String(ch)}
              type="button"
              onClick={() => setChapterFilter(ch)}
              className={`border px-2 py-0.5 transition ${
                chapterFilter === ch
                  ? 'border-[var(--os-accent)] bg-[var(--os-accent)]/20 text-[var(--os-accent)]'
                  : 'border-[var(--os-border)] opacity-70 hover:opacity-100'
              }`}
            >
              {ch === 'ALL' ? 'ALL' : `CH ${ch}`}
            </button>
          ))}
        </div>
      </div>

      {/* Active Contract Banner */}
      {activeMission && (
        <div className="border-b border-[var(--os-accent)]/60 bg-[var(--os-accent)]/10 p-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-[var(--os-accent)]">
                ACTIVE OPERATION
              </span>
              <h3 className="text-sm font-bold">{activeMission.title}</h3>
            </div>
            <div className="flex items-center gap-2">
              {missionTimeRemaining !== null && (
                <span className="flex items-center gap-1 border border-amber-400/70 bg-black/60 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                  <Clock className="h-3 w-3" /> {Math.ceil(missionTimeRemaining)}s
                </span>
              )}
              <button
                type="button"
                onClick={() => openWindow('terminal')}
                className="border border-[var(--os-accent)] px-2.5 py-1 text-[10px] font-bold text-[var(--os-accent)] hover:bg-[var(--os-accent)] hover:text-black"
              >
                SHELL
              </button>
              <button
                type="button"
                onClick={abandonMission}
                className="flex items-center gap-1 border border-rose-500/70 px-2 py-1 text-[10px] text-rose-300 hover:bg-rose-500/20"
              >
                <XCircle className="h-3 w-3" /> ABORT
              </button>
            </div>
          </div>

          <div className="mt-2 space-y-1">
            {activeObjectives.map((obj) => (
              <div
                key={obj.id}
                className={`flex items-center gap-2 text-[11px] ${
                  obj.completed ? 'text-emerald-300 line-through opacity-80' : 'text-[var(--os-text)]'
                }`}
              >
                <CheckCircle2
                  className={`h-3.5 w-3.5 shrink-0 ${
                    obj.completed ? 'text-[var(--os-accent)]' : 'opacity-35'
                  }`}
                />
                <span>{obj.description}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {feedback && (
        <div className="border-b border-rose-500/60 bg-rose-500/15 px-3 py-1.5 text-[11px] text-rose-300">
          {feedback}
        </div>
      )}

      {/* Contracts List */}
      <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-3">
        {missions.map((mission) => {
          const completed = player.completedMissionIds.includes(mission.id);
          const isCurrent = activeMission?.id === mission.id;
          const gate = isMissionUnlocked(mission, player);

          return (
            <div
              key={mission.id}
              className={`border p-3 transition ${
                isCurrent
                  ? 'border-[var(--os-accent)] bg-[var(--os-accent)]/10'
                  : gate.unlocked
                    ? 'border-[var(--os-border)] bg-[var(--os-surface)]/85'
                    : 'border-white/10 bg-black/40 opacity-65'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 text-[10px]">
                    <span className="border border-[var(--os-border)] px-1.5 py-0.5 font-bold">
                      CH {mission.chapter}
                    </span>
                    <span className="font-semibold text-cyan-300">{mission.difficulty}</span>
                    <span className="opacity-70">CLIENT: {mission.client}</span>
                    {completed && (
                      <span className="border border-emerald-400/70 bg-emerald-400/15 px-1.5 py-0.5 font-bold text-emerald-300">
                        CLEARED
                      </span>
                    )}
                  </div>
                  <h4 className="mt-1 text-sm font-bold text-[var(--os-accent)]">
                    {mission.title}
                  </h4>
                </div>

                <div className="text-right text-[11px]">
                  <div className="font-bold text-emerald-300">₵{mission.rewards.credits}</div>
                  <div className="opacity-75">+{mission.rewards.xp} XP</div>
                </div>
              </div>

              <p className="mt-2 text-[11px] leading-relaxed opacity-85">{mission.briefing}</p>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--os-border)]/40 pt-2">
                <span className="text-[10px] opacity-70">
                  Risk {mission.riskRating}/10 &bull;{' '}
                  {mission.timeLimitSeconds ? `${mission.timeLimitSeconds}s limit` : 'No timer'}
                </span>

                {!gate.unlocked ? (
                  <span className="flex items-center gap-1 text-[10px] text-amber-300">
                    <Lock className="h-3 w-3" /> {gate.reason}
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={isCurrent}
                    onClick={() => {
                      const res = acceptMission(mission.id);
                      if (!res.ok) {
                        setFeedback(res.error ?? 'Unable to accept mission.');
                      } else {
                        setFeedback(null);
                      }
                    }}
                    className={`flex items-center gap-1.5 border px-3 py-1 text-[10px] font-bold tracking-wider transition ${
                      isCurrent
                        ? 'border-[var(--os-accent)]/50 opacity-50'
                        : 'border-[var(--os-accent)] bg-[var(--os-accent)]/15 text-[var(--os-accent)] hover:bg-[var(--os-accent)] hover:text-black'
                    }`}
                  >
                    <Play className="h-3 w-3" />
                    {isCurrent ? 'IN PROGRESS' : completed ? 'REPLAY CONTRACT' : 'ACCEPT CONTRACT'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
