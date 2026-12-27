import React, { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  BarChart3,
  CalendarDays,
  Dumbbell,
  Moon,
  NotebookPen,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { HeroAction, NavSection } from '../types';
import { pctColor } from '../utils/analytics';

export interface OrbItem {
  id: NavSection;
  label: string;
  icon: React.ReactNode;
  badge: string;
  accentColor: string;
  angleDeg: number;
}

interface HeroStageProps {
  action: HeroAction;
  actionMessage?: string | null;
  lastXpGain?: number | null;
  overallPct: number;
  nutritionPct: number;
  workoutPct: number;
  sleepPct: number;
  skillsPct: number;
  waterPct: number;
  notesCount: number;
  onNavigate: (section: NavSection) => void;
  onTriggerPose: (action: HeroAction, msg: string) => void;
}

const SPRITE_MAP: Record<HeroAction, string> = {
  idle: './sprites/hero-idle.png',
  water: './sprites/hero-idle.png',
  food: './sprites/hero-food.png',
  workout: './sprites/hero-workout.png',
  skill: './sprites/hero-skill.png',
  sleep: './sprites/hero-sleep.png',
  wake: './sprites/hero-happy.png',
  happy: './sprites/hero-happy.png',
  note: './sprites/hero-happy.png',
  stress: './sprites/hero-sleep.png',
};

/** Restrained, professional motion curves (no cartoon bounce/wobble) */
const ACTION_MOTION: Record<HeroAction, any> = {
  idle: {
    scale: [1, 1.006, 1],
    transition: { duration: 5.2, repeat: Infinity, ease: 'easeInOut' },
  },
  water: {
    y: [0, -3, 0],
    scale: [1, 1.015, 1],
    transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] },
  },
  food: {
    scale: [0.985, 1.012, 1],
    transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
  },
  workout: {
    y: [0, -4, 0],
    scale: [0.985, 1.02, 1],
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  },
  skill: {
    scale: [0.985, 1.01, 1],
    transition: { duration: 0.75, ease: [0.22, 1, 0.36, 1] },
  },
  sleep: {
    scale: [1, 0.99, 1],
    transition: { duration: 1.4, ease: 'easeInOut' },
  },
  wake: {
    y: [0, -4, 0],
    scale: [0.985, 1.015, 1],
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  },
  happy: {
    scale: [0.988, 1.012, 1],
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  },
  note: {
    scale: [0.99, 1.008, 1],
    transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
  },
  stress: {
    scale: [1, 0.988, 1],
    transition: { duration: 0.6, ease: 'easeInOut' },
  },
};

