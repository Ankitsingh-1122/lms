import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const badgeSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    description: String,
    icon: String,
    earnedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const activityDaySchema = new mongoose.Schema(
  {
    date: { type: String, required: true }, // YYYY-MM-DD
    minutes: { type: Number, default: 0 },
    lessonsCompleted: { type: Number, default: 0 },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: ['student', 'instructor', 'admin'], default: 'student', index: true },
    avatar: { type: String, default: '' },
    headline: { type: String, default: '' },
    bio: { type: String, default: '' },
    xp: { type: Number, default: 0, index: true },
    level: { type: Number, default: 1 },
    badges: [badgeSchema],
    streakDays: { type: Number, default: 0 },
    longestStreak: { type: Number, default: 0 },
    lastActiveDate: { type: String, default: '' },
    dailyGoalMinutes: { type: Number, default: 30 },
    todayMinutes: { type: Number, default: 0 },
    activityHeatmap: [activityDaySchema],
    isActive: { type: Boolean, default: true, index: true },
    refreshTokenHash: { type: String, select: false },
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
  },
  { timestamps: true }
);

userSchema.index({ name: 'text', headline: 'text' });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.addXP = function (amount) {
  this.xp = Math.max(0, (this.xp || 0) + amount);
  this.level = Math.floor(this.xp / 250) + 1;
};

export default mongoose.model('User', userSchema);
