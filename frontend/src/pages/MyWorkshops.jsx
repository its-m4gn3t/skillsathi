import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  CalendarDays, MapPin, Plus, Users, Video, Pencil, Trash2, Loader2,
} from 'lucide-react';
import useAuthStore from '@/store/authStore';
import {
  listWorkshops, getMyWorkshops, joinWorkshop, leaveWorkshop, removeWorkshop,
} from '@/services/workshops';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import PageHeader from '@/components/ui/PageHeader';
import SegmentedControl from '@/components/ui/SegmentedControl';
import BottomSheet from '@/components/ui/BottomSheet';
import EmptyState from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import WorkshopForm from '@/components/Workshops/WorkshopForm';

const formatDate = (value) => (
  value ? new Date(value).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''
);

const MyWorkshops = () => {
  const user = useAuthStore((state) => state.user);
  const isGuru = user?.role === 'Guru';

  const [tab, setTab] = useState('discover');
  const [workshops, setWorkshops] = useState([]);
  const [myWorkshops, setMyWorkshops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await listWorkshops({ limit: 50 });
      setWorkshops(Array.isArray(data?.workshops) ? data.workshops : []);
      if (isGuru) {
        const mine = await getMyWorkshops();
        setMyWorkshops(Array.isArray(mine?.workshops) ? mine.workshops : []);
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not load workshops.');
    } finally {
      setLoading(false);
    }
  }, [isGuru]);

  useEffect(() => {
    load();
  }, [load]);

  const refreshMine = async () => {
    if (!isGuru) return;
    try {
      const mine = await getMyWorkshops();
      setMyWorkshops(Array.isArray(mine?.workshops) ? mine.workshops : []);
    } catch {
      // Keep previous list on refresh error.
    }
  };

  const handleJoin = async (workshop) => {
    setBusyId(workshop._id);
    try {
      const data = await joinWorkshop(workshop._id);
      const updated = data?.workshop;
      if (updated) {
        setWorkshops((prev) => prev.map((item) => (item._id === updated._id ? updated : item)));
      }
      toast.success('Joined workshop');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not join workshop');
    } finally {
      setBusyId('');
    }
  };

  const handleLeave = async (workshop) => {
    setBusyId(workshop._id);
    try {
      const data = await leaveWorkshop(workshop._id);
      const updated = data?.workshop;
      if (updated) {
        setWorkshops((prev) => prev.map((item) => (item._id === updated._id ? updated : item)));
        setMyWorkshops((prev) => prev.map((item) => (item._id === updated._id ? updated : item)));
      }
      toast.success('Left workshop');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not leave workshop');
    } finally {
      setBusyId('');
    }
  };

  const handleDelete = async (workshop) => {
    if (!window.confirm(`Delete "${workshop.title}"?`)) return;
    setBusyId(workshop._id);
    try {
      await removeWorkshop(workshop._id);
      setMyWorkshops((prev) => prev.filter((item) => item._id !== workshop._id));
      setWorkshops((prev) => prev.filter((item) => item._id !== workshop._id));
      toast.success('Workshop deleted');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not delete workshop');
    } finally {
      setBusyId('');
    }
  };

  const renderCard = (workshop, variant = 'discover') => {
    const joined = (workshop.participants || []).some((id) => String(id?._id || id) === String(user?._id));
    const full = (workshop.seatsBooked || 0) >= (workshop.seatLimit || 0);
    const isOwner = String(workshop.guru?._id || workshop.guru) === String(user?._id);
    return (
      <Card key={workshop._id} className="flex flex-col gap-3 rounded-3xl p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-display text-lg font-semibold leading-tight">{workshop.title}</h3>
            <p className="text-xs text-muted-foreground">by {workshop.guru?.name || 'Guru'} · {formatDate(workshop.dateTime)}</p>
          </div>
          <Badge variant="secondary">{workshop.price ? `NRS ${workshop.price}` : 'Free'}</Badge>
        </div>
        <p className="line-clamp-2 text-sm text-muted-foreground">{workshop.description}</p>
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5" />
            {workshop.seatsBooked || 0}/{workshop.seatLimit} seats
          </span>
          <span className="inline-flex items-center gap-1">
            {workshop.mode === 'Online' ? <Video className="h-3.5 w-3.5" /> : <MapPin className="h-3.5 w-3.5" />}
            {workshop.mode === 'Online' ? 'Online' : workshop.location || 'In person'}
          </span>
          <span className="inline-flex items-center gap-1">
            <CalendarDays className="h-3.5 w-3.5" />
            {workshop.durationMinutes} min
          </span>
        </div>

        {variant === 'mine' || (isGuru && tab === 'mine') ? (
          <div className="mt-auto flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={() => {
                setEditing(workshop);
                setFormOpen(true);
              }}
            >
              <Pencil className="mr-1.5 h-3.5 w-3.5" /> Edit
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="text-destructive"
              disabled={busyId === workshop._id}
              onClick={() => handleDelete(workshop)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        ) : isOwner ? (
          <div className="mt-auto flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={() => {
                setEditing(workshop);
                setFormOpen(true);
              }}
            >
              Edit
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              disabled={busyId === workshop._id}
              onClick={() => handleLeave(workshop)}
            >
              Leave
            </Button>
          </div>
        ) : joined ? (
          <Button
            variant="outline"
            size="sm"
            className="mt-auto"
            disabled={busyId === workshop._id}
            onClick={() => handleLeave(workshop)}
          >
            {busyId === workshop._id && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Leave workshop
          </Button>
        ) : (
          <Button
            size="sm"
            className="mt-auto"
            disabled={full || busyId === workshop._id}
            onClick={() => handleJoin(workshop)}
          >
            {busyId === workshop._id && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {full ? 'Workshop full' : joined ? 'Joined' : 'Join workshop'}
          </Button>
        )}
      </Card>
    );
  };

  const visible = tab === 'mine' ? myWorkshops : workshops;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Workshops"
        title={isGuru ? 'My workshops' : 'Workshops'}
        subtitle={isGuru ? 'Host live group sessions for Shishyas.' : 'Join group sessions and learn together.'}
        actions={isGuru && (
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <Plus className="mr-2 h-4 w-4" /> New workshop
          </Button>
        )}
      />

      <SegmentedControl
        value={tab}
        onChange={setTab}
        options={isGuru
          ? [
            { value: 'mine', label: 'My workshops' },
            { value: 'discover', label: 'Discover' },
          ]
          : [{ value: 'discover', label: 'Discover' }]}
        className="w-full sm:w-auto"
      />

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="rounded-3xl border border-border bg-card p-4">
              <Skeleton className="mb-3 h-5 w-2/3 rounded-full" />
              <Skeleton className="mb-2 h-3 w-full rounded-full" />
              <Skeleton className="mb-4 h-3 w-1/2 rounded-full" />
              <Skeleton className="h-9 w-full rounded-full" />
            </div>
          ))}
        </div>
      ) : error ? (
        <EmptyState icon={CalendarDays} title="Could not load workshops" description={error} action={<Button onClick={load}>Retry</Button>} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={tab === 'mine' ? 'No workshops yet' : 'No workshops available'}
          description={tab === 'mine'
            ? 'Create your first workshop to bring Shishyas together.'
            : 'Check back soon for new group sessions.'}
          action={isGuru && tab === 'mine' ? (
            <Button onClick={() => { setEditing(null); setFormOpen(true); }}>Create workshop</Button>
          ) : null}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((workshop) => renderCard(workshop))}
        </div>
      )}

      <BottomSheet
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditing(null);
        }}
        title={editing ? 'Edit workshop' : 'New workshop'}
        description="Share the details so Shishyas can join."
      >
        <WorkshopForm
          workshop={editing}
          onCancel={() => setFormOpen(false)}
          onSuccess={() => {
            setFormOpen(false);
            setEditing(null);
            setTab('mine');
            load();
            refreshMine();
          }}
        />
      </BottomSheet>
    </div>
  );
};

export default MyWorkshops;
