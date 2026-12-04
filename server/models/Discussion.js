import mongoose from 'mongoose';

const replySchema = new mongoose.Schema(
  {
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  authorName: { type: String, default: 'Guest Learner', trim: true },
  content: { type: String, required: true, trim: true },
    isInstructorAnswer: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const discussionSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    lesson: { type: mongoose.Schema.Types.ObjectId, ref: 'Lesson', required: true, index: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    authorName: { type: String, default: 'Guest Learner', trim: true },
    title: { type: String, default: 'Course Comment', trim: true },
    content: { type: String, required: true, trim: true },
    upvotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    isResolved: { type: Boolean, default: false },
    replies: [replySchema],
  },
  { timestamps: true }
);

discussionSchema.index({ lesson: 1, createdAt: -1 });

export default mongoose.model('Discussion', discussionSchema);
