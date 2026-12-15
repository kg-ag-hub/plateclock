import { Crown, Dumbbell, EyeOff, Flame, RefreshCw, Trophy, Users, Zap } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { AvatarGender, WeightUnit } from '../types';
import { AthleteAvatar } from './AthleteAvatar';

export interface LeaderboardEntry {
  username: string;
  avatarPreset: string;
  avatarGender: AvatarGender;
  level: number;
  rankTitle: string;
  totalXP: number;
  weekXP: number;
  totalWorkouts: number;
  weekWorkouts: number;
  totalVolume: number; // stored in lbs
  weekVolume: number; // stored in lbs
  totalSets: number;
  joinedAt: string;
  lastWorkoutAt: string | null;
  isCurrentUser: boolean;
  hiddenFromPublic?: boolean;
  isRedacted?: boolean;
}

interface LeaderboardResponse {
  totalRegisteredUsers: number;
  activeThisWeek: number;
  totalWorkoutsLogged: number;
  weekStartIso: string;
  entries: LeaderboardEntry[];
}

type SortMode = 'XP' | 'WEEK' | 'VOLUME';

interface LeaderboardPanelProps {
  unit: WeightUnit;
  isSignedIn: boolean;
  isHiddenSelf?: boolean;
  onOpenAuth?: () => void;
}

