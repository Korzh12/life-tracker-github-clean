import {
  AppData,
  DayLog,
  Micros,
  NutrientKey,
  PeriodFilter,
  SkillDef,
  UserGoals,
} from '../types';
import { emptyMicros, NUTRIENT_META, suggestFoodsForNutrient } from '../data/nutrients';

export const formatDateKey = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const getTodayKey = () => formatDateKey(new Date());

export const parseDateKey = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const daysBetween = (a: string, b: string): number => {
  const da = parseDateKey(a).getTime();
  const db = parseDateKey(b).getTime();
  return Math.round((db - da) / 86400000);
};

export const calcE1RM = (weight: number, reps: number): number => {
  if (reps <= 1) return Math.round(weight);
  return Math.round(weight * (1 + reps / 30));
};

export const clampPct = (v: number): number => Math.max(0, Math.min(100, Math.round(v)));

/** Gradient color from red (0%) -> amber/yellow (50%) -> emerald green (100%) */
export const pctColor = (pct: number): string => {
  const p = Math.max(0, Math.min(100, pct));
  if (p < 50) {
    const t = p / 50;
    // red (#ef4444) -> amber (#f59e0b)
    const r = Math.round(239 + (245 - 239) * t);
    const g = Math.round(68 + (158 - 68) * t);
    const b = Math.round(68 + (11 - 68) * t);
    return `rgb(${r}, ${g}, ${b})`;
  }
  const t = (p - 50) / 50;
  // amber (#f59e0b) -> emerald (#22c55e)
  const r = Math.round(245 + (34 - 245) * t);
  const g = Math.round(158 + (197 - 158) * t);
  const b = Math.round(11 + (94 - 11) * t);
  return `rgb(${r}, ${g}, ${b})`;
};

export const pctGradientCss = (pct: number): string => {
  if (pct <= 45) return 'linear-gradient(90deg, #ef4444 0%, #f97316 100%)';
  if (pct <= 75) return 'linear-gradient(90deg, #ef4444 0%, #f59e0b 55%, #eab308 100%)';
  return 'linear-gradient(90deg, #ef4444 0%, #f59e0b 45%, #22c55e 100%)';
};

export const pctBadgeClass = (pct: number): string => {
  if (pct >= 80) return 'text-emerald-400 bg-emerald-500/15 border-emerald-500/30';
  if (pct >= 50) return 'text-amber-300 bg-amber-500/15 border-amber-500/30';
  return 'text-rose-400 bg-rose-500/15 border-rose-500/30';
};

export interface DayTotals {
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  fiber: number;
  waterMl: number;
  micros: Micros;
}

export function sumDayNutrition(day?: DayLog): DayTotals {
  const micros = emptyMicros();
  if (!day) {
    return { kcal: 0, protein: 0, fat: 0, carbs: 0, fiber: 0, waterMl: 0, micros };
  }
  let kcal = 0;
  let protein = 0;
  let fat = 0;
  let carbs = 0;
  let fiber = 0;
  let waterMl = day.waterExtraMl || 0;
  for (const meal of day.meals) {
    kcal += meal.kcal;
    protein += meal.protein;
    fat += meal.fat;
    carbs += meal.carbs;
    fiber += meal.fiber;
    waterMl += meal.waterMl;
    for (const meta of NUTRIENT_META) {
      micros[meta.key] += meal.micros[meta.key] || 0;
    }
  }
  return {
    kcal: Math.round(kcal),
    protein: Math.round(protein * 10) / 10,
    fat: Math.round(fat * 10) / 10,
    carbs: Math.round(carbs * 10) / 10,
    fiber: Math.round(fiber * 10) / 10,
    waterMl: Math.round(waterMl),
    micros,
  };
}

export interface SkillStatus {
  skill: SkillDef;
  pct: number;
  lastDate: string | null;
  lastDescription: string | null;
  missedDays: number;
}

/**
 * Exact skill decay rule from spec:
 * - Newly created or performed -> 100%
 * - Each missed day -> -10%
 * - Restored to 100% immediately on action
 * - In anti-stress/detox mode, penalties can be paused
 * - Global score loses 10% per skill below 50% (or single 10% depending on config)
 */
