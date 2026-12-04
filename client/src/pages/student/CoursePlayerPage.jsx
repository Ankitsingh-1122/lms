import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Award,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  ExternalLink,
  FileText,
  HelpCircle,
  MessageSquare,
  PlayCircle,
  Sparkles,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { getSocket } from '../../services/socket';
import { useAuthStore } from '../../store/authStore';
import { usePlayerStore } from '../../store/playerStore';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Tabs } from '../../components/ui/Tabs';
import { MarkdownRenderer } from '../../components/ui/MarkdownRenderer';
import { VideoPlayer } from '../../components/player/VideoPlayer';
import { AiStudyCompanion } from '../../components/player/AiStudyCompanion';
import { QuizPlayer } from '../../components/player/QuizPlayer';
import { AssignmentView } from '../../components/player/AssignmentView';
import { ShineBorder } from '../../components/magicui/ShineBorder';
import { triggerCelebrationConfetti } from '../../components/magicui/ConfettiBurst';

function formatTimestamp(sec = 0) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function CoursePlayerPage() {
  const { slug } = useParams();
  const queryClient = useQueryClient();
  const videoRef = useRef(null);
  const user = useAuthStore((s) => s.user);
  const { playbackRate, setPlaybackRate, isAiDrawerOpen, setAiDrawerOpen, activeTab, setActiveTab } = usePlayerStore();

  const [activeLessonId, setActiveLessonId] = useState(null);
  const [showContentSummary, setShowContentSummary] = useState(false);
  const [noteInput, setNoteInput] = useState('');
  const [isBookmark, setIsBookmark] = useState(false);
  const [commentAuthor, setCommentAuthor] = useState('');
  const [qaTitle, setQaTitle] = useState('');
  const [qaContent, setQaContent] = useState('');
  const [replyDrafts, setReplyDrafts] = useState({});

  const { data, isLoading, error } = useQuery({
    queryKey: ['course-player', slug],
    queryFn: async () => (await api.get(`/learning/player/${slug}`)).data,
  });

  const course = data?.course;
  const curriculum = data?.curriculum || [];
  const progress = data?.progress || { completedLessons: [], lessonPositions: {}, percentComplete: 0 };
  const certificate = data?.certificate;

  const allLessons = useMemo(() => curriculum.flatMap((s) => s.lessons || []), [curriculum]);

  useEffect(() => {
    if (!activeLessonId && allLessons.length > 0) {
      const target = progress.lastLesson || allLessons[0]._id;
      setActiveLessonId(target);
    }
  }, [allLessons, activeLessonId, progress.lastLesson]);

  const activeLesson = useMemo(
    () => allLessons.find((l) => l._id === activeLessonId) || allLessons[0],
    [allLessons, activeLessonId]
  );

  // Notes & Discussions queries
  const { data: notesData } = useQuery({
    queryKey: ['lesson-notes', activeLesson?._id],
    queryFn: async () => (await api.get(`/learning/notes/${activeLesson._id}`)).data,
    enabled: Boolean(activeLesson?._id && user),
  });

  const { data: qaData } = useQuery({
    queryKey: ['lesson-qa', activeLesson?._id],
    queryFn: async () => (await api.get(`/learning/discussions/${activeLesson._id}`)).data,
    enabled: Boolean(activeLesson?._id),
  });

  // Socket.IO room join for real-time Q&A & course announcements
  useEffect(() => {
    const socket = getSocket();
    if (!socket || !activeLesson?._id || !course?._id) return;
    socket.emit('join:lesson', activeLesson._id);
    socket.emit('join:course', course._id);

    const refreshQA = () => queryClient.invalidateQueries({ queryKey: ['lesson-qa', activeLesson._id] });
    socket.on('discussion:new', refreshQA);
    socket.on('discussion:updated', refreshQA);

    return () => {
      socket.emit('leave:lesson', activeLesson._id);
      socket.off('discussion:new', refreshQA);
      socket.off('discussion:updated', refreshQA);
    };
  }, [activeLesson?._id, course?._id, queryClient]);

  // Keyboard shortcuts (Space, J, L) when not typing
  useEffect(() => {
    const onKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      const vid = videoRef.current;
      if (!vid) return;
      if (e.code === 'Space' || e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (vid.paused) vid.play();
        else vid.pause();
      } else if (e.key.toLowerCase() === 'j') {
        vid.currentTime = Math.max(0, vid.currentTime - 10);
      } else if (e.key.toLowerCase() === 'l') {
        vid.currentTime = Math.min(vid.duration || vid.currentTime + 10, vid.currentTime + 10);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (isLoading) return <div className="p-16 text-center text-sm text-slate-400">Loading course player...</div>;
  if (error || !course) {
    return (
      <div className="p-16 text-center space-y-4">
        <p className="text-sm text-rose-500">
          {error?.response?.data?.message || 'Please enroll in this course to access the full player.'}
        </p>
        <Link to={`/courses/${slug}`}>
          <Button size="sm">Back to Course Page</Button>
        </Link>
      </div>
    );
  }

  const completedSet = new Set((progress.completedLessons || []).map((id) => id.toString()));
  const isCompleted = activeLesson ? completedSet.has(activeLesson._id.toString()) : false;

  const savePosition = async (seconds) => {
    if (!activeLesson || !user) return;
    try {
      await api.post('/learning/progress/position', {
        courseId: course._id,
        lessonId: activeLesson._id,
        positionSeconds: seconds,
        studySeconds: 15,
      });
    } catch {
      // silent background sync
    }
  };

  const toggleComplete = async () => {
    if (!activeLesson) return;
    if (!user) {
      toast.error('Sign in to track lesson completion and XP');
      return;
    }
    try {
      const { data: res } = await api.post('/learning/progress/complete', {
        courseId: course._id,
        lessonId: activeLesson._id,
        completed: !isCompleted,
      });
      queryClient.invalidateQueries({ queryKey: ['course-player', slug] });
      queryClient.invalidateQueries({ queryKey: ['student-dashboard'] });
      if (res.xpAwarded > 0) toast.success(`Lesson complete! +${res.xpAwarded} XP`);
      if (res.certificate) {
        triggerCelebrationConfetti();
        toast.success(`Certificate unlocked: ${res.certificate.certificateId}!`, { duration: 5000 });
      }
    } catch {
      toast.error('Could not update lesson status');
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteInput.trim() || !activeLesson) return;
    if (!user) {
      toast.error('Sign in to save personal timestamped notes');
      return;
    }
    const timestampSeconds = Math.floor(videoRef.current?.currentTime || 0);
    await api.post('/learning/notes', {
      courseId: course._id,
      lessonId: activeLesson._id,
      timestampSeconds,
      content: noteInput,
      isBookmark,
    });
    setNoteInput('');
    setIsBookmark(false);
    queryClient.invalidateQueries({ queryKey: ['lesson-notes', activeLesson._id] });
    toast.success(`Saved note at ${formatTimestamp(timestampSeconds)}`);
  };

  const jumpToTimestamp = (sec) => {
    if (videoRef.current) {
      videoRef.current.currentTime = sec;
      videoRef.current.play().catch(() => {});
    }
  };

  const handleCreateDiscussion = async (e) => {
    e.preventDefault();
    if (!qaContent.trim() || !activeLesson) return;
    await api.post('/learning/discussions', {
      courseId: course._id,
      lessonId: activeLesson._id,
      title: qaTitle.trim() || 'Comment',
      authorName: user?.name || commentAuthor.trim() || 'Guest Learner',
      content: qaContent.trim(),
    });
    setQaTitle('');
    setQaContent('');
    queryClient.invalidateQueries({ queryKey: ['lesson-qa', activeLesson._id] });
    queryClient.invalidateQueries({ queryKey: ['course-comments', course._id] });
    toast.success('Comment posted!');
  };

  const handleReply = async (discussionId) => {
    const content = replyDrafts[discussionId];
    if (!content?.trim()) return;
    await api.post(`/learning/discussions/${discussionId}/reply`, {
      content,
      authorName: user?.name || commentAuthor.trim() || 'Guest Learner',
    });
    setReplyDrafts((p) => ({ ...p, [discussionId]: '' }));
    queryClient.invalidateQueries({ queryKey: ['lesson-qa', activeLesson._id] });
  };

  const summaryMarkdown =
    activeLesson?.content ||
    `### Video Summary: ${activeLesson?.title || course.title}\n\n${activeLesson?.description || course.description}`;

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col lg:flex-row">
      {/* Main Learning Canvas */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Player Bar */}
        <div className="px-4 sm:px-6 py-3 border-b border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link to={user ? '/dashboard/student' : '/courses'} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-900">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="min-w-0">
              <p className="text-xs text-slate-400 truncate">{course.title}</p>
              <h1 className="text-sm sm:text-base font-semibold truncate">{activeLesson?.title}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {certificate && (
              <Link to={`/verify/${certificate.certificateId}`}>
                <Badge variant="emerald" className="py-1 px-2.5">
                  <Award className="w-3.5 h-3.5" /> Certified
                </Badge>
              </Link>
            )}
            {user && (
              <Button variant="outline" size="sm" onClick={() => setAiDrawerOpen(true)} className="relative overflow-hidden">
                <ShineBorder shineColor={['#6366f1', '#ec4899']} borderWidth={1} duration={8} />
                <Sparkles className="w-3.5 h-3.5 text-indigo-500" /> AI Companion
              </Button>
            )}
            <Button variant={isCompleted ? 'outline' : 'primary'} size="sm" onClick={toggleComplete}>
              <CheckCircle2 className={`w-3.5 h-3.5 ${isCompleted ? 'text-emerald-500' : ''}`} />
              {isCompleted ? 'Completed' : 'Mark Complete'}
            </Button>
          </div>
        </div>

        {/* Media / Lesson Viewer */}
        <div className="p-4 sm:p-6 max-w-5xl w-full mx-auto space-y-6">
          {activeLesson?.type === 'video' && (
            <div className="space-y-4">
              <VideoPlayer
                key={activeLesson._id}
                videoRef={videoRef}
                src={activeLesson.videoUrl || '/uploads/sample-lesson.mp4'}
                poster={course.thumbnail}
                title={activeLesson.title}
                playbackRate={playbackRate}
                onPlaybackRateChange={setPlaybackRate}
                initialTime={progress.lessonPositions?.[activeLesson._id] || 0}
                onPause={(sec) => savePosition(sec)}
                onEnded={() => user && !isCompleted && toggleComplete()}
              />

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>Shortcuts: Space/K (Play/Pause) • J (-10s) • L (+10s)</span>
                {/* Below Video: "Content" button to toggle Video Summary */}
                <Button
                  variant={showContentSummary ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => setShowContentSummary((v) => !v)}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Content</span>
                  {showContentSummary ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </Button>
              </div>

              {showContentSummary && (
                <div className="p-6 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 space-y-4">
                  {activeLesson?.description && (
                    <p className="text-sm text-slate-600 dark:text-zinc-300">{activeLesson.description}</p>
                  )}
                  <div className="pt-3 border-t border-slate-100 dark:border-zinc-800">
                    <MarkdownRenderer content={summaryMarkdown} />
                  </div>
                </div>
              )}
            </div>
          )}

          {activeLesson?.type === 'article' && (
            <div className="p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60">
              <MarkdownRenderer content={activeLesson.content} />
            </div>
          )}

          {activeLesson?.type === 'pdf' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">PDF Document Viewer</span>
                <a
                  href={activeLesson.pdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-indigo-500 hover:underline"
                >
                  Open in new tab <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              <iframe
                src={activeLesson.pdfUrl}
                title={activeLesson.title}
                className="w-full h-[540px] rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white"
              />
            </div>
          )}

          {activeLesson?.type === 'quiz' && activeLesson.quiz && (
            <QuizPlayer
              quizId={activeLesson.quiz}
              onCompleted={() => queryClient.invalidateQueries({ queryKey: ['course-player', slug] })}
            />
          )}

          {activeLesson?.type === 'assignment' && activeLesson.assignment && (
            <AssignmentView assignmentId={activeLesson.assignment} />
          )}

          {/* Comment Section Directly Below Content Summary */}
          <div className="space-y-5 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-semibold flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-indigo-500" />
                Comments &amp; Lesson Discussion ({qaData?.discussions?.length || 0})
              </h3>

              {user && (
                <Tabs
                  activeTab={activeTab}
                  onChange={setActiveTab}
                  tabs={[
                    { id: 'qa', label: 'Comments', icon: MessageSquare, badge: qaData?.discussions?.length || 0 },
                    { id: 'notes', label: 'My Timestamps', icon: Bookmark, badge: notesData?.notes?.length || 0 },
                  ]}
                />
              )}
            </div>

            {(!user || activeTab !== 'notes') ? (
              <div className="space-y-5">
                <form onSubmit={handleCreateDiscussion} className="p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 space-y-3">
                  <h4 className="text-sm font-semibold">Leave a Comment</h4>
                  {!user && (
                    <input
                      type="text"
                      value={commentAuthor}
                      onChange={(e) => setCommentAuthor(e.target.value)}
                      placeholder="Your name (optional)"
                      className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
                    />
                  )}
                  <input
                    type="text"
                    value={qaTitle}
                    onChange={(e) => setQaTitle(e.target.value)}
                    placeholder="Headline / Topic (optional)..."
                    className="w-full h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
                  />
                  <textarea
                    required
                    rows={2}
                    value={qaContent}
                    onChange={(e) => setQaContent(e.target.value)}
                    placeholder="Share your thoughts or ask a question about this video..."
                    className="w-full p-3 rounded-xl text-sm bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
                  />
                  <Button type="submit" size="sm">Post Comment</Button>
                </form>

                <div className="space-y-4">
                  {(qaData?.discussions || []).map((d) => {
                    const authorDisplay = d.author?.name || d.authorName || 'Guest Learner';
                    const avatarSrc =
                      d.author?.avatar ||
                      `https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(authorDisplay)}`;
                    return (
                      <div key={d._id} className="p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <img src={avatarSrc} alt={authorDisplay} className="w-8 h-8 rounded-full" />
                            <div>
                              {d.title && d.title !== 'Comment' && (
                                <h4 className="text-sm font-semibold">{d.title}</h4>
                              )}
                              <p className="text-xs text-slate-400">
                                {authorDisplay} • {new Date(d.createdAt).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {d.isResolved && <Badge variant="emerald">Instructor Answered</Badge>}
                            {user && (
                              <button
                                onClick={async () => {
                                  await api.post(`/learning/discussions/${d._id}/upvote`);
                                  queryClient.invalidateQueries({ queryKey: ['lesson-qa', activeLesson._id] });
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-zinc-800 text-xs hover:border-indigo-500 cursor-pointer"
                              >
                                <ThumbsUp className="w-3.5 h-3.5" /> {d.upvotes?.length || 0}
                              </button>
                            )}
                          </div>
                        </div>

                        <p className="text-sm text-slate-600 dark:text-zinc-300">{d.content}</p>

                        {d.replies?.length > 0 && (
                          <div className="pl-4 border-l-2 border-indigo-500/30 space-y-2.5">
                            {d.replies.map((r) => (
                              <div key={r._id} className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-950 text-xs">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="font-semibold">{r.author?.name || r.authorName || 'Learner'}</span>
                                  {r.isInstructorAnswer && <Badge variant="indigo">Instructor</Badge>}
                                </div>
                                <p className="text-slate-600 dark:text-zinc-300">{r.content}</p>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="flex gap-2 pt-2">
                          <input
                            type="text"
                            value={replyDrafts[d._id] || ''}
                            onChange={(e) => setReplyDrafts((p) => ({ ...p, [d._id]: e.target.value }))}
                            placeholder="Write a helpful reply..."
                            className="flex-1 h-9 px-3 rounded-xl text-xs bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
                          />
                          <Button size="sm" variant="outline" onClick={() => handleReply(d._id)}>
                            Reply
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <form onSubmit={handleAddNote} className="p-4 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Capture a timestamped note at the current video second..."
                    className="flex-1 h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
                  />
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-500 px-2 cursor-pointer">
                    <input type="checkbox" checked={isBookmark} onChange={(e) => setIsBookmark(e.target.checked)} />
                    Bookmark
                  </label>
                  <Button type="submit" size="sm">Save Note</Button>
                </form>

                <div className="space-y-2">
                  {(notesData?.notes || []).map((n) => (
                    <div key={n._id} className="p-4 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <button
                          onClick={() => jumpToTimestamp(n.timestampSeconds)}
                          className="px-2.5 py-1 rounded-lg bg-indigo-500/15 text-indigo-500 text-xs font-mono font-semibold hover:bg-indigo-500 hover:text-white transition-colors cursor-pointer shrink-0"
                        >
                          {formatTimestamp(n.timestampSeconds)}
                        </button>
                        <div>
                          <p className="text-sm text-slate-700 dark:text-zinc-200">{n.content}</p>
                          {n.isBookmark && <Badge variant="amber" className="mt-1">Bookmark</Badge>}
                        </div>
                      </div>
                      <button
                        onClick={async () => {
                          await api.delete(`/learning/notes/${n._id}`);
                          queryClient.invalidateQueries({ queryKey: ['lesson-notes', activeLesson._id] });
                        }}
                        className="text-slate-400 hover:text-rose-500 p-1 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right Curriculum Sidebar */}
      <aside className="w-full lg:w-88 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 flex flex-col">
        <div className="p-4 border-b border-slate-200 dark:border-zinc-800">
          <div className="flex items-center justify-between text-xs font-semibold mb-2">
            <span>Course Progress</span>
            <span className="text-indigo-500">{progress.percentComplete || 0}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
            <div
              className="h-full bg-indigo-500 transition-all duration-300"
              style={{ width: `${progress.percentComplete || 0}%` }}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-zinc-900">
          {curriculum.map((sec) => (
            <div key={sec._id} className="py-2">
              <p className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                {sec.title}
              </p>
              <div>
                {sec.lessons.map((lesson) => {
                  const done = completedSet.has(lesson._id.toString());
                  const current = activeLesson?._id === lesson._id;
                  return (
                    <button
                      key={lesson._id}
                      onClick={() => setActiveLessonId(lesson._id)}
                      className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors cursor-pointer ${
                        current
                          ? 'bg-indigo-500/10 border-l-2 border-indigo-500'
                          : 'hover:bg-slate-50 dark:hover:bg-zinc-900/60'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className={`text-xs font-medium leading-snug ${current ? 'text-indigo-500' : ''}`}>
                          {lesson.title}
                        </p>
                        <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-400">
                          {lesson.type === 'video' ? (
                            <PlayCircle className="w-3 h-3" />
                          ) : lesson.type === 'quiz' ? (
                            <HelpCircle className="w-3 h-3" />
                          ) : (
                            <FileText className="w-3 h-3" />
                          )}
                          <span className="capitalize">{lesson.type}</span>
                          <span>• {Math.max(1, Math.round((lesson.duration || 300) / 60))}m</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </aside>

      {user && (
        <AiStudyCompanion
          isOpen={isAiDrawerOpen}
          onClose={() => setAiDrawerOpen(false)}
          courseId={course._id}
          lesson={activeLesson}
        />
      )}
    </div>
  );
}
