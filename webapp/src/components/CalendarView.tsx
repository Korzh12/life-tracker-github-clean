import React, { useMemo, useState } from 'react';
import { CalendarDays, X } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { AppData, PeriodFilter } from '../types';
import {
  evaluateDay,
  formatMinutes,
  getPeriodDates,
  pctBadgeClass,
  pctColor,
} from '../utils/analytics';

interface CalendarViewProps {
  data: AppData;
}

const CHART_METRICS = [
  { id: 'overall', label: 'Общее %', color: '#38bdf8' },
  { id: 'sleep', label: 'Сон (ч)', color: '#818cf8' },
  { id: 'nervous', label: 'Нервн. сост. %', color: '#34d399' },
  { id: 'kcal', label: 'Калории', color: '#fb923c' },
  { id: 'nutrition', label: 'Питание %', color: '#22c55e' },
] as const;

type ChartMetricId = (typeof CHART_METRICS)[number]['id'];

const PERIODS: Array<{ id: PeriodFilter; label: string }> = [
  { id: '1d', label: 'День' },
  { id: '3d', label: '3 дня' },
  { id: '7d', label: '7 дней' },
  { id: '14d', label: '2 недели' },
  { id: '30d', label: 'Месяц' },
];

export const CalendarView: React.FC<CalendarViewProps> = ({ data }) => {
  const [period, setPeriod] = useState<PeriodFilter>('14d');
  const [metric, setMetric] = useState<ChartMetricId>('overall');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const dates = useMemo(() => getPeriodDates(data, period), [data, period]);
  const allDates = useMemo(() => Object.keys(data.days).sort(), [data.days]);

  const chartData = useMemo(() => {
    return dates.map((d) => {
      const e = evaluateDay(data, d);
      return {
        date: d.slice(5),
        fullDate: d,
        overall: e.overallPct,
        sleep: e.sleepHours,
        nervous: e.extended.nervous,
        kcal: e.totals.kcal,
        nutrition: e.nutritionPct,
      };
    });
  }, [data, dates]);

  const activeMetric = CHART_METRICS.find((m) => m.id === metric)!;
  const detailScore = selectedDate ? evaluateDay(data, selectedDate) : null;
  const detailDay = selectedDate ? data.days[selectedDate] : null;

  return (
    <div className="space-y-4 pb-8">
      {/* Period filter */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {PERIODS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPeriod(p.id)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition ${
              period === p.id
                ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                : 'bg-slate-900/70 text-slate-300 border-slate-700/70'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Dynamics Chart */}
      <div className="glass-card rounded-3xl p-4 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-base font-extrabold text-white font-display">Графики динамики</h2>
          <div className="flex flex-wrap gap-1.5">
            {CHART_METRICS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMetric(m.id)}
                className={`text-[11px] px-2.5 py-1 rounded-full border cursor-pointer transition ${
                  metric === m.id
                    ? 'bg-slate-800 border-sky-400 text-white font-bold'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
        <div className="h-[210px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="metricGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={activeMetric.color} stopOpacity={0.4} />
                  <stop offset="95%" stopColor={activeMetric.color} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
              <YAxis stroke="#64748b" fontSize={11} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#334155',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
              />
              <Area
                type="monotone"
                dataKey={metric}
                name={activeMetric.label}
                stroke={activeMetric.color}
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#metricGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Interactive color-coded calendar */}
      <div className="glass-card rounded-3xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-cyan-400" />
            <h3 className="text-sm font-bold text-white">Интерактивный календарь</h3>
          </div>
          <span className="text-[11px] text-slate-400">Нажми на день</span>
        </div>

        <div className="grid grid-cols-5 sm:grid-cols-7 gap-2">
          {allDates.map((dKey) => {
            const e = evaluateDay(data, dKey);
            const color = pctColor(e.overallPct);
            const isSelected = selectedDate === dKey;
            return (
              <button
                key={dKey}
                type="button"
                onClick={() => setSelectedDate(dKey)}
                style={{
                  backgroundColor: `${color}22`,
                  borderColor: isSelected ? '#ffffff' : `${color}70`,
                }}
                className="rounded-2xl border p-2 flex flex-col items-center justify-center transition hover:scale-105 cursor-pointer"
              >
                <span className="text-[10px] text-slate-300">{dKey.slice(5)}</span>
                <span className="text-sm font-extrabold" style={{ color }}>
                  {e.overallPct}%
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Day Detail Modal Card */}
      {selectedDate && detailDay && detailScore && (
        <div className="glass-card rounded-3xl p-4 space-y-3 border-sky-400/50 bg-slate-950/90">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs text-sky-300 font-semibold">Карточка дня</div>
              <h3 className="text-lg font-extrabold text-white">{selectedDate}</h3>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`px-3 py-1 rounded-full border font-extrabold text-sm ${pctBadgeClass(
                  detailScore.overallPct
                )}`}
              >
                {detailScore.overallPct}%
              </span>
              <button
                type="button"
                onClick={() => setSelectedDate(null)}
                className="p-1.5 rounded-full bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="rounded-xl bg-slate-900 p-2.5 border border-slate-800">
              <div className="text-slate-400 text-[10px]">Сон</div>
              <div className="font-bold text-indigo-300">
                {detailDay.sleep.bedTime || '—'} → {detailDay.sleep.wakeTime || '—'}
              </div>
              <div className="text-[10px] text-slate-500">
                {formatMinutes(detailDay.sleep.durationMin)}
              </div>
            </div>
            <div className="rounded-xl bg-slate-900 p-2.5 border border-slate-800">
              <div className="text-slate-400 text-[10px]">Питание</div>
              <div className="font-bold text-emerald-300">{detailScore.totals.kcal} ккал</div>
              <div className="text-[10px] text-slate-500">
                Б {detailScore.totals.protein} / Ж {detailScore.totals.fat} / У {detailScore.totals.carbs}
              </div>
            </div>
            <div className="rounded-xl bg-slate-900 p-2.5 border border-slate-800">
              <div className="text-slate-400 text-[10px]">Тренировка</div>
              <div className="font-bold text-orange-300">{detailScore.workoutPct}%</div>
              <div className="text-[10px] text-slate-500 truncate">{detailScore.workoutLabel}</div>
            </div>
            <div className="rounded-xl bg-slate-900 p-2.5 border border-slate-800">
              <div className="text-slate-400 text-[10px]">Нервн. сост.</div>
              <div className="font-bold text-sky-300">{detailScore.extended.nervous}%</div>
              <div className="text-[10px] text-slate-500">
                Вода {(detailScore.totals.waterMl / 1000).toFixed(2)} л
              </div>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div>
              <span className="font-bold text-slate-200">🍽️ Приёмы пищи:</span>{' '}
              <span className="text-slate-300">
                {detailDay.meals.map((m) => m.title).join(' | ') || 'не записаны'}
              </span>
            </div>
            <div>
              <span className="font-bold text-slate-200">🏋️ Силовая:</span>{' '}
              <span className="text-slate-300">
                {detailDay.workout.exercises.length
                  ? detailDay.workout.exercises.map((e) => `${e.name} ${e.weight}×${e.reps}`).join(', ')
                  : detailScore.workoutLabel}
              </span>
            </div>
            <div>
              <span className="font-bold text-slate-200">🤸 Скиллы:</span>{' '}
              <span className="text-slate-300">
                {detailDay.skillLogs.length
                  ? detailDay.skillLogs.map((s) => `${s.skillName} (100%)`).join(', ')
                  : 'не отмечались'}
              </span>
            </div>
            <div>
              <span className="font-bold text-slate-200">📝 Активности:</span>{' '}
              <span className="text-slate-300">
                {detailDay.activities.length
                  ? detailDay.activities.map((a) => a.text).join('; ')
                  : 'нет заметок'}
              </span>
            </div>
            <div>
              <span className="font-bold text-emerald-300">Лидеры:</span>{' '}
              <span className="text-slate-300">
                {detailScore.surpluses.slice(0, 3).map((s) => `${s.label.split(' ')[0]} ${s.pct}%`).join(', ') || '—'}
              </span>{' '}
              · <span className="font-bold text-rose-300">Дефициты:</span>{' '}
              <span className="text-slate-300">
                {detailScore.deficits.slice(0, 3).map((d) => `${d.label.split(' ')[0]} ${d.pct}%`).join(', ') || 'нет'}
              </span>
            </div>
          </div>

          {detailDay.sleep.eveningSummary && (
            <div className="rounded-2xl bg-slate-900/90 border border-indigo-400/25 p-3 text-xs text-slate-200 whitespace-pre-line">
              {detailDay.sleep.eveningSummary}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
