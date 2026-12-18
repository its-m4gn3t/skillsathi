import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { CalendarDays, GraduationCap, PlusCircle, Users } from 'lucide-react';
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
import { getFreeClasses, createFreeClass, joinFreeClass } from '@/services/community';

const formatWhen = (value) =>
  new Date(value).toLocaleString('en-IN', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  });

const ExploreFree = () => {
  const user = useAuthStore((state) => state.user);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', startsAt: '', durationMinutes: 45, meetingUrl: '' });

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getFreeClasses();
      setItems(Array.isArray(res?.items) ? res.items : []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not load free classes.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleJoin = async (id) => {
    try {
      await joinFreeClass(id);
      toast.success('You are registered for this class.');
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not join the class.');
    }
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await createFreeClass({
        ...form,
        startsAt: new Date(form.startsAt).toISOString(),
        durationMinutes: Number(form.durationMinutes) || 45,
      });
      toast.success('Free class published.');
      setShowForm(false);
      setForm({ title: '', description: '', startsAt: '', durationMinutes: 45, meetingUrl: '' });
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not create the class.');
    } finally {
      setSubmitting(false);
    }
  };

  const isGuru = user?.role === 'Guru';

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Explore Free"
        title="Free tech classes from verified Gurus"
        subtitle="Join live sessions, ask questions and learn without spending points."
        actions={
          isGuru ? (
            <Button size="sm" onClick={() => setShowForm((value) => !value)}>
              <PlusCircle className="mr-1.5 h-4 w-4" /> Host a class
            </Button>
          ) : null
        }
      />

      {showForm && isGuru ? (
        <Card className="p-4 sm:p-5">
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="free-title">Title</Label>
              <Input id="free-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="free-desc">Description</Label>
              <Textarea id="free-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="free-start">Starts at</Label>
                <Input id="free-start" type="datetime-local" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="free-duration">Minutes</Label>
                <Input id="free-duration" type="number" min={15} max={240} value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="free-link">Meeting link</Label>
                <Input id="free-link" value={form.meetingUrl} onChange={(e) => setForm({ ...form, meetingUrl: e.target.value })} placeholder="https://" />
              </div>
            </div>
            <div className="flex gap-2">
              <Button type="submit" disabled={submitting}>{submitting ? 'Publishing...' : 'Publish class'}</Button>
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
          {[0, 1, 2].map((item) => <Skeleton key={item} className="h-48 rounded-2xl" />)}
        </div>
      ) : items.length === 0 ? (
        <Card className="p-0">
          <EmptyState
            icon={GraduationCap}
            title="No free classes yet"
            description="Gurus will publish free classes here soon. Check back later."
            action={<Link to="/skills"><Button size="sm" variant="outline">Browse paid skills</Button></Link>}
          />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const joined = Array.isArray(item.attendees) && user && item.attendees.some((id) => String(id) === String(user._id));
            return (
              <Card key={item._id} className="flex flex-col gap-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-lg font-semibold leading-tight">{item.title}</p>
                    <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                      <Avatar className="h-5 w-5">
                        {item.guru?.avatar ? <AvatarImage src={item.guru.avatar} alt={item.guru?.name || 'Guru'} /> : null}
                        <AvatarFallback className="text-[10px]">{(item.guru?.name || 'G')[0]}</AvatarFallback>
                      </Avatar>
                      <span>{item.guru?.name || 'Guru'}</span>
                      {item.guru?.kyc_status === 'verified' ? (
                        <Badge variant="secondary" className="text-[10px]">KYC Verified</Badge>
                      ) : null}
                    </div>
                  </div>
                  <Badge variant={item.status === 'live' ? 'default' : 'outline'}>{item.status}</Badge>
                </div>
                <p className="line-clamp-3 text-sm text-muted-foreground">{item.description}</p>
                <div className="mt-auto flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <CalendarDays className="h-4 w-4" aria-hidden="true" /> {formatWhen(item.startsAt)}
                  <Users className="ml-2 h-4 w-4" aria-hidden="true" /> {item.attendees?.length || 0}/{item.capacity}
                </div>
                {user ? (
                  <Button size="sm" variant={joined ? 'outline' : 'default'} disabled={joined} onClick={() => handleJoin(item._id)}>
                    {joined ? 'Registered' : 'Join free class'}
                  </Button>
                ) : (
                  <Link to="/login"><Button size="sm" className="w-full">Log in to join</Button></Link>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ExploreFree;
