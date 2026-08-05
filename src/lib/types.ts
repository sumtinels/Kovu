export type CategoryId =
  | "health"
  | "learning"
  | "workflow"
  | "hygiene"
  | "mental_health"
  | "spirituality"
  | "relationships"
  | "career_outreach"
  | "projects";

export interface Category {
  id: CategoryId;
  name: string;
}

export type QuestId =
  | "morning_ritual"
  | "train_body"
  | "learn"
  | "deep_work"
  | "grow_brand"
  | "advance_career"
  | "reflect_reset";

export interface Quest {
  id: QuestId;
  name: string;
  glyph: string;
  order: number;
}

export type HabitKind = "positive" | "avoidance";

export interface Habit {
  id: string;
  categoryId: CategoryId;
  questId?: QuestId | null;
  name: string;
  icon: string; // emoji, e.g. "💧" — MVP placeholder icon system
  kind: HabitKind;
  pointValue: number;
  reminderTime: string | null; // "HH:MM" 24hr, or null for no reminder
  currentStreak: number;
  longestStreak: number;
  createdAt: string; // ISO date
}

export interface HabitCheckIn {
  id: string;
  habitId: string;
  date: string; // "YYYY-MM-DD"
  completed: boolean;
}

export interface TaskItem {
  id: string;
  categoryId: CategoryId | null;
  name: string;
  done: boolean;
  createdAt: string; // ISO date
  bonus?: boolean;
  difficulty?: "small" | "medium" | "large" | null;
  deadline?: string | null; // ISO datetime, set when bonus is true
  bonusPoints?: number | null; // computed once at creation, stored
  bonusPointsAwarded?: boolean; // true once completion has granted bonusPoints
}

export type MilestoneType = "single_habit" | "combo" | "overall";

export interface Milestone {
  id: string;
  name: string;
  type: MilestoneType;
  habitIds: string[]; // 1 for single_habit, 2+ for combo, ignored for overall
  targetStreak: number;
  achievedAt: string | null; // ISO date, null until reached
}

export interface Badge {
  id: string;
  milestoneId: string;
  awardedAt: string; // ISO date
}

export interface UserProgress {
  totalPoints: number;
  overallLevel: number;
  pointsByCategory: Record<CategoryId, number>;
  levelByCategory: Record<CategoryId, number>;
  streakFreezes: number;
}

export interface DailyBoost {
  date: string; // "YYYY-MM-DD"
  habitId: string;
}
