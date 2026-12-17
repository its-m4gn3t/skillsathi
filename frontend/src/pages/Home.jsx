import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion as Motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Check,
  ChefHat,
  Code2,
  Flower2,
  Languages,
  MapPin,
  Music,
  Palette,
  Search,
  Star,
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

const Stamp = ({ className = '' }) => (
  <div
    aria-hidden="true"
    className={`pointer-events-none flex items-center justify-center rounded-full border border-landing-line bg-landing-surface shadow-[0_18px_40px_-24px_rgba(33,26,18,0.5)] ${className}`}
  >
    <svg
      viewBox="0 0 100 100"
      className="h-full w-full animate-[spin_28s_linear_infinite] p-1.5 motion-reduce:animate-none"
    >
      <defs>
        <path
          id="landing-stamp-path"
          d="M50,50 m-36,0 a36,36 0 1,1 72,0 a36,36 0 1,1 -72,0"
        />
      </defs>
      <text
        className="fill-landing-muted font-semibold"
        style={{ fontSize: 8.2, letterSpacing: '0.2em' }}
      >
        <textPath href="#landing-stamp-path">
          LEARN · TEACH · GROW · SKILLSATHI ·
        </textPath>
      </text>
    </svg>
    <Star className="absolute h-5 w-5 text-landing-accent" strokeWidth={1.5} />
  </div>
);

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

const features = [
  {
    title: 'Gurus you can trust',
    description:
      'Every profile carries real ratings and reviews from learners in your area, so you know who you are learning from.',
  },
  {
    title: 'In person, or from home',
    description:
      'Meet at a neighbourhood studio, a quiet café, or online. Pick the format that fits your week.',
  },
  {
    title: 'Skills for real life',
    description:
      'From pottery and tabla to spoken English and web development — learn something you will actually use.',
  },
];

const categories = [
  { name: 'Pottery', query: 'Pottery', icon: Palette },
  { name: 'Music', query: 'Music', icon: Music },
  { name: 'Yoga', query: 'Yoga', icon: Flower2 },
  { name: 'Cooking', query: 'Cooking', icon: ChefHat },
  { name: 'Web & Code', query: 'Web', icon: Code2 },
  { name: 'Languages', query: 'English', icon: Languages },
];

const steps = [
  {
    title: 'Find your person',
    description:
      'Search by skill or browse gurus nearby. Read reviews from learners who have been there before.',
  },
  {
    title: 'Book a session',
    description:
      'Choose a time and a format that works for you. Rates are upfront, so there are no surprises.',
  },
  {
    title: 'Learn and grow',
    description:
      'Meet up, get hands-on, and leave a review to help the next curious learner.',
  },
];

const guruBenefits = [
  'Set your own hourly rate',
  'Teach online or in your neighbourhood',
  'Chat with learners before you commit',
  'Get paid through the platform',
];

const primaryButton =
  'inline-flex items-center justify-center gap-2 rounded-full bg-landing-accent px-6 py-3 text-sm font-semibold text-white transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-landing-accent focus-visible:ring-offset-2 focus-visible:ring-offset-landing-bg';

const secondaryButton =
  'inline-flex items-center justify-center gap-2 rounded-full border border-landing-line px-6 py-3 text-sm font-semibold text-landing-ink transition hover:border-landing-ink/40 hover:bg-landing-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-landing-accent focus-visible:ring-offset-2 focus-visible:ring-offset-landing-bg';