export function computeSkillsSnapshot(
  skills: SkillDef[],
  days: Record<string, DayLog>,
  asOfDate: string,
  goals: UserGoals,
  freezePenalty = false
): { items: SkillStatus[]; overallPct: number; lowCount: number } {
  const activeSkills = skills.filter((s) => s.active && s.createdAt <= asOfDate);
  if (activeSkills.length === 0) {
    return { items: [], overallPct: 100, lowCount: 0 };
  }

  const allDates = Object.keys(days).filter((d) => d <= asOfDate).sort();
  const items: SkillStatus[] = activeSkills.map((skill) => {
    let lastDate: string | null = null;
    let lastDescription: string | null = null;
    for (let i = allDates.length - 1; i >= 0; i--) {
      const dKey = allDates[i];
      const match = days[dKey].skillLogs.find((l) => l.skillId === skill.id);
      if (match) {
        lastDate = dKey;
        lastDescription = match.description;
        break;
      }
    }
    const refDate = lastDate ?? skill.createdAt;
    const missedDays = Math.max(0, daysBetween(refDate, asOfDate));
    const decay = freezePenalty ? 0 : missedDays * 10;
    const pct = Math.max(0, Math.min(100, 100 - decay));
    return { skill, pct, lastDate, lastDescription, missedDays };
  });

  const lowCount = items.filter((i) => i.pct < 50).length;
  let penalty = 0;
  if (lowCount > 0) {
    penalty =
      goals.skillPenaltyMode === 'per_skill'
        ? lowCount * goals.skillPenaltyAmount
        : goals.skillPenaltyAmount;
  }
  const overallPct = clampPct(100 - penalty);
  return { items: items.sort((a, b) => a.pct - b.pct), overallPct, lowCount };
}

export function isDetoxModeActive(days: Record<string, DayLog>, asOfDate: string): boolean {
  const dates = Object.keys(days).filter((d) => d <= asOfDate).sort().slice(-3);
  const lowDays = dates.filter((d) => {
    const n = days[d].subjective.nervous;
    return n !== undefined && n < 50;
  });
  return lowDays.length >= 2;
}

export function computeKbjuScore(totals: DayTotals, goals: UserGoals): number {
  const ratioScore = (val: number, goal: number) => {
    if (goal <= 0) return 100;
    const r = val / goal;
    if (r <= 1) return clampPct(r * 100);
    // Gentle penalty for big overshoot (>120%)
    if (r <= 1.15) return 100;
    return clampPct(100 - (r - 1.15) * 80);
  };
  const scores = [
    ratioScore(totals.kcal, goals.kcal),
    ratioScore(totals.protein, goals.protein),
    ratioScore(totals.fat, goals.fat),
    ratioScore(totals.carbs, goals.carbs),
  ];
  return clampPct(scores.reduce((a, b) => a + b, 0) / scores.length);
}

export interface NutrientRank {
  key: NutrientKey;
  label: string;
  unit: string;
  fact: number;
  goal: number;
  pct: number; // raw % (can exceed 100)
  cappedPct: number; // 0..100 for bar
  isLimit?: boolean;
}

export function rankNutrients(micros: Micros): {
  list: NutrientRank[];
  overallPct: number;
  deficits: NutrientRank[];
  surpluses: NutrientRank[];
} {
  const list: NutrientRank[] = NUTRIENT_META.map((m) => {
    const fact = Math.round((micros[m.key] || 0) * 10) / 10;
    const rawPct = Math.round((fact / m.dailyGoal) * 100);
    let cappedPct = Math.min(100, rawPct);
    if (m.isLimit && rawPct > 120) {
      cappedPct = Math.max(0, 100 - (rawPct - 120) * 0.7);
    }
    return {
      key: m.key,
      label: m.label,
      unit: m.unit,
      fact,
      goal: m.dailyGoal,
      pct: rawPct,
      cappedPct: clampPct(cappedPct),
      isLimit: m.isLimit,
    };
  }).sort((a, b) => b.pct - a.pct);

  const nonLimit = list.filter((x) => !x.isLimit);
  const overallPct = clampPct(
    nonLimit.reduce((acc, x) => acc + x.cappedPct, 0) / nonLimit.length
  );
  const deficits = [...nonLimit].filter((x) => x.pct < 80).sort((a, b) => a.pct - b.pct);
  const surpluses = [...nonLimit].filter((x) => x.pct >= 100).sort((a, b) => b.pct - a.pct);
  return { list, overallPct, deficits, surpluses };
}

