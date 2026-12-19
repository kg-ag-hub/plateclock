import { Activity, BarChart3, Calculator, Calendar, CheckCircle2, Cloud, Dumbbell, Settings, Timer, TrendingUp } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActiveWorkoutView } from './components/ActiveWorkoutView';
import { ActivityView, type ActivitySubTab } from './components/ActivityView';
import { AnalyticsView } from './components/AnalyticsView';
import { AthleteAvatar, resolveAvatarGender } from './components/AthleteAvatar';
import { AthleteProfileModal, type ProfileModalTab } from './components/AthleteProfileModal';
import { AuthModal, type AuthMode } from './components/AuthModal';
import { GroupClassLogModal, toLocalDateKey } from './components/GroupClassLogModal';
import { HomeView } from './components/HomeView';
import { PlateCalculatorModal } from './components/PlateCalculatorModal';
import { PostWorkoutModal } from './components/PostWorkoutModal';
import { PrivacyDisclosureModal } from './components/PrivacyDisclosureModal';
import { ProgressCoachView } from './components/ProgressCoachView';
import { RestTimerDock } from './components/RestTimerDock';
import { RoutineEditorModal } from './components/RoutineEditorModal';
import { SettingsModal } from './components/SettingsModal';
import { SetupWizardModal } from './components/SetupWizardModal';
import { SponsorsView } from './components/SponsorsView';
import { StudioClockView } from './components/StudioClockView';
import { WorkoutsHomeView } from './components/WorkoutsHomeView';
import { BUILTIN_EXERCISES, DEFAULT_SETTINGS, buildDemoSessions, estimateSessionCalories } from './data/catalog';
import type { StarterPlanTemplate } from './data/starterTemplates';
import {
  detectPRsForWorkout,
  generateSessionDebrief,
  getExerciseHistory,
} from './lib/aiCoach';
import { getEffectiveExerciseVolume } from './lib/bodyweight';
import {
  playCountdownTick,
  playGoHorn,
  playPRFanfare,
  playSetLockSound,
  unlockAudio,
} from './lib/audio';
import {
  acquireScreenWakeLock,
  clearLockScreenRestNotification,
  getLockScreenPermission,
  releaseScreenWakeLock,
  requestLockScreenPermission,
  showLockScreenRestComplete,
  showLockScreenRestUpdate,
  type LockScreenPermission,
} from './lib/lockScreenTimer';
import {
  calculateSessionXP,
  computeAthleteProfile,
  type AchievementBadge,
} from './lib/progression';
import {
  deleteCloudAccount,
  fetchCloudMe,
  logoutCloudAccount,
  pullCloudState,
  pushCloudState,
  type CloudUser,
} from './lib/cloudSync';
import { applyAccentTheme } from './lib/theme';
import {
  clearAllPlateclockData,
  clearPlanKeepHistory,
  clearSessionsAndVault,
  exportBackupJSON,
  loadActiveWorkout,
  loadCustomExercises,
  loadHistoryVault,
  loadRoutines,
  loadSessions,
  loadSettings,
  removeSessionFromVault,
  saveActiveWorkout,
  saveCustomExercises,
  saveRoutines,
  saveSessions,
  saveSettings,
  type PlateclockBackup,
} from './lib/storage';
import { getCurrentWeekKey } from './lib/week';
import {
  addRoutineToWeekday,
  applyWeekDayOverride,
  buildPlanCategories,
  clearWeekOverrides,
  getWeekdaysForRoutine,
  resolveWeekSchedule,
  resolveWeeklySchedule,
  setWeekdaysForRoutine,
  toggleRoutineOnWeekday,
  updateWeekdaySlot,
  WEEKDAY_ORDER,
  type ResolvedWeeklySchedule,
} from './lib/weeklySchedule';
import {
  computeSafeFinishSummary,
  isWorkoutIdleTimedOut,
  pauseActiveWorkout,
  resumeActiveWorkout,
  touchWorkoutActivity,
} from './lib/workoutTimer';
import type {
  ActiveWorkout,
  AppSettings,
  ExerciseDef,
  RestTimerState,
  ScheduledCalendarItem,
  SessionDebrief,
  WorkoutPlanProfile,
  WorkoutRoutine,
  WorkoutSession,
} from './types';

type MainTab = 'WORKOUT' | 'PLAN' | 'ACTIVITY' | 'ANALYTICS' | 'COACH' | 'CLOCK' | 'SPONSORS';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const INITIAL_REST_TIMER: RestTimerState = {
  active: false,
  paused: false,
  totalSeconds: 90,
  remainingSeconds: 0,
  exerciseName: '',
  setNumber: 1,
  finishedFlash: false,
};

