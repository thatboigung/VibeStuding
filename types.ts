
export interface PodcastPart {
  speaker: string;
  text: string;
  headline?: string;
}

export interface SavedAnalysis {
  id: string;
  docId: string;
  docName: string;
  type: 'summary' | 'flashcards' | 'quiz' | 'podcast';
  content: any;
  date: string;
}

export interface Document {
  id: string;
  name: string;
  size: string;
  date: string;
  base64: string;
  mimeType: string;
  text?: string;
  summary?: string;
  podcastScript?: PodcastPart[];
  podcastAudio?: string;
  flashcards?: Flashcard[];
  quiz?: QuizQuestion[];
  deepSummary?: string;
  assignmentSolution?: string;
}

export interface Subject {
  id: string;
  name: string;
  documentIds: string[];
  collectiveSummary?: string;
  collectiveFlashcards?: Flashcard[];
  collectiveQuiz?: QuizQuestion[];
}

export interface Flashcard {
  id: string;
  question: string;
  answer: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctAnswer: number;
  userAnswer?: number; // Tracking user's choice for results reveal
}

export interface QuizConfig {
  count: number;
  complexity: 'Easy' | 'Medium' | 'Hard';
  type: 'General' | 'Exam';
}

export type AppView =
  | 'home'
  | 'viewer'
  | 'organized'
  | 'profile'
  | 'settings'
  | 'pro'
  | 'legal'
  | 'about'
  | 'subscription';

export type SubscriptionTier = 'free' | 'exam_pass' | 'pro_monthly' | 'scholar_annual';

export type FeatureName = 'read_summary' | 'quizzes' | 'podcasts' | 'flow_maps';

export type ViewerTab = 'read' | 'summary' | 'podcast' | 'flashcards' | 'quiz' | 'flow' | 'assignment';
