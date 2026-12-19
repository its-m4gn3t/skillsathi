import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion as Motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  CalendarCheck,
  Check,
  ChefHat,
  Code2,
  Compass,
  Flower2,
  GraduationCap,
  HeartHandshake,
  HelpCircle,
  Languages,
  Lightbulb,
  MapPin,
  MessageCircle,
  Music,
  Palette,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  UserRound,
  Wallet,
} from 'lucide-react';
import heroImage from '@/assets/hero-bharat-skills.png';

const Reveal = ({ children, delay = 0, className = '' }) => {
  const reduceMotion = useReducedMotion();

  return (
    <Motion.div
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y: 24 }}
      whileInView={reduceMotion ? {} : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </Motion.div>
  );
};

const tickerSkills = [
  'Pottery',
  'Guitar',
  'Yoga',
  'Cooking',
  'Spoken English',
  'Web Development',
  'Tabla',
  'Dance',
  'Photography',
  'Embroidery',
  'Chess',
  'Mithila Art',
];

const popularSearches = ['Guitar', 'Spoken English', 'Yoga', 'Cooking', 'Web development', 'Pottery'];

const categories = [
  { name: 'Pottery', query: 'Pottery', icon: Palette, blurb: 'Shape and paint by hand' },
  { name: 'Music', query: 'Music', icon: Music, blurb: 'Guitar, tabla and vocals' },
  { name: 'Yoga', query: 'Yoga', icon: Flower2, blurb: 'Breathe, stretch and calm' },
  { name: 'Cooking', query: 'Cooking', icon: ChefHat, blurb: 'Home-style recipes' },
  { name: 'Web & Code', query: 'Web', icon: Code2, blurb: 'Build apps step by step' },
  { name: 'Languages', query: 'English', icon: Languages, blurb: 'Speak with confidence' },
];

const steps = [
  {
    icon: Search,
    title: 'Find your Guru',
    description:
      'Search a skill or pick a subject. Filter by online or nearby, price, and learner ratings.',
    tip: 'Try the Nearby filter to meet a local Guru face to face.',
  },
  {
    icon: MessageCircle,
    title: 'Say hello first',
    description:
      'Open a chat with your Guru after booking. Ask about the pace, tools, or what to bring before the class.',
    tip: 'A short hello helps you start the session relaxed.',
  },
  {
    icon: CalendarCheck,
    title: 'Book and pay clearly',
    description:
      'Pick a date, time, length, and format. The price, platform fee, and total show before you confirm.',
    tip: 'Free sessions confirm right away. Paid ones confirm after payment.',
  },
  {
    icon: Sparkles,
    title: 'Learn, then share',
    description:
      'Meet online or in person, practise hand in hand, then leave a rating to help the next learner.',
    tip: 'You can also join video or voice calls during a confirmed booking.',
  },
];

const goals = [
  {
    id: 'learn',
    label: 'I want to learn a skill',
    icon: BookOpen,
    helper:
      'Great start! Browse Gurus by subject, read their reviews, and book a short session to see if the style fits you. You can learn online or meet nearby.',
    cta: 'Explore skills',
    to: '/skills',
    note: 'No account needed to browse.',
  },
  {
    id: 'teach',
    label: 'I want to teach a skill',
    icon: GraduationCap,
    helper:
      'You already know something worth sharing. Create a Guru profile, list a skill with your own rate, and add a workshop to invite more learners.',
    cta: 'Become a Guru',
    to: '/signup',
    note: 'Set your rate and hours freely.',
  },
  {
    id: 'plans',
    label: 'I want to see plans',
    icon: Wallet,
    helper:
      'Start free. Upgrade only if you want bonus points or a lower booking commission. All rates and fees are listed in plain words.',
    cta: 'See plans and pricing',
    to: '/pricing',
    note: 'Compare Starter, Shishya Plus and Guru Pro.',
  },
];

const benefits = [
  {
    icon: HeartHandshake,
    title: 'Friendly by design',
    description:
      'No tricky steps. Search, chat, book, and learn. Every screen tells you what to do next.',
  },
  {
    icon: BadgeCheck,
    title: 'Real people, real reviews',
    description:
      'Every Guru profile shows ratings and reviews from learners, so you can pick with confidence.',
  },
  {
    icon: MapPin,
    title: 'Online or close by',
    description:
      'Meet at a nearby studio or café, or join from home. Pick what fits your week.',
  },
  {
    icon: ShieldCheck,
    title: 'Clear prices, clear rules',
    description:
      'See the total before you pay. Calls run on simple points, with no surprise charges.',
  },
];

