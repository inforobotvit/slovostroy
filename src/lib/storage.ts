export interface UserStats {
  quizzesCompleted: number;
  bestQuizPct: number;
  bestMatchSec: number | null;
  bestBlitzScore: number;
  labsPlotDone: number;
  labsTropeDone: number;
  labsSorterBest: number;
}

export interface UserProgress {
  xp: number;
  streak: number;
  lastVisitDate: string;
  mastered: Record<string, boolean>;
  hard: Record<string, boolean>;
  achievements: Record<string, boolean>;
  stats: UserStats;
}

export interface RankInfo {
  minXp: number;
  title: string;
  nextXp: number | null;
}

export interface AchievementDef {
  id: string;
  title: string;
  desc: string;
  icon: string;
}

const KEY = 'slovostroy_progress_v1';

export const RANKS: RankInfo[] = [
  { minXp: 0, title: 'Читатель-новичок', nextXp: 120 },
  { minXp: 120, title: 'Подмастерье слова', nextXp: 300 },
  { minXp: 300, title: 'Знаток тропов', nextXp: 600 },
  { minXp: 600, title: 'Архитектор сюжетов', nextXp: 1000 },
  { minXp: 1000, title: 'Магистр литературы', nextXp: null },
];

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first-step', title: 'Первый шаг', desc: 'Освой первый литературный термин', icon: 'spark' },
  { id: 'ten-terms', title: 'Десятка в копилке', desc: 'Отметь изученными 10 терминов', icon: 'book' },
  { id: 'quiz-ace', title: 'Литературный детектив', desc: 'Пройди квиз на 80% и выше', icon: 'quiz' },
  { id: 'plot-builder', title: 'Архитектор сюжета', desc: 'Собери гору сюжета в лаборатории', icon: 'mountain' },
  { id: 'genre-sorter', title: 'Хранитель жанров', desc: 'Отсортируй 12+ карточек в сортировщике', icon: 'layers' },
  { id: 'trope-hunter', title: 'Охотник за тропами', desc: 'Разбери 3+ стиха в лаборатории тропов', icon: 'feather' },
  { id: 'match-fast', title: 'Повелитель пар', desc: 'Собери «Пары на время» быстрее 30 секунд', icon: 'grid' },
  { id: 'blitz-hero', title: 'Снайпер блица', desc: 'Набери 10+ верных ответов в Блиц-арене', icon: 'zap' },
];

export function defaultProgress(): UserProgress {
  return {
    xp: 0,
    streak: 1,
    lastVisitDate: '',
    mastered: {},
    hard: {},
    achievements: {},
    stats: {
      quizzesCompleted: 0,
      bestQuizPct: 0,
      bestMatchSec: null,
      bestBlitzScore: 0,
      labsPlotDone: 0,
      labsTropeDone: 0,
      labsSorterBest: 0,
    },
  };
}

export function loadProgress(): UserProgress {
  const today = new Date().toISOString().slice(0, 10);
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) {
      const fresh = { ...defaultProgress(), lastVisitDate: today };
      saveProgress(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    const base = defaultProgress();
    const merged: UserProgress = {
      ...base,
      ...parsed,
      mastered: parsed.mastered ?? {},
      hard: parsed.hard ?? {},
      achievements: parsed.achievements ?? {},
      stats: { ...base.stats, ...(parsed.stats ?? {}) },
    };
    if (merged.lastVisitDate && merged.lastVisitDate !== today) {
      const prev = new Date(merged.lastVisitDate);
      const now = new Date(today);
      const diffDays = Math.round((now.getTime() - prev.getTime()) / 86400000);
      merged.streak = diffDays === 1 ? (merged.streak || 0) + 1 : 1;
      merged.lastVisitDate = today;
      saveProgress(merged);
    } else if (!merged.lastVisitDate) {
      merged.lastVisitDate = today;
      saveProgress(merged);
    }
    return merged;
  } catch {
    return { ...defaultProgress(), lastVisitDate: today };
  }
}

export function saveProgress(state: UserProgress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Ignore private mode quota errors
  }
}

export function resetProgress(): UserProgress {
  const fresh = { ...defaultProgress(), lastVisitDate: new Date().toISOString().slice(0, 10) };
  saveProgress(fresh);
  return fresh;
}

export function getRank(xp: number): RankInfo {
  let current = RANKS[0];
  for (const r of RANKS) {
    if (xp >= r.minXp) current = r;
  }
  return current;
}

export function pluralRu(n: number, one: string, few: string, many: string): string {
  const abs = Math.abs(n) % 100;
  const n1 = abs % 10;
  if (abs > 10 && abs < 20) return many;
  if (n1 > 1 && n1 < 5) return few;
  if (n1 === 1) return one;
  return many;
}

export function shuffle<T>(arr: readonly T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