export const HeroStage: React.FC<HeroStageProps> = ({
  action,
  actionMessage,
  lastXpGain,
  overallPct,
  nutritionPct,
  workoutPct,
  sleepPct,
  skillsPct,
  waterPct,
  notesCount,
  onNavigate,
  onTriggerPose,
}) => {
  const spriteSrc = SPRITE_MAP[action] || SPRITE_MAP.idle;

  // 8 perfectly symmetric, uniform circular menu nodes around the hero (45° apart)
  const orbs: OrbItem[] = useMemo(
    () => [
      {
        id: 'calendar',
        label: 'Графики',
        icon: <CalendarDays className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={1.7} />,
        badge: '25д',
        accentColor: '#38bdf8',
        angleDeg: -90, // 12 o'clock (well ABOVE head!)
      },
      {
        id: 'nutrition',
        label: 'Питание',
        icon: <Utensils className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={1.7} />,
        badge: `${nutritionPct}%`,
        accentColor: '#22c55e',
        angleDeg: -45, // 1:30
      },
      {
        id: 'skills',
        label: 'Скиллы',
        icon: <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={1.7} />,
        badge: `${skillsPct}%`,
        accentColor: '#a78bfa',
        angleDeg: 0, // 3 o'clock
      },
      {
        id: 'notes',
        label: 'Заметки',
        icon: <NotebookPen className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={1.7} />,
        badge: `${notesCount}`,
        accentColor: '#f59e0b',
        angleDeg: 45, // 4:30
      },
      {
        id: 'insights',
        label: 'Инсайты',
        icon: <BarChart3 className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={1.7} />,
        badge: 'XP',
        accentColor: '#60a5fa',
        angleDeg: 90, // 6 o'clock (well BELOW feet!)
      },
      {
        id: 'sleep',
        label: 'Сон',
        icon: <Moon className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={1.7} />,
        badge: `${sleepPct}%`,
        accentColor: '#818cf8',
        angleDeg: 135, // 7:30
      },
      {
        id: 'workouts',
        label: 'Силовые',
        icon: <Dumbbell className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={1.7} />,
        badge: `${workoutPct}%`,
        accentColor: '#f97316',
        angleDeg: 180, // 9 o'clock
      },
      {
        id: 'state',
        label: 'Состояние',
        icon: <Activity className="w-4 h-4 sm:w-5 sm:h-5" strokeWidth={1.7} />,
        badge: `${overallPct}%`,
        accentColor: '#3b82f6',
        angleDeg: -135, // 10:30
      },
    ],
    [overallPct, nutritionPct, workoutPct, skillsPct, sleepPct, notesCount]
  );

  const ringStrokeColor =
    action === 'water'
      ? '#38bdf8'
      : action === 'food'
      ? '#22c55e'
      : action === 'workout'
      ? '#f97316'
      : action === 'skill'
      ? '#8b5cf6'
      : action === 'sleep'
      ? '#6366f1'
      : action === 'stress'
      ? '#ef4444'
      : '#2563eb';

  // Precision SVG progress ring geometry (center 250,250, inner ring around hero)
  const rInner = 148;
  const circInner = 2 * Math.PI * rInner;
  const dashOffset = circInner * (1 - Math.max(0, Math.min(100, overallPct)) / 100);

  return (
    <div className="relative flex flex-col items-center w-full select-none">
      {/* Status readout bar cleanly ABOVE the orbit (never touches hero or orbs) */}
      <div className="h-9 flex items-center justify-center mb-2 px-2">
        <AnimatePresence mode="wait">
          {actionMessage ? (
            <motion.div
              key={actionMessage}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2 }}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#111622] border border-slate-700/80 text-xs text-slate-200 max-w-[460px] truncate"
            >
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: ringStrokeColor }}
              />
              <span className="truncate">{actionMessage}</span>
              {lastXpGain ? (
                <span className="shrink-0 text-[11px] font-semibold tabular-nums text-emerald-400">
                  +{lastXpGain} XP
                </span>
              ) : null}
            </motion.div>
          ) : (
            <motion.div
              key="idle-readout"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-3 text-[11px] text-slate-400 tracking-wide uppercase tabular-nums"
            >
              <span>
                Состояние <strong className="text-slate-100 ml-0.5">{overallPct}%</strong>
              </span>
              <span className="w-px h-3 bg-slate-700" />
              <span>
                Вода <strong className="text-sky-400 ml-0.5">{waterPct}%</strong>
              </span>
              <span className="w-px h-3 bg-slate-700" />
              <span>
                Сон <strong className="text-indigo-300 ml-0.5">{sleepPct}%</strong>
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Exact square telemetry arena — generous separation guarantees ZERO overlap */}
      <div className="relative w-full max-w-[380px] sm:max-w-[520px] aspect-square mx-auto mb-5">
        {/* Precision SVG compass / telemetry rings */}
        <svg
          viewBox="0 0 500 500"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          {/* Outer orbit guide ring passing cleanly through all 8 circular nodes */}
          <circle
            cx="250"
            cy="250"
            r="210"
            fill="none"
            stroke="rgba(148, 163, 184, 0.14)"
            strokeWidth="1"
          />

          {/* Subtle compass ticks around outer ring */}
          {Array.from({ length: 24 }).map((_, i) => {
            const ang = (i * 15 * Math.PI) / 180;
            const x1 = 250 + Math.cos(ang) * 198;
            const y1 = 250 + Math.sin(ang) * 198;
            const x2 = 250 + Math.cos(ang) * (i % 3 === 0 ? 206 : 202);
            const y2 = 250 + Math.sin(ang) * (i % 3 === 0 ? 206 : 202);
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="rgba(148, 163, 184, 0.22)"
                strokeWidth="1"
              />
            );
          })}

          {/* Inner hero telemetry frame circle (cleanly encloses full body with padding!) */}
          <circle
            cx="250"
            cy="250"
            r={rInner}
            fill="rgba(12, 16, 25, 0.72)"
            stroke="rgba(148, 163, 184, 0.12)"
            strokeWidth="1"
          />

          {/* Overall day % progress arc right along inner circle */}
          <motion.circle
            cx="250"
            cy="250"
            r={rInner}
            fill="none"
            stroke={action === 'idle' ? pctColor(overallPct) : ringStrokeColor}
            strokeOpacity={action === 'idle' ? 0.55 : 0.9}
            strokeWidth={action === 'idle' ? 2.2 : 3}
            strokeLinecap="round"
            strokeDasharray={circInner}
            initial={{ strokeDashoffset: circInner }}
            animate={{ strokeDashoffset: dashOffset }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            transform="rotate(-90 250 250)"
          />

          {/* Subtle pulse sweep ring when an action is logged */}
          {action !== 'idle' && (
            <motion.circle
              key={`pulse-${action}`}
              cx="250"
              cy="250"
              r={rInner}
              fill="none"
              stroke={ringStrokeColor}
              strokeWidth="1.5"
              initial={{ r: rInner, opacity: 0.7 }}
              animate={{ r: 192, opacity: 0 }}
              transition={{ duration: 0.95, ease: 'easeOut' }}
            />
          )}
        </svg>

        {/* CENTERED FULL-BODY CHARACTER — strictly bounded inside inner ring */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <motion.button
            type="button"
            onClick={() => onTriggerPose('happy', 'Все показатели синхронизированы')}
            whileTap={{ scale: 0.98 }}
            animate={ACTION_MOTION[action]}
            className="pointer-events-auto relative h-[48%] w-[36%] flex items-center justify-center cursor-pointer focus:outline-none"
            title="Нажмите для проверки статуса"
          >
            {/* Subtle grounded shadow ellipse */}
            <div
              className="absolute bottom-[1%] left-1/2 -translate-x-1/2 w-[72%] h-[6%] rounded-full blur-sm"
              style={{ background: 'rgba(0, 0, 0, 0.58)' }}
            />

            <AnimatePresence mode="wait">
              <motion.img
                key={spriteSrc}
                src={spriteSrc}
                alt="Профиль персонажа Черноморец"
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.985 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                draggable={false}
                className="relative z-10 w-full h-full object-contain saturate-[0.80] contrast-[1.04] brightness-[0.94] drop-shadow-[0_10px_18px_rgba(0,0,0,0.5)]"
              />
            </AnimatePresence>

            {/* Minimal technical hydration bar & bottle indicator when logging water */}
            <AnimatePresence>
              {action === 'water' && (
                <motion.div
                  key="hydration-hud"
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 4 }}
                  transition={{ duration: 0.28 }}
                  className="absolute -right-[22%] top-[24%] z-20 flex flex-col items-center gap-1"
                >
                  <div className="w-6 h-12 rounded-md border border-sky-400/70 bg-slate-950/90 overflow-hidden p-[2px] flex flex-col justify-end">
                    <motion.div
                      initial={{ height: '15%' }}
                      animate={{ height: `${Math.min(100, Math.max(20, waterPct))}%` }}
                      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                      className="w-full rounded-[3px] bg-sky-400/90"
                    />
                  </div>
                  <span className="text-[9px] font-semibold tabular-nums text-sky-300 bg-slate-950/90 px-1 py-0.5 rounded border border-sky-500/30">
                    {waterPct}%
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.button>
        </div>

        {/* 8 SYMMETRIC UNIFORM CIRCULAR MENU NODES */}
        {orbs.map((orb, idx) => {
          const rad = (orb.angleDeg * Math.PI) / 180;
          const radiusPct = 42; // exact match to SVG outer ring (210/500)
          const left = 50 + Math.cos(rad) * radiusPct;
          const top = 50 + Math.sin(rad) * radiusPct;

          return (
            <motion.button
              key={orb.id}
              type="button"
              onClick={() => onNavigate(orb.id)}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.025 * idx, duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              whileTap={{ scale: 0.95 }}
              style={{
                left: `${left}%`,
                top: `${top}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className="group absolute z-20 flex flex-col items-center focus:outline-none cursor-pointer"
            >
              <div className="relative orb-node w-[44px] h-[44px] sm:w-[54px] sm:h-[54px] rounded-full flex items-center justify-center text-slate-200 group-hover:text-white">
                {/* Tiny colored status dot on ring top */}
                <span
                  className="absolute -top-0.5 right-1 w-2 h-2 rounded-full border border-[#0b0f17]"
                  style={{ backgroundColor: orb.accentColor }}
                />
                {orb.icon}
                <span className="absolute -bottom-1 -right-2 px-1 py-[1px] rounded bg-[#0b0f17] border border-slate-700/90 text-[8px] sm:text-[9px] font-semibold tabular-nums text-slate-200 leading-none">
                  {orb.badge}
                </span>
              </div>
              <span className="mt-1.5 text-[10px] sm:text-[11px] font-medium text-slate-300 group-hover:text-white whitespace-nowrap leading-none tracking-tight">
                {orb.label}
              </span>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};
