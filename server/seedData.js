import User from './models/User.js';
import Category from './models/Category.js';
import Course from './models/Course.js';
import Section from './models/Section.js';
import Lesson from './models/Lesson.js';
import Enrollment from './models/Enrollment.js';
import Progress from './models/Progress.js';
import Quiz from './models/Quiz.js';
import QuizAttempt from './models/QuizAttempt.js';
import Assignment from './models/Assignment.js';
import Submission from './models/Submission.js';
import Note from './models/Note.js';
import Discussion from './models/Discussion.js';
import Review from './models/Review.js';
import Certificate from './models/Certificate.js';
import Coupon from './models/Coupon.js';
import Order from './models/Order.js';
import Notification from './models/Notification.js';
import AuditLog from './models/AuditLog.js';

function buildHeatmap(activeDaysCount = 18, baseMinutes = 35) {
  const days = [];
  const today = new Date();
  for (let i = 59; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const isActive = i < activeDaysCount || (i % 3 === 0 && i < 45);
    days.push({
      date: iso,
      minutes: isActive ? baseMinutes + ((i * 11) % 45) : 0,
      lessonsCompleted: isActive ? 1 + (i % 3) : 0,
    });
  }
  return days;
}

const SAMPLE_VIDEOS = [
  '/uploads/sample-lesson.mp4',
  '/uploads/sample-lesson.mp4',
  '/uploads/sample-lesson.mp4',
  '/uploads/sample-lesson.mp4',
];

