import { Request, Response } from 'express';
import PollService from '../services/PollService';
import VoteService from '../services/VoteService';

class PollController {
  async getActivePoll(req: Request, res: Response) {
    try {
      const poll = await PollService.getActivePoll();
      if (!poll) {
        return res.json({ poll: null });
      }

      const results = await PollService.getPollResults(poll._id.toString());
      const timeRemaining = PollService.getTimeRemaining(poll);

      res.json({ poll: results, timeRemaining });
    } catch (err) {
      console.error('getActivePoll error:', err);
      res.status(500).json({ error: 'Failed to fetch active poll' });
    }
  }

  async getPollHistory(req: Request, res: Response) {
    try {
      const history = await PollService.getPollHistory();
      res.json({ polls: history });
    } catch (err) {
      console.error('getPollHistory error:', err);
      res.status(500).json({ error: 'Failed to fetch poll history' });
    }
  }

  async getPollById(req: Request, res: Response) {
    try {
      const results = await PollService.getPollResults(req.params.id as string);
      if (!results) {
        return res.status(404).json({ error: 'Poll not found' });
      }
      res.json({ poll: results });
    } catch (err) {
      console.error('getPollById error:', err);
      res.status(500).json({ error: 'Failed to fetch poll' });
    }
  }

  async canCreate(req: Request, res: Response) {
    try {
      const result = await PollService.canCreateNewPoll();
      res.json(result);
    } catch (err) {
      console.error('canCreate error:', err);
      res.status(500).json({ allowed: true }); // fail open so teacher can still try
    }
  }

  async submitVote(req: Request, res: Response) {
    try {
      const { studentId, studentName, selectedOptionId } = req.body;
      const pollId = req.params.id as string;

      await VoteService.submitVote({ pollId, studentId, studentName, selectedOptionId });

      const results = await PollService.getPollResults(pollId as string);
      res.json({ success: true, results });
    } catch (err: any) {
      console.error('submitVote error:', err);
      res.status(400).json({ error: err.message || 'Vote failed' });
    }
  }
}

export default new PollController();