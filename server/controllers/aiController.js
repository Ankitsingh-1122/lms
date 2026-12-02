import Course from '../models/Course.js';
import Lesson from '../models/Lesson.js';
import Quiz from '../models/Quiz.js';
import Enrollment from '../models/Enrollment.js';
import QuizAttempt from '../models/QuizAttempt.js';
import { ApiError, asyncHandler } from '../middlewares/errorHandler.js';
import {
  askStudyCompanion,
  generateFlashcards,
  generateQuizFromContent,
  getSmartRecommendations,
} from '../services/aiService.js';

export const studyCompanionChat = asyncHandler(async (req, res) => {
  const { courseId, lessonId, question, mode = 'qa' } = req.body;
  const [course, lesson] = await Promise.all([
    courseId ? Course.findById(courseId) : null,
    lessonId ? Lesson.findById(lessonId) : null,
  ]);

  const result = await askStudyCompanion({
    courseTitle: course?.title || 'SmartLMS Course',
    lessonTitle: lesson?.title || 'Current Lesson',
    lessonContent: `${lesson?.description || ''}\n${lesson?.content || ''}`,
    question,
    mode,
  });

  res.json({ success: true, ...result });
});

export const aiGenerateQuiz = asyncHandler(async (req, res) => {
  const { lessonId, title, content, count = 5, saveToLesson = false } = req.body;
  let targetTitle = title || 'Module Quiz';
  let targetContent = content || '';
  let lesson = null;

  if (lessonId) {
    lesson = await Lesson.findById(lessonId);
    if (!lesson) throw new ApiError(404, 'Lesson not found');
    targetTitle = title || lesson.title;
    targetContent = content || `${lesson.description}\n${lesson.content}`;
  }

  if (!targetContent.trim()) {
    targetContent = targetTitle;
  }

  const { questions, provider } = await generateQuizFromContent({
    title: targetTitle,
    content: targetContent,
    count: Math.min(10, Math.max(3, Number(count))),
  });

  let savedQuiz = null;
  if (saveToLesson && lesson) {
    if (lesson.quiz) {
      savedQuiz = await Quiz.findByIdAndUpdate(
        lesson.quiz,
        { questions, title: `${lesson.title} (AI Quiz)` },
        { new: true }
      );
    } else {
      savedQuiz = await Quiz.create({
        course: lesson.course,
        lesson: lesson._id,
        title: `${lesson.title} Quiz`,
        questions,
      });
      lesson.quiz = savedQuiz._id;
      await lesson.save();
    }
  }

  res.json({ success: true, questions, provider, savedQuiz });
});

export const aiGenerateFlashcards = asyncHandler(async (req, res) => {
  const { courseId, lessonId } = req.body;
  const [course, lesson] = await Promise.all([
    courseId ? Course.findById(courseId) : null,
    lessonId ? Lesson.findById(lessonId) : null,
  ]);

  const result = await generateFlashcards({
    courseTitle: course?.title || 'SmartLMS Course',
    lessonTitle: lesson?.title || 'Lesson Revision',
    lessonContent: `${lesson?.description || ''}\n${lesson?.content || ''}`,
  });

  res.json({ success: true, ...result });
});

export const aiRecommendations = asyncHandler(async (req, res) => {
  const [enrollments, quizAttempts, availableCourses] = await Promise.all([
    Enrollment.find({ student: req.user._id }).populate('course'),
    QuizAttempt.find({ student: req.user._id }).populate('quiz', 'title').populate('course', 'title'),
    Course.find({ status: 'published' }).populate('instructor', 'name avatar'),
  ]);

  const recs = await getSmartRecommendations({
    user: req.user,
    enrollments,
    quizAttempts,
    availableCourses,
  });

  res.json({ success: true, ...recs });
});
