import React from 'react';
import { Trophy, Sparkles, Flame, Brain, Heart, Dumbbell } from 'lucide-react';
import { AppData } from '../types';
import { computeSmartInsights, getLevelInfo } from '../utils/analytics';
import { GradientBar } from './GradientBar';

interface InsightsViewProps {
  data: AppData;
}

export const InsightsView: React.FC<InsightsViewProps> = ({ data }) => {
  const lvl = getLevelInfo(data.xp.total);
  const insights = computeSmartInsights(data);

  const branches = [
    { label: 'Сила', xp: data.xp.strength, icon: <Dumbbell className="w-4 h-4 text-orange-400" />, goal: 1200 },
    { label: 'Выносливость', xp: data.xp.endurance, icon: <Flame className="w-4 h-4 text-rose-400" />, goal: 1200 },
    { label: 'Мобильность', xp: data.xp.mobility, icon: <Sparkles className="w-4 h-4 text-violet-400" />, goal: 1200 },
    { label: 'Восстановление', xp: data.xp.recovery, icon: <Heart className="w-4 h-4 text-emerald-400" />, goal: 1200 },
  ];

  return (
    <div className="space-y-4 pb-8">
      {/* Level Card */}
      <div className="glass-card rounded-3xl p-5 space-y-3 border-amber-400/35">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center shadow-lg shadow-amber-950/50">
              <Trophy className="w-6 h-6 text-slate-950" />
            </div>
            <div>
              <div className="text-xs text-amber-300 font-semibold">Профиль персонажа</div>
              <h2 className="text-xl font-extrabold text-white font-display">Level {lvl.level}</h2>
            </div>
          </div>
          <div className="text-right">
            <div className="text-sm font-extrabold text-amber-200">{data.xp.total} XP</div>
            <div className="text-[11px] text-slate-400">
              до Lvl {lvl.level + 1}: {lvl.xpPerLevel - lvl.intoLevel} XP
            </div>
          </div>
        </div>
        <GradientBar
          label="Опыт текущего уровня"
          sublabel={`${lvl.intoLevel} / ${lvl.xpPerLevel} XP`}
          pct={lvl.progressPct}
          height="lg"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          {branches.map((b) => (
            <div key={b.label} className="rounded-2xl bg-slate-900/70 p-3 border border-slate-800 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-slate-100">
                <span className="flex items-center gap-1.5">
                  {b.icon}
                  {b.label}
                </span>
                <span className="text-sky-300">{b.xp} XP</span>
              </div>
              <GradientBar label="" pct={Math.min(100, Math.round((b.xp / b.goal) * 100))} height="sm" showBadge={false} />
            </div>
          ))}
        </div>
      </div>

      {/* Smart Correlations */}
      <div className="glass-card rounded-3xl p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Brain className="w-5 h-5 text-sky-400" />
          <h3 className="text-base font-extrabold text-white font-display">Умные корреляции и победы</h3>
        </div>
        {insights.length === 0 ? (
          <p className="text-xs text-slate-400">Накопи минимум 4 дня данных для поиска корреляций.</p>
        ) : (
          <div className="space-y-2.5">
            {insights.map((ins) => (
              <div
                key={ins.id}
                className={`rounded-2xl p-3.5 border space-y-1 ${
                  ins.tone === 'positive'
                    ? 'bg-emerald-950/25 border-emerald-500/35'
                    : ins.tone === 'warning'
                    ? 'bg-amber-950/25 border-amber-500/35'
                    : 'bg-sky-950/25 border-sky-500/35'
                }`}
              >
                <div className="text-xs font-bold text-white flex items-center gap-2">
                  <span className="text-base">{ins.icon}</span>
                  {ins.title}
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{ins.detail}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
