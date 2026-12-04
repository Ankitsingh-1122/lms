import Course from '../models/Course.js';
import Coupon from '../models/Coupon.js';
import Order from '../models/Order.js';
import Enrollment from '../models/Enrollment.js';
import Progress from '../models/Progress.js';
import Certificate from '../models/Certificate.js';
import { ApiError, asyncHandler } from '../middlewares/errorHandler.js';
import { generateCertificatePDF } from '../services/pdfService.js';
import { sendEmail } from '../services/emailService.js';
import { notifyUser } from '../utils/audit.js';

function computeDiscount(basePrice, coupon) {
  if (!coupon) return 0;
  let discount = 0;
  if (coupon.discountType === 'percent') {
    discount = (basePrice * coupon.discountValue) / 100;
    if (coupon.maxDiscountAmount) discount = Math.min(discount, coupon.maxDiscountAmount);
  } else {
    discount = coupon.discountValue;
  }
  return Math.min(basePrice, Math.round(discount * 100) / 100);
}

export const validateCoupon = asyncHandler(async (req, res) => {
  const { code, courseId } = req.body;
  const course = await Course.findById(courseId);
  if (!course) throw new ApiError(404, 'Course not found');

  const coupon = await Coupon.findOne({ code: code.toUpperCase().trim(), isActive: true });
  if (!coupon) throw new ApiError(404, 'Invalid coupon code');
  if (coupon.expiresAt < new Date()) throw new ApiError(400, 'This coupon has expired');
  if (coupon.usedCount >= coupon.usageLimit) throw new ApiError(400, 'Coupon usage limit reached');

  const basePrice = course.discountPrice ?? course.price;
  if (basePrice < (coupon.minPurchaseAmount || 0)) {
    throw new ApiError(400, `Minimum purchase of ₹${coupon.minPurchaseAmount} required`);
  }

  const discountAmount = computeDiscount(basePrice, coupon);
  const finalAmount = Math.max(0, Math.round((basePrice - discountAmount) * 100) / 100);

  res.json({
    success: true,
    coupon: {
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
    },
    basePrice,
    discountAmount,
    finalAmount,
  });
});

export const enrollInCourse = asyncHandler(async (req, res) => {
  const { courseId, couponCode, paymentMethod = 'card_demo' } = req.body;
  const course = await Course.findById(courseId).populate('instructor', 'name');
  if (!course || course.status !== 'published') {
    throw new ApiError(404, 'Published course not found');
  }

  const existing = await Enrollment.findOne({ student: req.user._id, course: course._id });
  if (existing) {
    return res.json({ success: true, enrollment: existing, alreadyEnrolled: true });
  }

  const basePrice = course.isFree ? 0 : course.discountPrice ?? course.price;
  let discountAmount = 0;
  let appliedCode = '';
  let coupon = null;

  if (!course.isFree && couponCode) {
    coupon = await Coupon.findOne({ code: couponCode.toUpperCase().trim(), isActive: true });
    if (coupon && coupon.expiresAt >= new Date() && coupon.usedCount < coupon.usageLimit && basePrice >= (coupon.minPurchaseAmount || 0)) {
      discountAmount = computeDiscount(basePrice, coupon);
      appliedCode = coupon.code;
      coupon.usedCount += 1;
      await coupon.save();
    }
  }

  const finalAmount = Math.max(0, Math.round((basePrice - discountAmount) * 100) / 100);

  const order = await Order.create({
    invoiceNumber: `INV-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}`,
    student: req.user._id,
    course: course._id,
    originalAmount: basePrice,
    discountAmount,
    finalAmount,
    couponCode: appliedCode,
    paymentMethod: finalAmount === 0 ? 'free' : paymentMethod,
    status: 'paid',
    transactionId: `TXN-${Date.now().toString(36).toUpperCase()}`,
  });

  const enrollment = await Enrollment.create({
    student: req.user._id,
    course: course._id,
    pricePaid: finalAmount,
    order: order._id,
  });

  await Progress.create({
    student: req.user._id,
    course: course._id,
    completedLessons: [],
  });

  course.enrolledCount = (course.enrolledCount || 0) + 1;
  await course.save();

  await notifyUser({
    recipientId: req.user._id,
    type: 'enrollment',
    title: 'Enrollment Confirmed',
    message: `You are now enrolled in "${course.title}". Start learning right away!`,
    link: `/learn/${course.slug}`,
  });

  await sendEmail({
    to: req.user.email,
    subject: `Enrollment Confirmed: ${course.title}`,
    text: `Invoice ${order.invoiceNumber} — Paid ₹${finalAmount}. Start learning at /learn/${course.slug}`,
  });

  res.status(201).json({ success: true, enrollment, order });
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ student: req.user._id })
    .populate('course', 'title slug thumbnail')
    .sort('-createdAt');
  res.json({ success: true, orders });
});

export const getMyCertificates = asyncHandler(async (req, res) => {
  const certificates = await Certificate.find({ student: req.user._id })
    .populate('course', 'title slug thumbnail category')
    .sort('-issuedAt');
  res.json({ success: true, certificates });
});

export const verifyCertificate = asyncHandler(async (req, res) => {
  const certificate = await Certificate.findOne({ certificateId: req.params.certificateId.toUpperCase() })
    .populate('course', 'title slug category level thumbnail');
  if (!certificate) throw new ApiError(404, 'Certificate ID not found');
  res.json({ success: true, certificate });
});

export const downloadCertificatePDF = asyncHandler(async (req, res) => {
  const certificate = await Certificate.findOne({ certificateId: req.params.certificateId.toUpperCase() });
  if (!certificate) throw new ApiError(404, 'Certificate not found');

  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const buffer = await generateCertificatePDF(certificate, clientUrl);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${certificate.certificateId}.pdf"`);
  res.send(buffer);
});
