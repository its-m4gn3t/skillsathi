import React, { useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Bot, Coins, RefreshCw, Send, Sparkles, User } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Textarea } from '@/components/ui/Textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select';
import PointsChip from '@/components/ui/PointsChip';
import useAuthStore from '@/store/authStore';
import api from '@/utils/api';

const makeKey = () =>
  (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`);

const MODES = [
  { value: 'socratic', label: 'Socratic' },
  { value: 'code_review', label: 'Code review' },
  { value: 'drill', label: 'Drill' },
];

const AITutor = () => {
  const user = useAuthStore((state) => state.user);
  const refreshUser = useAuthStore((state) => state.refreshUser);
  const [mode, setMode] = useState('socratic');
  const [sessionId, setSessionId] = useState(null);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [receipt, setReceipt] = useState(null);
  const [summary, setSummary] = useState(null);
  const [sending, setSending] = useState(false);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const endRef = useRef(null);

  const scrollDown = () => {
    if (typeof window !== 'undefined') {
      window.setTimeout(() => endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }), 60);
    }
  };

  const sendTurn = async (event) => {
    event.preventDefault();
    const content = input.trim();
    if (!content || sending) return;
    setSending(true);
    setMessages((prev) => [...prev, { role: 'user', content }]);
    setInput('');
    scrollDown();
    try {
      const idempotencyKey = makeKey();
      const res = await api.post(
        '/ai/tutor/turn',
        { content, mode, sessionId: sessionId || undefined },
        { headers: { 'Idempotency-Key': idempotencyKey } }
      );
      const data = res.data || {};
      setSessionId(data.sessionId || sessionId);
      setMessages((prev) => [...prev, { role: 'tutor', content: data.response || '…' }]);
      setReceipt(data.receipt || null);
      refreshUser?.();
      scrollDown();
    } catch (err) {
      const code = err?.response?.data?.code;
      const message = err?.response?.data?.message || 'The AI tutor could not respond.';
      setMessages((prev) => [...prev, { role: 'system', content: message }]);
      if (code === 'PROMPT_INJECTION_DETECTED') {
        toast.error('Blocked: prompt injection detected. No points were charged.');
      } else {
        toast.error(message);
      }
      refreshUser?.();
      scrollDown();
    } finally {
      setSending(false);
    }
  };

  const loadSummary = async () => {
    if (!sessionId) return;
    setLoadingSummary(true);
    try {
      const res = await api.get(`/ai/sessions/${sessionId}/summary`);
      setSummary(res.data || null);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not load the session summary.');
    } finally {
      setLoadingSummary(false);
    }
  };

  const startNewSession = () => {
    setSessionId(null);
    setMessages([]);
    setReceipt(null);
    setSummary(null);
  };

  const points = Number(user?.wallet?.balancePoints ?? 0);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="AI Tutor"
        title="Your study partner"
        subtitle="Ask questions, get step-by-step guidance and keep your mastery summary up to date."
        actions={<PointsChip points={points} />}
      />

      <Card className="space-y-2 p-4 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary"><Coins className="mr-1 h-3.5 w-3.5" /> 5 pts / turn</Badge>
          <span className="text-muted-foreground">
            5 points per text turn. Failed turns are refunded automatically, and the tutor never bypasses approvals or KYC.
          </span>
        </div>
      </Card>

      <Card className="flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Select value={mode} onValueChange={setMode}>
            <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              {MODES.map((item) => (
                <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button size="sm" type="button" variant="outline" onClick={startNewSession} disabled={!sessionId && messages.length === 0}>
            <RefreshCw className="mr-1.5 h-4 w-4" /> New session
          </Button>
          <Button size="sm" type="button" variant="outline" onClick={loadSummary} disabled={!sessionId || loadingSummary}>
            <Sparkles className="mr-1.5 h-4 w-4" /> {loadingSummary ? 'Loading...' : 'Session summary'}
          </Button>
        </div>

        <div className="flex min-h-[260px] flex-col gap-3 rounded-2xl border border-border bg-muted/30 p-3 sm:p-4" aria-live="polite">
          {messages.length === 0 ? (
            <div className="m-auto max-w-sm text-center">
              <span className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/15 text-primary">
                <Bot className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="text-sm font-semibold">Ask your first question</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Example: &ldquo;Explain closures in JavaScript and give me a small drill.&rdquo;
              </p>
            </div>
          ) : (
            messages.map((message, index) => {
              const isUser = message.role === 'user';
              const isSystem = message.role === 'system';
              if (isSystem) {
                return (
                  <div key={index} className="mx-auto max-w-lg rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-center text-xs text-destructive">
                    {message.content}
                  </div>
                );
              }
              return (
                <div key={index} className={`flex max-w-[88%] items-start gap-2 ${isUser ? 'ml-auto flex-row-reverse' : ''}`}>
                  <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${isUser ? 'bg-primary text-primary-foreground' : 'bg-accent text-primary'}`}>
                    {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
                  </span>
                  <div className={`whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm ${isUser ? 'rounded-tr-sm bg-primary text-primary-foreground' : 'rounded-tl-sm border border-border bg-card text-foreground'}`}>
                    {message.content}
                  </div>
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>

        {receipt ? (
          <div className="grid gap-2 rounded-xl border border-border bg-card px-3 py-2 text-xs text-muted-foreground sm:grid-cols-4">
            <span><strong className="text-foreground">{receipt.pointsCharged ?? 0}</strong> pts charged</span>
            <span>Balance after: <strong className="text-foreground">{receipt.balanceAfter ?? '—'}</strong></span>
            <span>Model: <strong className="text-foreground">{receipt.model || 'mock'}</strong></span>
            <span>{receipt.latencyMs ?? 0} ms</span>
          </div>
        ) : null}

        <form onSubmit={sendTurn} className="space-y-2">
          <Textarea
            rows={3}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask the AI tutor a question..."
            aria-label="Message to the AI tutor"
            maxLength={4000}
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">{input.length}/4000</span>
            <Button type="submit" size="sm" disabled={sending || !input.trim()}>
              <Send className="mr-1.5 h-4 w-4" /> {sending ? 'Thinking...' : 'Send'}
            </Button>
          </div>
        </form>
      </Card>

      {summary ? (
        <Card className="space-y-2 p-4">
          <h2 className="font-display text-lg font-semibold tracking-tight">Mastery summary</h2>
          {Array.isArray(summary.summary?.takeaways) && summary.summary.takeaways.length > 0 ? (
            <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
              {summary.summary.takeaways.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No takeaways yet. Keep practicing and check again.</p>
          )}
          {summary.summary?.nextDrill ? (
            <p className="text-sm"><strong>Next drill:</strong> {summary.summary.nextDrill}</p>
          ) : null}
        </Card>
      ) : null}
    </div>
  );
};

export default AITutor;
