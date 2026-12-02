import { GoogleGenerativeAI } from '@google/generative-ai';

function getGeminiModel() {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return null;
  const genAI = new GoogleGenerativeAI(key);
  return genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
}

function extractKeyTerms(text = '') {
  const cleaned = text
    .replace(/[#`*_\[\]()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const sentences = cleaned.split(/(?<=[.!?])\s+/).filter((s) => s.length > 20);
  const words = cleaned
    .split(/\W+/)
    .filter((w) => w.length > 4 && !['about', 'there', 'which', 'their', 'where', 'should', 'these', 'those', 'lesson', 'course'].includes(w.toLowerCase()));
  const uniqueTerms = [...new Set(words)].slice(0, 6);
  return { cleaned, sentences, uniqueTerms };
}

export async function askStudyCompanion({
  courseTitle,
  lessonTitle,
  lessonContent = '',
  question,
  mode = 'qa',
}) {
  const model = getGeminiModel();

  if (model) {
    try {
      const modeDirective =
        mode === 'summary'
          ? 'Provide a crisp bulleted summary of the lesson with 3 key takeaways.'
          : mode === 'eli5'
          ? 'Explain the core concept simply using a clear real-world analogy.'
          : 'Answer the student question directly, concisely, and accurately based on the lesson context.';

      const prompt = `You are SmartLMS AI Study Companion, an encouraging expert tutor.
Course: ${courseTitle}
Lesson: ${lessonTitle}
Lesson Context:
${lessonContent.slice(0, 4000)}

Instruction: ${modeDirective}
Student Request: ${question || 'Summarize this lesson.'}`;

      const result = await model.generateContent(prompt);
      const reply = result.response.text();
      if (reply) {
        return { reply, provider: 'gemini' };
      }
    } catch (err) {
      console.warn('[AI Service] Gemini call failed, falling back:', err.message);
    }
  }

  // Graceful contextual fallback
  const { sentences, uniqueTerms } = extractKeyTerms(`${lessonTitle}. ${lessonContent}`);
  const keyPoints = sentences.slice(0, 3);
  const termsText = uniqueTerms.length ? uniqueTerms.join(', ') : 'architecture, security, and best practices';

  if (mode === 'summary') {
    const bullets =
      keyPoints.length > 0
        ? keyPoints.map((s) => `- ${s}`).join('\n')
        : `- Core principles of **${lessonTitle}**\n- Practical implementation patterns inside **${courseTitle}**\n- Production checklist covering ${termsText}`;
    return {
      provider: 'smart-fallback',
      reply: `### Lesson Summary: ${lessonTitle}\n\n${bullets}\n\n**Key Concepts to Remember:** \`${termsText}\`.`,
    };
  }

  if (mode === 'eli5') {
    return {
      provider: 'smart-fallback',
      reply: `### Simple Explanation (${lessonTitle})\n\nThink of **${lessonTitle}** like organizing a busy kitchen:\n1. **Clear roles** ensure each step only handles what it owns (${uniqueTerms[0] || 'inputs'}).\n2. **Validation at the door** stops bad ingredients before cooking begins.\n3. **Reusable stations** prevent repeating work across **${courseTitle}**.\n\nIn short: keep boundaries clean, verify early, and automate repetitive checks!`,
    };
  }

  const snippet = keyPoints[0] || `In "${lessonTitle}", we focus on building reliable, maintainable patterns for ${courseTitle}.`;
  return {
    provider: 'smart-fallback',
    reply: `Here's a focused explanation for **"${question}"** in the context of **${lessonTitle}**:\n\n${snippet}\n\n**Actionable Guidance:**\n- Pay special attention to how **${uniqueTerms[0] || 'this component'}** interacts with **${uniqueTerms[1] || 'the rest of the system'}**.\n- Verify edge cases and test incrementally as you practice this module in **${courseTitle}**.\n\n*(Tip: Try clicking "Summarize Lesson" or "Explain Simply" for quick revision!)*`,
  };
}

export async function generateQuizFromContent({ title, content, count = 5 }) {
  const model = getGeminiModel();

  if (model) {
    try {
      const prompt = `Generate exactly ${count} multiple-choice quiz questions based on the following lesson.
Return ONLY valid JSON matching this schema:
[
  {
    "questionText": "...",
    "type": "single",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correctAnswers": [0],
    "explanation": "...",
    "points": 20
  }
]
Lesson Title: ${title}
Lesson Content:
${content.slice(0, 5000)}`;

      const result = await model.generateContent(prompt);
      const raw = result.response.text().replace(/```json|```/g, '').trim();
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return { questions: parsed.slice(0, count), provider: 'gemini' };
      }
    } catch (err) {
      console.warn('[AI Service] Gemini quiz generation failed, falling back:', err.message);
    }
  }

  const { uniqueTerms, sentences } = extractKeyTerms(`${title}. ${content}`);
  const t1 = uniqueTerms[0] || 'validation';
  const t2 = uniqueTerms[1] || 'architecture';
  const t3 = uniqueTerms[2] || 'performance';
  const contextSentence = sentences[0] || `${title} establishes core production patterns.`;

  const fallbackQuestions = [
    {
      questionText: `What is the primary goal emphasized in "${title}"?`,
      type: 'single',
      options: [
        `Implementing reliable patterns around ${t1} and ${t2}`,
        'Skipping error handling to reduce file count',
        'Hardcoding production secrets in client bundles',
        'Disabling input validation for speed',
      ],
      correctAnswers: [0],
      explanation: `${contextSentence}`,
      points: 20,
    },
    {
      questionText: `Which practice best supports maintainability when working with ${t1}?`,
      type: 'single',
      options: [
        'Duplicating business logic across every route',
        'Separating concerns into dedicated services and validated boundaries',
        'Storing unencrypted credentials in URL parameters',
        'Ignoring database indexing',
      ],
      correctAnswers: [1],
      explanation: `Clean separation of concerns and boundary validation keep ${t1} predictable and testable.`,
      points: 20,
    },
    {
      questionText: `How does proper handling of ${t2} impact production systems?`,
      type: 'single',
      options: [
        'It increases runtime crashes',
        'It improves reliability, security, and scalability',
        'It prevents automated testing',
        'It removes the need for HTTP status codes',
      ],
      correctAnswers: [1],
      explanation: `Disciplined ${t2} design reduces failure modes and improves long-term velocity.`,
      points: 20,
    },
    {
      questionText: `When reviewing ${t3} in this module, what should engineers check first?`,
      type: 'single',
      options: [
        'Whether edge cases, bottlenecks, and failure fallbacks are handled cleanly',
        'Whether all console warnings are hidden',
        'Whether dependencies are outdated',
        'Whether types and schemas are disabled',
      ],
      correctAnswers: [0],
      explanation: `Proactively verifying edge cases and fallbacks prevents regressions in ${t3}.`,
      points: 20,
    },
    {
      questionText: `Which combination best reflects the takeaways of "${title}"?`,
      type: 'single',
      options: [
        'Ad-hoc scripts without validation',
        `Structured design, ${t1} checks, and graceful fallback handling`,
        'Manual polling without caching',
        'Disabling CORS and helmet protections',
      ],
      correctAnswers: [1],
      explanation: `Combining structured architecture with ${t1} and fallbacks is the core theme of "${title}".`,
      points: 20,
    },
  ];

  return { questions: fallbackQuestions.slice(0, count), provider: 'smart-fallback' };
}

export async function generateFlashcards({ courseTitle, lessonTitle, lessonContent = '' }) {
  const model = getGeminiModel();
  if (model) {
    try {
      const prompt = `Create 4 concise study flashcards for revision. Return ONLY JSON array of { "front": "...", "back": "..." }.
Course: ${courseTitle}
Lesson: ${lessonTitle}
Content: ${lessonContent.slice(0, 3500)}`;
      const result = await model.generateContent(prompt);
      const raw = result.response.text().replace(/```json|```/g, '').trim();
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return { flashcards: parsed.slice(0, 6), provider: 'gemini' };
      }
    } catch (err) {
      console.warn('[AI Service] Flashcard generation fallback:', err.message);
    }
  }

  const { uniqueTerms, sentences } = extractKeyTerms(`${lessonTitle}. ${lessonContent}`);
  return {
    provider: 'smart-fallback',
    flashcards: [
      {
        front: `Core objective of "${lessonTitle}"`,
        back: sentences[0] || `Master the key concepts and practical patterns of ${lessonTitle} in ${courseTitle}.`,
      },
      {
        front: `Why is "${uniqueTerms[0] || 'boundary validation'}" important here?`,
        back: 'It catches invalid state early and keeps downstream services predictable and secure.',
      },
      {
        front: `Key architectural principle in ${courseTitle}`,
        back: `Separate transport, business logic, and data persistence while keeping ${uniqueTerms[1] || 'modules'} cohesive.`,
      },
      {
        front: 'Common pitfall to avoid',
        back: 'Tightly coupling UI components or controllers to external keys without graceful fallbacks.',
      },
    ],
  };
}

