import React, { useState } from 'react';
import { Droplets, Plus, Trash2, Sparkles, Utensils } from 'lucide-react';
import { AppData } from '../types';
import { evaluateDay, getTodayKey } from '../utils/analytics';
import { suggestFoodsForNutrient } from '../data/nutrients';
import { GradientBar } from './GradientBar';

interface NutritionViewProps {
  data: AppData;
  onAddFoodText: (text: string) => void;
  onQuickWater: (ml: number) => void;
  onDeleteMeal: (mealId: string) => void;
}

export const NutritionView: React.FC<NutritionViewProps> = ({
  data,
  onAddFoodText,
  onQuickWater,
  onDeleteMeal,
}) => {
  const [input, setInput] = useState('');
  const [showAllMicros, setShowAllMicros] = useState(false);

  const todayKey = getTodayKey();
  const day = data.days[todayKey];
  const score = evaluateDay(data, todayKey);
  const goals = data.goals;

  const submitFood = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    onAddFoodText(input.trim());
    setInput('');
  };

  const quickExamples = [
    '200 г запечённой тыквы, 150 г селёдки, 70 г тыквенных семечек',
    '180 г говядины, 100 г шпината, 120 г болгарского перца',
    '2 яйца, 70 г овсянки, 120 г ягод',
    '150 г лосося, 180 г гречки, 100 г авокадо',
  ];

  const topDeficits = score.deficits.slice(0, 3);
  const displayNutrients = showAllMicros ? score.nutrients : score.nutrients.slice(0, 10);

  return (
    <div className="space-y-4 pb-8">
      {/* Input Box */}
      <div className="glass-card rounded-3xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Utensils className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-extrabold text-white font-display">Добавить приём пищи</h2>
          </div>
          <span className="text-xs font-bold text-emerald-300">{score.nutritionPct}% за сегодня</span>
        </div>

        <form onSubmit={submitFood} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Напр.: 200 г запечённой тыквы, 150 г селёдки, 70 г семечек"
            className="flex-1 px-3.5 py-2.5 rounded-2xl bg-slate-900/90 border border-emerald-500/30 focus:border-emerald-400 focus:outline-none text-sm text-white placeholder:text-slate-500"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white font-bold text-sm flex items-center gap-1 hover:opacity-95 active:scale-95 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
        </form>

        <div className="flex flex-wrap gap-1.5">
          {quickExamples.map((ex, i) => (
            <button
              key={i}
              type="button"
              onClick={() => onAddFoodText(ex)}
              className="text-[11px] px-2.5 py-1 rounded-full bg-slate-800/80 hover:bg-emerald-500/20 border border-slate-700/70 hover:border-emerald-400/40 text-slate-300 transition cursor-pointer"
            >
              + {ex.slice(0, 28)}…
            </button>
          ))}
        </div>
      </div>

      {/* Macros + Water card */}
      <div className="glass-card rounded-3xl p-4 space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rounded-2xl bg-slate-900/70 p-3 border border-slate-800">
            <div className="text-[11px] text-slate-400">Калории</div>
            <div className="text-lg font-extrabold text-white">{score.totals.kcal}</div>
            <div className="text-[10px] text-slate-500">из {goals.kcal} ккал</div>
          </div>
          <div className="rounded-2xl bg-slate-900/70 p-3 border border-slate-800">
            <div className="text-[11px] text-slate-400">Белки</div>
            <div className="text-lg font-extrabold text-sky-300">{score.totals.protein} г</div>
            <div className="text-[10px] text-slate-500">цель {goals.protein} г</div>
          </div>
          <div className="rounded-2xl bg-slate-900/70 p-3 border border-slate-800">
            <div className="text-[11px] text-slate-400">Жиры</div>
            <div className="text-lg font-extrabold text-amber-300">{score.totals.fat} г</div>
            <div className="text-[10px] text-slate-500">цель {goals.fat} г</div>
          </div>
          <div className="rounded-2xl bg-slate-900/70 p-3 border border-slate-800">
            <div className="text-[11px] text-slate-400">Углеводы</div>
            <div className="text-lg font-extrabold text-emerald-300">{score.totals.carbs} г</div>
            <div className="text-[10px] text-slate-500">цель {goals.carbs} г</div>
          </div>
        </div>

        <GradientBar
          label="Клетчатка"
          sublabel={`${score.totals.fiber} / ${goals.fiber} г`}
          pct={score.fiberPct}
          height="sm"
        />
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <GradientBar
              label="Вода (напитки + из еды)"
              sublabel={`${(score.totals.waterMl / 1000).toFixed(2)} / ${(goals.waterMl / 1000).toFixed(1)} л`}
              pct={score.waterPct}
              height="sm"
            />
          </div>
          <div className="flex gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onQuickWater(250)}
              className="px-2.5 py-1.5 rounded-xl bg-sky-500/20 border border-sky-400/40 text-sky-200 text-xs font-bold flex items-center gap-1 cursor-pointer active:scale-95"
            >
              <Droplets className="w-3 h-3" />+250
            </button>
            <button
              type="button"
              onClick={() => onQuickWater(500)}
              className="px-2.5 py-1.5 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-xs font-bold flex items-center gap-1 cursor-pointer active:scale-95"
            >
              +500
            </button>
          </div>
        </div>
      </div>

      {/* Close the deficit constructor */}
      {topDeficits.length > 0 && (
        <div className="glass-card rounded-3xl p-4 space-y-2.5 border-amber-500/30">
          <div className="flex items-center gap-2 text-amber-300 text-sm font-bold">
            <Sparkles className="w-4 h-4" />
            Конструктор «Закрыть дефицит»
          </div>
          <div className="space-y-2">
            {topDeficits.map((def) => {
              const suggestions = suggestFoodsForNutrient(def.key, 3);
              return (
                <div key={def.key} className="rounded-2xl bg-slate-900/70 p-2.5 border border-slate-800/80">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-slate-200">{def.label}</span>
                    <span className="text-rose-300 font-bold">
                      −{Math.max(0.1, Number((def.goal - def.fact).toFixed(1)))} {def.unit} ({def.pct}%)
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {suggestions.map((food) => (
                      <button
                        key={food.id}
                        type="button"
                        onClick={() => onAddFoodText(`${food.servingHint} ${food.name}`)}
                        className="text-[11px] px-2.5 py-1 rounded-full bg-amber-500/15 hover:bg-amber-500/30 border border-amber-400/35 text-amber-100 cursor-pointer transition"
                      >
                        + {food.name} ({food.servingHint})
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Ranked Micronutrients */}
      <div className="glass-card rounded-3xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">Рейтинг микронутриентов</h3>
          <span className="text-xs text-slate-400">Общий балл: {score.microsPct}%</span>
        </div>
        <div className="space-y-2.5">
          {displayNutrients.map((n) => (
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
        <button
          type="button"
          onClick={() => setShowAllMicros((v) => !v)}
          className="text-xs font-semibold text-sky-300 hover:text-sky-200 cursor-pointer"
        >
          {showAllMicros ? 'Свернуть' : `Показать все ${score.nutrients.length} нутриентов ↓`}
        </button>
      </div>

      {/* Today's Meals Log */}
      <div className="glass-card rounded-3xl p-4 space-y-2.5">
        <h3 className="text-sm font-bold text-white">Приёмы пищи сегодня ({day?.meals.length ?? 0})</h3>
        {!day?.meals.length ? (
          <p className="text-xs text-slate-400">Пока пусто. Напиши сверху, что ты съел!</p>
        ) : (
          <div className="space-y-2">
            {day.meals.map((meal) => (
              <div
                key={meal.id}
                className="rounded-2xl bg-slate-900/75 border border-slate-800/80 p-3 flex items-start justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-100 leading-snug">{meal.title}</div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    {meal.time} · {meal.kcal} ккал · Б {meal.protein} / Ж {meal.fat} / У {meal.carbs} · Кл. {meal.fiber}г
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteMeal(meal.id)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer shrink-0"
                  title="Удалить"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
