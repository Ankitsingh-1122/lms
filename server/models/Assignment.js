import mongoose from 'mongoose';

const rubricItemSchema = new mongoose.Schema(
  {
    criterion: { type: String, required: true },
    maxPoints: { type: Number, default: 25 },
    description: { type: String, default: '' },
  },
  { _id: false }
);

const assignmentSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    lesson: { type: mongoose.Schema.Types.ObjectId, ref: 'Lesson' },
    title: { type: String, required: true },
    instructions: { type: String, required: true },
    maxScore: { type: Number, default: 100 },
    dueDate: { type: Date },
    rubric: [rubricItemSchema],
  },
  { timestamps: true }
);

export default mongoose.model('Assignment', assignmentSchema);
