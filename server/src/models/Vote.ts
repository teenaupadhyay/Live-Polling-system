import { Schema, model, Document, Types } from 'mongoose';

export interface IVote extends Document {
  pollId: Types.ObjectId;
  studentId: string;
  studentName: string;
  selectedOptionId: string;
  votedAt: Date;
}

const voteSchema = new Schema<IVote>({
  pollId: { type: Schema.Types.ObjectId, ref: 'Poll', required: true },
  studentId: { type: String, required: true },
  studentName: { type: String, required: true },
  selectedOptionId: { type: String, required: true },
  votedAt: { type: Date, default: Date.now },
});

// one vote per student per poll
voteSchema.index({ pollId: 1, studentId: 1 }, { unique: true });

export default model<IVote>('Vote', voteSchema);