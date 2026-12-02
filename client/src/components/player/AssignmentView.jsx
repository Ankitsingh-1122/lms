import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, FileUp, Link as LinkIcon, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

export function AssignmentView({ assignmentId, onSubmitted }) {
  const queryClient = useQueryClient();
  const [textContent, setTextContent] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['assignment', assignmentId],
    queryFn: async () => (await api.get(`/assessments/assignments/${assignmentId}`)).data,
    enabled: Boolean(assignmentId),
  });

  if (isLoading) return <div className="p-8 text-sm text-slate-400">Loading assignment...</div>;
  const assignment = data?.assignment;
  const submission = data?.submission;
  if (!assignment) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('textContent', textContent);
      formData.append('linkUrl', linkUrl);
      if (file) formData.append('file', file);

      await api.post(`/assessments/assignments/${assignment._id}/submit`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Assignment submitted for instructor grading!');
      queryClient.invalidateQueries({ queryKey: ['assignment', assignmentId] });
      onSubmitted?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="p-6 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">{assignment.title}</h2>
          <Badge variant="indigo">Max Score: {assignment.maxScore} pts</Badge>
        </div>
        <p className="text-sm text-slate-600 dark:text-zinc-300 leading-relaxed">{assignment.instructions}</p>

        {assignment.rubric?.length > 0 && (
          <div className="pt-3 border-t border-slate-100 dark:border-zinc-800">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">Grading Rubric</h4>
            <div className="grid sm:grid-cols-3 gap-2">
              {assignment.rubric.map((r, i) => (
                <div key={i} className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-950 border border-slate-200/70 dark:border-zinc-800 text-xs">
                  <p className="font-semibold">{r.criterion}</p>
                  <p className="text-indigo-500 font-medium mt-0.5">{r.maxPoints} pts</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {submission && (
        <div className="p-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold flex items-center gap-1.5 text-emerald-500">
              <CheckCircle2 className="w-4 h-4" /> Latest Submission ({submission.status})
            </span>
            {submission.score !== undefined && (
              <Badge variant="emerald">
                Score: {submission.score}/{assignment.maxScore}
              </Badge>
            )}
          </div>
          {submission.textContent && <p className="text-xs text-slate-600 dark:text-zinc-300">{submission.textContent}</p>}
          {submission.linkUrl && (
            <a href={submission.linkUrl} target="_blank" rel="noreferrer" className="text-xs text-indigo-500 hover:underline block">
              {submission.linkUrl}
            </a>
          )}
          {submission.feedback && (
            <div className="p-3 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs mt-2">
              <strong>Instructor Feedback:</strong> {submission.feedback}
            </div>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="p-6 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 space-y-4">
        <h3 className="text-sm font-semibold">{submission ? 'Update Submission' : 'Submit Your Work'}</h3>
        <textarea
          rows={4}
          value={textContent}
          onChange={(e) => setTextContent(e.target.value)}
          placeholder="Write your solution summary or notes..."
          className="w-full p-3 rounded-xl text-sm bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
        />
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="relative">
            <LinkIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="GitHub / Figma / Drive URL"
              className="w-full h-10 pl-9 pr-3 rounded-xl text-xs bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800"
            />
          </div>
          <label className="h-10 px-3 rounded-xl border border-dashed border-slate-300 dark:border-zinc-700 flex items-center gap-2 text-xs text-slate-500 cursor-pointer hover:border-indigo-500">
            <FileUp className="w-4 h-4 text-indigo-500" />
            <span className="truncate">{file ? file.name : 'Attach PDF / ZIP / Image (optional)'}</span>
            <input type="file" className="hidden" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          </label>
        </div>
        <Button type="submit" loading={submitting}>
          <Send className="w-4 h-4" /> Submit Assignment
        </Button>
      </form>
    </div>
  );
}
