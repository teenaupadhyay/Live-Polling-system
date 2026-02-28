import { Server, Socket } from 'socket.io';
import PollService from '../services/PollService';
import VoteService from '../services/VoteService';
import StudentService from '../services/StudentService';

const pollTimers = new Map<string, NodeJS.Timeout>(); // active poll timers
const connectedStudents = new Map<string, { socketId: string; name: string; sessionId: string }>();

export function getConnectedStudentCount(): number {
  return connectedStudents.size;
}

export default function registerPollHandlers(io: Server) {
  io.on('connection', (socket: Socket) => {
    console.log(`Client connected: ${socket.id}`);

    socket.on('state:request', async (payload: { role: string; sessionId?: string }) => {
      try {
        const activePoll = await PollService.getActivePoll();

        if (!activePoll) {
          socket.emit('poll:state', { activePoll: null, results: null, timeRemaining: 0 });
          return;
        }

        const timeRemaining = PollService.getTimeRemaining(activePoll);
        const results = await PollService.getPollResults(activePoll._id.toString());

        let hasVoted = false;
        if (payload.sessionId) {
          hasVoted = await VoteService.hasVoted(activePoll._id.toString(), payload.sessionId);
        }

        let isKicked = false;
        if (payload.sessionId) {
          isKicked = await StudentService.isKicked(payload.sessionId);
        }

        socket.emit('poll:state', {
          activePoll: results,
          timeRemaining,
          hasVoted,
          isKicked,
        });
      } catch (err) {
        console.error('state:request error', err);
        socket.emit('error:message', { message: 'Could not load current state' });
      }
    });

    socket.on('student:register', async (payload: { sessionId: string; name: string }) => {
      try {
        const student = await StudentService.register(payload.sessionId, payload.name);

        connectedStudents.set(payload.sessionId, {
          socketId: socket.id,
          name: payload.name,
          sessionId: payload.sessionId,
        });

        socket.join(`student:${payload.sessionId}`);

        const allStudents = await StudentService.getAllActive();
        io.emit('students:list', allStudents);

        socket.emit('student:registered', { student });
      } catch (err) {
        console.error('student:register error', err);
        socket.emit('error:message', { message: 'Registration failed, try again' });
      }
    });

    socket.on('poll:create', async (payload: {
      question: string;
      options: { id: string; text: string; isCorrect: boolean }[];
      timerDuration: number;
    }) => {
      try {
        console.log('Creating poll:', payload.question);
        const poll = await PollService.createPoll(payload);
        const pollId = poll._id.toString();
        const results = await PollService.getPollResults(pollId);

        await VoteService.loadExistingVotes(pollId);

        io.emit('poll:new', {
          poll: results,
          timeRemaining: payload.timerDuration,
        });

        // auto-end the poll when time runs out
        const timer = setTimeout(async () => {
          try {
            await PollService.endPoll(pollId);
            const finalResults = await PollService.getPollResults(pollId);
            io.emit('poll:ended', { pollId, results: finalResults });
            VoteService.clearPollCache(pollId);
            pollTimers.delete(pollId);
          } catch (err) {
            console.error('Timer end error:', err);
          }
        }, payload.timerDuration * 1000);

        pollTimers.set(pollId, timer);
      } catch (err: any) {
        console.error('poll:create error', err);
        socket.emit('error:message', { message: err.message || 'Failed to create poll' });
      }
    });

    socket.on('poll:vote', async (payload: {
      pollId: string;
      studentId: string;
      studentName: string;
      selectedOptionId: string;
    }) => {
      try {
        console.log('Vote from', payload.studentName, 'on poll', payload.pollId);
        await VoteService.submitVote(payload);

        const results = await PollService.getPollResults(payload.pollId);
        io.emit('poll:update', { pollId: payload.pollId, results });

        socket.emit('vote:success', { pollId: payload.pollId });
      } catch (err: any) {
        console.error('poll:vote error', err);
        socket.emit('vote:error', { message: err.message || 'Vote failed' });
      }
    });

    socket.on('student:kick', async (payload: { sessionId: string }) => {
      try {
        await StudentService.kickStudent(payload.sessionId);

        io.to(`student:${payload.sessionId}`).emit('student:kicked');

        const allStudents = await StudentService.getAllActive();
        io.emit('students:list', allStudents);
        connectedStudents.delete(payload.sessionId);
      } catch (err) {
        console.error('student:kick error', err);
        socket.emit('error:message', { message: 'Could not remove student' });
      }
    });

    socket.on('chat:send', (payload: { from: string; text: string; role: string }) => {
      io.emit('chat:message', {
        from: payload.from,
        text: payload.text,
        role: payload.role,
        timestamp: new Date().toISOString(),
      });
    });

    socket.on('participants:request', async () => {
      try {
        const allStudents = await StudentService.getAllActive();
        socket.emit('students:list', allStudents);
      } catch (err) {
        console.error('participants:request error', err);
      }
    });

    socket.on('disconnect', () => {
      for (const [sessionId, data] of connectedStudents.entries()) {
        if (data.socketId === socket.id) {
          connectedStudents.delete(sessionId);
          break;
        }
      }
      console.log(`Client disconnected: ${socket.id}`);
    });
  });

  // resume any active poll timer on startup
  (async () => {
    try {
      const activePoll = await PollService.getActivePoll();
      if (activePoll) {
        const pollId = activePoll._id.toString();
        const remaining = PollService.getTimeRemaining(activePoll);
        await VoteService.loadExistingVotes(pollId);

        if (remaining > 0) {
          const timer = setTimeout(async () => {
            try {
              await PollService.endPoll(pollId);
              const finalResults = await PollService.getPollResults(pollId);
              io.emit('poll:ended', { pollId, results: finalResults });
              VoteService.clearPollCache(pollId);
            } catch (err) {
              console.error('Startup timer error:', err);
            }
          }, remaining * 1000);

          pollTimers.set(pollId, timer);
        } else {
          await PollService.endPoll(pollId);
        }
      }
    } catch (err) {
      console.error('Startup poll check failed:', err);
    }
  })();
}