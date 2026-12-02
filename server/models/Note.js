import mongoose from 'mongoose';

const noteSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    lesson: { type: mongoose.Schema.Types.ObjectId, ref: 'Lesson', required: true, index: true },
    timestampSeconds: { type: Number, default: 0 },
    content: { type: String, required: true, trim: true },
    isBookmark: { type: Boolean, default: false },
  },
  { timestamps: true }
);

noteSchema.index({ student: 1, lesson: 1, timestampSeconds: 1 });

export default mongoose.model('Note', noteSchema);
