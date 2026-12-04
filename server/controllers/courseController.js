import Course from '../models/Course.js';
import Category from '../models/Category.js';
import Section from '../models/Section.js';
import Lesson from '../models/Lesson.js';
import Review from '../models/Review.js';
import Discussion from '../models/Discussion.js';
import Enrollment from '../models/Enrollment.js';
import Quiz from '../models/Quiz.js';
import Assignment from '../models/Assignment.js';
import { ApiError, asyncHandler } from '../middlewares/errorHandler.js';
import { handleFileUpload } from '../middlewares/upload.js';
import { logAudit } from '../utils/audit.js';

function slugify(str) {
  return (
    str
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') +
    '-' +
    Math.random().toString(36).slice(2, 6)
  );
}

async function recalculateCourseStats(courseId) {
  const lessons = await Lesson.find({ course: courseId });
  const totalDuration = lessons.reduce((sum, l) => sum + (l.duration || 0), 0);
  await Course.findByIdAndUpdate(courseId, {
    totalLessons: lessons.length,
    totalDuration,
  });
}

export const getCategories = asyncHandler(async (_req, res) => {
  const categories = await Category.find({ isActive: true }).sort('name');
  const counts = await Course.aggregate([
    { $match: { status: 'published' } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [c._id, c.count]));
  const data = categories.map((cat) => ({
    ...cat.toObject(),
    courseCount: countMap.get(cat.name) || 0,
  }));
  res.json({ success: true, categories: data });
});

const COURSE_CATALOG_ORDER = [
  'introduction-to-ai',
  'introduction-to-machine-learning',
  'introduction-to-deep-learning',
  'java',
  'python',
  'html',
  'java-script',
  'css',
  'node-js',
  'introduction-to-c-and-cpp',
];

export const getCourses = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    level,
    price, // 'free' | 'paid' | 'all'
    minRating,
    duration, // 'short' (<1h) | 'medium' (1-3h) | 'long' (>3h)
    featured,
    sort = 'catalog',
    page = 1,
    limit = 20,
  } = req.query;

  const query = { status: 'published' };
  if (search) {
    query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { subtitle: { $regex: search, $options: 'i' } },
      { tags: { $regex: search, $options: 'i' } },
    ];
  }
  if (category && category !== 'All') query.category = category;
  if (level && level !== 'All') query.level = level;
  if (price === 'free') query.isFree = true;
  if (price === 'paid') query.isFree = false;
  if (minRating) query.averageRating = { $gte: Number(minRating) };
  if (featured === 'true') query.isFeatured = true;
  if (duration === 'short') query.totalDuration = { $lte: 3600 };
  if (duration === 'medium') query.totalDuration = { $gt: 3600, $lte: 10800 };
  if (duration === 'long') query.totalDuration = { $gt: 10800 };

  const sortMap = {
    catalog: { createdAt: 1 },
    popular: { enrolledCount: -1, averageRating: -1 },
    rating: { averageRating: -1, ratingsCount: -1 },
    newest: { createdAt: -1 },
    price_asc: { isFree: -1, discountPrice: 1, price: 1 },
    price_desc: { price: -1 },
  };

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.min(50, Math.max(1, Number(limit)));

  let [courses, total] = await Promise.all([
    Course.find(query)
      .populate('instructor', 'name avatar headline')
      .sort(sortMap[sort] || sortMap.catalog)
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Course.countDocuments(query),
  ]);

  if (sort === 'catalog' || !sortMap[sort]) {
    courses = [...courses].sort((a, b) => {
      const idxA = COURSE_CATALOG_ORDER.indexOf(a.slug);
      const idxB = COURSE_CATALOG_ORDER.indexOf(b.slug);
      const rankA = idxA === -1 ? 999 : idxA;
      const rankB = idxB === -1 ? 999 : idxB;
      return rankA - rankB;
    });
  }

  res.json({
    success: true,
    courses,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum),
    },
  });
});

export const getCourseDetail = asyncHandler(async (req, res) => {
  const { slug } = req.params;
  const filter = slug.match(/^[0-9a-fA-F]{24}$/) ? { _id: slug } : { slug };
  const course = await Course.findOne(filter).populate('instructor', 'name avatar headline bio');
  if (!course) throw new ApiError(404, 'Course not found');

  const isOwnerOrAdmin =
    req.user && (req.user.role === 'admin' || course.instructor._id.toString() === req.user._id.toString());

  if (course.status !== 'published' && !isOwnerOrAdmin) {
    throw new ApiError(404, 'Course not available');
  }

  const [sections, lessons, reviews] = await Promise.all([
    Section.find({ course: course._id }).sort('order'),
    Lesson.find({ course: course._id }).sort('order'),
    Review.find({ course: course._id }).populate('student', 'name avatar').sort('-createdAt').limit(30),
  ]);

  let isEnrolled = false;
  if (req.user) {
    const enr = await Enrollment.findOne({ student: req.user._id, course: course._id });
    isEnrolled = Boolean(enr);
  }

  const canAccessMedia = course.isFree || isEnrolled || isOwnerOrAdmin;

  const curriculum = sections.map((sec) => ({
    ...sec.toObject(),
    lessons: lessons
      .filter((l) => l.section.toString() === sec._id.toString())
      .map((l) => ({
        _id: l._id,
        title: l.title,
        type: l.type,
        duration: l.duration,
        order: l.order,
        description: l.description,
        content: l.content,
        isFreePreview: l.isFreePreview,
        videoUrl: l.isFreePreview || canAccessMedia ? l.videoUrl : undefined,
      })),
  }));

  res.json({
    success: true,
    course,
    curriculum,
    reviews,
    isEnrolled,
  });
});

