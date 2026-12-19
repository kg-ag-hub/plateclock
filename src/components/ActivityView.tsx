import { Calendar, History } from 'lucide-react';
import { useEffect, useState } from 'react';
import type {
  AppSettings,
  ScheduledCalendarItem,
  WorkoutRoutine,
  WorkoutSession,
} from '../types';
import { CalendarView } from './CalendarView';
import { HistoryView } from './HistoryView';

export type ActivitySubTab = 'HISTORY' | 'CALENDAR';

interface ActivityViewProps {
  routines: WorkoutRoutine[];
  sessions: WorkoutSession[];
  settings: AppSettings;
  initialSubTab?: ActivitySubTab;
  onStartRoutine: (routine: WorkoutRoutine) => void;
  onStartWorkoutTab: () => void;
  onLogGroupClassSession: (session: WorkoutSession, completedScheduledId?: string) => void;
  onDeleteSession: (sessionId: string) => void;
  onUpdateSessionDuration: (sessionId: string, durationMinutes: number) => void;
  onUpdateCalendarPlan: (nextPlan: Record<string, ScheduledCalendarItem[]>) => void;
  onOpenSettings: () => void;
}

export function ActivityView({
  routines,
  sessions,
  settings,
  initialSubTab = 'HISTORY',
  onStartRoutine,
  onStartWorkoutTab,
  onLogGroupClassSession,
  onDeleteSession,
  onUpdateSessionDuration,
  onUpdateCalendarPlan,
  onOpenSettings,
}: ActivityViewProps) {
  const [subTab, setSubTab] = useState<ActivitySubTab>(initialSubTab);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  const realCount = sessions.filter((s) => !s.id.startsWith('demo-')).length;

  return (
    <div className="space-y-1.5 sm:space-y-2">
      {/* Unified Activity Mode Switcher: HISTORY FEED | MONTHLY CALENDAR */}
      <div className="px-3 sm:px-4 md:px-6 pt-2.5 sm:pt-5 md:pt-7 max-w-[1080px] mx-auto">
        <div className="grid grid-cols-2 gap-1 rounded-xl sm:rounded-2xl border border-white/10 bg-[#121216] p-1 sm:p-1.5 sm:max-w-[360px]">
          <button
            type="button"
            onClick={() => setSubTab('HISTORY')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg sm:rounded-xl py-2 sm:py-2.5 px-3 text-[11px] font-black uppercase tracking-wider transition-all ${
              subTab === 'HISTORY'
                ? 'bg-accent text-accent-ink shadow-accent-soft'
                : 'text-[#8E8E98] hover:text-white'
            }`}
          >
            <History className="w-3.5 h-3.5 shrink-0" />
            <span>History{realCount > 0 ? ` (${realCount})` : ''}</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('CALENDAR')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg sm:rounded-xl py-2 sm:py-2.5 px-3 text-[11px] font-black uppercase tracking-wider transition-all ${
              subTab === 'CALENDAR'
                ? 'bg-accent text-accent-ink shadow-accent-soft'
                : 'text-[#8E8E98] hover:text-white'
            }`}
          >
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            <span>Calendar</span>
          </button>
        </div>
      </div>

      {subTab === 'HISTORY' ? (
        <HistoryView
          sessions={sessions}
          settings={settings}
          embedded
          onDeleteSession={onDeleteSession}
          onUpdateSessionDuration={onUpdateSessionDuration}
          onStartSessionTab={onStartWorkoutTab}
          onOpenCalendarTab={() => setSubTab('CALENDAR')}
        />
      ) : (
        <CalendarView
          routines={routines}
          sessions={sessions}
          settings={settings}
          embedded
          onStartRoutine={onStartRoutine}
          onLogGroupClassSession={onLogGroupClassSession}
          onDeleteSession={onDeleteSession}
          onUpdateCalendarPlan={onUpdateCalendarPlan}
          onOpenSettings={onOpenSettings}
        />
      )}
    </div>
  );
}
