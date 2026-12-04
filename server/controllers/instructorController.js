import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import Order from '../models/Order.js';
import Progress from '../models/Progress.js';
import Lesson from '../models/Lesson.js';
import QuizAttempt from '../models/QuizAttempt.js';
import Submission from '../models/Submission.js';
import User from '../models/User.js';
import { ApiError, asyncHandler } from '../middlewares/errorHandler.js';
import { detectAtRiskStudents } from '../services/aiService.js';
import { getSocketIO, logAudit, notifyUser } from '../utils/audit.js';

export const getInstructorAnalytics = asyncHandler(async (req, res) => {
  const courses = await Course.find({}).populate('instructor', 'name email avatar').sort('-createdAt');
  const courseIds = courses.map((c) => c._id);

  const [enrollments, orders, quizAttempts, pendingSubmissions, progressList, lessons] = await Promise.all([
    Enrollment.find({ course: { $in: courseIds } })
      .populate('student', 'name email avatar')
      .populate('course', 'title slug'),
    Order.find({ course: { $in: courseIds }, status: 'paid' }),
    QuizAttempt.find({ course: { $in: courseIds } }),
    Submission.countDocuments({ course: { $in: courseIds }, status: 'submitted' }),
    Progress.find({ course: { $in: courseIds } }),
    Lesson.find({ course: { $in: courseIds } }).sort('order'),
  ]);

  const totalRevenue = orders.reduce((sum, o) => sum + (o.finalAmount || 0), 0);
  const totalStudents = new Set(enrollments.map((e) => e.student?._id?.toString())).size;
  const avgCompletion =
    enrollments.length > 0
      ? Math.round(enrollments.reduce((s, e) => s + (e.completionPercent || 0), 0) / enrollments.length)
      : 0;

  // Monthly trends (last 6 months)
  const monthlyMap = new Map();
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const key = d.toLocaleString('en-US', { month: 'short' });
    monthlyMap.set(key, { month: key, enrollments: 0, revenue: 0 });
  }
  for (const enr of enrollments) {
    const key = new Date(enr.createdAt).toLocaleString('en-US', { month: 'short' });
    if (monthlyMap.has(key)) monthlyMap.get(key).enrollments += 1;
  }
  for (const ord of orders) {
    const key = new Date(ord.createdAt).toLocaleString('en-US', { month: 'short' });
    if (monthlyMap.has(key)) monthlyMap.get(key).revenue += ord.finalAmount || 0;
  }

  // Lesson completion funnel (top 6 lessons)
  const lessonCompletionCounts = new Map();
  for (const p of progressList) {
    for (const lid of p.completedLessons || []) {
      const k = lid.toString();
      lessonCompletionCounts.set(k, (lessonCompletionCounts.get(k) || 0) + 1);
    }
  }
  const funnel = lessons.slice(0, 6).map((l, idx) => ({
    lesson: `L${idx + 1}: ${l.title.slice(0, 18)}`,
    completions: lessonCompletionCounts.get(l._id.toString()) || 0,
  }));

  // At-risk student detection
  const attemptsByStudent = new Map();
  for (const qa of quizAttempts) {
    const sid = qa.student.toString();
    if (!attemptsByStudent.has(sid)) attemptsByStudent.set(sid, []);
    attemptsByStudent.get(sid).push(qa);
  }
  const atRiskAlerts = detectAtRiskStudents({ enrollments, quizAttemptsByStudent: attemptsByStudent });

  res.json({
    success: true,
    kpis: {
      coursesCount: courses.length,
      totalStudents,
      totalEnrollments: enrollments.length,
      totalRevenue,
      avgCompletion,
      pendingGradingCount: pendingSubmissions,
      atRiskCount: atRiskAlerts.length,
    },
    trends: Array.from(monthlyMap.values()),
    funnel,
    atRiskAlerts,
    courses,
  });
});

export const addQuickDemoRevenue = asyncHandler(async (req, res) => {
  const amount = Math.max(50, Math.min(50000, Number(req.body.amount || 500)));
  const paidCourses = await Course.find({ isFree: false });
  const fallbackCourses = paidCourses.length > 0 ? paidCourses : await Course.find().limit(3);
  if (fallbackCourses.length === 0) {
    throw new ApiError(400, 'Create at least one course before adding revenue');
  }

  const students = await User.find({ role: 'student' }).limit(10);
  const studentId = students[0]?._id || req.user._id;

  // Split the requested ₹ amount across the last 5 months so both total ₹ KPIs and monthly graphs jump visibly
  const splits = [0.15, 0.2, 0.2, 0.2, 0.25];
  const dayOffsets = [120, 90, 60, 30, 1];

  const created = [];
  let allocated = 0;
  for (let i = 0; i < splits.length; i++) {
    const chunk =
      i === splits.length - 1
        ? Math.max(10, amount - allocated)
        : Math.max(10, Math.round(amount * splits[i]));
    allocated += chunk;

    const targetCourse = fallbackCourses[i % fallbackCourses.length];
    const targetStudent = students[i % Math.max(1, students.length)]?._id || studentId;
    const txDate = new Date(Date.now() - dayOffsets[i] * 24 * 60 * 60 * 1000);

    const ord = await Order.create({
      invoiceNumber: `INV-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}`,
      student: targetStudent,
      course: targetCourse._id,
      originalAmount: chunk,
      discountAmount: 0,
      finalAmount: chunk,
      paymentMethod: 'card_demo',
      status: 'paid',
      transactionId: `TXN-BOOST-${Date.now().toString(36).toUpperCase()}-${i}`,
      createdAt: txDate,
    });
    created.push(ord);

    await Course.findByIdAndUpdate(targetCourse._id, { $inc: { enrolledCount: 2 } });
  }

  await logAudit({
    actor: req.user,
    action: 'REVENUE_BOOSTED',
    targetType: 'Order',
    targetId: created[0]._id,
    details: `Added ₹${amount} sample revenue across ${created.length} orders for analytics`,
    req,
  });

  res.status(201).json({
    success: true,
    addedAmount: amount,
    ordersCreated: created.length,
    message: `Added ₹${amount} across recent months!`,
  });
});

export const broadcastAnnouncement = asyncHandler(async (req, res) => {
  const { courseId, title, message } = req.body;
  const course = await Course.findById(courseId);
  if (!course) throw new ApiError(404, 'Course not found');
  if (course.instructor.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized');
  }

  const enrollments = await Enrollment.find({ course: course._id }).select('student');
  const io = getSocketIO();

  await Promise.all(
    enrollments.map((enr) =>
      notifyUser({
        recipientId: enr.student,
        senderId: req.user._id,
        type: 'announcement',
        title: `[${course.title}] ${title}`,
        message,
        link: `/learn/${course.slug}`,
      })
    )
  );

  if (io) {
    io.to(`course:${course._id.toString()}`).emit('course:announcement', {
      courseId: course._id,
      courseTitle: course.title,
      title,
      message,
      author: req.user.name,
      createdAt: new Date(),
    });
  }

  res.json({
    success: true,
    notifiedCount: enrollments.length,
    message: `Announcement sent to ${enrollments.length} enrolled learners`,
  });
});