export async function getSmartRecommendations({ user, enrollments, quizAttempts, availableCourses }) {
  const enrolledCourseIds = new Set(enrollments.map((e) => e.course?._id?.toString() || e.course?.toString()));
  const enrolledCategories = [...new Set(enrollments.map((e) => e.course?.category).filter(Boolean))];
  const weakAttempts = quizAttempts.filter((a) => a.scorePercent < 75);

  const recommendedCourses = availableCourses
    .filter((c) => !enrolledCourseIds.has(c._id.toString()) && c.status === 'published')
    .sort((a, b) => {
      const aCatMatch = enrolledCategories.includes(a.category) ? 1 : 0;
      const bCatMatch = enrolledCategories.includes(b.category) ? 1 : 0;
      if (aCatMatch !== bCatMatch) return bCatMatch - aCatMatch;
      return (b.averageRating || 0) - (a.averageRating || 0);
    })
    .slice(0, 3);

  const revisionTopics = weakAttempts.slice(0, 3).map((attempt) => ({
    quizTitle: attempt.quiz?.title || 'Module Quiz',
    courseTitle: attempt.course?.title || 'Course',
    scorePercent: attempt.scorePercent,
    suggestion: `Revisit core module notes and generate AI flashcards before retaking (${attempt.scorePercent}% last score).`,
  }));

  const summary =
    revisionTopics.length > 0
      ? `Based on your recent quiz scores and ${enrolledCategories.join(', ') || 'learning'} focus, prioritize reviewing ${revisionTopics[0].quizTitle} and continue building momentum.`
      : `Great momentum, ${user.name.split(' ')[0]}! Based on your ${user.streakDays}-day streak and completed modules, these next courses expand your skillset cleanly.`;

  return {
    summary,
    recommendedCourses,
    revisionTopics,
  };
}

