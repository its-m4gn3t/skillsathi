import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft, Award, Briefcase, Building2, CheckCircle2, Loader2, MapPin, Send, Users,
} from 'lucide-react';
import useAuthStore from '@/store/authStore';
import {
  getJob, applyToJob, getJobApplicants, closeJob,
} from '@/services/jobs';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Textarea } from '@/components/ui/Textarea';
import { Label } from '@/components/ui/Label';
import { Skeleton } from '@/components/ui/Skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/Avatar';

const formatDate = (value) => (value
  ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
  : '');

const initials = (name = '') => name
  .trim()
  .split(/\s+/)
  .map((part) => part[0])
  .slice(0, 2)
  .join('')
  .toUpperCase() || 'U';

const JobDetail = () => {
  const { id } = useParams();
  const user = useAuthStore((state) => state.user);
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [applying, setApplying] = useState(false);
  const [applied, setApplied] = useState(false);
  const [applicants, setApplicants] = useState([]);
  const [applicantsLoading, setApplicantsLoading] = useState(false);
  const [closing, setClosing] = useState(false);

  const isOwner = Boolean(job && user && (user.role === 'Admin' || String(job.poster?._id) === String(user._id)));
  const isShishya = user?.role === 'Shishya';

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getJob(id);
      setJob(res?.job || null);
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not load this job.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const loadApplicants = useCallback(async () => {
    setApplicantsLoading(true);
    try {
      const res = await getJobApplicants(id);
      setApplicants(Array.isArray(res?.applicants) ? res.applicants : []);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not load applicants.');
    } finally {
      setApplicantsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (isOwner) loadApplicants();
  }, [isOwner, loadApplicants]);

  const submitApplication = async (event) => {
    event.preventDefault();
    setApplying(true);
    try {
      await applyToJob(id, note.trim());
      setApplied(true);
      setNote('');
      toast.success('Application sent.');
    } catch (err) {
      if (err?.response?.status === 409) setApplied(true);
      toast.error(err?.response?.data?.message || 'Could not apply.');
    } finally {
      setApplying(false);
    }
  };

  const handleClose = async () => {
    setClosing(true);
    try {
      const res = await closeJob(id);
      setJob((prev) => ({ ...prev, ...(res?.job || {}), status: 'closed' }));
      toast.success('Job closed.');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not close the job.');
    } finally {
      setClosing(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-4xl space-y-4">
        <Skeleton className="h-8 w-40 rounded-full" />
        <Skeleton className="h-44 w-full rounded-3xl" />
        <Skeleton className="h-28 w-full rounded-2xl" />
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-4 text-center">
        <p className="text-sm text-destructive">{error || 'Job not found.'}</p>
        <Link to="/jobs">
          <Button variant="outline" size="sm"><ArrowLeft className="h-4 w-4" /> Back to jobs</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5">
      <Link to="/jobs" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
        <ArrowLeft className="h-4 w-4" /> All jobs
      </Link>

      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">{job.title}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
              {job.company ? (
                <span className="inline-flex items-center gap-1.5"><Building2 className="h-4 w-4" /> {job.company}</span>
              ) : null}
              {job.location ? (
                <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" /> {job.location}</span>
              ) : null}
              <span className="inline-flex items-center gap-1.5"><Briefcase className="h-4 w-4" /> {job.type}</span>
            </p>
            {job.salaryRange ? <p className="mt-2 text-sm font-semibold text-primary">{job.salaryRange}</p> : null}
          </div>
          <Badge variant={job.status === 'open' ? 'success' : 'secondary'}>
            {job.status === 'open' ? 'Open' : 'Closed'}
          </Badge>
        </div>

        <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">{job.description}</p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {(job.skills || []).map((item) => <Badge key={item} variant="secondary">{item}</Badge>)}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-xs text-muted-foreground">
          <span>Posted by {job.poster?.name || 'Skillsathi'} on {formatDate(job.createdAt)}</span>
          {isOwner && job.status === 'open' ? (
            <Button size="sm" variant="outline" onClick={handleClose} disabled={closing}>
              {closing ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Close job
            </Button>
          ) : null}
        </div>
      </Card>

      {isShishya && job.status === 'open' ? (
        <Card className="p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold">Apply with your Passport</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Your certificates and scores are checked against the skills above. Applicants are shown to the poster in rank order.
          </p>
          {applied ? (
            <div className="mt-4 flex items-center gap-2 rounded-2xl bg-success/10 p-4 text-sm font-semibold text-success">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" /> Your application is sent.
            </div>
          ) : (
            <form onSubmit={submitApplication} className="mt-4 space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="apply-note">Short note (optional)</Label>
                <Textarea
                  id="apply-note"
                  rows={3}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Tell the poster why you fit this role."
                  maxLength={1000}
                />
              </div>
              <Button type="submit" disabled={applying}>
                {applying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Send application
              </Button>
            </form>
          )}
        </Card>
      ) : null}

      {isShishya && job.status !== 'open' ? (
        <Card className="p-4 text-sm text-muted-foreground">This job is closed. You cannot apply now.</Card>
      ) : null}

      {!user ? (
        <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="text-sm text-muted-foreground">Log in as a learner to apply to this job.</p>
          <Link to="/login"><Button size="sm">Log in</Button></Link>
        </Card>
      ) : null}

      {isOwner ? (
        <Card className="p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold">Applicants ranked by Passport score</h2>
          </div>
          {applicantsLoading ? (
            <div className="mt-4 space-y-2">
              <Skeleton className="h-20 w-full rounded-2xl" />
              <Skeleton className="h-20 w-full rounded-2xl" />
            </div>
          ) : applicants.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">No applications yet.</p>
          ) : (
            <ol className="mt-4 space-y-3">
              {applicants.map((item) => (
                <li key={item.applicationId} className="rounded-2xl border border-border p-4">
                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-bold text-primary">
                      #{item.rank}
                    </span>
                    <Avatar className="h-10 w-10 shrink-0">
                      <AvatarImage src={item.applicant?.avatar} alt={item.applicant?.name} />
                      <AvatarFallback>{initials(item.applicant?.name || 'U')}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold">{item.applicant?.name || 'Learner'}</p>
                        <Badge variant={item.passportScore > 0 ? 'success' : 'secondary'}>
                          <Award className="mr-1 h-3 w-3" aria-hidden="true" /> Passport {item.passportScore}
                        </Badge>
                        <Badge variant="outline">{item.certificateCount} cert{item.certificateCount === 1 ? '' : 's'}</Badge>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-muted-foreground">
                        {item.applicant?.email} · Applied {formatDate(item.createdAt)}
                      </p>
                      {item.matchedSkills?.length ? (
                        <p className="mt-2 text-xs text-muted-foreground">
                          Matched skills: <span className="font-semibold text-foreground">{item.matchedSkills.join(', ')}</span>
                        </p>
                      ) : (
                        <p className="mt-2 text-xs text-muted-foreground">No matching certificate yet.</p>
                      )}
                      {item.note ? (
                        <p className="mt-2 whitespace-pre-wrap rounded-xl bg-accent/50 p-3 text-sm text-foreground/90">{item.note}</p>
                      ) : null}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Card>
      ) : null}
    </div>
  );
};

export default JobDetail;
