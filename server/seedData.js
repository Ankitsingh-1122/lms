import User from './models/User.js';
import mongoose from 'mongoose';

// Stable demo ObjectIds so a database re-seed keeps user _ids constant and
// previously issued access tokens stay valid across demo resets.
const demoId = (n) => new mongoose.Types.ObjectId('65a0' + String(n).padStart(20, '0'));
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

const DEMO_VIDEO = '/uploads/sample-lesson.mp4';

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
    _id: demoId(1),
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
    _id: demoId(2),
    name: 'Dr. Elena Vance',
    email: 'instructor1@smartlms.io',
    password: 'Password123!',
    role: 'instructor',
    headline: 'Staff AI & Machine Learning Architect',
    bio: 'Principal AI Researcher with 12+ years building AI, Machine Learning, and Deep Learning pipelines.',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Elena',
    xp: 3100,
    level: 13,
    streakDays: 14,
    longestStreak: 28,
    lastActiveDate: todayIso,
    activityHeatmap: buildHeatmap(20, 50),
  });

  const instructor2 = await User.create({
    _id: demoId(3),
    name: 'Marcus Sterling',
    email: 'instructor2@smartlms.io',
    password: 'Password123!',
    role: 'instructor',
    headline: 'Principal Software & Web Engineering Lead',
    bio: 'Helping 60,000+ developers master Java, Python, C/C++, HTML, CSS, JavaScript, and Node.js.',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Marcus',
    xp: 2750,
    level: 12,
    streakDays: 9,
    longestStreak: 19,
    lastActiveDate: todayIso,
    activityHeatmap: buildHeatmap(15, 35),
  });

  const student1 = await User.create({
    _id: demoId(4),
    name: 'Sophia Chen',
    email: 'student1@smartlms.io',
    password: 'Password123!',
    role: 'student',
    headline: 'Full-Stack Software Engineer',
    bio: 'Mastering AI, Machine Learning, and modern programming languages.',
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
    _id: demoId(5),
    name: 'Liam Patel',
    email: 'student2@smartlms.io',
    password: 'Password123!',
    role: 'student',
    headline: 'Frontend & Python Developer',
    bio: 'Exploring HTML, CSS, JavaScript, and AI foundations.',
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
    _id: demoId(6),
    name: 'Maya Brooks',
    email: 'student3@smartlms.io',
    password: 'Password123!',
    role: 'student',
    headline: 'Junior Systems Programmer',
    bio: 'Building foundations in C, C++, and Java.',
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

  const student4 = await User.create({
    _id: demoId(7),
    name: 'Rohan Sharma',
    email: 'student4@smartlms.io',
    password: 'Password123!',
    role: 'student',
    headline: 'AI & Data Science Enthusiast',
    bio: 'Studying Machine Learning, Deep Learning, and Python.',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Rohan',
    xp: 980,
    level: 4,
    streakDays: 8,
    longestStreak: 11,
    lastActiveDate: todayIso,
    dailyGoalMinutes: 40,
    todayMinutes: 30,
    badges: [],
    activityHeatmap: buildHeatmap(8, 30),
  });

  const student5 = await User.create({
    _id: demoId(8),
    name: 'Ananya Verma',
    email: 'student5@smartlms.io',
    password: 'Password123!',
    role: 'student',
    headline: 'Full-Stack Web Learner',
    bio: 'Learning HTML, CSS, JavaScript, Node JS, and AI.',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Ananya',
    xp: 760,
    level: 4,
    streakDays: 5,
    longestStreak: 9,
    lastActiveDate: todayIso,
    dailyGoalMinutes: 30,
    todayMinutes: 25,
    badges: [],
    activityHeatmap: buildHeatmap(6, 25),
  });

  const student6 = await User.create({
    _id: demoId(9),
    name: 'Kabir Gill',
    email: 'student6@smartlms.io',
    password: 'Password123!',
    role: 'student',
    headline: 'Computer Science Undergraduate',
    bio: 'Exploring Java, C/C++, and Deep Learning.',
    avatar: 'https://api.dicebear.com/9.x/avataaars/svg?seed=Kabir',
    xp: 640,
    level: 3,
    streakDays: 3,
    longestStreak: 7,
    lastActiveDate: todayIso,
    dailyGoalMinutes: 30,
    todayMinutes: 15,
    badges: [],
    activityHeatmap: buildHeatmap(5, 20),
  });

  // 2. Categories
  await Category.insertMany([
    { name: 'AI & Machine Learning', slug: 'ai-ml', description: 'Artificial Intelligence, Machine Learning, and Deep Learning foundations', icon: 'BrainCircuit', color: '#8b5cf6' },
    { name: 'Programming Languages', slug: 'programming-languages', description: 'Core computer science with Java, Python, C, and C++', icon: 'Code2', color: '#6366f1' },
    { name: 'Web Development', slug: 'web-development', description: 'Modern web development with HTML, CSS, JavaScript, and Node.js', icon: 'Globe', color: '#0ea5e9' },
  ]);

  // 3. Exact 10 Courses in Requested Order:
  // First 3 Paid (₹50), Last 7 Free (₹0)
  const coursesSpec = [
    // --- PAID COURSES (₹50) ---
    {
      title: 'Introduction to AI',
      slug: 'introduction-to-ai',
      subtitle: 'Understand intelligent agents, search algorithms, knowledge representation, and modern AI applications.',
      description:
        'Start your journey into Artificial Intelligence from the ground up. Learn how intelligent agents perceive environments, make decisions using search and heuristics, reason under uncertainty, and power real-world generative and predictive systems.',
      thumbnail: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1200&q=80',
      previewVideoUrl: DEMO_VIDEO,
      category: 'AI & Machine Learning',
      level: 'Beginner',
      price: 50,
      isFree: false,
      instructor: instructor1._id,
      status: 'published',
      isFeatured: true,
      requirements: ['Basic logical thinking and high-school math'],
      outcomes: [
        'Understand the history, scope, and foundations of Artificial Intelligence',
        'Design intelligent agents, state spaces, and heuristic search strategies',
        'Explore real-world AI applications in vision, language, and decision systems',
      ],
      tags: ['AI', 'Artificial Intelligence', 'Intelligent Agents', 'Search'],
      averageRating: 4.9,
      ratingsCount: 164,
      enrolledCount: 920,
      sections: [
        {
          title: 'Module 1: Foundations of Artificial Intelligence',
          description: 'Core concepts, intelligent agents, and problem solving.',
          lessons: [
            {
              title: 'Introduction to AI — Core Lecture',
              type: 'video',
              videoUrl: DEMO_VIDEO,
              duration: 540,
              isFreePreview: true,
              description: 'Overview of Artificial Intelligence, rational agents, problem formulation, and modern AI systems.',
              content:
                '# Video Summary: Introduction to AI\n\nArtificial Intelligence focuses on building systems capable of performing tasks that typically require human intelligence—such as reasoning, learning, perception, and language understanding.\n\n### Key Highlights Covered in This Video\n- **What is AI?** Defining rational agents that perceive their environment through sensors and act upon it using actuators.\n- **Search & Problem Solving:** Formulating real-world tasks as state-space graphs using Breadth-First Search, Depth-First Search, and **A* Heuristic Search**.\n- **Symbolic vs. Statistical AI:** How rule-based expert systems evolved into data-driven Machine Learning and modern Large Language Models.\n- **Responsible AI:** Addressing fairness, transparency, and safety when deploying automated decision systems.',
            },
            {
              title: 'Introduction to AI Checkpoint Quiz',
              type: 'quiz',
              duration: 360,
              description: 'Verify your understanding of AI fundamentals and intelligent agents.',
              content: 'Score 70% or higher to complete your assessment.',
              quizSpec: {
                title: 'Introduction to AI Assessment',
                timeLimitMinutes: 8,
                passingScore: 70,
                isFinalExam: true,
                questions: [
                  {
                    questionText: 'What is a rational agent in Artificial Intelligence?',
                    type: 'single',
                    options: [
                      'An agent that acts to achieve the best expected outcome based on its percepts and knowledge',
                      'A database table without indexes',
                      'A static HTML stylesheet',
                      'A compiler optimization flag',
                    ],
                    correctAnswers: [0],
                    explanation: 'A rational agent selects actions that maximize its expected performance measure.',
                    points: 50,
                  },
                  {
                    questionText: 'Which search algorithm uses both path cost g(n) and heuristic estimate h(n)?',
                    type: 'single',
                    options: ['Breadth-First Search', 'A* Search', 'Linear Scan', 'Bubble Sort'],
                    correctAnswers: [1],
                    explanation: 'A* evaluates f(n) = g(n) + h(n) to find optimal paths efficiently.',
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
      title: 'Introduction to Machine Learning',
      slug: 'introduction-to-machine-learning',
      subtitle: 'Master supervised & unsupervised learning, regression, classification, and model evaluation.',
      description:
        'Learn how machines extract patterns from data without explicit rule programming. Cover linear and logistic regression, decision trees, clustering, feature engineering, cross-validation, and avoiding overfitting.',
      thumbnail: 'https://images.unsplash.com/photo-1555949963-aa79dcee981c?auto=format&fit=crop&w=1200&q=80',
      previewVideoUrl: DEMO_VIDEO,
      category: 'AI & Machine Learning',
      level: 'Beginner',
      price: 50,
      isFree: false,
      instructor: instructor1._id,
      status: 'published',
      isFeatured: true,
      requirements: ['Basic algebra and familiarity with data tables'],
      outcomes: [
        'Distinguish between supervised, unsupervised, and reinforcement learning',
        'Train and evaluate regression and classification models',
        'Apply train/validation/test splits, regularization, and bias-variance analysis',
      ],
      tags: ['Machine Learning', 'ML', 'Regression', 'Classification', 'Data Science'],
      averageRating: 4.85,
      ratingsCount: 138,
      enrolledCount: 780,
      sections: [
        {
          title: 'Module 1: Supervised & Unsupervised Learning',
          description: 'End-to-end machine learning workflow and evaluation metrics.',
          lessons: [
            {
              title: 'Introduction to Machine Learning — Core Lecture',
              type: 'video',
              videoUrl: DEMO_VIDEO,
              duration: 600,
              isFreePreview: true,
              description: 'Walk through the ML pipeline: features, labels, loss functions, gradient descent, and evaluation.',
              content:
                '# Video Summary: Introduction to Machine Learning\n\nMachine Learning enables computers to learn predictive patterns directly from historical data rather than relying on hand-coded rules.\n\n### Key Highlights Covered in This Video\n- **Supervised Learning:** Learning a mapping from input features `X` to target labels `y` (Linear Regression for continuous values, Logistic Regression & Random Forests for classification).\n- **Unsupervised Learning:** Discovering hidden structure in unlabeled data using **K-Means Clustering** and **PCA** dimensionality reduction.\n- **Optimization & Loss Functions:** Minimizing Mean Squared Error (MSE) or Cross-Entropy Loss via **Gradient Descent**.\n- **Generalization:** Splitting datasets into training, validation, and test sets to detect overfitting and balance the bias-variance tradeoff.',
            },
            {
              title: 'Machine Learning Capstone Brief',
              type: 'assignment',
              duration: 600,
              description: 'Outline a supervised ML pipeline for predicting student course completion.',
              content: 'Submit your feature selection and evaluation metric plan.',
              assignmentSpec: {
                title: 'ML Pipeline Design Proposal',
                instructions: 'Describe the input features, target variable, model choice, and evaluation metrics (Precision/Recall/F1) for an LMS churn predictor.',
                maxScore: 100,
                rubric: [
                  { criterion: 'Feature Engineering & Data Split', maxPoints: 50, description: 'Clear train/val/test hygiene' },
                  { criterion: 'Model & Metric Selection', maxPoints: 50, description: 'Appropriate algorithm and metrics' },
                ],
              },
            },
          ],
        },
      ],
    },
    {
      title: 'Introduction to Deep Learning',
      slug: 'introduction-to-deep-learning',
      subtitle: 'Build neural networks, understand backpropagation, activation functions, CNNs, and Transformers.',
      description:
        'Dive into multi-layer neural networks and representation learning. Understand perceptrons, ReLU/Sigmoid activations, forward and backward propagation, optimizers like Adam, Convolutional Neural Networks, and attention mechanisms.',
      thumbnail: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=1200&q=80',
      previewVideoUrl: DEMO_VIDEO,
      category: 'AI & Machine Learning',
      level: 'Intermediate',
      price: 50,
      isFree: false,
      instructor: instructor1._id,
      status: 'published',
      isFeatured: true,
      requirements: ['Introduction to Machine Learning or basic calculus intuition'],
      outcomes: [
        'Build multi-layer neural networks with modern activation functions',
        'Understand computational graphs, chain rule, and backpropagation',
        'Explore CNNs for computer vision and Transformers for sequence modeling',
      ],
      tags: ['Deep Learning', 'Neural Networks', 'Backpropagation', 'CNN', 'Transformers'],
      averageRating: 4.9,
      ratingsCount: 119,
      enrolledCount: 690,
      sections: [
        {
          title: 'Module 1: Neural Networks & Backpropagation',
          description: 'Neurons, layers, loss landscapes, and deep architectures.',
          lessons: [
            {
              title: 'Introduction to Deep Learning — Core Lecture',
              type: 'video',
              videoUrl: DEMO_VIDEO,
              duration: 630,
              isFreePreview: true,
              description: 'How deep neural networks learn hierarchical representations via backpropagation.',
              content:
                '# Video Summary: Introduction to Deep Learning\n\nDeep Learning uses stacked layers of artificial neurons to automatically learn hierarchical features from raw images, audio, and text.\n\n### Key Highlights Covered in This Video\n- **Perceptrons & Dense Layers:** Computing weighted sums `z = Wx + b` followed by non-linear activations (**ReLU**, **GELU**, **Softmax**).\n- **Backpropagation:** Applying the calculus chain rule backward through the computational graph to compute parameter gradients.\n- **Modern Optimizers & Regularization:** Stabilizing training using **Adam**, **Batch/Layer Normalization**, and **Dropout**.\n- **Specialized Architectures:** **CNNs** for spatial image features and **Self-Attention Transformers** for language and multimodal tasks.',
            },
          ],
        },
      ],
    },

    // --- FREE COURSES (Last 7 — Free Enrollment & Immediate Video Access) ---
    {
      title: 'Java',
      slug: 'java',
      subtitle: 'Learn Object-Oriented Programming, JVM internals, collections, generics, and multithreading in Java.',
      description:
        'Master Java programming from syntax basics to enterprise-ready object-oriented design. Cover classes, interfaces, inheritance, polymorphism, exception handling, the Java Collections Framework, Streams API, and concurrency.',
      thumbnail: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=1200&q=80',
      previewVideoUrl: DEMO_VIDEO,
      category: 'Programming Languages',
      level: 'Beginner',
      price: 0,
      isFree: true,
      instructor: instructor2._id,
      status: 'published',
      isFeatured: false,
      requirements: ['No prior programming experience required'],
      outcomes: [
        'Write clean, strongly-typed Java programs running on the JVM',
        'Apply Object-Oriented principles: encapsulation, inheritance, and polymorphism',
        'Use ArrayList, HashMap, generics, lambdas, and Streams effectively',
      ],
      tags: ['Java', 'OOP', 'JVM', 'Programming'],
      averageRating: 4.8,
      ratingsCount: 210,
      enrolledCount: 1420,
      sections: [
        {
          title: 'Module 1: Java Fundamentals & OOP',
          description: 'JVM architecture, data types, classes, and collections.',
          lessons: [
            {
              title: 'Java Programming — Complete Overview',
              type: 'video',
              videoUrl: DEMO_VIDEO,
              duration: 520,
              isFreePreview: true,
              description: 'Step-by-step introduction to Java syntax, JVM execution, OOP pillars, and Collections.',
              content:
                '# Video Summary: Java\n\nJava is a class-based, object-oriented, platform-independent language designed around the **"Write Once, Run Anywhere"** JVM model.\n\n### Key Highlights Covered in This Video\n- **JVM, JRE & JDK:** How Java source files (`.java`) compile into bytecode (`.class`) executed by the Java Virtual Machine.\n- **Four Pillars of OOP:** Encapsulation, Inheritance, Polymorphism, and Abstraction using classes and interfaces.\n- **Memory & Exception Safety:** Checked vs. unchecked exceptions (`try-catch-finally`) and automatic Garbage Collection.\n- **Collections & Streams:** Organizing data with `List`, `Set`, and `Map`, and transforming collections declaratively.',
            },
          ],
        },
      ],
    },
    {
      title: 'Python',
      slug: 'python',
      subtitle: 'Write clean, Pythonic code with data structures, functions, modules, file I/O, and automation.',
      description:
        'Build a rock-solid foundation in Python—the most versatile language for web backends, automation, data science, and AI. Master lists, dictionaries, comprehensions, functions, OOP, virtual environments, and standard library tools.',
      thumbnail: 'https://images.unsplash.com/photo-1526379095098-d400fd0bf935?auto=format&fit=crop&w=1200&q=80',
      previewVideoUrl: DEMO_VIDEO,
      category: 'Programming Languages',
      level: 'Beginner',
      price: 0,
      isFree: true,
      instructor: instructor1._id,
      status: 'published',
      isFeatured: false,
      requirements: ['No prior coding experience needed'],
      outcomes: [
        'Master Python variables, control flow, functions, and error handling',
        'Manipulate lists, tuples, sets, and dictionaries with comprehensions',
        'Structure reusable modules, classes, and virtual environments',
      ],
      tags: ['Python', 'Scripting', 'Data Structures', 'Automation'],
      averageRating: 4.9,
      ratingsCount: 275,
      enrolledCount: 1890,
      sections: [
        {
          title: 'Module 1: Python Core & Data Structures',
          description: 'Syntax, idiomatic comprehensions, functions, and packages.',
          lessons: [
            {
              title: 'Python — Complete Foundations Video',
              type: 'video',
              videoUrl: DEMO_VIDEO,
              duration: 480,
              isFreePreview: true,
              description: 'Learn Python syntax, dynamic typing, built-in collections, and clean function design.',
              content:
                '# Video Summary: Python\n\nPython emphasizes readability, rapid prototyping, and a rich ecosystem spanning web engineering, scripting, and machine learning.\n\n### Key Highlights Covered in This Video\n- **Readable Syntax:** Indentation-scoped blocks, dynamic typing, and expressive f-strings.\n- **Core Data Structures:** Fast lookups with `dict` and `set`, ordered sequences with `list` and `tuple`, and concise list comprehensions.\n- **Functions & Modules:** Default/keyword arguments, `*args` / `**kwargs`, generators, and organizing packages with `venv` and `pip`.\n- **Error Handling & File I/O:** Using context managers (`with open(...)`) for safe resource cleanup.',
            },
          ],
        },
      ],
    },
    {
      title: 'HTML',
      slug: 'html',
      subtitle: 'Structure accessible, semantic, SEO-friendly web pages using modern HTML5 elements and forms.',
      description:
        'Learn the foundational language of the World Wide Web. Understand document structure, semantic HTML5 landmarks, accessible forms and validation, responsive media embeds, tables, and metadata best practices.',
      thumbnail: 'https://images.unsplash.com/photo-1542831371-29b0f74f9713?auto=format&fit=crop&w=1200&q=80',
      previewVideoUrl: DEMO_VIDEO,
      category: 'Web Development',
      level: 'Beginner',
      price: 0,
      isFree: true,
      instructor: instructor2._id,
      status: 'published',
      isFeatured: false,
      requirements: ['Any web browser and code editor'],
      outcomes: [
        'Build clean HTML5 document trees with semantic landmarks',
        'Create accessible forms with native input types and validation attributes',
        'Embed images, audio, video, captions, and SEO metadata properly',
      ],
      tags: ['HTML', 'HTML5', 'Web Development', 'Accessibility'],
      averageRating: 4.8,
      ratingsCount: 190,
      enrolledCount: 1610,
      sections: [
        {
          title: 'Module 1: Semantic HTML5 & Accessible Forms',
          description: 'DOM structure, semantic tags, media, and forms.',
          lessons: [
            {
              title: 'HTML — Semantic Web Structure Lecture',
              type: 'video',
              videoUrl: DEMO_VIDEO,
              duration: 420,
              isFreePreview: true,
              description: 'Master semantic HTML5 tags, headings, links, media tracks, and form accessibility.',
              content:
                '# Video Summary: HTML\n\nHyperText Markup Language (**HTML5**) defines the meaning and structure of every page on the web.\n\n### Key Highlights Covered in This Video\n- **Document Anatomy:** `<!DOCTYPE html>`, `<head>` metadata, viewport configuration, and the DOM tree.\n- **Semantic Landmarks:** Using `<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, and `<footer>` for screen readers and SEO.\n- **Interactive Forms:** Associating `<label>` elements with `<input>`, `<select>`, and `<textarea>`, plus native HTML5 validation.\n- **Rich Media:** Embedding responsive `<img>` and `<video>` elements with `<track>` captions.',
            },
          ],
        },
      ],
    },
    {
      title: 'Java Script',
      slug: 'java-script',
      subtitle: 'Master modern ES6+ JavaScript, DOM manipulation, closures, promises, async/await, and fetch APIs.',
      description:
        'Bring web pages to life with JavaScript. Learn variables, lexical scope, closures, higher-order array methods, DOM events, the event loop, Promises, async/await, and modular ES6+ architecture.',
      thumbnail: 'https://images.unsplash.com/photo-1579468118864-1b9ea3c0db4a?auto=format&fit=crop&w=1200&q=80',
      previewVideoUrl: DEMO_VIDEO,
      category: 'Web Development',
      level: 'Beginner',
      price: 0,
      isFree: true,
      instructor: instructor2._id,
      status: 'published',
      isFeatured: false,
      requirements: ['Basic HTML familiarity'],
      outcomes: [
        'Write clean ES6+ code using arrow functions, destructuring, and modules',
        'Manipulate the DOM and handle browser events smoothly',
        'Coordinate asynchronous API calls with Promises, async/await, and fetch()',
      ],
      tags: ['JavaScript', 'ES6', 'DOM', 'Async', 'Frontend'],
      averageRating: 4.9,
      ratingsCount: 245,
      enrolledCount: 1750,
      sections: [
        {
          title: 'Module 1: Modern ES6+, DOM & Async JavaScript',
          description: 'Execution context, closures, events, and async workflows.',
          lessons: [
            {
              title: 'Java Script — Modern ES6+ & Async Mastery',
              type: 'video',
              videoUrl: DEMO_VIDEO,
              duration: 540,
              isFreePreview: true,
              description: 'Explore modern JavaScript syntax, closures, DOM interactivity, and the event loop.',
              content:
                '# Video Summary: Java Script\n\nJavaScript is the dynamic programming language of the browser and modern full-stack web applications.\n\n### Key Highlights Covered in This Video\n- **Modern ES6+ Syntax:** `let` & `const`, template literals, destructuring, spread/rest operators, and arrow functions.\n- **Functions & Closures:** First-class functions, lexical scoping, and functional array pipelines (`map`, `filter`, `reduce`).\n- **DOM & Event Delegation:** Selecting nodes, updating UI state, and listening to user interactions efficiently.\n- **Event Loop & Async/Await:** How microtasks, `Promise` chains, and `async/await` keep UIs non-blocking during `fetch()` requests.',
            },
          ],
        },
      ],
    },
    {
      title: 'CSS',
      slug: 'css',
      subtitle: 'Design responsive, pixel-perfect layouts with Flexbox, CSS Grid, custom properties, and animations.',
      description:
        'Transform plain markup into polished responsive interfaces. Master the CSS box model, specificity, cascade layers, Flexbox, CSS Grid, responsive media queries, CSS variables, transitions, and keyframe animations.',
      thumbnail: 'https://images.unsplash.com/photo-1507721999472-8ed4421c4af2?auto=format&fit=crop&w=1200&q=80',
      previewVideoUrl: DEMO_VIDEO,
      category: 'Web Development',
      level: 'Beginner',
      price: 0,
      isFree: true,
      instructor: instructor2._id,
      status: 'published',
      isFeatured: false,
      requirements: ['Basic HTML structure knowledge'],
      outcomes: [
        'Master the CSS box model, positioning, cascade, and specificity',
        'Build fluid 1D and 2D layouts using Flexbox and CSS Grid',
        'Create themeable design tokens with CSS custom properties and smooth animations',
      ],
      tags: ['CSS', 'Flexbox', 'CSS Grid', 'Responsive Design'],
      averageRating: 4.8,
      ratingsCount: 178,
      enrolledCount: 1490,
      sections: [
        {
          title: 'Module 1: Box Model, Flexbox, Grid & Responsive UI',
          description: 'Modern layout engines, fluid typography, and animations.',
          lessons: [
            {
              title: 'CSS — Modern Layouts & Styling Lecture',
              type: 'video',
              videoUrl: DEMO_VIDEO,
              duration: 460,
              isFreePreview: true,
              description: 'Learn how Flexbox, CSS Grid, custom variables, and transitions work together.',
              content:
                '# Video Summary: CSS\n\nCascading Style Sheets (**CSS**) control layout, visual hierarchy, color systems, responsiveness, and motion across devices.\n\n### Key Highlights Covered in This Video\n- **Box Model & Sizing:** Using `box-sizing: border-box`, margin, padding, border, and logical properties.\n- **Flexbox vs. CSS Grid:** One-dimensional alignment with Flexbox (`justify-content`, `align-items`) and two-dimensional page grids (`grid-template-columns`).\n- **Responsive Design:** Fluid units (`rem`, `%`, `clamp()`), mobile-first breakpoints, and container queries.\n- **Custom Properties & Motion:** Defining reusable `--theme` variables and GPU-friendly `transform` / `opacity` transitions.',
            },
          ],
        },
      ],
    },
    {
      title: 'Node JS',
      slug: 'node-js',
      subtitle: 'Build fast, scalable backend APIs with Node.js event-driven architecture, streams, and Express.',
      description:
        'Take JavaScript to the server with Node.js. Understand V8 and libuv non-blocking I/O, ES modules, file system & streams, RESTful API routing with Express, middleware pipelines, authentication, and error handling.',
      thumbnail: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80',
      previewVideoUrl: DEMO_VIDEO,
      category: 'Web Development',
      level: 'Intermediate',
      price: 0,
      isFree: true,
      instructor: instructor2._id,
      status: 'published',
      isFeatured: false,
      requirements: ['Working knowledge of JavaScript'],
      outcomes: [
        'Understand Node.js event loop, non-blocking I/O, buffers, and streams',
        'Build modular REST APIs with Express routers and middleware',
        'Implement request validation, authentication, and centralized error handling',
      ],
      tags: ['Node.js', 'Express', 'Backend', 'REST API'],
      averageRating: 4.85,
      ratingsCount: 162,
      enrolledCount: 1340,
      sections: [
        {
          title: 'Module 1: Node.js Runtime & Express REST APIs',
          description: 'Event-driven runtime, modules, streams, and Express servers.',
          lessons: [
            {
              title: 'Node JS — Backend Architecture Lecture',
              type: 'video',
              videoUrl: DEMO_VIDEO,
              duration: 530,
              isFreePreview: true,
              description: 'Explore how Node.js handles concurrent connections and structures Express APIs.',
              content:
                '# Video Summary: Node JS\n\nNode.js is an asynchronous, event-driven JavaScript runtime built on Chrome\'s V8 engine for high-throughput network services.\n\n### Key Highlights Covered in This Video\n- **Single-Threaded Event Loop:** Offloading file, DNS, and network I/O via **libuv** without blocking the main JS thread.\n- **Modules & Streams:** ES Modules (`import`/`export`), `fs/promises`, and processing large files in chunks with Node Streams.\n- **Express Middleware Pipeline:** Structuring routes, controllers, JSON body parsing, CORS, and authentication guards.\n- **Production Readiness:** Environment variables, graceful shutdown, and centralized error-handling middleware.',
            },
          ],
        },
      ],
    },
    {
      title: 'Introduction to C and C++',
      slug: 'introduction-to-c-and-cpp',
      subtitle: 'Master systems programming, pointers, memory management, data structures, and C++ OOP & STL.',
      description:
        'Build deep computer science intuition by learning how software interacts directly with memory and hardware. Cover C compilation, pointers, arrays, structs, stack vs. heap allocation, and modern C++ classes, RAII, templates, and the Standard Template Library (STL).',
      thumbnail: 'https://images.unsplash.com/photo-1515879218367-8466d910aaa4?auto=format&fit=crop&w=1200&q=80',
      previewVideoUrl: DEMO_VIDEO,
      category: 'Programming Languages',
      level: 'Beginner',
      price: 0,
      isFree: true,
      instructor: instructor2._id,
      status: 'published',
      isFeatured: false,
      requirements: ['Curiosity about how computers work under the hood'],
      outcomes: [
        'Compile C and C++ programs and understand preprocessing, linking, and memory layout',
        'Work confidently with pointers, references, arrays, and dynamic memory',
        'Write fast, safe C++ code using classes, RAII, smart pointers, and STL containers',
      ],
      tags: ['C', 'C++', 'Pointers', 'Memory Management', 'STL'],
      averageRating: 4.9,
      ratingsCount: 195,
      enrolledCount: 1520,
      sections: [
        {
          title: 'Module 1: C Memory Model & Modern C++ Foundations',
          description: 'Compilation pipeline, pointers, RAII, and STL containers.',
          lessons: [
            {
              title: 'Introduction to C and C++ — Systems Lecture',
              type: 'video',
              videoUrl: DEMO_VIDEO,
              duration: 580,
              isFreePreview: true,
              description: 'Understand stack vs. heap memory, pointers, structs, C++ classes, and STL vectors/maps.',
              content:
                '# Video Summary: Introduction to C and C++\n\nC and C++ form the performance backbone of operating systems, game engines, compilers, embedded devices, and AI runtimes.\n\n### Key Highlights Covered in This Video\n- **Compilation Pipeline:** Preprocessing, compiling, assembling, and linking source code into native machine executables.\n- **Pointers & Memory Layout:** Understanding memory addresses (`&`), dereferencing (`*`), stack frames, and heap allocation.\n- **From C Structs to C++ Classes:** Constructors, destructors, references, function overloading, and **RAII** resource safety.\n- **Standard Template Library (STL):** Leveraging `std::vector`, `std::string`, `std::unordered_map`, and `<algorithm>` for high-speed code.',
            },
          ],
        },
      ],
    },
  ];

  const createdCourses = [];
  const courseLessonMap = {};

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

  const introAiCourse = createdCourses[0];
  const introMlCourse = createdCourses[1];
  const introDlCourse = createdCourses[2];
  const javaCourse = createdCourses[3];
  const pythonCourse = createdCourses[4];
  const htmlCourse = createdCourses[5];
  const jsCourse = createdCourses[6];
  const cssCourse = createdCourses[7];
  const nodeCourse = createdCourses[8];
  const cppCourse = createdCourses[9];

  const introAiLessons = courseLessonMap[introAiCourse.slug].lessons;
  const introMlLessons = courseLessonMap[introMlCourse.slug].lessons;
  const introDlLessons = courseLessonMap[introDlCourse.slug].lessons;
  const javaLessons = courseLessonMap[javaCourse.slug].lessons;
  const pythonLessons = courseLessonMap[pythonCourse.slug].lessons;
  const jsLessons = courseLessonMap[jsCourse.slug].lessons;

  // 4. Coupons (in ₹)
  await Coupon.insertMany([
    {
      code: 'WELCOME50',
      discountType: 'percent',
      discountValue: 50,
      maxDiscountAmount: 25,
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
      minPurchaseAmount: 40,
      usageLimit: 200,
      usedCount: 11,
      expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      isActive: true,
      createdBy: admin._id,
    },
  ]);

  // 5. Orders & Enrollments (Total ₹550 distributed across the last 6 months so Admin & Instructor graphs look vibrant!)
  const ordersSpec = [
    { inv: 'INV-2026-1001', student: student1._id, course: introAiCourse._id, amount: 50, days: 150 },
    { inv: 'INV-2026-1002', student: student4._id, course: introAiCourse._id, amount: 50, days: 120 },
    { inv: 'INV-2026-1003', student: student5._id, course: introMlCourse._id, amount: 50, days: 95 },
    { inv: 'INV-2026-1004', student: student1._id, course: introMlCourse._id, amount: 50, days: 90 },
    { inv: 'INV-2026-1005', student: student2._id, course: introAiCourse._id, amount: 50, days: 62 },
    { inv: 'INV-2026-1006', student: student6._id, course: introDlCourse._id, amount: 50, days: 58 },
    { inv: 'INV-2026-1007', student: student3._id, course: introAiCourse._id, amount: 50, days: 32 },
    { inv: 'INV-2026-1008', student: student4._id, course: introMlCourse._id, amount: 50, days: 26 },
    { inv: 'INV-2026-1009', student: student1._id, course: introDlCourse._id, amount: 50, days: 2 },
    { inv: 'INV-2026-1010', student: student5._id, course: introAiCourse._id, amount: 50, days: 1 },
    { inv: 'INV-2026-1011', student: student2._id, course: introDlCourse._id, amount: 50, days: 0 },
  ];

  const createdOrders = [];
  for (let i = 0; i < ordersSpec.length; i++) {
    const o = ordersSpec[i];
    const doc = await Order.create({
      invoiceNumber: o.inv,
      student: o.student,
      course: o.course,
      originalAmount: 50,
      discountAmount: 0,
      finalAmount: o.amount,
      paymentMethod: 'card_demo',
      status: 'paid',
      transactionId: `TXN-DEMO-908${10 + i}`,
      createdAt: daysAgo(o.days),
    });
    createdOrders.push(doc);
  }

  await Enrollment.insertMany([
    // Paid enrollments matching the 11 orders across months (Total ₹550)
    { student: student1._id, course: introAiCourse._id, status: 'completed', pricePaid: 50, order: createdOrders[0]._id, completionPercent: 100, lastAccessedAt: daysAgo(1), completedAt: daysAgo(1), createdAt: daysAgo(150) },
    { student: student4._id, course: introAiCourse._id, status: 'completed', pricePaid: 50, order: createdOrders[1]._id, completionPercent: 100, lastAccessedAt: daysAgo(3), completedAt: daysAgo(10), createdAt: daysAgo(125) },
    { student: student5._id, course: introMlCourse._id, status: 'active', pricePaid: 50, order: createdOrders[2]._id, completionPercent: 75, lastAccessedAt: daysAgo(2), createdAt: daysAgo(115) },
    { student: student1._id, course: introMlCourse._id, status: 'active', pricePaid: 50, order: createdOrders[3]._id, completionPercent: 60, lastAccessedAt: daysAgo(0), createdAt: daysAgo(92) },
    { student: student2._id, course: introAiCourse._id, status: 'active', pricePaid: 50, order: createdOrders[4]._id, completionPercent: 80, lastAccessedAt: daysAgo(1), createdAt: daysAgo(85) },
    { student: student6._id, course: introDlCourse._id, status: 'active', pricePaid: 50, order: createdOrders[5]._id, completionPercent: 45, lastAccessedAt: daysAgo(4), createdAt: daysAgo(64) },
    { student: student3._id, course: introAiCourse._id, status: 'active', pricePaid: 50, order: createdOrders[6]._id, completionPercent: 20, lastAccessedAt: daysAgo(12), createdAt: daysAgo(58) },
    { student: student4._id, course: introMlCourse._id, status: 'active', pricePaid: 50, order: createdOrders[7]._id, completionPercent: 90, lastAccessedAt: daysAgo(1), createdAt: daysAgo(35) },
    { student: student1._id, course: introDlCourse._id, status: 'completed', pricePaid: 50, order: createdOrders[8]._id, completionPercent: 100, lastAccessedAt: daysAgo(1), completedAt: daysAgo(1), createdAt: daysAgo(2) },
    { student: student5._id, course: introAiCourse._id, status: 'active', pricePaid: 50, order: createdOrders[9]._id, completionPercent: 55, lastAccessedAt: daysAgo(1), createdAt: daysAgo(1) },
    { student: student2._id, course: introDlCourse._id, status: 'active', pricePaid: 50, order: createdOrders[10]._id, completionPercent: 35, lastAccessedAt: daysAgo(0), createdAt: daysAgo(0) },

    // Free course enrollments distributed across tracks & months
    { student: student1._id, course: pythonCourse._id, status: 'completed', pricePaid: 0, completionPercent: 100, lastAccessedAt: daysAgo(1), createdAt: daysAgo(140) },
    { student: student2._id, course: jsCourse._id, status: 'completed', pricePaid: 0, completionPercent: 100, lastAccessedAt: daysAgo(2), createdAt: daysAgo(95) },
    { student: student3._id, course: cppCourse._id, status: 'active', pricePaid: 0, completionPercent: 25, lastAccessedAt: daysAgo(12), createdAt: daysAgo(60) },
    { student: student4._id, course: javaCourse._id, status: 'active', pricePaid: 0, completionPercent: 70, lastAccessedAt: daysAgo(2), createdAt: daysAgo(30) },
    { student: student5._id, course: htmlCourse._id, status: 'completed', pricePaid: 0, completionPercent: 100, lastAccessedAt: daysAgo(2), createdAt: daysAgo(25) },
    { student: student5._id, course: cssCourse._id, status: 'active', pricePaid: 0, completionPercent: 85, lastAccessedAt: daysAgo(1), createdAt: daysAgo(1) },
    { student: student6._id, course: nodeCourse._id, status: 'active', pricePaid: 0, completionPercent: 65, lastAccessedAt: daysAgo(0), createdAt: daysAgo(0) },
  ]);

  // 6. Progress across multiple lessons so Lesson Completion Funnel & Student stats are well populated
  await Progress.insertMany([
    {
      student: student1._id,
      course: introAiCourse._id,
      completedLessons: introAiLessons.map((l) => l._id),
      lessonPositions: { [introAiLessons[0]._id.toString()]: 10 },
      lastLesson: introAiLessons[introAiLessons.length - 1]._id,
      totalStudySeconds: 4200,
      percentComplete: 100,
    },
    {
      student: student1._id,
      course: introMlCourse._id,
      completedLessons: [introMlLessons[0]._id],
      lastLesson: introMlLessons[0]._id,
      totalStudySeconds: 2400,
      percentComplete: 60,
    },
    {
      student: student1._id,
      course: introDlCourse._id,
      completedLessons: introDlLessons.map((l) => l._id),
      lastLesson: introDlLessons[0]._id,
      totalStudySeconds: 3100,
      percentComplete: 100,
    },
    {
      student: student1._id,
      course: pythonCourse._id,
      completedLessons: pythonLessons.map((l) => l._id),
      lastLesson: pythonLessons[0]._id,
      totalStudySeconds: 1800,
      percentComplete: 100,
    },
    {
      student: student2._id,
      course: introAiCourse._id,
      completedLessons: [introAiLessons[0]._id],
      lastLesson: introAiLessons[0]._id,
      totalStudySeconds: 1900,
      percentComplete: 80,
    },
    {
      student: student2._id,
      course: jsCourse._id,
      completedLessons: jsLessons.map((l) => l._id),
      lastLesson: jsLessons[0]._id,
      totalStudySeconds: 2100,
      percentComplete: 100,
    },
    {
      student: student4._id,
      course: introAiCourse._id,
      completedLessons: introAiLessons.map((l) => l._id),
      lastLesson: introAiLessons[0]._id,
      totalStudySeconds: 3600,
      percentComplete: 100,
    },
    {
      student: student4._id,
      course: javaCourse._id,
      completedLessons: javaLessons.map((l) => l._id),
      lastLesson: javaLessons[0]._id,
      totalStudySeconds: 2200,
      percentComplete: 70,
    },
    {
      student: student5._id,
      course: introMlCourse._id,
      completedLessons: [introMlLessons[0]._id],
      lastLesson: introMlLessons[0]._id,
      totalStudySeconds: 2000,
      percentComplete: 75,
    },
  ]);

  // 7. Quiz Attempts & Submissions
  const aiQuiz = courseLessonMap[introAiCourse.slug].quizzes[0];
  if (aiQuiz) {
    await QuizAttempt.create({
      quiz: aiQuiz._id,
      course: introAiCourse._id,
      student: student1._id,
      scorePercent: 100,
      earnedPoints: 100,
      totalPoints: 100,
      passed: true,
      timeSpentSeconds: 120,
      answers: aiQuiz.questions.map((q) => ({
        questionId: q._id,
        selectedOptions: q.correctAnswers,
        isCorrect: true,
        pointsEarned: q.points,
      })),
    });
  }

  const mlAssignment = courseLessonMap[introMlCourse.slug].assignments[0];
  if (mlAssignment) {
    await Submission.create({
      assignment: mlAssignment._id,
      course: introMlCourse._id,
      student: student1._id,
      textContent: 'Selected engagement frequency, video watch completion, and quiz scores with stratified 5-fold cross-validation.',
      status: 'submitted',
    });
  }

  // 8. Notes & Starter Comments across courses
  await Note.create({
    student: student1._id,
    course: introAiCourse._id,
    lesson: introAiLessons[0]._id,
    timestampSeconds: 5,
    content: 'Rational agents select actions that maximize expected performance.',
    isBookmark: true,
  });

  await Discussion.insertMany([
    {
      course: introAiCourse._id,
      lesson: introAiLessons[0]._id,
      author: student1._id,
      authorName: student1.name,
      title: 'Great introduction to AI concepts!',
      content: 'The breakdown between symbolic search and data-driven machine learning made everything click.',
      upvotes: [student2._id, instructor1._id],
      isResolved: true,
      replies: [
        {
          author: instructor1._id,
          authorName: instructor1.name,
          content: 'Glad it helped! Make sure to click the Content button above to review the key takeaways.',
          isInstructorAnswer: true,
        },
      ],
    },
    {
      course: pythonCourse._id,
      lesson: pythonLessons[0]._id,
      author: student2._id,
      authorName: student2.name,
      title: 'Super clear Python walkthrough',
      content: 'List comprehensions and dictionary patterns are explained really cleanly in this video.',
      upvotes: [student1._id],
      replies: [],
    },
  ]);

  // 9. Reviews
  await Review.insertMany([
    {
      course: introAiCourse._id,
      student: student1._id,
      rating: 5,
      title: 'Worth every rupee!',
      comment: 'Only ₹50 for such a clear and structured Introduction to AI course.',
    },
    {
      course: pythonCourse._id,
      student: student2._id,
      rating: 5,
      title: 'Best free Python starter course',
      comment: 'Instant enrollment and clear video summary right below the lecture.',
    },
  ]);

  // 10. Certificates (including verifiable /verify/SLMS-2026-DEMO01)
  await Certificate.insertMany([
    {
      certificateId: 'SLMS-2026-DEMO01',
      student: student1._id,
      course: introAiCourse._id,
      studentName: student1.name,
      courseTitle: introAiCourse.title,
      instructorName: instructor1.name,
      finalScore: 100,
      issuedAt: daysAgo(1),
      isValid: true,
    },
    {
      certificateId: 'SLMS-2026-DEMO02',
      student: student1._id,
      course: introDlCourse._id,
      studentName: student1.name,
      courseTitle: introDlCourse.title,
      instructorName: instructor1.name,
      finalScore: 95,
      issuedAt: daysAgo(2),
      isValid: true,
    },
    {
      certificateId: 'SLMS-2026-DEMO03',
      student: student4._id,
      course: introAiCourse._id,
      studentName: student4.name,
      courseTitle: introAiCourse.title,
      instructorName: instructor1.name,
      finalScore: 92,
      issuedAt: daysAgo(10),
      isValid: true,
    },
  ]);

  // 11. Notifications & Audit Logs
  await Notification.insertMany([
    {
      recipient: student1._id,
      sender: instructor1._id,
      type: 'certificate',
      title: 'Certificate Unlocked!',
      message: `Congratulations! You earned your verified certificate for "${introAiCourse.title}".`,
      link: '/verify/SLMS-2026-DEMO01',
    },
  ]);

  await AuditLog.insertMany([
    {
      actor: admin._id,
      actorName: admin.name,
      actorRole: admin.role,
      action: 'CATALOG_CONFIGURED',
      targetType: 'Course',
      targetId: introAiCourse._id.toString(),
      details: 'Published 3 paid AI/ML/DL courses (₹50) and 7 free programming/web courses',
    },
  ]);

  if (!silent) {
    console.log('[Seed] Successfully seeded 10 courses (3 paid @ ₹50, 7 free), demo videos, summaries, and comments!');
  }
  return { seeded: true };
}
