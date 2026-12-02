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
