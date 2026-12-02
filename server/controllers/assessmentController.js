import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';
import Assignment from '../models/Assignment.js';
import Submission from '../models/Submission.js';
import Course from '../models/Course.js';
import { ApiError, asyncHandler } from '../middlewares/errorHandler.js';
import { handleFileUpload } from '../middlewares/upload.js';
import { awardBadgeIfMissing, updateStudyStreakAndHeatmap } from '../utils/gamification.js';
import { checkAndIssueCertificate } from '../utils/certificateHelper.js';
import { notifyUser } from '../utils/audit.js';

export const getQuiz = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.quizId);
  if (!quiz) throw new ApiError(404, 'Quiz not found');

  const attempts = await QuizAttempt.find({ quiz: quiz._id, student: req.user._id }).sort('-createdAt');
  const isPrivileged = req.user.role === 'instructor' || req.user.role === 'admin';

  const sanitizedQuiz = {
    ...quiz.toObject(),
    questions: quiz.questions.map((q) => ({
      _id: q._id,
      questionText: q.questionText,
      type: q.type,
      options: q.options,
      points: q.points,
      ...(isPrivileged ? { correctAnswers: q.correctAnswers, explanation: q.explanation } : {}),
    })),
  };

  res.json({ success: true, quiz: sanitizedQuiz, attempts });
});

export const updateQuiz = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.quizId);
  if (!quiz) throw new ApiError(404, 'Quiz not found');
  const allowed = ['title', 'description', 'timeLimitMinutes', 'passingScore', 'isFinalExam', 'questions'];
  for (const k of allowed) {
    if (req.body[k] !== undefined) quiz[k] = req.body[k];
  }
  await quiz.save();
  res.json({ success: true, quiz });
});

export const submitQuizAttempt = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.quizId);
  if (!quiz) throw new ApiError(404, 'Quiz not found');

  const { answers = [], timeSpentSeconds = 0 } = req.body;
  const answerMap = new Map(answers.map((a) => [a.questionId, a.selectedOptions || []]));

  let earnedPoints = 0;
  let totalPoints = 0;
  const gradedAnswers = [];
  const questionFeedback = [];

  for (const q of quiz.questions) {
    const pts = q.points || 10;
    totalPoints += pts;
    const selected = [...(answerMap.get(q._id.toString()) || [])].sort((a, b) => a - b);
    const correct = [...(q.correctAnswers || [])].sort((a, b) => a - b);
    const isCorrect =
      selected.length === correct.length && selected.every((val, idx) => val === correct[idx]);

    if (isCorrect) earnedPoints += pts;

    gradedAnswers.push({
      questionId: q._id,
      selectedOptions: selected,
      isCorrect,
      pointsEarned: isCorrect ? pts : 0,
    });

    questionFeedback.push({
      questionId: q._id,
      questionText: q.questionText,
      selectedOptions: selected,
      correctAnswers: correct,
      isCorrect,
      explanation: q.explanation,
    });
  }

  const scorePercent = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;
  const passed = scorePercent >= (quiz.passingScore || 70);

  const attempt = await QuizAttempt.create({
    quiz: quiz._id,
    course: quiz.course,
    student: req.user._id,
    answers: gradedAnswers,
    scorePercent,
    earnedPoints,
    totalPoints,
    passed,
    timeSpentSeconds,
  });

  if (passed) {
    req.user.addXP(50);
    updateStudyStreakAndHeatmap(req.user, 10);
    if (scorePercent >= 90) {
      awardBadgeIfMissing(req.user, {
        id: 'quiz-ace',
        name: 'Quiz Master',
        description: 'Scored 90%+ on an assessment',
        icon: 'Award',
      });
    }
    await req.user.save();
  }

  const certificate = passed
    ? await checkAndIssueCertificate({ studentId: req.user._id, courseId: quiz.course })
    : null;

  res.status(201).json({
    success: true,
    attempt,
    feedback: questionFeedback,
    certificate,
  });
});

// Assignments
export const getAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.assignmentId);
  if (!assignment) throw new ApiError(404, 'Assignment not found');

  const submission = await Submission.findOne({
    assignment: assignment._id,
    student: req.user._id,
  }).sort('-createdAt');

  res.json({ success: true, assignment, submission });
});

export const updateAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.assignmentId);
  if (!assignment) throw new ApiError(404, 'Assignment not found');
  const allowed = ['title', 'instructions', 'maxScore', 'dueDate', 'rubric'];
  for (const k of allowed) {
    if (req.body[k] !== undefined) assignment[k] = req.body[k];
  }
  await assignment.save();
  res.json({ success: true, assignment });
});

export const submitAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.assignmentId);
  if (!assignment) throw new ApiError(404, 'Assignment not found');

  let fileUrl = req.body.fileUrl || '';
  let fileName = req.body.fileName || '';
  if (req.file) {
    const uploaded = await handleFileUpload(req.file);
    fileUrl = uploaded.url;
    fileName = uploaded.fileName;
  }

  const submission = await Submission.findOneAndUpdate(
    { assignment: assignment._id, student: req.user._id },
    {
      course: assignment.course,
      textContent: req.body.textContent || '',
      linkUrl: req.body.linkUrl || '',
      fileUrl,
      fileName,
      status: 'submitted',
    },
    { upsert: true, new: true }
  );

  res.status(201).json({ success: true, submission });
});

export const getGradingQueue = asyncHandler(async (req, res) => {
  const courseFilter = req.user.role === 'admin' ? {} : { instructor: req.user._id };
  const courses = await Course.find(courseFilter).select('_id');
  const courseIds = courses.map((c) => c._id);

  const submissions = await Submission.find({ course: { $in: courseIds } })
    .populate('student', 'name email avatar')
    .populate('assignment', 'title maxScore rubric')
    .populate('course', 'title slug')
    .sort({ status: -1, createdAt: -1 }); // 'submitted' first

  res.json({ success: true, submissions });
});

export const gradeSubmission = asyncHandler(async (req, res) => {
  const submission = await Submission.findById(req.params.submissionId).populate('assignment', 'title');
  if (!submission) throw new ApiError(404, 'Submission not found');

  const { score, feedback = '', status = 'graded', rubricScores = [] } = req.body;
  submission.score = Number(score);
  submission.feedback = feedback;
  submission.status = status;
  submission.rubricScores = rubricScores;
  submission.gradedBy = req.user._id;
  submission.gradedAt = new Date();
  await submission.save();

  const course = await Course.findById(submission.course);
  await notifyUser({
    recipientId: submission.student,
    senderId: req.user._id,
    type: 'grade',
    title: `Assignment Graded: ${score} pts`,
    message: `${req.user.name} graded "${submission.assignment?.title || 'Assignment'}": ${feedback.slice(0, 100)}`,
    link: course ? `/learn/${course.slug}` : '',
  });

  res.json({ success: true, submission });
});
