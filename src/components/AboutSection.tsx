import { ArrowRight } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { Reveal } from './MotionPrimitives';

interface AudienceEditorialRow {
  heading: string;
  description: string;
  services: string;
}

const AUDIENCE_ROWS: AudienceEditorialRow[] = [
  {
    heading: 'STUDENTS & ENGINEERS',
    description:
      'From classroom concepts to working prototypes and structured technical documentation.',
    services: 'PROJECTS · PROTOTYPES · DOCUMENTATION',
  },
  {
    heading: 'STARTUP FOUNDERS & INVENTORS',
    description:
      'Evaluate ideas, explore technical feasibility, develop early solutions and support intellectual property protection.',
    services: 'FEASIBILITY · PROTOTYPING · IP SUPPORT',
  },
  {
    heading: 'GROWING BUSINESSES & BRANDS',
    description:
      'Build professional websites, strengthen brand presence and create meaningful digital marketing experiences.',
    services: 'WEB DEVELOPMENT · BRANDING · DIGITAL GROWTH',
  },
];

const EXPO_OUT = [0.16, 1, 0.3, 1] as const;

function AudienceGeometry({ index, active }: { index: number; active: boolean }) {
  const strokeMain = active ? '#C45308' : 'rgba(0,0,0,0.35)';
  const strokeSub = active ? 'rgba(196,83,8,0.45)' : 'rgba(0,0,0,0.14)';

  if (index === 0) {
    return (
      <svg viewBox="0 0 28 28" className="h-4 w-4 shrink-0" aria-hidden="true">
        <rect x="3" y="3" width="22" height="22" fill="none" stroke={strokeSub} strokeWidth="1.2" />
        <line x1="3" y1="14" x2="25" y2="14" stroke={strokeMain} strokeWidth="1.5" />
        <line x1="14" y1="3" x2="14" y2="25" stroke={strokeMain} strokeWidth="1.5" />
      </svg>
    );
  }

  if (index === 1) {
    return (
      <svg viewBox="0 0 28 28" className="h-4 w-4 shrink-0" aria-hidden="true">
        <rect x="4" y="4" width="20" height="20" fill="none" stroke={strokeSub} strokeWidth="1.2" />
        <rect x="9" y="9" width="10" height="10" fill="none" stroke={strokeMain} strokeWidth="1.5" />
        <line x1="14" y1="2" x2="14" y2="9" stroke={strokeMain} strokeWidth="1.2" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 28 28" className="h-4 w-4 shrink-0" aria-hidden="true">
      <line x1="3" y1="7" x2="25" y2="7" stroke={strokeSub} strokeWidth="1.2" />
      <line x1="3" y1="14" x2="25" y2="14" stroke={strokeMain} strokeWidth="1.5" />
      <line x1="3" y1="21" x2="19" y2="21" stroke={strokeMain} strokeWidth="1.5" />
    </svg>
  );
}

export function AboutSection() {
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);
  const prefersReducedMotion = useReducedMotion();

  return (
    <section id="about" className="border-b border-[#B4B4B4]/50 bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Balanced Left-and-Right Editorial Composition */}
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:items-center lg:gap-16">
          {/* Left Column: Editorial Introduction */}
          <Reveal direction="left" className="lg:col-span-5">
            <p className="font-mono-tech text-xs font-medium tracking-[0.2em] text-[#707070]">
              ABOUT DRAFTLINE
            </p>

            <h2 className="mt-4 font-display text-3xl font-bold leading-[1.14] tracking-tight text-black sm:text-4xl [text-wrap:balance]">
              One place to build, protect, and launch.
            </h2>

            <motion.div
              initial={prefersReducedMotion ? false : { scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.5, delay: 0.08, ease: EXPO_OUT }}
              className="mt-5 h-[2px] w-14 origin-left bg-[#C45308]"
              aria-hidden="true"
            />

            <p className="mt-5 text-base leading-relaxed text-[#555555]">
              From working prototypes and technical documentation to intellectual property support and digital experiences, we help turn ideas into practical outcomes.
            </p>

            <p className="mt-6 border-t border-black/10 pt-5 text-xs leading-relaxed text-[#707070]">
              IP note: we handle patent, trademark, and copyright filing support. Official approval depends on statutory examination, and legal representation is handled only through qualified professionals.
            </p>

            <div className="mt-5">
              <a
                href="#services"
                className="group inline-flex min-h-[44px] items-center gap-2.5 border-b border-black/25 pb-1 text-sm font-semibold tracking-wide text-black transition-colors duration-200 hover:border-[#C45308] hover:text-[#C45308]"
              >
                <span>Explore Our Capabilities</span>
                <ArrowRight
                  className="h-4 w-4 text-[#C45308] transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </a>
            </div>
          </Reveal>

          {/* Right Column: Three Cleanly Aligned Editorial Audience Rows */}
          <div className="border-b border-black/12 lg:col-span-7">
            {AUDIENCE_ROWS.map((row, idx) => {
              const isHovered = hoveredRow === idx;

              return (
                <motion.article
                  key={row.heading}
                  onMouseEnter={() => setHoveredRow(idx)}
                  onMouseLeave={() => setHoveredRow(null)}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{
                    duration: 0.45,
                    delay: prefersReducedMotion ? 0 : idx * 0.08,
                    ease: EXPO_OUT,
                  }}
                  className={`relative border-t border-black/12 py-7 transition-colors duration-200 sm:py-8 ${
                    isHovered ? 'bg-[#FAFAFA]' : 'bg-white'
                  }`}
                >
                  {/* Animated Burnt Orange Top Indicator Hairline */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] origin-left bg-[#C45308] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      isHovered ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />

                  <div className="grid grid-cols-1 items-start gap-4 px-2 sm:grid-cols-12 sm:gap-8 sm:px-3">
                    <div className="sm:col-span-5">
                      <div className="flex items-center gap-2.5">
                        <AudienceGeometry index={idx} active={isHovered} />
                        <h3 className="font-display text-sm font-bold tracking-tight text-black sm:text-base">
                          {row.heading}
                        </h3>
                      </div>
                      <p className="font-mono-tech mt-2 text-[11px] font-medium tracking-[0.12em] text-[#C45308]">
                        {row.services}
                      </p>
                    </div>

                    <p className="text-sm leading-relaxed text-[#555555] sm:col-span-7">
                      {row.description}
                    </p>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
