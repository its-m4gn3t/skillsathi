import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { Coins, HelpCircle, MessageCircleQuestion, Send } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Label } from '@/components/ui/Label';
import EmptyState from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/Avatar';
import useAuthStore from '@/store/authStore';
import { getQaSubmissions, createQaSubmission } from '@/services/community';

const QaPage = () => {
  const user = useAuthStore((state) => state.user);
  const refreshUser = useAuthStore((state) => state.refreshUser);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ title: '', content: '' });
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getQaSubmissions({ limit: 30 });
      setItems(Array.isArray(res?.items) ? res.items : []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not load questions.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setStatus('');
    try {
      const res = await createQaSubmission(form);
      toast.success(res.rewarded ? `Question posted. +${res.pointsAwarded} bonus points!` : 'Question posted. Daily reward cap reached.');
      setStatus(
        res.rewarded
          ? `+${res.pointsAwarded} bonus points added. ${res.remainingDailyRewards} rewarded question(s) left today.`
          : 'Daily reward cap reached. Your question is posted without points today.'
      );
      setForm({ title: '', content: '' });
      refreshUser?.();
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not post the question.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Tech Q&A"
        title="Ask, answer and earn bonus points"
        subtitle="Post a clear technical question and earn +3 bonus points per valid submission (subject to daily limits)."
      />

      <Card className="border-primary/30 bg-gradient-to-br from-primary/10 via-card to-card p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
            <Coins className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="space-y-1 text-sm">
            <p className="font-semibold">Bonus points rules</p>
            <p className="text-muted-foreground">
              Valid submissions earn non-withdrawable bonus points. Duplicate content is rejected, and daily rewards are capped. Over the cap? You can still post without points.
            </p>
          </div>
        </div>
      </Card>

      {user ? (
        <Card className="p-4 sm:p-5">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="qa-title">Question title</Label>
              <Input
                id="qa-title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. How does the event loop schedule microtasks?"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="qa-content">Details</Label>
              <Textarea
                id="qa-content"
                rows={4}
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                placeholder="Share what you tried and where you are stuck. Minimum 40 characters."
                required
              />
              <p className="text-xs text-muted-foreground">{form.content.trim().length} characters (minimum 40)</p>
            </div>
            {status ? <p className="text-sm text-primary">{status}</p> : null}
            <Button type="submit" disabled={submitting}>
              <Send className="mr-1.5 h-4 w-4" /> {submitting ? 'Posting...' : 'Post question'}
            </Button>
          </form>
        </Card>
      ) : (
        <Card className="flex flex-col items-start gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">Log in to post a question and earn bonus points.</p>
          <Link to="/login"><Button size="sm">Log in</Button></Link>
        </Card>
      )}

      {error ? (
        <Card className="flex items-center justify-between gap-3 p-4">
          <p className="text-sm text-destructive">{error}</p>
          <Button size="sm" variant="outline" onClick={load}>Retry</Button>
        </Card>
      ) : null}

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((item) => <Skeleton key={item} className="h-28 rounded-2xl" />)}
        </div>
      ) : items.length === 0 ? (
        <Card className="p-0">
          <EmptyState
            icon={MessageCircleQuestion}
            title="No questions yet"
            description="Be the first to ask a technical question and start the discussion."
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item._id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <p className="font-display text-lg font-semibold leading-tight">{item.title}</p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Avatar className="h-5 w-5">
                      {item.user?.avatar ? <AvatarImage src={item.user.avatar} alt={item.user?.name || 'User'} /> : null}
                      <AvatarFallback className="text-[10px]">{(item.user?.name || 'U')[0]}</AvatarFallback>
                    </Avatar>
                    <span>{item.user?.name || 'Learner'}</span>
                    <span>·</span>
                    <span>{new Date(item.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                  </div>
                </div>
                {item.rewardPoints > 0 ? (
                  <Badge variant="default" className="shrink-0">+{item.rewardPoints} pts</Badge>
                ) : (
                  <Badge variant="outline" className="shrink-0">Posted</Badge>
                )}
              </div>
              <p className="mt-3 whitespace-pre-line text-sm text-muted-foreground">{item.content}</p>
              {Array.isArray(item.tags) && item.tags.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {item.tags.map((tag) => (
                    <Badge key={tag} variant="secondary" className="text-[11px]">#{tag}</Badge>
                  ))}
                </div>
              ) : null}
            </Card>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <HelpCircle className="h-4 w-4" aria-hidden="true" /> Answers are reviewed by the community and Gurus.
      </div>
    </div>
  );
};

export default QaPage;
