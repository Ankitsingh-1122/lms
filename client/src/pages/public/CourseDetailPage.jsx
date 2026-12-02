import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  HelpCircle,
  Lock,
  PlayCircle,
  ShieldCheck,
  Star,
  Tag,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { formatDuration } from '../../components/courses/CourseCard';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Skeleton } from '../../components/ui/Skeleton';
import { BorderBeam } from '../../components/magicui/BorderBeam';
import { ShimmerButton } from '../../components/magicui/ShimmerButton';
import { BlurFade } from '../../components/magicui/BlurFade';
import { AnimatedGridPattern } from '../../components/magicui/AnimatedGridPattern';

export function CourseDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);

  const [previewLesson, setPreviewLesson] = useState(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [couponResult, setCouponResult] = useState(null);
  const [enrolling, setEnrolling] = useState(false);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['course-detail', slug],
    queryFn: async () => (await api.get(`/courses/${slug}`)).data,
  });

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  const course = data?.course;
  const curriculum = data?.curriculum || [];
  const reviews = data?.reviews || [];
  const isEnrolled = data?.isEnrolled;

  if (!course) return <div className="p-16 text-center text-muted-foreground">Course not found</div>;

  const basePrice = course.isFree ? 0 : course.discountPrice ?? course.price;
  const finalPrice = couponResult ? couponResult.finalAmount : basePrice;

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    try {
      const { data: res } = await api.post('/commerce/coupons/validate', {
        code: couponCode,
        courseId: course._id,
      });
      setCouponResult(res);
      toast.success(`Coupon ${res.coupon.code} applied! Saved $${res.discountAmount}`);
    } catch (err) {
      setCouponResult(null);
      toast.error(err.response?.data?.message || 'Invalid coupon');
    }
  };

  const handleEnroll = async () => {
    if (!user) {
      navigate('/login', { state: { from: { pathname: `/courses/${course.slug}` } } });
      return;
    }
    if (!course.isFree && !checkoutOpen) {
      setCheckoutOpen(true);
      return;
    }

    setEnrolling(true);
    try {
      await api.post('/commerce/enroll', {
        courseId: course._id,
        couponCode: couponResult?.coupon?.code || couponCode || undefined,
      });
      toast.success('Successfully enrolled! Launching player...');
      queryClient.invalidateQueries({ queryKey: ['course-detail', slug] });
      setCheckoutOpen(false);
      navigate(`/learn/${course.slug}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Enrollment failed');
    } finally {
      setEnrolling(false);
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    try {
      await api.post('/learning/reviews', { courseId: course._id, ...reviewForm });
      toast.success('Review saved!');
      setReviewForm({ rating: 5, title: '', comment: '' });
      queryClient.invalidateQueries({ queryKey: ['course-detail', slug] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not submit review');
    }
  };

  return (
    <div className="pb-20">
      {/* Header Banner */}
      <section className="relative overflow-hidden border-b border-border bg-zinc-950 text-white py-12">
        <AnimatedGridPattern numSquares={20} maxOpacity={0.2} className="lab-bg text-indigo-400/30" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-3 gap-10 items-start relative z-10">
          <BlurFade className="lg:col-span-2 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="indigo">{course.category}</Badge>
              <Badge variant="violet">{course.level}</Badge>
              <span className="inline-flex items-center gap-1 text-xs text-amber-400 font-medium">
                <Star className="w-3.5 h-3.5 fill-amber-400" /> {course.averageRating?.toFixed(1) || '5.0'} ({course.ratingsCount} reviews)
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-zinc-300">
                <Users className="w-3.5 h-3.5" /> {course.enrolledCount} learners
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">{course.title}</h1>
            <p className="text-zinc-300 text-sm sm:text-base">{course.subtitle}</p>

            <div className="flex items-center gap-3 pt-2">
              <img src={course.instructor?.avatar} alt={course.instructor?.name} className="w-10 h-10 rounded-full border border-white/20" />
              <div>
                <p className="text-sm font-semibold">{course.instructor?.name}</p>
                <p className="text-xs text-zinc-400">{course.instructor?.headline}</p>
              </div>
            </div>
          </BlurFade>

          {/* Purchase / Enroll Card with BorderBeam */}
          <BlurFade delay={0.1}>
            <div className="relative rounded-2xl bg-card text-foreground border border-border overflow-hidden shadow-2xl">
              <BorderBeam size={90} duration={8} colorFrom="#6366f1" colorTo="#ec4899" />
              <div className="relative aspect-video bg-zinc-950">
                <img src={course.thumbnail} alt={course.title} className="w-full h-full object-cover opacity-85" />
                {course.previewVideoUrl && (
                  <button
                    onClick={() => setPreviewLesson({ title: `${course.title} — Preview`, videoUrl: course.previewVideoUrl })}
                    className="absolute inset-0 flex items-center justify-center bg-black/35 hover:bg-black/20 transition-colors cursor-pointer"
                  >
                    <div className="w-14 h-14 rounded-full bg-white/95 text-indigo-600 flex items-center justify-center shadow-lg hover:scale-105 transition-transform">
                      <PlayCircle className="w-8 h-8" />
                    </div>
                  </button>
                )}
              </div>
              <div className="p-6 space-y-4">
                <div className="flex items-baseline gap-2">
                  {course.isFree ? (
                    <span className="text-3xl font-extrabold text-emerald-500">Free</span>
                  ) : (
                    <>
                      <span className="text-3xl font-extrabold">${basePrice}</span>
                      {course.discountPrice && course.discountPrice < course.price && (
                        <span className="text-sm text-muted-foreground line-through">${course.price}</span>
                      )}
                    </>
                  )}
                </div>

                {isEnrolled ? (
                  <Link to={`/learn/${course.slug}`} className="block">
                    <ShimmerButton background="rgba(79, 70, 229, 1)" className="w-full py-3">
                      <PlayCircle className="w-4 h-4" /> Continue Learning
                    </ShimmerButton>
                  </Link>
                ) : (
                  <ShimmerButton
                    onClick={handleEnroll}
                    disabled={enrolling}
                    background="rgba(79, 70, 229, 1)"
                    className="w-full py-3"
                  >
                    {enrolling ? 'Enrolling...' : course.isFree ? 'Enroll for Free' : 'Enroll Now'}
                  </ShimmerButton>
                )}

                <div className="space-y-2 text-xs text-muted-foreground pt-2 border-t border-border">
                  <p className="flex items-center gap-2"><Clock className="w-3.5 h-3.5 text-indigo-500" /> {formatDuration(course.totalDuration)} of structured content</p>
                  <p className="flex items-center gap-2"><ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Verifiable QR completion certificate</p>
                </div>
              </div>
            </div>
          </BlurFade>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 grid lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-10">
          {course.outcomes?.length > 0 && (
            <div className="p-6 rounded-2xl border border-border bg-card/70">
              <h2 className="text-lg font-bold mb-4">What you will learn</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {course.outcomes.map((o, i) => (
                  <div key={i} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                    <span>{o}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <h2 className="text-lg font-bold mb-2">About this course</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">{course.description}</p>
          </div>

          <div>
            <h2 className="text-lg font-bold mb-4">Course Curriculum</h2>
            <div className="space-y-3">
              {curriculum.map((sec) => (
                <div key={sec._id} className="rounded-2xl border border-border bg-card/60 overflow-hidden">
                  <div className="px-5 py-3.5 bg-muted/50 border-b border-border flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold">{sec.title}</h3>
                      {sec.description && <p className="text-xs text-muted-foreground">{sec.description}</p>}
                    </div>
                    <Badge>{sec.lessons?.length || 0} lessons</Badge>
                  </div>
                  <div className="divide-y divide-border/70">
                    {sec.lessons?.map((lesson) => (
                      <div key={lesson._id} className="px-5 py-3 flex items-center justify-between gap-3 text-sm">
                        <div className="flex items-center gap-3 min-w-0">
                          {lesson.type === 'video' ? (
                            <PlayCircle className="w-4 h-4 text-indigo-500 shrink-0" />
                          ) : lesson.type === 'quiz' ? (
                            <HelpCircle className="w-4 h-4 text-amber-500 shrink-0" />
                          ) : (
                            <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                          )}
                          <span className="truncate">{lesson.title}</span>
                          {lesson.isFreePreview && <Badge variant="emerald">Free Preview</Badge>}
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-xs text-muted-foreground">{Math.round((lesson.duration || 300) / 60)}m</span>
                          {lesson.isFreePreview && lesson.videoUrl ? (
                            <button
                              onClick={() => setPreviewLesson(lesson)}
                              className="text-xs font-medium text-indigo-500 hover:underline cursor-pointer"
                            >
                              Watch
                            </button>
                          ) : !isEnrolled ? (
                            <Lock className="w-3.5 h-3.5 text-muted-foreground" />
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-lg font-bold mb-4">Student Reviews ({reviews.length})</h2>
            {isEnrolled && (
              <form onSubmit={submitReview} className="p-4 rounded-2xl border border-border bg-card/70 mb-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">Leave a Review</span>
                  <select
                    value={reviewForm.rating}
                    onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                    className="h-8 px-2 rounded-lg text-xs bg-muted/60 border border-border"
                  >
                    {[5, 4, 3, 2, 1].map((r) => (
                      <option key={r} value={r}>{r} Stars</option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  placeholder="Headline (optional)"
                  value={reviewForm.title}
                  onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                  className="w-full h-9 px-3 rounded-xl text-xs bg-muted/60 border border-border"
                />
                <textarea
                  required
                  rows={2}
                  placeholder="Share your experience with this course..."
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  className="w-full p-3 rounded-xl text-xs bg-muted/60 border border-border"
                />
                <Button type="submit" size="sm">Submit Review</Button>
              </form>
            )}

            <div className="space-y-3">
              {reviews.map((rev) => (
                <div key={rev._id} className="p-4 rounded-2xl border border-border bg-card/50">
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <img src={rev.student?.avatar} alt={rev.student?.name} className="w-7 h-7 rounded-full" />
                      <span className="text-xs font-semibold">{rev.student?.name}</span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs text-amber-400">
                      <Star className="w-3.5 h-3.5 fill-amber-400" /> {rev.rating}.0
                    </span>
                  </div>
                  {rev.title && <p className="text-sm font-medium">{rev.title}</p>}
                  <p className="text-xs text-muted-foreground mt-1">{rev.comment}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <Modal
        isOpen={Boolean(previewLesson)}
        onClose={() => setPreviewLesson(null)}
        title={previewLesson?.title || 'Lesson Preview'}
        maxWidth="max-w-3xl"
      >
        {previewLesson?.videoUrl && (
          <video src={previewLesson.videoUrl} controls autoPlay className="w-full rounded-xl bg-black aspect-video" />
        )}
      </Modal>

      <Modal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        title="Complete Enrollment"
        subtitle="Demo Stripe-ready checkout with promo code validation"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-muted/60 border border-border">
            <p className="text-sm font-semibold">{course.title}</p>
            <div className="flex items-center justify-between text-xs text-muted-foreground mt-2">
              <span>Course Price</span>
              <span>${basePrice}</span>
            </div>
            {couponResult && (
              <div className="flex items-center justify-between text-xs text-emerald-500 mt-1">
                <span>Promo ({couponResult.coupon.code})</span>
                <span>-${couponResult.discountAmount}</span>
              </div>
            )}
            <div className="flex items-center justify-between text-sm font-bold mt-2 pt-2 border-t border-border">
              <span>Total Due</span>
              <span>${finalPrice}</span>
            </div>
          </div>

          <div className="flex gap-2">
            <div className="relative flex-1">
              <Tag className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder="Try WELCOME50 or FLAT20"
                className="w-full h-10 pl-9 pr-3 rounded-xl text-xs uppercase bg-muted/60 border border-border"
              />
            </div>
            <Button variant="outline" onClick={handleApplyCoupon}>Apply</Button>
          </div>

          <div className="p-3 rounded-xl border border-indigo-500/30 bg-indigo-500/5 text-xs text-indigo-400 flex items-center gap-2">
            <CreditCard className="w-4 h-4 shrink-0" />
            <span>Demo card ending in •••• 4242 will generate an instant invoice &amp; enrollment.</span>
          </div>

          <Button onClick={handleEnroll} loading={enrolling} className="w-full" size="lg">
            Pay ${finalPrice} &amp; Start Learning
          </Button>
        </div>
      </Modal>
    </div>
  );
}
