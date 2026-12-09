import { ArrowUp } from 'lucide-react';
import { SERVICES, SITE_META, type ServiceId } from '../data/siteContent';

interface FooterProps {
  onSelectService?: (serviceId: ServiceId) => void;
}

const SECTION_LINKS = [
  { href: '#process', label: 'How It Works' },
  { href: '#services', label: 'Services' },
  { href: '#about', label: 'About' },
  { href: '#contact', label: 'Contact' },
];

export function Footer({ onSelectService }: FooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="relative overflow-hidden bg-[#050506] text-white [background-image:linear-gradient(to_right,rgba(255,255,255,0.045)_1px,transparent_1px),linear-gradient(to_bottom,transparent_47px,rgba(255,255,255,0.045)_47px)] [background-size:48px_48px]">
      <div className="relative z-10 mx-auto max-w-[1200px] px-4 pt-6 pb-12 sm:px-6 sm:pt-8 sm:pb-14 lg:px-8">
        {/* Top Closing Statement & Primary Action */}
        <div className="flex flex-col justify-between gap-6 border-b border-white/12 pb-10 md:flex-row md:items-end">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl [text-wrap:balance]">
              Ready to move from idea to working deliverable?
            </h2>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <a
              href="#top"
              aria-label="Back to top"
              className="inline-flex min-h-[44px] items-center gap-1.5 border border-[#E15F09] bg-[#E15F09] px-4 py-2.5 text-xs font-semibold text-white transition-colors duration-150 hover:border-[#C45308] hover:bg-[#C45308] whitespace-nowrap"
            >
              Top
              <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Structured Multi-Column Directory */}
        <div className="grid grid-cols-1 gap-10 border-b border-white/12 py-12 lg:grid-cols-12 lg:gap-8">
          {/* Brand Summary */}
          <div className="lg:col-span-4">
            <a
              href="#top"
              className="font-display inline-block text-xl font-bold tracking-tight text-white transition-colors hover:text-[#EFA573]"
            >
              {SITE_META.brandName}
            </a>
            <div className="mt-3 h-[2px] w-8 bg-[#C45308]" aria-hidden="true" />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-[#B4B4B4]">
              Practical execution for students, innovators, and businesses building prototypes, intellectual property, and digital presence.
            </p>
          </div>

          {/* Interactive Service Directory */}
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold tracking-wider text-white">
              Services
            </p>
            <ul className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2">
              {SERVICES.map((service) => (
                <li key={service.id}>
                  <a
                    href="#services"
                    onClick={() => onSelectService?.(service.id)}
                    className="inline-block text-sm text-[#B4B4B4] transition-colors duration-150 hover:text-[#EFA573]"
                  >
                    {service.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Section Links */}
          <div className="lg:col-span-3 lg:justify-self-end">
            <p className="text-xs font-semibold tracking-wider text-white">
              Sections
            </p>
            <nav aria-label="Footer navigation" className="mt-4 flex flex-col gap-2.5">
              {SECTION_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="w-fit text-sm text-[#B4B4B4] transition-colors duration-150 hover:text-white"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          </div>
        </div>

        {/* Quiet Legal & Copyright Colophon */}
        <div className="flex flex-col justify-between gap-3 pt-6 text-xs text-[#707070] sm:flex-row sm:items-center">
          <p>&copy; {year} {SITE_META.brandName}. All rights reserved.</p>
          <p>
            IP filing support does not guarantee statutory approval or replace qualified legal counsel.
          </p>
        </div>
      </div>

      {/* Matching textured black micro-dot grain & soft lower ambient vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(rgba(255,255,255,0.065)_1px,transparent_1px)] [background-size:20px_20px] opacity-65"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_bottom_left,rgba(196,83,8,0.1),transparent_52%)]"
      />
    </footer>
  );
}
