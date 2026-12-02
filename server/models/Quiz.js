import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema(
  {
    questionText: { type: String, required: true },
    type: { type: String, enum: ['single', 'multi'], default: 'single' },
    options: [{ type: String, required: true }],
    correctAnswers: [{ type: Number, required: true }], // array of option indexes
    explanation: { type: String, default: '' },
    points: { type: Number, default: 10 },
  },
  { _id: true }
);

const quizSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    lesson: { type: mongoose.Schema.Types.ObjectId, ref: 'Lesson' },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    timeLimitMinutes: { type: Number, default: 10 },
    passingScore: { type: Number, default: 70 }, // percentage
    isFinalExam: { type: Boolean, default: false },
    questions: [questionSchema],
  },
  { timestamps: true }
);

export default mongoose.model('Quiz', quizSchema);
