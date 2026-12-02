import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, CheckCircle2, Clock, RotateCcw, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { triggerCelebrationConfetti } from '../magicui/ConfettiBurst';

export function QuizPlayer({ quizId, onCompleted }) {
  const queryClient = useQueryClient();
  const [selectedMap, setSelectedMap] = useState({});
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(null);
  const [startedAt, setStartedAt] = useState(Date.now());

  const { data, isLoading } = useQuery({
    queryKey: ['quiz', quizId],
    queryFn: async () => (await api.get(`/assessments/quizzes/${quizId}`)).data,
    enabled: Boolean(quizId),
  });

  const quiz = data?.quiz;
  const attempts = data?.attempts || [];

  useEffect(() => {
    setResult(null);
    setSelectedMap({});
    setStartedAt(Date.now());
    if (quiz?.timeLimitMinutes) {
      setSecondsLeft(quiz.timeLimitMinutes * 60);
    }
  }, [quizId, quiz?.timeLimitMinutes]);

  useEffect(() => {
    if (secondsLeft === null || secondsLeft <= 0 || result) return;
    const timer = setInterval(() => setSecondsLeft((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(timer);
  }, [secondsLeft, result]);

  if (isLoading) return <div className="p-8 text-sm text-slate-400">Loading quiz...</div>;
  if (!quiz) return null;

  const toggleOption = (qId, optIdx, type) => {
    if (result) return;
    setSelectedMap((prev) => {
      const current = prev[qId] || [];
      if (type === 'multi') {
        const exists = current.includes(optIdx);
        return { ...prev, [qId]: exists ? current.filter((i) => i !== optIdx) : [...current, optIdx] };
      }
      return { ...prev, [qId]: [optIdx] };
    });
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const answers = quiz.questions.map((q) => ({
        questionId: q._id,
        selectedOptions: selectedMap[q._id] || [],
      }));
      const timeSpentSeconds = Math.round((Date.now() - startedAt) / 1000);
      const { data: res } = await api.post(`/assessments/quizzes/${quiz._id}/attempt`, {
        answers,
        timeSpentSeconds,
      });
      setResult(res);
      queryClient.invalidateQueries({ queryKey: ['quiz', quizId] });
      if (res.attempt.passed) {
        triggerCelebrationConfetti();
        toast.success(`Passed with ${res.attempt.scorePercent}%! (+50 XP)`);
        if (res.certificate) toast.success(`Certificate unlocked: ${res.certificate.certificateId}`, { duration: 5000 });
        onCompleted?.();
      } else {
        toast.error(`Scored ${res.attempt.scorePercent}%. ${quiz.passingScore}% required to pass.`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  const mins = secondsLeft !== null ? Math.floor(secondsLeft / 60) : 0;
  const secs = secondsLeft !== null ? secondsLeft % 60 : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold">{quiz.title}</h2>
            {quiz.isFinalExam && <Badge variant="indigo">Final Exam</Badge>}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {quiz.questions.length} questions • Passing score: {quiz.passingScore}%
          </p>
        </div>

        {secondsLeft !== null && !result && (
          <Badge variant={secondsLeft < 60 ? 'rose' : 'amber'} className="text-xs px-3 py-1 font-mono">
            <Clock className="w-3.5 h-3.5" /> {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
          </Badge>
        )}
      </div>

      {result && (
        <div
          className={`p-5 rounded-2xl border ${
            result.attempt.passed
              ? 'border-emerald-500/30 bg-emerald-500/10'
              : 'border-rose-500/30 bg-rose-500/10'
          } flex flex-wrap items-center justify-between gap-4`}
        >
          <div className="flex items-center gap-3">
            {result.attempt.passed ? (
              <Award className="w-8 h-8 text-emerald-500" />
            ) : (
              <XCircle className="w-8 h-8 text-rose-500" />
            )}
            <div>
              <h3 className="font-bold text-base">
                Score: {result.attempt.scorePercent}% ({result.attempt.earnedPoints}/{result.attempt.totalPoints} pts)
              </h3>
              <p className="text-xs text-slate-600 dark:text-zinc-300">
                {result.attempt.passed
                  ? 'Great work! Review the detailed explanations below.'
                  : `You need ${quiz.passingScore}% to pass. Review the explanations and try again!`}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setResult(null);
              setSelectedMap({});
              setStartedAt(Date.now());
              setSecondsLeft((quiz.timeLimitMinutes || 10) * 60);
            }}
          >
            <RotateCcw className="w-3.5 h-3.5" /> Retake Quiz
          </Button>
        </div>
      )}

      <div className="space-y-4">
        {quiz.questions.map((q, qIdx) => {
          const feedback = result?.feedback?.find((f) => f.questionId === q._id);
          const selected = selectedMap[q._id] || [];

          return (
            <div key={q._id} className="p-5 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold">
                  <span className="text-indigo-500 mr-2">Q{qIdx + 1}.</span>
                  {q.questionText}
                </p>
                <Badge>{q.type === 'multi' ? 'Multi-select' : 'Single choice'}</Badge>
              </div>

              <div className="space-y-2">
                {q.options.map((opt, oIdx) => {
                  const isChosen = selected.includes(oIdx);
                  const isCorrectOpt = feedback?.correctAnswers?.includes(oIdx);
                  let optStyle = 'border-slate-200 dark:border-zinc-800 hover:border-indigo-400';

                  if (feedback) {
                    if (isCorrectOpt) optStyle = 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300';
                    else if (isChosen && !isCorrectOpt) optStyle = 'border-rose-500 bg-rose-500/10 text-rose-500';
                  } else if (isChosen) {
                    optStyle = 'border-indigo-500 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300';
                  }

                  return (
                    <button
                      key={oIdx}
                      type="button"
                      disabled={Boolean(result)}
                      onClick={() => toggleOption(q._id, oIdx, q.type)}
                      className={`w-full text-left px-4 py-2.5 rounded-xl border text-xs sm:text-sm flex items-center justify-between transition-all cursor-pointer ${optStyle}`}
                    >
                      <span>{opt}</span>
                      {feedback && isCorrectOpt && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {feedback?.explanation && (
                <p className="text-xs text-slate-600 dark:text-zinc-300 p-3 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200/70 dark:border-zinc-800">
                  <strong className="text-indigo-500">Explanation:</strong> {feedback.explanation}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {!result && (
        <div className="flex justify-end">
          <Button onClick={handleSubmit} loading={submitting} size="lg">
            Submit Assessment
          </Button>
        </div>
      )}

      {attempts.length > 0 && (
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">Attempt History</h4>
          <div className="space-y-2">
            {attempts.slice(0, 5).map((a) => (
              <div key={a._id} className="flex items-center justify-between text-xs">
                <span>{new Date(a.createdAt).toLocaleString()}</span>
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{a.scorePercent}%</span>
                  <Badge variant={a.passed ? 'emerald' : 'rose'}>{a.passed ? 'Passed' : 'Failed'}</Badge>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