const guruBenefits = [
  'Set your own hourly rate',
  'Teach online or in your neighbourhood',
  'Chat with learners before the session',
  'Get paid through the platform',
  'Run workshops for small groups',
];

const faqs = [
  {
    q: 'How do I choose the right Guru?',
    a: 'Open Explore and type the skill you want. Each card shows the Guru, rating, price, and mode (online or in person). Tap a card to see the full profile and reviews from other learners.',
  },
  {
    q: 'What happens after I book a session?',
    a: 'Free sessions are confirmed at once. Paid sessions confirm after payment. Then you can open the Chat tab to message your Guru and plan the details.',
  },
  {
    q: 'Can I learn from home?',
    a: 'Yes. Choose an online skill, then pick a date and time. You can message your Guru in chat, and when your booking is confirmed you can start a voice or video call from your sessions page.',
  },
  {
    q: 'How do payments work?',
    a: 'Session prices are shown before you confirm. You can pay per session, or top up a points wallet. Calls cost 10 points per minute and the rate is shown before the call starts.',
  },
  {
    q: 'What if my plans change?',
    a: 'You can cancel a pending or confirmed booking from your sessions page. Both you and your Guru can see the updated status right away.',
  },
  {
    q: 'How do I start teaching?',
    a: 'Sign up as a Guru. Add a skill with a short description, rate, and mode. Then add a workshop if you want to teach a group. Learners can find you in Explore right away.',
  },
];

const primaryButton =
  'inline-flex items-center justify-center gap-2 rounded-full bg-landing-accent px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-landing-accent focus-visible:ring-offset-2 focus-visible:ring-offset-landing-bg';

const secondaryButton =
  'inline-flex items-center justify-center gap-2 rounded-full border border-landing-line bg-landing-surface px-6 py-3 text-sm font-semibold text-landing-ink transition hover:border-landing-accent/50 hover:bg-landing-accent-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-landing-accent focus-visible:ring-offset-2 focus-visible:ring-offset-landing-bg';

