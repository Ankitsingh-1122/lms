import mongoose from 'mongoose';

const submissionSchema = new mongoose.Schema(
  {
    assignment: { type: mongoose.Schema.Types.ObjectId, ref: 'Assignment', required: true, index: true },
    course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    textContent: { type: String, default: '' },
    linkUrl: { type: String, default: '' },
    fileUrl: { type: String, default: '' },
    fileName: { type: String, default: '' },
    status: { type: String, enum: ['submitted', 'graded', 'resubmit'], default: 'submitted', index: true },
    score: { type: Number },
    feedback: { type: String, default: '' },
    rubricScores: [{ criterion: String, score: Number }],
    gradedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    gradedAt: { type: Date },
  },
  { timestamps: true }
);

submissionSchema.index({ assignment: 1, student: 1 });

export default mongoose.model('Submission', submissionSchema);
