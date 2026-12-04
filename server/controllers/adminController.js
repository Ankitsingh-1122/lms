import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import User from '../models/User.js';
import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import Order from '../models/Order.js';
import Certificate from '../models/Certificate.js';
import Category from '../models/Category.js';
import Coupon from '../models/Coupon.js';
import AuditLog from '../models/AuditLog.js';
import { ApiError, asyncHandler } from '../middlewares/errorHandler.js';
import { logAudit, notifyUser } from '../utils/audit.js';

function runPythonCharts(payload) {
  return new Promise((resolve, reject) => {
    const cwd = process.cwd();
    // Cross-platform: venv layout differs (bin/ on Linux/macOS, Scripts/ on Windows),
    // fall back to system python if no venv exists.
    const pythonCandidates = [
      path.resolve(cwd, '.venv', 'bin', 'python'),
      path.resolve(cwd, '.venv', 'bin', 'python3'),
      path.resolve(cwd, '.venv', 'Scripts', 'python.exe'),
      path.resolve(cwd, '.venv', 'Scripts', 'python3.exe'),
      'python',
      'python3',
      'py',
    ];
    const pythonCmd = pythonCandidates.find((c) => (path.isAbsolute(c) ? fs.existsSync(c) : true)) || 'python';
    const scriptPath = path.resolve(cwd, 'services', 'adminCharts.py');

    const proc = spawn(pythonCmd, [scriptPath]);
    let stdout = '';
    let stderr = '';

    proc.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });
    proc.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });
    proc.on('error', (err) => reject(err));
    proc.on('close', (code) => {
      if (code !== 0) {
        return reject(new Error(stderr || `Chart generator exited with code ${code}`));
      }
      try {
        resolve(JSON.parse(stdout));
      } catch (err) {
        reject(err);
      }
    });

    proc.stdin.write(JSON.stringify(payload));
    proc.stdin.end();
  });
}

export const getAdminCharts = asyncHandler(async (req, res) => {
  const theme = req.query.theme === 'light' ? 'light' : 'dark';

  const [users, courses, enrollments, orders] = await Promise.all([
    User.find().select('role'),
    Course.find().select('title category enrolledCount isFree price'),
    Enrollment.find().select('completionPercent createdAt'),
    Order.find({ status: 'paid' }).select('finalAmount createdAt'),
  ]);

  // 1. Category distribution
  const catMap = new Map();
  for (const c of courses) {
    const prev = catMap.get(c.category) || { category: c.category, courses: 0, enrollments: 0 };
    prev.courses += 1;
    prev.enrollments += c.enrolledCount || 0;
    catMap.set(c.category, prev);
  }

  // 2. Top courses ranking
  const topCourses = [...courses]
    .sort((a, b) => (b.enrolledCount || 0) - (a.enrolledCount || 0))
    .slice(0, 10)
    .map((c) => ({
      title: c.title.length > 26 ? `${c.title.slice(0, 24)}…` : c.title,
      enrolledCount: c.enrolledCount || 0,
      pricing: c.isFree ? 'Free (₹0)' : `Paid (₹${c.price || 50})`,
    }));

  // 3. Monthly revenue & enrollment trends (last 6 months)
  const monthlyMap = new Map();
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const key = d.toLocaleString('en-US', { month: 'short' });
    monthlyMap.set(key, { month: key, revenue: 0, enrollments: 0 });
  }
  for (const ord of orders) {
    const key = new Date(ord.createdAt).toLocaleString('en-US', { month: 'short' });
    if (monthlyMap.has(key)) monthlyMap.get(key).revenue += ord.finalAmount || 0;
  }
  for (const enr of enrollments) {
    const key = new Date(enr.createdAt).toLocaleString('en-US', { month: 'short' });
    if (monthlyMap.has(key)) monthlyMap.get(key).enrollments += 1;
  }

  // 4. Role breakdown & completion percentages
  const roleBreakdown = { Students: 0, Instructors: 0, Admins: 0 };
  for (const u of users) {
    if (u.role === 'admin') roleBreakdown.Admins += 1;
    else if (u.role === 'instructor') roleBreakdown.Instructors += 1;
    else roleBreakdown.Students += 1;
  }

  const completionScores = enrollments.map((e) => Number(e.completionPercent || 0));

  const generated = await runPythonCharts({
    theme,
    categoryDistribution: Array.from(catMap.values()),
    topCourses,
    monthlyTrends: Array.from(monthlyMap.values()),
    roleBreakdown,
    completionScores,
  });

  res.json({
    success: true,
    engine: 'python-seaborn-matplotlib',
    charts: generated.charts,
  });
});

