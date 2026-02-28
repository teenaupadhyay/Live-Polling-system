export interface PollOption {
  id: string;
  text: string;
  isCorrect: boolean;
  votes?: number;
  percentage?: number;
}

export interface Poll {
  _id: string;
  question: string;
  options: PollOption[];
  timerDuration: number;
  startedAt?: string;
  endedAt?: string | null;
  isActive?: boolean;
  totalVotes?: number;
  createdAt?: string;
}

export interface Student {
  _id: string;
  sessionId: string;
  name: string;
  isKicked: boolean;
  joinedAt: string;
}

export interface ChatMessage {
  from: string;
  text: string;
  role: string;
  timestamp: string;
}

export type UserRole = 'teacher' | 'student' | null;