export type NutrientKey =
  | 'vitA' | 'vitC' | 'vitD' | 'vitE'
  | 'vitB1' | 'vitB2' | 'vitB6' | 'vitB9' | 'vitB12'
  | 'iron' | 'magnesium' | 'zinc' | 'potassium' | 'calcium'
  | 'omega3' | 'sodium' | 'selenium' | 'phosphorus';

export interface NutrientMeta {
  key: NutrientKey;
  label: string;
  unit: string;
  dailyGoal: number;
  category: 'vitamin' | 'mineral' | 'fatty';
  /** Whether going significantly over goal is okay (true for most) or capped/penalized */
  isLimit?: boolean;
}

export type Micros = Record<NutrientKey, number>;

export interface MealEntry {
  id: string;
  time: string;
  title: string;
  rawText: string;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  fiber: number;
  waterMl: number;
  micros: Micros;
}

export interface ExerciseSet {
  name: string;
  weight: number;
  reps: number;
}

export type WorkoutStatus = 'done' | 'rest' | 'missed' | 'pending';

export interface WorkoutEntry {
  status: WorkoutStatus;
  title: string;
  exercises: ExerciseSet[];
  notes?: string;
}

export interface SkillDef {
  id: string;
  name: string;
  category: string;
  createdAt: string; // YYYY-MM-DD
  active: boolean;
}

export interface SkillLog {
  id: string;
  skillId: string;
  skillName: string;
  time: string;
  description: string;
  durationMin?: number;
}

export interface ActivityEntry {
  id: string;
  time: string;
  text: string;
  tags: string[]; // e.g., ['кардио', 'восстановление', 'йога', 'контрастный душ']
  durationMin?: number;
}

export interface SubjectiveState {
  nervous?: number; // 0-100 manual
  energy?: number;  // 0-100 manual override
  focus?: number;   // 0-100 manual override
  moodNote?: string;
}

export interface SleepRecord {
  bedTime?: string;  // "23:45" (HH:MM)
  wakeTime?: string; // "07:30" (HH:MM)
  durationMin?: number;
  quality?: number;  // 0-100
  eveningSummary?: string;
  morningBriefing?: string;
}

export interface DayLog {
  date: string; // YYYY-MM-DD
  meals: MealEntry[];
  waterExtraMl: number; // Quick buttons +250 / +500
  workout: WorkoutEntry;
  skillLogs: SkillLog[];
  activities: ActivityEntry[];
  subjective: SubjectiveState;
  sleep: SleepRecord;
}

export interface UserGoals {
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  fiber: number;
  waterMl: number;
  sleepHours: number;
  skillPenaltyMode: 'per_skill' | 'single';
  skillPenaltyAmount: number;
  apiUrl: string;
  userName: string;
}

export type HeroAction =
  | 'idle'
  | 'water'
  | 'food'
  | 'workout'
  | 'skill'
  | 'sleep'
  | 'wake'
  | 'happy'
  | 'note'
  | 'stress';

export type NavSection =
  | 'hub'
  | 'state'
  | 'nutrition'
  | 'workouts'
  | 'skills'
  | 'sleep'
  | 'calendar'
  | 'notes'
  | 'insights'
  | 'settings';

export type PeriodFilter = 'all' | '1d' | '3d' | '7d' | '14d' | '30d';

export interface AppData {
  goals: UserGoals;
  skills: SkillDef[];
  days: Record<string, DayLog>;
  xp: {
    total: number;
    strength: number;
    endurance: number;
    mobility: number;
    recovery: number;
  };
}