export const getAdminOverview = asyncHandler(async (_req, res) => {
  const [totalUsers, activeLearners, totalCourses, pendingCourses, totalEnrollments, certificatesCount, orders, coursesByCategory] =
    await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'student', isActive: true }),
      Course.countDocuments(),
      Course.countDocuments({ status: 'pending' }),
      Enrollment.countDocuments(),
      Certificate.countDocuments(),
      Order.find({ status: 'paid' }),
      Course.aggregate([
        { $group: { _id: '$category', count: { $sum: 1 }, enrolled: { $sum: '$enrolledCount' } } },
      ]),
    ]);

  const totalRevenue = orders.reduce((s, o) => s + (o.finalAmount || 0), 0);

  res.json({
    success: true,
    kpis: {
      totalUsers,
      activeLearners,
      totalCourses,
      pendingCourses,
      totalEnrollments,
      certificatesCount,
      totalRevenue,
    },
    categoryDistribution: coursesByCategory.map((c) => ({
      category: c._id,
      courses: c.count,
      enrollments: c.enrolled,
    })),
  });
});

export const getAdminCourses = asyncHandler(async (req, res) => {
  const filter = req.query.status && req.query.status !== 'all' ? { status: req.query.status } : {};
  const courses = await Course.find(filter)
    .populate('instructor', 'name email avatar')
    .sort('-createdAt');
  res.json({ success: true, courses });
});

export const moderateCourse = asyncHandler(async (req, res) => {
  const { status, isFeatured, moderationFeedback = '' } = req.body;
  const course = await Course.findById(req.params.id);
  if (!course) throw new ApiError(404, 'Course not found');

  if (status) course.status = status;
  if (isFeatured !== undefined) course.isFeatured = isFeatured;
  course.moderationFeedback = moderationFeedback;
  await course.save();

  await notifyUser({
    recipientId: course.instructor,
    senderId: req.user._id,
    type: 'course_moderation',
    title: `Course ${course.status.toUpperCase()}: ${course.title}`,
    message: moderationFeedback || `Your course status was updated to ${course.status}.`,
    link: '/dashboard/instructor',
  });

  await logAudit({
    actor: req.user,
    action: `COURSE_${course.status.toUpperCase()}`,
    targetType: 'Course',
    targetId: course._id,
    details: `${course.title} (${moderationFeedback || 'moderated'})`,
    req,
  });

  res.json({ success: true, course });
});

export const getAdminUsers = asyncHandler(async (req, res) => {
  const { search, role } = req.query;
  const query = {};
  if (role && role !== 'all') query.role = role;
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }
  const users = await User.find(query).sort('-createdAt').limit(100);
  res.json({ success: true, users });
});

export const updateAdminUser = asyncHandler(async (req, res) => {
  const { role, isActive } = req.body;
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');

  if (role) user.role = role;
  if (isActive !== undefined) user.isActive = isActive;
  await user.save();

  await logAudit({
    actor: req.user,
    action: 'USER_UPDATED',
    targetType: 'User',
    targetId: user._id,
    details: `Updated ${user.email}: role=${user.role}, active=${user.isActive}`,
    req,
  });

  res.json({ success: true, user });
});

// Categories CRUD
export const createCategory = asyncHandler(async (req, res) => {
  const { name, description, icon, color } = req.body;
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const category = await Category.create({ name, slug, description, icon, color });
  await logAudit({
    actor: req.user,
    action: 'CATEGORY_CREATED',
    targetType: 'Category',
    targetId: category._id,
    details: `Created category ${name}`,
    req,
  });
  res.status(201).json({ success: true, category });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  await Category.findByIdAndDelete(req.params.id);
  res.json({ success: true });
});

// Coupons CRUD
export const getCoupons = asyncHandler(async (_req, res) => {
  const coupons = await Coupon.find().sort('-createdAt');
  res.json({ success: true, coupons });
});

export const createCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.create({
    ...req.body,
    code: req.body.code.toUpperCase().trim(),
    createdBy: req.user._id,
  });
  await logAudit({
    actor: req.user,
    action: 'COUPON_CREATED',
    targetType: 'Coupon',
    targetId: coupon.code,
    details: `Created ${coupon.code} (${coupon.discountValue} ${coupon.discountType})`,
    req,
  });
  res.status(201).json({ success: true, coupon });
});

export const toggleCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw new ApiError(404, 'Coupon not found');
  coupon.isActive = !coupon.isActive;
  await coupon.save();
  res.json({ success: true, coupon });
});

export const deleteCoupon = asyncHandler(async (req, res) => {
  await Coupon.findByIdAndDelete(req.params.id);
  res.json({ success: true });
});

export const getAuditLogs = asyncHandler(async (_req, res) => {
  const logs = await AuditLog.find().sort('-createdAt').limit(100);
  res.json({ success: true, logs });
});