export function detectAtRiskStudents({ enrollments, quizAttemptsByStudent }) {
  const now = Date.now();
  const alerts = [];

  for (const enr of enrollments) {
    if (!enr.student || enr.status === 'completed') continue;
    const studentId = enr.student._id.toString();
    const daysInactive = Math.floor((now - new Date(enr.lastAccessedAt || enr.updatedAt).getTime()) / (1000 * 60 * 60 * 24));
    const attempts = quizAttemptsByStudent.get(studentId) || [];
    const avgScore =
      attempts.length > 0 ? Math.round(attempts.reduce((s, a) => s + a.scorePercent, 0) / attempts.length) : null;

    const reasons = [];
    let riskLevel = 'low';

    if (daysInactive >= 7) {
      reasons.push(`Inactive for ${daysInactive} days`);
      riskLevel = daysInactive >= 14 ? 'high' : 'medium';
    }
    if (avgScore !== null && avgScore < 60) {
      reasons.push(`Low quiz average (${avgScore}%)`);
      riskLevel = 'high';
    } else if (enr.completionPercent < 25 && daysInactive >= 5) {
      reasons.push(`Low early progress (${enr.completionPercent}%)`);
    }

    if (reasons.length > 0) {
      alerts.push({
        studentId,
        studentName: enr.student.name,
        studentEmail: enr.student.email,
        studentAvatar: enr.student.avatar,
        courseTitle: enr.course?.title || 'Course',
        courseId: enr.course?._id,
        completionPercent: enr.completionPercent,
        daysInactive,
        avgQuizScore: avgScore,
        riskLevel,
        reasons,
      });
    }
  }

  return alerts.sort((a, b) => (a.riskLevel === 'high' ? -1 : 1));
}
