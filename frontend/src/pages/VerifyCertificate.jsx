import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Award, BadgeCheck, Copy, ExternalLink, Loader2, ShieldAlert, ShieldCheck,
} from 'lucide-react';
import { verifyCertificate } from '@/services/certificates';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Skeleton } from '@/components/ui/Skeleton';

const formatDate = (value) => (value
  ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
  : '');

const VerifyCertificate = () => {
  const { hash } = useParams();
  const [state, setState] = useState({ loading: true, certificate: null, error: '' });

  const load = useCallback(async () => {
    setState({ loading: true, certificate: null, error: '' });
    try {
      const data = await verifyCertificate(hash);
      if (data?.valid && data.certificate) {
        setState({ loading: false, certificate: data.certificate, error: '' });
      } else {
        setState({ loading: false, certificate: null, error: 'This certificate could not be verified.' });
      }
    } catch (err) {
      setState({
        loading: false,
        certificate: null,
        error: err?.response?.data?.message || 'This certificate could not be verified.',
      });
    }
  }, [hash]);

  useEffect(() => {
    load();
  }, [load]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Verification link copied.');
    } catch {
      toast.error('Could not copy the link.');
    }
  };

  const cert = state.certificate;

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Skillsathi Passport</p>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">Certificate verification</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Check that a skill certificate was issued by Skillsathi.
        </p>
      </div>

      {state.loading ? (
        <Card className="space-y-4 p-5 sm:p-6">
          <Skeleton className="mx-auto h-14 w-14 rounded-2xl" />
          <Skeleton className="mx-auto h-6 w-1/2 rounded-full" />
          <Skeleton className="mx-auto h-4 w-2/3 rounded-full" />
          <Skeleton className="mx-auto h-20 w-full rounded-2xl" />
        </Card>
      ) : state.error ? (
        <Card className="flex flex-col items-center gap-3 p-6 text-center sm:p-8">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <ShieldAlert className="h-7 w-7" aria-hidden="true" />
          </span>
          <h2 className="font-display text-xl font-semibold">Not verified</h2>
          <p className="max-w-sm text-sm text-muted-foreground">{state.error}</p>
          <p className="text-xs break-all text-muted-foreground">Code: {hash}</p>
          <Button variant="outline" size="sm" onClick={load}>Try again</Button>
        </Card>
      ) : cert ? (
        <>
          <Card className="overflow-hidden p-0">
            <div className="bg-gradient-to-br from-primary/25 via-accent to-card p-6 text-center">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-card text-primary shadow-paper">
                <Award className="h-8 w-8" aria-hidden="true" />
              </span>
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-success/15 px-3 py-1 text-xs font-semibold text-success">
                <BadgeCheck className="h-4 w-4" aria-hidden="true" /> Verified certificate
              </div>
              <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight">
                {cert.shishya?.name || 'Learner'}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">has earned a certificate in</p>
              <p className="mt-1 font-display text-xl font-semibold text-primary">
                {cert.skill?.title || 'Skillsathi skill'}
              </p>
            </div>
            <dl className="divide-y divide-border border-t border-border px-5 sm:px-6">
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Score</dt>
                <dd className="text-sm font-semibold">{cert.score} / 100</dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Issued on</dt>
                <dd className="text-sm font-semibold">{formatDate(cert.issueDate)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Issued by</dt>
                <dd className="text-sm font-semibold">{cert.guru?.name || 'Skillsathi Guru'}</dd>
              </div>
              <div className="py-3">
                <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Credential hash</dt>
                <dd className="mt-1 break-all font-mono text-xs text-muted-foreground">{cert.credentialHash}</dd>
              </div>
            </dl>
          </Card>

          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="outline" size="sm" onClick={copyLink}>
              <Copy className="h-4 w-4" /> Copy verify link
            </Button>
            {cert.certificateUrl ? (
              <a href={cert.certificateUrl} target="_blank" rel="noreferrer">
                <Button variant="outline" size="sm">
                  <ExternalLink className="h-4 w-4" /> Open certificate file
                </Button>
              </a>
            ) : null}
          </div>

          <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Signed by Skillsathi and checked against the live database.
          </p>
        </>
      ) : null}

      <div className="flex justify-center gap-3 text-sm">
        <Link to="/" className="font-semibold text-primary underline-offset-4 hover:underline">Go to home</Link>
        <Link to="/jobs" className="font-semibold text-primary underline-offset-4 hover:underline">Browse jobs</Link>
      </div>

      {state.loading ? <Loader2 className="mx-auto h-5 w-5 animate-spin text-muted-foreground" aria-hidden="true" /> : null}
    </div>
  );
};

export default VerifyCertificate;
