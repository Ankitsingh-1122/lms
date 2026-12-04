import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ApiError, asyncHandler } from '../middlewares/errorHandler.js';
import { clearAuthCookies, hashToken, setAuthCookies, signAccessToken, signRefreshToken } from '../utils/token.js';
import { sendEmail } from '../services/emailService.js';
import { logAudit } from '../utils/audit.js';

function sanitizeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar,
    headline: user.headline,
    bio: user.bio,
    xp: user.xp,
    level: user.level,
    badges: user.badges,
    streakDays: user.streakDays,
    longestStreak: user.longestStreak,
    dailyGoalMinutes: user.dailyGoalMinutes,
    todayMinutes: user.todayMinutes,
    activityHeatmap: user.activityHeatmap,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;
  const exists = await User.findOne({ email: email.toLowerCase() });
  if (exists) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  // Only allow student, instructor, or demo admin signup
  const assignedRole = ['student', 'instructor', 'admin'].includes(role) ? role : 'student';

  const user = await User.create({
    name,
    email,
    password,
    role: assignedRole,
    avatar: `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(name)}`,
  });

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  setAuthCookies(res, accessToken, refreshToken);
  await logAudit({
    actor: user,
    action: 'USER_REGISTERED',
    targetType: 'User',
    targetId: user._id,
    details: `Registered as ${assignedRole}`,
    req,
  });

  res.status(201).json({
    success: true,
    accessToken,
    refreshToken,
    user: sanitizeUser(user),
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password +refreshTokenHash');
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been suspended. Contact support.');
  }

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  setAuthCookies(res, accessToken, refreshToken);

  res.json({
    success: true,
    accessToken,
    refreshToken,
    user: sanitizeUser(user),
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken || req.body?.refreshToken;
  if (!token) {
    throw new ApiError(401, 'Refresh token missing');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET || 'smartlms_dev_refresh_secret_change_in_production_2026');
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const user = await User.findById(decoded.id).select('+refreshTokenHash');
  if (!user || user.refreshTokenHash !== hashToken(token)) {
    throw new ApiError(401, 'Refresh token revoked');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'Account suspended');
  }

  const newAccessToken = signAccessToken(user);
  const newRefreshToken = signRefreshToken(user);
  user.refreshTokenHash = hashToken(newRefreshToken);
  await user.save();

  setAuthCookies(res, newAccessToken, newRefreshToken);

  res.json({
    success: true,
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
    user: sanitizeUser(user),
  });
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken || req.body?.refreshToken;
  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET || 'smartlms_dev_refresh_secret_change_in_production_2026');
      await User.findByIdAndUpdate(decoded.id, { $unset: { refreshTokenHash: 1 } });
    } catch {
      // ignore expired token on logout
    }
  }
  clearAuthCookies(res);
  res.json({ success: true, message: 'Logged out successfully' });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: sanitizeUser(req.user) });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const allowed = ['name', 'headline', 'bio', 'avatar', 'dailyGoalMinutes'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      req.user[key] = req.body[key];
    }
  }
  await req.user.save();
  res.json({ success: true, user: sanitizeUser(req.user) });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    return res.json({
      success: true,
      message: 'If that email exists, a reset link has been generated.',
    });
  }

  const rawToken = crypto.randomBytes(24).toString('hex');
  user.resetPasswordToken = hashToken(rawToken);
  user.resetPasswordExpires = new Date(Date.now() + 30 * 60 * 1000);
  await user.save();

  const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password?token=${rawToken}`;
  await sendEmail({
    to: user.email,
    subject: 'SmartLMS Password Reset',
    text: `Reset your password using this link: ${resetUrl}`,
    html: `<p>Click <a href="${resetUrl}">here</a> to reset your SmartLMS password. Valid for 30 minutes.</p>`,
  });

  res.json({
    success: true,
    message: 'Password reset link generated.',
    demoResetToken: process.env.NODE_ENV !== 'production' ? rawToken : undefined,
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const hashed = hashToken(token);
  const user = await User.findOne({
    resetPasswordToken: hashed,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+password');

  if (!user) {
    throw new ApiError(400, 'Reset token is invalid or expired');
  }

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  res.json({ success: true, message: 'Password reset successful. You can now sign in.' });
});
