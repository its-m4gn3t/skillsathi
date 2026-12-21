import React, { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import {
  ArrowRight, CalendarDays, Clock, Compass, GraduationCap, Layers,
  PlusCircle, Route, Trophy, Users,
} from 'lucide-react';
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

const STAGES = [
  { number: '01', label: 'Foundation', hint: 'Pick a topic and join your first class.' },
  { number: '02', label: 'Beginner', hint: 'Follow along and ask questions.' },
  { number: '03', label: 'Intermediate', hint: 'Practise with peers and Gurus.' },
  { number: '04', label: 'Advanced', hint: 'Build a small project of your own.' },
  { number: '05', label: 'Specialist', hint: 'Share your work and keep growing.' },
];

const ROADMAPS = [
  {
    number: '01',
    title: 'Ethical Hacking Roadmap',
    description: 'From computer basics to professional penetration test reports.',
    modules: 13,
    lessons: 67,
    duration: '9–15 months at about 10 hours a week',
    query: 'ethical hacking',
    slug: 'ethical-hacking',
  },
  {
    number: '02',
    title: 'Bug Bounty Roadmap',
    description: 'Web fundamentals, recon, high-impact bugs and reports that get paid.',
    modules: 9,
    lessons: 44,
    duration: '6–12 months at about 10 hours a week',
    query: 'bug bounty',
    slug: 'bug-bounty',
  },
  {
    number: '03',
    title: 'Web Application Penetration Testing Roadmap',
    description: 'Methodical web testing based on the OWASP WSTG.',
    modules: 10,
    lessons: 49,
    duration: '6–10 months at about 10 hours a week',
    query: 'web penetration testing',
    slug: 'web-penetration-testing',
  },
  {
    number: '04',
    title: 'Network Penetration Testing Roadmap',
    description: 'Protocols, scanning, exploitation, Active Directory and reporting.',
    modules: 11,
    lessons: 55,
    duration: '6–10 months at about 10 hours a week',
    query: 'network security',
    slug: 'network-penetration-testing',
  },
  {
    number: '05',
    title: 'Red Team Operations Roadmap',
    description: 'Adversary simulation that makes defenders stronger.',
    modules: 9,
    lessons: 42,
    duration: '12–24 months after you can already pass practical pentest labs',
    query: 'red team',
    slug: 'red-team',
  },
  {
    number: '06',
    title: 'OSINT Roadmap',
    description: 'Open-source intelligence, done accurately and ethically.',
    modules: 8,
    lessons: 32,
    duration: '3–6 months at about 6–8 hours a week',
    query: 'osint',
    slug: 'osint',
  },
  {
    number: '07',
    title: 'Digital Forensics Roadmap',
    description: 'File systems, evidence handling, disk, memory and log analysis.',
    modules: 8,
    lessons: 35,
    duration: '6–12 months at about 10 hours a week',
    query: 'digital forensics',
    slug: 'digital-forensics',
  },
  {
    number: '08',
    title: 'Malware Analysis Roadmap',
    description: 'Safe labs, static and dynamic analysis, and reverse engineering basics.',
    modules: 8,
    lessons: 34,
    duration: '9–18 months at about 10 hours a week',
    query: 'malware analysis',
    slug: 'malware-analysis',
  },
  {
    number: '09',
    title: 'Cloud Security Roadmap',
    description: 'Identity, networking, storage, auditing, logging and containers in the cloud.',
    modules: 9,
    lessons: 37,
    duration: '6–12 months at about 10 hours a week',
    query: 'cloud security',
    slug: 'cloud-security',
  },
  {
    number: '10',
    title: 'SOC Analyst & Threat Intelligence Roadmap',
    description: 'Logs, SIEM, monitoring, investigation, threat intelligence and detection engineering.',
    modules: 10,
    lessons: 44,
    duration: 'Self-paced at about 10 hours a week',
    query: 'soc analyst',
    slug: 'soc-analyst',
  },
];

const ANCHOR_LINKS = [
  { href: '#start-here', label: 'Start here' },
  { href: '#classes', label: 'Free classes' },
  { href: '#roadmap', label: 'Roadmap' },
  { to: '/qa', label: 'Tech Q&A' },
  { to: '/challenges', label: 'Challenges' },
  { to: '/showcase', label: 'Showcase' },
];

const START_CARDS = [
  {
    eyebrow: 'New to a topic',
    title: 'Start with the basics',
    text: 'Pick a free class and learn the foundations before you pay for anything.',
    icon: Compass,
  },
  {
    eyebrow: 'Know the basics',
    title: 'Join a live class',
    text: 'Sit with a verified Guru, ask questions and practise with other learners.',
    icon: GraduationCap,
  },
  {
    eyebrow: 'Already practising',
    title: 'Go deeper and show your work',
    text: 'Use Q&A, challenges and the project showcase to grow your portfolio.',
    icon: Trophy,
  },
];

const NEXT_STEPS = [
  { to: '/qa', label: 'Ask a question in Tech Q&A', detail: 'Earn bonus points for valid questions.' },
  { to: '/challenges', label: 'Take a build challenge', detail: 'Practise with a real project brief.' },
  { to: '/showcase', label: 'Share your project', detail: 'Get feedback from the community.' },
  { to: '/skills', label: 'Explore paid sessions', detail: 'Book a Guru when you want one-to-one help.' },
];

const RoadmapArt = () => (
  <svg
    viewBox="0 0 420 340"
    role="img"
    aria-label="Roadmap drawing that goes from Foundation to Specialist"
    className="h-full w-full"
  >
    <defs>
      <pattern id="freeDots" width="16" height="16" patternUnits="userSpaceOnUse">
        <circle cx="1.5" cy="1.5" r="1.1" fill="hsl(var(--landing-muted) / 0.28)" />
      </pattern>
    </defs>
    <rect width="420" height="340" fill="url(#freeDots)" />
    <path
      d="M 58 292 C 118 292 128 248 152 222 C 176 196 214 202 232 172 C 252 140 250 122 282 108 C 310 96 322 74 356 58"
      fill="none"
      stroke="hsl(var(--landing-accent))"
      strokeWidth="4"
      strokeLinecap="round"
      strokeDasharray="0"
    />
    {[
      { x: 58, y: 292, fill: 'hsl(var(--card))', label: 'FOUNDATION', lx: 74, ly: 310 },
      { x: 152, y: 222, fill: 'hsl(var(--card))', label: 'BEGINNER', lx: 100, ly: 200 },
      { x: 232, y: 172, fill: 'hsl(var(--card))', label: 'INTERMEDIATE', lx: 246, ly: 178 },
      { x: 282, y: 108, fill: 'hsl(var(--card))', label: 'ADVANCED', lx: 206, ly: 96 },
      { x: 356, y: 58, fill: 'hsl(var(--landing-accent))', label: 'SPECIALIST', lx: 262, ly: 34 },
    ].map((node) => (
      <g key={node.label}>
        <circle cx={node.x} cy={node.y} r="10" fill={node.fill} stroke="hsl(var(--landing-accent))" strokeWidth="4" />
        <text
          x={node.lx}
          y={node.ly}
          fontSize="9.5"
          fontWeight="700"
          letterSpacing="1.4"
          fill="hsl(var(--landing-muted))"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
        >
          {node.label}
        </text>
      </g>
    ))}
    <g transform="translate(356 58)">
      <circle r="26" fill="hsl(var(--landing-accent) / 0.14)" />
      <path
        d="M -10 -8 L 0 12 L 10 -8 L 0 -3 Z"
        fill="hsl(var(--landing-accent))"
        transform="rotate(35)"
      />
    </g>
  </svg>
);

const ExploreFree = () => {
  const user = useAuthStore((state) => state.user);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', startsAt: '', durationMinutes: 45, meetingUrl: '', capacity: 100 });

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
        capacity: Number(form.capacity) || 100,
      });
      toast.success('Free class published.');
      setShowForm(false);
      setForm({ title: '', description: '', startsAt: '', durationMinutes: 45, meetingUrl: '', capacity: 100 });
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not create the class.');
    } finally {
      setSubmitting(false);
    }
  };

  const isGuru = user?.role === 'Guru';
  const upcoming = items.slice(0, 3);

  return (
    <div className="space-y-10 pb-4">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-landing-muted">
        <Link to="/" className="hover:text-landing-ink">Home</Link>
        <span aria-hidden="true">/</span>
        <span className="text-landing-ink">Free classes</span>
      </nav>

      <section className="grid items-center gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="min-w-0">
          <p className="text-xs font-semibold  text-landing-accent">SkillSathi Learn</p>
          <h1 className="mt-3 max-w-xl font-display text-4xl font-semibold leading-[1.08] tracking-tight text-landing-ink sm:text-5xl">
            Start learning for free. Follow a path from the first step to specialist.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-landing-muted sm:text-base">
            Join free classes hosted by verified Gurus, ask questions in Tech Q&amp;A, and build your skills step by step without spending points.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href="#classes"
              className="inline-flex h-11 items-center justify-center rounded-xl bg-landing-accent px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-landing-accent/90 active:scale-[0.98]"
            >
              Explore free classes
            </a>
            <Link
              to="/qa"
              className="inline-flex h-11 items-center justify-center rounded-xl border border-landing-line bg-landing-surface px-5 text-sm font-semibold text-landing-ink transition hover:border-landing-accent/50"
            >
              Ask in Tech Q&amp;A
            </Link>
          </div>
          <Link to="/skills" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-landing-accent">
            Explore all paid skills <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="relative overflow-hidden rounded-3xl border border-landing-line bg-gradient-to-br from-landing-accent-soft via-landing-surface to-landing-bg p-3 shadow-paper">
          <div className="h-64 w-full sm:h-72">
            <RoadmapArt />
          </div>
        </div>
      </section>

      <section aria-label="How it works" className="grid gap-4 sm:grid-cols-3">
        {START_CARDS.map((card) => {
          const CardIcon = card.icon;
          return (
            <div key={card.title} className="rounded-2xl border border-landing-line bg-landing-surface p-5 shadow-paper">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold  text-landing-accent">{card.eyebrow}</p>
                <CardIcon className="h-4 w-4 text-landing-accent" aria-hidden="true" />
              </div>
              <h2 className="mt-2 font-display text-lg font-semibold tracking-tight text-landing-ink">{card.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-landing-muted">{card.text}</p>
            </div>
          );
        })}
      </section>

      <nav
        aria-label="On this page"
        className="-mx-4 flex items-center gap-1 overflow-x-auto border-y border-landing-line px-4 py-2.5 no-scrollbar sm:mx-0 sm:px-0"
      >
        {ANCHOR_LINKS.map((item) => (
          item.to ? (
            <Link
              key={item.to}
              to={item.to}
              className="shrink-0 rounded-full px-3.5 py-2 text-sm font-medium text-landing-muted transition hover:bg-landing-accent-soft hover:text-landing-ink"
            >
              {item.label}
            </Link>
          ) : (
            <a
              key={item.href}
              href={item.href}
              className="shrink-0 rounded-full px-3.5 py-2 text-sm font-medium text-landing-muted transition hover:bg-landing-accent-soft hover:text-landing-ink"
            >
              {item.label}
            </a>
          )
        ))}
      </nav>

      <section id="start-here" className="scroll-mt-24 space-y-5">
        <div>
          <p className="text-xs font-semibold  text-landing-accent">Learning dashboard</p>
          <h2 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-landing-ink sm:text-3xl">Start here</h2>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          <div className="rounded-2xl border border-landing-accent/30 bg-gradient-to-br from-landing-accent-soft/80 to-landing-surface p-5">
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-landing-accent" aria-hidden="true" />
              <h3 className="font-display text-lg font-semibold text-landing-ink">Your progress</h3>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-landing-muted">
              Join a free class below, then tick off your own steps with Q&amp;A, challenges and a project in the showcase. Free classes never cost points.
            </p>
            <a
              href="#classes"
              className="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-landing-accent px-4 text-sm font-semibold text-white transition hover:bg-landing-accent/90"
            >
              Choose a class
            </a>
            <p className="mt-3 text-xs text-landing-muted">
              Not sure where to start? <Link to="/skills" className="font-semibold text-landing-accent">Browse all skills</Link>
            </p>
          </div>

          <div className="rounded-2xl border border-landing-line bg-landing-surface p-5 shadow-paper">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-landing-accent" aria-hidden="true" />
              <h3 className="font-display text-lg font-semibold text-landing-ink">Upcoming classes</h3>
            </div>
            {loading ? (
              <div className="mt-3 space-y-2">
                {[0, 1, 2].map((item) => <Skeleton key={item} className="h-5 w-4/5 rounded-full" />)}
              </div>
            ) : upcoming.length === 0 ? (
              <p className="mt-2 text-sm text-landing-muted">New free classes will show up here soon.</p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm">
                {upcoming.map((item) => (
                  <li key={item._id}>
                    <a href={`#class-${item._id}`} className="line-clamp-1 font-medium text-landing-ink hover:text-landing-accent">
                      {item.title}
                    </a>
                    <p className="text-xs text-landing-muted">{formatWhen(item.startsAt)} · {item.guru?.name || 'Guru'}</p>
                  </li>
                ))}
              </ul>
            )}
            <a href="#classes" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-landing-accent">
              See all free classes <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>

          <div className="rounded-2xl border border-landing-line bg-landing-surface p-5 shadow-paper">
            <div className="flex items-center gap-2">
              <Route className="h-5 w-5 text-landing-accent" aria-hidden="true" />
              <h3 className="font-display text-lg font-semibold text-landing-ink">Next steps after class</h3>
            </div>
            <ul className="mt-3 space-y-2.5">
              {NEXT_STEPS.map((step) => (
                <li key={step.to}>
                  <Link to={step.to} className="group inline-flex items-start gap-1.5 text-sm font-medium text-landing-ink hover:text-landing-accent">
                    <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-landing-accent transition group-hover:translate-x-0.5" aria-hidden="true" />
                    <span>
                      {step.label}
                      <span className="block text-xs font-normal text-landing-muted">{step.detail}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="roadmap" className="scroll-mt-24 space-y-5">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold  text-landing-accent">Structured learning roadmap</p>
          <h2 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-landing-ink sm:text-3xl">
            Follow a path from foundation to specialist
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-landing-muted">
            Every path moves through five stages. Free classes give you the start, and Q&amp;A, challenges and the showcase take you the rest of the way.
          </p>
        </div>

        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {STAGES.map((stage, index) => (
            <li key={stage.number} className="relative rounded-2xl border border-landing-line bg-landing-surface p-4 shadow-paper">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-landing-accent-soft text-xs font-bold text-landing-accent">
                  {stage.number}
                </span>
                <p className="text-sm font-semibold text-landing-ink">{stage.label}</p>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-landing-muted">{stage.hint}</p>
              {index < STAGES.length - 1 ? (
                <span aria-hidden="true" className="absolute -right-2 top-1/2 hidden h-px w-4 bg-landing-accent/40 lg:block" />
              ) : null}
            </li>
          ))}
        </ol>

        <div className="space-y-3">
          <h3 className="font-display text-xl font-semibold tracking-tight text-landing-ink">Roadmaps</h3>
          <div className="grid gap-3 md:grid-cols-2">
            {ROADMAPS.map((roadmap) => (
              <article
                key={roadmap.number}
                className="flex flex-col rounded-2xl border border-landing-line bg-landing-surface p-5 shadow-paper transition hover:border-landing-accent/50"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs font-semibold  text-landing-accent">
                    Roadmap {roadmap.number}
                  </p>
                  <span className="shrink-0 rounded-full border border-landing-line px-2.5 py-1 text-[11px] font-semibold text-landing-muted">
                    Not started
                  </span>
                </div>
                <h4 className="mt-2 font-display text-xl font-semibold leading-tight tracking-tight text-landing-ink">
                  {roadmap.title}
                </h4>
                <p className="mt-1.5 text-sm leading-relaxed text-landing-muted">{roadmap.description}</p>
                <div className="mt-3 space-y-1 text-xs text-landing-muted">
                  <p>{roadmap.modules} modules · {roadmap.lessons} lessons</p>
                  <p>{roadmap.duration}</p>
                </div>
                <Link
                  to={`/roadmaps/${roadmap.slug}`}
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-landing-accent"
                >
                  Open free roadmap <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="classes" className="scroll-mt-24 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold  text-landing-accent">Free classes</p>
            <h2 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-landing-ink sm:text-3xl">
              Learn with a verified Guru, at no cost
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-landing-muted">
              Join live free classes, ask questions in the session and meet other learners. Seats are limited, so join early.
            </p>
          </div>
          {isGuru ? (
            <Button size="sm" onClick={() => setShowForm((value) => !value)} className="shrink-0 self-start sm:self-auto">
              <PlusCircle className="mr-1.5 h-4 w-4" /> Host a class
            </Button>
          ) : null}
        </div>

        {showForm && isGuru ? (
          <Card className="p-4 sm:p-5">
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="free-title">Title</Label>
                <Input id="free-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="free-desc">Description</Label>
                <Textarea id="free-desc" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1.5">
                  <Label htmlFor="free-start">Starts at</Label>
                  <Input id="free-start" type="datetime-local" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="free-duration">Minutes</Label>
                  <Input id="free-duration" type="number" min={15} max={240} value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="free-capacity">Seats</Label>
                  <Input id="free-capacity" type="number" min={1} max={500} value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} />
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
            {[0, 1, 2].map((item) => <Skeleton key={item} className="h-64 rounded-2xl" />)}
          </div>
        ) : items.length === 0 ? (
          <Card className="p-0">
            <EmptyState
              icon={GraduationCap}
              title="No free classes yet"
              description="Gurus will publish free classes here soon. Check back later, or ask a question in Tech Q&A."
              action={
                <span className="flex flex-wrap justify-center gap-2">
                  <Link to="/qa"><Button size="sm" variant="outline">Ask in Q&amp;A</Button></Link>
                  <Link to="/skills"><Button size="sm">Browse paid skills</Button></Link>
                </span>
              }
            />
          </Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item, index) => {
              const joined = Array.isArray(item.attendees) && user && item.attendees.some((id) => String(id) === String(user._id));
              const seatsLeft = Math.max((item.capacity || 0) - (item.attendees?.length || 0), 0);
              const isLive = item.status === 'live';
              return (
                <article
                  key={item._id}
                  id={`class-${item._id}`}
                  className="flex scroll-mt-24 flex-col overflow-hidden rounded-2xl border border-landing-line bg-landing-surface shadow-paper transition hover:border-landing-accent/50"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-landing-line bg-gradient-to-r from-landing-accent-soft/70 to-transparent px-4 py-2.5">
                    <span className="text-[11px] font-semibold  text-landing-accent">
                      Free class {String(index + 1).padStart(2, '0')}
                    </span>
                    <Badge variant={isLive ? 'default' : 'secondary'} className="capitalize">{item.status || 'scheduled'}</Badge>
                  </div>

                  <div className="flex flex-1 flex-col gap-3 p-4">
                    <div>
                      <h3 className="font-display text-lg font-semibold leading-tight tracking-tight text-landing-ink">{item.title}</h3>
                      <div className="mt-1.5 flex items-center gap-2 text-xs text-landing-muted">
                        <Avatar className="h-5 w-5">
                          {item.guru?.avatar ? <AvatarImage src={item.guru.avatar} alt={item.guru?.name || 'Guru'} /> : null}
                          <AvatarFallback className="text-[10px]">{(item.guru?.name || 'G')[0]}</AvatarFallback>
                        </Avatar>
                        <span>{item.guru?.name || 'Guru'}</span>
                        {item.guru?.kyc_status === 'verified' ? (
                          <span className="rounded-full bg-landing-accent-soft px-2 py-0.5 text-[10px] font-semibold text-landing-accent">KYC verified</span>
                        ) : null}
                      </div>
                    </div>

                    <p className="line-clamp-3 text-sm leading-relaxed text-landing-muted">{item.description}</p>

                    <dl className="grid grid-cols-2 gap-2 text-xs text-landing-muted">
                      <div className="flex items-center gap-1.5">
                        <CalendarDays className="h-3.5 w-3.5 shrink-0 text-landing-accent" aria-hidden="true" />
                        <span className="line-clamp-1">{formatWhen(item.startsAt)}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 shrink-0 text-landing-accent" aria-hidden="true" />
                        <span>{item.durationMinutes || 45} minutes</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5 shrink-0 text-landing-accent" aria-hidden="true" />
                        <span>{item.attendees?.length || 0}/{item.capacity || 0} joined</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Trophy className="h-3.5 w-3.5 shrink-0 text-landing-accent" aria-hidden="true" />
                        <span>{seatsLeft > 0 ? `${seatsLeft} seats left` : 'Class full'}</span>
                      </div>
                    </dl>

                    <div className="mt-auto pt-1">
                      {user ? (
                        <Button
                          size="sm"
                          variant={joined ? 'outline' : 'default'}
                          className="w-full"
                          disabled={joined || seatsLeft === 0}
                          onClick={() => handleJoin(item._id)}
                        >
                          {joined ? 'Registered' : seatsLeft === 0 ? 'Class full' : 'Join free class'}
                        </Button>
                      ) : (
                        <Link to="/login" className="block">
                          <Button size="sm" className="w-full">Log in to join</Button>
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-landing-line bg-gradient-to-br from-landing-accent-soft/70 via-landing-surface to-landing-surface p-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold  text-landing-accent">Keep going</p>
          <h2 className="mt-1 font-display text-xl font-semibold tracking-tight text-landing-ink">Learning does not stop when class ends</h2>
          <p className="mt-1 text-sm text-landing-muted">Ask questions, take a challenge and share your project with the community.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/qa"><Button size="sm" variant="outline">Tech Q&amp;A</Button></Link>
          <Link to="/challenges"><Button size="sm" variant="outline">Challenges</Button></Link>
          <Link to="/showcase"><Button size="sm">Project showcase</Button></Link>
        </div>
      </section>
    </div>
  );
};

export default ExploreFree;
