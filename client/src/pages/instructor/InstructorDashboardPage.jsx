import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  IndianRupee,
  ExternalLink,
  Megaphone,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Tabs } from '../../components/ui/Tabs';
import { Modal } from '../../components/ui/Modal';
import { Skeleton } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { MagicCard } from '../../components/magicui/MagicCard';
import { NumberTicker } from '../../components/magicui/NumberTicker';
import { BlurFade } from '../../components/magicui/BlurFade';
import { ShimmerButton } from '../../components/magicui/ShimmerButton';
import { DotPattern } from '../../components/magicui/DotPattern';

export function InstructorDashboardPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState('courses');
  const [createOpen, setCreateOpen] = useState(false);
  const [builderCourseId, setBuilderCourseId] = useState(null);
  const [gradingItem, setGradingItem] = useState(null);
  const [gradeForm, setGradeForm] = useState({ score: 90, feedback: '' });
  const [announceForm, setAnnounceForm] = useState({ courseId: '', title: '', message: '' });

  const [courseForm, setCourseForm] = useState({
    title: '',
    subtitle: '',
    description: '',
    category: 'Programming Languages',
    level: 'Beginner',
    price: 50,
    isFree: false,
    videoUrl: '/uploads/sample-lesson.mp4',
    summaryContent: '',
    status: 'published',
  });

  // Builder local state
  const [newSectionTitle, setNewSectionTitle] = useState('');
  const [lessonModal, setLessonModal] = useState({ open: false, sectionId: null });
  const [lessonForm, setLessonForm] = useState({
    title: '',
    type: 'video',
    description: '',
    content: '',
    videoUrl: '/uploads/sample-lesson.mp4',
    pdfUrl: '/api/resources/sample-guide.pdf',
    duration: 360,
    isFreePreview: false,
  });
  const [aiQuizLoading, setAiQuizLoading] = useState(false);

  const { data: analyticsData, isLoading } = useQuery({
    queryKey: ['instructor-analytics'],
    queryFn: async () => (await api.get('/instructor/analytics')).data,
  });

  const { data: gradingData } = useQuery({
    queryKey: ['grading-queue'],
    queryFn: async () => (await api.get('/assessments/grading-queue')).data,
  });

  const { data: builderData } = useQuery({
    queryKey: ['course-builder', builderCourseId],
    queryFn: async () => (await api.get(`/courses/${builderCourseId}/builder`)).data,
    enabled: Boolean(builderCourseId),
  });

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-80 w-full" />
      </div>
    );
  }

  const kpis = analyticsData?.kpis || {};
  const trends = analyticsData?.trends || [];
  const funnel = analyticsData?.funnel || [];
  const atRiskAlerts = analyticsData?.atRiskAlerts || [];
  const courses = analyticsData?.courses || [];
  const submissions = gradingData?.submissions || [];

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    try {
      await api.post('/courses', courseForm);
      toast.success('Course created and published to Catalog!');
      setCreateOpen(false);
      setCourseForm({
        title: '',
        subtitle: '',
        description: '',
        category: 'Programming Languages',
        level: 'Beginner',
        price: 50,
        isFree: false,
        videoUrl: '/uploads/sample-lesson.mp4',
        summaryContent: '',
        status: 'published',
      });
      queryClient.invalidateQueries({ queryKey: ['instructor-analytics'] });
      queryClient.invalidateQueries({ queryKey: ['catalog'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create course');
    }
  };

  const handleDeleteCourse = async (course) => {
    try {
      await api.delete(`/courses/${course._id}`);
      toast.success(`Removed "${course.title}"`);
      if (builderCourseId === course._id) setBuilderCourseId(null);
      queryClient.invalidateQueries({ queryKey: ['instructor-analytics'] });
      queryClient.invalidateQueries({ queryKey: ['catalog'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove course');
    }
  };

  const handleTogglePricing = async (course) => {
    const nextIsFree = !course.isFree;
    try {
      await api.patch(`/courses/${course._id}`, {
        isFree: nextIsFree,
        price: nextIsFree ? 0 : 50,
      });
      toast.success(`Updated "${course.title}" to ${nextIsFree ? 'Free' : 'Paid (₹50)'}`);
      queryClient.invalidateQueries({ queryKey: ['instructor-analytics'] });
      queryClient.invalidateQueries({ queryKey: ['catalog'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update course pricing');
    }
  };

  const handleTogglePublish = async (course) => {
    const nextStatus = course.status === 'published' ? 'draft' : 'published';
    try {
      await api.patch(`/courses/${course._id}`, { status: nextStatus });
      toast.success(`Course marked as ${nextStatus}`);
      queryClient.invalidateQueries({ queryKey: ['instructor-analytics'] });
      queryClient.invalidateQueries({ queryKey: ['catalog'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update course status');
    }
  };

  const handleAddSection = async (e) => {
    e.preventDefault();
    if (!newSectionTitle.trim()) return;
    await api.post(`/courses/${builderCourseId}/sections`, { title: newSectionTitle });
    setNewSectionTitle('');
    queryClient.invalidateQueries({ queryKey: ['course-builder', builderCourseId] });
    toast.success('Section added');
  };

  const moveSection = async (sections, idx, dir) => {
    const copy = [...sections];
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= copy.length) return;
    [copy[idx], copy[targetIdx]] = [copy[targetIdx], copy[idx]];
    await api.put('/courses/sections/reorder', { orderedIds: copy.map((s) => s._id) });
    queryClient.invalidateQueries({ queryKey: ['course-builder', builderCourseId] });
  };

  const moveLesson = async (lessons, idx, dir) => {
    const copy = [...lessons];
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= copy.length) return;
    [copy[idx], copy[targetIdx]] = [copy[targetIdx], copy[idx]];
    await api.put('/courses/lessons/reorder', { orderedIds: copy.map((l) => l._id) });
    queryClient.invalidateQueries({ queryKey: ['course-builder', builderCourseId] });
  };

  const handleCreateLesson = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/courses/sections/${lessonModal.sectionId}/lessons`, lessonForm);
      toast.success('Lesson created!');
      setLessonModal({ open: false, sectionId: null });
      queryClient.invalidateQueries({ queryKey: ['course-builder', builderCourseId] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not add lesson');
    }
  };

  const handleUploadAsset = async (e, targetField) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      const { data } = await api.post('/courses/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setLessonForm((prev) => ({ ...prev, [targetField]: data.url }));
      toast.success(`Uploaded (${data.provider})`);
    } catch {
      toast.error('Upload failed');
    }
  };

  const handleGenerateAiQuiz = async (lesson) => {
    setAiQuizLoading(true);
    try {
      const { data } = await api.post('/ai/generate-quiz', {
        lessonId: lesson._id,
        title: lesson.title,
        content: lesson.content || lesson.description || lesson.title,
        count: 5,
        saveToLesson: true,
      });
      toast.success(`Generated ${data.questions.length} MCQs (${data.provider})!`);
      queryClient.invalidateQueries({ queryKey: ['course-builder', builderCourseId] });
    } catch {
      toast.error('Failed to generate AI quiz');
    } finally {
      setAiQuizLoading(false);
    }
  };

  const handleGradeSubmit = async (e) => {
    e.preventDefault();
    await api.post(`/assessments/submissions/${gradingItem._id}/grade`, gradeForm);
    toast.success('Submission graded & student notified!');
    setGradingItem(null);
    queryClient.invalidateQueries({ queryKey: ['grading-queue'] });
    queryClient.invalidateQueries({ queryKey: ['instructor-analytics'] });
  };

  const handleSendAnnouncement = async (e) => {
    e.preventDefault();
    const courseId = announceForm.courseId || courses[0]?._id;
    if (!courseId) return toast.error('Create a course first');
    const { data } = await api.post('/instructor/announcements', { ...announceForm, courseId });
    toast.success(data.message);
    setAnnounceForm({ courseId, title: '', message: '' });
  };

  return (
    <div className="relative min-h-[calc(100vh-4rem)]">
      <DotPattern className="opacity-20 lab-bg" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8 relative z-10">
        <BlurFade>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">Instructor Studio</h1>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                Build curricula, generate AI quizzes, grade assignments, and monitor learner health
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={async () => {
                  const { data } = await api.post('/instructor/demo-revenue', { amount: 500 });
                  toast.success(data.message || 'Added ₹500 revenue!');
                  queryClient.invalidateQueries({ queryKey: ['instructor-analytics'] });
                  queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
                  queryClient.invalidateQueries({ queryKey: ['admin-sns-charts'] });
                }}
              >
                <IndianRupee className="w-3.5 h-3.5 text-emerald-500" /> +₹500 Demo Revenue
              </Button>
              <ShimmerButton onClick={() => setCreateOpen(true)} background="rgba(79, 70, 229, 1)">
                <Plus className="w-4 h-4" /> Create Course
              </ShimmerButton>
            </div>
          </div>
        </BlurFade>

        {/* KPI Cards with MagicCard + NumberTicker */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { label: 'Total Revenue', value: kpis.totalRevenue || 0, prefix: '₹', icon: IndianRupee, color: 'text-emerald-500' },
            { label: 'Unique Students', value: kpis.totalStudents || 0, icon: Users, color: 'text-indigo-500' },
            { label: 'Avg Completion', value: kpis.avgCompletion || 0, suffix: '%', icon: CheckCircle2, color: 'text-cyan-500' },
            { label: 'Pending Grading', value: kpis.pendingGradingCount || 0, icon: ClipboardCheck, color: 'text-amber-500' },
            { label: 'At-Risk Alerts', value: kpis.atRiskCount || 0, icon: AlertTriangle, color: 'text-rose-500' },
          ].map((card, i) => (
            <BlurFade key={card.label} delay={i * 0.04}>
              <MagicCard className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">{card.label}</span>
                  <card.icon className={`w-4 h-4 ${card.color}`} />
                </div>
                <p className="text-2xl font-bold mt-2">
                  {card.prefix || ''}
                  <NumberTicker value={card.value} />
                  {card.suffix || ''}
                </p>
              </MagicCard>
            </BlurFade>
          ))}
        </div>

      <Tabs
        activeTab={tab}
        onChange={setTab}
        tabs={[
          { id: 'courses', label: 'Course Control (Add / Remove)', icon: BookOpen, badge: courses.length },
          { id: 'analytics', label: 'Analytics & At-Risk', icon: BarChart3 },
          { id: 'grading', label: 'Grading Queue', icon: ClipboardCheck, badge: kpis.pendingGradingCount || 0 },
          { id: 'announce', label: 'Announcements', icon: Megaphone },
        ]}
      />

      {tab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60">
              <h3 className="text-sm font-semibold mb-4">Revenue &amp; Enrollment Trend (6 Months)</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trends}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Area type="monotone" dataKey="revenue" stroke="#6366f1" fill="#6366f1" fillOpacity={0.2} name="Revenue (₹)" />
                    <Area type="monotone" dataKey="enrollments" stroke="#10b981" fill="#10b981" fillOpacity={0.15} name="Enrollments" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="p-6 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60">
              <h3 className="text-sm font-semibold mb-4">Lesson Completion Funnel</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={funnel}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} />
                    <XAxis dataKey="lesson" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="completions" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* At-Risk Student Alerts */}
          <div className="p-6 rounded-2xl border border-rose-500/30 bg-white dark:bg-zinc-900/60">
            <div className="flex items-center gap-2 mb-4">
              <AlertTriangle className="w-5 h-5 text-rose-500" />
              <div>
                <h3 className="text-sm font-semibold">Smart At-Risk Student Detection</h3>
                <p className="text-xs text-slate-500">Students inactive &gt;7 days or scoring below 60% on assessments</p>
              </div>
            </div>

            {atRiskAlerts.length === 0 ? (
              <p className="text-xs text-slate-500">All enrolled students are currently on track!</p>
            ) : (
              <div className="space-y-3">
                {atRiskAlerts.map((alert) => (
                  <div key={`${alert.studentId}-${alert.courseId}`} className="p-4 rounded-xl border border-slate-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <img src={alert.studentAvatar} alt={alert.studentName} className="w-9 h-9 rounded-full" />
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-semibold">{alert.studentName}</p>
                          <Badge variant={alert.riskLevel === 'high' ? 'rose' : 'amber'}>{alert.riskLevel} risk</Badge>
                        </div>
                        <p className="text-xs text-slate-500">
                          {alert.courseTitle} • Progress {alert.completionPercent}%
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {alert.reasons.map((r, i) => (
                        <Badge key={i} variant="rose">{r}</Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'courses' && (
        <div className="space-y-5">
          <div className="p-4 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold">Full Course Catalog Control</h3>
              <p className="text-xs text-muted-foreground">
                Add new courses, remove existing courses, switch Free / ₹50 Paid pricing, or edit video &amp; summary lessons
              </p>
            </div>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="w-4 h-4" /> Add New Course
            </Button>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((c) => (
              <div key={c._id} className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 overflow-hidden flex flex-col">
                <div className="relative aspect-video bg-muted">
                  <img src={c.thumbnail} alt={c.title} className="w-full h-full object-cover" />
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <Badge variant={c.status === 'published' ? 'emerald' : 'amber'}>
                      {c.status}
                    </Badge>
                    <Badge variant={c.isFree ? 'indigo' : 'amber'}>
                      {c.isFree ? 'Free' : `₹${c.price}`}
                    </Badge>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-400 mb-1">
                      <span>{c.category}</span>
                      <span>{c.totalLessons || 0} lessons • {c.enrolledCount || 0} enrolled</span>
                    </div>
                    <h3 className="font-semibold line-clamp-2">{c.title}</h3>
                    {c.subtitle && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{c.subtitle}</p>}
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" className="flex-1" onClick={() => setBuilderCourseId(c._id)}>
                        Curriculum Builder
                      </Button>
                      <Link to={`/courses/${c.slug}`}>
                        <Button size="sm" variant="outline" title="Open Course Page">
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Button>
                      </Link>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1"
                        onClick={() => handleTogglePricing(c)}
                      >
                        {c.isFree ? 'Set Paid (₹50)' : 'Make Free'}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleTogglePublish(c)}
                      >
                        {c.status === 'published' ? 'Unpublish' : 'Publish'}
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => handleDeleteCourse(c)}
                        title="Remove Course"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'grading' && (
        <div className="space-y-4">
          {submissions.length === 0 ? (
            <EmptyState title="Grading queue is clear" description="Student assignment submissions will appear here." />
          ) : (
            submissions.map((sub) => (
              <div key={sub._id} className="p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1 max-w-2xl">
                  <div className="flex items-center gap-2">
                    <Badge variant={sub.status === 'graded' ? 'emerald' : 'amber'}>{sub.status}</Badge>
                    <span className="text-sm font-semibold">{sub.assignment?.title}</span>
                    <span className="text-xs text-slate-400">• {sub.course?.title}</span>
                  </div>
                  <p className="text-xs text-slate-500">Student: {sub.student?.name} ({sub.student?.email})</p>
                  {sub.textContent && <p className="text-xs text-slate-600 dark:text-zinc-300 mt-1">{sub.textContent}</p>}
                  {sub.linkUrl && (
                    <a href={sub.linkUrl} target="_blank" rel="noreferrer" className="text-xs text-indigo-500 hover:underline block">
                      {sub.linkUrl}
                    </a>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  {sub.score !== undefined && (
                    <span className="text-sm font-bold text-emerald-500">
                      {sub.score}/{sub.assignment?.maxScore || 100}
                    </span>
                  )}
                  <Button
                    size="sm"
                    onClick={() => {
                      setGradingItem(sub);
                      setGradeForm({ score: sub.score ?? 90, feedback: sub.feedback ?? '' });
                    }}
                  >
                    {sub.status === 'graded' ? 'Update Grade' : 'Grade Now'}
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'announce' && (
        <form onSubmit={handleSendAnnouncement} className="max-w-2xl p-6 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 space-y-4">
          <h3 className="text-base font-semibold">Broadcast Real-Time Course Announcement</h3>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Course</label>
            <select
              value={announceForm.courseId || courses[0]?._id || ''}
              onChange={(e) => setAnnounceForm({ ...announceForm, courseId: e.target.value })}
              className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
            >
              {courses.map((c) => (
                <option key={c._id} value={c._id}>{c.title}</option>
              ))}
            </select>
          </div>
          <input
            type="text"
            required
            value={announceForm.title}
            onChange={(e) => setAnnounceForm({ ...announceForm, title: e.target.value })}
            placeholder="Announcement headline..."
            className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
          />
          <textarea
            required
            rows={4}
            value={announceForm.message}
            onChange={(e) => setAnnounceForm({ ...announceForm, message: e.target.value })}
            placeholder="Write your announcement for enrolled students..."
            className="w-full p-3 rounded-xl text-sm bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
          />
          <Button type="submit">
            <Megaphone className="w-4 h-4" /> Broadcast Announcement
          </Button>
        </form>
      )}

      {/* Create Course Modal */}
      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Add New Course">
        <form onSubmit={handleCreateCourse} className="space-y-4">
          <input
            type="text"
            required
            value={courseForm.title}
            onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
            placeholder="Course Title (e.g. Data Structures in C++)"
            className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
          />
          <input
            type="text"
            value={courseForm.subtitle}
            onChange={(e) => setCourseForm({ ...courseForm, subtitle: e.target.value })}
            placeholder="Short Subtitle"
            className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
          />
          <textarea
            required
            rows={3}
            value={courseForm.description}
            onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
            placeholder="Course description..."
            className="w-full p-3 rounded-xl text-sm bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={courseForm.category}
              onChange={(e) => setCourseForm({ ...courseForm, category: e.target.value })}
              className="h-10 px-3 rounded-xl text-xs bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
            >
              {['AI & Machine Learning', 'Programming Languages', 'Web Development', 'UI/UX Design', 'Cloud & DevOps', 'Cybersecurity'].map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            <select
              value={courseForm.level}
              onChange={(e) => setCourseForm({ ...courseForm, level: e.target.value })}
              className="h-10 px-3 rounded-xl text-xs bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
            >
              {['Beginner', 'Intermediate', 'Advanced'].map((lvl) => (
                <option key={lvl} value={lvl}>{lvl}</option>
              ))}
            </select>
          </div>
          <input
            type="text"
            value={courseForm.videoUrl}
            onChange={(e) => setCourseForm({ ...courseForm, videoUrl: e.target.value })}
            placeholder="Demo Video URL (default: /uploads/sample-lesson.mp4)"
            className="w-full h-10 px-3 rounded-xl text-xs bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
          />
          <textarea
            rows={2}
            value={courseForm.summaryContent}
            onChange={(e) => setCourseForm({ ...courseForm, summaryContent: e.target.value })}
            placeholder="Video Summary (shown when clicking 'Content' below video — optional)"
            className="w-full p-3 rounded-xl text-xs bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
          />
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-muted-foreground">₹</span>
              <input
                type="number"
                min={0}
                disabled={courseForm.isFree}
                value={courseForm.isFree ? 0 : courseForm.price}
                onChange={(e) => setCourseForm({ ...courseForm, price: Number(e.target.value) })}
                className="w-28 h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
              />
            </div>
            <label className="text-xs flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={courseForm.isFree}
                onChange={(e) => setCourseForm({ ...courseForm, isFree: e.target.checked })}
              />
              Free Course (₹0)
            </label>
          </div>
          <Button type="submit" className="w-full">Publish Course Now</Button>
        </form>
      </Modal>

      {/* Curriculum Builder Modal */}
      <Modal
        isOpen={Boolean(builderCourseId)}
        onClose={() => setBuilderCourseId(null)}
        title={`Curriculum Builder: ${builderData?.course?.title || ''}`}
        subtitle="Reorder modules/lessons, upload resources, or AI-generate quizzes"
        maxWidth="max-w-3xl"
      >
        <div className="space-y-5">
          <form onSubmit={handleAddSection} className="flex gap-2">
            <input
              type="text"
              value={newSectionTitle}
              onChange={(e) => setNewSectionTitle(e.target.value)}
              placeholder="New module / section title..."
              className="flex-1 h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
            />
            <Button type="submit" size="sm"><Plus className="w-4 h-4" /> Add Section</Button>
          </form>

          <div className="space-y-4">
            {(builderData?.curriculum || []).map((sec, sIdx, secArr) => (
              <div key={sec._id} className="rounded-2xl border border-slate-200 dark:border-zinc-800 overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 dark:bg-zinc-950 flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{sec.title}</span>
                  <div className="flex items-center gap-1">
                    <button onClick={() => moveSection(secArr, sIdx, -1)} className="p-1 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded cursor-pointer">
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => moveSection(secArr, sIdx, 1)} className="p-1 hover:bg-slate-200 dark:hover:bg-zinc-800 rounded cursor-pointer">
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setLessonModal({ open: true, sectionId: sec._id })}
                    >
                      <Plus className="w-3.5 h-3.5" /> Lesson
                    </Button>
                    <button
                      onClick={async () => {
                        await api.delete(`/courses/sections/${sec._id}`);
                        queryClient.invalidateQueries({ queryKey: ['course-builder', builderCourseId] });
                      }}
                      className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {sec.lessons.map((l, lIdx, lArr) => (
                    <div key={l._id} className="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <Badge>{l.type}</Badge>
                        <span className="font-medium truncate">{l.title}</span>
                        {l.quizData && <Badge variant="indigo">{l.quizData.questions?.length} MCQs</Badge>}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {l.type === 'quiz' && (
                          <Button
                            size="sm"
                            variant="outline"
                            loading={aiQuizLoading}
                            onClick={() => handleGenerateAiQuiz(l)}
                          >
                            <Sparkles className="w-3 h-3 text-indigo-500" /> AI Quiz
                          </Button>
                        )}
                        <button onClick={() => moveLesson(lArr, lIdx, -1)} className="p-1 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded cursor-pointer">
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => moveLesson(lArr, lIdx, 1)} className="p-1 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded cursor-pointer">
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={async () => {
                            await api.delete(`/courses/lessons/${l._id}`);
                            queryClient.invalidateQueries({ queryKey: ['course-builder', builderCourseId] });
                          }}
                          className="p-1 text-rose-500 hover:bg-rose-500/10 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </Modal>

      {/* Add Lesson Modal */}
      <Modal
        isOpen={lessonModal.open}
        onClose={() => setLessonModal({ open: false, sectionId: null })}
        title="Add Lesson"
      >
        <form onSubmit={handleCreateLesson} className="space-y-3">
          <input
            type="text"
            required
            value={lessonForm.title}
            onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
            placeholder="Lesson Title"
            className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
          />
          <select
            value={lessonForm.type}
            onChange={(e) => setLessonForm({ ...lessonForm, type: e.target.value })}
            className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
          >
            <option value="video">Video Lesson</option>
            <option value="article">Markdown Article</option>
            <option value="pdf">PDF Resource</option>
            <option value="quiz">Graded Quiz (AI-ready)</option>
            <option value="assignment">Assignment with Rubric</option>
          </select>

          {lessonForm.type === 'video' && (
            <div className="space-y-2">
              <input
                type="text"
                value={lessonForm.videoUrl}
                onChange={(e) => setLessonForm({ ...lessonForm, videoUrl: e.target.value })}
                placeholder="Video URL"
                className="w-full h-10 px-3 rounded-xl text-xs bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
              />
              <label className="inline-flex items-center gap-2 text-xs text-indigo-500 cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Or upload video file
                <input type="file" accept="video/*" className="hidden" onChange={(e) => handleUploadAsset(e, 'videoUrl')} />
              </label>
            </div>
          )}

          {lessonForm.type === 'pdf' && (
            <label className="inline-flex items-center gap-2 text-xs text-indigo-500 cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Upload PDF (or uses default reference PDF)
              <input type="file" accept="application/pdf" className="hidden" onChange={(e) => handleUploadAsset(e, 'pdfUrl')} />
            </label>
          )}

          <textarea
            rows={4}
            value={lessonForm.content}
            onChange={(e) => setLessonForm({ ...lessonForm, content: e.target.value })}
            placeholder="Lesson notes / Markdown body / Transcript (used by AI Companion & Quiz Generator)..."
            className="w-full p-3 rounded-xl text-xs bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
          />

          <Button type="submit" className="w-full">Save Lesson</Button>
        </form>
      </Modal>

      {/* Grade Submission Modal */}
      <Modal
        isOpen={Boolean(gradingItem)}
        onClose={() => setGradingItem(null)}
        title={`Grade: ${gradingItem?.student?.name || ''}`}
        subtitle={gradingItem?.assignment?.title}
      >
        <form onSubmit={handleGradeSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Score (Max {gradingItem?.assignment?.maxScore || 100})
            </label>
            <input
              type="number"
              min={0}
              max={gradingItem?.assignment?.maxScore || 100}
              required
              value={gradeForm.score}
              onChange={(e) => setGradeForm({ ...gradeForm, score: Number(e.target.value) })}
              className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Instructor Feedback</label>
            <textarea
              rows={3}
              required
              value={gradeForm.feedback}
              onChange={(e) => setGradeForm({ ...gradeForm, feedback: e.target.value })}
              placeholder="Constructive rubric feedback..."
              className="w-full p-3 rounded-xl text-sm bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
            />
          </div>
          <Button type="submit" className="w-full">Save Grade &amp; Notify Student</Button>
        </form>
      </Modal>
      </div>
    </div>
  );
}
