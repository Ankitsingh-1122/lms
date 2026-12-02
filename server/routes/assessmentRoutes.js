import { Router } from 'express';
import {
  getAssignment,
  getGradingQueue,
  getQuiz,
  gradeSubmission,
  submitAssignment,
  submitQuizAttempt,
  updateAssignment,
  updateQuiz,
} from '../controllers/assessmentController.js';
import { authorize, protect } from '../middlewares/auth.js';
import { upload } from '../middlewares/upload.js';

const router = Router();
router.use(protect);

router.get('/quizzes/:quizId', getQuiz);
router.patch('/quizzes/:quizId', authorize('instructor', 'admin'), updateQuiz);
router.post('/quizzes/:quizId/attempt', submitQuizAttempt);

router.get('/assignments/:assignmentId', getAssignment);
router.patch('/assignments/:assignmentId', authorize('instructor', 'admin'), updateAssignment);
router.post('/assignments/:assignmentId/submit', upload.single('file'), submitAssignment);

router.get('/grading-queue', authorize('instructor', 'admin'), getGradingQueue);
router.post('/submissions/:submissionId/grade', authorize('instructor', 'admin'), gradeSubmission);

export default router;
