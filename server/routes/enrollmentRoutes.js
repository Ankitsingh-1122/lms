import { Router } from 'express';
import {
  downloadCertificatePDF,
  enrollInCourse,
  getMyCertificates,
  getMyOrders,
  validateCoupon,
  verifyCertificate,
} from '../controllers/enrollmentController.js';
import { protect } from '../middlewares/auth.js';

const router = Router();

router.get('/certificates/verify/:certificateId', verifyCertificate);
router.get('/certificates/:certificateId/pdf', downloadCertificatePDF);

router.post('/coupons/validate', protect, validateCoupon);
router.post('/enroll', protect, enrollInCourse);
router.get('/orders/mine', protect, getMyOrders);
router.get('/certificates/mine', protect, getMyCertificates);

export default router;