export const getInstructorCourses = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { instructor: req.user._id };
  const courses = await Course.find(filter).sort('-updatedAt');
  res.json({ success: true, courses });
});

export const createCourse = asyncHandler(async (req, res) => {
  const payload = req.body;
  const price = Number(payload.price || 0);
  const isFree = Boolean(payload.isFree) || price === 0;
  const demoVideoUrl = payload.videoUrl || payload.previewVideoUrl || '/uploads/sample-lesson.mp4';

  const course = await Course.create({
    ...payload,
    price: isFree ? 0 : price,
    isFree,
    slug: slugify(payload.title),
    instructor: req.user._id,
    status: payload.status || 'published',
    previewVideoUrl: demoVideoUrl,
    thumbnail:
      payload.thumbnail ||
      'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80',
  });

  // Create default first section + ready-to-watch video lesson so new courses work immediately in catalog
  const section = await Section.create({
    course: course._id,
    title: 'Module 1: Core Foundations',
    description: 'Core foundations and overview',
    order: 1,
  });

  await Lesson.create({
    course: course._id,
    section: section._id,
    title: `${course.title} — Core Lecture`,
    type: 'video',
    videoUrl: demoVideoUrl,
    duration: 480,
    order: 1,
    isFreePreview: true,
    description: course.subtitle || course.description,
    content:
      payload.summaryContent ||
      `# Video Summary: ${course.title}\n\n${course.description}\n\n### Key Takeaways\n- Core concepts and hands-on foundations of **${course.title}**\n- Practical examples and structured implementation steps`,
  });

  await recalculateCourseStats(course._id);

  await logAudit({
    actor: req.user,
    action: 'COURSE_CREATED',
    targetType: 'Course',
    targetId: course._id,
    details: `Created course "${course.title}" (${isFree ? 'Free' : `₹${price}`})`,
    req,
  });

  res.status(201).json({ success: true, course });
});

export const updateCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw new ApiError(404, 'Course not found');
  if (req.user.role !== 'instructor' && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to edit this course');
  }

  const allowed = [
    'title',
    'subtitle',
    'description',
    'thumbnail',
    'previewVideoUrl',
    'category',
    'level',
    'language',
    'price',
    'discountPrice',
    'isFree',
    'requirements',
    'outcomes',
    'tags',
    'status',
  ];

  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      course[key] = req.body[key];
    }
  }

  if (course.isFree || course.price === 0) {
    course.isFree = true;
    course.price = 0;
  }

  await course.save();
  res.json({ success: true, course });
});

export const deleteCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw new ApiError(404, 'Course not found');
  if (req.user.role !== 'instructor' && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized');
  }

  await Promise.all([
    Section.deleteMany({ course: course._id }),
    Lesson.deleteMany({ course: course._id }),
    Quiz.deleteMany({ course: course._id }),
    Assignment.deleteMany({ course: course._id }),
    Enrollment.deleteMany({ course: course._id }),
    Discussion.deleteMany({ course: course._id }),
    Review.deleteMany({ course: course._id }),
    course.deleteOne(),
  ]);

  await logAudit({
    actor: req.user,
    action: 'COURSE_DELETED',
    targetType: 'Course',
    targetId: course._id,
    details: `Removed course "${course.title}"`,
    req,
  });

  res.json({ success: true, message: 'Course deleted' });
});

export const getCurriculumForBuilder = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw new ApiError(404, 'Course not found');
  if (req.user.role !== 'instructor' && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized');
  }

  const [sections, lessons, quizzes, assignments] = await Promise.all([
    Section.find({ course: course._id }).sort('order'),
    Lesson.find({ course: course._id }).sort('order'),
    Quiz.find({ course: course._id }),
    Assignment.find({ course: course._id }),
  ]);

  const quizMap = new Map(quizzes.map((q) => [q._id.toString(), q]));
  const assignMap = new Map(assignments.map((a) => [a._id.toString(), a]));

  const curriculum = sections.map((sec) => ({
    ...sec.toObject(),
    lessons: lessons
      .filter((l) => l.section.toString() === sec._id.toString())
      .map((l) => ({
        ...l.toObject(),
        quizData: l.quiz ? quizMap.get(l.quiz.toString()) : null,
        assignmentData: l.assignment ? assignMap.get(l.assignment.toString()) : null,
      })),
  }));

  res.json({ success: true, course, curriculum });
});

