import React, { useMemo, useState } from 'react';
import { CheckCircle2, Coffee, Dumbbell, Plus, TrendingUp, XCircle } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { AppData, WorkoutStatus } from '../types';
import { calcE1RM, getTodayKey } from '../utils/analytics';

interface WorkoutViewProps {
  data: AppData;
  onSetWorkoutStatus: (status: WorkoutStatus, title?: string) => void;
  onAddWorkoutText: (text: string) => void;
}

export const WorkoutView: React.FC<WorkoutViewProps> = ({
  data,
  onSetWorkoutStatus,
  onAddWorkoutText,
}) => {
  const [input, setInput] = useState('');
  const [selectedEx, setSelectedEx] = useState<string>('Жим лёжа');

  const todayKey = getTodayKey();
  const workout = data.days[todayKey]?.workout ?? {
    status: 'pending' as WorkoutStatus,
    title: '',
    exercises: [],
  };

  // Build e1RM history for all recorded exercises
  const { exerciseNames, series } = useMemo(() => {
    const names = new Set<string>();
    const dates = Object.keys(data.days).sort();
    for (const d of dates) {
      for (const e of data.days[d].workout.exercises) names.add(e.name);
    }
    const list = [...names];
    const activeName = names.has(selectedEx) ? selectedEx : list[0] || '';
    const points = dates
      .map((d) => {
        const sets = data.days[d].workout.exercises.filter((e) => e.name === activeName);
        if (!sets.length) return null;
        const bestE1RM = Math.max(...sets.map((s) => calcE1RM(s.weight, s.reps)));
        const maxWeight = Math.max(...sets.map((s) => s.weight));
        return {
          date: d.slice(5),
          e1RM: bestE1RM,
          weight: maxWeight,
        };
      })
      .filter(Boolean) as Array<{ date: string; e1RM: number; weight: number }>;
    return { exerciseNames: list, series: points };
  }, [data.days, selectedEx]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    onAddWorkoutText(input.trim());
    setInput('');
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Status buttons */}
      <div className="glass-card rounded-3xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Dumbbell className="w-5 h-5 text-orange-400" />
            <h2 className="text-base font-extrabold text-white font-display">Статус дня</h2>
          </div>
          <span
            className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
              workout.status === 'done' || workout.status === 'rest'
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                : 'bg-rose-500/20 text-rose-300 border-rose-400/40'
            }`}
          >
            {workout.status === 'done' || workout.status === 'rest' ? '100%' : '0%'}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => onSetWorkoutStatus('done', workout.title || 'Силовая тренировка')}
            className={`p-3 rounded-2xl border text-center transition cursor-pointer active:scale-95 ${
              workout.status === 'done'
                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                : 'bg-slate-900/70 border-slate-700/70 text-slate-300 hover:border-emerald-400/50'
            }`}
          >
            <CheckCircle2 className="w-5 h-5 mx-auto mb-1" />
            <div className="text-xs font-bold">Выполнена</div>
            <div className="text-[10px] opacity-75">100%</div>
          </button>
          <button
            type="button"
            onClick={() => onSetWorkoutStatus('rest', 'Запланированный отдых')}
            className={`p-3 rounded-2xl border text-center transition cursor-pointer active:scale-95 ${
              workout.status === 'rest'
                ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                : 'bg-slate-900/70 border-slate-700/70 text-slate-300 hover:border-sky-400/50'
            }`}
          >
            <Coffee className="w-5 h-5 mx-auto mb-1" />
            <div className="text-xs font-bold">Отдых</div>
            <div className="text-[10px] opacity-75">100%</div>
          </button>
          <button
            type="button"
            onClick={() => onSetWorkoutStatus('missed', 'Пропуск тренировки')}
            className={`p-3 rounded-2xl border text-center transition cursor-pointer active:scale-95 ${
              workout.status === 'missed'
                ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                : 'bg-slate-900/70 border-slate-700/70 text-slate-300 hover:border-rose-400/50'
            }`}
          >
            <XCircle className="w-5 h-5 mx-auto mb-1" />
            <div className="text-xs font-bold">Пропуск</div>
            <div className="text-[10px] opacity-75">0%</div>
          </button>
        </div>
      </div>

      {/* Add exercises free text */}
      <div className="glass-card rounded-3xl p-4 space-y-3">
        <h3 className="text-sm font-bold text-white">Записать подходы</h3>
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Напр.: Жим лёжа 80x8, 85x6"
            className="flex-1 px-3.5 py-2.5 rounded-2xl bg-slate-900/90 border border-orange-500/30 focus:border-orange-400 focus:outline-none text-sm text-white placeholder:text-slate-500"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-2xl bg-gradient-to-br from-orange-500 to-rose-500 text-white font-bold flex items-center cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4" />
          </button>
        </form>

        <div className="flex flex-wrap gap-1.5">
          {['Жим лёжа 82.5x8, 87.5x6', 'Приседания 100x6, 105x5', 'Тяга штанги 75x8, 75x8'].map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => onAddWorkoutText(ex)}
              className="text-[11px] px-2.5 py-1 rounded-full bg-slate-800/80 hover:bg-orange-500/20 border border-slate-700 text-slate-300 cursor-pointer"
            >
              + {ex}
            </button>
          ))}
        </div>

        {/* Today's sets */}
        <div className="space-y-1.5 pt-1">
          <div className="text-xs text-slate-400 font-semibold">
            Сегодня ({workout.title || 'без названия'}):
          </div>
          {workout.exercises.length === 0 ? (
            <div className="text-xs text-slate-500">Подходы ещё не добавлены.</div>
          ) : (
            workout.exercises.map((s, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-900/75 border border-slate-800 text-xs"
              >
                <span className="font-semibold text-slate-100">{s.name}</span>
                <div className="flex items-center gap-3">
                  <span className="text-orange-300 font-bold">
                    {s.weight} кг × {s.reps}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    e1RM: <b className="text-sky-300">{calcE1RM(s.weight, s.reps)}</b> кг
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* e1RM Progress Chart */}
      <div className="glass-card rounded-3xl p-4 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-sky-400" />
            <h3 className="text-sm font-bold text-white">Силовой прогресс (e1RM)</h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {exerciseNames.slice(0, 4).map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => setSelectedEx(name)}
                className={`text-[11px] px-2.5 py-1 rounded-full border cursor-pointer ${
                  selectedEx === name
                    ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                    : 'bg-slate-900/70 border-slate-700 text-slate-400'
                }`}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
        <div className="h-[200px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={series}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
              <YAxis stroke="#64748b" fontSize={11} domain={['dataMin - 5', 'dataMax + 5']} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#334155',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
              />
              <Line
                type="monotone"
                dataKey="e1RM"
                name="Теорет. 1ПМ (кг)"
                stroke="#38bdf8"
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: '#38bdf8' }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