const Home = () => {
  const navigate = useNavigate();
  const [term, setTerm] = useState('');
  const [goalId, setGoalId] = useState(goals[0].id);
  const activeGoal = goals.find((goal) => goal.id === goalId) || goals[0];
  const ActiveGoalIcon = activeGoal.icon;

  const handleSearch = (event) => {
    event.preventDefault();
    const query = term.trim();
    navigate(query ? `/skills?q=${encodeURIComponent(query)}` : '/skills');
  };

  return (
    <div className="bg-landing-bg text-landing-ink">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-48 h-[36rem] bg-[radial-gradient(60%_60%_at_50%_40%,hsl(var(--landing-accent)/0.16),transparent_70%)]"
        />

        <div className="relative mx-auto max-w-6xl px-5 pb-16 pt-12 sm:px-6 sm:pt-16 lg:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
            <div className="text-center lg:text-left">
              <Reveal>
                <span className="inline-flex items-center gap-2 rounded-full border border-landing-line bg-landing-surface px-4 py-1.5 text-sm text-landing-muted">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-landing-accent opacity-60 motion-reduce:animate-none" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-landing-accent" />
                  </span>
                  Friendly Gurus near you, online and in person
                </span>
              </Reveal>

              <Reveal delay={0.05}>
                <h1 className="mt-6 font-serif text-[2.5rem] leading-[1.05] tracking-[-0.02em] sm:text-6xl lg:text-[4.25rem]">
                  Learn from a Guru who{' '}
                  <span className="relative inline-block text-landing-accent">
                    feels like a friend
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 120 12"
                      preserveAspectRatio="none"
                      className="absolute -bottom-1 left-0 h-2.5 w-full text-landing-accent/50"
                    >
                      <path
                        d="M2 8c24-5 62-6 116-2"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                    </svg>
                  </span>
                  .
                </h1>
              </Reveal>

              <Reveal delay={0.12}>
                <p className="mx-auto mt-6 max-w-xl text-pretty text-lg leading-relaxed text-landing-muted lg:mx-0">
                  Skillsathi is a warm, simple place to find a tutor for guitar,
                  yoga, coding, cooking, or anything you want to learn. Search,
                  say hello, book a session, and grow at your own pace.
                </p>
              </Reveal>

              <Reveal delay={0.18}>
                <form
                  onSubmit={handleSearch}
                  className="mx-auto mt-8 flex max-w-xl items-center gap-2 rounded-full border border-landing-line bg-landing-surface p-2 pl-5 shadow-[0_18px_40px_-28px_rgba(33,26,18,0.45)] lg:mx-0"
                >
                  <Search className="h-5 w-5 shrink-0 text-landing-muted" />
                  <input
                    type="search"
                    value={term}
                    onChange={(event) => setTerm(event.target.value)}
                    placeholder="What would you like to learn?"
                    aria-label="Search for a skill"
                    className="min-w-0 flex-1 bg-transparent py-2.5 text-base text-landing-ink outline-none placeholder:text-landing-muted/70"
                  />
                  <button type="submit" className={`${primaryButton} shrink-0 px-4 py-2.5 sm:px-5`}>
                    <span className="hidden sm:inline">Find a Guru</span>
                    <span className="sm:hidden">Find</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              </Reveal>

              <Reveal delay={0.22}>
                <div className="mx-auto mt-4 flex max-w-xl flex-wrap items-center justify-center gap-2 lg:mx-0 lg:justify-start">
                  <span className="text-xs font-medium uppercase tracking-wide text-landing-muted">
                    Popular:
                  </span>
                  {popularSearches.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => navigate(`/skills?q=${encodeURIComponent(item)}`)}
                      className="rounded-full border border-landing-line bg-landing-surface px-3 py-1.5 text-xs font-medium text-landing-muted transition hover:border-landing-accent/50 hover:text-landing-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-landing-accent focus-visible:ring-offset-2 focus-visible:ring-offset-landing-bg"
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </Reveal>

              <Reveal delay={0.26}>
                <div className="mx-auto mt-7 flex max-w-xl flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-landing-muted lg:mx-0 lg:justify-start">
                  <span className="inline-flex items-center gap-1.5">
                    <BadgeCheck className="h-4 w-4 text-landing-accent" />
                    Rated by learners
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-landing-accent" />
                    Local or online
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Wallet className="h-4 w-4 text-landing-accent" />
                    Clear prices
                  </span>
                </div>
              </Reveal>
            </div>

            <Reveal delay={0.1} className="relative">
              <div className="relative overflow-hidden rounded-[2rem] border border-landing-line shadow-[0_30px_60px_-35px_rgba(33,26,18,0.55)]">
                <img
                  src={heroImage}
                  alt="A learner practising pottery with two friendly Gurus, with a laptop open beside them"
                  className="h-[280px] w-full object-cover sm:h-[360px] lg:h-[460px]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 p-5 sm:flex-row sm:items-end sm:justify-between sm:p-6">
                  <p className="max-w-xs font-serif text-lg leading-snug text-white sm:text-xl">
                    Learn from people who live what they teach.
                  </p>
                  <Link
                    to="/skills"
                    className="inline-flex w-fit items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-sm font-semibold text-[#211a12] backdrop-blur transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                  >
                    Explore skills
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              <div className="absolute -left-2 top-5 hidden items-center gap-3 rounded-2xl border border-landing-line bg-landing-surface/95 px-4 py-3 shadow-[0_18px_40px_-22px_rgba(33,26,18,0.5)] backdrop-blur sm:flex lg:-left-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-landing-accent-soft text-landing-accent">
                  <Music className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <div>
                  <p className="text-sm font-semibold text-landing-ink">Guitar with Aarav</p>
                  <p className="flex items-center gap-1 text-xs text-landing-muted">
                    <Star className="h-3.5 w-3.5 fill-landing-accent text-landing-accent" />
                    5.0 · from NRS 450 / session
                  </p>
                </div>
              </div>

              <div className="absolute -right-2 bottom-24 hidden items-center gap-3 rounded-2xl border border-landing-line bg-landing-surface/95 px-4 py-3 shadow-[0_18px_40px_-22px_rgba(33,26,18,0.5)] backdrop-blur sm:flex lg:-right-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-landing-accent-soft text-landing-accent">
                  <Lightbulb className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <div>
                  <p className="text-sm font-semibold text-landing-ink">Your first step</p>
                  <p className="text-xs text-landing-muted">Search a skill, then book a time</p>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Skill ticker */}
      <section
        aria-hidden="true"
        className="overflow-hidden border-y border-white/10 bg-[#1d1712] py-4 text-[#f4ecdf]"
      >
        <div className="flex w-max animate-marquee motion-reduce:animate-none">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex items-center">
              {tickerSkills.map((skill) => (
                <span
                  key={`${copy}-${skill}`}
                  className="flex items-center gap-6 whitespace-nowrap px-6 font-serif text-lg sm:text-xl"
                >
                  {skill}
                  <span className="text-[#c05621]">✦</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* Guided start */}
      <section className="border-b border-landing-line bg-landing-surface">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-20">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="inline-flex items-center gap-2 rounded-full border border-landing-line bg-landing-bg px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wide text-landing-accent">
              <Compass className="h-4 w-4" />
              Start here
            </p>
            <h2 className="mt-4 font-serif text-3xl leading-[1.1] tracking-[-0.01em] sm:text-4xl">
              Not sure where to begin? Pick your path.
            </h2>
            <p className="mt-3 text-landing-muted">
              Tell us what you want to do. We will point you to the right next step.
            </p>
          </Reveal>

          <Reveal delay={0.08} className="mx-auto mt-9 max-w-4xl">
            <div className="grid gap-3 sm:grid-cols-3" role="tablist" aria-label="Choose your goal">
              {goals.map((goal) => {
                const Icon = goal.icon;
                const isActive = goal.id === goalId;
                return (
                  <button
                    key={goal.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setGoalId(goal.id)}
                    className={`flex items-center gap-3 rounded-2xl border px-4 py-4 text-left text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-landing-accent focus-visible:ring-offset-2 focus-visible:ring-offset-landing-surface ${
                      isActive
                        ? 'border-landing-accent bg-landing-bg text-landing-ink shadow-[0_18px_35px_-25px_rgba(33,26,18,0.55)]'
                        : 'border-landing-line bg-landing-bg/60 text-landing-muted hover:border-landing-accent/40 hover:text-landing-ink'
                    }`}
                  >
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                        isActive ? 'bg-landing-accent text-white' : 'bg-landing-accent-soft text-landing-accent'
                      }`}
                    >
                      <Icon className="h-5 w-5" strokeWidth={1.75} />
                    </span>
                    {goal.label}
                  </button>
                );
              })}
            </div>

            <div
              role="tabpanel"
              className="mt-4 flex flex-col gap-5 rounded-[1.75rem] border border-landing-line bg-landing-bg p-6 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:p-7"
            >
              <div className="flex items-start gap-4">
                <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full bg-landing-accent-soft text-landing-accent sm:flex">
                  <ActiveGoalIcon className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <div>
                  <p className="text-base leading-relaxed text-landing-ink">{activeGoal.helper}</p>
                  <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-landing-muted">
                    <Check className="h-3.5 w-3.5 text-landing-accent" />
                    {activeGoal.note}
                  </p>
                </div>
              </div>
              <Link to={activeGoal.to} className={`${primaryButton} w-full shrink-0 sm:w-auto`}>
                {activeGoal.cta}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Categories */}
      <section className="border-b border-landing-line">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <Reveal>
              <h2 className="font-serif text-3xl tracking-[-0.01em] sm:text-4xl">
                Pick a subject to start.
              </h2>
              <p className="mt-3 text-landing-muted">
                Tap any subject to see Gurus and sessions near you.
              </p>
            </Reveal>
            <Reveal delay={0.05}>
              <Link
                to="/skills"
                className="inline-flex items-center gap-2 text-sm font-semibold text-landing-accent transition hover:gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-landing-accent focus-visible:ring-offset-2 focus-visible:ring-offset-landing-bg"
              >
                See everything
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Reveal>
          </div>

          <div className="mt-9 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {categories.map((category, index) => {
              const Icon = category.icon;
              return (
                <Reveal key={category.name} delay={index * 0.04}>
                  <Link
                    to={`/skills?q=${encodeURIComponent(category.query)}`}
                    className="group flex h-full min-h-[9.5rem] flex-col justify-between gap-4 rounded-2xl border border-landing-line bg-landing-surface p-5 transition hover:-translate-y-1 hover:border-landing-accent/50 hover:shadow-[0_18px_35px_-25px_rgba(33,26,18,0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-landing-accent focus-visible:ring-offset-2 focus-visible:ring-offset-landing-bg"
                  >
                    <Icon className="h-6 w-6 text-landing-accent" strokeWidth={1.75} />
                    <span>
                      <span className="flex items-center justify-between gap-2 font-medium leading-tight">
                        {category.name}
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-landing-muted transition group-hover:text-landing-accent" />
                      </span>
                      <span className="mt-1 block text-xs leading-snug text-landing-muted">
                        {category.blurb}
                      </span>
                    </span>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="scroll-mt-24 border-b border-landing-line">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-6 sm:py-24">
          <Reveal className="max-w-2xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-landing-line bg-landing-surface px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wide text-landing-accent">
              <BookOpen className="h-4 w-4" />
              Full guidance
            </p>
            <h2 className="mt-4 font-serif text-3xl leading-[1.1] tracking-[-0.01em] sm:text-5xl">
              Four simple steps from curious to capable.
            </h2>
            <p className="mt-4 text-lg text-landing-muted">
              Each step tells you exactly what to do. No guesswork, no confusing menus.
            </p>
          </Reveal>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => {
              const Icon = step.icon;
              return (
                <Reveal key={step.title} delay={index * 0.07}>
                  <div className="flex h-full flex-col rounded-[1.5rem] border border-landing-line bg-landing-surface p-6">
                    <div className="flex items-center justify-between">
                      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-landing-accent-soft text-landing-accent">
                        <Icon className="h-5 w-5" strokeWidth={1.75} />
                      </span>
                      <span className="font-serif text-3xl text-landing-accent/40">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                    </div>
                    <h3 className="mt-5 text-lg font-semibold">{step.title}</h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-landing-muted">
                      {step.description}
                    </p>
                    <p className="mt-4 flex items-start gap-2 rounded-xl bg-landing-bg px-3 py-2.5 text-xs leading-relaxed text-landing-muted">
                      <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-landing-accent" />
                      {step.tip}
                    </p>
                  </div>
                </Reveal>
              );
            })}
          </div>

          <Reveal delay={0.1} className="mt-10">
            <div className="flex flex-col gap-4 rounded-[1.5rem] border border-landing-line bg-landing-surface p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
              <div className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-landing-accent-soft text-landing-accent">
                  <HelpCircle className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <div>
                  <p className="font-semibold">New here? Try this first.</p>
                  <p className="mt-1 text-sm leading-relaxed text-landing-muted">
                    Search one skill you like, open one Guru profile, and check their reviews.
                    That small step makes the first booking easy.
                  </p>
                </div>
              </div>
              <Link to="/skills" className={`${secondaryButton} w-full shrink-0 sm:w-auto`}>
                Try a search
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Friendly benefits */}
      <section className="border-b border-landing-line bg-landing-surface">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 sm:px-6 sm:py-24 lg:grid-cols-[0.9fr_1.1fr]">
          <Reveal className="self-start lg:sticky lg:top-24">
            <p className="font-serif text-2xl italic text-landing-accent">Why learners stay</p>
            <h2 className="mt-4 font-serif text-3xl leading-[1.08] tracking-[-0.01em] sm:text-5xl">
              Learning should feel warm, clear, and human.
            </h2>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-landing-muted">
              No endless feeds and no faceless courses. Just local people who are good at
              something and glad to teach it.
            </p>
            <Link
              to="/skills"
              className="mt-7 inline-flex items-center gap-2 font-semibold text-landing-accent underline decoration-landing-accent/30 decoration-2 underline-offset-4 transition hover:decoration-landing-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-landing-accent focus-visible:ring-offset-2 focus-visible:ring-offset-landing-surface"
            >
              Browse all skills
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </Reveal>

          <div className="grid gap-4 sm:grid-cols-2">
            {benefits.map((benefit, index) => {
              const Icon = benefit.icon;
              return (
                <Reveal key={benefit.title} delay={index * 0.06}>
                  <div className="flex h-full flex-col rounded-[1.5rem] border border-landing-line bg-landing-bg p-6">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-landing-accent-soft text-landing-accent">
                      <Icon className="h-5 w-5" strokeWidth={1.75} />
                    </span>
                    <h3 className="mt-4 text-lg font-semibold">{benefit.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-landing-muted">
                      {benefit.description}
                    </p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* For gurus */}
      <section className="bg-[#16352a] text-[#f4ecdf]">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <Reveal>
            <p className="inline-flex items-center gap-2 font-serif text-xl italic text-[#e8a15f]">
              <UserRound className="h-5 w-5" />
              Teach what you know
            </p>
            <h2 className="mt-4 font-serif text-3xl leading-[1.05] sm:text-5xl lg:text-6xl">
              You already know something worth teaching.
            </h2>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-[#cfd8d0]">
              Join as a Guru, set your own rate, and share your craft with learners in your
              neighbourhood. We guide you through listing your first skill.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/signup"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#e8a15f] px-6 py-3 text-sm font-semibold text-[#16352a] transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e8a15f] focus-visible:ring-offset-2 focus-visible:ring-offset-[#16352a]"
              >
                Become a Guru
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/pricing"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-white/25 px-6 py-3 text-sm font-semibold text-[#f4ecdf] transition hover:border-white/50 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e8a15f] focus-visible:ring-offset-2 focus-visible:ring-offset-[#16352a]"
              >
                See Guru plans
              </Link>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <ul>
              {guruBenefits.map((benefit) => (
                <li
                  key={benefit}
                  className="flex items-center gap-3 border-b border-white/10 py-3.5 first:border-t"
                >
                  <Check className="h-4 w-4 shrink-0 text-[#e8a15f]" />
                  <span className="text-[#e9e4d8]">{benefit}</span>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </section>

      {/* Help & FAQ */}
      <section id="faq" className="scroll-mt-24 border-b border-landing-line">
        <div className="mx-auto max-w-3xl px-5 py-16 sm:px-6 sm:py-24">
          <Reveal className="text-center">
            <p className="inline-flex items-center gap-2 rounded-full border border-landing-line bg-landing-surface px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wide text-landing-accent">
              <HelpCircle className="h-4 w-4" />
              Friendly help
            </p>
            <h2 className="mt-4 font-serif text-3xl leading-[1.1] tracking-[-0.01em] sm:text-5xl">
              Questions? We have simple answers.
            </h2>
            <p className="mt-4 text-landing-muted">
              Everything you need to know before your first session.
            </p>
          </Reveal>

          <div className="mt-10 space-y-3">
            {faqs.map((faq, index) => (
              <Reveal key={faq.q} delay={index * 0.04}>
                <details className="group rounded-2xl border border-landing-line bg-landing-surface px-5 py-1 open:border-landing-accent/40">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-left text-base font-semibold text-landing-ink [&::-webkit-details-marker]:hidden">
                    {faq.q}
                    <span
                      aria-hidden="true"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-landing-accent-soft text-landing-accent transition group-open:rotate-45"
                    >
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <path d="M8 3v10M3 8h10" />
                      </svg>
                    </span>
                  </summary>
                  <p className="pb-4 pr-8 text-sm leading-relaxed text-landing-muted">{faq.a}</p>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Final call to action */}
      <section>
        <div className="mx-auto max-w-4xl px-5 py-20 text-center sm:px-6 sm:py-24">
          <Reveal>
            <h2 className="font-serif text-3xl leading-[1.05] tracking-[-0.01em] sm:text-5xl lg:text-6xl">
              Your next skill is closer than you think.
            </h2>
            <p className="mt-5 text-lg text-landing-muted">
              Join Skillsathi and learn from someone just around the corner.
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to="/signup" className={primaryButton}>
                Create your free account
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/skills" className={secondaryButton}>
                Explore skills
              </Link>
            </div>
            <p className="mt-5 text-sm text-landing-muted">
              Free to join · Start on the Starter plan · Upgrade anytime
            </p>
          </Reveal>
        </div>
      </section>
    </div>
  );
};

export default Home;
