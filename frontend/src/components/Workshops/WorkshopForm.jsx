import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Textarea } from '@/components/ui/Textarea';
import SegmentedControl from '@/components/ui/SegmentedControl';
import { createWorkshop, updateWorkshop } from '@/services/workshops';

const toLocalInput = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (num) => String(num).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

const emptyForm = {
  title: '',
  description: '',
  dateTime: '',
  durationMinutes: 60,
  seatLimit: 20,
  price: 0,
  mode: 'Online',
  location: '',
  meetingLink: '',
  tags: '',
};

const WorkshopForm = ({ workshop, onSuccess, onCancel }) => {
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (workshop) {
      setForm({
        title: workshop.title || '',
        description: workshop.description || '',
        dateTime: toLocalInput(workshop.dateTime),
        durationMinutes: workshop.durationMinutes || 60,
        seatLimit: workshop.seatLimit || 20,
        price: workshop.price || 0,
        mode: workshop.mode || 'Online',
        location: workshop.location || '',
        meetingLink: workshop.meetingLink || workshop.liveLink || '',
        tags: (workshop.tags || []).join(', '),
      });
    } else {
      setForm(emptyForm);
    }
  }, [workshop]);

  const update = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const submit = async (event) => {
    event.preventDefault();
    if (!form.title.trim() || !form.description.trim() || !form.dateTime) {
      toast.error('Title, description and date/time are required');
      return;
    }
    setLoading(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        dateTime: new Date(form.dateTime).toISOString(),
        durationMinutes: Number(form.durationMinutes) || 60,
        seatLimit: Number(form.seatLimit) || 1,
        price: Number(form.price) || 0,
        mode: form.mode,
        location: form.location.trim(),
        meetingLink: form.meetingLink.trim(),
        liveLink: form.meetingLink.trim() || null,
        tags: form.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
      };
      const data = workshop
        ? await updateWorkshop(workshop._id, payload)
        : await createWorkshop(payload);
      toast.success(workshop ? 'Workshop updated' : 'Workshop created');
      onSuccess?.(data?.workshop);
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Could not save workshop');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4 py-2">
      <div className="space-y-1.5">
        <Label htmlFor="ws-title">Title</Label>
        <Input id="ws-title" value={form.title} onChange={(event) => update('title', event.target.value)} required />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="ws-desc">Description</Label>
        <Textarea id="ws-desc" rows={3} value={form.description} onChange={(event) => update('description', event.target.value)} required />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="ws-date">Date & time</Label>
          <Input id="ws-date" type="datetime-local" value={form.dateTime} onChange={(event) => update('dateTime', event.target.value)} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ws-duration">Duration (min)</Label>
          <Input id="ws-duration" type="number" min="15" value={form.durationMinutes} onChange={(event) => update('durationMinutes', event.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ws-seats">Seats</Label>
          <Input id="ws-seats" type="number" min="1" value={form.seatLimit} onChange={(event) => update('seatLimit', event.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="ws-price">Price (NRS)</Label>
          <Input id="ws-price" type="number" min="0" value={form.price} onChange={(event) => update('price', event.target.value)} />
        </div>
      </div>
      <div className="space-y-2">
        <Label>Mode</Label>
        <SegmentedControl
          value={form.mode}
          onChange={(value) => update('mode', value)}
          options={[
            { value: 'Online', label: 'Online' },
            { value: 'Offline', label: 'In person' },
          ]}
          className="w-full"
        />
      </div>
      {form.mode === 'Online' ? (
        <div className="space-y-1.5">
          <Label htmlFor="ws-link">Meeting link</Label>
          <Input id="ws-link" type="url" placeholder="https://meet..." value={form.meetingLink} onChange={(event) => update('meetingLink', event.target.value)} />
        </div>
      ) : (
        <div className="space-y-1.5">
          <Label htmlFor="ws-location">Venue address</Label>
          <Input id="ws-location" value={form.location} onChange={(event) => update('location', event.target.value)} />
        </div>
      )}
      <div className="space-y-1.5">
        <Label htmlFor="ws-tags">Tags (comma separated)</Label>
        <Input id="ws-tags" value={form.tags} onChange={(event) => update('tags', event.target.value)} placeholder="yoga, beginner" />
      </div>
      <div className="flex gap-2 pt-1">
        {onCancel && (
          <Button type="button" variant="outline" className="flex-1" onClick={onCancel}>Cancel</Button>
        )}
        <Button type="submit" className="flex-1" disabled={loading}>
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {workshop ? 'Save changes' : 'Create workshop'}
        </Button>
      </div>
    </form>
  );
};

export default WorkshopForm;
