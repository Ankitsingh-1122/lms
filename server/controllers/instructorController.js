import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import Order from '../models/Order.js';
import Progress from '../models/Progress.js';
import Lesson from '../models/Lesson.js';
import QuizAttempt from '../models/QuizAttempt.js';
import Submission from '../models/Submission.js';
import { ApiError, asyncHandler } from '../middlewares/errorHandler.js';
import { detectAtRiskStudents } from '../services/aiService.js';
import { getSocketIO, notifyUser } from '../utils/audit.js';

export const getInstructorAnalytics = asyncHandler(async (req, res) => {
  const courseFilter = req.user.role === 'admin' ? {} : { instructor: req.user._id };
  const courses = await Course.find(courseFilter).sort('-createdAt');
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