export function App() {
  const [routines, setRoutines] = useState<WorkoutRoutine[]>(loadRoutines);
  const [sessions, setSessions] = useState<WorkoutSession[]>(loadSessions);
  const [customExercises, setCustomExercises] = useState<ExerciseDef[]>(loadCustomExercises);
  const [settings, setSettings] = useState<AppSettings>(loadSettings);
  const [activeWorkout, setActiveWorkout] = useState<ActiveWorkout | null>(loadActiveWorkout);

  const [tab, setTab] = useState<MainTab>('WORKOUT');
  const [activitySubTab, setActivitySubTab] = useState<ActivitySubTab>('HISTORY');
  const [pendingCoachAssess, setPendingCoachAssess] = useState(false);
  const [restTimer, setRestTimer] = useState<RestTimerState>(INITIAL_REST_TIMER);
  const [lockScreenPerm, setLockScreenPerm] = useState<LockScreenPermission>(getLockScreenPermission);
  const lastLockNotifSecRef = useRef<number>(-1);

  const [editingRoutine, setEditingRoutine] = useState<WorkoutRoutine | null | undefined>(undefined);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileModalTab, setProfileModalTab] = useState<ProfileModalTab>('FIGHTER');
  const openProfileModal = (initial: ProfileModalTab = 'FIGHTER') => {
    setProfileModalTab(initial);
    setProfileModalOpen(true);
  };
  const [quickClassModal, setQuickClassModal] = useState<{
    open: boolean;
    routineId?: string;
    classTypeId?: string;
    durationMinutes?: number;
    customLabel?: string;
  }>({ open: false });
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthMode>('signin');
  const openAuthModal = (mode: AuthMode = 'signin') => {
    setAuthModalMode(mode);
    setAuthModalOpen(true);
  };
  const [disclosureOpen, setDisclosureOpen] = useState(false);
  const [cloudUser, setCloudUser] = useState<CloudUser | null>(null);
  const [cloudConfigured, setCloudConfigured] = useState({ db: false, email: false });
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const pendingDeletedSessionIdsRef = useRef<string[]>([]);
  const skipNextCloudPushRef = useRef<boolean>(false);
  const isHydratingCloudRef = useRef<boolean>(false);
  const pendingCloudRetryRef = useRef<boolean>(false);
  const lastCloudUpdatedAtRef = useRef<string | null>(null);
  const lastForegroundPullMsRef = useRef<number>(0);
  const [installPromptEvent, setInstallPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalledApp, setIsInstalledApp] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true
    );
  });
  const [plateCalcModal, setPlateCalcModal] = useState<{
    open: boolean;
    initialWeight?: number;
    initialBarId?: string;
    onApply?: (weight: number) => void;
  }>({ open: false });
  const [createPlanModalOpen, setCreatePlanModalOpen] = useState(false);
  const [completedSummary, setCompletedSummary] = useState<{
    session: WorkoutSession;
    debrief: SessionDebrief;
    baselineUpdated: boolean;
    planChanges?: string[];
    xpEarned: number;
    leveledUpTo: number | null;
    newBadges: AchievementBadge[];
  } | null>(null);

  const allExercises = useMemo(
    () => [...BUILTIN_EXERCISES, ...customExercises],
    [customExercises]
  );

  const athleteProfile = useMemo(
    () => computeAthleteProfile(sessions, settings),
    [sessions, settings]
  );

  // Resolve saved plans list (backwards-compatible for single-plan accounts)
  const { savedPlans, activePlanId } = useMemo(() => {
    const existing = Array.isArray(settings.savedPlans) ? settings.savedPlans : [];
    if (existing.length === 0) {
      const primaryId = settings.activePlanId || 'plan-primary';
      return {
        activePlanId: primaryId,
        savedPlans: [
          {
            id: primaryId,
            name: settings.planName || 'MY WORKOUT PLAN',
            location: settings.workoutLocation,
            weeklyGoalDays: settings.weeklyGoalDays || routines.length || 4,
            routines,
            updatedAt: new Date().toISOString(),
          },
        ] as WorkoutPlanProfile[],
      };
    }
    const activeId =
      settings.activePlanId && existing.some((p) => p.id === settings.activePlanId)
        ? settings.activePlanId
        : existing[0].id;
    // Always reflect live active routines on the active plan entry
    return {
      activePlanId: activeId,
      savedPlans: existing.map((p) =>
        p.id === activeId
          ? {
              ...p,
              name: settings.planName || p.name,
              location: settings.workoutLocation,
              weeklyGoalDays: routines.length || p.weeklyGoalDays,
              routines,
            }
          : p
      ),
    };
  }, [settings.savedPlans, settings.activePlanId, settings.planName, settings.workoutLocation, settings.weeklyGoalDays, routines]);

  // Unified pool of workouts across ALL Plan Categories + single unified SUN-SAT Weekly Schedule
  const allSavedRoutines = useMemo(
    () =>
      buildPlanCategories(savedPlans, activePlanId, routines, settings.planName).flatMap(
        (cat) => cat.routines
      ),
    [savedPlans, activePlanId, routines, settings.planName]
  );

  const resolvedWeeklySchedule = useMemo(
    () => resolveWeeklySchedule(allSavedRoutines, settings.weeklySchedule, routines),
    [allSavedRoutines, settings.weeklySchedule, routines]
  );

  // Apply chosen Studio Accent Color immediately
  useEffect(() => {
    applyAccentTheme(settings.accentTheme ?? 'gold');
  }, [settings.accentTheme]);

  // Listen for Android / Chrome native PWA install prompt
  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPromptEvent(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstallPromptEvent(null);
      setIsInstalledApp(true);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const handleInstallApp = async () => {
    if (!installPromptEvent) return false;
    await installPromptEvent.prompt();
    const choice = await installPromptEvent.userChoice.catch(() => ({ outcome: 'dismissed' as const }));
    setInstallPromptEvent(null);
    if (choice.outcome === 'accepted') {
      setIsInstalledApp(true);
      return true;
    }
    return false;
  };

  // Sync to localStorage
  useEffect(() => saveRoutines(routines), [routines]);
  useEffect(() => saveSessions(sessions), [sessions]);
  useEffect(() => saveCustomExercises(customExercises), [customExercises]);
  useEffect(() => saveSettings(settings), [settings]);
  useEffect(() => saveActiveWorkout(activeWorkout), [activeWorkout]);

  // Shared helper to apply freshly pulled cloud state cleanly (cloud wins on matching session IDs!)
  const applyCloudSnapshot = (
    cloud: Awaited<ReturnType<typeof pullCloudState>>,
    authedUser: CloudUser
  ) => {
    skipNextCloudPushRef.current = true;
    if (cloud.updatedAt) {
      lastCloudUpdatedAtRef.current = cloud.updatedAt;
    }
    if (Array.isArray(cloud.routines) && cloud.routines.length > 0) {
      setRoutines(cloud.routines);
    }
    if (Array.isArray(cloud.customExercises)) {
      setCustomExercises(cloud.customExercises);
    }
    if (cloud.settings) {
      setSettings((prev) => ({
        ...prev,
        ...cloud.settings,
        email: authedUser.email,
        userId: authedUser.username || prev.userId,
        geminiApiKey: prev.geminiApiKey, // always keep local device API key
        setupCompleted: true,
        setupVersion: 3,
      }));
      setCreatePlanModalOpen(false);
    }
    // Merge local & cloud sessions (cloud wins on same ID so cross-device edits/fixes apply cleanly,
    // while offline-only local sessions are still preserved!)
    const cloudClearedMs = cloud.settings?.historyClearedAt
      ? new Date(cloud.settings.historyClearedAt).getTime()
      : 0;
    if (cloudClearedMs > 0) {
      clearSessionsAndVault();
    }
    const staleDemoCloudIds = (cloud.sessions ?? [])
      .filter((s) => s.id.startsWith('demo-'))
      .map((s) => s.id);
    if (staleDemoCloudIds.length > 0) {
      pendingDeletedSessionIdsRef.current.push(...staleDemoCloudIds);
    }
    setSessions((prev) => {
      const byId = new Map<string, WorkoutSession>();
      for (const s of prev) {
        if (s.id.startsWith('demo-')) continue;
        if (!cloudClearedMs || new Date(s.completedAt).getTime() >= cloudClearedMs) {
          byId.set(s.id, s);
        }
      }
      for (const s of cloud.sessions ?? []) {
        if (s.id.startsWith('demo-')) continue;
        if (!cloudClearedMs || new Date(s.completedAt).getTime() >= cloudClearedMs) {
          byId.set(s.id, s);
        }
      }
      const merged = Array.from(byId.values()).sort(
        (a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
      );
      if (merged.length > 0) saveSessions(merged);
      return merged;
    });
  };

  // Hydrate cloud auth session on boot and pull synced state if logged in
  const hydrateFromCloud = async (authedUser: CloudUser) => {
    isHydratingCloudRef.current = true;
    setCloudSyncStatus('syncing');
    try {
      const cloud = await pullCloudState();
      if (cloud.hasCloudData) {
        applyCloudSnapshot(cloud, authedUser);
        setCloudUser(authedUser);
        setCloudSyncStatus('synced');
      } else {
        // Brand-new cloud account -> upload current local plan, settings & sessions immediately!
        skipNextCloudPushRef.current = true;
        const nextSettings: AppSettings = {
          ...settings,
          email: authedUser.email,
          userId: authedUser.username || settings.userId,
        };
        setSettings(nextSettings);
        const pushed = await pushCloudState({
          settings: nextSettings,
          routines,
          customExercises,
          sessions,
        });
        lastCloudUpdatedAtRef.current = pushed.updatedAt;
        setCloudUser(authedUser);
        setCloudSyncStatus('synced');
      }
    } catch {
      setCloudUser(authedUser);
      setCloudSyncStatus('error');
    } finally {
      isHydratingCloudRef.current = false;
    }
  };

  useEffect(() => {
    let alive = true;
    void fetchCloudMe().then((res) => {
      if (!alive) return;
      setCloudConfigured(res.configured);
      if (res.user) {
        void hydrateFromCloud(res.user);
      }
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced background cloud push whenever signed-in user updates plan, settings, or sessions
  useEffect(() => {
    if (!cloudUser || isHydratingCloudRef.current) return;
    if (skipNextCloudPushRef.current) {
      skipNextCloudPushRef.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      setCloudSyncStatus('syncing');
      const deletedIds = [...pendingDeletedSessionIdsRef.current];
      pendingDeletedSessionIdsRef.current = [];
      void pushCloudState({
        settings: { ...settings, activePlanId, savedPlans },
        routines,
        customExercises,
        sessions: sessions.filter((s) => !s.id.startsWith('demo-')),
        deletedSessionIds: deletedIds.length > 0 ? deletedIds : undefined,
      })
        .then((res) => {
          lastCloudUpdatedAtRef.current = res.updatedAt;
          pendingCloudRetryRef.current = false;
          setCloudSyncStatus('synced');
        })
        .catch(() => {
          pendingCloudRetryRef.current = true;
          setCloudSyncStatus('error');
        });
    }, 900);
    return () => window.clearTimeout(timer);
  }, [cloudUser, routines, sessions, customExercises, settings]);

  // Auto-retry failed pushes AND auto-pull fresher cloud edits whenever user switches back to an idle tab or phone PWA!
  useEffect(() => {
    if (!cloudUser) return;
    const syncOnForeground = () => {
      if (isHydratingCloudRef.current) return;
      if (pendingCloudRetryRef.current) {
        setCloudSyncStatus('syncing');
        void pushCloudState({
          settings: { ...settings, activePlanId, savedPlans },
          routines,
          customExercises,
          sessions: sessions.filter((s) => !s.id.startsWith('demo-')),
        })
          .then((res) => {
            lastCloudUpdatedAtRef.current = res.updatedAt;
            pendingCloudRetryRef.current = false;
            setCloudSyncStatus('synced');
          })
          .catch(() => {
            pendingCloudRetryRef.current = true;
            setCloudSyncStatus('error');
          });
        return;
      }

      // Throttle foreground pull checks to at most once every 10 seconds
      const nowMs = Date.now();
      if (nowMs - lastForegroundPullMsRef.current < 10000) return;
      lastForegroundPullMsRef.current = nowMs;

      void pullCloudState()
        .then((cloud) => {
          if (
            cloud.hasCloudData &&
            cloud.updatedAt &&
            cloud.updatedAt !== lastCloudUpdatedAtRef.current
          ) {
            isHydratingCloudRef.current = true;
            try {
              applyCloudSnapshot(cloud, cloudUser);
              setCloudSyncStatus('synced');
            } finally {
              isHydratingCloudRef.current = false;
            }
          }
        })
        .catch(() => {
          // Silent — offline or transient network blip; keep local state intact
        });
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') syncOnForeground();
    };
    window.addEventListener('online', syncOnForeground);
    window.addEventListener('focus', syncOnForeground);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('online', syncOnForeground);
      window.removeEventListener('focus', syncOnForeground);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [cloudUser, settings, activePlanId, savedPlans, routines, customExercises, sessions]);

  // Keep phone screen wake-locked during active workouts (re-acquires automatically when returning to app)
  useEffect(() => {
    if (!activeWorkout) {
      void releaseScreenWakeLock();
      return;
    }
    void acquireScreenWakeLock();
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        void acquireScreenWakeLock();
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [Boolean(activeWorkout)]);

  // Rest countdown interval engine (wall-clock endsAtMs + Android Lock-Screen notifications)
  useEffect(() => {
    if (!restTimer.active || restTimer.paused) return;

    const tick = () => {
      setRestTimer((prev) => {
        if (!prev.active || prev.paused) return prev;
        const nextRemaining = prev.endsAtMs
          ? Math.max(0, Math.ceil((prev.endsAtMs - Date.now()) / 1000))
          : prev.remainingSeconds - 1;

        if (nextRemaining === prev.remainingSeconds && nextRemaining > 0) {
          return prev;
        }

        if (nextRemaining > 0 && nextRemaining <= 3) {
          playCountdownTick(settings.soundEnabled, settings.hapticsEnabled);
        }

        if (nextRemaining <= 0) {
          playGoHorn(settings.soundEnabled, settings.hapticsEnabled);
          void showLockScreenRestComplete({
            exerciseName: prev.exerciseName,
            setNumber: prev.setNumber,
          });
          lastLockNotifSecRef.current = -1;
          return {
            ...prev,
            active: false,
            remainingSeconds: 0,
            endsAtMs: undefined,
            finishedFlash: true,
          };
        }

        // Update lock-screen countdown cleanly every 5s or in the final 5s
        if (
          lastLockNotifSecRef.current === -1 ||
          nextRemaining <= 5 ||
          Math.abs(lastLockNotifSecRef.current - nextRemaining) >= 5
        ) {
          lastLockNotifSecRef.current = nextRemaining;
          void showLockScreenRestUpdate({
            remainingSeconds: nextRemaining,
            endsAtMs: prev.endsAtMs,
            exerciseName: prev.exerciseName,
            setNumber: prev.setNumber,
          });
        }

        return { ...prev, remainingSeconds: nextRemaining };
      });
    };

    const id = window.setInterval(tick, 500);
    const onWakeOrSleep = () => {
      if (document.visibilityState === 'visible') {
        tick();
      } else if (restTimer.active && !restTimer.paused) {
        // Immediately refresh lock-screen notification the instant user locks their phone!
        const rem = restTimer.endsAtMs
          ? Math.max(0, Math.ceil((restTimer.endsAtMs - Date.now()) / 1000))
          : restTimer.remainingSeconds;
        if (rem > 0) {
          void showLockScreenRestUpdate({
            remainingSeconds: rem,
            endsAtMs: restTimer.endsAtMs,
            exerciseName: restTimer.exerciseName,
            setNumber: restTimer.setNumber,
          });
        }
      }
    };
    document.addEventListener('visibilitychange', onWakeOrSleep);

    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onWakeOrSleep);
    };
  }, [
    restTimer.active,
    restTimer.paused,
    restTimer.endsAtMs,
    restTimer.exerciseName,
    restTimer.setNumber,
    settings.soundEnabled,
    settings.hapticsEnabled,
  ]);

  // Auto-dismiss GO! flash after 3.5s
  useEffect(() => {
    if (!restTimer.finishedFlash) return;
    const id = window.setTimeout(() => {
      setRestTimer((prev) => ({ ...prev, finishedFlash: false }));
    }, 3500);
    return () => window.clearTimeout(id);
  }, [restTimer.finishedFlash]);

  const handleEnableLockScreen = async () => {
    unlockAudio();
    const perm = await requestLockScreenPermission();
    setLockScreenPerm(perm);
    if (perm === 'granted') {
      playSetLockSound(settings.soundEnabled, settings.hapticsEnabled);
      if (restTimer.active) {
        void showLockScreenRestUpdate({
          remainingSeconds: restTimer.remainingSeconds,
          endsAtMs: restTimer.endsAtMs,
          exerciseName: restTimer.exerciseName,
          setNumber: restTimer.setNumber,
          paused: restTimer.paused,
        });
      }
    }
  };

  const fireRestClock = (seconds: number, exerciseName: string, setNumber: number) => {
    unlockAudio();
    const endsAtMs = Date.now() + seconds * 1000;
    lastLockNotifSecRef.current = seconds;
    setRestTimer({
      active: true,
      paused: false,
      totalSeconds: seconds,
      remainingSeconds: seconds,
      endsAtMs,
      exerciseName,
      setNumber,
      finishedFlash: false,
    });
    void showLockScreenRestUpdate({
      remainingSeconds: seconds,
      endsAtMs,
      exerciseName,
      setNumber,
    });
  };

  const handleAdjustRest = (delta: number) => {
    unlockAudio();
    setRestTimer((prev) => {
      const nextRemaining = Math.max(1, prev.remainingSeconds + delta);
      const nextEndsAt = prev.paused ? undefined : Date.now() + nextRemaining * 1000;
      lastLockNotifSecRef.current = nextRemaining;
      void showLockScreenRestUpdate({
        remainingSeconds: nextRemaining,
        endsAtMs: nextEndsAt,
        exerciseName: prev.exerciseName,
        setNumber: prev.setNumber,
        paused: prev.paused,
      });
      return {
        ...prev,
        totalSeconds: Math.max(5, prev.totalSeconds + Math.max(0, delta)),
        remainingSeconds: nextRemaining,
        endsAtMs: nextEndsAt,
      };
    });
  };

  const handleTogglePauseRest = () => {
    unlockAudio();
    setRestTimer((prev) => {
      const nextPaused = !prev.paused;
      const nextEndsAt = nextPaused ? undefined : Date.now() + prev.remainingSeconds * 1000;
      void showLockScreenRestUpdate({
        remainingSeconds: prev.remainingSeconds,
        endsAtMs: nextEndsAt,
        exerciseName: prev.exerciseName,
        setNumber: prev.setNumber,
        paused: nextPaused,
      });
      return {
        ...prev,
        paused: nextPaused,
        endsAtMs: nextEndsAt,
      };
    });
  };

  const handleSkipRest = () => {
    lastLockNotifSecRef.current = -1;
    void clearLockScreenRestNotification();
    setRestTimer(INITIAL_REST_TIMER);
  };

  const requestStartRoutine = (routine: WorkoutRoutine) => {
    if (routine.tag === 'GROUP CLASS' && routine.classMeta) {
      setQuickClassModal({
        open: true,
        routineId: routine.id,
        classTypeId: routine.classMeta.classTypeId,
        durationMinutes: routine.classMeta.durationMinutes,
        customLabel: routine.classMeta.customLabel,
      });
      return;
    }
    launchActiveSession(routine);
  };

  const getLinkedDayNames = (target: WorkoutRoutine | null | undefined): string[] => {
    if (!target?.repeatGroupId) return [];
    return routines
      .map((r, idx) => ({ r, idx }))
      .filter(({ r }) => r.id !== target.id && r.repeatGroupId === target.repeatGroupId)
      .map(({ idx }) => `Day ${idx + 1}`);
  };

  const cleanupOrphanRepeatGroups = (list: WorkoutRoutine[]): WorkoutRoutine[] => {
    const counts = new Map<string, number>();
    for (const r of list) {
      if (r.repeatGroupId) {
        counts.set(r.repeatGroupId, (counts.get(r.repeatGroupId) ?? 0) + 1);
      }
    }
    return list.map((r) =>
      r.repeatGroupId && (counts.get(r.repeatGroupId) ?? 0) < 2
        ? { ...r, repeatGroupId: undefined }
        : r
    );
  };

  const syncRoutineToGroup = (
    prev: WorkoutRoutine[],
    updated: WorkoutRoutine,
    opts?: { markPerformedAt?: string }
  ): WorkoutRoutine[] => {
    const groupId = updated.repeatGroupId;
    const next = prev.map((r) => {
      if (r.id === updated.id) {
        return {
          ...updated,
          lastPerformedAt: opts?.markPerformedAt ?? updated.lastPerformedAt,
        };
      }
      if (groupId && r.repeatGroupId === groupId) {
        // Keep sibling day's own id, DAY name, and scheduledWeekday; sync exercises & classMeta
        return {
          ...r,
          tag: updated.tag,
          subtitle: updated.subtitle,
          classMeta: updated.classMeta ? { ...updated.classMeta } : undefined,
          exercises: updated.exercises.map((ex, i) => ({
            ...ex,
            id: `re-sync-${r.id}-${i}-${ex.exerciseId}`,
            sets: ex.sets.map((s) => ({ ...s })),
          })),
        };
      }
      return r;
    });
    return cleanupOrphanRepeatGroups(next);
  };

  const launchActiveSession = (routine: WorkoutRoutine) => {
    const exMap = new Map(allExercises.map((e) => [e.id, e]));

    const nowIso = new Date().toISOString();
    const built: ActiveWorkout = {
      routineId: routine.id,
      routineName: routine.name,
      tag: routine.tag,
      startedAt: nowIso,
      lastActivityAt: nowIso,
      pausedSeconds: 0,
      exercises: routine.exercises.map((re) => {
        const def = exMap.get(re.exerciseId);
        const history = getExerciseHistory(re.exerciseId, sessions);
        const lastLogged = history[history.length - 1];

        const bwPercent =
          re.bwPercent !== undefined
            ? re.bwPercent
            : def?.isBodyweight
            ? def.defaultBwPercent ?? 100
            : undefined;

        return {
          id: `lex-${re.id}-${Date.now().toString(36)}`,
          exerciseId: re.exerciseId,
          exerciseName: def?.name ?? re.exerciseId,
          muscle: def?.muscle ?? 'CHEST & TRICEPS',
          figure: def?.figure,
          trackingMode: def?.trackingMode,
          bwPercent,
          restSeconds: re.restSeconds,
          sets: re.sets.map((bSet, idx) => {
            const prevSet = lastLogged?.sets[idx];
            return {
              id: `set-${re.id}-${idx}-${Date.now().toString(36)}`,
              weight: bSet.weight,
              reps: bSet.reps,
              completed: false,
              prevWeight: prevSet?.weight ?? bSet.weight,
              prevReps: prevSet?.reps ?? bSet.reps,
            };
          }),
        };
      }),
    };

    setActiveWorkout(built);
    setTab('WORKOUT');
  };

  const handleConfirmSet = (exerciseIdx: number, setIdx: number) => {
    if (!activeWorkout) return;
    const targetEx = activeWorkout.exercises[exerciseIdx];
    const targetSet = targetEx?.sets[setIdx];
    if (!targetEx || !targetSet) return;

    const nowCompleting = !targetSet.completed;

    const updated: ActiveWorkout = {
      ...activeWorkout,
      exercises: activeWorkout.exercises.map((ex, i) =>
        i !== exerciseIdx
          ? ex
          : {
              ...ex,
              doneEarly: false,
              skipped: false,
              sets: ex.sets.map((s, si) =>
                si !== setIdx
                  ? s
                  : {
                      ...s,
                      completed: nowCompleting,
                      completedAt: nowCompleting ? new Date().toISOString() : undefined,
                    }
              ),
            }
      ),
    };

    setActiveWorkout(touchWorkoutActivity(updated));

    if (nowCompleting) {
      playSetLockSound(settings.soundEnabled, settings.hapticsEnabled);
      if (settings.autoStartRestTimer && targetEx.restSeconds > 0) {
        fireRestClock(targetEx.restSeconds, targetEx.exerciseName, setIdx + 1);
      }
    }
  };

  // Auto-pause active workout after 15 minutes of zero lifting/editing activity
  // so forgetting to hit Finish NEVER racks up hours or phantom calories!
  useEffect(() => {
    if (!activeWorkout || activeWorkout.pausedAt) return;
    const checkIdle = () => {
      setActiveWorkout((prev) => {
        if (!prev || prev.pausedAt) return prev;
        if (!isWorkoutIdleTimedOut(prev)) return prev;
        void clearLockScreenRestNotification();
        void releaseScreenWakeLock();
        return pauseActiveWorkout(prev, { autoIdle: true });
      });
    };
    checkIdle();
    const id = window.setInterval(checkIdle, 15000);
    const onWake = () => {
      if (document.visibilityState === 'visible') checkIdle();
    };
    document.addEventListener('visibilitychange', onWake);
    window.addEventListener('focus', checkIdle);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onWake);
      window.removeEventListener('focus', checkIdle);
    };
  }, [activeWorkout?.startedAt, activeWorkout?.pausedAt, activeWorkout?.lastActivityAt]);

  const handleUpdateActiveWorkout = (updated: ActiveWorkout) => {
    setActiveWorkout(touchWorkoutActivity(updated));
  };

  const handleTogglePauseWorkout = () => {
    setActiveWorkout((prev) => {
      if (!prev) return prev;
      if (prev.pausedAt) {
        return resumeActiveWorkout(prev);
      }
      handleSkipRest();
      void releaseScreenWakeLock();
      return pauseActiveWorkout(prev, { autoIdle: false });
    });
  };

  const handleFinishWorkout = () => {
    if (!activeWorkout) return;

    const { durationSeconds, completedAt } = computeSafeFinishSummary(activeWorkout);

    const effBw = settings.bodyWeight > 0 ? settings.bodyWeight : 185;
    const totalVolume = activeWorkout.exercises.reduce(
      (sum, ex) => sum + getEffectiveExerciseVolume(ex, effBw, true),
      0
    );
    const cardioMinutes = activeWorkout.exercises.reduce(
      (sum, ex) =>
        ex.trackingMode === 'distance_time'
          ? sum + ex.sets.filter((s) => s.completed).reduce((m, s) => m + s.reps, 0)
          : sum,
      0
    );
    const totalSets = activeWorkout.exercises.reduce(
      (sum, ex) => sum + ex.sets.filter((s) => s.completed).length,
      0
    );
    const totalReps = activeWorkout.exercises.reduce(
      (sum, ex) => sum + ex.sets.filter((s) => s.completed).reduce((r, s) => r + s.reps, 0),
      0
    );
    const estimatedCalories = estimateSessionCalories({
      durationSeconds,
      tag: activeWorkout.tag,
      totalVolume,
      totalSets,
      bodyWeight: settings.bodyWeight,
      unit: settings.unit,
      gender: settings.gender,
      cardioMinutes,
      exercises: activeWorkout.exercises,
    });

    const prs = detectPRsForWorkout(activeWorkout.exercises, sessions);

    const newSession: WorkoutSession = {
      id: `session-${Date.now().toString(36)}`,
      routineId: activeWorkout.routineId,
      routineName: activeWorkout.routineName,
      tag: activeWorkout.tag,
      startedAt: activeWorkout.startedAt,
      completedAt,
      durationSeconds,
      totalVolume,
      totalReps,
      totalSets,
      estimatedCalories,
      caloriesModel: 'net_v2',
      exercises: activeWorkout.exercises,
      prs,
    };

    const debrief = generateSessionDebrief(newSession, sessions, settings.unit);
    const priorProfile = computeAthleteProfile(sessions, settings);
    const nextSessions = [newSession, ...sessions];
    const nextProfile = computeAthleteProfile(nextSessions, settings);
    const xpEarned = calculateSessionXP(newSession, settings.unit);
    const leveledUpTo = nextProfile.level > priorProfile.level ? nextProfile.level : null;
    const priorUnlocked = new Set(priorProfile.badges.filter((b) => b.unlocked).map((b) => b.id));
    const newBadges = nextProfile.badges.filter((b) => b.unlocked && !priorUnlocked.has(b.id));

    // Detect whether today's live workout differed from the saved Plan routine
    // (added/deleted moves, reordered exercises, changed weights/reps/set counts/BW%/rest)
    const matchedPlanRoutine = allSavedRoutines.find((r) => r.id === activeWorkout.routineId);
    const planChanges: string[] = [];
    if (matchedPlanRoutine && matchedPlanRoutine.tag !== 'GROUP CLASS') {
      const origExs = matchedPlanRoutine.exercises;
      const newExs = activeWorkout.exercises;
      const origIds = origExs.map((e) => e.exerciseId);
      const newIds = newExs.map((e) => e.exerciseId);

      const addedCount = newIds.filter((id) => !origIds.includes(id)).length;
      const removedCount = origIds.filter((id) => !newIds.includes(id)).length;
      if (addedCount > 0) {
        planChanges.push(`+${addedCount} ${addedCount === 1 ? 'exercise' : 'exercises'} added`);
      }
      if (removedCount > 0) {
        planChanges.push(`${removedCount} ${removedCount === 1 ? 'exercise' : 'exercises'} deleted`);
      }

      // Check if order of shared exercises changed
      const commonOrig = origIds.filter((id) => newIds.includes(id));
      const commonNew = newIds.filter((id) => origIds.includes(id));
      if (
        commonOrig.length === commonNew.length &&
        commonOrig.some((id, idx) => id !== commonNew[idx])
      ) {
        planChanges.push('order changed');
      }

      // Check if weights, reps, set counts, BW%, or rest timers changed on any shared move
      let weightsOrSetsChanged = false;
      let restChanged = false;
      for (const nex of newExs) {
        if (nex.skipped) continue;
        const oex = origExs.find((e) => e.exerciseId === nex.exerciseId);
        if (!oex) continue;
        if (oex.restSeconds !== nex.restSeconds) restChanged = true;
        if (oex.sets.length !== nex.sets.length) {
          weightsOrSetsChanged = true;
        } else {
          for (let si = 0; si < nex.sets.length; si++) {
            if (
              oex.sets[si].weight !== nex.sets[si].weight ||
              oex.sets[si].reps !== nex.sets[si].reps
            ) {
              weightsOrSetsChanged = true;
              break;
            }
          }
        }
        if (
          oex.bwPercent !== undefined &&
          nex.bwPercent !== undefined &&
          oex.bwPercent !== nex.bwPercent
        ) {
          weightsOrSetsChanged = true;
        }
      }
      if (weightsOrSetsChanged) planChanges.push('weights/reps/sets updated');
      if (restChanged) planChanges.push('rest timer updated');
    }

    // Sessions strictly record accurate workout history — never overwrite the user's Workout Plan automatically!
    const baselineUpdated = false;
    const nextRoutines = routines.map((r) =>
      r.id === activeWorkout.routineId ? { ...r, lastPerformedAt: completedAt } : r
    );
    setRoutines(nextRoutines);

    if (prs.length > 0 || newBadges.length > 0 || leveledUpTo) {
      playPRFanfare(settings.soundEnabled, settings.hapticsEnabled);
    } else {
      playGoHorn(settings.soundEnabled, settings.hapticsEnabled);
    }

    // Immediately persist to localStorage + protected History Vault so nothing can be lost
    saveSessions(nextSessions);
    saveRoutines(nextRoutines);
    saveActiveWorkout(null);

    // Immediately push completed workout to Cloudflare D1 cloud (zero debounce wait!)
    if (cloudUser && !isHydratingCloudRef.current) {
      skipNextCloudPushRef.current = true;
      setCloudSyncStatus('syncing');
      const nextSavedPlans = savedPlans.map((p) =>
        p.id === activePlanId ? { ...p, routines: nextRoutines } : p
      );
      void pushCloudState({
        settings: { ...settings, activePlanId, savedPlans: nextSavedPlans },
        routines: nextRoutines,
        customExercises,
        sessions: nextSessions.filter((s) => !s.id.startsWith('demo-')),
      })
        .then((res) => {
          lastCloudUpdatedAtRef.current = res.updatedAt;
          pendingCloudRetryRef.current = false;
          setCloudSyncStatus('synced');
        })
        .catch(() => {
          pendingCloudRetryRef.current = true;
          setCloudSyncStatus('error');
        });
    }

    setSessions(nextSessions);
    setActiveWorkout(null);
    void clearLockScreenRestNotification();
    void releaseScreenWakeLock();
    setRestTimer(INITIAL_REST_TIMER);
    setCompletedSummary({
      session: newSession,
      debrief,
      baselineUpdated,
      planChanges,
      xpEarned,
      leveledUpTo,
      newBadges,
    });
    setTab('WORKOUT');
  };

  const handleApplySessionToPlan = () => {
    if (!completedSummary) return;
    const sess = completedSummary.session;
    const targetRoutine = allSavedRoutines.find((r) => r.id === sess.routineId);
    if (!targetRoutine || targetRoutine.tag === 'GROUP CLASS') return;

    const exMap = new Map(allExercises.map((e) => [e.id, e]));
    const updatedExercises = sess.exercises.map((lex, idx) => {
      // If a move was only skipped today, preserve its original planned sets/rest cleanly
      const origMatch = targetRoutine.exercises.find((e) => e.exerciseId === lex.exerciseId);
      if (lex.skipped && origMatch) {
        return {
          ...origMatch,
          sets: origMatch.sets.map((s) => ({ ...s })),
        };
      }
      return {
        id: origMatch?.id ?? `re-upd-${Date.now().toString(36)}-${idx}`,
        exerciseId: lex.exerciseId,
        restSeconds: lex.restSeconds,
        bwPercent: lex.bwPercent,
        sets: lex.sets.map((s) => ({ weight: s.weight, reps: s.reps })),
      };
    });

    const newSubtitle = updatedExercises
      .slice(0, 4)
      .map((re) => exMap.get(re.exerciseId)?.name ?? re.exerciseId)
      .join(', ');

    const updatedRoutine: WorkoutRoutine = {
      ...targetRoutine,
      subtitle: newSubtitle || targetRoutine.subtitle,
      exercises: updatedExercises,
      lastPerformedAt: sess.completedAt,
    };

    const inActivePlan = routines.some((r) => r.id === updatedRoutine.id);
    const nextActiveRoutines = inActivePlan
      ? syncRoutineToGroup(routines, updatedRoutine)
      : routines;
    if (inActivePlan) {
      setRoutines(nextActiveRoutines);
    }

    const nowIso = new Date().toISOString();
    const nextSavedPlans = savedPlans.map((plan) => {
      if (plan.id === activePlanId) {
        return { ...plan, routines: nextActiveRoutines, updatedAt: nowIso };
      }
      if (plan.routines.some((r) => r.id === updatedRoutine.id)) {
        return {
          ...plan,
          routines: syncRoutineToGroup(plan.routines, updatedRoutine),
          updatedAt: nowIso,
        };
      }
      return plan;
    });

    setSettings((prev) => ({
      ...prev,
      activePlanId,
      savedPlans: nextSavedPlans,
    }));

    setCompletedSummary((prev) => (prev ? { ...prev, baselineUpdated: true } : prev));
  };

  const handleSaveRoutine = (
    routine: WorkoutRoutine,
    linkWithRoutineId?: string,
    assignedWeekdays?: number[]
  ) => {
    setRoutines((prev) => {
      let working = prev;
      let nextRoutine = routine;

      if (linkWithRoutineId) {
        const target = prev.find((r) => r.id === linkWithRoutineId);
        if (target) {
          const sharedGroupId =
            target.repeatGroupId ?? `grp-${Date.now().toString(36)}`;
          nextRoutine = { ...routine, repeatGroupId: sharedGroupId };
          working = prev.map((r) =>
            r.id === target.id ? { ...r, repeatGroupId: sharedGroupId } : r
          );
        }
      }

      const exists = working.some((r) => r.id === nextRoutine.id);
      if (exists) {
        return syncRoutineToGroup(working, nextRoutine);
      }
      return cleanupOrphanRepeatGroups([nextRoutine, ...working]);
    });

    if (Array.isArray(assignedWeekdays)) {
      const nextSchedule = setWeekdaysForRoutine(
        resolvedWeeklySchedule,
        routine.id,
        assignedWeekdays
      );
      commitWeeklySchedule(nextSchedule);
    }
    setEditingRoutine(undefined);
  };

  const handleSyncMatchingDays = (
    pairs: Array<{ sourceId: string; targetId: string }>
  ) => {
    if (pairs.length === 0) return;
    const stamp = Date.now().toString(36);
    setRoutines((prev) => {
      const next = prev.map((r) => ({ ...r }));
      pairs.forEach((pair, pIdx) => {
        const srcIdx = next.findIndex((r) => r.id === pair.sourceId);
        const tgtIdx = next.findIndex((r) => r.id === pair.targetId);
        if (srcIdx === -1 || tgtIdx === -1) return;
        const src = next[srcIdx];
        const groupId = src.repeatGroupId ?? `grp-sync-${srcIdx + 1}-${pIdx}-${stamp}`;
        next[srcIdx] = { ...src, repeatGroupId: groupId };
        next[tgtIdx] = {
          ...next[tgtIdx],
          repeatGroupId: groupId,
          subtitle: src.subtitle,
          exercises: src.exercises.map((ex, i) => ({
            ...ex,
            id: `re-sync-${next[tgtIdx].id}-${i}-${ex.exerciseId}`,
            sets: ex.sets.map((s) => ({ ...s })),
          })),
        };
      });
      return next;
    });
  };

  const handleDuplicateRoutine = (routine: WorkoutRoutine) => {
    const copy: WorkoutRoutine = {
      ...routine,
      id: `routine-${Date.now().toString(36)}`,
      name: `${routine.name} (COPY)`,
      createdAt: new Date().toISOString(),
      exercises: routine.exercises.map((e, i) => ({
        ...e,
        id: `re-copy-${Date.now().toString(36)}-${i}`,
        sets: e.sets.map((s) => ({ ...s })),
      })),
    };
    setRoutines((prev) => [copy, ...prev]);
  };

  const handleLoadDemoHistory = () => {
    const demo = buildDemoSessions();
    setSessions((prev) => {
      const existingIds = new Set(prev.map((s) => s.id));
      const fresh = demo.filter((d) => !existingIds.has(d.id));
      return [...prev, ...fresh].sort(
        (a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
      );
    });
  };

  const handleExportBackup = () => {
    const json = exportBackupJSON({
      routines,
      sessions,
      customExercises,
      settings,
    });
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const idSlug = settings.userId ? `${settings.userId}-` : '';
    a.href = url;
    a.download = `plateclock-${idSlug}${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (rawJson: string): boolean => {
    try {
      const parsed = JSON.parse(rawJson) as Partial<PlateclockBackup>;
      if (!Array.isArray(parsed.routines) || !Array.isArray(parsed.sessions)) {
        return false;
      }
      setRoutines(parsed.routines);
      // Merge imported sessions with existing history so nothing is ever lost
      setSessions((prev) => {
        const byId = new Map<string, WorkoutSession>();
        for (const s of prev) byId.set(s.id, s);
        for (const s of parsed.sessions ?? []) byId.set(s.id, s);
        return Array.from(byId.values()).sort(
          (a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
        );
      });
      if (Array.isArray(parsed.customExercises)) setCustomExercises(parsed.customExercises);
      if (parsed.settings) setSettings((prev) => ({ ...prev, ...parsed.settings }));
      return true;
    } catch {
      return false;
    }
  };

  const handleRestoreHistoryVault = () => {
    const vault = loadHistoryVault();
    if (vault.length === 0) return;
    setSessions((prev) => {
      const byId = new Map<string, WorkoutSession>();
      for (const s of vault) byId.set(s.id, s);
      for (const s of prev) byId.set(s.id, s);
      return Array.from(byId.values()).sort(
        (a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
      );
    });
  };

  const handleDeleteSession = (id: string) => {
    removeSessionFromVault(id);
    if (cloudUser) {
      pendingDeletedSessionIdsRef.current.push(id);
    }
    setSessions((prev) => prev.filter((s) => s.id !== id));
  };

  const handleUpdateSessionDuration = (id: string, durationMinutes: number) => {
    const clampedMins = Math.max(1, Math.min(360, Math.round(durationMinutes)));
    const nextDurationSec = clampedMins * 60;
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const startMs = new Date(s.startedAt).getTime();
        const nextCompletedAt = Number.isFinite(startMs)
          ? new Date(startMs + nextDurationSec * 1000).toISOString()
          : s.completedAt;
        const cardioMinutes = s.exercises.reduce(
          (sum, ex) =>
            ex.trackingMode === 'distance_time'
              ? sum + ex.sets.filter((st) => st.completed).reduce((m, st) => m + st.reps, 0)
              : sum,
          0
        );
        const recalculatedCalories = s.groupClass?.customCalories
          ? s.groupClass.customCalories
          : estimateSessionCalories({
              durationSeconds: nextDurationSec,
              tag: s.tag,
              totalVolume: s.totalVolume,
              totalSets: s.totalSets,
              bodyWeight: settings.bodyWeight,
              unit: settings.unit,
              gender: settings.gender,
              cardioMinutes,
              exercises: s.exercises,
            });
        return {
          ...s,
          durationSeconds: nextDurationSec,
          completedAt: nextCompletedAt,
          estimatedCalories: recalculatedCalories,
          caloriesModel: 'net_v2',
          groupClass: s.groupClass
            ? {
                ...s.groupClass,
                durationMinutes: clampedMins,
                trainingLoad: clampedMins * s.groupClass.effortScore,
              }
            : undefined,
        };
      })
    );
  };

  const handleManualSyncNow = () => {
    if (!cloudUser) return;
    setCloudSyncStatus('syncing');
    void pushCloudState({
      settings: { ...settings, activePlanId, savedPlans },
      routines,
      customExercises,
      sessions,
    })
      .then((res) => {
        lastCloudUpdatedAtRef.current = res.updatedAt;
        pendingCloudRetryRef.current = false;
        setCloudSyncStatus('synced');
      })
      .catch(() => {
        pendingCloudRetryRef.current = true;
        setCloudSyncStatus('error');
      });
  };

  const handleSignOutCloud = async () => {
    try {
      await logoutCloudAccount();
    } catch {
      // ignore
    }
    setCloudUser(null);
    setCloudSyncStatus('idle');
  };

  const handleDeleteCloudAccount = async () => {
    try {
      await deleteCloudAccount();
    } catch {
      // ignore
    }
    setCloudUser(null);
    setCloudSyncStatus('idle');
  };

  const handleSelectPlan = (targetPlanId: string) => {
    const target = savedPlans.find((p) => p.id === targetPlanId);
    if (!target) return;
    const nowIso = new Date().toISOString();
    const updatedPlans = savedPlans.map((p) =>
      p.id === activePlanId ? { ...p, routines, updatedAt: nowIso } : p
    );
    // Switching Plan Categories on PLAN never replaces your single unified Weekly Schedule!
    setSettings((prev) => ({
      ...prev,
      activePlanId: target.id,
      planName: target.name,
      workoutLocation: target.location,
      savedPlans: updatedPlans,
    }));
    setRoutines(target.routines);
  };

  const handleDuplicateActivePlan = () => {
    const nowIso = new Date().toISOString();
    const stamp = Date.now().toString(36);
    const currentPlan = savedPlans.find((p) => p.id === activePlanId) ?? savedPlans[0];
    const groupRemap = new Map<string, string>();
    const clonedRoutines: WorkoutRoutine[] = routines.map((r, idx) => {
      let nextGroup = r.repeatGroupId;
      if (nextGroup) {
        if (!groupRemap.has(nextGroup)) {
          groupRemap.set(nextGroup, `grp-copy-${stamp}-${groupRemap.size + 1}`);
        }
        nextGroup = groupRemap.get(nextGroup);
      }
      return {
        ...r,
        id: `rt-copy-${stamp}-${idx}`,
        repeatGroupId: nextGroup,
        createdAt: nowIso,
        exercises: r.exercises.map((ex, eIdx) => ({
          ...ex,
          id: `rex-copy-${stamp}-${idx}-${eIdx}`,
          sets: ex.sets.map((s) => ({ ...s })),
        })),
      };
    });

    const newPlanId = `plan-${stamp}`;
    const baseName = (currentPlan?.name || settings.planName || 'MY PLAN').replace(/\s*\(COPY(?:\s+\d+)?\)$/i, '');
    const copyNum = savedPlans.filter((p) => p.name.toUpperCase().startsWith(baseName.toUpperCase())).length;
    const copyName = copyNum <= 1 ? `${baseName} (COPY)` : `${baseName} (COPY ${copyNum})`;

    const newPlan: WorkoutPlanProfile = {
      id: newPlanId,
      name: copyName,
      location: settings.workoutLocation,
      weeklyGoalDays: clonedRoutines.length || settings.weeklyGoalDays,
      routines: clonedRoutines,
      updatedAt: nowIso,
    };

    const nextPlans = [
      ...savedPlans.map((p) => (p.id === activePlanId ? { ...p, routines, updatedAt: nowIso } : p)),
      newPlan,
    ];
    setSettings((prev) => ({
      ...prev,
      activePlanId: newPlanId,
      planName: copyName,
      savedPlans: nextPlans,
    }));
    setRoutines(clonedRoutines);
  };

  const handleCreateNewPlan = () => {
    const nowIso = new Date().toISOString();
    const snapshot = savedPlans.map((p) =>
      p.id === activePlanId ? { ...p, routines, updatedAt: nowIso } : p
    );
    setSettings((prev) => ({
      ...prev,
      activePlanId,
      savedPlans: snapshot,
    }));
    setCreatePlanModalOpen(true);
  };

  const handleRenameActivePlan = (newName: string) => {
    const cleaned = newName.trim().slice(0, 40);
    if (!cleaned) return;
    const nowIso = new Date().toISOString();
    const nextPlans = savedPlans.map((p) =>
      p.id === activePlanId ? { ...p, name: cleaned, routines, updatedAt: nowIso } : p
    );
    setSettings((prev) => ({
      ...prev,
      planName: cleaned,
      activePlanId,
      savedPlans: nextPlans,
    }));
  };

  const handleDeletePlan = (planId: string) => {
    if (savedPlans.length <= 1) return;
    const remaining = savedPlans.filter((p) => p.id !== planId);
    if (remaining.length === 0) return;

    if (planId === activePlanId) {
      const nextActive = remaining[0];
      setSettings((prev) => ({
        ...prev,
        activePlanId: nextActive.id,
        planName: nextActive.name,
        workoutLocation: nextActive.location,
        weeklyGoalDays: nextActive.weeklyGoalDays || nextActive.routines.length || 4,
        savedPlans: remaining,
      }));
      setRoutines(nextActive.routines);
    } else {
      setSettings((prev) => ({
        ...prev,
        savedPlans: remaining,
      }));
    }
  };

  const handleApplyStarterTemplate = (template: StarterPlanTemplate) => {
    const nowIso = new Date().toISOString();
    const built = template.buildRoutines();
    const newId = `plan-${Date.now().toString(36)}`;
    const newPlan: WorkoutPlanProfile = {
      id: newId,
      name: template.name,
      location: template.location,
      weeklyGoalDays: template.weeklyGoalDays,
      routines: built,
      updatedAt: nowIso,
    };
    const existingList = settings.setupCompleted ? savedPlans : [];
    const nextPlans = [...existingList, newPlan];
    setSettings((prev) => ({
      ...prev,
      setupCompleted: true,
      setupVersion: 3,
      planName: template.name,
      activePlanId: newId,
      savedPlans: nextPlans,
      workoutLocation: template.location,
      weeklyGoalDays: template.weeklyGoalDays,
    }));
    setRoutines(built);
    setTab('PLAN');
  };

  const commitWeeklySchedule = (nextSchedule: ResolvedWeeklySchedule) => {
    const totalSlots = WEEKDAY_ORDER.reduce<number>(
      (sum, d) => sum + (nextSchedule[d]?.length ?? 0),
      0
    );
    setSettings((prev) => {
      const currentWeekKey = getCurrentWeekKey();
      const cleanedSkipped =
        prev.skippedWeek?.weekKey === currentWeekKey
          ? {
              weekKey: currentWeekKey,
              days: prev.skippedWeek.days.filter(
                (d) => (nextSchedule[d]?.length ?? 0) > 0
              ),
            }
          : prev.skippedWeek;
      return {
        ...prev,
        weeklySchedule: nextSchedule,
        weeklyGoalDays: totalSlots || prev.weeklyGoalDays,
        skippedWeek: cleanedSkipped,
      };
    });
  };

  // Weekly Schedule edits ONLY override that specific calendar week (`weekKey`) —
  // the recurring Plan (`settings.weeklySchedule`) stays untouched for all future weeks!
  const handleUpdateWeekdaySlot = (
    weekKey: string,
    weekday: number,
    slotIdx: number,
    routineId: string | null
  ) => {
    setSettings((prev) => {
      const effectiveWeek = resolveWeekSchedule(
        resolvedWeeklySchedule,
        allSavedRoutines,
        prev.weeklyScheduleOverrides,
        weekKey
      );
      const updatedWeek = updateWeekdaySlot(effectiveWeek, weekday, slotIdx, routineId);
      const nextDayIds = updatedWeek[weekday] ?? [];
      const nextOverrides = applyWeekDayOverride(
        resolvedWeeklySchedule,
        prev.weeklyScheduleOverrides,
        weekKey,
        weekday,
        nextDayIds
      );
      const cleanedSkipped =
        prev.skippedWeek?.weekKey === weekKey && nextDayIds.length === 0
          ? {
              weekKey,
              days: prev.skippedWeek.days.filter((d) => d !== weekday),
            }
          : prev.skippedWeek;
      return {
        ...prev,
        weeklyScheduleOverrides: nextOverrides,
        skippedWeek: cleanedSkipped,
      };
    });
  };

  const handleAddWeekdayRoutine = (weekKey: string, weekday: number, routineId: string) => {
    setSettings((prev) => {
      const effectiveWeek = resolveWeekSchedule(
        resolvedWeeklySchedule,
        allSavedRoutines,
        prev.weeklyScheduleOverrides,
        weekKey
      );
      const updatedWeek = addRoutineToWeekday(effectiveWeek, weekday, routineId);
      const nextOverrides = applyWeekDayOverride(
        resolvedWeeklySchedule,
        prev.weeklyScheduleOverrides,
        weekKey,
        weekday,
        updatedWeek[weekday] ?? []
      );
      return {
        ...prev,
        weeklyScheduleOverrides: nextOverrides,
      };
    });
  };

  const handleResetWeekOverrides = (weekKey: string) => {
    setSettings((prev) => ({
      ...prev,
      weeklyScheduleOverrides: clearWeekOverrides(prev.weeklyScheduleOverrides, weekKey),
    }));
  };

  const handleToggleRoutineWeekday = (routineId: string, weekday: number) => {
    const nextSchedule = toggleRoutineOnWeekday(
      resolvedWeeklySchedule,
      routineId,
      weekday
    );
    commitWeeklySchedule(nextSchedule);
  };

  const handleToggleSkipWeekday = (weekday: number) => {
    const weekKey = getCurrentWeekKey();
    setSettings((prev) => {
      const existingDays =
        prev.skippedWeek?.weekKey === weekKey ? prev.skippedWeek.days : [];
      const alreadySkipped = existingDays.includes(weekday);
      const nextDays = alreadySkipped
        ? existingDays.filter((d) => d !== weekday)
        : [...existingDays, weekday].sort((a, b) => a - b);
      return {
        ...prev,
        skippedWeek: { weekKey, days: nextDays },
      };
    });
  };

  const handleLogGroupClassSession = (
    session: WorkoutSession,
    completedScheduledId?: string
  ) => {
    const prevProfile = computeAthleteProfile(sessions, settings);
    const updatedSessions = [session, ...sessions].sort(
      (a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
    );
    const nextProfile = computeAthleteProfile(updatedSessions, settings);
    const xpEarned = calculateSessionXP(session, settings.unit);
    const leveledUpTo = nextProfile.level > prevProfile.level ? nextProfile.level : null;
    const prevUnlockedIds = new Set(
      prevProfile.badges.filter((b) => b.unlocked).map((b) => b.id)
    );
    const newBadges = nextProfile.badges.filter(
      (b) => b.unlocked && !prevUnlockedIds.has(b.id)
    );

    let nextSettings = settings;
    if (completedScheduledId && settings.calendarPlan) {
      const nextPlan: Record<string, ScheduledCalendarItem[]> = {};
      for (const [k, items] of Object.entries(settings.calendarPlan)) {
        const filtered = items.filter((it) => it.id !== completedScheduledId);
        if (filtered.length > 0) nextPlan[k] = filtered;
      }
      nextSettings = { ...settings, calendarPlan: nextPlan };
      setSettings(nextSettings);
    }

    // Stamp lastPerformedAt on the matched routine day (if any)
    const nextRoutines = routines.map((r) =>
      r.id === session.routineId ? { ...r, lastPerformedAt: session.completedAt } : r
    );
    if (nextRoutines.some((r, idx) => r !== routines[idx])) {
      setRoutines(nextRoutines);
    }

    // Persist immediately to local storage, backup vault, and cloud D1
    saveSessions(updatedSessions);
    setSessions(updatedSessions);

    if (cloudUser && !isHydratingCloudRef.current) {
      skipNextCloudPushRef.current = true;
      setCloudSyncStatus('syncing');
      void pushCloudState({
        settings: { ...nextSettings, activePlanId, savedPlans },
        routines: nextRoutines,
        customExercises,
        sessions: updatedSessions,
      })
        .then((res) => {
          lastCloudUpdatedAtRef.current = res.updatedAt;
          pendingCloudRetryRef.current = false;
          setCloudSyncStatus('synced');
        })
        .catch(() => {
          pendingCloudRetryRef.current = true;
          setCloudSyncStatus('error');
        });
    }

    playPRFanfare(settings.soundEnabled, settings.hapticsEnabled);
    setCompletedSummary({
      session,
      debrief: {
        headline: 'CLASS CRUSHED!',
        volumeDeltaPct: null,
        summary: `${session.groupClass?.durationMinutes ?? 45} min of ${session.routineName} logged.`,
        callout: 'Consistency wins the week.',
        nextTargets: [],
      },
      baselineUpdated: false,
      xpEarned,
      leveledUpTo,
      newBadges,
    });
  };

  const handleResetXpKeepPlan = () => {
    const clearedAt = new Date().toISOString();
    clearSessionsAndVault();
    const nextRoutines = routines.map((r) => ({ ...r, lastPerformedAt: undefined }));
    const nextSavedPlans = savedPlans.map((p) => ({
      ...p,
      routines: p.routines.map((r) => ({ ...r, lastPerformedAt: undefined })),
    }));
    const nextSettings: AppSettings = {
      ...settings,
      activePlanId,
      savedPlans: nextSavedPlans,
      historyClearedAt: clearedAt,
    };
    saveRoutines(nextRoutines);
    saveSettings(nextSettings);
    setSessions([]);
    setRoutines(nextRoutines);
    setSettings(nextSettings);
    setCompletedSummary(null);
    if (cloudUser && !isHydratingCloudRef.current) {
      skipNextCloudPushRef.current = true;
      setCloudSyncStatus('syncing');
      void pushCloudState({
        settings: nextSettings,
        routines: nextRoutines,
        customExercises,
        sessions: [],
        clearAllSessions: true,
      })
        .then((res) => {
          lastCloudUpdatedAtRef.current = res.updatedAt;
          pendingCloudRetryRef.current = false;
          setCloudSyncStatus('synced');
        })
        .catch(() => {
          pendingCloudRetryRef.current = true;
          setCloudSyncStatus('error');
        });
    }
  };

  const handleResetPlanKeepHistory = () => {
    clearPlanKeepHistory();
    setRoutines([]);
    setSettings({ ...DEFAULT_SETTINGS });
    setActiveWorkout(null);
    setRestTimer(INITIAL_REST_TIMER);
    setCompletedSummary(null);
    setSettingsOpen(false);
    setCreatePlanModalOpen(false);
    setTab('WORKOUT');
  };

  const handleFactoryReset = () => {
    clearAllPlateclockData();
    setRoutines([]);
    setSessions([]);
    setCustomExercises([]);
    setSettings({ ...DEFAULT_SETTINGS });
    setActiveWorkout(null);
    setRestTimer(INITIAL_REST_TIMER);
    setCompletedSummary(null);
    setSettingsOpen(false);
    setCreatePlanModalOpen(false);
    setTab('WORKOUT');
  };

  const handleStartQuickWorkout = () => {
    unlockAudio();
    void acquireScreenWakeLock();
    setActiveWorkout({
      routineId: `quick-${Date.now().toString(36)}`,
      routineName: 'QUICK WORKOUT',
      tag: 'STRENGTH',
      startedAt: new Date().toISOString(),
      exercises: [],
    });
    setTab('WORKOUT');
  };

  const handleSkipPlanSetup = () => {
    setSettings((prev) => ({
      ...prev,
      setupCompleted: true,
      setupVersion: 4,
    }));
    setCreatePlanModalOpen(false);
    setTab('WORKOUT');
  };

  const vaultRecoverableCount = useMemo(() => {
    const currentIds = new Set(sessions.map((s) => s.id));
    return loadHistoryVault().filter((s) => !currentIds.has(s.id)).length;
  }, [sessions]);

  return (
    <div className="min-h-[100dvh] w-full bg-[#050507] studio-grid-bg flex justify-center">
      {/* Fold-Adaptive Shell: edge-to-edge on Cover Screen (<768px), Studio Rail + Dual-Pane on Unfolded Fold / Tablet (md+) */}
      <div className="relative flex min-h-[100dvh] w-full max-w-[1160px] flex-col md:flex-row bg-[#09090B] md:border-x md:border-white/8 shadow-[0_0_80px_rgba(0,0,0,0.9)]">
        {/* Left Navigation Rail (Unfolded Galaxy Fold / Tablet / Desktop) */}
        <aside className="hidden md:flex md:w-[88px] lg:w-[216px] shrink-0 flex-col justify-between border-r border-white/10 bg-[#0C0C10] px-3 py-5 sticky top-0 h-[100dvh]">
          <div className="space-y-6">
            {/* Brand Emblem */}
            <div className="flex items-center justify-center lg:justify-start gap-2.5 px-1">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-ink shadow-accent-glow">
                <Dumbbell className="w-5 h-5 stroke-[2.6]" />
              </div>
              <div className="hidden lg:block min-w-0">
                <p className="font-display italic text-2xl font-black leading-none text-white">
                  Plate<span className="text-accent">Clock</span>
                </p>
                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-[#8E8E98]">
                  STUDIO OS
                </p>
              </div>
            </div>

            {/* Top Athlete Identity Card: PFP + @username + Level + Cloud Sync right at the top! */}
            <div className="rounded-2xl border border-white/10 bg-[#13131A] p-2.5 space-y-2">
              <button
                type="button"
                onClick={() => openProfileModal('FIGHTER')}
                title="View fighter card, XP & badges"
                className="flex w-full items-center justify-center lg:justify-start gap-2.5 text-left group"
              >
                <AthleteAvatar
                  avatarUrl={settings.avatarUrl}
                  avatarPreset={settings.avatarPreset}
                  avatarGender={resolveAvatarGender(settings.avatarGender, settings.gender)}
                  displayName={settings.displayName}
                  userId={settings.userId}
                  level={athleteProfile.level}
                  size="sm"
                />
                <div className="hidden lg:block min-w-0 flex-1">
                  <p className="truncate text-xs font-black text-white group-hover:text-accent transition-colors">
                    {settings.userId
                      ? `@${settings.userId}`
                      : settings.displayName?.trim() || 'Guest Athlete'}
                  </p>
                  <p className="truncate text-[9px] font-extrabold uppercase tracking-wider text-accent">
                    {athleteProfile.rankTitle}
                  </p>
                </div>
              </button>

              <button
                type="button"
                aria-label={cloudUser ? `Cloud Synced (${cloudUser.email})` : 'Cloud Sign In'}
                title={cloudUser ? `Synced as ${cloudUser.email}` : 'Sign in & sync across devices'}
                onClick={() => (cloudUser ? setSettingsOpen(true) : openAuthModal('signin'))}
                className={`flex w-full items-center justify-center lg:justify-between gap-1.5 rounded-xl border px-2 py-1.5 text-[10px] font-black uppercase tracking-wider transition-colors ${
                  cloudUser
                    ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-300'
                    : 'border-accent/35 bg-accent/10 text-accent hover:bg-accent hover:text-accent-ink'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 truncate">
                  {cloudUser ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Cloud className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="hidden lg:inline truncate">
                    {cloudUser
                      ? cloudSyncStatus === 'syncing'
                        ? 'Syncing…'
                        : 'Synced ✓'
                      : 'Sign In / Sync'}
                  </span>
                </span>
                <span
                  onClick={(e) => {
                    e.stopPropagation();
                    openProfileModal('BADGES');
                  }}
                  className="hidden lg:inline shrink-0 font-mono-num text-[9px] opacity-80 hover:opacity-100"
                  title="View XP & Badges"
                >
                  {athleteProfile.unlockedCount}/{athleteProfile.badges.length}
                </span>
              </button>
            </div>

            {/* Clean 5-Tab Core Rail: WORKOUT -> PLAN -> ACTIVITY -> ANALYTICS [PRO] -> AI COACH [PRO] */}
            <nav className="space-y-1.5">
              {(
                [
                  { id: 'WORKOUT', label: 'WORKOUT', icon: Activity, badge: Boolean(activeWorkout) },
                  { id: 'PLAN', label: 'PLAN', icon: Dumbbell },
                  { id: 'ACTIVITY', label: 'ACTIVITY', icon: Calendar },
                  { id: 'ANALYTICS', label: 'ANALYTICS', icon: BarChart3, pro: true },
                  { id: 'COACH', label: 'AI COACH', icon: TrendingUp, pro: true },
                ] as Array<{
                  id: MainTab;
                  label: string;
                  icon: typeof Dumbbell;
                  badge?: boolean;
                  pro?: boolean;
                }>
              ).map(({ id, label, icon: Icon, badge, pro }) => {
                const isActive = tab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-label={label}
                    title={label}
                    onClick={() => setTab(id)}
                    className={`relative flex w-full items-center justify-center lg:justify-between gap-3 rounded-2xl px-3 py-3 transition-all ${
                      isActive
                        ? 'bg-accent text-accent-ink shadow-accent-soft'
                        : 'text-[#8E8E98] hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <Icon className="w-5 h-5 stroke-[2.3]" />
                        {badge && !isActive && (
                          <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-accent ring-2 ring-[#0C0C10] animate-pulse" />
                        )}
                      </div>
                      <span className="hidden lg:inline font-display text-lg font-black uppercase tracking-wider">
                        {label}
                      </span>
                    </div>
                    {pro && (
                      <span
                        className={`hidden lg:inline rounded px-1.5 py-0.5 text-[9px] font-black uppercase tracking-widest ${
                          isActive
                            ? 'bg-black/20 text-accent-ink'
                            : 'bg-accent/15 text-accent'
                        }`}
                      >
                        PRO
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="space-y-2">
            {restTimer.active && !(tab === 'WORKOUT' && Boolean(activeWorkout)) && (
              <button
                type="button"
                onClick={() => setTab('WORKOUT')}
                className="flex w-full flex-col items-center lg:items-start rounded-2xl border border-accent/50 bg-accent/10 px-3 py-2.5 text-left"
              >
                <span className="text-[9px] font-black uppercase tracking-widest text-accent">
                  REST LIVE
                </span>
                <span className="font-display italic text-2xl font-black leading-none text-white">
                  {Math.floor(restTimer.remainingSeconds / 60)}:
                  {String(restTimer.remainingSeconds % 60).padStart(2, '0')}
                </span>
              </button>
            )}
            <button
              type="button"
              aria-label="Interval Clock"
              title="Interval Clock Tool"
              onClick={() => setTab(tab === 'CLOCK' ? 'WORKOUT' : 'CLOCK')}
              className={`flex w-full items-center justify-center lg:justify-start gap-3 rounded-2xl border px-3 py-2.5 text-xs font-extrabold uppercase tracking-wider transition-colors ${
                tab === 'CLOCK'
                  ? 'border-accent bg-accent text-accent-ink'
                  : 'border-white/10 bg-[#141419] text-white/80 hover:border-accent/45 hover:text-accent'
              }`}
            >
              <Timer className={`w-4 h-4 ${tab === 'CLOCK' ? 'text-accent-ink' : 'text-accent'}`} />
              <span className="hidden lg:inline">Clock Tool</span>
            </button>
            <button
              type="button"
              aria-label="Plate Calculator"
              title="Barbell & Plate Calculator"
              onClick={() => setPlateCalcModal({ open: true })}
              className="flex w-full items-center justify-center lg:justify-start gap-3 rounded-2xl border border-white/10 bg-[#141419] px-3 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white/80 hover:border-accent/45 hover:text-accent"
            >
              <Calculator className="w-4 h-4 text-accent" />
              <span className="hidden lg:inline">Plate Calc</span>
            </button>
            <button
              type="button"
              aria-label="Settings"
              title="Settings"
              onClick={() => setSettingsOpen(true)}
              className="flex w-full items-center justify-center lg:justify-start gap-3 rounded-2xl border border-white/10 bg-[#141419] px-3 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white/80 hover:border-accent/45 hover:text-white"
            >
              <Settings className="w-4 h-4" />
              <span className="hidden lg:inline">Settings</span>
            </button>
          </div>
        </aside>

        <main className="flex-1 min-w-0">
          {/* Compact Top Athlete Header on Phone Cover Screens (PFP + @username + Synced) */}
          <div className="sticky top-0 z-30 flex md:hidden items-center justify-between gap-2 border-b border-white/8 bg-[#0B0B0F]/95 px-4 py-2.5 backdrop-blur-md">
            <button
              type="button"
              onClick={() => openProfileModal('FIGHTER')}
              className="flex items-center gap-2.5 min-w-0 text-left"
            >
              <AthleteAvatar
                avatarUrl={settings.avatarUrl}
                avatarPreset={settings.avatarPreset}
                avatarGender={resolveAvatarGender(settings.avatarGender, settings.gender)}
                displayName={settings.displayName}
                userId={settings.userId}
                level={athleteProfile.level}
                size="sm"
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-black text-white leading-tight">
                  {settings.userId
                    ? `@${settings.userId}`
                    : settings.displayName?.trim() || 'Guest Athlete'}
                </p>
                <p className="truncate text-[9px] font-extrabold uppercase tracking-wider text-accent">
                  PlateClock • {athleteProfile.rankTitle}
                </p>
              </div>
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setTab('CLOCK')}
                className={`flex h-8 w-8 items-center justify-center rounded-xl border transition-colors ${
                  tab === 'CLOCK'
                    ? 'border-accent bg-accent text-accent-ink'
                    : 'border-white/10 bg-[#141419] text-accent'
                }`}
                aria-label="Interval Clock"
                title="Studio Interval Clock"
              >
                <Timer className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => (cloudUser ? setSettingsOpen(true) : openAuthModal('signin'))}
                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[10px] font-black uppercase tracking-wider ${
                  cloudUser
                    ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-300'
                    : 'border-accent/45 bg-accent/12 text-accent'
                }`}
              >
                {cloudUser ? (
                  <>
                    <CheckCircle2 className="w-3 h-3" />
                    Synced
                  </>
                ) : (
                  <>
                    <Cloud className="w-3 h-3" />
                    Sign In
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-[#141419] text-white/80"
                aria-label="Settings"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>

          {tab === 'WORKOUT' &&
            (activeWorkout ? (
              <ActiveWorkoutView
                active={activeWorkout}
                sessions={sessions}
                exercisesCatalog={allExercises}
                settings={settings}
                restTimer={restTimer}
                onUpdateActive={handleUpdateActiveWorkout}
                onTogglePauseWorkout={handleTogglePauseWorkout}
                onConfirmSet={handleConfirmSet}
                onTriggerManualRest={fireRestClock}
                onAdjustRest={handleAdjustRest}
                onTogglePauseRest={handleTogglePauseRest}
                onSkipRest={handleSkipRest}
                lockScreenPerm={lockScreenPerm}
                onEnableLockScreen={handleEnableLockScreen}
                onToggleAutoTimer={() => {
                  const next = !settings.autoStartRestTimer;
                  setSettings((prev) => ({ ...prev, autoStartRestTimer: next }));
                  if (!next) handleSkipRest();
                }}
                onOpenPlateCalc={(initialWeight, onApply, initialBarId) =>
                  setPlateCalcModal({ open: true, initialWeight, onApply, initialBarId })
                }
                onCreateCustomExercise={(ex) =>
                  setCustomExercises((prev) => [...prev, ex])
                }
                onFinishWorkout={handleFinishWorkout}
                onDiscardWorkout={() => {
                  setActiveWorkout(null);
                  handleSkipRest();
                  void releaseScreenWakeLock();
                  setTab('WORKOUT');
                }}
              />
            ) : (
              <HomeView
                settings={settings}
                routines={routines}
                savedPlans={savedPlans}
                activePlanId={activePlanId}
                sessions={sessions}
                profile={athleteProfile}
                cloudUser={cloudUser}
                cloudSyncStatus={cloudSyncStatus}
                canInstallNative={Boolean(installPromptEvent)}
                isInstalledApp={isInstalledApp}
                onInstallApp={handleInstallApp}
                onUpdateWeekdaySlot={handleUpdateWeekdaySlot}
                onAddWeekdayRoutine={handleAddWeekdayRoutine}
                onResetWeekOverrides={handleResetWeekOverrides}
                onToggleSkipWeekday={handleToggleSkipWeekday}
                onOpenAuth={(mode) => openAuthModal(mode)}
                onOpenDisclosure={() => setDisclosureOpen(true)}
                onOpenProfile={() => openProfileModal('FIGHTER')}
                onOpenSettings={() => setSettingsOpen(true)}
                onCreateNewPlan={handleCreateNewPlan}
                onSkipPlan={handleSkipPlanSetup}
                onStartQuickWorkout={handleStartQuickWorkout}
                onApplyStarterTemplate={handleApplyStarterTemplate}
                onStartRoutine={requestStartRoutine}
                onOpenQuickLogClass={() => setQuickClassModal({ open: true })}
                onOpenCalendar={() => {
                  setActivitySubTab('CALENDAR');
                  setTab('ACTIVITY');
                }}
                onOpenHistory={() => {
                  setActivitySubTab('HISTORY');
                  setTab('ACTIVITY');
                }}
                onOpenClock={() => setTab('CLOCK')}
                onOpenCoachAssess={() => {
                  setPendingCoachAssess(true);
                  setTab('COACH');
                }}
                onOpenBadges={() => openProfileModal('BADGES')}
                onOpenLeaderboard={() => openProfileModal('LEADERBOARD')}
                onOpenSponsors={() => setTab('SPONSORS')}
              />
            ))}

          {tab === 'PLAN' && (
            <WorkoutsHomeView
              routines={routines}
              sessions={sessions}
              savedPlans={savedPlans}
              activePlanId={activePlanId}
              weeklySchedule={resolvedWeeklySchedule}
              exercisesCatalog={allExercises}
              settings={settings}
              profile={athleteProfile}
              onSelectPlan={handleSelectPlan}
              onCreateNewPlan={handleCreateNewPlan}
              onDuplicateActivePlan={handleDuplicateActivePlan}
              onRenameActivePlan={handleRenameActivePlan}
              onDeletePlan={handleDeletePlan}
              onCreateRoutine={() => setEditingRoutine(null)}
              onStartRoutine={requestStartRoutine}
              onEditRoutine={(r) => setEditingRoutine(r)}
              onToggleRoutineWeekday={handleToggleRoutineWeekday}
              onDuplicateRoutine={handleDuplicateRoutine}
              onDeleteRoutine={(id) =>
                setRoutines((prev) => cleanupOrphanRepeatGroups(prev.filter((r) => r.id !== id)))
              }
              onExportBackup={handleExportBackup}
              onOpenSettings={() => setSettingsOpen(true)}
              onAssessWorkout={() => {
                setPendingCoachAssess(true);
                setTab('COACH');
              }}
              onOpenPlateCalc={() => setPlateCalcModal({ open: true })}
              onSyncMatchingDays={handleSyncMatchingDays}
            />
          )}

          {tab === 'ACTIVITY' && (
            <ActivityView
              routines={allSavedRoutines}
              sessions={sessions}
              settings={settings}
              initialSubTab={activitySubTab}
              onStartRoutine={requestStartRoutine}
              onStartWorkoutTab={() => setTab('WORKOUT')}
              onLogGroupClassSession={handleLogGroupClassSession}
              onDeleteSession={handleDeleteSession}
              onUpdateSessionDuration={handleUpdateSessionDuration}
              onUpdateCalendarPlan={(nextPlan) =>
                setSettings((prev) => ({ ...prev, calendarPlan: nextPlan }))
              }
              onOpenSettings={() => setSettingsOpen(true)}
            />
          )}

          {tab === 'ANALYTICS' && (
            <AnalyticsView
              sessions={sessions}
              routines={allSavedRoutines}
              settings={settings}
              onStartSessionTab={() => setTab('WORKOUT')}
            />
          )}

          {tab === 'CLOCK' && (
            <StudioClockView
              soundEnabled={settings.soundEnabled}
              hapticsEnabled={settings.hapticsEnabled}
              onToggleSound={() =>
                setSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
              }
              onLaunchRestClock={(sec, label) => fireRestClock(sec, label, 1)}
              onOpenSettings={() => setSettingsOpen(true)}
              onBack={() => setTab('WORKOUT')}
            />
          )}

          {tab === 'COACH' && (
            <ProgressCoachView
              sessions={sessions}
              routines={routines}
              exercisesCatalog={allExercises}
              settings={settings}
              autoAssess={pendingCoachAssess}
              onAssessStarted={() => setPendingCoachAssess(false)}
              onUpdateSettings={setSettings}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          )}

          {tab === 'SPONSORS' && <SponsorsView onBack={() => setTab('WORKOUT')} />}
        </main>

        {/* Sticky Bottom Area: Clean 5-Tab Mobile Nav + Docked Rest Timer */}
        <div
          className={`fixed bottom-0 left-0 right-0 z-40 md:left-auto md:right-6 md:bottom-5 md:w-[380px] ${
            tab === 'WORKOUT' && Boolean(activeWorkout) ? 'md:hidden' : ''
          }`}
        >
          <RestTimerDock
            timer={restTimer}
            onAdjust={handleAdjustRest}
            onTogglePause={handleTogglePauseRest}
            onSkip={handleSkipRest}
          />

          <nav className="grid grid-cols-5 border-t border-white/10 bg-[#0D0D11]/95 px-1 pt-2 pb-[max(0.6rem,env(safe-area-inset-bottom))] backdrop-blur-lg md:hidden">
            {(
              [
                { id: 'WORKOUT', label: 'WORKOUT', icon: Activity, badge: Boolean(activeWorkout) },
                { id: 'PLAN', label: 'PLAN', icon: Dumbbell },
                { id: 'ACTIVITY', label: 'ACTIVITY', icon: Calendar },
                { id: 'ANALYTICS', label: 'STATS', icon: BarChart3, pro: true },
                { id: 'COACH', label: 'COACH', icon: TrendingUp, pro: true },
              ] as Array<{
                id: MainTab;
                label: string;
                icon: typeof Dumbbell;
                badge?: boolean;
                pro?: boolean;
              }>
            ).map(({ id, label, icon: Icon, badge, pro }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`relative flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 transition-colors ${
                    active ? 'text-accent' : 'text-[#8E8E98] hover:text-white'
                  }`}
                >
                  <div className="relative">
                    <Icon className={`w-5 h-5 ${active ? 'stroke-[2.5]' : 'stroke-[2]'}`} />
                    {badge && (
                      <span className="absolute -right-1.5 -top-1 h-2.5 w-2.5 rounded-full bg-accent ring-2 ring-[#0D0D11] animate-pulse" />
                    )}
                    {pro && !badge && (
                      <span className="absolute -right-3 -top-1.5 rounded bg-accent/20 px-1 text-[6.5px] font-black uppercase text-accent">
                        PRO
                      </span>
                    )}
                  </div>
                  <span className="text-[9px] font-black uppercase tracking-tight leading-none">
                    {label}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Modals */}
        {editingRoutine !== undefined && (
          <RoutineEditorModal
            initialRoutine={editingRoutine}
            initialWeekdays={
              editingRoutine
                ? getWeekdaysForRoutine(resolvedWeeklySchedule, editingRoutine.id)
                : []
            }
            allRoutines={routines}
            linkedDayNames={getLinkedDayNames(editingRoutine)}
            exercises={allExercises}
            unit={settings.unit}
            bodyWeight={settings.bodyWeight}
            defaultRestSeconds={settings.defaultRestSeconds}
            onOpenPlateCalc={(initialWeight, onApply, initialBarId) =>
              setPlateCalcModal({ open: true, initialWeight, onApply, initialBarId })
            }
            onCreateCustomExercise={(ex) => setCustomExercises((prev) => [...prev, ex])}
            onSave={handleSaveRoutine}
            onClose={() => setEditingRoutine(undefined)}
          />
        )}

        {plateCalcModal.open && (
          <PlateCalculatorModal
            unit={settings.unit}
            initialWeight={plateCalcModal.initialWeight}
            initialBarId={plateCalcModal.initialBarId}
            onApplyWeight={plateCalcModal.onApply}
            onClose={() => setPlateCalcModal({ open: false })}
          />
        )}

        {settingsOpen && (
          <SettingsModal
            settings={settings}
            sessionsCount={sessions.length}
            vaultRecoverableCount={vaultRecoverableCount}
            cloudUser={cloudUser}
            cloudSyncStatus={cloudSyncStatus}
            canInstallNative={Boolean(installPromptEvent)}
            isInstalledApp={isInstalledApp}
            onInstallApp={handleInstallApp}
            onOpenAuth={(mode) => openAuthModal(mode)}
            onSyncNow={handleManualSyncNow}
            onSignOut={handleSignOutCloud}
            onDeleteCloudAccount={handleDeleteCloudAccount}
            onOpenDisclosure={() => setDisclosureOpen(true)}
            onOpenSponsors={() => setTab('SPONSORS')}
            onUpdate={setSettings}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onLoadDemoHistory={handleLoadDemoHistory}
            onRestoreHistoryVault={handleRestoreHistoryVault}
            onResetXpKeepPlan={handleResetXpKeepPlan}
            onResetPlanKeepHistory={handleResetPlanKeepHistory}
            onFactoryReset={handleFactoryReset}
            onClose={() => setSettingsOpen(false)}
          />
        )}

        {profileModalOpen && (
          <AthleteProfileModal
            settings={settings}
            profile={athleteProfile}
            sessions={sessions}
            cloudUser={cloudUser}
            initialTab={profileModalTab}
            onUpdateSettings={setSettings}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenAuth={() => openAuthModal('signin')}
            onClose={() => setProfileModalOpen(false)}
          />
        )}

        {authModalOpen && (
          <AuthModal
            initialMode={authModalMode}
            initialEmail={settings.email}
            initialUsername={settings.userId}
            cloudConfigured={cloudConfigured}
            onAuthenticated={hydrateFromCloud}
            onOpenDisclosure={() => setDisclosureOpen(true)}
            onClose={() => setAuthModalOpen(false)}
          />
        )}

        {quickClassModal.open && (
          <GroupClassLogModal
            settings={settings}
            initialDateKey={toLocalDateKey(new Date())}
            initialRoutineId={quickClassModal.routineId}
            initialClassTypeId={quickClassModal.classTypeId}
            initialDurationMinutes={quickClassModal.durationMinutes}
            initialCustomLabel={quickClassModal.customLabel}
            onLogSession={handleLogGroupClassSession}
            onClose={() => setQuickClassModal({ open: false })}
          />
        )}

        {disclosureOpen && (
          <PrivacyDisclosureModal onClose={() => setDisclosureOpen(false)} />
        )}

        {createPlanModalOpen && (
          <SetupWizardModal
            exercises={allExercises}
            existingRoutines={routines}
            isNewPlanMode={true}
            isPreviewMode={false}
            startAtWelcome={false}
            isSignedIn={Boolean(cloudUser)}
            onSkipPlan={handleSkipPlanSetup}
            initialPlanName={
              routines.length > 0 ? `PLAN ${savedPlans.length + 1}` : 'MY WORKOUT PLAN'
            }
            initialEmail={settings.email ?? ''}
            initialDisplayName={settings.displayName ?? ''}
            initialUserId={settings.userId ?? ''}
            initialLocation={settings.workoutLocation}
            initialWeeklyDays={3}
            initialBodyWeight={settings.bodyWeight}
            initialHeightFeet={settings.heightFeet ?? 5}
            initialHeightInches={settings.heightInches ?? 10}
            initialHeightCm={settings.heightCm ?? 178}
            initialGender={settings.gender ?? ''}
            initialAccentTheme={settings.accentTheme ?? 'gold'}
            unit={settings.unit}
            canDismiss={true}
            onPreviewAccent={(accentTheme) =>
              setSettings((prev) => ({ ...prev, accentTheme }))
            }
            onChangeUnit={(unit) =>
              setSettings((prev) => ({ ...prev, unit }))
            }
            onOpenPlateCalc={(initialWeight, onApply, initialBarId) =>
              setPlateCalcModal({ open: true, initialWeight, onApply, initialBarId })
            }
            onOpenCloudSignIn={!cloudUser ? () => openAuthModal('signin') : undefined}
            onComplete={({
              planName,
              location,
              weeklyGoalDays,
              routines: newRoutines,
            }) => {
              const nowIso = new Date().toISOString();
              const existingNonEmpty = savedPlans
                .map((p) => (p.id === activePlanId ? { ...p, routines, updatedAt: nowIso } : p))
                .filter((p) => p.routines.length > 0);
              const nextActivePlanId =
                existingNonEmpty.length === 0 ? 'plan-primary' : `plan-${Date.now().toString(36)}`;
              const finalName =
                planName.trim() ||
                (existingNonEmpty.length === 0
                  ? 'MY WORKOUT PLAN'
                  : `PLAN ${existingNonEmpty.length + 1}`);
              const newPlan: WorkoutPlanProfile = {
                id: nextActivePlanId,
                name: finalName,
                location,
                weeklyGoalDays,
                routines: newRoutines,
                updatedAt: nowIso,
              };
              const nextSavedPlans = [...existingNonEmpty, newPlan];

              setSettings((prev) => ({
                ...prev,
                setupCompleted: true,
                setupVersion: 4,
                planName: finalName,
                activePlanId: nextActivePlanId,
                savedPlans: nextSavedPlans,
                weeklySchedule: existingNonEmpty.length === 0 ? undefined : prev.weeklySchedule,
                workoutLocation: location,
                weeklyGoalDays,
              }));
              setRoutines(newRoutines);
              setActiveWorkout(null);
              setCreatePlanModalOpen(false);
              setTab('PLAN');
            }}
            onClose={() => {
              setCreatePlanModalOpen(false);
            }}
          />
        )}

        {completedSummary && (
          <PostWorkoutModal
            session={completedSummary.session}
            debrief={completedSummary.debrief}
            settings={settings}
            unit={settings.unit}
            baselineUpdated={completedSummary.baselineUpdated}
            planChanges={completedSummary.planChanges}
            onApplyChangesToPlan={handleApplySessionToPlan}
            xpEarned={completedSummary.xpEarned}
            leveledUpTo={completedSummary.leveledUpTo}
            newBadges={completedSummary.newBadges}
            isCloudSignedIn={Boolean(cloudUser)}
            cloudSyncStatus={cloudSyncStatus}
            onRetryCloudSync={handleManualSyncNow}
            onViewCalendar={() => {
              setCompletedSummary(null);
              setActivitySubTab('CALENDAR');
              setTab('ACTIVITY');
            }}
            onOpenCoach={() => {
              setCompletedSummary(null);
              setPendingCoachAssess(true);
              setTab('COACH');
            }}
            onClose={() => setCompletedSummary(null)}
          />
        )}
      </div>
    </div>
  );
}

export default App;
