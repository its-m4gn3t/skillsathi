import React, { useState } from 'react';
import { Facebook, Twitter, Instagram, Linkedin } from 'lucide-react';
import { Button } from '@/components/ui/Button';

const Footer = () => {
  const [email, setEmail] = useState('');

  const handleSubscribe = () => {
    if (!email) return;
    // Add your subscription logic here
    alert(`Subscribed with ${email}`);
    setEmail('');
  };

  return (
    <footer className="border-t border-landing-line bg-landing-surface py-10 text-landing-muted">
      <div className="container flex flex-col gap-10 md:flex-row md:justify-between md:items-start">
        {/* Logo and Description */}
        <div className="flex flex-col items-center md:items-start gap-4">
          <div className="flex items-center gap-2">
            <img src="/logo1.png" alt="Skillsathi logo" className="h-8 w-8 rounded-md" />
            <span className="font-serif text-lg font-semibold text-landing-ink">Skillsathi</span>
          </div>
          <p className="text-center md:text-left text-sm leading-relaxed">
             © {new Date().getFullYear()} Skillsathi. All rights reserved.
          </p>

          {/* Social Icons */}
          <div className="flex gap-4 mt-2">
            {[Facebook, Twitter, Instagram, Linkedin].map((Icon, idx) => (
              <Button
                key={idx}
                variant="ghost"
                size="icon"
                className="hover:bg-landing-accent-soft hover:text-landing-accent hover:scale-110 transition-transform duration-300"
              >
                <Icon className="h-5 w-5" />
              </Button>
            ))}
          </div>
        </div>

        {/* Quick Links */}
        <div className="flex flex-col gap-4 items-center md:items-start">
          <h3 className="font-semibold text-base mb-2 text-landing-ink">Quick Links</h3>
          <ul className="flex flex-col gap-2 text-sm">
            <li>
              <a
                href="/about"
                className="hover:text-landing-accent hover:translate-x-1 transition-all duration-300"
              >
                About
              </a>
            </li>
            <li>
              <a
                href="/contact"
                className="hover:text-landing-accent hover:translate-x-1 transition-all duration-300"
              >
                Contact
              </a>
            </li>
            <li>
              <a
                href="/terms"
                className="hover:text-landing-accent hover:translate-x-1 transition-all duration-300"
              >
                Terms & Conditions
              </a>
            </li>
            <li>
              <a
                href="/privacy"
                className="hover:text-landing-accent hover:translate-x-1 transition-all duration-300"
              >
                Privacy Policy
              </a>
            </li>
          </ul>
        </div>

        {/* Newsletter */}
        <div className="flex flex-col gap-3 items-center md:items-start">
          <h3 className="font-semibold text-base text-landing-ink">Subscribe to Newsletter</h3>
          <div className="flex w-full max-w-sm gap-2">
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-md border border-landing-line bg-landing-bg px-3 py-2 text-sm text-landing-ink placeholder:text-landing-muted/70 focus:border-landing-accent focus:ring-1 focus:ring-landing-accent outline-none transition-all duration-300"
            />
            <Button
              onClick={handleSubscribe}
              className="bg-landing-accent text-white hover:bg-landing-accent/90"
            >
              Subscribe
            </Button>
          </div>
        </div>
      </div>

      {/* Bottom */}
      <div className="mt-10 border-t border-landing-line pt-4 text-center text-xs text-landing-muted">
        Made with ❤️ by Team Magnet
      </div>
    </footer>
  );
};

export default Footer;