export async function seedDatabase({ silent = false, force = false } = {}) {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0 && !force) {
    if (!silent) console.log('[Seed] Database already populated. Skipping.');
    return { seeded: false };
  }

  if (force) {
    await Promise.all([
      User.deleteMany({}),
      Category.deleteMany({}),
      Course.deleteMany({}),
      Section.deleteMany({}),
      Lesson.deleteMany({}),
      Enrollment.deleteMany({}),
      Progress.deleteMany({}),
      Quiz.deleteMany({}),
      QuizAttempt.deleteMany({}),
      Assignment.deleteMany({}),
      Submission.deleteMany({}),
      Note.deleteMany({}),
      Discussion.deleteMany({}),
      Review.deleteMany({}),
      Certificate.deleteMany({}),
      Coupon.deleteMany({}),
      Order.deleteMany({}),
      Notification.deleteMany({}),
      AuditLog.deleteMany({}),
    ]);
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

  // 1. Users
  const admin = await User.create({
    name: 'Aarav Mehta',
    email: 'admin@smartlms.io',
    password: 'Password123!',
    role: 'admin',
    headline: 'Platform Administrator & Curriculum Director',
    bio: 'Overseeing learning quality, instructor partnerships, and platform operations at SmartLMS.',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Aarav',
    xp: 2200,
    level: 9,
    streakDays: 21,
    longestStreak: 30,
    lastActiveDate: todayIso,
    todayMinutes: 45,
    activityHeatmap: buildHeatmap(25, 40),
  });

  const instructor1 = await User.create({
    name: 'Dr. Elena Vance',
    email: 'instructor1@smartlms.io',
    password: 'Password123!',
    role: 'instructor',
    headline: 'Staff AI & Distributed Systems Architect',
    bio: 'Former Principal AI Engineer with 12+ years building large-scale ML pipelines, LLM agents, and cloud infrastructure.',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Elena',
    xp: 3100,
    level: 13,
    streakDays: 14,
    longestStreak: 28,
    lastActiveDate: todayIso,
    activityHeatmap: buildHeatmap(20, 50),
  });

  const instructor2 = await User.create({
    name: 'Marcus Sterling',
    email: 'instructor2@smartlms.io',
    password: 'Password123!',
    role: 'instructor',
    headline: 'Principal Full-Stack Engineer & Design Systems Lead',
    bio: 'Helping 60,000+ developers master MERN architecture, React performance, and Linear-inspired product design.',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Marcus',
    xp: 2750,
    level: 12,
    streakDays: 9,
    longestStreak: 19,
    lastActiveDate: todayIso,
    activityHeatmap: buildHeatmap(15, 35),
  });

  const student1 = await User.create({
    name: 'Sophia Chen',
    email: 'student1@smartlms.io',
    password: 'Password123!',
    role: 'student',
    headline: 'Full-Stack Software Engineer',
    bio: 'Transitioning into AI-enabled full-stack engineering and cloud architecture.',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Sophia',
    xp: 1450,
    level: 6,
    streakDays: 12,
    longestStreak: 16,
    lastActiveDate: todayIso,
    dailyGoalMinutes: 45,
    todayMinutes: 35,
    badges: [
      { id: 'first-lesson', name: 'First Spark', description: 'Completed your first lesson', icon: 'Flame', earnedAt: daysAgo(15) },
      { id: 'streak-7', name: 'Week Warrior', description: 'Maintained a 7-day learning streak', icon: 'Zap', earnedAt: daysAgo(5) },
      { id: 'quiz-ace', name: 'Quiz Master', description: 'Scored 90%+ on a module quiz', icon: 'Award', earnedAt: daysAgo(3) },
      { id: 'grad-cap', name: 'Certified Pro', description: 'Earned your first course certificate', icon: 'GraduationCap', earnedAt: daysAgo(2) },
    ],
    activityHeatmap: buildHeatmap(12, 40),
  });

  const student2 = await User.create({
    name: 'Liam Patel',
    email: 'student2@smartlms.io',
    password: 'Password123!',
    role: 'student',
    headline: 'Product Designer learning Frontend',
    bio: 'Exploring React, Tailwind, and generative AI workflows.',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Liam',
    xp: 580,
    level: 3,
    streakDays: 4,
    longestStreak: 7,
    lastActiveDate: todayIso,
    dailyGoalMinutes: 30,
    todayMinutes: 20,
    badges: [
      { id: 'first-lesson', name: 'First Spark', description: 'Completed your first lesson', icon: 'Flame', earnedAt: daysAgo(6) },
    ],
    activityHeatmap: buildHeatmap(4, 25),
  });

  const student3 = await User.create({
    name: 'Maya Brooks',
    email: 'student3@smartlms.io',
    password: 'Password123!',
    role: 'student',
    headline: 'Junior Cloud Analyst',
    bio: 'Building foundations in backend APIs and Kubernetes.',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Maya',
    xp: 210,
    level: 1,
    streakDays: 0,
    longestStreak: 3,
    lastActiveDate: daysAgo(12).toISOString().slice(0, 10),
    dailyGoalMinutes: 30,
    todayMinutes: 0,
    badges: [],
    activityHeatmap: [],
  });

  // 2. Categories
  await Category.insertMany([
    { name: 'Web Development', slug: 'web-development', description: 'Full-stack JavaScript, React, Node.js, and scalable APIs', icon: 'Code2', color: '#6366f1' },
    { name: 'AI & Machine Learning', slug: 'ai-ml', description: 'LLMs, Gemini API, PyTorch, RAG, and AI agents', icon: 'BrainCircuit', color: '#8b5cf6' },
    { name: 'UI/UX Design', slug: 'ui-ux', description: 'Design systems, Figma, prototyping, and SaaS UX', icon: 'Palette', color: '#ec4899' },
    { name: 'Cloud & DevOps', slug: 'cloud-devops', description: 'Docker, Kubernetes, CI/CD, and cloud architecture', icon: 'Cloud', color: '#0ea5e9' },
    { name: 'Data Engineering', slug: 'data-engineering', description: 'Streaming pipelines, SQL, analytics, and warehousing', icon: 'Database', color: '#10b981' },
    { name: 'Cybersecurity', slug: 'cybersecurity', description: 'Zero-trust auth, OWASP hardening, and cloud security', icon: 'ShieldCheck', color: '#f59e0b' },
  ]);

  // 3. Courses
  const coursesSpec = [
    {
      title: 'Full-Stack MERN & Clean Architecture Mastery',
      slug: 'fullstack-mern-clean-architecture',
      subtitle: 'Build production SaaS apps with React 18, Node.js, Express, MongoDB, JWT cookies, and Socket.IO.',
      description:
        'Master end-to-end full-stack engineering by architecting real-world SaaS platforms. You will design MongoDB schemas with proper indexing, implement secure HTTP-only cookie refresh token rotation, build real-time collaborative features with Socket.IO, and ship a blazing-fast React frontend using TanStack Query and Zustand.',
      thumbnail: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80',
      previewVideoUrl: SAMPLE_VIDEOS[0],
      category: 'Web Development',
      level: 'Intermediate',
      price: 89,
      discountPrice: 49,
      isFree: false,
      instructor: instructor2._id,
      status: 'published',
      isFeatured: true,
      requirements: ['Basic JavaScript ES6+ familiarity', 'Node.js & npm installed locally'],
      outcomes: [
        'Architect modular Express + MongoDB REST APIs with Zod validation',
        'Implement JWT access & refresh token rotation with RBAC',
        'Build reactive React dashboards with TanStack Query & Zustand',
        'Deploy real-time notifications and live Q&A via Socket.IO',
      ],
      tags: ['MERN', 'React', 'Node.js', 'MongoDB', 'Socket.IO'],
      averageRating: 4.9,
      ratingsCount: 142,
      enrolledCount: 840,
      sections: [
        {
          title: 'Module 1: System Architecture & Auth Foundations',
          description: 'Monorepo setup, MongoDB modeling, and production JWT security.',
          lessons: [
            {
              title: 'Course Architecture & Production Setup',
              type: 'video',
              videoUrl: SAMPLE_VIDEOS[0],
              duration: 420,
              isFreePreview: true,
              description: 'Walk through the layered MERN folder structure, environment config, and error middleware.',
              content:
                '# Production MERN Architecture\n\nIn this lesson we structure our backend into **models**, **controllers**, **services**, **middlewares**, and **routes**.\n\n### Key Takeaways\n- Separate HTTP transport concerns from business logic.\n- Validate every incoming payload with **Zod** before touching Mongoose.\n- Use centralized async error wrappers to eliminate repetitive try/catch blocks.',
            },
            {
              title: 'JWT Access + Refresh Tokens with HTTP-Only Cookies',
              type: 'article',
              duration: 360,
              isFreePreview: true,
              description: 'Deep dive into secure token rotation, XSS protection, and Axios silent refresh interceptors.',
              content:
                '# Stateless Access + Stateful Refresh Rotation\n\nStoring long-lived JWTs in `localStorage` exposes your users to XSS attacks. Instead:\n\n1. Issue a short-lived **15-minute Access Token** kept in memory.\n2. Issue a **7-day Refresh Token** stored in an `httpOnly`, `SameSite=Lax` cookie.\n3. Hash the refresh token in MongoDB so compromised tokens can be revoked immediately.\n\n```js\naxios.interceptors.response.use(\n  (res) => res,\n  async (err) => {\n    if (err.response?.status === 401 && !err.config._retry) {\n      err.config._retry = true;\n      await api.post("/auth/refresh");\n      return api(err.config);\n    }\n    return Promise.reject(err);\n  }\n);\n```',
            },
            {
              title: 'Architecture & Security Reference Sheet (PDF)',
              type: 'pdf',
              pdfUrl: '/api/resources/sample-guide.pdf',
              duration: 240,
              description: 'Downloadable checklist covering Helmet headers, rate limiting, and Mongoose indexing.',
              content: 'Download and review the OWASP & MERN Security Reference PDF included in this lesson.',
            },
          ],
        },
        {
          title: 'Module 2: Real-Time Systems, Assessments & Final Verification',
          description: 'Socket.IO rooms, quiz grading, and capstone architecture assignment.',
          lessons: [
            {
              title: 'Real-Time Rooms & Live Q&A with Socket.IO',
              type: 'video',
              videoUrl: SAMPLE_VIDEOS[1],
              duration: 510,
              description: 'Implement lesson-scoped Q&A rooms and targeted user notification channels.',
              content:
                '# Real-Time Learning Experiences\n\nWe scope Socket.IO rooms per `lesson:<id>` and `user:<id>` so Q&A threads update instantaneously without polling.',
            },
            {
              title: 'MERN Architecture Mastery Quiz',
              type: 'quiz',
              duration: 600,
              description: 'Test your knowledge of JWT security, Mongoose indexing, and React Query caching.',
              content: 'Complete this graded assessment with at least 70% to qualify for your certificate.',
              quizSpec: {
                title: 'MERN Architecture Final Assessment',
                timeLimitMinutes: 10,
                passingScore: 70,
                isFinalExam: true,
                questions: [
                  {
                    questionText: 'Where should a long-lived JWT refresh token be stored in a browser-based MERN app?',
                    type: 'single',
                    options: ['localStorage', 'HTTP-only secure cookie', 'URL query parameter', 'sessionStorage'],
                    correctAnswers: [1],
                    explanation: 'HTTP-only cookies cannot be read via JavaScript, mitigating XSS token theft.',
                    points: 25,
                  },
                  {
                    questionText: 'Which Mongoose feature speeds up compound queries on { student, course }?',
                    type: 'single',
                    options: ['Virtual getters', 'Compound index', 'Lean middleware', 'Discriminator'],
                    correctAnswers: [1],
                    explanation: 'A compound index on { student: 1, course: 1 } enables O(log N) lookups and enforces uniqueness.',
                    points: 25,
                  },
                  {
                    questionText: 'Which of the following are valid benefits of TanStack Query? (Select all that apply)',
                    type: 'multi',
                    options: [
                      'Automatic background cache invalidation',
                      'Server-side SQL execution',
                      'Deduplicating parallel requests',
                      'Optimistic UI updates',
                    ],
                    correctAnswers: [0, 2, 3],
                    explanation: 'TanStack Query manages client-side server state: caching, request deduplication, and optimistic updates.',
                    points: 25,
                  },
                  {
                    questionText: 'Why do we use Zod middleware before Mongoose controller logic?',
                    type: 'single',
                    options: [
                      'To compile JSX faster',
                      'To validate and sanitize untrusted request shapes at the API boundary',
                      'To bypass CORS checks',
                      'To compress video uploads',
                    ],
                    correctAnswers: [1],
                    explanation: 'Validating at the boundary prevents malformed inputs and injection vectors from reaching the database layer.',
                    points: 25,
                  },
                ],
              },
            },
            {
              title: 'Capstone: Design a Multi-Tenant Notification Service',
              type: 'assignment',
              duration: 900,
              description: 'Submit an architecture brief or repository link outlining your real-time notification pipeline.',
              content: 'Review the rubric carefully and submit your architectural proposal or GitHub repository link.',
              assignmentSpec: {
                title: 'Capstone Architecture Proposal',
                instructions:
                  'Design a scalable notification and audit logging service for a multi-role SaaS LMS. Include database schemas, Socket.IO room topology, and rate-limiting strategy.',
                maxScore: 100,
                rubric: [
                  { criterion: 'Schema & Indexing Design', maxPoints: 35, description: 'Clear data model and compound indexes' },
                  { criterion: 'Real-Time Delivery Strategy', maxPoints: 35, description: 'Socket.IO rooms and fallback handling' },
                  { criterion: 'Security & Rate Limiting', maxPoints: 30, description: 'Auth checks and abuse prevention' },
                ],
              },
            },
          ],
        },
      ],
    },
    {
      title: 'Generative AI & LLM Engineering with Gemini',
      slug: 'generative-ai-llm-engineering-gemini',
      subtitle: 'Build context-aware AI tutors, structured JSON pipelines, RAG systems, and evaluation harnesses.',
      description:
        'Go beyond toy prompts and build production AI systems powered by Google Gemini. Learn structured output schemas, context injection, semantic chunking, latency optimization, and resilient fallback patterns.',
      thumbnail: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1200&q=80',
      previewVideoUrl: SAMPLE_VIDEOS[1],
      category: 'AI & Machine Learning',
      level: 'Intermediate',
      price: 99,
      discountPrice: 59,
      isFree: false,
      instructor: instructor1._id,
      status: 'published',
      isFeatured: true,
      requirements: ['Comfort with JavaScript or Python', 'Basic REST API understanding'],
      outcomes: [
        'Build context-aware AI assistants grounded in lesson content',
        'Generate validated structured JSON quizzes and flashcards',
        'Design graceful fallback heuristics for offline resilience',
        'Evaluate prompt quality and hallucination rates',
      ],
      tags: ['Gemini', 'LLM', 'RAG', 'AI Agents', 'Prompt Engineering'],
      averageRating: 4.85,
      ratingsCount: 98,
      enrolledCount: 620,
      sections: [
        {
          title: 'Module 1: LLM Foundations & Grounded Context',
          description: 'Prompt engineering, system instructions, and context windows.',
          lessons: [
            {
              title: 'Anatomy of a Production AI Service Layer',
              type: 'video',
              videoUrl: SAMPLE_VIDEOS[1],
              duration: 480,
              isFreePreview: true,
              description: 'Learn how to wrap LLM SDK calls behind deterministic service contracts with fallbacks.',
              content:
                '# Designing Resilient AI Services\n\nNever scatter raw model calls across controllers. Centralize them in an `aiService` module that handles:\n- System grounding with course & lesson context\n- Output schema parsing & validation\n- Graceful local heuristic fallback when API keys or quotas are unavailable.',
            },
            {
              title: 'Structured JSON Generation for Automated Quizzes',
              type: 'article',
              duration: 390,
              description: 'Use constrained JSON generation to produce reliable MCQs with explanations.',
              content:
                '# Deterministic Structured Outputs\n\nWhen generating quizzes from lecture transcripts, enforce strict JSON structure (`questionText`, `options`, `correctAnswers`, `explanation`) and validate with Zod before saving to MongoDB.',
            },
            {
              title: 'Gemini Engineering Checkpoint Quiz',
              type: 'quiz',
              duration: 480,
              description: 'Validate your understanding of context grounding and structured outputs.',
              content: 'Pass with 70% or higher to earn your certificate.',
              quizSpec: {
                title: 'LLM Engineering Assessment',
                timeLimitMinutes: 8,
                passingScore: 70,
                isFinalExam: true,
                questions: [
                  {
                    questionText: 'What is the primary purpose of grounding an AI tutor with lesson content?',
                    type: 'single',
                    options: [
                      'Increasing CSS bundle size',
                      'Reducing hallucinations by anchoring answers in verified lesson context',
                      'Bypassing user authentication',
                      'Compressing video frames',
                    ],
                    correctAnswers: [1],
                    explanation: 'Grounding injects authoritative lesson text into the prompt so responses stay accurate and relevant.',
                    points: 50,
                  },
                  {
                    questionText: 'Why should an AI service layer provide a deterministic fallback?',
                    type: 'single',
                    options: [
                      'So the application remains testable and functional even without external API credentials',
                      'To disable HTTPS',
                      'To delete database records',
                      'To prevent React rendering',
                    ],
                    correctAnswers: [0],
                    explanation: 'Graceful fallbacks ensure uninterrupted local development, CI testing, and resilient UX.',
                    points: 50,
                  },
                ],
              },
            },
          ],
        },
      ],
    },
    {
      title: 'Modern SaaS UI/UX Design Systems in Figma',
      slug: 'modern-saas-ui-ux-design-systems',
      subtitle: 'Craft Linear-grade interfaces, accessible color tokens, micro-interactions, and responsive dashboards.',
      description:
        'Learn how top product teams design crisp, high-trust SaaS applications. Cover typography scales, dark/light semantic tokens, component variants, and developer handoff.',
      thumbnail: 'https://images.unsplash.com/photo-1581291518633-83b4ebd1d83e?auto=format&fit=crop&w=1200&q=80',
      previewVideoUrl: SAMPLE_VIDEOS[2],
      category: 'UI/UX Design',
      level: 'Beginner',
      price: 0,
      isFree: true,
      instructor: instructor2._id,
      status: 'published',
      isFeatured: true,
      requirements: ['No prior design experience required'],
      outcomes: [
        'Build scalable semantic color and spacing token systems',
        'Design high-contrast dark and light mode SaaS dashboards',
        'Create accessible keyboard-friendly modals, drawers, and tables',
      ],
      tags: ['UI/UX', 'Design Systems', 'Figma', 'Tailwind'],
      averageRating: 4.8,
      ratingsCount: 215,
      enrolledCount: 1540,
      sections: [
        {
          title: 'Module 1: Visual Hierarchy & Token Architecture',
          description: 'Spacing grids, typography, and semantic dark mode.',
          lessons: [
            {
              title: 'Why Linear & Notion Feel Effortless',
              type: 'video',
              videoUrl: SAMPLE_VIDEOS[2],
              duration: 350,
              isFreePreview: true,
              description: 'Deconstructing whitespace, hairline borders, and restrained accent palettes.',
              content:
                '# Restraint in Modern SaaS UI\n\nGreat SaaS design relies on **subtle borders**, clear **typographic hierarchy**, and **purposeful color** reserved for status and primary actions.',
            },
            {
              title: 'Designing Accessible Dark & Light Themes',
              type: 'article',
              duration: 300,
              description: 'Contrast ratios, surface elevation, and avoiding pure black/white harshness.',
              content:
                '# Elevation Without Heavy Shadows\n\nIn dark mode, use layered slate/zinc surfaces (`#09090b`, `#18181b`, `#27272a`) with `1px` translucent borders (`border-white/10`) to create crisp depth.',
            },
          ],
        },
      ],
    },
    {
      title: 'Production Kubernetes, Docker & Cloud Native',
      slug: 'production-kubernetes-docker-cloud-native',
      subtitle: 'Containerize microservices, configure Helm charts, autoscaling, and observability at scale.',
      description:
        'Master container orchestration from Dockerfile multi-stage builds to production Kubernetes deployments, ingress routing, secrets management, and Prometheus monitoring.',
      thumbnail: 'https://images.unsplash.com/photo-1667372393119-3d4c48d07fc9?auto=format&fit=crop&w=1200&q=80',
      previewVideoUrl: SAMPLE_VIDEOS[3],
      category: 'Cloud & DevOps',
      level: 'Advanced',
      price: 119,
      discountPrice: 69,
      isFree: false,
      instructor: instructor1._id,
      status: 'published',
      isFeatured: false,
      requirements: ['Basic Linux CLI skills', 'Familiarity with HTTP servers'],
      outcomes: [
        'Write minimal secure multi-stage Docker images',
        'Orchestrate rolling deployments, HPA, and liveness probes',
        'Implement zero-downtime CI/CD pipelines',
      ],
      tags: ['Kubernetes', 'Docker', 'DevOps', 'Cloud'],
      averageRating: 4.7,
      ratingsCount: 64,
      enrolledCount: 390,
      sections: [
        {
          title: 'Module 1: Containers & Orchestration Core',
          description: 'Docker internals, pods, services, and ingress.',
          lessons: [
            {
              title: 'Multi-Stage Docker Builds & Image Hardening',
              type: 'video',
              videoUrl: SAMPLE_VIDEOS[3],
              duration: 540,
              isFreePreview: true,
              description: 'Shrink Node/Go container images by 80% and run as non-root users.',
              content: '# Slim Production Containers\n\nAlways separate build dependencies from runtime layers and pin explicit base digests.',
            },
            {
              title: 'Kubernetes Readiness & Liveness Probes Quiz',
              type: 'quiz',
              duration: 420,
              description: 'Check your understanding of pod lifecycle health checks.',
              content: 'Complete this quiz to verify your Kubernetes core knowledge.',
              quizSpec: {
                title: 'Kubernetes Health Probes Quiz',
                timeLimitMinutes: 7,
                passingScore: 70,
                isFinalExam: true,
                questions: [
                  {
                    questionText: 'Which probe determines whether a pod should receive Service traffic?',
                    type: 'single',
                    options: ['Readiness probe', 'Startup probe', 'Liveness probe', 'Cron probe'],
                    correctAnswers: [0],
                    explanation: 'Readiness probes remove unready pods from Service endpoints without restarting them.',
                    points: 50,
                  },
                  {
                    questionText: 'What happens when a Liveness probe repeatedly fails?',
                    type: 'single',
                    options: ['Traffic is paused indefinitely', 'Kubelet restarts the container', 'The cluster shuts down', 'TLS certs rotate'],
                    correctAnswers: [1],
                    explanation: 'Failed liveness probes trigger kubelet to restart the stuck container.',
                    points: 50,
                  },
                ],
              },
            },
          ],
        },
      ],
    },
    {
      title: 'Neural Networks & PyTorch from Scratch',
      slug: 'neural-networks-pytorch-from-scratch',
      subtitle: 'Understand backpropagation, tensors, attention mechanisms, and train vision & NLP models.',
      description:
        'Demystify deep learning by building autograd engines and modern neural architectures step by step in PyTorch.',
      thumbnail: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=1200&q=80',
      previewVideoUrl: SAMPLE_VIDEOS[0],
      category: 'AI & Machine Learning',
      level: 'Beginner',
      price: 79,
      discountPrice: 39,
      isFree: false,
      instructor: instructor1._id,
      status: 'published',
      isFeatured: false,
      requirements: ['High school algebra', 'Basic Python syntax'],
      outcomes: [
        'Implement gradient descent and backpropagation intuitively',
        'Train CNNs and Transformer blocks in PyTorch',
        'Diagnose overfitting and tune learning rate schedules',
      ],
      tags: ['PyTorch', 'Deep Learning', 'Python', 'Neural Networks'],
      averageRating: 4.9,
      ratingsCount: 83,
      enrolledCount: 510,
      sections: [
        {
          title: 'Module 1: Tensors & Autograd Intuition',
          description: 'Computational graphs and optimization.',
          lessons: [
            {
              title: 'How Backpropagation Actually Works',
              type: 'video',
              videoUrl: SAMPLE_VIDEOS[0],
              duration: 460,
              isFreePreview: true,
              description: 'Visualizing the chain rule across computational graphs.',
              content: '# Chain Rule & Gradients\n\nEvery forward pass builds a dynamic DAG of operations that PyTorch differentiates in reverse.',
            },
          ],
        },
      ],
    },
    {
      title: 'React 19, Vite & Frontend Performance Engineering',
      slug: 'react-vite-performance-engineering',
      subtitle: 'Eliminate re-renders, master code-splitting, virtualized lists, and Core Web Vitals optimization.',
      description:
        'A hands-on engineering course focused on making React applications feel instantaneous even with massive datasets and real-time streams.',
      thumbnail: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?auto=format&fit=crop&w=1200&q=80',
      previewVideoUrl: SAMPLE_VIDEOS[2],
      category: 'Web Development',
      level: 'Intermediate',
      price: 0,
      isFree: true,
      instructor: instructor2._id,
      status: 'published',
      isFeatured: false,
      requirements: ['Experience building React apps with hooks'],
      outcomes: [
        'Profile render waterfalls using React DevTools Profiler',
        'Apply route-based lazy loading and bundle chunking in Vite',
        'Design high-throughput Zustand selectors',
      ],
      tags: ['React', 'Vite', 'Performance', 'Frontend'],
      averageRating: 4.75,
      ratingsCount: 110,
      enrolledCount: 920,
      sections: [
        {
          title: 'Module 1: Render Profiling & State Granularity',
          description: 'Keep 60fps under heavy updates.',
          lessons: [
            {
              title: 'Atomic Selectors & Preventing Cascade Re-renders',
              type: 'article',
              duration: 330,
              isFreePreview: true,
              description: 'Structure Zustand stores and memoization boundaries properly.',
              content: '# Atomic State Subscriptions\n\nSubscribe only to the slice you render: `const user = useAuthStore((s) => s.user)` instead of destructuring the whole store.',
            },
          ],
        },
      ],
    },
    {
      title: 'Zero-Trust Cloud Security & API Hardening',
      slug: 'zero-trust-cloud-security-api-hardening',
      subtitle: 'Protect APIs against OWASP Top 10, credential stuffing, and lateral movement in cloud workloads.',
      description:
        'Comprehensive security engineering course awaiting final admin moderation review.',
      thumbnail: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=1200&q=80',
      previewVideoUrl: SAMPLE_VIDEOS[3],
      category: 'Cybersecurity',
      level: 'Advanced',
      price: 95,
      isFree: false,
      instructor: instructor1._id,
      status: 'pending',
      isFeatured: false,
      requirements: ['Networking & HTTP fundamentals'],
      outcomes: ['Implement mTLS, strict CSP headers, and RBAC policy enforcement'],
      tags: ['Security', 'OWASP', 'Zero Trust'],
      averageRating: 0,
      ratingsCount: 0,
      enrolledCount: 0,
      sections: [
        {
          title: 'Module 1: Threat Modeling Modern APIs',
          description: 'Mapping attack surfaces before writing code.',
          lessons: [
            {
              title: 'Zero-Trust Principles for Microservices',
              type: 'video',
              videoUrl: SAMPLE_VIDEOS[3],
              duration: 410,
              isFreePreview: true,
              description: 'Never trust implicit network boundaries.',
              content: '# Verify Explicitly\n\nAuthenticate and authorize every request regardless of network origin.',
            },
          ],
        },
      ],
    },
  ];

  const createdCourses = [];
  const courseLessonMap = {}; // slug -> { lessons: [], quizzes: [], assignments: [] }

  for (const spec of coursesSpec) {
    const { sections, ...courseFields } = spec;
    const course = await Course.create(courseFields);
    createdCourses.push(course);
    courseLessonMap[course.slug] = { lessons: [], quizzes: [], assignments: [] };

    let totalDuration = 0;
    let totalLessons = 0;

    for (let sIdx = 0; sIdx < sections.length; sIdx++) {
      const sSpec = sections[sIdx];
      const section = await Section.create({
        course: course._id,
        title: sSpec.title,
        description: sSpec.description,
        order: sIdx + 1,
      });

      for (let lIdx = 0; lIdx < sSpec.lessons.length; lIdx++) {
        const lSpec = sSpec.lessons[lIdx];
        const { quizSpec, assignmentSpec, ...lessonFields } = lSpec;

        const lesson = await Lesson.create({
          ...lessonFields,
          course: course._id,
          section: section._id,
          order: lIdx + 1,
        });

        if (quizSpec) {
          const quiz = await Quiz.create({
            ...quizSpec,
            course: course._id,
            lesson: lesson._id,
          });
          lesson.quiz = quiz._id;
          await lesson.save();
          courseLessonMap[course.slug].quizzes.push(quiz);
        }

        if (assignmentSpec) {
          const assignment = await Assignment.create({
            ...assignmentSpec,
            course: course._id,
            lesson: lesson._id,
          });
          lesson.assignment = assignment._id;
          await lesson.save();
          courseLessonMap[course.slug].assignments.push(assignment);
        }

        courseLessonMap[course.slug].lessons.push(lesson);
        totalDuration += lesson.duration || 0;
        totalLessons += 1;
      }
    }

    course.totalDuration = totalDuration;
    course.totalLessons = totalLessons;
    await course.save();
  }

  const mernCourse = createdCourses[0];
  const aiCourse = createdCourses[1];
  const uxCourse = createdCourses[2];
  const k8sCourse = createdCourses[3];

  const mernLessons = courseLessonMap[mernCourse.slug].lessons;
  const aiLessons = courseLessonMap[aiCourse.slug].lessons;
  const uxLessons = courseLessonMap[uxCourse.slug].lessons;
  const k8sLessons = courseLessonMap[k8sCourse.slug].lessons;

  // 4. Coupons
  await Coupon.insertMany([
    {
      code: 'WELCOME50',
      discountType: 'percent',
      discountValue: 50,
      maxDiscountAmount: 50,
      usageLimit: 500,
      usedCount: 24,
      expiresAt: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
      isActive: true,
      createdBy: admin._id,
    },
    {
      code: 'FLAT20',
      discountType: 'flat',
      discountValue: 20,
      minPurchaseAmount: 35,
      usageLimit: 200,
      usedCount: 11,
      expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      isActive: true,
      createdBy: admin._id,
    },
  ]);

  // 5. Orders & Enrollments
  const order1 = await Order.create({
    invoiceNumber: 'INV-2026-1001',
    student: student1._id,
    course: mernCourse._id,
    originalAmount: 89,
    discountAmount: 40,
    finalAmount: 49,
    couponCode: 'WELCOME50',
    paymentMethod: 'card_demo',
    status: 'paid',
    transactionId: 'TXN-DEMO-90812',
    createdAt: daysAgo(15),
  });

  const order2 = await Order.create({
    invoiceNumber: 'INV-2026-1002',
    student: student1._id,
    course: aiCourse._id,
    originalAmount: 99,
    discountAmount: 40,
    finalAmount: 59,
    paymentMethod: 'card_demo',
    status: 'paid',
    transactionId: 'TXN-DEMO-90845',
    createdAt: daysAgo(10),
  });

  const order3 = await Order.create({
    invoiceNumber: 'INV-2026-1003',
    student: student2._id,
    course: mernCourse._id,
    originalAmount: 89,
    discountAmount: 40,
    finalAmount: 49,
    paymentMethod: 'card_demo',
    status: 'paid',
    transactionId: 'TXN-DEMO-90901',
    createdAt: daysAgo(6),
  });

  const order4 = await Order.create({
    invoiceNumber: 'INV-2026-1004',
    student: student3._id,
    course: k8sCourse._id,
    originalAmount: 119,
    discountAmount: 50,
    finalAmount: 69,
    paymentMethod: 'card_demo',
    status: 'paid',
    transactionId: 'TXN-DEMO-90944',
    createdAt: daysAgo(18),
  });

  // Enrollments
  await Enrollment.insertMany([
    {
      student: student1._id,
      course: mernCourse._id,
      status: 'active',
      pricePaid: 49,
      order: order1._id,
      completionPercent: 67,
      lastAccessedAt: daysAgo(0),
    },
    {
      student: student1._id,
      course: aiCourse._id,
      status: 'completed',
      pricePaid: 59,
      order: order2._id,
      completionPercent: 100,
      lastAccessedAt: daysAgo(2),
      completedAt: daysAgo(2),
    },
    {
      student: student1._id,
      course: uxCourse._id,
      status: 'active',
      pricePaid: 0,
      completionPercent: 50,
      lastAccessedAt: daysAgo(1),
    },
    {
      student: student2._id,
      course: mernCourse._id,
      status: 'active',
      pricePaid: 49,
      order: order3._id,
      completionPercent: 33,
      lastAccessedAt: daysAgo(1),
    },
    {
      student: student2._id,
      course: uxCourse._id,
      status: 'active',
      pricePaid: 0,
      completionPercent: 50,
      lastAccessedAt: daysAgo(2),
    },
    {
      student: student3._id,
      course: k8sCourse._id,
      status: 'active',
      pricePaid: 69,
      order: order4._id,
      completionPercent: 20,
      lastAccessedAt: daysAgo(12), // triggers At-Risk Alert (>7 days inactive)
    },
  ]);

  // 6. Progress
  await Progress.insertMany([
    {
      student: student1._id,
      course: mernCourse._id,
      completedLessons: mernLessons.slice(0, 4).map((l) => l._id),
      lessonPositions: { [mernLessons[0]._id.toString()]: 185 },
      lastLesson: mernLessons[3]._id,
      totalStudySeconds: 5400,
      percentComplete: 67,
    },
    {
      student: student1._id,
      course: aiCourse._id,
      completedLessons: aiLessons.map((l) => l._id),
      lessonPositions: { [aiLessons[0]._id.toString()]: 480 },
      lastLesson: aiLessons[aiLessons.length - 1]._id,
      totalStudySeconds: 4200,
      percentComplete: 100,
    },
    {
      student: student1._id,
      course: uxCourse._id,
      completedLessons: [uxLessons[0]._id],
      lastLesson: uxLessons[1]._id,
      totalStudySeconds: 900,
      percentComplete: 50,
    },
    {
      student: student2._id,
      course: mernCourse._id,
      completedLessons: mernLessons.slice(0, 2).map((l) => l._id),
      lastLesson: mernLessons[2]._id,
      totalStudySeconds: 1800,
      percentComplete: 33,
    },
    {
      student: student3._id,
      course: k8sCourse._id,
      completedLessons: [],
      lastLesson: k8sLessons[0]._id,
      totalStudySeconds: 300,
      percentComplete: 0,
    },
  ]);

  // 7. Quiz Attempts
  const aiQuiz = courseLessonMap[aiCourse.slug].quizzes[0];
  const mernQuiz = courseLessonMap[mernCourse.slug].quizzes[0];
  const k8sQuiz = courseLessonMap[k8sCourse.slug].quizzes[0];

  await QuizAttempt.insertMany([
    {
      quiz: aiQuiz._id,
      course: aiCourse._id,
      student: student1._id,
      scorePercent: 100,
      earnedPoints: 100,
      totalPoints: 100,
      passed: true,
      timeSpentSeconds: 145,
      answers: aiQuiz.questions.map((q) => ({
        questionId: q._id,
        selectedOptions: q.correctAnswers,
        isCorrect: true,
        pointsEarned: q.points,
      })),
    },
    {
      quiz: mernQuiz._id,
      course: mernCourse._id,
      student: student1._id,
      scorePercent: 75,
      earnedPoints: 75,
      totalPoints: 100,
      passed: true,
      timeSpentSeconds: 210,
      answers: [],
    },
    {
      quiz: k8sQuiz._id,
      course: k8sCourse._id,
      student: student3._id,
      scorePercent: 40,
      earnedPoints: 40,
      totalPoints: 100,
      passed: false,
      timeSpentSeconds: 190,
      answers: [],
    },
  ]);

  // 8. Assignment Submissions (1 pending for instructor grading queue, 1 graded)
  const mernAssignment = courseLessonMap[mernCourse.slug].assignments[0];
  await Submission.insertMany([
    {
      assignment: mernAssignment._id,
      course: mernCourse._id,
      student: student1._id,
      textContent:
        'Implemented a multi-tenant Notification schema indexed by { recipient: 1, createdAt: -1 } with Socket.IO user rooms and Redis rate-limiting.',
      linkUrl: 'https://github.com/demo/smartlms-notification-architecture',
      status: 'submitted',
    },
    {
      assignment: mernAssignment._id,
      course: mernCourse._id,
      student: student2._id,
      textContent: 'Designed notification queues with exponential backoff and audit log triggers.',
      linkUrl: 'https://github.com/demo/liam-notification-service',
      status: 'graded',
      score: 92,
      feedback: 'Excellent Socket.IO room separation and crisp schema indexing. Great work!',
      gradedBy: instructor2._id,
      gradedAt: daysAgo(1),
    },
  ]);

  // 9. Timestamped Notes & Discussions
  await Note.insertMany([
    {
      student: student1._id,
      course: mernCourse._id,
      lesson: mernLessons[0]._id,
      timestampSeconds: 42,
      content: 'Important: Validate request payloads with Zod before Mongoose queries.',
      isBookmark: true,
    },
    {
      student: student1._id,
      course: mernCourse._id,
      lesson: mernLessons[0]._id,
      timestampSeconds: 135,
      content: 'Centralized async error middleware prevents unhandled rejections.',
      isBookmark: false,
    },
  ]);

  await Discussion.insertMany([
    {
      course: mernCourse._id,
      lesson: mernLessons[0]._id,
      author: student1._id,
      title: 'Best place to hash refresh tokens before saving?',
      content: 'Should we hash the refresh token with SHA-256 or bcrypt before storing in User.refreshTokenHash?',
      upvotes: [student2._id, instructor2._id],
      isResolved: true,
      replies: [
        {
          author: instructor2._id,
          content: 'Great question! For high-entropy JWTs, SHA-256 via Node crypto is fast and collision-resistant, whereas bcrypt is essential for user passwords.',
          isInstructorAnswer: true,
        },
      ],
    },
    {
      course: aiCourse._id,
      lesson: aiLessons[0]._id,
      author: student2._id,
      title: 'How much lesson context should we pass to Gemini?',
      content: 'Is passing the full markdown article safe for token limits?',
      upvotes: [student1._id],
      replies: [],
    },
  ]);

  // 10. Reviews
  await Review.insertMany([
    {
      course: mernCourse._id,
      student: student1._id,
      rating: 5,
      title: 'Best production MERN architecture course',
      comment: 'Finally a course that teaches real HTTP-only cookie refresh rotation, Zod validation, and Socket.IO cleanly.',
    },
    {
      course: aiCourse._id,
      student: student1._id,
      rating: 5,
      title: 'Practical Gemini patterns',
      comment: 'Loved the structured JSON quiz generation and offline fallback architecture.',
    },
    {
      course: mernCourse._id,
      student: student2._id,
      rating: 5,
      title: 'Crystal clear explanations',
      comment: 'Even coming from a design background, the system architecture walkthrough made complete sense.',
    },
  ]);

  // 11. Certificate (verifiable publicly at /verify/SLMS-2026-DEMO01)
  await Certificate.create({
    certificateId: 'SLMS-2026-DEMO01',
    student: student1._id,
    course: aiCourse._id,
    studentName: student1.name,
    courseTitle: aiCourse.title,
    instructorName: instructor1.name,
    finalScore: 100,
    issuedAt: daysAgo(2),
    isValid: true,
  });

  // 12. Notifications & Audit Logs
  await Notification.insertMany([
    {
      recipient: student1._id,
      sender: instructor1._id,
      type: 'certificate',
      title: 'Certificate Unlocked!',
      message: `Congratulations! You earned your verified certificate for "${aiCourse.title}".`,
      link: '/verify/SLMS-2026-DEMO01',
    },
    {
      recipient: student1._id,
      sender: instructor2._id,
      type: 'announcement',
      title: 'Live Architecture Q&A This Friday',
      message: 'Bring your MongoDB indexing questions for our live walkthrough in Module 2.',
      link: `/learn/${mernCourse.slug}`,
    },
    {
      recipient: student2._id,
      sender: instructor2._id,
      type: 'grade',
      title: 'Assignment Graded: 92/100',
      message: 'Marcus Sterling graded your Capstone Architecture Proposal.',
      link: `/learn/${mernCourse.slug}`,
    },
  ]);

  await AuditLog.insertMany([
    {
      actor: admin._id,
      actorName: admin.name,
      actorRole: admin.role,
      action: 'COURSE_APPROVED',
      targetType: 'Course',
      targetId: mernCourse._id.toString(),
      details: `Approved and featured "${mernCourse.title}"`,
    },
    {
      actor: admin._id,
      actorName: admin.name,
      actorRole: admin.role,
      action: 'COUPON_CREATED',
      targetType: 'Coupon',
      targetId: 'WELCOME50',
      details: 'Created 50% promo coupon WELCOME50 (limit 500)',
    },
    {
      actor: instructor1._id,
      actorName: instructor1.name,
      actorRole: instructor1.role,
      action: 'COURSE_SUBMITTED',
      targetType: 'Course',
      targetId: createdCourses[6]._id.toString(),
      details: `Submitted "${createdCourses[6].title}" for admin moderation`,
    },
  ]);

  if (!silent) {
    console.log('[Seed] Successfully seeded demo users, 7 courses, enrollments, quizzes, certificates, and analytics!');
  }
  return { seeded: true };
}
