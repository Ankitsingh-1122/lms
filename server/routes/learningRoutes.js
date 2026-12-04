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
import { optionalAuth, protect } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';

const router = Router();

router.get('/player/:slug', optionalAuth, getCoursePlayerData);
router.get('/discussions/:lessonId', optionalAuth, getLessonDiscussions);

router.post('/discussions', optionalAuth, validate(z.object({ courseId: z.string(), lessonId: z.string(), title: z.string().optional(), authorName: z.string().optional(), content: z.string().min(1) })), createDiscussion);
router.post('/discussions/:discussionId/reply', optionalAuth, validate(z.object({ content: z.string().min(1), authorName: z.string().optional() })), replyToDiscussion);

router.use(protect);

router.get('/dashboard', getStudentDashboard);
router.post('/progress/position', updatePlaybackProgress);
router.post('/progress/complete', toggleLessonComplete);

router.get('/notes/:lessonId', getLessonNotes);
router.post('/notes', validate(z.object({ courseId: z.string(), lessonId: z.string(), timestampSeconds: z.number().optional(), content: z.string().min(1), isBookmark: z.boolean().optional() })), createNote);
router.delete('/notes/:noteId', deleteNote);

router.post('/discussions/:discussionId/upvote', toggleUpvoteDiscussion);

router.post('/reviews', validate(z.object({ courseId: z.string(), rating: z.number().min(1).max(5), title: z.string().optional(), comment: z.string().min(3) })), createOrUpdateReview);

export default router;
