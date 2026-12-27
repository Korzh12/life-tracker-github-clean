import React, { useState } from 'react';
import { Settings, Download, RotateCcw, Server } from 'lucide-react';
import { AppData, UserGoals } from '../types';

interface SettingsViewProps {
  data: AppData;
  onSaveGoals: (goals: UserGoals) => void;
  onResetDemo: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  data,
  onSaveGoals,
  onResetDemo,
}) => {
  const [goals, setGoals] = useState<UserGoals>(data.goals);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveGoals(goals);
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lifeos-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 pb-8">
      <form onSubmit={handleSave} className="glass-card rounded-3xl p-4 space-y-4">
        <div className="flex items-center gap-2">
          <Settings className="w-5 h-5 text-sky-400" />
          <h2 className="text-base font-extrabold text-white font-display">Настройки и нормы</h2>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <label className="space-y-1">
            <span className="text-slate-400">Имя в профиле</span>
            <input
              type="text"
              value={goals.userName}
              onChange={(e) => setGoals({ ...goals, userName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">Цель сна (ч)</span>
            <input
              type="number"
              step="0.5"
              value={goals.sleepHours}
              onChange={(e) => setGoals({ ...goals, sleepHours: parseFloat(e.target.value) || 8 })}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">Калории (ккал)</span>
            <input
              type="number"
              value={goals.kcal}
              onChange={(e) => setGoals({ ...goals, kcal: parseInt(e.target.value, 10) || 2400 })}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">Вода (мл)</span>
            <input
              type="number"
              value={goals.waterMl}
              onChange={(e) => setGoals({ ...goals, waterMl: parseInt(e.target.value, 10) || 2500 })}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">Белки (г)</span>
            <input
              type="number"
              value={goals.protein}
              onChange={(e) => setGoals({ ...goals, protein: parseInt(e.target.value, 10) || 150 })}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">Жиры (г)</span>
            <input
              type="number"
              value={goals.fat}
              onChange={(e) => setGoals({ ...goals, fat: parseInt(e.target.value, 10) || 80 })}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">Углеводы (г)</span>
            <input
              type="number"
              value={goals.carbs}
              onChange={(e) => setGoals({ ...goals, carbs: parseInt(e.target.value, 10) || 260 })}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">Клетчатка (г)</span>
            <input
              type="number"
              value={goals.fiber}
              onChange={(e) => setGoals({ ...goals, fiber: parseInt(e.target.value, 10) || 30 })}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white"
            />
          </label>
        </div>

        <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-3 space-y-2 text-xs">
          <div className="font-bold text-slate-200">Штраф общего рейтинга скиллов (&lt;50%)</div>
          <div className="flex gap-2">
            <select
              value={goals.skillPenaltyMode}
              onChange={(e) =>
                setGoals({ ...goals, skillPenaltyMode: e.target.value as 'per_skill' | 'single' })
              }
              className="flex-1 px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-200"
            >
              <option value="per_skill">За каждый упавший скилл</option>
              <option value="single">Разовый штраф при любом упавшем</option>
            </select>
            <input
              type="number"
              min={5}
              max={30}
              value={goals.skillPenaltyAmount}
              onChange={(e) =>
                setGoals({ ...goals, skillPenaltyAmount: parseInt(e.target.value, 10) || 10 })
              }
              className="w-16 px-2.5 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white text-center"
            />
          </div>
        </div>

        <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-3 space-y-1.5 text-xs">
          <div className="font-bold text-sky-300 flex items-center gap-1.5">
            <Server className="w-4 h-4" />
            URL FastAPI-бэкенда (опционально)
          </div>
          <input
            type="text"
            value={goals.apiUrl}
            onChange={(e) => setGoals({ ...goals, apiUrl: e.target.value })}
            placeholder="https://your-bot-api.example.com"
            className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white placeholder:text-slate-600"
          />
          <p className="text-[11px] text-slate-400">
            Если поле пустое, WebApp работает автономно в браузере (GitHub Pages) со встроенным парсером и localStorage.
          </p>
        </div>

        <button
          type="submit"
          className="w-full py-2.5 rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-white font-bold text-sm cursor-pointer active:scale-95"
        >
          {saved ? '✅ Сохранено!' : 'Сохранить настройки'}
        </button>
      </form>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={handleExport}
          className="flex-1 py-2.5 rounded-2xl bg-slate-900 border border-slate-700 hover:border-sky-400/50 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Экспорт JSON
        </button>
        <button
          type="button"
          onClick={onResetDemo}
          className="flex-1 py-2.5 rounded-2xl bg-rose-950/30 border border-rose-500/35 hover:border-rose-400 text-rose-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Сбросить демо-данные
        </button>
      </div>
    </div>
  );
};
