import Enrollment from '../models/Enrollment.js';
import Progress from '../models/Progress.js';
import Course from '../models/Course.js';
import Section from '../models/Section.js';
import Lesson from '../models/Lesson.js';
import Note from '../models/Note.js';
import Discussion from '../models/Discussion.js';
import Review from '../models/Review.js';
import QuizAttempt from '../models/QuizAttempt.js';
import Certificate from '../models/Certificate.js';
import User from '../models/User.js';
import { ApiError, asyncHandler } from '../middlewares/errorHandler.js';
import { awardBadgeIfMissing, updateStudyStreakAndHeatmap } from '../utils/gamification.js';
import { checkAndIssueCertificate } from '../utils/certificateHelper.js';
import { getSmartRecommendations } from '../services/aiService.js';
import { getSocketIO, notifyUser } from '../utils/audit.js';

export const getStudentDashboard = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const [enrollments, progressList, quizAttempts, certificates, leaderboard, allCourses] = await Promise.all([
    Enrollment.find({ student: userId })
      .populate({
        path: 'course',
        populate: { path: 'instructor', select: 'name avatar' },
      })
      .sort('-lastAccessedAt'),
    Progress.find({ student: userId }),
    QuizAttempt.find({ student: userId }).populate('quiz', 'title').populate('course', 'title').sort('-createdAt').limit(10),
    Certificate.find({ student: userId }).sort('-issuedAt'),
    User.find({ role: 'student', isActive: true }).select('name avatar xp level streakDays').sort('-xp').limit(10),
    Course.find({ status: 'published' }).populate('instructor', 'name avatar'),
  ]);

  const progressMap = new Map(progressList.map((p) => [p.course.toString(), p]));
  const enrolledCourses = enrollments
    .filter((e) => e.course)
    .map((e) => {
      const p = progressMap.get(e.course._id.toString());
      return {
        enrollmentId: e._id,
        status: e.status,
        completionPercent: p?.percentComplete ?? e.completionPercent ?? 0,
        lastAccessedAt: e.lastAccessedAt,
        lastLessonId: p?.lastLesson,
        course: e.course,
      };
    });

  const recommendations = await getSmartRecommendations({
    user: req.user,
    enrollments,
    quizAttempts,
    availableCourses: allCourses,
  });

  res.json({
    success: true,
    stats: {
      xp: req.user.xp,
      level: req.user.level,
      streakDays: req.user.streakDays,
      longestStreak: req.user.longestStreak,
      dailyGoalMinutes: req.user.dailyGoalMinutes,
      todayMinutes: req.user.todayMinutes,
      badges: req.user.badges,
      heatmap: req.user.activityHeatmap,
      enrolledCount: enrolledCourses.length,
      completedCount: enrolledCourses.filter((c) => c.completionPercent >= 100).length,
      certificatesCount: certificates.length,
    },
    enrolledCourses,
    recentQuizAttempts: quizAttempts,
    certificates,
    leaderboard,
    recommendations,
  });
});

export const getCoursePlayerData = asyncHandler(async (req, res) => {
  const { slug } = req.params;
  const course = await Course.findOne(slug.match(/^[0-9a-fA-F]{24}$/) ? { _id: slug } : { slug }).populate(
    'instructor',
    'name avatar headline bio'
  );
  if (!course) throw new ApiError(404, 'Course not found');

  const isPrivileged =
    req.user && (req.user.role === 'admin' || course.instructor._id.toString() === req.user._id.toString());

  let enrollment = req.user ? await Enrollment.findOne({ student: req.user._id, course: course._id }) : null;

  // Auto-enroll signed-in users into free courses when they open the player directly
  if (!enrollment && req.user && course.isFree) {
    enrollment = await Enrollment.create({
      student: req.user._id,
      course: course._id,
      pricePaid: 0,
    });
    course.enrolledCount = (course.enrolledCount || 0) + 1;
    await course.save();
  }

  if (!enrollment && !isPrivileged && !course.isFree) {
    throw new ApiError(403, 'You must enroll in this course to access the player');
  }

  if (enrollment) {
    enrollment.lastAccessedAt = new Date();
    await enrollment.save();
  }

  const [sections, lessons, progress, certificate] = await Promise.all([
    Section.find({ course: course._id }).sort('order'),
    Lesson.find({ course: course._id }).sort('order'),
    req.user ? Progress.findOne({ student: req.user._id, course: course._id }) : null,
    req.user ? Certificate.findOne({ student: req.user._id, course: course._id }) : null,
  ]);

  const curriculum = sections.map((sec) => ({
    ...sec.toObject(),
    lessons: lessons.filter((l) => l.section.toString() === sec._id.toString()),
  }));

  res.json({
    success: true,
    course,
    curriculum,
    progress: progress || {
      completedLessons: [],
      lessonPositions: {},
      percentComplete: 0,
      lastLesson: lessons[0]?._id || null,
    },
    certificate,
  });
});