export const createSection = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.courseId);
  if (!course) throw new ApiError(404, 'Course not found');
  if (req.user.role !== 'instructor' && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized');
  }

  const count = await Section.countDocuments({ course: course._id });
  const section = await Section.create({
    course: course._id,
    title: req.body.title,
    description: req.body.description || '',
    order: count + 1,
  });

  res.status(201).json({ success: true, section });
});

export const reorderSections = asyncHandler(async (req, res) => {
  const { orderedIds } = req.body;
  await Promise.all(
    orderedIds.map((id, index) => Section.findByIdAndUpdate(id, { order: index + 1 }))
  );
  res.json({ success: true });
});

export const deleteSection = asyncHandler(async (req, res) => {
  const section = await Section.findById(req.params.sectionId);
  if (!section) throw new ApiError(404, 'Section not found');
  await Lesson.deleteMany({ section: section._id });
  await section.deleteOne();
  await recalculateCourseStats(section.course);
  res.json({ success: true });
});

export const createLesson = asyncHandler(async (req, res) => {
  const section = await Section.findById(req.params.sectionId);
  if (!section) throw new ApiError(404, 'Section not found');

  const course = await Course.findById(section.course);
  if (req.user.role !== 'instructor' && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized');
  }

  const count = await Lesson.countDocuments({ section: section._id });
  const lesson = await Lesson.create({
    course: course._id,
    section: section._id,
    title: req.body.title,
    type: req.body.type || 'video',
    description: req.body.description || '',
    content: req.body.content || '',
    videoUrl: req.body.videoUrl || '',
    pdfUrl: req.body.pdfUrl || '',
    duration: Number(req.body.duration || 300),
    isFreePreview: Boolean(req.body.isFreePreview),
    order: count + 1,
  });

  if (lesson.type === 'quiz') {
    const quiz = await Quiz.create({
      course: course._id,
      lesson: lesson._id,
      title: `${lesson.title} Quiz`,
      timeLimitMinutes: 10,
      passingScore: 70,
      questions: req.body.questions || [
        {
          questionText: `Key concept check for ${lesson.title}`,
          type: 'single',
          options: ['Correct concept', 'Distractor A', 'Distractor B', 'Distractor C'],
          correctAnswers: [0],
          explanation: 'Default placeholder question — edit or use AI Generate Quiz!',
          points: 20,
        },
      ],
    });
    lesson.quiz = quiz._id;
    await lesson.save();
  }

  if (lesson.type === 'assignment') {
    const assignment = await Assignment.create({
      course: course._id,
      lesson: lesson._id,
      title: lesson.title,
      instructions: req.body.instructions || lesson.description || 'Complete and submit your solution.',
      maxScore: 100,
      rubric: [
        { criterion: 'Completeness & Correctness', maxPoints: 60 },
        { criterion: 'Clarity & Documentation', maxPoints: 40 },
      ],
    });
    lesson.assignment = assignment._id;
    await lesson.save();
  }

  await recalculateCourseStats(course._id);
  res.status(201).json({ success: true, lesson });
});

export const updateLesson = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findById(req.params.lessonId);
  if (!lesson) throw new ApiError(404, 'Lesson not found');
  const allowed = ['title', 'type', 'description', 'content', 'videoUrl', 'pdfUrl', 'duration', 'isFreePreview', 'order', 'resources'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) lesson[key] = req.body[key];
  }
  await lesson.save();
  await recalculateCourseStats(lesson.course);
  res.json({ success: true, lesson });
});

export const reorderLessons = asyncHandler(async (req, res) => {
  const { orderedIds } = req.body;
  await Promise.all(orderedIds.map((id, idx) => Lesson.findByIdAndUpdate(id, { order: idx + 1 })));
  res.json({ success: true });
});

export const deleteLesson = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findById(req.params.lessonId);
  if (!lesson) throw new ApiError(404, 'Lesson not found');
  await lesson.deleteOne();
  await recalculateCourseStats(lesson.course);
  res.json({ success: true });
});

export const getCourseComments = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw new ApiError(404, 'Course not found');

  const discussions = await Discussion.find({ course: course._id })
    .populate('author', 'name avatar role')
    .populate('replies.author', 'name avatar role')
    .sort('-createdAt')
    .limit(50);

  res.json({ success: true, comments: discussions });
});

export const createCourseComment = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw new ApiError(404, 'Course not found');

  const { content, authorName, lessonId } = req.body;
  let targetLessonId = lessonId;
  if (!targetLessonId) {
    const firstLesson = await Lesson.findOne({ course: course._id }).sort('order');
    targetLessonId = firstLesson?._id;
  }

  const displayAuthor = req.user?.name || (authorName && authorName.trim()) || 'Guest Learner';

  const doc = await Discussion.create({
    course: course._id,
    lesson: targetLessonId,
    author: req.user?._id || undefined,
    authorName: displayAuthor,
    title: req.body.title || 'Comment',
    content: content.trim(),
  });

  const populated = await Discussion.findById(doc._id)
    .populate('author', 'name avatar role')
    .populate('replies.author', 'name avatar role');

  res.status(201).json({ success: true, comment: populated });
});

export const uploadMedia = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'No file uploaded');
  const uploaded = await handleFileUpload(req.file);
  res.json({ success: true, ...uploaded });
});