export function LeaderboardPanel({
  unit,
  isSignedIn,
  isHiddenSelf = false,
  onOpenAuth,
}: LeaderboardPanelProps) {
  const [data, setData] = useState<LeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortMode, setSortMode] = useState<SortMode>('XP');

  const fetchBoard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const tzOffset = new Date().getTimezoneOffset();
      const res = await fetch(`/api/leaderboard?tzOffset=${encodeURIComponent(String(tzOffset))}`, {
        credentials: 'same-origin',
      });
      if (!res.ok) {
        throw new Error(`Status ${res.status}`);
      }
      const json = (await res.json()) as LeaderboardResponse;
      setData(json);
    } catch {
      setError('Could not load live standings right now. Pull to refresh.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchBoard();
  }, [fetchBoard]);

  const sortedEntries = useMemo(() => {
    const list = [...(data?.entries ?? [])];
    if (sortMode === 'WEEK') {
      return list.sort((a, b) => {
        if (b.weekXP !== a.weekXP) return b.weekXP - a.weekXP;
        if (b.weekWorkouts !== a.weekWorkouts) return b.weekWorkouts - a.weekWorkouts;
        return b.totalXP - a.totalXP;
      });
    }
    if (sortMode === 'VOLUME') {
      return list.sort((a, b) => {
        if (b.totalVolume !== a.totalVolume) return b.totalVolume - a.totalVolume;
        return b.totalXP - a.totalXP;
      });
    }
    return list.sort((a, b) => {
      if (b.totalXP !== a.totalXP) return b.totalXP - a.totalXP;
      if (b.totalWorkouts !== a.totalWorkouts) return b.totalWorkouts - a.totalWorkouts;
      return a.joinedAt.localeCompare(b.joinedAt);
    });
  }, [data, sortMode]);

  const formatVol = (lbs: number) => {
    const val = unit === 'kg' ? Math.round(lbs / 2.20462) : Math.round(lbs);
    if (val >= 100000) return `${(val / 1000).toFixed(0)}k ${unit}`;
    if (val >= 10000) return `${(val / 1000).toFixed(1)}k ${unit}`;
    return `${val.toLocaleString()} ${unit}`;
  };

  return (
    <div className="space-y-4">
      {/* Live Circuit Community Totals */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-2xl border border-accent/30 bg-[#14141C] p-3">
          <p className="inline-flex items-center justify-center gap-1 text-[9px] font-black uppercase tracking-wider text-accent">
            <Users className="w-3 h-3" />
            REGISTERED
          </p>
          <p className="mt-1 font-display italic text-2xl font-black leading-none text-white">
            {loading && !data ? '—' : data?.totalRegisteredUsers ?? 0}
          </p>
          <p className="mt-0.5 text-[9px] font-bold text-[#7A7A86]">athletes</p>
        </div>

        <div className="rounded-2xl border border-white/8 bg-[#14141C] p-3">
          <p className="inline-flex items-center justify-center gap-1 text-[9px] font-black uppercase tracking-wider text-emerald-400">
            <Flame className="w-3 h-3" />
            THIS WEEK
          </p>
          <p className="mt-1 font-display italic text-2xl font-black leading-none text-white">
            {loading && !data ? '—' : data?.activeThisWeek ?? 0}
          </p>
          <p className="mt-0.5 text-[9px] font-bold text-[#7A7A86]">active</p>
        </div>

        <div className="rounded-2xl border border-white/8 bg-[#14141C] p-3">
          <p className="inline-flex items-center justify-center gap-1 text-[9px] font-black uppercase tracking-wider text-[#A1A1AA]">
            <Dumbbell className="w-3 h-3 text-accent" />
            SESSIONS
          </p>
          <p className="mt-1 font-display italic text-2xl font-black leading-none text-white">
            {loading && !data ? '—' : data?.totalWorkoutsLogged ?? 0}
          </p>
          <p className="mt-0.5 text-[9px] font-bold text-[#7A7A86]">logged</p>
        </div>
      </div>

      {/* Private Username Notice */}
      {isSignedIn && isHiddenSelf && (
        <div className="flex items-center gap-2 rounded-2xl border border-amber-400/35 bg-amber-500/10 px-3.5 py-2.5 text-[11px] text-amber-100">
          <EyeOff className="w-4 h-4 shrink-0 text-amber-300" />
          <span>
            <strong className="text-white">Private Mode (Default):</strong> Others see your rank &amp; stats as <strong className="text-white">Private Athlete</strong> — only you see your @username. Turn it public anytime in Settings → Workout.
          </span>
        </div>
      )}

      {/* Sort Mode Pills + Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-white/10 bg-[#0B0B10] p-1 gap-1">
          {(
            [
              { id: 'XP', label: 'All-Time XP', icon: Zap },
              { id: 'WEEK', label: 'This Week', icon: Flame },
              { id: 'VOLUME', label: 'Iron Volume', icon: Dumbbell },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSortMode(id)}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider transition ${
                sortMode === id
                  ? 'bg-accent text-accent-ink'
                  : 'text-[#8E8E98] hover:text-white'
              }`}
            >
              <Icon className="w-3 h-3" />
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void fetchBoard()}
          disabled={loading}
          className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[#A1A1AA] hover:text-white disabled:opacity-50"
        >
          <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Standings List */}
      {error ? (
        <div className="rounded-2xl border border-[#FF2A3C]/35 bg-[#1B1014] p-4 text-center text-xs text-[#FF8A95]">
          {error}
        </div>
      ) : loading && !data ? (
        <div className="space-y-2">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-16 rounded-2xl border border-white/6 bg-[#14141B] animate-pulse"
            />
          ))}
        </div>
      ) : sortedEntries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 bg-[#131319] p-6 text-center space-y-2">
          <Trophy className="w-7 h-7 text-accent mx-auto" />
          <p className="text-xs font-bold text-white">No ranked athletes yet.</p>
          <p className="text-[11px] text-[#8E8E98]">
            Sign in and log your first session to take the #1 spot!
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {sortedEntries.map((entry, idx) => {
            const rank = idx + 1;
            const isTop1 = rank === 1;
            const isTop2 = rank === 2;
            const isTop3 = rank === 3;
            const primaryText =
              sortMode === 'WEEK'
                ? `${entry.weekXP.toLocaleString()} XP`
                : sortMode === 'VOLUME'
                ? formatVol(entry.totalVolume)
                : `${entry.totalXP.toLocaleString()} XP`;
            const subText =
              sortMode === 'WEEK'
                ? `${entry.weekWorkouts} this wk • ${formatVol(entry.weekVolume)}`
                : sortMode === 'VOLUME'
                ? `${entry.totalWorkouts} sessions • ${entry.totalSets} sets`
                : `${entry.totalWorkouts} workout${entry.totalWorkouts === 1 ? '' : 's'} • LVL ${entry.level}`;

            return (
              <div
                key={`${entry.username || 'private'}-${entry.joinedAt}-${idx}`}
                className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 transition ${
                  entry.isCurrentUser
                    ? 'border-accent/60 bg-accent/10 shadow-accent-soft'
                    : isTop1
                    ? 'border-[#FACC15]/40 bg-[#18160E]'
                    : 'border-white/8 bg-[#14141B]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  {/* Rank Badge */}
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-mono-num text-xs font-black ${
                      isTop1
                        ? 'bg-[#FACC15] text-[#09090B]'
                        : isTop2
                        ? 'bg-[#CBD5E1] text-[#09090B]'
                        : isTop3
                        ? 'bg-[#D97706] text-[#09090B]'
                        : 'border border-white/10 bg-[#0D0D12] text-[#8E8E98]'
                    }`}
                  >
                    {isTop1 ? <Crown className="w-4 h-4 stroke-[2.6]" /> : `#${rank}`}
                  </div>

                  {/* 8-bit Fighter Avatar */}
                  <AthleteAvatar
                    avatarPreset={entry.avatarPreset}
                    avatarGender={entry.avatarGender}
                    level={entry.level}
                    size="sm"
                    showLevelBadge={false}
                  />

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {entry.isRedacted ? (
                        <>
                          <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-white/8 border border-white/12 px-1.5 py-0.5 text-[8px] font-black uppercase text-[#9A9AA6]">
                            <EyeOff className="w-2.5 h-2.5" />
                            PRIVATE
                          </span>
                          <span className="truncate text-xs font-extrabold text-[#B4BDCB]">
                            Private Athlete
                          </span>
                        </>
                      ) : (
                        <>
                          {entry.hiddenFromPublic && (
                            <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-amber-500/20 border border-amber-400/40 px-1.5 py-0.5 text-[8px] font-black uppercase text-amber-200">
                              <EyeOff className="w-2.5 h-2.5" />
                              HIDDEN
                            </span>
                          )}
                          <span className="truncate text-xs font-black text-white">
                            @{entry.username}
                          </span>
                        </>
                      )}
                      {entry.isCurrentUser && (
                        <span className="shrink-0 rounded bg-accent px-1.5 py-0.5 text-[8px] font-black uppercase text-accent-ink">
                          YOU
                        </span>
                      )}
                    </div>
                    <p className="truncate text-[10px] font-bold uppercase tracking-wider text-[#8E8E98]">
                      LVL {entry.level} • {entry.rankTitle}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="font-mono-num text-xs sm:text-sm font-black text-accent">
                    {primaryText}
                  </p>
                  <p className="font-mono-num text-[10px] font-bold text-[#8E8E98]">
                    {subText}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!isSignedIn && onOpenAuth && (
        <div className="rounded-2xl border border-accent/30 bg-accent/8 p-3.5 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-white/85">
            Sign in with your email to claim your spot on the Circuit Leaderboard!
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="rounded-xl bg-accent px-3 py-1.5 text-[10px] font-black uppercase tracking-wider text-accent-ink active:scale-95"
          >
            Sign In
          </button>
        </div>
      )}

      <p className="text-center text-[10px] text-[#6E6E78]">
        Only public @usernames &amp; workout stats appear here — never emails. Opt out anytime in Settings.
      </p>
    </div>
  );
}
