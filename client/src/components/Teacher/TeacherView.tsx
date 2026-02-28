import { useEffect, useState, useCallback } from 'react';
import { useSocket } from '../../hooks/useSocket';
import { usePollContext } from '../../context/PollContext';
import { usePollTimer } from '../../hooks/usePollTimer';
import toast from 'react-hot-toast';
import type { Poll } from '../../types';
import ChatPopup from '../Chat/ChatPopup';
import { apiUrl } from '../../services/api';

export default function TeacherView() {
  const { socket, isConnected } = useSocket();
  const { state, dispatch } = usePollContext();
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState([
    { id: '1', text: '', isCorrect: true },
    { id: '2', text: '', isCorrect: false },
  ]);
  const [duration, setDuration] = useState(60);
  const [showHistory, setShowHistory] = useState(false);
  const [creating, setCreating] = useState(false);

  const { timeLeft } = usePollTimer(state.timeRemaining, !!state.activePoll?.isActive);

  useEffect(() => {
    if (!socket) return;
    socket.emit('state:request', { role: 'teacher' });
    socket.emit('participants:request');

    socket.on('poll:state', (data: { activePoll: Poll | null; timeRemaining: number }) => {
      dispatch({ type: 'SET_ACTIVE_POLL', payload: { poll: data.activePoll, timeRemaining: data.timeRemaining } });
    });
    socket.on('poll:new', (data: { poll: Poll; timeRemaining: number }) => {
      dispatch({ type: 'SET_ACTIVE_POLL', payload: { poll: data.poll, timeRemaining: data.timeRemaining } });
      setCreating(false);
    });
    socket.on('poll:update', (data: { results: Poll }) => {
      dispatch({ type: 'UPDATE_RESULTS', payload: data.results });
    });
    socket.on('poll:ended', (data: { results: Poll }) => {
      dispatch({ type: 'POLL_ENDED', payload: data.results });
      toast.success('Poll ended!');
    });
    socket.on('students:list', (students) => {
      dispatch({ type: 'SET_STUDENTS', payload: students });
    });
    socket.on('error:message', (data: { message: string }) => {
      toast.error(data.message);
      setCreating(false);
    });

    return () => {
      socket.off('poll:state');
      socket.off('poll:new');
      socket.off('poll:update');
      socket.off('poll:ended');
      socket.off('students:list');
      socket.off('error:message');
    };
  }, [socket, dispatch]);

  const fetchHistory = useCallback(async () => {
    try {
      const res = await fetch(apiUrl('/api/polls/history'));
      const data = await res.json();
      dispatch({ type: 'SET_POLL_HISTORY', payload: data.polls });
    } catch {
      toast.error('Failed to load history');
    }
  }, [dispatch]);

  useEffect(() => {
    if (showHistory) fetchHistory();
  }, [showHistory, fetchHistory]);

  const handleCreate = () => {
    if (!question.trim()) return toast.error('Enter a question');
    if (options.some((o) => !o.text.trim())) return toast.error('Fill all options');
    if (!socket) return toast.error('Not connected');
    setCreating(true);
    socket.emit('poll:create', { question: question.trim(), options, timerDuration: duration });
    setQuestion('');
    setOptions([
      { id: '1', text: '', isCorrect: true },
      { id: '2', text: '', isCorrect: false },
    ]);
  };

  const addOption = () => {
    if (options.length >= 4) return;
    setOptions([...options, { id: String(options.length + 1), text: '', isCorrect: false }]);
  };

  const poll = state.activePoll;
  const isPollActive = poll && poll.isActive !== false && timeLeft > 0;

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-2xl mx-auto px-8 py-10">
        {showHistory ? (
          <div>
            <h1 className="text-3xl text-dark mb-8">
              View <span className="font-bold">Poll History</span>
            </h1>
            {state.pollHistory.length === 0 ? (
              <p className="text-muted text-sm">No past polls yet.</p>
            ) : (
              <div className="space-y-8">
                {state.pollHistory.map((p, qi) => (
                  <div key={p._id}>
                    <h3 className="text-base font-bold text-dark mb-3">Question {qi + 1}</h3>
                    <div className="border border-border rounded-lg overflow-hidden">
                      <div className="bg-dark text-white px-4 py-3 text-sm">{p.question}</div>
                      <div className="p-4 space-y-2">
                        {p.options.map((opt, i) => (
                          <div key={opt.id} className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center text-xs font-bold shrink-0">
                              {i + 1}
                            </span>
                            <div className="flex-1 h-9 bg-light-bg rounded-md overflow-hidden relative">
                              <div
                                className="h-full bg-primary rounded-md transition-all"
                                style={{ width: `${opt.percentage || 0}%` }}
                              />
                              <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs font-medium text-white mix-blend-difference">{opt.text}</span>
                            </div>
                            <span className="text-xs font-semibold text-dark w-10 text-right">{opt.percentage || 0}%</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : isPollActive || (poll && poll.isActive === false) ? (
          <div>
            <h2 className="text-xl font-bold text-dark mb-4">Question</h2>

            <div className="border border-border rounded-lg overflow-hidden mb-6">
              <div className="bg-dark text-white px-4 py-3 text-sm">{poll?.question}</div>
              <div className="p-4 space-y-2">
                {poll?.options.map((opt, i) => (
                  <div key={opt.id} className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center text-xs font-bold shrink-0">
                      {i + 1}
                    </span>
                    <div className="flex-1 h-9 bg-light-bg rounded-md overflow-hidden relative">
                      <div
                        className="h-full bg-primary rounded-md transition-all duration-500"
                        style={{ width: `${opt.percentage || 0}%` }}
                      />
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs font-medium text-white mix-blend-difference">{opt.text}</span>
                    </div>
                    <span className="text-xs font-semibold text-dark w-10 text-right">{opt.percentage || 0}%</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-center">
              <button
                onClick={async () => {
                  try {
                    const res = await fetch(apiUrl('/api/polls/can-create'));
                    const data = await res.json();
                    if (data.allowed) {
                      dispatch({ type: 'RESET_POLL' });
                    } else {
                      toast.error(data.reason || 'Cannot create a new poll yet');
                    }
                  } catch {
                    // If API fails, still allow (server will validate on create)
                    dispatch({ type: 'RESET_POLL' });
                  }
                }}
                className="px-8 py-3 btn-gradient text-white rounded-full font-semibold text-sm transition-all cursor-pointer"
              >
                + Ask a new question
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="inline-flex items-center gap-1.5 badge-gradient text-white text-xs font-medium px-3 py-1 rounded-full mb-4">
              <span>✦</span>
              <span>Intervue Poll</span>
            </div>

            <h1 className="text-3xl text-dark mb-2">
              Let's <span className="font-bold">Get Started</span>
            </h1>
            <p className="text-muted text-sm mb-8 max-w-lg">
              you'll have the ability to create and manage polls, ask questions, and monitor your students' responses in real-time.
            </p>

            <div className="flex items-center justify-between mb-3">
              <label className="text-dark font-semibold text-sm">Enter your question</label>
              <select
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="text-sm text-dark border border-border rounded-md px-3 py-1.5 bg-white cursor-pointer focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value={15}>15 seconds</option>
                <option value={30}>30 seconds</option>
                <option value={45}>45 seconds</option>
                <option value={60}>60 seconds</option>
              </select>
            </div>

            <div className="relative mb-6">
              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value.slice(0, 100))}
                placeholder="Type your question here..."
                maxLength={100}
                rows={4}
                className="w-full px-4 py-3 border border-border rounded-lg text-dark text-sm resize-none focus:outline-none focus:ring-1 focus:ring-primary focus:border-transparent bg-light-bg"
              />
              <span className="absolute bottom-3 right-3 text-xs text-muted">{question.length}/100</span>
            </div>

            <div className="flex items-center justify-between mb-4">
              <label className="text-dark font-semibold text-sm">Edit Options</label>
              <label className="text-dark font-semibold text-sm">Is it Correct?</label>
            </div>

            <div className="space-y-3 mb-4">
              {options.map((opt, i) => (
                <div key={opt.id} className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-full bg-primary text-white flex items-center justify-center text-xs font-bold shrink-0">
                    {i + 1}
                  </span>
                  <input
                    value={opt.text}
                    onChange={(e) => {
                      const next = [...options];
                      next[i] = { ...next[i], text: e.target.value };
                      setOptions(next);
                    }}
                    placeholder={`Option ${i + 1}`}
                    className="flex-1 px-4 py-2.5 bg-light-bg border border-border rounded-lg text-dark text-sm focus:outline-none focus:ring-1 focus:ring-primary focus:border-transparent"
                  />
                  <div className="flex items-center gap-4 ml-2">
                    <label className="flex items-center gap-1 cursor-pointer">
                      <input type="radio" name={`correct-${opt.id}`} checked={opt.isCorrect}
                        onChange={() => setOptions(options.map((o, idx) => ({ ...o, isCorrect: idx === i })))}
                        className="w-4 h-4 accent-primary" />
                      <span className="text-xs text-dark">Yes</span>
                    </label>
                    <label className="flex items-center gap-1 cursor-pointer">
                      <input type="radio" name={`correct-${opt.id}`} checked={!opt.isCorrect}
                        onChange={() => { const n = [...options]; n[i] = { ...n[i], isCorrect: false }; setOptions(n); }}
                        className="w-4 h-4 accent-primary" />
                      <span className="text-xs text-dark">No</span>
                    </label>
                  </div>
                </div>
              ))}
            </div>

            {options.length < 4 && (
              <button onClick={addOption}
                className="text-sm text-primary font-medium border border-primary/30 rounded-md px-4 py-1.5 hover:bg-primary/5 transition-all cursor-pointer mb-4">
                + Add More option
              </button>
            )}

            <hr className="border-border my-6" />

            <div className="flex justify-start">
              <button onClick={handleCreate} disabled={creating}
                className="px-12 py-3 btn-gradient text-white rounded-full font-semibold text-sm transition-all disabled:opacity-50 cursor-pointer">
                {creating ? 'Creating...' : 'Ask Question'}
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="fixed top-4 right-4 flex items-center gap-3">
        <button
          onClick={() => setShowHistory(!showHistory)}
          className="flex items-center gap-2 btn-gradient text-white text-sm font-medium px-5 py-2 rounded-full transition-all cursor-pointer"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
          {showHistory ? 'Create Poll' : 'View Poll history'}
        </button>
        <span className={`w-2.5 h-2.5 rounded-full ${isConnected ? 'bg-success' : 'bg-accent'}`} />
      </div>

      <ChatPopup role="teacher" name="Teacher" socket={socket} />
    </div>
  );
}