import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Award,
  BookOpen,
  Download,
  ExternalLink,
  Flame,
  PlayCircle,
  Receipt,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import api from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Tabs } from '../../components/ui/Tabs';
import { Skeleton } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { MagicCard } from '../../components/magicui/MagicCard';
import { ShineBorder } from '../../components/magicui/ShineBorder';
import { BorderBeam } from '../../components/magicui/BorderBeam';
import { NumberTicker } from '../../components/magicui/NumberTicker';
import { BlurFade } from '../../components/magicui/BlurFade';
import { DotPattern } from '../../components/magicui/DotPattern';

function DailyGoalRing({ current = 0, target = 30 }) {
  const pct = Math.min(100, Math.round((current / Math.max(1, target)) * 100));
  const r = 34;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;

  return (
    <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
      <svg className="w-24 h-24 -rotate-90">
        <circle cx="48" cy="48" r={r} stroke="currentColor" strokeWidth="7" fill="transparent" className="text-muted" />
        <circle
          cx="48"
          cy="48"
          r={r}
          stroke="currentColor"
          strokeWidth="7"
          fill="transparent"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="text-indigo-500 transition-all duration-700"
        />
      </svg>
      <div className="absolute text-center">
        <p className="text-sm font-bold text-foreground">{pct}%</p>
        <p className="text-[10px] text-muted-foreground">{current}/{target}m</p>
      </div>
    </div>
  );
}

