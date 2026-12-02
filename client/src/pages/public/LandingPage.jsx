import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Award,
  BrainCircuit,
  CheckCircle2,
  Flame,
  MessageSquare,
  PlayCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingUp,
} from 'lucide-react';
import api from '../../services/api';
import { CourseCard } from '../../components/courses/CourseCard';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Skeleton } from '../../components/ui/Skeleton';
import { AnimatedGridPattern } from '../../components/magicui/AnimatedGridPattern';
import { AnimatedShinyText } from '../../components/magicui/AnimatedShinyText';
import { AuroraText } from '../../components/magicui/AuroraText';
import { BlurFade } from '../../components/magicui/BlurFade';
import { RainbowButton } from '../../components/magicui/RainbowButton';
import { ShimmerButton } from '../../components/magicui/ShimmerButton';
import { MagicCard } from '../../components/magicui/MagicCard';
import { Marquee } from '../../components/magicui/Marquee';
import { BentoCard, BentoGrid } from '../../components/magicui/BentoGrid';
import { BorderBeam } from '../../components/magicui/BorderBeam';
import { NumberTicker } from '../../components/magicui/NumberTicker';
import { SparklesText } from '../../components/magicui/SparklesText';

const TESTIMONIALS = [
  {
    name: 'Sophia Chen',
    role: 'Full-Stack Engineer @ LinearFlow',
    quote: 'The AI Study Companion and timestamped video notes cut my study time in half. Earned my AI Engineering credential in 3 weeks.',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Sophia',
  },
  {
    name: 'Liam Patel',
    role: 'Senior Product Designer',
    quote: 'Every module blends clean architecture with real interactive quizzes and instant feedback. Best SaaS learning experience I have used.',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Liam',
  },
  {
    name: 'Nadia Al-Mansoor',
    role: 'Cloud Reliability Lead',
    quote: 'Verifiable PDF certificates with QR validation gave our hiring managers instant confidence in our team upskilling.',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Nadia',
  },
  {
    name: 'Devon Brooks',
    role: 'Staff Backend Architect',
    quote: 'Real-time lesson Q&A via Socket.IO and rubric-graded assignments make this feel like a live engineering cohort.',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Devon',
  },
];

