import Student, { IStudent } from '../models/Student';

class StudentService {
  async register(sessionId: string, name: string): Promise<IStudent> {
    const student = await Student.findOneAndUpdate(
      { sessionId },
      { $set: { name, isKicked: false } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    return student;
  }

  async getBySessionId(sessionId: string): Promise<IStudent | null> {
    return Student.findOne({ sessionId });
  }

  async kickStudent(sessionId: string): Promise<IStudent | null> {
    return Student.findOneAndUpdate(
      { sessionId },
      { isKicked: true },
      { new: true }
    );
  }

  async isKicked(sessionId: string): Promise<boolean> {
    const student = await Student.findOne({ sessionId });
    return student?.isKicked ?? false;
  }

  async getAllActive() {
    return Student.find({ isKicked: false }).sort({ joinedAt: -1 }).lean();
  }
}

export default new StudentService();