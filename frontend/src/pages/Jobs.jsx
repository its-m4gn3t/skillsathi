import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Briefcase, Building2, Loader2, MapPin, Plus, Search, X,
} from 'lucide-react';
import useAuthStore from '@/store/authStore';
import {
  listJobs, createJob, getMyApplications,
} from '@/services/jobs';
import PageHeader from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Textarea } from '@/components/ui/Textarea';
import EmptyState from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';

const JOB_TYPES = ['Full-time', 'Part-time', 'Contract', 'Internship', 'Freelance'];
const EMPTY_FORM = {
  title: '', company: '', description: '', skills: '', type: 'Full-time', location: '', salaryRange: '',
};

const formatDate = (value) => (value
  ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
  : '');

const Jobs = () => {
  const user = useAuthStore((state) => state.user);
  const canPost = user?.role === 'Guru' || user?.role === 'Admin';
  const isShishya = user?.role === 'Shishya';

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [skill, setSkill] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [myApplications, setMyApplications] = useState([]);

  const load = useCallback(async (filters = { q, skill }) => {
    setLoading(true);
    setError('');
    try {
      const res = await listJobs(filters);
      setJobs(Array.isArray(res?.items) ? res.items : []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not load jobs.');
    } finally {
      setLoading(false);
    }
  }, [q, skill]);

  useEffect(() => {
    load({ q: '', skill: '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isShishya) return;
    getMyApplications()
      .then((res) => setMyApplications(Array.isArray(res?.items) ? res.items : []))
      .catch(() => setMyApplications([]));
  }, [isShishya]);

  const onSearch = (event) => {
    event.preventDefault();
    load({ q, skill });
  };

  const clearFilters = () => {
    setQ('');
    setSkill('');
    load({ q: '', skill: '' });
  };

  const openForm = () => {
    if (!user) {
      toast.error('Log in as a Guru or Admin to post a job.');
      return;
    }
    setShowForm((prev) => !prev);
  };

  const submitJob = async (event) => {
    event.preventDefault();
    const skills = form.skills.split(',').map((item) => item.trim()).filter(Boolean);
    if (form.title.trim().length < 3) {
      toast.error('Enter a job title.');
      return;
    }
    if (form.description.trim().length < 20) {
      toast.error('Write at least 20 characters about the job.');
      return;
    }
    if (skills.length === 0) {
      toast.error('Add at least one skill.');
      return;
    }
    setSubmitting(true);
    try {
      await createJob({
        title: form.title.trim(),
        company: form.company.trim(),
        description: form.description.trim(),
        skills,
        type: form.type,
        location: form.location.trim(),
        salaryRange: form.salaryRange.trim(),
      });
      toast.success('Job posted.');
      setForm(EMPTY_FORM);
      setShowForm(false);
      load({ q: '', skill: '' });
      setQ('');
      setSkill('');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not post the job.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Jobs"
        title="Jobs for verified skills"
        subtitle="Gurus and admins post jobs. Learners apply with their Skillsathi certificates. Employers see ranked applicants by Passport score."
        actions={canPost ? (
          <Button size="sm" onClick={openForm}>
            {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {showForm ? 'Close form' : 'Post a job'}
          </Button>
        ) : null}
      />

      {showForm && canPost ? (
        <Card className="p-4 sm:p-5">
          <h2 className="font-display text-lg font-semibold">Post a new job</h2>
          <form onSubmit={submitJob} className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="job-title">Title</Label>
              <Input
                id="job-title"
                value={form.title}
                onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                placeholder="Junior Security Analyst"
                maxLength={120}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="job-company">Company or team</Label>
              <Input
                id="job-company"
                value={form.company}
                onChange={(event) => setForm((prev) => ({ ...prev, company: event.target.value }))}
                placeholder="Your team name"
                maxLength={120}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="job-type">Job type</Label>
              <select
                id="job-type"
                value={form.type}
                onChange={(event) => setForm((prev) => ({ ...prev, type: event.target.value }))}
                className="flex h-11 w-full rounded-xl border border-border bg-card px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {JOB_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="job-skills">Skills (comma separated)</Label>
              <Input
                id="job-skills"
                value={form.skills}
                onChange={(event) => setForm((prev) => ({ ...prev, skills: event.target.value }))}
                placeholder="Ethical Hacking, Linux"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="job-location">Location</Label>
              <Input
                id="job-location"
                value={form.location}
                onChange={(event) => setForm((prev) => ({ ...prev, location: event.target.value }))}
                placeholder="Kathmandu or Remote"
                maxLength={120}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="job-salary">Salary range (optional)</Label>
              <Input
                id="job-salary"
                value={form.salaryRange}
                onChange={(event) => setForm((prev) => ({ ...prev, salaryRange: event.target.value }))}
                placeholder="NRS 40,000 - 60,000 per month"
                maxLength={80}
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="job-desc">Description</Label>
              <Textarea
                id="job-desc"
                rows={4}
                value={form.description}
                onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
                placeholder="What will the person do? What should they know?"
                maxLength={5000}
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" disabled={submitting}>
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                Publish job
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      <Card className="p-3 sm:p-4">
        <form onSubmit={onSearch} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto_auto]">
          <Input
            aria-label="Search jobs"
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="Search title, team or text"
          />
          <Input
            aria-label="Filter by skill"
            value={skill}
            onChange={(event) => setSkill(event.target.value)}
            placeholder="Filter by skill, e.g. linux"
          />
          <Button type="submit" variant="outline">
            <Search className="h-4 w-4" /> Search
          </Button>
          {(q || skill) ? (
            <Button type="button" variant="ghost" onClick={clearFilters}>
              <X className="h-4 w-4" /> Clear
            </Button>
          ) : null}
        </form>
      </Card>

      {isShishya && myApplications.length > 0 ? (
        <Card className="p-4 sm:p-5">
          <h2 className="font-display text-lg font-semibold">My applications</h2>
          <ul className="mt-3 space-y-2">
            {myApplications.map((item) => (
              <li key={item._id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3">
                <Link to={`/jobs/${item.job?._id}`} className="min-w-0">
                  <p className="truncate text-sm font-semibold">{item.job?.title || 'Job'}</p>
                  <p className="truncate text-xs text-muted-foreground">{item.job?.company || item.job?.poster?.name || ''}</p>
                </Link>
                <Badge variant={item.status === 'accepted' ? 'success' : item.status === 'rejected' ? 'destructive' : 'secondary'}>
                  {item.status}
                </Badge>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((key) => <Skeleton key={key} className="h-32 w-full rounded-2xl" />)}
        </div>
      ) : error ? (
        <Card className="flex items-center justify-between gap-3 p-4">
          <p className="text-sm text-destructive">{error}</p>
          <Button size="sm" variant="outline" onClick={() => load()}>Retry</Button>
        </Card>
      ) : jobs.length === 0 ? (
        <Card className="p-0">
          <EmptyState
            icon={Briefcase}
            title="No open jobs yet"
            description={canPost ? 'Post the first job and learners can apply with their certificates.' : 'Check back later for new openings.'}
            action={canPost ? <Button size="sm" onClick={openForm}><Plus className="h-4 w-4" /> Post a job</Button> : null}
          />
        </Card>
      ) : (
        <div className="grid gap-3">
          {jobs.map((job) => (
            <Link key={job._id} to={`/jobs/${job._id}`} className="block">
              <Card className="p-4 transition hover:border-primary/40 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="font-display text-lg font-semibold tracking-tight">{job.title}</h2>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      {job.company ? (
                        <span className="inline-flex items-center gap-1"><Building2 className="h-3.5 w-3.5" /> {job.company}</span>
                      ) : null}
                      {job.location ? (
                        <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {job.location}</span>
                      ) : null}
                      <span>{job.type}</span>
                      {job.poster?.name ? <span>Posted by {job.poster.name}</span> : null}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Badge variant="success">Open</Badge>
                    <span className="text-[11px] text-muted-foreground">{formatDate(job.createdAt)}</span>
                  </div>
                </div>
                <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{job.description}</p>
                {job.skills?.length ? (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {job.skills.map((item) => <Badge key={item} variant="secondary">{item}</Badge>)}
                  </div>
                ) : null}
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default Jobs;
