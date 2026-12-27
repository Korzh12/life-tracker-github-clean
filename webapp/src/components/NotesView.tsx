import React, { useState } from 'react';
import { NotebookPen, Plus, Trash2, HeartPulse } from 'lucide-react';
import { AppData } from '../types';
import { evaluateDay, getTodayKey } from '../utils/analytics';

interface NotesViewProps {
  data: AppData;
  onAddNote: (text: string) => void;
  onDeleteNote: (id: string) => void;
  onUpdateSubjective: (key: 'nervous' | 'energy' | 'focus', val: number) => void;
}

export const NotesView: React.FC<NotesViewProps> = ({
  data,
  onAddNote,
  onDeleteNote,
  onUpdateSubjective,
}) => {
  const [text, setText] = useState('');
  const todayKey = getTodayKey();
  const day = data.days[todayKey];
  const score = evaluateDay(data, todayKey);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onAddNote(text.trim());
    setText('');
  };

  const quickActivities = [
    'Играл 1 час в пиклбол',
    'Контрастный душ 8 минут',
    'Йога 30 минут',
    'Прогулка у моря 40 минут',
    'Сауна / восстановление 25 мин',
  ];

  return (
    <div className="space-y-4 pb-8">
      {/* Subjective state sliders */}
      <div className="glass-card rounded-3xl p-4 space-y-3">
        <div className="flex items-center gap-2">
          <HeartPulse className="w-5 h-5 text-rose-400" />
          <h2 className="text-base font-extrabold text-white font-display">Субъективное состояние</h2>
        </div>

        <div className="space-y-3">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-200">Нервное состояние / Стресс</span>
              <span className="font-bold text-sky-300">{score.extended.nervous}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={score.extended.nervous}
              onChange={(e) => onUpdateSubjective('nervous', parseInt(e.target.value, 10))}
              className="w-full accent-sky-400 cursor-pointer"
            />
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-200">Уровень энергии / Бодрость</span>
              <span className="font-bold text-emerald-300">{score.extended.energy}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={score.extended.energy}
              onChange={(e) => onUpdateSubjective('energy', parseInt(e.target.value, 10))}
              className="w-full accent-emerald-400 cursor-pointer"
            />
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-200">Концентрация / Фокус</span>
              <span className="font-bold text-amber-300">{score.extended.focus}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={score.extended.focus}
              onChange={(e) => onUpdateSubjective('focus', parseInt(e.target.value, 10))}
              className="w-full accent-amber-400 cursor-pointer"
            />
          </div>
        </div>
      </div>

      {/* Freeform activity log */}
      <div className="glass-card rounded-3xl p-4 space-y-3">
        <div className="flex items-center gap-2">
          <NotebookPen className="w-5 h-5 text-amber-400" />
          <h3 className="text-sm font-bold text-white">Окно заметок (произвольные активности)</h3>
        </div>
        <form onSubmit={handleSubmit} className="flex gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Напр.: играл 2 часа в пиклбол, делал контрастный душ, йога 30 минут"
            className="flex-1 px-3.5 py-2.5 rounded-2xl bg-slate-900/90 border border-amber-500/30 focus:border-amber-400 focus:outline-none text-sm text-white placeholder:text-slate-500"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-slate-950 font-bold flex items-center cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4" />
          </button>
        </form>
        <div className="flex flex-wrap gap-1.5">
          {quickActivities.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => onAddNote(q)}
              className="text-[11px] px-2.5 py-1 rounded-full bg-slate-800/80 hover:bg-amber-500/20 border border-slate-700 text-slate-300 cursor-pointer"
            >
              + {q}
            </button>
          ))}
        </div>

        <div className="space-y-2 pt-1">
          {!day?.activities.length ? (
            <div className="text-xs text-slate-500">Заметок за сегодня пока нет.</div>
          ) : (
            day.activities.map((act) => (
              <div
                key={act.id}
                className="rounded-2xl bg-slate-900/75 border border-slate-800 p-3 flex items-start justify-between gap-2"
              >
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-slate-100">{act.text}</div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] text-slate-500">{act.time}</span>
                    {act.tags.map((t) => (
                      <span
                        key={t}
                        className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-200"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteNote(act.id)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
