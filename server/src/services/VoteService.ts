import Vote, { IVote } from '../models/Vote';
import Poll from '../models/Poll';

// keeps track of who already voted so we don't hit the DB on every check
const votedMap = new Map<string, Set<string>>();

class VoteService {
  async submitVote(data: {
    pollId: string;
    studentId: string;
    studentName: string;
    selectedOptionId: string;
  }): Promise<IVote> {
    // check memory first before going to DB
    const pollVoters = votedMap.get(data.pollId);
    if (pollVoters?.has(data.studentId)) {
      throw new Error('You have already voted on this poll');
    }

    const poll = await Poll.findById(data.pollId);
    if (!poll || !poll.isActive) {
      throw new Error('Poll is no longer active');
    }

    const elapsed = (Date.now() - new Date(poll.startedAt).getTime()) / 1000;
    if (elapsed > poll.timerDuration) {
      throw new Error('Time is up for this poll');
    }

    const validOption = poll.options.find((o) => o.id === data.selectedOptionId);
    if (!validOption) {
      throw new Error('That option doesn\'t exist');
    }

    try {
      const vote = new Vote({
        pollId: data.pollId,
        studentId: data.studentId,
        studentName: data.studentName,
        selectedOptionId: data.selectedOptionId,
      });

      const saved = await vote.save();

      if (!votedMap.has(data.pollId)) {
        votedMap.set(data.pollId, new Set());
      }
      votedMap.get(data.pollId)!.add(data.studentId);

      return saved;
    } catch (err: any) {
      // 11000 is mongo's duplicate key error code
      if (err.code === 11000) {
        throw new Error('You have already voted on this poll');
      }
      throw err;
    }
  }

  async getVotesForPoll(pollId: string) {
    return Vote.find({ pollId }).lean();
  }

  async hasVoted(pollId: string, studentId: string): Promise<boolean> {
    if (votedMap.get(pollId)?.has(studentId)) return true;
    const vote = await Vote.findOne({ pollId, studentId });
    return !!vote;
  }

  clearPollCache(pollId: string) {
    votedMap.delete(pollId);
  }

  // loads existing votes into memory (useful on server restart or new poll)
  async loadExistingVotes(pollId: string) {
    const votes = await Vote.find({ pollId }).lean();
    const set = new Set<string>();
    votes.forEach((v) => set.add(v.studentId));
    votedMap.set(pollId, set);
  }
}

export default new VoteService();