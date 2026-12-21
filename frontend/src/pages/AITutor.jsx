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
  { value: 'explain', label: 'Explain' },
  { value: 'practice', label: 'Practice' },
  { value: 'quiz', label: 'Quiz' },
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
  const [profile, setProfile] = useState(null);
  const [plans, setPlans] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [knowledgeDocs, setKnowledgeDocs] = useState([]);
  const [guruRecs, setGuruRecs] = useState([]);
  const [knowledgeGenerating, setKnowledgeGenerating] = useState(false);
  const [memory, setMemory] = useState(null);
  const [quizGenerating, setQuizGenerating] = useState(false);
  const [planLoading, setPlanLoading] = useState(false);
  const [planGenerating, setPlanGenerating] = useState(false);
  const [profileForm, setProfileForm] = useState({ goal: '', skillLevel: 'beginner', reason: '', dailyStudyMinutes: 30, preferredLanguage: 'en', explanationStyle: 'simple' });
  const [profileSaving, setProfileSaving] = useState(false);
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

  const loadProfile = async () => {
    try {
      const res = await api.get('/ai/learning-profile');
      const p = res.data?.profile;
      setProfile(p);
      if (p) {
        setProfileForm({
          goal: p.goal || '',
          skillLevel: p.skillLevel || 'beginner',
          reason: p.reason || '',
          dailyStudyMinutes: p.dailyStudyMinutes || 30,
          preferredLanguage: p.preferredLanguage || 'en',
          explanationStyle: p.explanationStyle || 'simple',
        });
      }
    } catch {
      // silent
    }
  };

  const saveProfile = async () => {
    setProfileSaving(true);
    try {
      const res = await api.put('/ai/learning-profile', profileForm);
      setProfile(res.data?.profile || null);
      toast.success('Learning profile saved.');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not save profile.');
    } finally {
      setProfileSaving(false);
    }
  };

  React.useEffect(() => {
    loadProfile();
    loadPlans();
    loadQuizzes();
    loadMemory();
    loadKnowledge();
  }, []);

  const loadGuruRecs = async () => {
    try {
      const res = await api.get('/ai/guru-recommendations', { params: { topic: profile?.goal || '' } });
      setGuruRecs(Array.isArray(res.data?.gurus) ? res.data.gurus : []);
    } catch {
      // silent
    }
  };

  const loadKnowledge = async () => {
    try {
      const res = await api.get('/ai/knowledge');
      setKnowledgeDocs(Array.isArray(res.data?.documents) ? res.data.documents : []);
    } catch {
      // silent
    }
  };

  const uploadKnowledge = async () => {
    setKnowledgeGenerating(true);
    try {
      await api.post('/ai/knowledge', { title: profileForm?.goal || 'My Learning', content: profileForm?.goal || '' });
      toast.success('Knowledge uploaded.');
      await loadKnowledge();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not upload knowledge.');
    } finally {
      setKnowledgeGenerating(false);
    }
  };

  const loadMemory = async () => {
    try {
      const res = await api.get('/ai/learning-memory');
      setMemory(res.data?.memory || null);
    } catch {
      // silent
    }
  };

  const toggleMemoryConsent = async () => {
    try {
      await api.put('/ai/learning-memory', { consentGiven: !memory?.consentGiven });
      await loadMemory();
      toast.success('Memory settings updated.');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not update memory.');
    }
  };

  const loadQuizzes = async () => {
    try {
      const res = await api.get('/ai/quizzes');
      setQuizzes(Array.isArray(res.data?.quizzes) ? res.data.quizzes : []);
    } catch {
      // silent
    }
  };

  const generateQuiz = async () => {
    setQuizGenerating(true);
    try {
      await api.post('/ai/quizzes/generate', { count: 5 });
      await loadQuizzes();
      toast.success('Quiz generated.');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not generate quiz.');
    } finally {
      setQuizGenerating(false);
    }
  };

  const loadPlans = async () => {
    setPlanLoading(true);
    try {
      const res = await api.get('/ai/learning-plans');
      setPlans(Array.isArray(res.data?.plans) ? res.data.plans : []);
    } catch {
      // silent
    } finally {
      setPlanLoading(false);
    }
  };

  const generatePlan = async () => {
    setPlanGenerating(true);
    try {
      await api.post('/ai/learning-plans/generate', { totalDays: 30 });
      await loadPlans();
      toast.success('Learning plan generated.');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not generate plan.');
    } finally {
      setPlanGenerating(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="AI Tutor"
        title="Your study partner"
        subtitle="Ask questions, get step-by-step guidance and keep your mastery summary up to date."
        actions={<PointsChip points={points} />}
      />

      {profile ? (
        <Card className="p-4 mb-3 rounded-xl border border-border bg-card text-sm">
          <h3 className="font-semibold mb-2">Your learning profile</h3>
          <p className="text-muted-foreground text-xs mb-2">{profile.goal || 'Tell the AI what you want to learn'}</p>
          <p className="text-muted-foreground text-xs">{profile.skillLevel} level — {profile.preferredLanguage} — {profile.dailyStudyMinutes} min daily</p>
        </Card>
      ) : (
        <Card className="p-4 mb-3 rounded-xl border border-border bg-card text-sm">
          <h3 className="font-semibold mb-2">Set up your learning profile</h3>
          <div className="space-y-2">
            <div>
              <label className="text-muted-foreground text-xs block mb-1">Goal / what you want to learn</label>
              <input
                type="text"
                value={profileForm.goal}
                onChange={(e) => setProfileForm((prev) => ({ ...prev, goal: e.target.value }))}
                placeholder="e.g. Full-stack web development"
                className="w-full rounded border px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-muted-foreground text-xs block mb-1">Skill level</label>
                <select
                  value={profileForm.skillLevel}
                  onChange={(e) => setProfileForm((prev) => ({ ...prev, skillLevel: e.target.value }))}
                  className="w-full rounded border px-3 py-2 text-sm"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
              <div>
                <label className="text-muted-foreground text-xs block mb-1">Daily study time (min)</label>
                <input
                  type="number"
                  value={profileForm.dailyStudyMinutes}
                  onChange={(e) => setProfileForm((prev) => ({ ...prev, dailyStudyMinutes: Number(e.target.value) || 30 }))}
                  className="w-full rounded border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-muted-foreground text-xs block mb-1">Preferred language</label>
                <select
                  value={profileForm.preferredLanguage}
                  onChange={(e) => setProfileForm((prev) => ({ ...prev, preferredLanguage: e.target.value }))}
                  className="w-full rounded border px-3 py-2 text-sm"
                >
                  <option value="en">English</option>
                  <option value="ne">Nepali</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-muted-foreground text-xs block mb-1">Explanation style</label>
              <select
                value={profileForm.explanationStyle}
                onChange={(e) => setProfileForm((prev) => ({ ...prev, explanationStyle: e.target.value }))}
                className="w-full rounded border px-3 py-2 text-sm"
              >
                <option value="simple">Simple / direct</option>
                <option value="detailed">Detailed / thorough</option>
                <option value="analogy">Analogy-based</option>
                <option value="code-first">Code-first</option>
              </select>
            </div>
          </div>
          <div className="mt-3">
            <Button type="button" onClick={saveProfile} disabled={profileSaving} className="w-full">
              {profileSaving ? <RefreshCw className="h-4 w-4 animate-spin" /> : 'Save profile'}
            </Button>
          </div>
        </Card>
      )}

      <Card className="p-4 mb-3 rounded-xl border border-border bg-card text-sm">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold">Learning plans</h3>
          <Button type="button" size="sm" onClick={generatePlan} disabled={planGenerating}>
            {planGenerating ? <RefreshCw className="h-4 w-4 animate-spin" /> : 'Generate plan'}
          </Button>
        </div>
        {planLoading ? (
          <p className="text-xs text-muted-foreground">Loading plans...</p>
        ) : plans.length === 0 ? (
          <p className="text-xs text-muted-foreground">No plans yet. Click generate to create one.</p>
        ) : (
          <div className="space-y-3">
            {plans.map((plan) => (
              <div key={plan._id} className="rounded-lg border border-border p-3">
                <p className="font-semibold text-sm">{plan.title}</p>
                <p className="text-xs text-muted-foreground mb-2">{plan.totalDays} days — {plan.status}</p>
                <ul className="space-y-1">
                  {plan.milestones?.map((m, i) => (
                    <li key={i} className="text-xs flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full ${m.completed ? 'bg-green-500' : 'bg-gray-300'}`} />
                      {m.title} ({m.days} days)
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="p-4 mb-3 rounded-xl border border-border bg-card text-sm">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold">Quizzes</h3>
          <Button type="button" size="sm" onClick={generateQuiz} disabled={quizGenerating}>
            {quizGenerating ? <RefreshCw className="h-4 w-4 animate-spin" /> : 'Generate quiz'}
          </Button>
        </div>
        {quizzes.length === 0 ? (
          <p className="text-xs text-muted-foreground">No quizzes yet. Click generate to create one.</p>
        ) : (
          <div className="space-y-3">
            {quizzes.map((q) => (
              <div key={q._id} className="rounded-lg border border-border p-3">
                <p className="font-semibold text-sm">{q.topic} — {q.difficulty}</p>
                <p className="text-xs text-muted-foreground">{q.totalQuestions} questions — {q.status}</p>
                {q.status === 'graded' ? (
                  <p className="text-xs mt-1">Score: {q.score}/{q.totalQuestions}</p>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="p-4 mb-3 rounded-xl border border-border bg-card text-sm">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold">Learning memory</h3>
          <Button type="button" size="sm" variant="outline" onClick={toggleMemoryConsent}>
            {memory?.consentGiven ? 'Disable memory' : 'Enable memory'}
          </Button>
        </div>
        {memory?.consentGiven ? (
          <div className="space-y-1 text-xs text-muted-foreground">
            <p>Topics: {memory.topicsStudied?.join(', ') || 'none yet'}</p>
            <p>Weak areas: {memory.weakAreas?.join(', ') || 'none yet'}</p>
            <p>Strong areas: {memory.strongAreas?.join(', ') || 'none yet'}</p>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">Memory is disabled. Enable to let the AI remember your learning context.</p>
        )}
      </Card>

      <Card className="p-4 mb-3 rounded-xl border border-border bg-card text-sm">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold">Knowledge base</h3>
          <Button type="button" size="sm" onClick={uploadKnowledge} disabled={knowledgeGenerating}>
            {knowledgeGenerating ? <RefreshCw className="h-4 w-4 animate-spin" /> : 'Upload doc'}
          </Button>
        </div>
        {knowledgeDocs.length === 0 ? (
          <p className="text-xs text-muted-foreground">No documents yet. Upload learning materials to enhance AI answers.</p>
        ) : (
          <ul className="space-y-1 text-xs text-muted-foreground">
            {knowledgeDocs.map((d) => (
              <li key={d._id}>{d.title}</li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="p-4 mb-3 rounded-xl border border-border bg-card text-sm">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-semibold">Find a Guru</h3>
          {guruRecs.length === 0 ? (
            <Button type="button" size="sm" onClick={loadGuruRecs} disabled={guruRecs.loading}>
              Search for teachers
            </Button>
          ) : (
            <ul className="space-y-1 text-xs text-muted-foreground">
              {guruRecs.map((g) => (
                <li key={g._id} className="flex items-center gap-2">
                  <a href={`/guru/${g.uid}`} className="text-primary">{g.name}</a>
                  <span>{g.skills?.length || 0} skills</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>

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
