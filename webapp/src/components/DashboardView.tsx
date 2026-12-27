import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronDown,
  ChevronRight,
  Droplets,
  Dumbbell,
  Moon,
  Sparkles,
  Utensils,
  Zap,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import { AppData, PeriodFilter } from '../types';
import { aggregatePeriod, isDetoxModeActive, pctBadgeClass } from '../utils/analytics';
import { GradientBar } from './GradientBar';

interface DashboardViewProps {
  data: AppData;
  period: PeriodFilter;
  onChangePeriod: (p: PeriodFilter) => void;
  onUpdateSubjective: (key: 'nervous' | 'energy' | 'focus', value: number) => void;
  onPerformSkill: (skillId: string, skillName: string) => void;
  onOpenSection: (sec: 'nutrition' | 'workouts' | 'skills' | 'sleep') => void;
}

const PERIODS: Array<{ id: PeriodFilter; label: string }> = [
  { id: 'all', label: 'Всё время' },
  { id: '1d', label: 'День' },
  { id: '3d', label: '3 дня' },
  { id: '7d', label: '7 дней' },
  { id: '14d', label: '2 недели' },
  { id: '30d', label: 'Месяц' },
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  data,
  period,
  onChangePeriod,
  onUpdateSubjective,
  onPerformSkill,
  onOpenSection,
}) => {
  const [openNutrition, setOpenNutrition] = useState(true);
  const [openMicros, setOpenMicros] = useState(false);
  const [openSkills, setOpenSkills] = useState(false);
  const [openExtended, setOpenExtended] = useState(true);

  const score = aggregatePeriod(data, period);
  const todayStr = Object.keys(data.days).sort().slice(-1)[0];
  const detox = isDetoxModeActive(data.days, todayStr);
  const goals = data.goals;

  const extendedList = [
    {
      key: 'nervous' as const,
      label: 'Нервное состояние / Стресс',
      value: score.extended.nervous,
      manual: true,
      desc: score.extended.nervousManual ? 'Ручная оценка' : 'Авторасчёт (настрой ползунком)',
    },
    {
      key: 'energy' as const,
      label: 'Уровень энергии / Бодрость',
      value: score.extended.energy,
      manual: true,
      desc: score.extended.energyManual ? 'Скорректировано вручную' : 'Авторасчёт: сон + калории + вода',
    },
    {
      key: 'recovery' as const,
      label: 'Восстановление мышц / ЦНС',
      value: score.extended.recovery,
      manual: false,
      desc: 'Авторасчёт: сон + белок + магний + статус тренировки',
    },
    {
      key: 'focus' as const,
      label: 'Качество концентрации / Фокус',
      value: score.extended.focus,
      manual: true,
      desc: score.extended.focusManual ? 'Ручная оценка' : 'Авторасчёт: сон + вода + вит. B + омега-3',
    },
    {
      key: 'tone' as const,
      label: 'Тонус / Лёгкость в теле',
      value: score.extended.tone,
      manual: false,
      desc: 'Растяжка, скиллы мобильности, йога, контрастный душ',
    },
    {
      key: 'discipline' as const,
      label: 'Дисциплина / Консистентность',
      value: score.extended.discipline,
      manual: false,
      desc: 'Процент дней без пропусков тренировок и лога еды',
    },
    {
      key: 'immunity' as const,
      label: 'Иммунный / Витаминный буфер',
      value: score.extended.immunity,
      manual: false,
      desc: 'Среднее по витаминам C, D, цинку и железу',
    },
    {
      key: 'cleanDiet' as const,
      label: 'Пищевой баланс / Чистота',
      value: score.extended.cleanDiet,
      manual: false,
      desc: 'Клетчатка, вода и отсутствие перекосов по КБЖУ',
    },
  ];

  return (
    <div className="space-y-4 pb-8">
      {/* Period filter */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {PERIODS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onChangePeriod(p.id)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer border ${
              period === p.id
                ? 'bg-sky-500 text-white border-sky-400 shadow-lg shadow-sky-900/40'
                : 'bg-slate-900/70 text-slate-300 border-slate-700/60 hover:border-sky-400/50'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Detox Alert */}
      {detox && (
        <div className="glass-card rounded-2xl p-3.5 border-rose-500/40 bg-rose-950/25 flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div className="text-xs text-rose-100 leading-relaxed">
            <span className="font-bold text-rose-300">Режим «Детокс / Антистресс» активен:</span>{' '}
            нервное состояние ниже 50% несколько дней подряд. Штрафы за пропуск скиллов приостановлены — сфокусируйся на сне, дыхании и мягкой растяжке!
          </div>
        </div>
      )}

      {/* Overall Summary Card */}
      <div className="glass-card rounded-3xl p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="text-lg font-extrabold text-white font-display">Моё состояние</h2>
            <p className="text-xs text-slate-400">
              {period === 'all' ? 'Среднее за всё время' : `Сводка: ${PERIODS.find((x) => x.id === period)?.label}`}
            </p>
          </div>
          <div
            className={`px-3.5 py-1.5 rounded-2xl border font-extrabold text-xl ${pctBadgeClass(
              score.overallPct
            )}`}
          >
            {score.overallPct}%
          </div>
        </div>
        <GradientBar label="Интегральный балл образа жизни" pct={score.overallPct} height="lg" showBadge={false} />
      </div>

      {/* BLOCK A: Nutrition Accordion */}
      <div className="glass-card rounded-3xl overflow-hidden">
        <button
          type="button"
          onClick={() => setOpenNutrition((v) => !v)}
          className="w-full p-4 flex items-center gap-3 text-left cursor-pointer hover:bg-slate-800/30 transition"
        >
          <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shrink-0">
            <Utensils className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <GradientBar label="Блок А: Питание" pct={score.nutritionPct} />
          </div>
          {openNutrition ? (
            <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
          ) : (
            <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
          )}
        </button>

        <AnimatePresence>
          {openNutrition && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-slate-800/70"
            >
              <div className="p-4 space-y-3.5 bg-slate-950/35">
                <GradientBar
                  label="КБЖУ (баланс относительно нормы)"
                  sublabel={`${score.totals.kcal}/${goals.kcal} ккал · Б ${score.totals.protein}/${goals.protein}г · Ж ${score.totals.fat}/${goals.fat}г · У ${score.totals.carbs}/${goals.carbs}г`}
                  pct={score.kbjuPct}
                  height="sm"
                />
                <GradientBar
                  label="Клетчатка"
                  sublabel={`${score.totals.fiber} / ${goals.fiber} г`}
                  pct={score.fiberPct}
                  height="sm"
                />
                <GradientBar
                  label="Вода"
                  sublabel={`${(score.totals.waterMl / 1000).toFixed(2)} / ${(goals.waterMl / 1000).toFixed(1)} л`}
                  pct={score.waterPct}
                  height="sm"
                  rightExtra={<Droplets className="w-3.5 h-3.5 text-sky-400" />}
                />

                {/* Nested Accordion: Micros ranked list */}
                <div className="rounded-2xl bg-slate-900/60 border border-slate-800/80 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenMicros((v) => !v)}
                    className="w-full p-3 flex items-center gap-2 cursor-pointer hover:bg-slate-800/40 transition"
                  >
                    <div className="flex-1 min-w-0">
                      <GradientBar
                        label="Макро- и микронутриенты (18 шт)"
                        sublabel={`Лидеров 100%+: ${score.surpluses.length} · Дефицитов: ${score.deficits.length}`}
                        pct={score.microsPct}
                        height="sm"
                      />
                    </div>
                    {openMicros ? (
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                  </button>
                  <AnimatePresence>
                    {openMicros && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden border-t border-slate-800/70"
                      >
                        <div className="p-3 space-y-2.5 max-h-[340px] overflow-y-auto">
                          {score.nutrients.map((n) => (
                            <GradientBar
                              key={n.key}
                              label={n.label + (n.isLimit ? ' (лимит)' : '')}
                              sublabel={`${n.fact} / ${n.goal} ${n.unit}`}
                              pct={n.cappedPct}
                              rawPctLabel={`${n.pct}%`}
                              height="sm"
                            />
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenSection('nutrition')}
                  className="text-xs font-semibold text-emerald-300 hover:text-emerald-200 cursor-pointer"
                >
                  Открыть подробный дневник питания →
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* BLOCK B: Workouts */}
      <div className="glass-card rounded-3xl p-4 flex items-center gap-3">
        <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-orange-500 to-rose-600 flex items-center justify-center shrink-0">
          <Dumbbell className="w-4 h-4 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <GradientBar
            label="Блок Б: Тренировки"
            sublabel={score.workoutLabel}
            pct={score.workoutPct}
          />
        </div>
        <button
          type="button"
          onClick={() => onOpenSection('workouts')}
          className="text-xs font-semibold text-orange-300 hover:text-orange-200 shrink-0 cursor-pointer"
        >
          Открыть
        </button>
      </div>

      {/* BLOCK C: Sleep */}
      <div className="glass-card rounded-3xl p-4 flex items-center gap-3">
        <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-700 flex items-center justify-center shrink-0">
          <Moon className="w-4 h-4 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <GradientBar
            label="Блок В: Сон"
            sublabel={`Средняя длительность: ${score.sleepHours} ч / цель ${goals.sleepHours} ч`}
            pct={score.sleepPct}
          />
        </div>
        <button
          type="button"
          onClick={() => onOpenSection('sleep')}
          className="text-xs font-semibold text-indigo-300 hover:text-indigo-200 shrink-0 cursor-pointer"
        >
          Сон/Подъём
        </button>
      </div>

      {/* BLOCK D: Skills Accordion */}
      <div className="glass-card rounded-3xl overflow-hidden">
        <button
          type="button"
          onClick={() => setOpenSkills((v) => !v)}
          className="w-full p-4 flex items-center gap-3 text-left cursor-pointer hover:bg-slate-800/30 transition"
        >
          <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <GradientBar
              label="Блок Г: Скиллы тела"
              sublabel={
                detox
                  ? 'Штрафы на паузе (режим Антистресс)'
                  : `Активных скиллов: ${score.skillsItems.length} · просадка ниже 50%: ${
                      score.skillsItems.filter((s) => s.pct < 50).length
                    }`
              }
              pct={score.skillsPct}
            />
          </div>
          {openSkills ? (
            <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
          ) : (
            <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
          )}
        </button>

        <AnimatePresence>
          {openSkills && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-slate-800/70"
            >
              <div className="p-4 space-y-3 bg-slate-950/35">
                {score.skillsItems.map((item) => (
                  <div key={item.skill.id} className="flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <GradientBar
                        label={item.skill.name}
                        sublabel={
                          item.lastDate
                            ? `${item.lastDate} · ${item.lastDescription?.slice(0, 42) || 'выполнено'}`
                            : `Создан ${item.skill.createdAt}`
                        }
                        pct={item.pct}
                        height="sm"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => onPerformSkill(item.skill.id, item.skill.name)}
                      className="shrink-0 px-2.5 py-1 rounded-xl bg-violet-500/20 hover:bg-violet-500/35 border border-violet-400/40 text-violet-200 text-[11px] font-bold cursor-pointer active:scale-95 transition"
                    >
                      100%
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => onOpenSection('skills')}
                  className="text-xs font-semibold text-violet-300 hover:text-violet-200 cursor-pointer"
                >
                  Управлять скиллами →
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* BLOCK E: Extended State Variables */}
      <div className="glass-card rounded-3xl overflow-hidden">
        <button
          type="button"
          onClick={() => setOpenExtended((v) => !v)}
          className="w-full p-4 flex items-center gap-3 text-left cursor-pointer hover:bg-slate-800/30 transition"
        >
          <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-sky-500 to-cyan-600 flex items-center justify-center shrink-0">
            <SlidersHorizontal className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1">
            <div className="text-sm font-bold text-white">Блок Д: Расширенные переменные состояния</div>
            <div className="text-[11px] text-slate-400">Субъективные ползунки + авторасчёт по образу жизни</div>
          </div>
          {openExtended ? (
            <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
          ) : (
            <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
          )}
        </button>

        <AnimatePresence>
          {openExtended && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-slate-800/70"
            >
              <div className="p-4 space-y-4 bg-slate-950/35">
                {extendedList.map((m) => (
                  <div key={m.key} className="space-y-1.5">
                    <GradientBar label={m.label} sublabel={m.desc} pct={m.value} height="sm" />
                    {m.manual && (
                      <div className="flex items-center gap-2">
                        <Zap className="w-3 h-3 text-sky-400/70 shrink-0" />
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={m.value}
                          onChange={(e) =>
                            onUpdateSubjective(
                              m.key as 'nervous' | 'energy' | 'focus',
                              parseInt(e.target.value, 10)
                            )
                          }
                          className="w-full accent-sky-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                        />
                        <span className="text-[10px] text-slate-400 w-10 text-right">{m.value}%</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