export interface DayScoreBreakdown {
  date: string;
  totals: DayTotals;
  nutritionPct: number;
  kbjuPct: number;
  fiberPct: number;
  waterPct: number;
  microsPct: number;
  nutrients: NutrientRank[];
  deficits: NutrientRank[];
  surpluses: NutrientRank[];
  workoutPct: number;
  workoutLabel: string;
  sleepPct: number;
  sleepHours: number;
  skillsPct: number;
  skillsItems: SkillStatus[];
  overallPct: number;
  extended: {
    nervous: number;
    nervousManual: boolean;
    energy: number;
    energyManual: boolean;
    recovery: number;
    focus: number;
    focusManual: boolean;
    tone: number;
    discipline: number;
    immunity: number;
    cleanDiet: number;
  };
}

export function calcSleepDurationMin(bedTime?: string, wakeTime?: string): number | undefined {
  if (!bedTime || !wakeTime) return undefined;
  const [bh, bm] = bedTime.split(':').map(Number);
  const [wh, wm] = wakeTime.split(':').map(Number);
  if ([bh, bm, wh, wm].some((n) => Number.isNaN(n))) return undefined;
  let bedTotal = bh * 60 + bm;
  let wakeTotal = wh * 60 + wm;
  if (wakeTotal <= bedTotal) wakeTotal += 24 * 60;
  return wakeTotal - bedTotal;
}

