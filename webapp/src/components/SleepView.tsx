import React, { useState } from 'react';
import { Moon, Sun, Sparkles, Clock } from 'lucide-react';
import { AppData } from '../types';
import {
  calcSleepDurationMin,
  formatMinutes,
  generateEveningSummary,
  generateMorningBriefing,
  getTodayKey,
} from '../utils/analytics';

interface SleepViewProps {
  data: AppData;
  initialMode?: 'sleep' | 'wake';
  onSaveSleep: (bedTime: string, nervous?: number, energy?: number, focus?: number, summary?: string) => void;
  onSaveWake: (wakeTime: string, durationMin: number, briefing: string) => void;
}

export const SleepView: React.FC<SleepViewProps> = ({
  data,
  initialMode = 'sleep',
  onSaveSleep,
  onSaveWake,
}) => {
  const todayKey = getTodayKey();
  const day = data.days[todayKey];

  const [mode, setMode] = useState<'sleep' | 'wake'>(initialMode);
  const [bedTime, setBedTime] = useState(day?.sleep.bedTime || '23:30');
  const [wakeTime, setWakeTime] = useState(day?.sleep.wakeTime || '07:30');
  const [nervous, setNervous] = useState<number>(day?.subjective.nervous ?? 70);
  const [energy, setEnergy] = useState<number>(day?.subjective.energy ?? 75);
  const [focus, setFocus] = useState<number>(day?.subjective.focus ?? 72);
  const [summaryText, setSummaryText] = useState<string>(day?.sleep.eveningSummary || '');
  const [briefingText, setBriefingText] = useState<string>(day?.sleep.morningBriefing || '');

  const computedDuration = calcSleepDurationMin(bedTime, wakeTime) ?? day?.sleep.durationMin ?? 0;

  const handleBedtimeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const draft: AppData = {
      ...data,
      days: {
        ...data.days,
        [todayKey]: {
          ...(data.days[todayKey] || {
            date: todayKey,
            meals: [],
            waterExtraMl: 0,
            workout: { status: 'pending', title: '', exercises: [] },
            skillLogs: [],
            activities: [],
            subjective: {},
            sleep: {},
          }),
          subjective: { ...day?.subjective, nervous, energy, focus },
          sleep: { ...day?.sleep, bedTime },
        },
      },
    };
    const sum = generateEveningSummary(draft, todayKey);
    setSummaryText(sum);
    onSaveSleep(bedTime, nervous, energy, focus, sum);
  };

  const handleWakeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const dur = calcSleepDurationMin(bedTime, wakeTime) ?? 480;
    const draft: AppData = {
      ...data,
      days: {
        ...data.days,
        [todayKey]: {
          ...(data.days[todayKey] || {
            date: todayKey,
            meals: [],
            waterExtraMl: 0,
            workout: { status: 'pending', title: '', exercises: [] },
            skillLogs: [],
            activities: [],
            subjective: {},
            sleep: {},
          }),
          sleep: { ...day?.sleep, bedTime, wakeTime, durationMin: dur },
        },
      },
    };
    const brief = generateMorningBriefing(draft, todayKey);
    setBriefingText(brief);
    onSaveWake(wakeTime, dur, brief);
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Mode toggle */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setMode('sleep')}
          className={`p-3 rounded-2xl border flex items-center justify-center gap-2 font-bold text-sm cursor-pointer transition ${
            mode === 'sleep'
              ? 'bg-indigo-500/25 border-indigo-400 text-indigo-200 shadow-lg shadow-indigo-950/50'
              : 'bg-slate-900/70 border-slate-700/70 text-slate-400'
          }`}
        >
          <Moon className="w-4 h-4" />
          Кнопка «Сон»
        </button>
        <button
          type="button"
          onClick={() => setMode('wake')}
          className={`p-3 rounded-2xl border flex items-center justify-center gap-2 font-bold text-sm cursor-pointer transition ${
            mode === 'wake'
              ? 'bg-amber-500/25 border-amber-400 text-amber-200 shadow-lg shadow-amber-950/40'
              : 'bg-slate-900/70 border-slate-700/70 text-slate-400'
          }`}
        >
          <Sun className="w-4 h-4" />
          «Пробуждение»
        </button>
      </div>

      {mode === 'sleep' ? (
        <form onSubmit={handleBedtimeSubmit} className="glass-card rounded-3xl p-4 space-y-4">
          <div>
            <h2 className="text-base font-extrabold text-white font-display flex items-center gap-2">
              <Moon className="w-5 h-5 text-indigo-300" />
              Завершение дня и отход ко сну
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Зафиксируй время сна и недостающие метрики — получишь вечернюю выжимку с дефицитами, победами и советами.
            </p>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-indigo-300" />
              Время отхода ко сну (можно поправить вручную)
            </span>
            <input
              type="time"
              value={bedTime}
              onChange={(e) => setBedTime(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-900 border border-indigo-400/35 text-white text-sm focus:outline-none focus:border-indigo-400"
            />
          </label>

          {/* Subjective sliders */}
          <div className="space-y-3 pt-1">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-300">Нервное состояние / Спокойствие</span>
                <span className="font-bold text-sky-300">{nervous}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={nervous}
                onChange={(e) => setNervous(parseInt(e.target.value, 10))}
                className="w-full accent-indigo-400 cursor-pointer"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-300">Энергия / Бодрость</span>
                <span className="font-bold text-emerald-300">{energy}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={energy}
                onChange={(e) => setEnergy(parseInt(e.target.value, 10))}
                className="w-full accent-emerald-400 cursor-pointer"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-300">Концентрация / Фокус</span>
                <span className="font-bold text-amber-300">{focus}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={focus}
                onChange={(e) => setFocus(parseInt(e.target.value, 10))}
                className="w-full accent-amber-400 cursor-pointer"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-2xl bg-gradient-to-br from-indigo-500 to-blue-700 hover:from-indigo-400 hover:to-blue-600 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-95 shadow-lg shadow-indigo-950/60"
          >
            <Sparkles className="w-4 h-4" />
            Зафиксировать сон и получить выжимку
          </button>

          {summaryText && (
            <div className="rounded-2xl bg-slate-950/80 border border-indigo-400/35 p-3.5 text-xs text-slate-100 leading-relaxed whitespace-pre-line">
              {summaryText}
            </div>
          )}
        </form>
      ) : (
        <form onSubmit={handleWakeSubmit} className="glass-card rounded-3xl p-4 space-y-4">
          <div>
            <h2 className="text-base font-extrabold text-white font-display flex items-center gap-2">
              <Sun className="w-5 h-5 text-amber-300" />
              Пробуждение и утренний брифинг
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Посчитаем точную длительность сна и составим план на день на основе вчерашних дефицитов и нагрузки.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-300">Лёг спать</span>
              <input
                type="time"
                value={bedTime}
                onChange={(e) => setBedTime(e.target.value)}
                className="w-full px-3 py-2.5 rounded-2xl bg-slate-900 border border-slate-700 text-white text-sm focus:outline-none focus:border-amber-400"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-300">Проснулся</span>
              <input
                type="time"
                value={wakeTime}
                onChange={(e) => setWakeTime(e.target.value)}
                className="w-full px-3 py-2.5 rounded-2xl bg-slate-900 border border-amber-400/40 text-white text-sm focus:outline-none focus:border-amber-400"
              />
            </label>
          </div>

          <div className="rounded-2xl bg-amber-500/10 border border-amber-400/25 p-3 flex items-center justify-between">
            <span className="text-xs text-amber-100">Расчётная длительность сна</span>
            <span className="text-lg font-extrabold text-amber-300">
              {formatMinutes(computedDuration)}
            </span>
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer active:scale-95 shadow-lg shadow-amber-950/50"
          >
            <Sun className="w-4 h-4" />
            Я проснулся! Показать брифинг
          </button>

          {briefingText && (
            <div className="rounded-2xl bg-slate-950/80 border border-amber-400/35 p-3.5 text-xs text-slate-100 leading-relaxed whitespace-pre-line">
              {briefingText}
            </div>
          )}
        </form>
      )}
    </div>
  );
};