const Home = () => {
  const navigate = useNavigate();
  const [term, setTerm] = useState('');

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

        <div className="relative mx-auto max-w-6xl px-6 pb-16 pt-14 sm:pt-20 lg:pt-24">
          <div className="mx-auto max-w-4xl text-center">
            <Reveal>
              <span className="inline-flex items-center gap-2 rounded-full border border-landing-line bg-landing-surface px-4 py-1.5 text-sm text-landing-muted">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-landing-accent opacity-60 motion-reduce:animate-none" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-landing-accent" />
                </span>
                A hyperlocal skill exchange
              </span>
            </Reveal>

            <Reveal delay={0.05}>
              <h1 className="mt-7 font-serif text-[2.75rem] leading-[1.03] tracking-[-0.02em] sm:text-6xl lg:text-[5rem]">
                Every neighbourhood
                <br className="hidden sm:block" /> has a{' '}
                <span className="relative inline-block text-landing-accent">
                  guru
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
              <p className="mx-auto mt-6 max-w-3xl text-pretty text-lg leading-relaxed text-landing-muted sm:text-xl">
                Skillsathi connects you with verified teachers nearby — for
                pottery, guitar, yoga, coding and everything in between. In
                person, or from home.
              </p>
            </Reveal>

            <Reveal delay={0.18}>
              <form
                onSubmit={handleSearch}
                className="mx-auto mt-9 flex max-w-xl items-center gap-2 rounded-full border border-landing-line bg-landing-surface p-2 pl-5 shadow-[0_18px_40px_-28px_rgba(33,26,18,0.45)]"
              >
                <Search className="h-5 w-5 shrink-0 text-landing-muted" />
                <input
                  type="search"
                  value={term}
                  onChange={(event) => setTerm(event.target.value)}
                  placeholder="What do you want to learn?"
                  aria-label="Search for a skill"
                  className="min-w-0 flex-1 bg-transparent py-2.5 text-base text-landing-ink outline-none placeholder:text-landing-muted/70"
                />
                <button type="submit" className={`${primaryButton} shrink-0 px-5 py-2.5`}>
                  Find a guru
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            </Reveal>

            <Reveal delay={0.24}>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-landing-muted">
                <span className="inline-flex items-center gap-1.5">
                  <BadgeCheck className="h-4 w-4 text-landing-accent" />
                  Verified gurus
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-landing-accent" />
                  Local or online
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Wallet className="h-4 w-4 text-landing-accent" />
                  Transparent rates
                </span>
              </div>
            </Reveal>
          </div>

          <Reveal delay={0.1} className="relative mt-14">
            <div className="relative overflow-hidden rounded-[2rem] border border-landing-line">
              <img
                src={heroImage}
                alt="A learner practising pottery with two gurus, with a laptop open beside them"
                className="h-[300px] w-full object-cover sm:h-[420px] lg:h-[520px]"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent"
              />
              <div className="absolute inset-x-0 bottom-0 flex flex-col gap-4 p-5 sm:flex-row sm:items-end sm:justify-between sm:p-7">
                <p className="max-w-sm font-serif text-xl leading-snug text-white sm:text-2xl">
                  Learn from people who live what they teach.
                </p>
                <Link
                  to="/skills"
                  className="inline-flex w-fit items-center gap-2 rounded-full bg-white/90 px-5 py-2.5 text-sm font-semibold text-[#211a12] backdrop-blur transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  Explore skills
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
            <Stamp className="absolute -top-7 right-6 h-24 w-24 sm:-top-9 sm:right-10 sm:h-28 sm:w-28" />
          </Reveal>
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

      {/* Why Skillsathi */}
      <section>
        <div className="mx-auto grid max-w-6xl gap-14 px-6 py-20 sm:py-28 lg:grid-cols-[0.9fr_1.1fr]">
          <Reveal className="self-start lg:sticky lg:top-24">
            <p className="font-serif text-2xl italic text-landing-accent">
              Why Skillsathi
            </p>
            <h2 className="mt-4 font-serif text-4xl leading-[1.08] tracking-[-0.01em] sm:text-5xl">
              Learning that feels local, not algorithmic.
            </h2>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-landing-muted">
              No endless feeds, no faceless courses. Just real people nearby
              who are good at something — and happy to teach it.
            </p>
            <Link
              to="/skills"
              className="mt-8 inline-flex items-center gap-2 font-semibold text-landing-accent underline decoration-landing-accent/30 decoration-2 underline-offset-4 transition hover:decoration-landing-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-landing-accent focus-visible:ring-offset-2 focus-visible:ring-offset-landing-bg"
            >
              Browse all skills
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </Reveal>

          <div className="border-y border-landing-line">
            {features.map((feature, index) => (
              <Reveal key={feature.title} delay={index * 0.08}>
                <div
                  className={`grid grid-cols-[auto_1fr] gap-5 py-7 sm:gap-8 sm:py-8 ${
                    index > 0 ? 'border-t border-landing-line' : ''
                  }`}
                >
                  <span className="font-serif text-2xl text-landing-accent/70 sm:text-3xl">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <h3 className="text-xl font-semibold sm:text-2xl">
                      {feature.title}
                    </h3>
                    <p className="mt-2 leading-relaxed text-landing-muted">
                      {feature.description}
                    </p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="border-t border-landing-line">
        <div className="mx-auto max-w-6xl px-6 py-20 sm:py-24">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <Reveal>
              <h2 className="font-serif text-4xl tracking-[-0.01em] sm:text-5xl">
                Find your next skill.
              </h2>
              <p className="mt-3 text-landing-muted">
                Start with something that catches your eye.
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

          <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {categories.map((category, index) => {
              const Icon = category.icon;
              return (
                <Reveal key={category.name} delay={index * 0.04}>
                  <Link
                    to={`/skills?q=${encodeURIComponent(category.query)}`}
                    className="group flex h-full min-h-[9.5rem] flex-col justify-between rounded-2xl border border-landing-line bg-landing-surface p-5 transition hover:-translate-y-1 hover:border-landing-accent/50 hover:shadow-[0_18px_35px_-25px_rgba(33,26,18,0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-landing-accent focus-visible:ring-offset-2 focus-visible:ring-offset-landing-bg"
                  >
                    <Icon
                      className="h-6 w-6 text-landing-accent"
                      strokeWidth={1.75}
                    />
                    <span className="flex items-end justify-between gap-2">
                      <span className="font-medium leading-tight">
                        {category.name}
                      </span>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-landing-muted transition group-hover:text-landing-accent" />
                    </span>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-t border-landing-line bg-landing-surface">
        <div className="mx-auto max-w-6xl px-6 py-20 sm:py-24">
          <Reveal className="max-w-2xl">
            <h2 className="font-serif text-4xl leading-[1.08] tracking-[-0.01em] sm:text-5xl">
              From curious to capable in three steps.
            </h2>
          </Reveal>

          <div className="mt-12 grid gap-10 sm:grid-cols-3 sm:gap-8">
            {steps.map((step, index) => (
              <Reveal key={step.title} delay={index * 0.08}>
                <div className="relative">
                  <span className="font-serif text-5xl text-landing-accent/30">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <h3 className="mt-4 text-xl font-semibold">{step.title}</h3>
                  <p className="mt-2 leading-relaxed text-landing-muted">
                    {step.description}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* For gurus */}
      <section className="bg-[#16352a] text-[#f4ecdf]">
        <div className="mx-auto grid max-w-6xl gap-12 px-6 py-20 sm:py-24 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <Reveal>
            <p className="font-serif text-xl italic text-[#e8a15f]">
              Teach what you know
            </p>
            <h2 className="mt-4 font-serif text-4xl leading-[1.05] sm:text-5xl lg:text-6xl">
              You already know something worth teaching.
            </h2>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-[#cfd8d0]">
              Join as a Guru, set your own rate, and share your craft with
              learners in your neighbourhood.
            </p>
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
            <Link
              to="/signup"
              className="mt-8 inline-flex items-center justify-center gap-2 rounded-full bg-[#e8a15f] px-6 py-3 text-sm font-semibold text-[#16352a] transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e8a15f] focus-visible:ring-offset-2 focus-visible:ring-offset-[#16352a]"
            >
              Become a guru
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Reveal>
        </div>
      </section>

      {/* Final call to action */}
      <section>
        <div className="mx-auto max-w-4xl px-6 py-24 text-center">
          <Reveal>
            <h2 className="font-serif text-4xl leading-[1.05] tracking-[-0.01em] sm:text-5xl lg:text-6xl">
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
          </Reveal>
        </div>
      </section>
    </div>
  );
};

export default Home;
