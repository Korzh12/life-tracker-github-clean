import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Settings, Trophy, Flame, ShieldAlert } from 'lucide-react';
import {
  AppData,
  HeroAction,
  NavSection,
  PeriodFilter,
  UserGoals,
  WorkoutStatus,
} from './types';
import {
  aggregatePeriod,
  evaluateDay,
  getLevelInfo,
  getTodayKey,
  isDetoxModeActive,
} from './utils/analytics';
import {
  ensureDay,
  initTelegramWebApp,
  loadAppData,
  remoteParseIfConfigured,
  saveAppData,
  triggerHaptic,
} from './utils/storage';
import { parseFreeText } from './utils/parser';
import { createInitialData } from './data/demoData';
import { HeroStage } from './components/HeroStage';
import { QuickInputBar } from './components/QuickInputBar';
import { DashboardView } from './components/DashboardView';
import { NutritionView } from './components/NutritionView';
import { WorkoutView } from './components/WorkoutView';
import { SkillsView } from './components/SkillsView';
import { SleepView } from './components/SleepView';
import { CalendarView } from './components/CalendarView';
import { NotesView } from './components/NotesView';
import { InsightsView } from './components/InsightsView';
import { SettingsView } from './components/SettingsView';

const SECTION_TITLES: Record<NavSection, string> = {
  hub: 'LifeOS • Черноморец',
  state: 'Моё состояние',
  nutrition: 'Питание и вода',
  workouts: 'Силовые тренировки',
  skills: 'Скиллы тела',
  sleep: 'Сон и пробуждение',
  calendar: 'Календарь и графики',
  notes: 'Заметки и оценки',
  insights: 'Инсайты и уровень',
  settings: 'Настройки',
};

