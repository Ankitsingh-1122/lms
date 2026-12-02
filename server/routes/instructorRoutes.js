import { Router } from 'express';
import { broadcastAnnouncement, getInstructorAnalytics } from '../controllers/instructorController.js';
import { authorize, protect } from '../middlewares/auth.js';

const router = Router();
router.use(protect, authorize('instructor', 'admin'));

router.get('/analytics', getInstructorAnalytics);
router.post('/announcements', broadcastAnnouncement);

export default router;
