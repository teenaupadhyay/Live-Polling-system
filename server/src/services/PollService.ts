import Poll, { IPoll } from '../models/Poll';
import Vote from '../models/Vote';
import { getConnectedStudentCount } from '../socket/PollSocketHandler';

class PollService {
  async createPoll(data: {
    question: string;
    options: { id: string; text: string; isCorrect: boolean }[];
    timerDuration: number;
  }): Promise<IPoll> {
    const active = await Poll.findOne({ isActive: true });
    if (active) {
      throw new Error('There is already an active poll. Wait for it to end.');
    }

    const poll = new Poll({
      question: data.question,
      options: data.options,
      timerDuration: data.timerDuration,
      startedAt: new Date(),
      isActive: true,
    });

    return poll.save();
  }

  async getActivePoll(): Promise<IPoll | null> {
    return Poll.findOne({ isActive: true });
  }

  async endPoll(pollId: string): Promise<IPoll | null> {
    return Poll.findOneAndUpdate(
      { _id: pollId, isActive: true },
      { isActive: false, endedAt: new Date() },
      { new: true }
    );
  }

  async getPollHistory(): Promise<any[]> {
    const polls = await Poll.find({ isActive: false })
      .sort({ createdAt: -1 })
      .lean();

    const results = await Promise.all(
      polls.map(async (poll) => {
        const votes = await Vote.find({ pollId: poll._id }).lean();
        const totalVotes = votes.length;

        const optionResults = poll.options.map((opt) => {
          const count = votes.filter((v) => v.selectedOptionId === opt.id).length;
          return {
            ...opt,
            votes: count,
            percentage: totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0,
          };
        });

        return {
          _id: poll._id,
          question: poll.question,
          options: optionResults,
          timerDuration: poll.timerDuration,
          createdAt: poll.createdAt,
          totalVotes,
        };
      })
    );

    return results;
  }

  async getPollResults(pollId: string) {
    const poll = await Poll.findById(pollId).lean();
    if (!poll) return null;

    const votes = await Vote.find({ pollId: poll._id }).lean();
    const totalVotes = votes.length;

    const optionResults = poll.options.map((opt) => {
      const count = votes.filter((v) => v.selectedOptionId === opt.id).length;
      return {
        ...opt,
        votes: count,
        percentage: totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0,
      };
    });

    return {
      _id: poll._id,
      question: poll.question,
      options: optionResults,
      timerDuration: poll.timerDuration,
      startedAt: poll.startedAt,
      endedAt: poll.endedAt,
      isActive: poll.isActive,
      totalVotes,
    };
  }

  getTimeRemaining(poll: IPoll): number {
    const elapsed = (Date.now() - new Date(poll.startedAt).getTime()) / 1000;
    return Math.max(0, Math.floor(poll.timerDuration - elapsed));
  }

  async canCreateNewPoll(): Promise<{ allowed: boolean; reason?: string }> {
    const active = await Poll.findOne({ isActive: true });
    if (!active) {
      return { allowed: true };
    }

    const activeStudents = getConnectedStudentCount();
    if (activeStudents === 0) {
      const remaining = this.getTimeRemaining(active);
      if (remaining <= 0) {
        return { allowed: true };
      }
      return { allowed: false, reason: 'A poll is currently active' };
    }

    const voteCount = await Vote.countDocuments({ pollId: active._id });
    if (voteCount >= activeStudents) {
      await this.endPoll(active._id.toString());
      return { allowed: true };
    }

    const remaining = this.getTimeRemaining(active);
    if (remaining <= 0) {
      await this.endPoll(active._id.toString());
      return { allowed: true };
    }

    return { allowed: false, reason: 'Not all students have answered the current question yet' };
  }
}

export default new PollService();