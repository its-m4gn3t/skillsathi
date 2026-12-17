import React from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, HeartHandshake } from 'lucide-react';

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-landing-line bg-landing-surface text-landing-muted">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr] lg:px-8">
        <div className="space-y-4">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <img
              src="/icons/icon-192.png"
              alt=""
              className="h-9 w-9 rounded-xl border border-landing-line object-cover"
            />
            <span className="font-display text-xl font-semibold tracking-tight text-landing-ink">
              Skillsathi
            </span>
          </Link>
          <p className="max-w-sm text-sm leading-relaxed">
            Learn locally. Teach proudly. A warm, hyperlocal circle where Shishyas find
            trusted Gurus and Gurus share the crafts they love.
          </p>
          <div className="flex flex-wrap gap-2 text-xs font-medium">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-landing-line bg-landing-bg px-3 py-1.5 text-landing-ink">
              <GraduationCap className="h-3.5 w-3.5 text-landing-accent" aria-hidden="true" />
              Local Gurus
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-landing-line bg-landing-bg px-3 py-1.5 text-landing-ink">
              <HeartHandshake className="h-3.5 w-3.5 text-landing-accent" aria-hidden="true" />
              Fair calls &amp; sessions
            </span>
          </div>
        </div>

        <div>
          <h3 className="font-display text-base font-semibold text-landing-ink">Explore</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link to="/skills" className="transition-colors hover:text-landing-accent">
                Find a Guru
              </Link>
            </li>
            <li>
              <Link to="/pricing" className="transition-colors hover:text-landing-accent">
                Plans &amp; pricing
              </Link>
            </li>
            <li>
              <Link to="/signup" className="transition-colors hover:text-landing-accent">
                Become a Guru
              </Link>
            </li>
            <li>
              <a href="/#how-it-works" className="transition-colors hover:text-landing-accent">
                How it works
              </a>
            </li>
            <li>
              <a href="/#faq" className="transition-colors hover:text-landing-accent">
                Help &amp; FAQ
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-base font-semibold text-landing-ink">Account</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <Link to="/login" className="transition-colors hover:text-landing-accent">
                Log in
              </Link>
            </li>
            <li>
              <Link to="/signup" className="transition-colors hover:text-landing-accent">
                Create account
              </Link>
            </li>
            <li>
              <Link to="/dashboard" className="transition-colors hover:text-landing-accent">
                My sessions
              </Link>
            </li>
            <li>
              <Link to="/wallet" className="transition-colors hover:text-landing-accent">
                Points wallet
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-landing-line">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-landing-muted sm:flex-row sm:px-6 lg:px-8">
          <p>© {year} Skillsathi. All rights reserved.</p>
          <p>Learn locally. Teach proudly.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
