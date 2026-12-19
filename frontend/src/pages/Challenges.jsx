import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { Flag, PlusCircle, Trophy } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Label } from '@/components/ui/Label';
import EmptyState from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/Select';
import useAuthStore from '@/store/authStore';
import { getChallenges, createChallenge } from '@/services/community';

const difficultyVariant = { beginner: 'secondary', intermediate: 'default', advanced: 'destructive' };

const Challenges = () => {
  const user = useAuthStore((state) => state.user);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', difficulty: 'beginner', endAt: '' });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getChallenges();
      setItems(Array.isArray(res?.items) ? res.items : []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not load challenges.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const canCreate = user && (user.role === 'Guru' || user.role === 'Admin');

  const handleCreate = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await createChallenge({
        ...form,
        endAt: form.endAt ? new Date(form.endAt).toISOString() : undefined,
      });
      toast.success('Challenge published.');
      setShowForm(false);
      setForm({ title: '', description: '', difficulty: 'beginner', endAt: '' });
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not create the challenge.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Challenges"
        title="Build something real"
        subtitle="Pick a challenge, build your project and share it in the showcase."
        actions={
          canCreate ? (
            <Button size="sm" onClick={() => setShowForm((value) => !value)}>
              <PlusCircle className="mr-1.5 h-4 w-4" /> New challenge
            </Button>
          ) : null
        }
      />

      {showForm && canCreate ? (
        <Card className="p-4 sm:p-5">
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ch-title">Title</Label>
              <Input id="ch-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ch-desc">Description</Label>
              <Textarea id="ch-desc" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Difficulty</Label>
                <Select value={form.difficulty} onValueChange={(value) => setForm({ ...form, difficulty: value })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="beginner">Beginner</SelectItem>
                    <SelectItem value="intermediate">Intermediate</SelectItem>
                    <SelectItem value="advanced">Advanced</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ch-end">Ends at (optional)</Label>
                <Input id="ch-end" type="datetime-local" value={form.endAt} onChange={(e) => setForm({ ...form, endAt: e.target.value })} />
              </div>
            </div>
            <div className="flex gap-2">
              <Button type="submit" disabled={submitting}>{submitting ? 'Publishing...' : 'Publish challenge'}</Button>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </form>
        </Card>
      ) : null}

      {error ? (
        <Card className="flex items-center justify-between gap-3 p-4">
          <p className="text-sm text-destructive">{error}</p>
          <Button size="sm" variant="outline" onClick={load}>Retry</Button>
        </Card>
      ) : null}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((item) => <Skeleton key={item} className="h-44 rounded-2xl" />)}
        </div>
      ) : items.length === 0 ? (
        <Card className="p-0">
          <EmptyState
            icon={Trophy}
            title="No active challenges"
            description="Gurus will post new build challenges here. Meanwhile, explore the project showcase."
            action={<Link to="/showcase"><Button size="sm" variant="outline">View showcase</Button></Link>}
          />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Card key={item._id} className="flex flex-col gap-3 p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/15 text-primary">
                    <Flag className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <p className="font-display text-lg font-semibold leading-tight">{item.title}</p>
                </div>
                <Badge variant={difficultyVariant[item.difficulty] || 'secondary'} className="shrink-0 capitalize">
                  {item.difficulty}
                </Badge>
              </div>
              <p className="line-clamp-3 text-sm text-muted-foreground">{item.description}</p>
              {item.endAt ? (
                <p className="text-xs text-muted-foreground">
                  Ends {new Date(item.endAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                </p>
              ) : null}
              {Array.isArray(item.tags) && item.tags.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {item.tags.map((tag) => (
                    <Badge key={tag} variant="secondary" className="text-[11px]">#{tag}</Badge>
                  ))}
                </div>
              ) : null}
              <div className="mt-auto pt-1">
                <Link to="/showcase">
                  <Button size="sm" variant="outline" className="w-full">Share your build</Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default Challenges;
