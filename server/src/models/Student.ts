import { Schema, model, Document } from 'mongoose';

export interface IStudent extends Document {
  sessionId: string;
  name: string;
  isKicked: boolean;
  joinedAt: Date;
}

const studentSchema = new Schema<IStudent>({
  sessionId: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  isKicked: { type: Boolean, default: false },
  joinedAt: { type: Date, default: Date.now },
});

export default model<IStudent>('Student', studentSchema);