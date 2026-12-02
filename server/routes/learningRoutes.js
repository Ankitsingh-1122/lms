import { Router } from 'express';
import { z } from 'zod';
import {
  createDiscussion,
  createNote,
  createOrUpdateReview,
  deleteNote,
  getCoursePlayerData,
  getLessonDiscussions,
  getLessonNotes,
  getStudentDashboard,
  replyToDiscussion,
  toggleLessonComplete,
  toggleUpvoteDiscussion,
  updatePlaybackProgress,
} from '../controllers/learningController.js';
import { protect } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';

const router = Router();

router.use(protect);

router.get('/dashboard', getStudentDashboard);
router.get('/player/:slug', getCoursePlayerData);
router.post('/progress/position', updatePlaybackProgress);
router.post('/progress/complete', toggleLessonComplete);

router.get('/notes/:lessonId', getLessonNotes);
router.post('/notes', validate(z.object({ courseId: z.string(), lessonId: z.string(), timestampSeconds: z.number().optional(), content: z.string().min(1), isBookmark: z.boolean().optional() })), createNote);
router.delete('/notes/:noteId', deleteNote);

router.get('/discussions/:lessonId', getLessonDiscussions);
router.post('/discussions', validate(z.object({ courseId: z.string(), lessonId: z.string(), title: z.string().min(2), content: z.string().min(2) })), createDiscussion);
router.post('/discussions/:discussionId/reply', validate(z.object({ content: z.string().min(1) })), replyToDiscussion);
router.post('/discussions/:discussionId/upvote', toggleUpvoteDiscussion);

router.post('/reviews', validate(z.object({ courseId: z.string(), rating: z.number().min(1).max(5), title: z.string().optional(), comment: z.string().min(3) })), createOrUpdateReview);

export default router;