export const formatMinutes = (min?: number): string => {
  if (!min || min <= 0) return '—';
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h}ч ${String(m).padStart(2, '0')}м`;
};

export function evaluateDay(
  data: AppData,
  dateKey: string,
  allDisciplinePct = 85
): DayScoreBreakdown {
  const day = data.days[dateKey];
  const totals = sumDayNutrition(day);
  const goals = data.goals;
  const kbjuPct = computeKbjuScore(totals, goals);
  const fiberPct = clampPct((totals.fiber / goals.fiber) * 100);
  const waterPct = clampPct((totals.waterMl / goals.waterMl) * 100);
  const { list: nutrients, overallPct: microsPct, deficits, surpluses } = rankNutrients(
    totals.micros
  );
  const nutritionPct = clampPct(kbjuPct * 0.4 + fiberPct * 0.15 + waterPct * 0.2 + microsPct * 0.25);

  const wStatus = day?.workout.status ?? 'pending';
  const workoutPct = wStatus === 'done' || wStatus === 'rest' ? 100 : 0;
  const workoutLabel =
    wStatus === 'done'
      ? day?.workout.title || 'Тренировка выполнена'
      : wStatus === 'rest'
      ? 'Запланированный отдых'
      : wStatus === 'missed'
      ? 'Пропуск тренировки'
      : 'Ещё не отмечено';

  const sleepMin =
    day?.sleep.durationMin ?? calcSleepDurationMin(day?.sleep.bedTime, day?.sleep.wakeTime) ?? 0;
  const sleepHours = Math.round((sleepMin / 60) * 10) / 10;
  const sleepPct = sleepMin > 0 ? clampPct((sleepHours / goals.sleepHours) * 100) : 0;

  const detox = isDetoxModeActive(data.days, dateKey);
  const { items: skillsItems, overallPct: skillsPct } = computeSkillsSnapshot(
    data.skills,
    data.days,
    dateKey,
    goals,
    detox
  );

  // Extended metrics
  const nervousManual = day?.subjective.nervous !== undefined;
  const nervous = day?.subjective.nervous ?? clampPct(sleepPct * 0.55 + waterPct * 0.2 + 20);

  const energyAuto = clampPct(sleepPct * 0.45 + kbjuPct * 0.3 + waterPct * 0.25);
  const energyManual = day?.subjective.energy !== undefined;
  const energy = day?.subjective.energy ?? energyAuto;

  const mgPct = nutrients.find((n) => n.key === 'magnesium')?.cappedPct ?? 0;
  const pPct = clampPct((totals.protein / goals.protein) * 100);
  const recoveryBase = sleepPct * 0.45 + pPct * 0.3 + mgPct * 0.25;
  const recovery = clampPct(wStatus === 'rest' ? recoveryBase * 1.05 : recoveryBase);

  const bAvg =
    ['vitB1', 'vitB2', 'vitB6', 'vitB9', 'vitB12']
      .map((k) => nutrients.find((n) => n.key === k)?.cappedPct ?? 0)
      .reduce((a, b) => a + b, 0) / 5;
  const om3Pct = nutrients.find((n) => n.key === 'omega3')?.cappedPct ?? 0;
  const focusAuto = clampPct(sleepPct * 0.4 + waterPct * 0.2 + bAvg * 0.2 + om3Pct * 0.2);
  const focusManual = day?.subjective.focus !== undefined;
  const focus = day?.subjective.focus ?? focusAuto;

  const actText = (day?.activities ?? []).map((a) => a.text.toLowerCase()).join(' ');
  const mobilityBonus =
    (day?.skillLogs.length ?? 0) * 28 +
    (/йог|растяж|стретч/i.test(actText) ? 25 : 0) +
    (/контрастн\w*\s+душ|саун|бан/i.test(actText) ? 22 : 0) +
    (/пиклбол|прогул|теннис/i.test(actText) ? 18 : 0);
  const tone = clampPct(Math.max(30, skillsPct * 0.45 + mobilityBonus));

  const immunityKeys: NutrientKey[] = ['vitC', 'vitD', 'zinc', 'iron'];
  const immunity = clampPct(
    immunityKeys
      .map((k) => nutrients.find((n) => n.key === k)?.cappedPct ?? 0)
      .reduce((a, b) => a + b, 0) / immunityKeys.length
  );

  const cleanDiet = clampPct(fiberPct * 0.35 + waterPct * 0.35 + kbjuPct * 0.3);

  const overallPct = clampPct(
    nutritionPct * 0.32 + workoutPct * 0.22 + sleepPct * 0.24 + skillsPct * 0.22
  );

  return {
    date: dateKey,
    totals,
    nutritionPct,
    kbjuPct,
    fiberPct,
    waterPct,
    microsPct,
    nutrients,
    deficits,
    surpluses,
    workoutPct,
    workoutLabel,
    sleepPct,
    sleepHours,
    skillsPct,
    skillsItems,
    overallPct,
    extended: {
      nervous,
      nervousManual,
      energy,
      energyManual,
      recovery,
      focus,
      focusManual,
      tone,
      discipline: allDisciplinePct,
      immunity,
      cleanDiet,
    },
  };
}

export function getPeriodDates(data: AppData, filter: PeriodFilter, endDate = getTodayKey()): string[] {
  const all = Object.keys(data.days).filter((d) => d <= endDate).sort();
  if (all.length === 0) return [endDate];
  const counts: Record<PeriodFilter, number> = {
    all: all.length,
    '1d': 1,
    '3d': 3,
    '7d': 7,
    '14d': 14,
    '30d': 30,
  };
  const sliceCount = counts[filter];
  return all.slice(-sliceCount);
}

export function computeDisciplinePct(data: AppData, dates: string[]): number {
  if (dates.length === 0) return 0;
  let score = 0;
  for (const d of dates) {
    const log = data.days[d];
    if (!log) continue;
    const hasFood = log.meals.length > 0;
    const notMissed = log.workout.status !== 'missed';
    score += (hasFood ? 0.5 : 0) + (notMissed ? 0.5 : 0);
  }
  return clampPct((score / dates.length) * 100);
}

export function aggregatePeriod(data: AppData, filter: PeriodFilter): DayScoreBreakdown {
  const today = getTodayKey();
  const dates = getPeriodDates(data, filter, today);
  const discipline = computeDisciplinePct(data, dates);
  if (dates.length === 1) {
    return evaluateDay(data, dates[0], discipline);
  }
  const evals = dates.map((d) => evaluateDay(data, d, discipline));
  const avg = (fn: (e: DayScoreBreakdown) => number) =>
    clampPct(evals.reduce((s, e) => s + fn(e), 0) / evals.length);
  const avgRaw = (fn: (e: DayScoreBreakdown) => number) =>
    Math.round((evals.reduce((s, e) => s + fn(e), 0) / evals.length) * 10) / 10;

  const avgMicros = emptyMicros();
  for (const m of NUTRIENT_META) {
    avgMicros[m.key] =
      Math.round(
        (evals.reduce((s, e) => s + (e.totals.micros[m.key] || 0), 0) / evals.length) * 10
      ) / 10;
  }
  const { list: nutrients, overallPct: microsPct, deficits, surpluses } = rankNutrients(avgMicros);
  const latestSkills = evaluateDay(data, dates[dates.length - 1], discipline);

  return {
    date: `${dates[0]} — ${dates[dates.length - 1]}`,
    totals: {
      kcal: Math.round(avgRaw((e) => e.totals.kcal)),
      protein: avgRaw((e) => e.totals.protein),
      fat: avgRaw((e) => e.totals.fat),
      carbs: avgRaw((e) => e.totals.carbs),
      fiber: avgRaw((e) => e.totals.fiber),
      waterMl: Math.round(avgRaw((e) => e.totals.waterMl)),
      micros: avgMicros,
    },
    nutritionPct: avg((e) => e.nutritionPct),
    kbjuPct: avg((e) => e.kbjuPct),
    fiberPct: avg((e) => e.fiberPct),
    waterPct: avg((e) => e.waterPct),
    microsPct,
    nutrients,
    deficits,
    surpluses,
    workoutPct: avg((e) => e.workoutPct),
    workoutLabel: `Выполнено/отдых: ${evals.filter((e) => e.workoutPct === 100).length} из ${evals.length} дн.`,
    sleepPct: avg((e) => e.sleepPct),
    sleepHours: avgRaw((e) => e.sleepHours),
    skillsPct: latestSkills.skillsPct,
    skillsItems: latestSkills.skillsItems,
    overallPct: avg((e) => e.overallPct),
    extended: {
      nervous: avg((e) => e.extended.nervous),
      nervousManual: evals.some((e) => e.extended.nervousManual),
      energy: avg((e) => e.extended.energy),
      energyManual: evals.some((e) => e.extended.energyManual),
      recovery: avg((e) => e.extended.recovery),
      focus: avg((e) => e.extended.focus),
      focusManual: evals.some((e) => e.extended.focusManual),
      tone: avg((e) => e.extended.tone),
      discipline,
      immunity: avg((e) => e.extended.immunity),
      cleanDiet: avg((e) => e.extended.cleanDiet),
    },
  };
}

export function generateEveningSummary(data: AppData, dateKey: string): string {
  const curr = evaluateDay(data, dateKey);
  const allDates = Object.keys(data.days).filter((d) => d < dateKey).sort();
  const prevKey = allDates[allDates.length - 1];
  const prev = prevKey ? evaluateDay(data, prevKey) : null;
  const day = data.days[dateKey];

  const lines: string[] = [];
  lines.push(`🌙 Вечерняя выжимка за ${dateKey}`);
  lines.push('');
  lines.push(
    `📊 Питание (${curr.nutritionPct}%): ${curr.totals.kcal}/${data.goals.kcal} ккал · Б ${curr.totals.protein}/${data.goals.protein}г · Ж ${curr.totals.fat}/${data.goals.fat}г · У ${curr.totals.carbs}/${data.goals.carbs}г · Клетчатка ${curr.totals.fiber}/${data.goals.fiber}г · Вода ${(curr.totals.waterMl / 1000).toFixed(2)}/${(data.goals.waterMl / 1000).toFixed(1)} л.`
  );

  if (curr.deficits.length > 0 || curr.surpluses.length > 0) {
    const defText = curr.deficits
      .slice(0, 3)
      .map((d) => `${d.label.split(' ')[0]} (−${Math.max(0.1, Number((d.goal - d.fact).toFixed(1)))} ${d.unit})`)
      .join(', ');
    const surText = curr.surpluses
      .slice(0, 3)
      .map((s) => `${s.label.split(' ')[0]} (${s.pct}%)`)
      .join(', ');
    lines.push(
      `🧪 Микронутриенты: ${defText ? `недобрал ${defText}` : 'серьёзных дефицитов нет'}${surText ? `; перевыполнил: ${surText}` : ''}.`
    );
  }

  const skillsText =
    day?.skillLogs.length
      ? day.skillLogs.map((s) => s.skillName).join(', ')
      : 'без новых записей';
  const actText =
    day?.activities.length
      ? day.activities.map((a) => a.text).join('; ')
      : 'нет доп. заметок';
  lines.push(`🏋️ Тренировка (${curr.workoutPct}%): ${curr.workoutLabel}.`);
  lines.push(`🤸 Скиллы (${curr.skillsPct}%): ${skillsText}.`);
  lines.push(`📝 Активности: ${actText}.`);

  if (prev) {
    const deltaAll = curr.overallPct - prev.overallPct;
    const deltaWater = curr.totals.waterMl - prev.totals.waterMl;
    lines.push(
      `↕️ vs вчера: общий балл ${deltaAll >= 0 ? '+' : ''}${deltaAll}%, вода ${deltaWater >= 0 ? '+' : ''}${deltaWater} мл, питание ${curr.nutritionPct >= prev.nutritionPct ? '+' : ''}${curr.nutritionPct - prev.nutritionPct}%.`
    );
  }

  // Progress wins
  const wins: string[] = [];
  if (curr.waterPct >= 95) wins.push('норма воды закрыта');
  if (curr.totals.protein >= data.goals.protein * 0.9) wins.push('белок на отличном уровне');
  if (curr.workoutPct === 100) wins.push('дисциплина по тренировкам 100%');
  if (curr.skillsPct >= 90) wins.push('все скиллы в тонусе');
  if (prev && curr.overallPct > prev.overallPct) wins.push('лучше, чем вчера!');
  if (wins.length > 0) {
    lines.push(`🏆 Прогресс: ${wins.join(' · ')}.`);
  }

  // Close the deficit builder
  if (curr.deficits.length > 0) {
    const topDef = curr.deficits[0];
    const foods = suggestFoodsForNutrient(topDef.key, 3)
      .map((f) => `${f.name} (${f.servingHint})`)
      .join(', ');
    lines.push(`💡 Закрыть дефицит (${topDef.label}): завтра добавь ${foods}.`);
  }

  return lines.join('\n');
}

export function generateMorningBriefing(data: AppData, dateKey: string): string {
  const day = data.days[dateKey];
  const sleepMin =
    day?.sleep.durationMin ?? calcSleepDurationMin(day?.sleep.bedTime, day?.sleep.wakeTime) ?? 0;
  const allPrev = Object.keys(data.days).filter((d) => d < dateKey).sort();
  const prevKey = allPrev[allPrev.length - 1];
  const prev = prevKey ? evaluateDay(data, prevKey) : null;
  const detox = isDetoxModeActive(data.days, dateKey);

  const lines: string[] = [];
  lines.push(`☀️ Утренний брифинг (${dateKey})`);
  lines.push(
    `😴 Сон: ${formatMinutes(sleepMin)} (цель ${data.goals.sleepHours} ч)${
      prev && prev.sleepHours > 0
        ? ` — ${sleepMin / 60 >= prev.sleepHours ? 'больше' : 'меньше'}, чем вчера (${prev.sleepHours} ч).`
        : '.'
    }`
  );

  if (detox) {
    lines.push(
      `🛡️ Включён щадящий режим «Детокс / Антистресс»: последние дни нервное состояние ниже 50%. Снизь рабочие веса на 15–20%, добавь дыхание и растяжку — штрафы за скиллы временно на паузе.`
    );
  }

  const recs: string[] = [];
  if (sleepMin > 0 && sleepMin < data.goals.sleepHours * 60 - 45) {
    recs.push('спал меньше нормы — не перегружай ЦНС, начни с воды и лёгкой разминки');
  }
  if (prev && prev.deficits.length > 0) {
    const def = prev.deficits[0];
    const foods = suggestFoodsForNutrient(def.key, 2).map((f) => f.name).join(' / ');
    recs.push(`вчера недобрал ${def.label.toLowerCase()} — добавь сегодня ${foods}`);
  }
  if (prev && prev.workoutPct === 100 && prev.workoutLabel !== 'Запланированный отдых') {
    recs.push('после вчерашней силовой удели 10–15 минут мобильности и белку');
  }
  if (recs.length === 0) {
    recs.push('отличная база! Закрывай воду с утра, держи фокус на белке и своих скиллах.');
  }
  lines.push(`🎯 Рекомендация на день: ${recs.join('; ')}.`);

  return lines.join('\n');
}

export function getLevelInfo(totalXp: number) {
  const xpPerLevel = 250;
  const level = Math.floor(totalXp / xpPerLevel) + 1;
  const intoLevel = totalXp % xpPerLevel;
  return {
    level,
    intoLevel,
    xpPerLevel,
    progressPct: Math.round((intoLevel / xpPerLevel) * 100),
  };
}

export interface SmartInsight {
  id: string;
  icon: string;
  title: string;
  detail: string;
  tone: 'positive' | 'warning' | 'info';
}

export function computeSmartInsights(data: AppData): SmartInsight[] {
  const dates = Object.keys(data.days).sort();
  if (dates.length < 4) return [];
  const evals = dates.map((d) => evaluateDay(data, d));
  const insights: SmartInsight[] = [];

  // 1) Contrast shower / recovery days vs nervous state
  const contrastDays = dates.filter((d) => /контрастн\w*\s+душ/i.test(data.days[d].activities.map((a) => a.text).join(' ')));
  if (contrastDays.length >= 2) {
    const cAvg = Math.round(contrastDays.reduce((s, d) => s + evaluateDay(data, d).extended.nervous, 0) / contrastDays.length);
    const otherDates = dates.filter((d) => !contrastDays.includes(d));
    if (otherDates.length >= 2) {
      const oAvg = Math.round(otherDates.reduce((s, d) => s + evaluateDay(data, d).extended.nervous, 0) / otherDates.length);
      const diff = cAvg - oAvg;
      if (Math.abs(diff) >= 4) {
        insights.push({
          id: 'contrast',
          icon: '🚿',
          title: 'Корреляция: контрастный душ и ЦНС',
          detail: `В дни с контрастным душем твоё нервное состояние в среднем на ${Math.abs(diff)}% ${diff > 0 ? 'выше' : 'ниже'} (${cAvg}% vs ${oAvg}%).`,
          tone: diff > 0 ? 'positive' : 'warning',
        });
      }
    }
  }

  // 2) Pickleball / cardio days hydration recommendation
  const cardioDays = dates.filter((d) => /пиклбол|теннис|бег|футбол/i.test(data.days[d].activities.map((a) => a.text).join(' ')));
  if (cardioDays.length >= 1) {
    insights.push({
      id: 'cardio-mg',
      icon: '🏓',
      title: 'После игровых тренировок (пиклбол/кардио)',
      detail: `В активные игровые дни (${cardioDays.length} за период) повышай норму воды и магния на +15–20% для быстрого восстановления.`,
      tone: 'info',
    });
  }

  // 3) Trend: compare first half vs second half for Iron or Sleep
  if (evals.length >= 8) {
    const half = Math.floor(evals.length / 2);
    const early = evals.slice(0, half);
    const recent = evals.slice(half);
    const ironEarly = Math.round(early.reduce((s, e) => s + (e.nutrients.find((n) => n.key === 'iron')?.cappedPct ?? 0), 0) / early.length);
    const ironRecent = Math.round(recent.reduce((s, e) => s + (e.nutrients.find((n) => n.key === 'iron')?.cappedPct ?? 0), 0) / recent.length);
    const delta = ironRecent - ironEarly;
    insights.push({
      id: 'iron-trend',
      icon: delta >= 0 ? '📈' : '🧪',
      title: delta >= 0 ? 'Незаметная победа по железу' : 'Обрати внимание на железо',
      detail: `В первой половине периода средний балл по железу был ${ironEarly}%, сейчас — ${ironRecent}% (${delta >= 0 ? '+' : ''}${delta}%).`,
      tone: delta >= 0 ? 'positive' : 'warning',
    });
  }

  // 4) Water streak
  let waterStreak = 0;
  for (let i = evals.length - 1; i >= 0; i--) {
    if (evals[i].waterPct >= 85) waterStreak++;
    else break;
  }
  if (waterStreak >= 2) {
    insights.push({
      id: 'water-streak',
      icon: '💧',
      title: `Серия по воде: ${waterStreak} дн. подряд!`,
      detail: 'Держишь стабильную гидратацию — это напрямую поддерживает фокус, энергию и восстановление мышц.',
      tone: 'positive',
    });
  }

  // 5) Best sleep correlation
  const goodSleep = evals.filter((e) => e.sleepHours >= 7.5);
  const shortSleep = evals.filter((e) => e.sleepHours > 0 && e.sleepHours < 7.0);
  if (goodSleep.length >= 2 && shortSleep.length >= 2) {
    const gN = Math.round(goodSleep.reduce((s, e) => s + e.extended.nervous, 0) / goodSleep.length);
    const sN = Math.round(shortSleep.reduce((s, e) => s + e.extended.nervous, 0) / shortSleep.length);
    insights.push({
      id: 'sleep-nervous',
      icon: '😴',
      title: 'Сон 7.5+ ч усиливает стрессоустойчивость',
      detail: `При сне ≥7.5 ч твоё нервное состояние ${gN}%, а при сне <7 ч падает до ${sN}%.`,
      tone: gN >= sN ? 'positive' : 'info',
    });
  }

  return insights;
}
