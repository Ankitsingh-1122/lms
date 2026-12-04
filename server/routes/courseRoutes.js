import { Router } from 'express';
import { z } from 'zod';
import {
  createCourse,
  createCourseComment,
  createLesson,
  createSection,
  deleteCourse,
  deleteLesson,
  deleteSection,
  getCategories,
  getCourseComments,
  getCourseDetail,
  getCourses,
  getCurriculumForBuilder,
  getInstructorCourses,
  reorderLessons,
  reorderSections,
  updateCourse,
  updateLesson,
  uploadMedia,
} from '../controllers/courseController.js';
import { authorize, optionalAuth, protect } from '../middlewares/auth.js';
import { upload } from '../middlewares/upload.js';
import { validate } from '../middlewares/validate.js';

const router = Router();

const courseCreateSchema = z.object({
  title: z.string().min(4),
  subtitle: z.string().optional(),
  description: z.string().min(10),
  category: z.string().min(2),
  level: z.enum(['Beginner', 'Intermediate', 'Advanced', 'All Levels']).optional(),
  price: z.coerce.number().min(0).optional(),
  discountPrice: z.coerce.number().min(0).optional(),
  isFree: z.boolean().optional(),
  thumbnail: z.string().optional(),
  previewVideoUrl: z.string().optional(),
  requirements: z.array(z.string()).optional(),
  outcomes: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
  videoUrl: z.string().optional(),
  summaryContent: z.string().optional(),
  status: z.enum(['draft', 'pending', 'published']).optional(),
});

router.get('/categories', getCategories);
router.get('/', getCourses);
router.get('/instructor/mine', protect, authorize('instructor', 'admin'), getInstructorCourses);
router.get('/:id/comments', getCourseComments);
router.post(
  '/:id/comments',
  optionalAuth,
  validate(z.object({ content: z.string().min(1), authorName: z.string().optional(), title: z.string().optional(), lessonId: z.string().optional() })),
  createCourseComment
);
router.get('/:slug', optionalAuth, getCourseDetail);

router.post('/', protect, authorize('instructor', 'admin'), validate(courseCreateSchema), createCourse);
router.patch('/:id', protect, authorize('instructor', 'admin'), updateCourse);
router.delete('/:id', protect, authorize('instructor', 'admin'), deleteCourse);
router.get('/:id/builder', protect, authorize('instructor', 'admin'), getCurriculumForBuilder);

router.post('/:courseId/sections', protect, authorize('instructor', 'admin'), createSection);
router.put('/sections/reorder', protect, authorize('instructor', 'admin'), reorderSections);
router.delete('/sections/:sectionId', protect, authorize('instructor', 'admin'), deleteSection);

router.post('/sections/:sectionId/lessons', protect, authorize('instructor', 'admin'), createLesson);
router.patch('/lessons/:lessonId', protect, authorize('instructor', 'admin'), updateLesson);
router.put('/lessons/reorder', protect, authorize('instructor', 'admin'), reorderLessons);
router.delete('/lessons/:lessonId', protect, authorize('instructor', 'admin'), deleteLesson);

router.post('/upload', protect, authorize('instructor', 'admin'), upload.single('file'), uploadMedia);

export default router;
