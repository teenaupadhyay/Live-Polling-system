import { useEffect, useState } from 'react';
import { useSocket } from '../../hooks/useSocket';
import { usePollContext } from '../../context/PollContext';
import { usePollTimer } from '../../hooks/usePollTimer';
import toast from 'react-hot-toast';
import type { Poll } from '../../types';
import ChatPopup from '../Chat/ChatPopup';

export default function StudentView() {
  const { socket, isConnected } = useSocket();
  const { state, dispatch } = usePollContext();
  const [nameInput, setNameInput] = useState('');
  const [isRegistered, setIsRegistered] = useState(false);
  const [voting, setVoting] = useState(false);
  const [questionNumber, setQuestionNumber] = useState(1);
  const [isFirstRegister, setIsFirstRegister] = useState(false);

  const { timeLeft } = usePollTimer(state.timeRemaining, !!state.activePoll?.isActive && !state.hasVoted);

  useEffect(() => {
    let sid = sessionStorage.getItem('pollSessionId');
    if (!sid) {
      sid = crypto.randomUUID();
      sessionStorage.setItem('pollSessionId', sid);
    }
    const savedName = sessionStorage.getItem('pollStudentName');
    if (savedName) {
      setNameInput(savedName);
      dispatch({ type: 'SET_STUDENT', payload: { name: savedName, sessionId: sid } });
      setIsRegistered(true);
    }
    dispatch({ type: 'SET_STUDENT', payload: { name: savedName || '', sessionId: sid } });
  }, [dispatch]);

  useEffect(() => {
    if (!socket || !isRegistered || !state.sessionId) return;
    socket.emit('student:register', { sessionId: state.sessionId, name: state.studentName });
    socket.emit('state:request', { role: 'student', sessionId: state.sessionId });
    socket.emit('participants:request');
  }, [socket, isRegistered, state.sessionId, state.studentName]);

  useEffect(() => {
    if (!socket) return;

    socket.on('poll:state', (data: { activePoll: Poll | null; timeRemaining: number; hasVoted?: boolean; isKicked?: boolean }) => {
      dispatch({ type: 'SET_ACTIVE_POLL', payload: { poll: data.activePoll, timeRemaining: data.timeRemaining } });
      if (data.hasVoted) dispatch({ type: 'SET_HAS_VOTED', payload: true });
      if (data.isKicked) dispatch({ type: 'SET_KICKED', payload: true });
    });
    socket.on('poll:new', (data: { poll: Poll; timeRemaining: number }) => {
      dispatch({ type: 'SET_ACTIVE_POLL', payload: { poll: data.poll, timeRemaining: data.timeRemaining } });
      dispatch({ type: 'SET_HAS_VOTED', payload: false });
      dispatch({ type: 'SET_SELECTED_OPTION', payload: null });
      setQuestionNumber((n) => n + 1);
    });
    socket.on('poll:update', (data: { results: Poll }) => {
      dispatch({ type: 'UPDATE_RESULTS', payload: data.results });
    });
    socket.on('poll:ended', (data: { results: Poll }) => {
      dispatch({ type: 'POLL_ENDED', payload: data.results });
    });
    socket.on('vote:success', () => {
      dispatch({ type: 'SET_HAS_VOTED', payload: true });
      setVoting(false);
      toast.success('Vote submitted!');
    });
    socket.on('vote:error', (data: { message: string }) => {
      toast.error(data.message);
      setVoting(false);
      dispatch({ type: 'SET_SELECTED_OPTION', payload: null });
    });
    socket.on('student:kicked', () => {
      dispatch({ type: 'SET_KICKED', payload: true });
      toast.error('You have been removed from the session');
    });
    socket.on('student:registered', () => {
      if (isFirstRegister) {
        toast.success(`Welcome, ${state.studentName}!`);
        setIsFirstRegister(false);
      }
    });
    socket.on('error:message', (data: { message: string }) => {
      toast.error(data.message);
    });
    socket.on('students:list', (students) => {
      dispatch({ type: 'SET_STUDENTS', payload: students });
    });

    return () => {
      socket.off('student:registered');
      socket.off('poll:state');
      socket.off('poll:new');
      socket.off('poll:update');
      socket.off('poll:ended');
      socket.off('vote:success');
      socket.off('vote:error');
      socket.off('student:kicked');
      socket.off('error:message');
      socket.off('students:list');
    };
  }, [socket, dispatch]);

  const handleRegister = () => {
    if (!nameInput.trim()) return toast.error('Enter your name');
    sessionStorage.setItem('pollStudentName', nameInput.trim());
    dispatch({ type: 'SET_STUDENT', payload: { name: nameInput.trim(), sessionId: state.sessionId } });
    setIsRegistered(true);
    setIsFirstRegister(true);
    socket?.emit('student:register', { sessionId: state.sessionId, name: nameInput.trim() });
    socket?.emit('state:request', { role: 'student', sessionId: state.sessionId });
  };

  const selectOption = (optionId: string) => {
    if (state.hasVoted || voting) return;
    dispatch({ type: 'SET_SELECTED_OPTION', payload: optionId });
  };

  const submitVote = () => {
    if (!state.selectedOption || state.hasVoted || voting || !socket) return;
    setVoting(true);
    socket.emit('poll:vote', {
      pollId: state.activePoll?._id,
      studentId: state.sessionId,
      studentName: state.studentName,
      selectedOptionId: state.selectedOption,
    });
  };

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  if (state.isKicked) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white px-4">
        <div className="inline-flex items-center gap-1.5 badge-gradient text-white text-xs font-medium px-3 py-1 rounded-full mb-4">
          <span>✦</span><span>Intervue Poll</span>
        </div>
        <h1 className="text-3xl font-bold text-accent mb-3">You've been Kicked out !</h1>
        <p className="text-muted text-sm text-center max-w-md">
          Looks like the teacher had removed you from the poll system. Please Try again sometime.
        </p>
      </div>
    );
  }

  if (!isRegistered) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center px-4">
        <div className="inline-flex items-center gap-1.5 badge-gradient text-white text-xs font-medium px-3 py-1 rounded-full mb-4">
          <span>✦</span><span>Intervue Poll</span>
        </div>
        <h1 className="text-3xl text-dark text-center mb-2">
          Let's <span className="font-bold">Get Started</span>
        </h1>
        <p className="text-muted text-center text-sm max-w-md mb-8">
          If you're a student, you'll be able to <span className="font-bold text-dark">submit your answers</span>, participate in live polls, and see how your responses compare with your classmates
        </p>
        <div className="w-full max-w-sm">
          <label className="block text-dark text-sm font-medium mb-2 text-center">Enter your Name</label>
          <input value={nameInput} onChange={(e) => setNameInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleRegister()} placeholder="Your name..."
            className="w-full px-4 py-3 bg-light-bg border border-border rounded-lg text-dark text-sm text-center focus:outline-none focus:ring-1 focus:ring-primary focus:border-transparent mb-6" />
          <div className="flex justify-center">
            <button onClick={handleRegister}
              className="px-12 py-3 btn-gradient text-white rounded-full font-semibold text-sm transition-all cursor-pointer">
              Continue
            </button>
          </div>
        </div>
      </div>
    );
  }

  const poll = state.activePoll;
  const isPollActive = poll && poll.isActive !== false && timeLeft > 0;
  const showResults = state.hasVoted || (poll && (poll.isActive === false || timeLeft === 0));

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-lg mx-auto px-6 py-10">
        {!poll ? (
          <div className="flex flex-col items-center justify-center min-h-[60vh]">
            <div className="inline-flex items-center gap-1.5 badge-gradient text-white text-xs font-medium px-3 py-1 rounded-full mb-6">
              <span>✦</span><span>Intervue Poll</span>
            </div>
            <div className="w-10 h-10 border-3 border-primary border-t-transparent rounded-full animate-spin mb-6" />
            <p className="text-dark text-lg font-medium">Wait for the teacher to ask questions..</p>
          </div>
        ) : showResults ? (
          <div>
            <div className="flex items-center gap-3 mb-4">
              <h2 className="text-lg font-bold text-dark">Question {questionNumber}</h2>
              <span className="text-accent text-sm font-medium flex items-center gap-1">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                {formatTime(timeLeft)}
              </span>
            </div>

            <div className="border border-border rounded-lg overflow-hidden mb-6">
              <div className="bg-dark text-white px-4 py-3 text-sm">{poll.question}</div>
              <div className="p-4 space-y-2">
                {poll.options.map((opt, i) => {
                  const isSelected = state.selectedOption === opt.id;
                  return (
                    <div key={opt.id} className={`flex items-center gap-2 p-1.5 rounded-lg transition-all ${isSelected ? 'border-2 border-primary bg-primary/5' : 'border-2 border-transparent'}`}>
                      <span className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center text-xs font-bold shrink-0">{i + 1}</span>
                      <div className="flex-1 h-9 bg-light-bg rounded-md overflow-hidden relative">
                        <div className="h-full bg-primary rounded-md transition-all duration-500" style={{ width: `${opt.percentage || 0}%` }} />
                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs font-medium text-white mix-blend-difference">{opt.text}</span>
                      </div>
                      <span className="text-xs font-semibold text-dark w-10 text-right">{opt.percentage || 0}%</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <p className="text-dark text-base font-semibold text-center">Wait for the teacher to ask a new question..</p>
          </div>
        ) : isPollActive ? (
          <div>
            <div className="flex items-center gap-3 mb-4">
              <h2 className="text-lg font-bold text-dark">Question {questionNumber}</h2>
              <span className="text-accent text-sm font-medium flex items-center gap-1">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                {formatTime(timeLeft)}
              </span>
            </div>

            <div className="border border-border rounded-lg overflow-hidden mb-6">
              <div className="bg-dark text-white px-4 py-3 text-sm">{poll.question}</div>
              <div className="p-3 space-y-2">
                {poll.options.map((opt, i) => (
                  <button key={opt.id} onClick={() => selectOption(opt.id)} disabled={voting}
                    className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg border transition-all cursor-pointer ${
                      state.selectedOption === opt.id ? 'border-primary bg-light-bg' : 'border-border hover:border-primary/40'
                    }`}>
                    <span className="w-6 h-6 rounded-full bg-muted text-white flex items-center justify-center text-xs font-bold shrink-0">{i + 1}</span>
                    <span className="text-dark text-sm font-medium">{opt.text}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-center">
              <button onClick={submitVote}
                disabled={!state.selectedOption || voting}
                className="px-12 py-3 btn-gradient text-white rounded-full font-semibold text-sm transition-all disabled:opacity-50 cursor-pointer">
                Submit
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <div className="fixed top-4 right-4 flex items-center gap-2">
        <span className={`w-2.5 h-2.5 rounded-full ${isConnected ? 'bg-success' : 'bg-accent'}`} />
        <span className="text-xs text-muted">Hi, {state.studentName}</span>
      </div>

      <ChatPopup role="student" name={state.studentName} socket={socket} />
    </div>
  );
}