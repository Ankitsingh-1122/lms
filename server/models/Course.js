import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    subtitle: { type: String, default: '', maxlength: 260 },
    description: { type: String, required: true },
    thumbnail: { type: String, default: '' },
    previewVideoUrl: { type: String, default: '' },
    category: { type: String, required: true, index: true },
    level: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced', 'All Levels'],
      default: 'Beginner',
      index: true,
    },
    language: { type: String, default: 'English' },
    price: { type: Number, default: 0, min: 0 },
    discountPrice: { type: Number, min: 0 },
    isFree: { type: Boolean, default: false, index: true },
    instructor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: {
      type: String,
      enum: ['draft', 'pending', 'published', 'rejected'],
      default: 'draft',
      index: true,
    },
    moderationFeedback: { type: String, default: '' },
    isFeatured: { type: Boolean, default: false, index: true },
    requirements: [{ type: String }],
    outcomes: [{ type: String }],
    tags: [{ type: String, index: true }],
    totalDuration: { type: Number, default: 0 }, // seconds
    totalLessons: { type: Number, default: 0 },
    averageRating: { type: Number, default: 0, index: true },
    ratingsCount: { type: Number, default: 0 },
    enrolledCount: { type: Number, default: 0, index: true },
  },
  { timestamps: true }
);

courseSchema.index({ title: 'text', subtitle: 'text', description: 'text', tags: 'text' });

export default mongoose.model('Course', courseSchema);
