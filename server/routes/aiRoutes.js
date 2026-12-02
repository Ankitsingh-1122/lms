import { Router } from 'express';
import {
  aiGenerateFlashcards,
  aiGenerateQuiz,
  aiRecommendations,
  studyCompanionChat,
} from '../controllers/aiController.js';
import { authorize, protect } from '../middlewares/auth.js';

const router = Router();
router.use(protect);

router.post('/companion', studyCompanionChat);
router.post('/flashcards', aiGenerateFlashcards);
router.post('/generate-quiz', authorize('instructor', 'admin'), aiGenerateQuiz);
router.get('/recommendations', aiRecommendations);

export default router;
