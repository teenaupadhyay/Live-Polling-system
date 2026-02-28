import { createContext, useContext, useReducer, type ReactNode } from 'react';
import type { Poll, Student, ChatMessage, UserRole } from '../types';

interface PollState {
  role: UserRole;
  studentName: string;
  sessionId: string;
  activePoll: Poll | null;
  timeRemaining: number;
  hasVoted: boolean;
  selectedOption: string | null;
  pollHistory: Poll[];
  students: Student[];
  chatMessages: ChatMessage[];
  isKicked: boolean;
}

type PollAction =
  | { type: 'SET_ROLE'; payload: UserRole }
  | { type: 'SET_STUDENT'; payload: { name: string; sessionId: string } }
  | { type: 'SET_ACTIVE_POLL'; payload: { poll: Poll | null; timeRemaining: number } }
  | { type: 'UPDATE_RESULTS'; payload: Poll }
  | { type: 'POLL_ENDED'; payload: Poll }
  | { type: 'SET_HAS_VOTED'; payload: boolean }
  | { type: 'SET_SELECTED_OPTION'; payload: string | null }
  | { type: 'SET_POLL_HISTORY'; payload: Poll[] }
  | { type: 'SET_STUDENTS'; payload: Student[] }
  | { type: 'ADD_CHAT_MESSAGE'; payload: ChatMessage }
  | { type: 'SET_KICKED'; payload: boolean }
  | { type: 'SET_TIME_REMAINING'; payload: number }
  | { type: 'RESET_POLL' };

const initialState: PollState = {
  role: null,
  studentName: '',
  sessionId: '',
  activePoll: null,
  timeRemaining: 0,
  hasVoted: false,
  selectedOption: null,
  pollHistory: [],
  students: [],
  chatMessages: [],
  isKicked: false,
};

function pollReducer(state: PollState, action: PollAction): PollState {
  switch (action.type) {
    case 'SET_ROLE':
      return { ...state, role: action.payload };
    case 'SET_STUDENT':
      return { ...state, studentName: action.payload.name, sessionId: action.payload.sessionId };
    case 'SET_ACTIVE_POLL':
      return { ...state, activePoll: action.payload.poll, timeRemaining: action.payload.timeRemaining };
    case 'UPDATE_RESULTS':
      return { ...state, activePoll: action.payload };
    case 'POLL_ENDED':
      return { ...state, activePoll: { ...action.payload, isActive: false }, timeRemaining: 0 };
    case 'SET_HAS_VOTED':
      return { ...state, hasVoted: action.payload };
    case 'SET_SELECTED_OPTION':
      return { ...state, selectedOption: action.payload };
    case 'SET_POLL_HISTORY':
      return { ...state, pollHistory: action.payload };
    case 'SET_STUDENTS':
      return { ...state, students: action.payload };
    case 'ADD_CHAT_MESSAGE':
      return { ...state, chatMessages: [...state.chatMessages, action.payload] };
    case 'SET_KICKED':
      return { ...state, isKicked: action.payload };
    case 'SET_TIME_REMAINING':
      return { ...state, timeRemaining: action.payload };
    case 'RESET_POLL':
      return { ...state, activePoll: null, timeRemaining: 0, hasVoted: false, selectedOption: null };
    default:
      return state;
  }
}

const PollContext = createContext<{
  state: PollState;
  dispatch: React.Dispatch<PollAction>;
} | null>(null);

export function PollProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(pollReducer, initialState);
  return (
    <PollContext.Provider value={{ state, dispatch }}>
      {children}
    </PollContext.Provider>
  );
}

export function usePollContext() {
  const context = useContext(PollContext);
  if (!context) throw new Error('usePollContext must be used within PollProvider');
  return context;
}