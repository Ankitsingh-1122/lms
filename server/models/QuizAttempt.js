import mongoose from 'mongoose';

const answerSchema = new mongoose.Schema(
  {
    questionId: { type: mongoose.Schema.Types.ObjectId, required: true },
    selectedOptions: [{ type: Number }],
    isCorrect: { type: Boolean, default: false },
    pointsEarned: { type: Number, default: 0 },
  },
  { _id: false }
);

const quizAttemptSchema = new mongoose.Schema(
  {
    quiz: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true, index: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    answers: [answerSchema],
    scorePercent: { type: Number, required: true },
    earnedPoints: { type: Number, default: 0 },
    totalPoints: { type: Number, default: 0 },
    passed: { type: Boolean, default: false },
    timeSpentSeconds: { type: Number, default: 0 },
  },
  { timestamps: true }
);

quizAttemptSchema.index({ student: 1, quiz: 1, createdAt: -1 });

export default mongoose.model('QuizAttempt', quizAttemptSchema);
