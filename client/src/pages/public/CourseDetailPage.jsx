import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  CreditCard,
  FileText,
  HelpCircle,
  Lock,
  MessageSquare,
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
import { MarkdownRenderer } from '../../components/ui/MarkdownRenderer';
import { VideoPlayer } from '../../components/player/VideoPlayer';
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
  const [showContentSummary, setShowContentSummary] = useState(false);
  const [commentName, setCommentName] = useState('');
  const [commentText, setCommentText] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['course-detail', slug],
    queryFn: async () => (await api.get(`/courses/${slug}`)).data,
  });

  const course = data?.course;
  const curriculum = data?.curriculum || [];
  const reviews = data?.reviews || [];
  const isEnrolled = data?.isEnrolled;

  const { data: commentsData } = useQuery({
    queryKey: ['course-comments', course?._id],
    queryFn: async () => (await api.get(`/courses/${course._id}/comments`)).data,
    enabled: Boolean(course?._id),
  });

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!course) return <div className="p-16 text-center text-muted-foreground">Course not found</div>;

  const basePrice = course.isFree ? 0 : course.discountPrice ?? course.price;
  const finalPrice = couponResult ? couponResult.finalAmount : basePrice;

  const allLessons = curriculum.flatMap((sec) => sec.lessons || []);
  const primaryVideoLesson = allLessons.find((l) => l.type === 'video') || allLessons[0];
  const activeVideoUrl =
    primaryVideoLesson?.videoUrl || course.previewVideoUrl || '/uploads/sample-lesson.mp4';

  const summaryMarkdown =
    primaryVideoLesson?.content ||
    `### Video Summary: ${course.title}\n\n${course.description}\n\n${
      course.outcomes?.length
        ? course.outcomes.map((o) => `- ${o}`).join('\n')
        : ''
    }`;

  const comments = commentsData?.comments || [];

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    try {
      const { data: res } = await api.post('/commerce/coupons/validate', {
        code: couponCode,
        courseId: course._id,
      });
      setCouponResult(res);
      toast.success(`Coupon ${res.coupon.code} applied! Saved ₹${res.discountAmount}`);
    } catch (err) {
      setCouponResult(null);
      toast.error(err.response?.data?.message || 'Invalid coupon');
    }
  };

  const handleEnroll = async () => {
    if (course.isFree && !user) {
      toast.success('Free course unlocked! Launching video player...');
      navigate(`/learn/${course.slug}`);
      return;
    }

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

  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setPostingComment(true);
    try {
      await api.post(`/courses/${course._id}/comments`, {
        content: commentText.trim(),
        authorName: user?.name || commentName.trim() || 'Guest Learner',
        lessonId: primaryVideoLesson?._id,
      });
      setCommentText('');
      toast.success('Comment posted!');
      queryClient.invalidateQueries({ queryKey: ['course-comments', course._id] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not post comment');
    } finally {
      setPostingComment(false);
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
              <Badge variant={course.isFree ? 'emerald' : 'amber'}>
                {course.isFree ? 'Free Course' : `Paid • ₹${basePrice}`}
              </Badge>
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
                <a
                  href="#course-video-section"
                  className="absolute inset-0 flex items-center justify-center bg-black/35 hover:bg-black/20 transition-colors cursor-pointer"
                >
                  <div className="w-14 h-14 rounded-full bg-white/95 text-indigo-600 flex items-center justify-center shadow-lg hover:scale-105 transition-transform">
                    <PlayCircle className="w-8 h-8" />
                  </div>
                </a>
              </div>
              <div className="p-6 space-y-4">
                <div className="flex items-baseline gap-2">
                  {course.isFree ? (
                    <span className="text-3xl font-extrabold text-emerald-500">Free</span>
                  ) : (
                    <>
                      <span className="text-3xl font-extrabold">₹{basePrice}</span>
                      {course.discountPrice && course.discountPrice < course.price && (
                        <span className="text-sm text-muted-foreground line-through">₹{course.price}</span>
                      )}
                    </>
                  )}
                </div>

                {isEnrolled || course.isFree ? (
                  <div className="space-y-2">
                    {course.isFree && !isEnrolled && user && (
                      <ShimmerButton
                        onClick={handleEnroll}
                        disabled={enrolling}
                        background="rgba(79, 70, 229, 1)"
                        className="w-full py-3"
                      >
                        {enrolling ? 'Enrolling...' : 'Enroll for Free'}
                      </ShimmerButton>
                    )}
                    <Link to={`/learn/${course.slug}`} className="block">
                      <ShimmerButton background="rgba(79, 70, 229, 1)" className="w-full py-3">
                        <PlayCircle className="w-4 h-4" /> {isEnrolled ? 'Continue Learning' : 'Open Full Course Player'}
                      </ShimmerButton>
                    </Link>
                  </div>
                ) : (
                  <ShimmerButton
                    onClick={handleEnroll}
                    disabled={enrolling}
                    background="rgba(79, 70, 229, 1)"
                    className="w-full py-3"
                  >
                    {enrolling ? 'Enrolling...' : `Enroll Now • ₹${basePrice}`}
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
          {/* Course Video Player + Content Summary Button + Comment Section */}
          <div id="course-video-section" className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold flex items-center gap-2">
                  <PlayCircle className="w-5 h-5 text-indigo-500" />
                  {primaryVideoLesson?.title || `${course.title} — Demo Video`}
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {course.isFree || isEnrolled
                    ? 'Full video unlocked — adjust speed, toggle captions, or switch to big screen below.'
                    : `Course Demo Preview — Enroll for ₹${basePrice} to unlock full course certification & tracking.`}
                </p>
              </div>
            </div>

            <VideoPlayer
              src={activeVideoUrl}
              poster={course.thumbnail}
              title={primaryVideoLesson?.title || course.title}
            />

            {/* "Content" Button to reveal Video Summary */}
            <div className="pt-1">
              <Button
                variant={showContentSummary ? 'primary' : 'outline'}
                onClick={() => setShowContentSummary((prev) => !prev)}
                className="gap-2"
              >
                <FileText className="w-4 h-4" />
                <span>Content</span>
                {showContentSummary ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </Button>

              {showContentSummary && (
                <div className="mt-4 p-6 rounded-2xl border border-border bg-card/80 space-y-3">
                  {primaryVideoLesson?.description && (
                    <p className="text-sm text-muted-foreground">{primaryVideoLesson.description}</p>
                  )}
                  <div className="pt-2 border-t border-border">
                    <MarkdownRenderer content={summaryMarkdown} />
                  </div>
                </div>
              )}
            </div>

            {/* Comment Section right after Content Summary */}
            <div className="pt-4 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-indigo-500" />
                  Comments ({comments.length})
                </h3>
              </div>

              <form onSubmit={handlePostComment} className="p-5 rounded-2xl border border-border bg-card/70 space-y-3">
                {!user && (
                  <input
                    type="text"
                    value={commentName}
                    onChange={(e) => setCommentName(e.target.value)}
                    placeholder="Your name (optional)"
                    className="w-full h-9 px-3 rounded-xl text-xs bg-muted/60 border border-border focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                  />
                )}
                <textarea
                  required
                  rows={3}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write a comment or question about this video..."
                  className="w-full p-3 rounded-xl text-xs sm:text-sm bg-muted/60 border border-border focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
                <div className="flex justify-end">
                  <Button type="submit" size="sm" loading={postingComment}>
                    Post Comment
                  </Button>
                </div>
              </form>

              <div className="space-y-3">
                {comments.length === 0 ? (
                  <p className="text-xs text-muted-foreground p-4 rounded-xl border border-border bg-card/40">
                    No comments yet. Be the first to share your thoughts on this lesson!
                  </p>
                ) : (
                  comments.map((c) => {
                    const displayName = c.author?.name || c.authorName || 'Guest Learner';
                    const avatarUrl =
                      c.author?.avatar ||
                      `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(displayName)}`;
                    return (
                      <div key={c._id} className="p-4 rounded-2xl border border-border bg-card/50 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5">
                            <img src={avatarUrl} alt={displayName} className="w-7 h-7 rounded-full border border-border" />
                            <div>
                              <span className="text-xs font-semibold text-foreground">{displayName}</span>
                              {c.author?.role === 'instructor' && (
                                <Badge variant="indigo" className="ml-2">Instructor</Badge>
                              )}
                            </div>
                          </div>
                          <span className="text-[11px] text-muted-foreground">
                            {new Date(c.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{c.content}</p>
                        {c.replies?.length > 0 && (
                          <div className="pl-3 border-l-2 border-indigo-500/30 space-y-2 pt-1">
                            {c.replies.map((r) => (
                              <div key={r._id} className="p-2.5 rounded-xl bg-muted/40 text-xs">
                                <span className="font-semibold text-foreground">
                                  {r.author?.name || r.authorName || 'Learner'}:{' '}
                                </span>
                                <span className="text-muted-foreground">{r.content}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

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
                          {(lesson.isFreePreview || course.isFree) && <Badge variant="emerald">Unlocked</Badge>}
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-xs text-muted-foreground">{Math.round((lesson.duration || 300) / 60)}m</span>
                          {(lesson.isFreePreview || course.isFree || isEnrolled) && lesson.videoUrl ? (
                            <button
                              onClick={() => setPreviewLesson(lesson)}
                              className="text-xs font-medium text-indigo-500 hover:underline cursor-pointer"
                            >
                              Watch
                            </button>
                          ) : !isEnrolled && !course.isFree ? (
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
          <VideoPlayer src={previewLesson.videoUrl} title={previewLesson.title} />
        )}
      </Modal>

      <Modal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        title="Complete Enrollment"
        subtitle="Instant enrollment checkout in Indian Rupees (₹)"
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-muted/60 border border-border">
            <p className="text-sm font-semibold">{course.title}</p>
            <div className="flex items-center justify-between text-xs text-muted-foreground mt-2">
              <span>Course Price</span>
              <span>₹{basePrice}</span>
            </div>
            {couponResult && (
              <div className="flex items-center justify-between text-xs text-emerald-500 mt-1">
                <span>Promo ({couponResult.coupon.code})</span>
                <span>-₹{couponResult.discountAmount}</span>
              </div>
            )}
            <div className="flex items-center justify-between text-sm font-bold mt-2 pt-2 border-t border-border">
              <span>Total Due</span>
              <span>₹{finalPrice}</span>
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
            <span>Demo payment (₹{finalPrice}) will generate an instant invoice &amp; unlock full course access.</span>
          </div>

          <Button onClick={handleEnroll} loading={enrolling} className="w-full" size="lg">
            Pay ₹{finalPrice} &amp; Start Learning
          </Button>
        </div>
      </Modal>
    </div>
  );
}
