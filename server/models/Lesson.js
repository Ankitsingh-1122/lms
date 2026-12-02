import mongoose from 'mongoose';

const resourceSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    url: { type: String, required: true },
    fileType: { type: String, default: 'pdf' },
  },
  { _id: false }
);

const lessonSchema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    section: { type: mongoose.Schema.Types.ObjectId, ref: 'Section', required: true, index: true },
    title: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['video', 'article', 'pdf', 'quiz', 'assignment'],
      default: 'video',
    },
    description: { type: String, default: '' },
    content: { type: String, default: '' }, // Markdown / transcript / article body
    videoUrl: { type: String, default: '' },
    pdfUrl: { type: String, default: '' },
    resources: [resourceSchema],
    duration: { type: Number, default: 300 }, // seconds
    order: { type: Number, required: true, default: 0 },
    isFreePreview: { type: Boolean, default: false },
    quiz: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz' },
    assignment: { type: mongoose.Schema.Types.ObjectId, ref: 'Assignment' },
  },
  { timestamps: true }
);

lessonSchema.index({ section: 1, order: 1 });
lessonSchema.index({ course: 1, order: 1 });

export default mongoose.model('Lesson', lessonSchema);
