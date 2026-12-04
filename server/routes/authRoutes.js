import { Router } from 'express';
import { z } from 'zod';
import {
  forgotPassword,
  getMe,
  login,
  logout,
  refresh,
  register,
  resetPassword,
  updateProfile,
} from '../controllers/authController.js';
import { protect } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';

const router = Router();

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Valid email required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['student', 'instructor', 'admin']).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post('/seed-reset', async (_req, res, next) => {
  try {
    const { seedDatabase } = await import('../seedData.js');
    await seedDatabase({ silent: true, force: true });
    res.json({ success: true, message: 'Demo database reset & seeded successfully' });
  } catch (err) {
    next(err);
  }
});

router.post('/register', validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.post('/forgot-password', validate(z.object({ email: z.string().email() })), forgotPassword);
router.post('/reset-password', validate(z.object({ token: z.string().min(10), password: z.string().min(6) })), resetPassword);
router.get('/me', protect, getMe);
router.patch('/profile', protect, updateProfile);

export default router;
