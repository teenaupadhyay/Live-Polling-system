import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePollContext } from '../context/PollContext';

export default function Landing() {
  const navigate = useNavigate();
  const { dispatch } = usePollContext();
  const [selectedRole, setSelectedRole] = useState<'student' | 'teacher' | null>(null);

  const handleContinue = () => {
    if (!selectedRole) return;
    dispatch({ type: 'SET_ROLE', payload: selectedRole });
    navigate(`/${selectedRole}`);
  };

  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center px-4">
      <div className="inline-flex items-center gap-1.5 badge-gradient text-white text-sm font-medium px-4 py-1.5 rounded-full mb-6">
        <span>✦</span>
        <span>Intervue Poll</span>
      </div>

      <h1 className="text-3xl text-dark text-center mb-2">
        Welcome to the <span className="font-bold">Live Polling System</span>
      </h1>

      <p className="text-muted text-center text-sm max-w-md mb-10">
        Please select the role that best describes you to begin using the live polling system
      </p>

      <div className="flex gap-5 mb-8">
        <button
          onClick={() => setSelectedRole('student')}
          className={`w-56 p-5 rounded-lg border-2 text-left transition-all cursor-pointer ${
            selectedRole === 'student'
              ? 'border-primary bg-white shadow-md'
              : 'border-border bg-white hover:border-primary/50'
          }`}
        >
          <h3 className="text-dark font-semibold text-base mb-1.5">I'm a Student</h3>
          <p className="text-muted text-xs leading-relaxed">
           Vote to any of the poll and see the results after the poll ends.
          </p>
        </button>

        <button
          onClick={() => setSelectedRole('teacher')}
          className={`w-56 p-5 rounded-lg border-2 text-left transition-all cursor-pointer ${
            selectedRole === 'teacher'
              ? 'border-primary bg-white shadow-md'
              : 'border-border bg-white hover:border-primary/50'
          }`}
        >
          <h3 className="text-dark font-semibold text-base mb-1.5">I'm a Teacher</h3>
          <p className="text-muted text-xs leading-relaxed">
            Submit answers and view live poll results in real-time.
          </p>
        </button>
      </div>

      <button
        onClick={handleContinue}
        disabled={!selectedRole}
        className={`px-12 py-3 rounded-full text-white font-semibold text-sm transition-all cursor-pointer ${
          selectedRole
            ? 'btn-gradient shadow-md'
            : 'bg-primary/50 cursor-not-allowed'
        }`}
      >
        Continue
      </button>
    </div>
  );
}