export type StageColor = 'peach' | 'sage' | 'ice';
export type LabTabId = 'mountain' | 'sorter' | 'trope-hunter' | 'match';

export interface CourseModule {
  id: string;
  num: string;
  title: string;
  shortTitle: string;
  tagline: string;
  mentalModel: string;
  stageColor: StageColor;
  icon: string;
  recommendedLab: LabTabId | null;
}

export interface LiteraryTerm {
  id: string;
  term: string;
  moduleId: string;
  definition: string;
  simple: string;
  example: string;
  compareWith: string[];
  shortClue: string;
}

export interface HeroDemo {
  tag: string;
  prompt: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface DetectiveQuestion {
  moduleId: string;
  termId: string;
  badge: string;
  quote: string;
  question: string;
  options: string[];
  answer: string;
  explanation: string;
}

export interface PlotSlot {
  key: string;
  label: string;
  hint: string;
  x: number;
  y: number;
}

export interface PlotCard {
  slotKey: string;
  text: string;
}

export interface PlotMountainStory {
  id: string;
  title: string;
  subtitle: string;
  slots: PlotSlot[];
  cards: PlotCard[];
}

export interface SorterBucket {
  id: string;
  label: string;
  hint: string;
}

export interface SorterCard {
  title: string;
  clue: string;
  bucket: string;
  note: string;
}

export interface TropeSegment {
  text: string;
  hit: boolean;
  why: string;
}

export interface TropeExercise {
  id: string;
  author: string;
  targetTerm: string;
  instruction: string;
  segments: TropeSegment[];
}

export interface BlitzStatement {
  text: string;
  isTrue: boolean;
  fix: string;
}

export interface LabsDataset {
  heroDemos: HeroDemo[];
  detectiveQuestions: DetectiveQuestion[];
  plotMountains: PlotMountainStory[];
  sorterBuckets: SorterBucket[];
  sorterCards: SorterCard[];
  tropeHunter: TropeExercise[];
  blitzStatements: BlitzStatement[];
}
