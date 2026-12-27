import React, { useState } from 'react';
import { Check, Plus, Sparkles, ShieldAlert } from 'lucide-react';
import { AppData } from '../types';
import { computeSkillsSnapshot, getTodayKey, isDetoxModeActive } from '../utils/analytics';
import { GradientBar } from './GradientBar';

interface SkillsViewProps {
  data: AppData;
  onPerformSkill: (skillId: string, skillName: string, note?: string) => void;
  onCreateSkill: (name: string, category: string, firstNote?: string) => void;
}

export const SkillsView: React.FC<SkillsViewProps> = ({
  data,
  onPerformSkill,
  onCreateSkill,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Мобильность');
  const [note, setNote] = useState('');

  const todayKey = getTodayKey();
  const detox = isDetoxModeActive(data.days, todayKey);
  const snapshot = computeSkillsSnapshot(data.skills, data.days, todayKey, data.goals, detox);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreateSkill(name.trim(), category, note.trim() || 'Первая тренировка навыка');
    setName('');
    setNote('');
  };

  return (
    <div className="space-y-4 pb-8">
      <div className="glass-card rounded-3xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-violet-400" />
            <h2 className="text-base font-extrabold text-white font-display">Скиллы тела и навыков</h2>
          </div>
          <span className="text-sm font-extrabold text-violet-300">{snapshot.overallPct}%</span>
        </div>
        <GradientBar label="Общий рейтинг скиллов" pct={snapshot.overallPct} height="lg" />
        <p className="text-[11px] text-slate-400 leading-relaxed">
          Механика: новый или выполненный скилл = <b>100%</b>. Каждый день пропуска: <b>−10%</b>.
          Если скилл падает ниже <b>50%</b>, общий рейтинг теряет{' '}
          <b>−{data.goals.skillPenaltyAmount}%</b> (
          {data.goals.skillPenaltyMode === 'per_skill' ? 'за каждый такой скилл' : 'разовый штраф'}).
        </p>
        {detox && (
          <div className="flex items-center gap-2 text-xs text-rose-200 bg-rose-500/15 border border-rose-400/35 rounded-xl p-2.5">
            <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400" />
            Антистресс-режим: штраф за пропуски временно заморожен.
          </div>
        )}
      </div>

      {/* Skill list */}
      <div className="space-y-2.5">
        {snapshot.items.map((item) => {
          const isLow = item.pct < 50;
          return (
            <div
              key={item.skill.id}
              className={`glass-card rounded-3xl p-4 space-y-2.5 ${
                isLow ? 'border-rose-500/45' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white">{item.skill.name}</div>
                  <div className="text-[11px] text-slate-400">
                    {item.skill.category} ·{' '}
                    {item.missedDays === 0
                      ? 'Выполнено сегодня!'
                      : `Последний раз: ${item.lastDate ?? item.skill.createdAt} (${item.missedDays} дн. назад)`}
                  </div>
                  {item.lastDescription && (
                    <div className="text-xs text-slate-300 mt-1 italic">«{item.lastDescription}»</div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onPerformSkill(item.skill.id, item.skill.name)}
                  className="shrink-0 px-3 py-2 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 hover:from-violet-400 hover:to-indigo-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer active:scale-95 shadow-lg shadow-indigo-950/50"
                >
                  <Check className="w-3.5 h-3.5" />
                  Сделал!
                </button>
              </div>
              <GradientBar label="Тонус навыка" pct={item.pct} height="sm" />
            </div>
          );
        })}
      </div>

      {/* Create new skill */}
      <div className="glass-card rounded-3xl p-4 space-y-3">
        <h3 className="text-sm font-bold text-white">Добавить новый скилл (сразу 100%)</h3>
        <form onSubmit={handleAdd} className="space-y-2.5">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Напр.: Шпагат, стойка на руках, мобильность плеч"
            className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-900/90 border border-violet-500/30 focus:border-violet-400 focus:outline-none text-sm text-white placeholder:text-slate-500"
          />
          <div className="flex gap-2">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-2 rounded-2xl bg-slate-900/90 border border-slate-700 text-xs text-slate-200 focus:outline-none"
            >
              <option value="Мобильность">Мобильность</option>
              <option value="Гибкость">Гибкость</option>
              <option value="ЦНС и фокус">ЦНС и фокус</option>
              <option value="Сила / баланс">Сила / баланс</option>
            </select>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Что делал сегодня?"
              className="flex-1 px-3 py-2 rounded-2xl bg-slate-900/90 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4" />
            Создать скилл и получить 100%
          </button>
        </form>
      </div>
    </div>
  );
};