export function StudentDashboardPage() {
  const user = useAuthStore((s) => s.user);
  const [tab, setTab] = useState('courses');

  const { data, isLoading } = useQuery({
    queryKey: ['student-dashboard'],
    queryFn: async () => (await api.get('/learning/dashboard')).data,
  });

  const { data: ordersData } = useQuery({
    queryKey: ['my-orders'],
    queryFn: async () => (await api.get('/commerce/orders/mine')).data,
    enabled: tab === 'orders',
  });

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  const stats = data?.stats || {};
  const enrolledCourses = data?.enrolledCourses || [];
  const certificates = data?.certificates || [];
  const leaderboard = data?.leaderboard || [];
  const recommendations = data?.recommendations || {};
  const heatmap = stats.heatmap || [];
  const xpIntoLevel = (stats.xp || 0) % 250;

  return (
    <div className="relative min-h-[calc(100vh-4rem)]">
      <DotPattern className="opacity-25 lab-bg" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8 relative z-10">
        {/* Top Banner */}
        <BlurFade>
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 relative p-6 rounded-2xl border border-border bg-card/85 backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-6 overflow-hidden">
              <BorderBeam size={90} duration={10} colorFrom="#6366f1" colorTo="#38bdf8" />
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Badge variant="indigo">Level {stats.level || 1}</Badge>
                  <Badge variant="amber">
                    <Flame className="w-3 h-3" /> {stats.streakDays || 0} Day Streak
                  </Badge>
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                  Welcome back, {user?.name?.split(' ')[0]}
                </h1>
                <p className="text-xs text-muted-foreground">
                  <NumberTicker value={stats.xp || 0} className="font-semibold text-foreground" /> Total XP • {250 - xpIntoLevel} XP to Level {(stats.level || 1) + 1}
                </p>
                <div className="w-full max-w-xs h-2 rounded-full bg-muted overflow-hidden mt-2">
                  <div
                    className="h-full bg-gradient-to-r from-indigo-500 via-violet-500 to-pink-500 rounded-full transition-all duration-500"
                    style={{ width: `${Math.round((xpIntoLevel / 250) * 100)}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-4 p-4 rounded-2xl bg-muted/50 border border-border">
                <DailyGoalRing current={stats.todayMinutes || 0} target={stats.dailyGoalMinutes || 30} />
                <div>
                  <p className="text-xs font-semibold flex items-center gap-1 text-foreground">
                    <Target className="w-3.5 h-3.5 text-indigo-500" /> Daily Goal
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    {stats.todayMinutes || 0} of {stats.dailyGoalMinutes || 30} min studied today
                  </p>
                </div>
              </div>
            </div>

            {/* Badges */}
            <MagicCard className="p-6" innerClassName="flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-amber-500" /> Earned Badges ({stats.badges?.length || 0})
                </h2>
                <span className="text-xs text-muted-foreground">{stats.certificatesCount || 0} Certificates</span>
              </div>
              {stats.badges?.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {stats.badges.map((b) => (
                    <div
                      key={b.id}
                      title={b.description}
                      className="px-3 py-1.5 rounded-xl bg-indigo-500/10 border border-indigo-500/25 text-xs font-medium text-indigo-500 dark:text-indigo-300 flex items-center gap-1.5"
                    >
                      <Award className="w-3.5 h-3.5" /> {b.name}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">Complete your first lesson or quiz to unlock badges!</p>
              )}
            </MagicCard>
          </div>
        </BlurFade>

        {/* Learning Streak Heatmap */}
        <BlurFade delay={0.05}>
          <div className="p-6 rounded-2xl border border-border bg-card/80 backdrop-blur-md">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-semibold">Learning Activity Heatmap (Last 60 Days)</h2>
                <p className="text-xs text-muted-foreground">Longest streak: {stats.longestStreak || 0} days</p>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                <span>Less</span>
                <span className="w-3 h-3 rounded bg-muted" />
                <span className="w-3 h-3 rounded bg-indigo-300 dark:bg-indigo-900" />
                <span className="w-3 h-3 rounded bg-indigo-500" />
                <span className="w-3 h-3 rounded bg-emerald-400" />
                <span>More</span>
              </div>
            </div>
            <div className="grid grid-cols-15 sm:grid-cols-30 gap-1.5">
              {(heatmap.length > 0 ? heatmap : Array.from({ length: 60 }, (_, i) => ({ date: i, minutes: 0 }))).map((day, idx) => {
                const m = day.minutes || 0;
                const colorClass =
                  m === 0
                    ? 'bg-muted/80'
                    : m < 25
                    ? 'bg-indigo-300 dark:bg-indigo-900'
                    : m < 50
                    ? 'bg-indigo-500'
                    : 'bg-emerald-400';
                return (
                  <div
                    key={idx}
                    title={`${day.date}: ${m} mins`}
                    className={`h-4 rounded-xs ${colorClass} transition-colors`}
                  />
                );
              })}
            </div>
          </div>
        </BlurFade>

        {/* Navigation Tabs */}
        <Tabs
          activeTab={tab}
          onChange={setTab}
          tabs={[
            { id: 'courses', label: 'My Courses', icon: BookOpen, badge: enrolledCourses.length },
            { id: 'smart', label: 'AI Smart Path', icon: Sparkles },
            { id: 'certificates', label: 'Certificates', icon: Award, badge: certificates.length },
            { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
            { id: 'orders', label: 'Invoices', icon: Receipt },
          ]}
        />

        {/* Tab Content */}
        {tab === 'courses' && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {enrolledCourses.length === 0 ? (
              <div className="col-span-full">
                <EmptyState
                  title="No courses enrolled yet"
                  description="Explore the catalog and enroll in your first course to start earning XP."
                  action={<Link to="/courses"><Button>Browse Catalog</Button></Link>}
                />
              </div>
            ) : (
              enrolledCourses.map((item, idx) => (
                <BlurFade key={item.enrollmentId} delay={idx * 0.04}>
                  <MagicCard className="h-full" innerClassName="flex flex-col">
                    <div className="relative aspect-video overflow-hidden">
                      <img src={item.course.thumbnail} alt={item.course.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <Badge variant="indigo">{item.course.category}</Badge>
                          <span className="text-xs font-semibold text-indigo-500">{item.completionPercent}%</span>
                        </div>
                        <h3 className="font-semibold text-foreground line-clamp-2">{item.course.title}</h3>
                        <div className="w-full h-1.5 rounded-full bg-muted mt-3 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full transition-all"
                            style={{ width: `${item.completionPercent}%` }}
                          />
                        </div>
                      </div>
                      <Link to={`/learn/${item.course.slug}`}>
                        <Button className="w-full" size="sm">
                          <PlayCircle className="w-4 h-4" />
                          {item.completionPercent > 0 ? 'Continue Watching' : 'Start Course'}
                        </Button>
                      </Link>
                    </div>
                  </MagicCard>
                </BlurFade>
              ))
            )}
          </div>
        )}

        {tab === 'smart' && (
          <div className="space-y-6">
            <div className="relative p-6 rounded-2xl border border-indigo-500/30 bg-card/80 overflow-hidden">
              <ShineBorder shineColor={['#6366f1', '#ec4899', '#38bdf8']} />
              <h3 className="text-sm font-semibold flex items-center gap-2 text-indigo-500">
                <Sparkles className="w-4 h-4" /> AI Learning Path Recommendation
              </h3>
              <p className="text-sm text-muted-foreground mt-2">{recommendations.summary}</p>
            </div>

            {recommendations.revisionTopics?.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-sm font-semibold">Suggested Weak-Topic Revisions</h4>
                <div className="grid md:grid-cols-2 gap-4">
                  {recommendations.revisionTopics.map((topic, idx) => (
                    <div key={idx} className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/5">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold">{topic.quizTitle}</p>
                        <Badge variant="amber">{topic.scorePercent}% score</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{topic.courseTitle}</p>
                      <p className="text-xs text-foreground/80 mt-2">{topic.suggestion}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h4 className="text-sm font-semibold mb-3">Recommended Next Courses</h4>
              <div className="grid md:grid-cols-3 gap-5">
                {(recommendations.recommendedCourses || []).map((c) => (
                  <MagicCard key={c._id}>
                    <Link to={`/courses/${c.slug}`} className="block p-5 h-full">
                      <Badge variant="indigo">{c.category}</Badge>
                      <h5 className="font-semibold text-sm mt-2 text-foreground">{c.title}</h5>
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{c.subtitle}</p>
                    </Link>
                  </MagicCard>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'certificates' && (
          <div className="grid md:grid-cols-2 gap-5">
            {certificates.length === 0 ? (
              <div className="col-span-full">
                <EmptyState
                  icon={Award}
                  title="No certificates unlocked yet"
                  description="Complete 100% of a course's lessons and pass its final quiz to unlock a QR-verifiable PDF certificate."
                />
              </div>
            ) : (
              certificates.map((cert) => (
                <div key={cert._id} className="relative p-6 rounded-2xl border border-emerald-500/30 bg-card flex items-center justify-between gap-4 overflow-hidden">
                  <BorderBeam size={80} duration={10} colorFrom="#10b981" colorTo="#6366f1" />
                  <div>
                    <Badge variant="emerald">{cert.certificateId}</Badge>
                    <h3 className="font-semibold mt-2">{cert.courseTitle}</h3>
                    <p className="text-xs text-muted-foreground mt-1">
                      Score: {cert.finalScore}% • Issued {new Date(cert.issuedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex flex-col gap-2 shrink-0">
                    <a
                      href={`${import.meta.env.VITE_API_URL || '/api'}/commerce/certificates/${cert.certificateId}/pdf`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Button size="sm" variant="outline">
                        <Download className="w-3.5 h-3.5" /> PDF
                      </Button>
                    </a>
                    <Link to={`/verify/${cert.certificateId}`}>
                      <Button size="sm" variant="ghost">
                        <ExternalLink className="w-3.5 h-3.5" /> Verify
                      </Button>
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'leaderboard' && (
          <div className="rounded-2xl border border-border bg-card/80 divide-y divide-border overflow-hidden">
            {leaderboard.map((entry, idx) => (
              <div key={entry._id} className="px-5 py-3.5 flex items-center justify-between hover:bg-muted/30 transition-colors">
                <div className="flex items-center gap-3">
                  <span className={`w-6 text-sm font-bold ${idx < 3 ? 'text-amber-500' : 'text-muted-foreground'}`}>
                    #{idx + 1}
                  </span>
                  <img src={entry.avatar} alt={entry.name} className="w-8 h-8 rounded-full" />
                  <div>
                    <p className="text-sm font-medium">{entry.name}</p>
                    <p className="text-xs text-muted-foreground">Level {entry.level} • {entry.streakDays}d streak</p>
                  </div>
                </div>
                <Badge variant="indigo">{entry.xp} XP</Badge>
              </div>
            ))}
          </div>
        )}

        {tab === 'orders' && (
          <div className="rounded-2xl border border-border bg-card/80 divide-y divide-border overflow-hidden">
            {(ordersData?.orders || []).length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">No transactions yet</div>
            ) : (
              (ordersData?.orders || []).map((o) => (
                <div key={o._id} className="px-5 py-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold">{o.course?.title || 'Course'}</p>
                    <p className="text-xs text-muted-foreground font-mono">
                      {o.invoiceNumber} • {o.transactionId} • {new Date(o.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold">₹{o.finalAmount}</p>
                    {o.couponCode && <Badge variant="emerald">{o.couponCode}</Badge>}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
