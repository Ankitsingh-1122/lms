import React, { useEffect, useState } from 'react';
import { BookOpen, Layers, Send, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { Drawer } from '../ui/Drawer';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { MarkdownRenderer } from '../ui/MarkdownRenderer';

export function AiStudyCompanion({ isOpen, onClose, courseId, lesson }) {
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    setMessages([
      {
        role: 'assistant',
        content: `Hi! I'm your **AI Study Companion**. I have full context on **${lesson?.title || 'this lesson'}**. Ask me anything, request a quick summary, or generate revision flashcards!`,
      },
    ]);
    setFlashcards([]);
  }, [lesson?._id, lesson?.title]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [flashcards, setFlashcards] = useState([]);
  const [flippedIdx, setFlippedIdx] = useState(null);

  const askAI = async (question, mode = 'qa') => {
    const userText =
      mode === 'summary' ? 'Summarize this lesson' : mode === 'eli5' ? 'Explain this simply' : question;
    if (!userText?.trim()) return;

    setMessages((prev) => [...prev, { role: 'user', content: userText }]);
    if (mode === 'qa') setInput('');
    setLoading(true);

    try {
      const { data } = await api.post('/ai/companion', {
        courseId,
        lessonId: lesson?._id,
        question: userText,
        mode,
      });
      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply, provider: data.provider }]);
    } catch (err) {
      toast.error(err.response?.data?.message || 'AI companion unavailable');
    } finally {
      setLoading(false);
    }
  };

  const handleFlashcards = async () => {
    setLoading(true);
    try {
      const { data } = await api.post('/ai/flashcards', { courseId, lessonId: lesson?._id });
      setFlashcards(data.flashcards || []);
      setFlippedIdx(null);
    } catch {
      toast.error('Failed to generate flashcards');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title="AI Study Companion"
      subtitle={lesson?.title || 'Context-aware tutor'}
      widthClass="w-full max-w-lg"
    >
      <div className="flex flex-col h-full gap-4">
        {/* Quick Actions */}
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => askAI('', 'summary')} disabled={loading}>
            <BookOpen className="w-3.5 h-3.5 text-indigo-500" /> Summarize Lesson
          </Button>
          <Button size="sm" variant="outline" onClick={() => askAI('', 'eli5')} disabled={loading}>
            <Sparkles className="w-3.5 h-3.5 text-violet-500" /> Explain Simply
          </Button>
          <Button size="sm" variant="outline" onClick={handleFlashcards} disabled={loading}>
            <Layers className="w-3.5 h-3.5 text-emerald-500" /> Revision Flashcards
          </Button>
        </div>

        {/* Flashcards carousel if generated */}
        {flashcards.length > 0 && (
          <div className="space-y-2 p-3 rounded-2xl bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-indigo-500">AI Revision Flashcards (click to flip)</span>
              <button onClick={() => setFlashcards([])} className="text-[11px] text-slate-400 hover:text-slate-200 cursor-pointer">
                Clear
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {flashcards.map((card, i) => {
                const flipped = flippedIdx === i;
                return (
                  <button
                    key={i}
                    onClick={() => setFlippedIdx(flipped ? null : i)}
                    className={`p-3 rounded-xl text-left border text-xs transition-all cursor-pointer min-h-[76px] ${
                      flipped
                        ? 'bg-indigo-600 text-white border-indigo-500'
                        : 'bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800'
                    }`}
                  >
                    <p className="text-[10px] uppercase opacity-70 mb-1">{flipped ? 'Answer' : 'Prompt'}</p>
                    <p className="font-medium leading-snug">{flipped ? card.back : card.front}</p>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Chat messages */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`p-3.5 rounded-2xl text-sm ${
                m.role === 'user'
                  ? 'ml-8 bg-indigo-600 text-white'
                  : 'mr-4 bg-slate-100 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800'
              }`}
            >
              {m.role === 'user' ? (
                <p>{m.content}</p>
              ) : (
                <div>
                  <MarkdownRenderer content={m.content} />
                  {m.provider && (
                    <div className="mt-2">
                      <Badge variant="indigo" className="text-[10px]">{m.provider}</Badge>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
          {loading && <p className="text-xs text-slate-400 animate-pulse">Thinking with lesson context...</p>}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            askAI(input, 'qa');
          }}
          className="flex gap-2 pt-2 border-t border-slate-200 dark:border-zinc-800"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a doubt about this lesson..."
            className="flex-1 h-10 px-3 rounded-xl text-sm bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          />
          <Button type="submit" disabled={loading || !input.trim()}>
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </Drawer>
  );
}