export function LandingPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  const { data: featuredData, isLoading } = useQuery({
    queryKey: ['courses', 'featured'],
    queryFn: async () => (await api.get('/courses?featured=true&limit=3')).data,
  });

  const { data: catData } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/courses/categories')).data,
  });

  const featuredCourses = featuredData?.courses || [];
  const categories = catData?.categories || [];

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/courses${searchTerm.trim() ? `?search=${encodeURIComponent(searchTerm)}` : ''}`);
  };

  return (
    <div className="space-y-24 pb-20 overflow-x-hidden">
      {/* Hero Section — Magic UI style */}
      <section className="relative overflow-hidden pt-14 pb-20 border-b border-border/70">
        <AnimatedGridPattern
          numSquares={32}
          maxOpacity={0.22}
          duration={3.5}
          className="lab-bg text-indigo-500/40"
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10 text-center">
          <BlurFade delay={0.05}>
            <Link
              to="/courses"
              className="group inline-flex items-center gap-2 rounded-full border border-border bg-background/80 backdrop-blur-md px-4 py-1.5 text-xs font-medium transition-all hover:border-indigo-500/50 mb-6"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
              <AnimatedShinyText>Powered by Gemini AI Tutor &amp; Adaptive Paths</AnimatedShinyText>
              <ArrowRight className="w-3.5 h-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </Link>
          </BlurFade>

          <BlurFade delay={0.1}>
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tighter text-balance text-foreground max-w-4xl mx-auto leading-[1.05]">
              Learn modern engineering with an{' '}
              <AuroraText colors={['#6366f1', '#ec4899', '#38bdf8', '#8b5cf6']}>
                AI-Native LMS
              </AuroraText>
            </h1>
          </BlurFade>

          <BlurFade delay={0.16}>
            <p className="mt-6 text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto tracking-tight text-balance">
              Interactive video lessons, timestamped bookmarks, real-time Socket.IO Q&amp;A, adaptive quizzes, and QR-verifiable certificates—crafted for builders.
            </p>
          </BlurFade>

          <BlurFade delay={0.22}>
            <form
              onSubmit={handleSearch}
              className="mt-8 max-w-xl mx-auto flex items-center gap-2 p-1.5 rounded-2xl bg-card/90 backdrop-blur-xl border border-border shadow-xl relative"
            >
              <BorderBeam size={70} duration={10} colorFrom="#6366f1" colorTo="#38bdf8" />
              <Search className="w-4 h-4 text-muted-foreground ml-3 shrink-0" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="What do you want to master today? (e.g. MERN, Gemini, Figma)"
                className="flex-1 bg-transparent text-sm px-2 py-2 text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
              <ShimmerButton type="submit" background="rgba(79, 70, 229, 1)" borderRadius="0.75rem" className="py-2 px-4 text-xs sm:text-sm">
                Explore <ArrowRight className="w-4 h-4" />
              </ShimmerButton>
            </form>
          </BlurFade>

          <BlurFade delay={0.28}>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-emerald-500" /> Context-Aware AI Doubt Solver</span>
              <span className="inline-flex items-center gap-1.5"><Award className="w-4 h-4 text-indigo-500" /> QR-Verifiable PDF Certificates</span>
              <span className="inline-flex items-center gap-1.5"><TrendingUp className="w-4 h-4 text-violet-500" /> XP Streaks &amp; Analytics</span>
            </div>
          </BlurFade>

          {/* Animated KPI Strip */}
          <BlurFade delay={0.32}>
            <div className="mt-14 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-3xl mx-auto">
              {[
                { label: 'Active Learners', value: 4820, suffix: '+' },
                { label: 'Published Modules', value: 120, suffix: '+' },
                { label: 'Avg Satisfaction', value: 4.9, decimals: 1, suffix: '★' },
                { label: 'Verified Certs', value: 1450, suffix: '+' },
              ].map((stat) => (
                <div key={stat.label} className="p-4 rounded-2xl border border-border bg-card/70 backdrop-blur-md">
                  <div className="text-2xl font-bold tracking-tight text-foreground">
                    <NumberTicker value={stat.value} decimalPlaces={stat.decimals || 0} />
                    <span>{stat.suffix}</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1">{stat.label}</p>
                </div>
              ))}
            </div>
          </BlurFade>
        </div>
      </section>

      {/* Magic UI Bento Platform Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <BlurFade>
          <div className="mb-8">
            <Badge variant="indigo" className="mb-2">Platform Capabilities</Badge>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Built like a modern engineering workspace
            </h2>
          </div>
        </BlurFade>

        <BentoGrid>
          <BentoCard
            className="md:col-span-2"
            Icon={Sparkles}
            name="Context-Aware AI Study Companion"
            description="Ask doubts, summarize lectures, or generate interactive revision flashcards anchored directly to your active lesson."
            href="/courses"
            cta="Try inside any course"
            background={
              <div className="absolute inset-x-6 top-6 flex flex-col gap-2 opacity-60 group-hover:opacity-90 transition-opacity">
                <div className="ml-auto max-w-xs rounded-xl bg-indigo-500/15 border border-indigo-500/30 px-3 py-2 text-[11px] text-indigo-400">
                  Summarize HTTP-only refresh token rotation in 3 bullets
                </div>
                <div className="max-w-sm rounded-xl bg-muted/80 border border-border px-3 py-2 text-[11px] text-muted-foreground">
                  1. Short-lived 15m access token in memory. 2. 7d refresh token in httpOnly cookie. 3. SHA-256 hash stored for revocation.
                </div>
              </div>
            }
          />
          <BentoCard
            Icon={ShieldCheck}
            name="QR-Verifiable Credentials"
            description="Auto-unlock downloadable PDF certificates with unique IDs and public verification."
            href="/verify/SLMS-2026-DEMO01"
            cta="Verify SLMS-2026-DEMO01"
            background={
              <div className="absolute right-5 top-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-mono text-emerald-500">
                SLMS-2026-DEMO01 ✓
              </div>
            }
          />
          <BentoCard
            Icon={MessageSquare}
            name="Real-Time Lesson Q&A"
            description="Instant Socket.IO threads, instructor-verified answers, and timestamped video bookmarks."
            href="/courses"
            cta="Explore discussions"
            background={
              <div className="absolute right-5 top-5 flex items-center gap-1.5 text-[11px] text-indigo-400">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Live Room Sync
              </div>
            }
          />
          <BentoCard
            className="md:col-span-2"
            Icon={Flame}
            name="XP Streaks, Heatmaps & Instructor Analytics"
            description="Stay consistent with daily study goal rings, 60-day heatmaps, AI quiz generation, and smart at-risk learner alerts."
            href="/login"
            cta="Open Demo Portals"
            background={
              <div className="absolute inset-x-6 top-6 grid grid-cols-12 gap-1.5 opacity-55">
                {Array.from({ length: 24 }, (_, i) => (
                  <div
                    key={i}
                    className={`h-4 rounded-xs ${
                      i % 5 === 0 ? 'bg-emerald-500/60' : i % 3 === 0 ? 'bg-indigo-500/50' : 'bg-muted'
                    }`}
                  />
                ))}
              </div>
            }
          />
        </BentoGrid>
      </section>

      {/* Categories with MagicCard */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">Explore by Track</h2>
            <p className="text-sm text-muted-foreground mt-1">Structured curricula curated by senior industry practitioners</p>
          </div>
          <Link to="/courses" className="text-sm font-medium text-indigo-500 hover:underline inline-flex items-center gap-1">
            View all courses <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat, idx) => (
            <BlurFade key={cat._id} delay={idx * 0.04}>
              <MagicCard className="h-full">
                <Link
                  to={`/courses?category=${encodeURIComponent(cat.name)}`}
                  className="group p-5 flex items-start gap-4 h-full"
                >
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm group-hover:scale-105 transition-transform"
                    style={{ backgroundColor: cat.color || '#6366f1' }}
                  >
                    <BrainCircuit className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-foreground group-hover:text-indigo-500 transition-colors">
                        {cat.name}
                      </h3>
                      <Badge>{cat.courseCount || 0} courses</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{cat.description}</p>
                  </div>
                </Link>
              </MagicCard>
            </BlurFade>
          ))}
        </div>
      </section>

      {/* Featured Courses */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">Featured Courses</h2>
            <p className="text-sm text-muted-foreground mt-1">Hand-picked flagship programs with hands-on assessments</p>
          </div>
          <Link to="/courses">
            <Button variant="outline" size="sm">Browse Full Catalog</Button>
          </Link>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-80 w-full" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredCourses.map((course, i) => (
              <BlurFade key={course._id} delay={i * 0.06}>
                <CourseCard course={course} />
              </BlurFade>
            ))}
          </div>
        )}
      </section>

      {/* Marquee Social Proof + Instructor Spotlight */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
        <div className="grid lg:grid-cols-3 gap-8 items-stretch">
          <div className="lg:col-span-1 relative p-7 rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 text-white flex flex-col justify-between shadow-xl overflow-hidden">
            <BorderBeam size={90} duration={9} colorFrom="#ffffff" colorTo="#38bdf8" />
            <div>
              <Badge className="bg-white/15 text-white border-white/25 mb-4">Instructor Spotlight</Badge>
              <h3 className="text-2xl font-bold tracking-tight">Learn from Staff Engineers &amp; Designers</h3>
              <p className="text-sm text-indigo-100 mt-3 leading-relaxed">
                Our instructors host live Q&amp;A threads, grade architecture assignments with rubrics, and generate AI revision quizzes tailored to every lecture.
              </p>
            </div>
            <div className="mt-6 pt-5 border-t border-white/20 flex items-center gap-3">
              <img
                src="https://api.dicebear.com/9.x/avataaars/svg?seed=Elena"
                alt="Dr. Elena Vance"
                className="w-11 h-11 rounded-full bg-white/20"
              />
              <div>
                <p className="font-semibold text-sm">Dr. Elena Vance</p>
                <p className="text-xs text-indigo-100">Staff AI &amp; Distributed Systems Architect</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 relative flex flex-col justify-center overflow-hidden rounded-2xl border border-border bg-card/50 py-6">
            <Marquee pauseOnHover className="[--duration:28s]">
              {TESTIMONIALS.map((t) => (
                <div
                  key={t.name}
                  className="w-72 p-5 rounded-2xl border border-border bg-card flex flex-col justify-between shrink-0"
                >
                  <div>
                    <div className="flex items-center gap-0.5 text-amber-400 mb-3">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
                  </div>
                  <div className="flex items-center gap-2.5 mt-4 pt-3 border-t border-border">
                    <img src={t.avatar} alt={t.name} className="w-8 h-8 rounded-full" />
                    <div>
                      <p className="text-xs font-semibold text-foreground">{t.name}</p>
                      <p className="text-[11px] text-muted-foreground">{t.role}</p>
                    </div>
                  </div>
                </div>
              ))}
            </Marquee>
            <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-background to-transparent" />
            <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-background to-transparent" />
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="relative p-8 sm:p-10 rounded-3xl border border-border bg-card/80 backdrop-blur-xl flex flex-col sm:flex-row items-center justify-between gap-6 overflow-hidden">
          <BorderBeam size={100} duration={10} colorFrom="#6366f1" colorTo="#ec4899" />
          <div>
            <SparklesText className="text-2xl sm:text-3xl tracking-tight text-foreground">
              Ready to level up?
            </SparklesText>
            <p className="text-sm text-muted-foreground mt-2">
              Sign in with one-click demo accounts or create your own learner profile in seconds.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link to="/courses">
              <Button variant="outline">
                <PlayCircle className="w-4 h-4" /> Browse Courses
              </Button>
            </Link>
            <Link to="/login">
              <RainbowButton size="lg">Try Demo Portal</RainbowButton>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