export const updatePlaybackProgress = asyncHandler(async (req, res) => {
  const { courseId, lessonId, positionSeconds = 0, studySeconds = 0 } = req.body;

  let progress = await Progress.findOne({ student: req.user._id, course: courseId });
  if (!progress) {
    progress = await Progress.create({
      student: req.user._id,
      course: courseId,
      completedLessons: [],
      lessonPositions: {},
    });
  }

  progress.lessonPositions.set(lessonId, Math.floor(positionSeconds));
  progress.lastLesson = lessonId;
  if (studySeconds > 0) progress.totalStudySeconds += studySeconds;
  await progress.save();

  await Enrollment.findOneAndUpdate(
    { student: req.user._id, course: courseId },
    { lastAccessedAt: new Date() }
  );

  res.json({ success: true, progress });
});

export const toggleLessonComplete = asyncHandler(async (req, res) => {
  const { courseId, lessonId, completed = true } = req.body;

  const [totalLessons, progress] = await Promise.all([
    Lesson.countDocuments({ course: courseId }),
    Progress.findOneAndUpdate(
      { student: req.user._id, course: courseId },
      { $setOnInsert: { student: req.user._id, course: courseId, completedLessons: [] } },
      { upsert: true, new: true }
    ),
  ]);

  const alreadyDone = progress.completedLessons.some((id) => id.toString() === lessonId);
  let xpAwarded = 0;

  if (completed && !alreadyDone) {
    progress.completedLessons.push(lessonId);
    xpAwarded = 25;
  } else if (!completed && alreadyDone) {
    progress.completedLessons = progress.completedLessons.filter((id) => id.toString() !== lessonId);
  }

  progress.lastLesson = lessonId;
  progress.percentComplete = totalLessons > 0 ? Math.min(100, Math.round((progress.completedLessons.length / totalLessons) * 100)) : 0;
  await progress.save();

  await Enrollment.findOneAndUpdate(
    { student: req.user._id, course: courseId },
    { completionPercent: progress.percentComplete, lastAccessedAt: new Date() }
  );

  if (xpAwarded > 0) {
    req.user.addXP(xpAwarded);
    updateStudyStreakAndHeatmap(req.user, 10);
    awardBadgeIfMissing(req.user, {
      id: 'first-lesson',
      name: 'First Spark',
      description: 'Completed your first lesson',
      icon: 'Flame',
    });
    if (req.user.streakDays >= 7) {
      awardBadgeIfMissing(req.user, {
        id: 'streak-7',
        name: 'Week Warrior',
        description: 'Maintained a 7-day learning streak',
        icon: 'Zap',
      });
    }
    await req.user.save();
  }

  const certificate = await checkAndIssueCertificate({ studentId: req.user._id, courseId });

  res.json({
    success: true,
    progress,
    xpAwarded,
    userXp: req.user.xp,
    userLevel: req.user.level,
    streakDays: req.user.streakDays,
    certificate,
  });
});

// Timestamped Notes
export const getLessonNotes = asyncHandler(async (req, res) => {
  const notes = await Note.find({ student: req.user._id, lesson: req.params.lessonId }).sort('timestampSeconds');
  res.json({ success: true, notes });
});

export const createNote = asyncHandler(async (req, res) => {
  const { courseId, lessonId, timestampSeconds = 0, content, isBookmark = false } = req.body;
  const note = await Note.create({
    student: req.user._id,
    course: courseId,
    lesson: lessonId,
    timestampSeconds: Math.floor(timestampSeconds),
    content,
    isBookmark,
  });
  res.status(201).json({ success: true, note });
});

