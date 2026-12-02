import Certificate from '../models/Certificate.js';
import Course from '../models/Course.js';
import Lesson from '../models/Lesson.js';
import Progress from '../models/Progress.js';
import Quiz from '../models/Quiz.js';
import QuizAttempt from '../models/QuizAttempt.js';
import Enrollment from '../models/Enrollment.js';
import User from '../models/User.js';
import { awardBadgeIfMissing } from './gamification.js';
import { notifyUser } from './audit.js';

export async function checkAndIssueCertificate({ studentId, courseId }) {
  const existing = await Certificate.findOne({ student: studentId, course: courseId });
  if (existing) return existing;

  const [totalLessons, progress, quizzes] = await Promise.all([
    Lesson.countDocuments({ course: courseId }),
    Progress.findOne({ student: studentId, course: courseId }),
    Quiz.find({ course: courseId }),
  ]);

  if (!progress || totalLessons === 0) return null;
  if (progress.completedLessons.length < totalLessons) return null;

  let finalScore = 100;
  if (quizzes.length > 0) {
    const finalQuiz = quizzes.find((q) => q.isFinalExam) || quizzes[quizzes.length - 1];
    const passingAttempt = await QuizAttempt.findOne({
      student: studentId,
      quiz: finalQuiz._id,
      passed: true,
    }).sort('-scorePercent');

    if (!passingAttempt) return null;
    finalScore = passingAttempt.scorePercent;
  }

  const [course, student] = await Promise.all([
    Course.findById(courseId).populate('instructor', 'name'),
    User.findById(studentId),
  ]);
  if (!course || !student) return null;

  const certId = `SLMS-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const certificate = await Certificate.create({
    certificateId: certId,
    student: student._id,
    course: course._id,
    studentName: student.name,
    courseTitle: course.title,
    instructorName: course.instructor?.name || 'SmartLMS Instructor',
    finalScore,
  });

  await Enrollment.findOneAndUpdate(
    { student: studentId, course: courseId },
    { status: 'completed', completionPercent: 100, completedAt: new Date() }
  );

  student.addXP(150);
  awardBadgeIfMissing(student, {
    id: 'grad-cap',
    name: 'Certified Pro',
    description: 'Earned a verified SmartLMS course certificate',
    icon: 'GraduationCap',
  });
  await student.save();

  await notifyUser({
    recipientId: student._id,
    type: 'certificate',
    title: 'Certificate Unlocked!',
    message: `You completed "${course.title}" and earned certificate ${certId}.`,
    link: `/verify/${certId}`,
  });

  return certificate;
}
