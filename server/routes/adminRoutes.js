import { Router } from 'express';
import {
  createCategory,
  createCoupon,
  deleteCategory,
  deleteCoupon,
  getAdminCharts,
  getAdminCourses,
  getAdminOverview,
  getAdminUsers,
  getAuditLogs,
  getCoupons,
  moderateCourse,
  toggleCoupon,
  updateAdminUser,
} from '../controllers/adminController.js';
import { authorize, protect } from '../middlewares/auth.js';

const router = Router();
router.use(protect, authorize('admin'));

router.get('/overview', getAdminOverview);
router.get('/charts', getAdminCharts);
router.get('/courses', getAdminCourses);
router.patch('/courses/:id/moderate', moderateCourse);

router.get('/users', getAdminUsers);
router.patch('/users/:id', updateAdminUser);

router.post('/categories', createCategory);
router.delete('/categories/:id', deleteCategory);

router.get('/coupons', getCoupons);
router.post('/coupons', createCoupon);
router.patch('/coupons/:id/toggle', toggleCoupon);
router.delete('/coupons/:id', deleteCoupon);

router.get('/audit-logs', getAuditLogs);

export default router;