export const deleteNote = asyncHandler(async (req, res) => {
  const note = await Note.findOneAndDelete({ _id: req.params.noteId, student: req.user._id });
  if (!note) throw new ApiError(404, 'Note not found');
  res.json({ success: true });
});

// Discussions / Q&A
export const getLessonDiscussions = asyncHandler(async (req, res) => {
  const discussions = await Discussion.find({ lesson: req.params.lessonId })
    .populate('author', 'name avatar role')
    .populate('replies.author', 'name avatar role')
    .sort('-createdAt');
  res.json({ success: true, discussions });
});

export const createDiscussion = asyncHandler(async (req, res) => {
  const { courseId, lessonId, title = 'Comment', content, authorName } = req.body;
  const displayAuthor = req.user?.name || (authorName && authorName.trim()) || 'Guest Learner';
  const doc = await Discussion.create({
    course: courseId,
    lesson: lessonId,
    author: req.user?._id || undefined,
    authorName: displayAuthor,
    title: title || 'Comment',
    content,
  });
  const discussion = await Discussion.findById(doc._id)
    .populate('author', 'name avatar role')
    .populate('replies.author', 'name avatar role');

  const io = getSocketIO();
  if (io) io.to(`lesson:${lessonId}`).emit('discussion:new', discussion);

  res.status(201).json({ success: true, discussion });
});

export const replyToDiscussion = asyncHandler(async (req, res) => {
  const discussion = await Discussion.findById(req.params.discussionId);
  if (!discussion) throw new ApiError(404, 'Discussion not found');

  const course = await Course.findById(discussion.course);
  const isInstructorAnswer = Boolean(
    req.user && (req.user.role === 'admin' || (course && course.instructor.toString() === req.user._id.toString()))
  );

  discussion.replies.push({
    author: req.user?._id || undefined,
    authorName: req.user?.name || (req.body.authorName && req.body.authorName.trim()) || 'Guest Learner',
    content: req.body.content,
    isInstructorAnswer,
  });
  if (isInstructorAnswer) discussion.isResolved = true;
  await discussion.save();

  const populated = await Discussion.findById(discussion._id)
    .populate('author', 'name avatar role')
    .populate('replies.author', 'name avatar role');

  const io = getSocketIO();
  if (io) io.to(`lesson:${discussion.lesson.toString()}`).emit('discussion:updated', populated);

  if (req.user && discussion.author && discussion.author.toString() !== req.user._id.toString()) {
    await notifyUser({
      recipientId: discussion.author,
      senderId: req.user._id,
      type: 'discussion',
      title: 'New reply on your Q&A thread',
      message: `${req.user.name} replied to "${discussion.title}"`,
      link: course ? `/learn/${course.slug}` : '',
    });
  }

  res.json({ success: true, discussion: populated });
});

export const toggleUpvoteDiscussion = asyncHandler(async (req, res) => {
  const discussion = await Discussion.findById(req.params.discussionId);
  if (!discussion) throw new ApiError(404, 'Discussion not found');
  const idx = discussion.upvotes.findIndex((id) => id.toString() === req.user._id.toString());
  if (idx >= 0) discussion.upvotes.splice(idx, 1);
  else discussion.upvotes.push(req.user._id);
  await discussion.save();
  res.json({ success: true, upvotesCount: discussion.upvotes.length, upvoted: idx < 0 });
});

// Course Reviews
export const createOrUpdateReview = asyncHandler(async (req, res) => {
  const { courseId, rating, title, comment } = req.body;
  const enrolled = await Enrollment.findOne({ student: req.user._id, course: courseId });
  if (!enrolled && req.user.role === 'student') {
    throw new ApiError(403, 'Enroll in this course before leaving a review');
  }

  const review = await Review.findOneAndUpdate(
    { course: courseId, student: req.user._id },
    { rating, title, comment },
    { upsert: true, new: true, runValidators: true }
  ).populate('student', 'name avatar');

  const stats = await Review.aggregate([
    { $match: { course: review.course } },
    { $group: { _id: '$course', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);

  if (stats[0]) {
    await Course.findByIdAndUpdate(courseId, {
      averageRating: Math.round(stats[0].avg * 10) / 10,
      ratingsCount: stats[0].count,
    });
  }

  res.json({ success: true, review });
});
