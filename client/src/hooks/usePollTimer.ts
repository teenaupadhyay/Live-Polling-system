import { useState, useEffect, useRef } from 'react';

export function usePollTimer(serverTimeRemaining: number, isActive: boolean) {
  const [timeLeft, setTimeLeft] = useState(serverTimeRemaining);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // sync with server whenever we get a new value
  useEffect(() => {
    setTimeLeft(serverTimeRemaining);
  }, [serverTimeRemaining]);

  useEffect(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);

    if (isActive && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            if (intervalRef.current) clearInterval(intervalRef.current);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isActive, timeLeft > 0]);

  const percentage = serverTimeRemaining > 0 ? (timeLeft / serverTimeRemaining) * 100 : 0;

  return { timeLeft, percentage };
}