const makeId = () => Math.random().toString(36).slice(2, 10);
const nowTime = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export default function App() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [section, setSection] = useState<NavSection>('hub');
  const [sleepInitialMode, setSleepInitialMode] = useState<'sleep' | 'wake'>('sleep');
  const [period, setPeriod] = useState<PeriodFilter>('all');
  const [heroAction, setHeroAction] = useState<HeroAction>('idle');
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [lastXpGain, setLastXpGain] = useState<number | null>(null);
  const [toast, setToast] = useState<{ msg: string; xp?: number } | null>(null);
  const actionTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    initTelegramWebApp();
  }, []);

  useEffect(() => {
    saveAppData(data);
  }, [data]);

  const triggerHero = useCallback((action: HeroAction, message: string, xpGain = 0) => {
    setHeroAction(action);
    setActionMessage(message);
    setLastXpGain(xpGain > 0 ? xpGain : null);
    setToast({ msg: message, xp: xpGain > 0 ? xpGain : undefined });
    triggerHaptic(action === 'stress' ? 'warning' : 'success');

    if (actionTimerRef.current) window.clearTimeout(actionTimerRef.current);
    actionTimerRef.current = window.setTimeout(() => {
      setHeroAction('idle');
    }, 3600);

    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  const todayKey = getTodayKey();
  const todayScore = useMemo(() => evaluateDay(data, todayKey), [data, todayKey]);
  const allScore = useMemo(() => aggregatePeriod(data, 'all'), [data]);
  const detox = useMemo(() => isDetoxModeActive(data.days, todayKey), [data.days, todayKey]);
  const levelInfo = useMemo(() => getLevelInfo(data.xp.total), [data.xp.total]);

  // Calculate active streak of green/logged days
  const streak = useMemo(() => {
    const dates = Object.keys(data.days).sort();
    let count = 0;
    for (let i = dates.length - 1; i >= 0; i--) {
      const d = data.days[dates[i]];
      if (d.meals.length > 0 || d.workout.status === 'done' || d.workout.status === 'rest') count++;
      else break;
    }
    return count;
  }, [data.days]);

  const handleQuickWater = useCallback(
    (ml: number) => {
      setData((prev) => {
        const day = ensureDay(prev, todayKey);
        return {
          ...prev,
          days: {
            ...prev.days,
            [todayKey]: { ...day, waterExtraMl: (day.waterExtraMl || 0) + ml },
          },
          xp: {
            ...prev.xp,
            total: prev.xp.total + 10,
            recovery: prev.xp.recovery + 10,
          },
        };
      });
      triggerHero('water', `Вода: +${ml} мл записано`, 10);
    },
    [todayKey, triggerHero]
  );

  const handleUpdateSubjective = useCallback(
    (key: 'nervous' | 'energy' | 'focus', value: number) => {
      setData((prev) => {
        const day = ensureDay(prev, todayKey);
        return {
          ...prev,
          days: {
            ...prev.days,
            [todayKey]: {
              ...day,
              subjective: { ...day.subjective, [key]: value },
            },
          },
        };
      });
      const label = key === 'nervous' ? 'Нервное состояние' : key === 'energy' ? 'Энергия' : 'Фокус';
      triggerHero(value < 50 ? 'stress' : 'happy', `${label}: ${value}%`);
    },
    [todayKey, triggerHero]
  );

  const handlePerformSkill = useCallback(
    (skillId: string, skillName: string, description = 'Выполнено сегодня') => {
      setData((prev) => {
        const day = ensureDay(prev, todayKey);
        return {
          ...prev,
          days: {
            ...prev.days,
            [todayKey]: {
              ...day,
              skillLogs: [
                ...day.skillLogs,
                { id: makeId(), skillId, skillName, time: nowTime(), description },
              ],
            },
          },
          xp: {
            ...prev.xp,
            total: prev.xp.total + 25,
            mobility: prev.xp.mobility + 25,
          },
        };
      });
      triggerHero('skill', `Скилл «${skillName}» — снова 100%!`, 25);
    },
    [todayKey, triggerHero]
  );

  const handleCreateSkill = useCallback(
    (name: string, category: string, firstNote = 'Первая тренировка') => {
      const id = `sk-${makeId()}`;
      setData((prev) => {
        const day = ensureDay(prev, todayKey);
        return {
          ...prev,
          skills: [...prev.skills, { id, name, category, createdAt: todayKey, active: true }],
          days: {
            ...prev.days,
            [todayKey]: {
              ...day,
              skillLogs: [
                ...day.skillLogs,
                { id: makeId(), skillId: id, skillName: name, time: nowTime(), description: firstNote },
              ],
            },
          },
          xp: { ...prev.xp, total: prev.xp.total + 40, mobility: prev.xp.mobility + 40 },
        };
      });
      triggerHero('skill', `Новый скилл «${name}» создан и получил 100%!`, 40);
    },
    [todayKey, triggerHero]
  );

  const handleFreeText = useCallback(
    async (raw: string) => {
      // Optional FastAPI LLM endpoint first (falls back silently to local smart parser)
      if (data.goals.apiUrl) {
        await remoteParseIfConfigured(data.goals.apiUrl, raw, todayKey);
      }

      const parsed = parseFreeText(raw, data.skills);

      if (parsed.kind === 'water') {
        handleQuickWater(parsed.ml);
        return;
      }

      if (parsed.kind === 'food') {
        setData((prev) => {
          const day = ensureDay(prev, todayKey);
          return {
            ...prev,
            days: { ...prev.days, [todayKey]: { ...day, meals: [...day.meals, parsed.meal] } },
            xp: { ...prev.xp, total: prev.xp.total + 20, recovery: prev.xp.recovery + 20 },
          };
        });
        triggerHero('food', parsed.summary, 20);
        return;
      }

      if (parsed.kind === 'workout') {
        setData((prev) => {
          const day = ensureDay(prev, todayKey);
          const mergedExercises =
            parsed.exercises.length > 0
              ? [...day.workout.exercises, ...parsed.exercises]
              : day.workout.exercises;
          return {
            ...prev,
            days: {
              ...prev.days,
              [todayKey]: {
                ...day,
                workout: {
                  status: parsed.status,
                  title: parsed.title || day.workout.title,
                  exercises: mergedExercises,
                },
              },
            },
            xp:
              parsed.status === 'done'
                ? { ...prev.xp, total: prev.xp.total + 45, strength: prev.xp.strength + 45 }
                : prev.xp,
          };
        });
        triggerHero(parsed.action, parsed.summary, parsed.status === 'done' ? 45 : 0);
        return;
      }

      if (parsed.kind === 'skill') {
        const existing = data.skills.find(
          (s) => s.name.toLowerCase() === parsed.skillName.toLowerCase()
        );
        if (existing) {
          handlePerformSkill(existing.id, existing.name, parsed.description);
        } else {
          handleCreateSkill(parsed.skillName, 'Мобильность', parsed.description);
        }
        return;
      }

      if (parsed.kind === 'subjective') {
        setData((prev) => {
          const day = ensureDay(prev, todayKey);
          return {
            ...prev,
            days: {
              ...prev.days,
              [todayKey]: {
                ...day,
                subjective: {
                  ...day.subjective,
                  ...(parsed.nervous !== undefined ? { nervous: parsed.nervous } : {}),
                  ...(parsed.energy !== undefined ? { energy: parsed.energy } : {}),
                  ...(parsed.focus !== undefined ? { focus: parsed.focus } : {}),
                },
              },
            },
          };
        });
        triggerHero(parsed.action, parsed.summary, 10);
        return;
      }

      if (parsed.kind === 'activity') {
        setData((prev) => {
          const day = ensureDay(prev, todayKey);
          return {
            ...prev,
            days: {
              ...prev.days,
              [todayKey]: { ...day, activities: [...day.activities, parsed.activity] },
            },
            xp: { ...prev.xp, total: prev.xp.total + 15, endurance: prev.xp.endurance + 15 },
          };
        });
        triggerHero(parsed.action, parsed.summary, 15);
      }
    },
    [data.goals.apiUrl, data.skills, handleCreateSkill, handlePerformSkill, handleQuickWater, todayKey, triggerHero]
  );

  const handleSetWorkoutStatus = useCallback(
    (status: WorkoutStatus, title = '') => {
      setData((prev) => {
        const day = ensureDay(prev, todayKey);
        return {
          ...prev,
          days: {
            ...prev.days,
            [todayKey]: { ...day, workout: { ...day.workout, status, title } },
          },
          xp:
            status === 'done'
              ? { ...prev.xp, total: prev.xp.total + 30, strength: prev.xp.strength + 30 }
              : prev.xp,
        };
      });
      if (status === 'done') triggerHero('workout', 'Тренировка выполнена (100%)! Красавец!', 30);
      else if (status === 'rest') triggerHero('sleep', 'Запланированный отдых (100%). Восстанавливаемся!');
      else triggerHero('stress', 'Отмечен пропуск тренировки (0%).');
    },
    [todayKey, triggerHero]
  );

  const handleDeleteMeal = useCallback(
    (mealId: string) => {
      setData((prev) => {
        const day = ensureDay(prev, todayKey);
        return {
          ...prev,
          days: {
            ...prev.days,
            [todayKey]: { ...day, meals: day.meals.filter((m) => m.id !== mealId) },
          },
        };
      });
    },
    [todayKey]
  );

  const handleDeleteNote = useCallback(
    (id: string) => {
      setData((prev) => {
        const day = ensureDay(prev, todayKey);
        return {
          ...prev,
          days: {
            ...prev.days,
            [todayKey]: { ...day, activities: day.activities.filter((a) => a.id !== id) },
          },
        };
      });
    },
    [todayKey]
  );

  const handleSaveSleep = useCallback(
    (bedTime: string, nervous?: number, energy?: number, focus?: number, summary?: string) => {
      setData((prev) => {
        const day = ensureDay(prev, todayKey);
        return {
          ...prev,
          days: {
            ...prev.days,
            [todayKey]: {
              ...day,
              subjective: {
                ...day.subjective,
                ...(nervous !== undefined ? { nervous } : {}),
                ...(energy !== undefined ? { energy } : {}),
                ...(focus !== undefined ? { focus } : {}),
              },
              sleep: { ...day.sleep, bedTime, eveningSummary: summary },
            },
          },
          xp: { ...prev.xp, total: prev.xp.total + 20, recovery: prev.xp.recovery + 20 },
        };
      });
      triggerHero('sleep', `Спокойной ночи! Отход ко сну: ${bedTime} 🌙`, 20);
    },
    [todayKey, triggerHero]
  );

  const handleSaveWake = useCallback(
    (wakeTime: string, durationMin: number, briefing: string) => {
      setData((prev) => {
        const day = ensureDay(prev, todayKey);
        return {
          ...prev,
          days: {
            ...prev.days,
            [todayKey]: {
              ...day,
              sleep: { ...day.sleep, wakeTime, durationMin, morningBriefing: briefing },
            },
          },
          xp: { ...prev.xp, total: prev.xp.total + 20, recovery: prev.xp.recovery + 20 },
        };
      });
      const h = Math.floor(durationMin / 60);
      const m = durationMin % 60;
      triggerHero('wake', `Доброе утро! Сон: ${h}ч ${m}м ☀️`, 20);
    },
    [todayKey, triggerHero]
  );

  const handleSaveGoals = useCallback(
    (goals: UserGoals) => {
      setData((prev) => ({ ...prev, goals }));
      triggerHero('happy', 'Нормы и настройки обновлены!');
    },
    [triggerHero]
  );

  const handleResetDemo = useCallback(() => {
    setData(createInitialData());
    triggerHero('happy', 'Демо-данные восстановлены!');
  }, [triggerHero]);

  return (
    <div className="min-h-screen sea-bg text-slate-100 relative overflow-x-hidden">
      {/* Minimal executive top bar */}
      <header className="sticky top-0 z-40 backdrop-blur-md bg-[#080a0f]/85 border-b border-slate-800/80">
        <div className="max-w-2xl mx-auto px-3 sm:px-4 h-13 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {section !== 'hub' ? (
              <button
                type="button"
                onClick={() => setSection('hub')}
                className="w-8 h-8 rounded-lg bg-[#111622] border border-slate-700/80 flex items-center justify-center text-slate-300 hover:text-white hover:border-slate-500 cursor-pointer shrink-0 transition"
                title="Назад к дашборду"
              >
                <ArrowLeft className="w-4 h-4" strokeWidth={1.7} />
              </button>
            ) : (
              <div className="w-8 h-8 rounded-lg bg-[#111622] border border-blue-500/35 flex items-center justify-center shrink-0">
                <svg viewBox="0 0 24 24" className="w-4 h-4 text-blue-400" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="5" r="2.2" />
                  <line x1="12" y1="7.2" x2="12" y2="21" />
                  <path d="M5 13H2a10 10 0 0 0 20 0h-3" />
                </svg>
              </div>
            )}
            <div className="min-w-0">
              <h1 className="text-[13px] sm:text-sm font-semibold text-slate-100 tracking-tight truncate">
                {SECTION_TITLES[section]}
              </h1>
              <div className="text-[10px] text-slate-400 flex items-center gap-2 tabular-nums">
                <span>Сегодня {todayScore.overallPct}%</span>
                <span className="text-slate-600">/</span>
                <span>Среднее {allScore.overallPct}%</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSection('insights')}
              className="px-2.5 py-1 rounded-md bg-[#111622] hover:bg-[#171f30] border border-slate-800 text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer tabular-nums transition"
            >
              <Trophy className="w-3 h-3 text-blue-400" strokeWidth={1.8} />
              LVL {levelInfo.level}
            </button>
            <div className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#111622] border border-slate-800 text-slate-300 text-[11px] font-semibold tabular-nums">
              <Flame className="w-3 h-3 text-amber-400" strokeWidth={1.8} />
              {streak} дн
            </div>
            <button
              type="button"
              onClick={() => setSection('settings')}
              className="w-8 h-8 rounded-lg bg-[#111622] border border-slate-800 hover:border-slate-600 flex items-center justify-center text-slate-400 hover:text-white cursor-pointer transition"
              title="Настройки"
            >
              <Settings className="w-4 h-4" strokeWidth={1.7} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-2xl mx-auto px-3 sm:px-4 pt-3 pb-10">
        {detox && section === 'hub' && (
          <div className="mb-2 px-3 py-2 rounded-2xl bg-rose-950/35 border border-rose-500/40 flex items-center gap-2 text-[11px] text-rose-200">
            <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
            <span>Активен щадящий режим «Антистресс» — штрафы за скиллы заморожены.</span>
          </div>
        )}

        <AnimatePresence mode="wait">
          {section === 'hub' && (
            <motion.div
              key="hub"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.22 }}
              className="flex flex-col items-center justify-between gap-2"
            >
              <HeroStage
                action={heroAction}
                actionMessage={actionMessage}
                lastXpGain={lastXpGain}
                overallPct={todayScore.overallPct}
                nutritionPct={todayScore.nutritionPct}
                workoutPct={todayScore.workoutPct}
                sleepPct={todayScore.sleepPct}
                skillsPct={todayScore.skillsPct}
                waterPct={todayScore.waterPct}
                notesCount={data.days[todayKey]?.activities.length ?? 0}
                onNavigate={(sec) => {
                  if (sec === 'sleep') setSleepInitialMode('sleep');
                  setSection(sec);
                }}
                onTriggerPose={(act, msg) => triggerHero(act, msg)}
              />

              <QuickInputBar
                onSubmitText={handleFreeText}
                onQuickWater={handleQuickWater}
                onOpenSleep={() => {
                  setSleepInitialMode('sleep');
                  setSection('sleep');
                }}
                onOpenWake={() => {
                  setSleepInitialMode('wake');
                  setSection('sleep');
                }}
                onQuickNavigate={(sec) => setSection(sec)}
              />

              {/* Crisp hairline-divided KPI summary bar */}
              <div className="w-full max-w-[540px] glass-card rounded-xl grid grid-cols-4 divide-x divide-slate-800/80 overflow-hidden mt-1">
                <button
                  type="button"
                  onClick={() => setSection('nutrition')}
                  className="py-2.5 px-2 text-center hover:bg-slate-800/35 transition cursor-pointer"
                >
                  <div className="text-[10px] uppercase tracking-wider text-slate-500">Ккал</div>
                  <div className="text-sm font-semibold tabular-nums text-slate-100 mt-0.5">
                    {todayScore.totals.kcal}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickWater(250)}
                  className="py-2.5 px-2 text-center hover:bg-slate-800/35 transition cursor-pointer"
                  title="Нажмите, чтобы добавить +250 мл"
                >
                  <div className="text-[10px] uppercase tracking-wider text-slate-500">Вода</div>
                  <div className="text-sm font-semibold tabular-nums text-sky-400 mt-0.5">
                    {(todayScore.totals.waterMl / 1000).toFixed(2)} л
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setSection('workouts')}
                  className="py-2.5 px-2 text-center hover:bg-slate-800/35 transition cursor-pointer"
                >
                  <div className="text-[10px] uppercase tracking-wider text-slate-500">Треня</div>
                  <div className="text-sm font-semibold tabular-nums text-emerald-400 mt-0.5">
                    {todayScore.workoutPct}%
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setSection('skills')}
                  className="py-2.5 px-2 text-center hover:bg-slate-800/35 transition cursor-pointer"
                >
                  <div className="text-[10px] uppercase tracking-wider text-slate-500">Скиллы</div>
                  <div className="text-sm font-semibold tabular-nums text-violet-300 mt-0.5">
                    {todayScore.skillsPct}%
                  </div>
                </button>
              </div>
            </motion.div>
          )}

          {section === 'state' && (
            <motion.div key="state" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <DashboardView
                data={data}
                period={period}
                onChangePeriod={setPeriod}
                onUpdateSubjective={handleUpdateSubjective}
                onPerformSkill={(id, name) => handlePerformSkill(id, name)}
                onOpenSection={(s) => setSection(s)}
              />
            </motion.div>
          )}

          {section === 'nutrition' && (
            <motion.div key="nutrition" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <NutritionView
                data={data}
                onAddFoodText={handleFreeText}
                onQuickWater={handleQuickWater}
                onDeleteMeal={handleDeleteMeal}
              />
            </motion.div>
          )}

          {section === 'workouts' && (
            <motion.div key="workouts" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <WorkoutView
                data={data}
                onSetWorkoutStatus={handleSetWorkoutStatus}
                onAddWorkoutText={handleFreeText}
              />
            </motion.div>
          )}

          {section === 'skills' && (
            <motion.div key="skills" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <SkillsView
                data={data}
                onPerformSkill={handlePerformSkill}
                onCreateSkill={handleCreateSkill}
              />
            </motion.div>
          )}

          {section === 'sleep' && (
            <motion.div key="sleep" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <SleepView
                data={data}
                initialMode={sleepInitialMode}
                onSaveSleep={handleSaveSleep}
                onSaveWake={handleSaveWake}
              />
            </motion.div>
          )}

          {section === 'calendar' && (
            <motion.div key="calendar" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <CalendarView data={data} />
            </motion.div>
          )}

          {section === 'notes' && (
            <motion.div key="notes" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <NotesView
                data={data}
                onAddNote={handleFreeText}
                onDeleteNote={handleDeleteNote}
                onUpdateSubjective={handleUpdateSubjective}
              />
            </motion.div>
          )}

          {section === 'insights' && (
            <motion.div key="insights" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <InsightsView data={data} />
            </motion.div>
          )}

          {section === 'settings' && (
            <motion.div key="settings" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <SettingsView
                data={data}
                onSaveGoals={handleSaveGoals}
                onResetDemo={handleResetDemo}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Subtle notification bar for inner sections */}
      <AnimatePresence>
        {toast && section !== 'hub' && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-[#111622] border border-slate-700/80 shadow-xl flex items-center gap-2.5 text-xs text-slate-100 max-w-[92vw]"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400 shrink-0" />
            <span className="truncate">{toast.msg}</span>
            {toast.xp && (
              <span className="shrink-0 text-emerald-400 font-semibold tabular-nums text-[11px]">
                +{toast.xp} XP
              </span>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
