import { Schema, model, Document } from 'mongoose';

export interface IPollOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

export interface IPoll extends Document {
  question: string;
  options: IPollOption[];
  timerDuration: number;
  startedAt: Date;
  endedAt: Date | null;
  isActive: boolean;
  createdAt: Date;
}

const pollOptionSchema = new Schema<IPollOption>({
  id: { type: String, required: true },
  text: { type: String, required: true },
  isCorrect: { type: Boolean, default: false },
}, { _id: false });

const pollSchema = new Schema<IPoll>({
  question: { type: String, required: true, maxlength: 100 },
  options: { type: [pollOptionSchema], required: true },
  timerDuration: { type: Number, required: true, default: 60 },
  startedAt: { type: Date, default: Date.now },
  endedAt: { type: Date, default: null },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

export default model<IPoll>('Poll', pollSchema);