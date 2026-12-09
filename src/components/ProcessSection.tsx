import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import docTeamImg from '../assets/images/real_service_documentation_1796380063818.jpg';
import feasibilityTeamImg from '../assets/images/real_service_feasibility_1796380064185.jpg';
import ipTeamImg from '../assets/images/indian_team_project_1796379586990.jpg';
import marketingTeamImg from '../assets/images/real_service_marketing_1796380065237.jpg';
import prototypingTeamImg from '../assets/images/real_indian_team_one_1796379745641.jpg';
import webDevTeamImg from '../assets/images/real_indian_team_two_1796379746657.jpg';

interface WorkflowStep {
  title: string;
  summary: string;
}

const STEPS: WorkflowStep[] = [
  {
    title: 'Define',
    summary: 'Share your goal, deadline, and exact technical needs.',
  },
  {
    title: 'Plan',
    summary: 'We lock the architecture, parts, and delivery timeline.',
  },
  {
    title: 'Build',
    summary: 'We engineer, test, and document every detail cleanly.',
  },
  {
    title: 'Deliver',
    summary: 'Get your working build, source files, and clear walkthrough.',
  },
];

const TEAM_BACKGROUND_SCENES = [
  {
    id: 'prototyping',
    src: prototypingTeamImg,
    alt: 'Indian corporate engineering team collaborating around hardware prototypes and circuit schematics',
    initial: { scale: 1.02, x: '-1%', y: '0%' },
    animate: { scale: 1.07, x: '1%', y: '-0.8%' },
  },
  {
    id: 'documentation',
    src: docTeamImg,
    alt: 'Indian corporate technical documentation team reviewing printed IEEE reports and engineering slides',
    initial: { scale: 1.06, x: '1%', y: '-0.6%' },
    animate: { scale: 1.02, x: '-1%', y: '0.6%' },
  },
  {
    id: 'feasibility',
    src: feasibilityTeamImg,
    alt: 'Indian corporate strategy team analyzing market feasibility charts and SWOT roadmap in glass boardroom',
    initial: { scale: 1.02, x: '-0.8%', y: '0.5%' },
    animate: { scale: 1.07, x: '0.8%', y: '-0.6%' },
  },
  {
    id: 'ip-support',
    src: ipTeamImg,
    alt: 'Indian corporate patent and IP team reviewing technical drawings, CAD schematics, and specifications',
    initial: { scale: 1.06, x: '0.8%', y: '-0.5%' },
    animate: { scale: 1.02, x: '-0.8%', y: '0.5%' },
  },
  {
    id: 'web-dev',
    src: webDevTeamImg,
    alt: 'Indian corporate software engineers collaborating on website architecture and code on dual monitors',
    initial: { scale: 1.02, x: '-1%', y: '0%' },
    animate: { scale: 1.07, x: '1%', y: '-0.6%' },
  },
  {
    id: 'digital-marketing',
    src: marketingTeamImg,
    alt: 'Indian corporate digital marketing and creative team planning social media campaigns and brand shoots',
    initial: { scale: 1.06, x: '1%', y: '-0.5%' },
    animate: { scale: 1.02, x: '-1%', y: '0.6%' },
  },
] as const;

const EXPO_OUT = [0.16, 1, 0.3, 1] as const;
const CYCLE_MS = 3400;

export function ProcessSection() {
  const [activeStep, setActiveStep] = useState(0);
  const [sceneIndex, setSceneIndex] = useState(0);
  const [inView, setInView] = useState(false);
  const [userLocked, setUserLocked] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!inView || userLocked || isHovered || prefersReducedMotion) return;

    const timer = window.setInterval(() => {
      setActiveStep((prev) => (prev + 1) % STEPS.length);
    }, CYCLE_MS);

    return () => window.clearInterval(timer);
  }, [inView, userLocked, isHovered, prefersReducedMotion]);

  useEffect(() => {
    if (prefersReducedMotion || !inView) return;
    const timer = window.setInterval(() => {
      setSceneIndex((prev) => (prev + 1) % TEAM_BACKGROUND_SCENES.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [prefersReducedMotion, inView]);

  const progressScale = (activeStep + 1) / STEPS.length;

  return (
    <section
      ref={sectionRef}
      id="process"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative flex flex-col overflow-hidden border-b border-[#B4B4B4]/60 bg-[#080808] pb-8 pt-0 sm:min-h-[90svh] sm:justify-end sm:pb-12 sm:pt-24 lg:min-h-[100svh]"
    >
      <div className="relative z-10 order-2 mx-auto w-full max-w-6xl px-4 pt-4 sm:order-none sm:px-6 sm:pt-0 lg:px-8">
        <h2 className="sr-only">How it works</h2>

        {/* Continuous Progress Track */}
        <div className="h-[2px] w-full overflow-hidden bg-white/20" aria-hidden="true">
          <motion.div
            className="h-full w-full origin-left bg-[#C45308]"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: inView ? progressScale : 0 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { type: 'spring', stiffness: 260, damping: 28 }
            }
          />
        </div>

        {/* 4-Step Kinetic Architectural Grid */}
        <div className="grid grid-cols-1 gap-px border border-t-0 border-white/20 bg-white/15 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, idx) => {
            const isActive = idx === activeStep;
            const isAutoCycling = inView && !userLocked && !isHovered && !prefersReducedMotion;

            return (
              <motion.button
                key={step.title}
                type="button"
                onClick={() => {
                  setActiveStep(idx);
                  setUserLocked(true);
                }}
                onMouseEnter={() => setActiveStep(idx)}
                onFocus={() => {
                  setActiveStep(idx);
                  setIsHovered(true);
                }}
                onBlur={() => setIsHovered(false)}
                aria-current={isActive ? 'step' : undefined}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{
                  duration: 0.45,
                  delay: prefersReducedMotion ? 0 : idx * 0.08,
                  ease: EXPO_OUT,
                }}
                className="group relative flex min-h-[112px] w-full flex-col justify-center overflow-hidden bg-white/90 p-4 text-left backdrop-blur-xs focus-visible:z-20 sm:min-h-[140px] sm:p-6"
              >
                {/* Gliding Obsidian Active Surface */}
                {isActive && (
                  <motion.div
                    layoutId="process-card-spotlight"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 320, damping: 32 }
                    }
                    className="pointer-events-none absolute inset-0 bg-[#080808]/95"
                    aria-hidden="true"
                  >
                    <span className="absolute inset-x-0 top-0 h-[2px] bg-[#C45308]" />
                  </motion.div>
                )}

                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-3">
                    <h3
                      className={`font-display text-xl font-bold tracking-tight transition-colors duration-200 ${
                        isActive ? 'text-white' : 'text-black'
                      }`}
                    >
                      {step.title}
                    </h3>
                  </div>

                  <p
                    className={`mt-3 text-sm leading-relaxed transition-colors duration-200 ${
                      isActive ? 'text-[#D4D4D4]' : 'text-[#444444]'
                    }`}
                  >
                    {step.summary}
                  </p>
                </div>

                {/* Subtle Cadence Line on Active Stage */}
                {isActive && (
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[2px] bg-white/10"
                    aria-hidden="true"
                  >
                    <motion.div
                      key={`${activeStep}-${isAutoCycling ? 'auto' : 'hold'}`}
                      className="h-full w-full origin-left bg-[#C45308]"
                      initial={{ scaleX: isAutoCycling ? 0 : 1 }}
                      animate={{ scaleX: 1 }}
                      transition={
                        isAutoCycling
                          ? { duration: CYCLE_MS / 1000, ease: 'linear' }
                          : { duration: 0.2 }
                      }
                    />
                  </div>
                )}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Realistic Service-Synced Indian Corporate Team Background Scene */}
      <div
        aria-hidden="true"
        className="pointer-events-none relative order-1 aspect-[16/10] min-h-[230px] w-full overflow-hidden select-none sm:absolute sm:inset-0 sm:z-0 sm:order-none sm:aspect-auto sm:min-h-0"
      >
        <AnimatePresence initial={false}>
          {TEAM_BACKGROUND_SCENES.map((scene, idx) =>
            idx === sceneIndex ? (
              <motion.div
                key={scene.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.4, ease: 'easeInOut' }}
                className="absolute inset-0"
              >
                <motion.img
                  src={scene.src}
                  alt={scene.alt}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  initial={prefersReducedMotion ? { scale: 1.02 } : scene.initial}
                  animate={prefersReducedMotion ? { scale: 1.02 } : scene.animate}
                  transition={
                    prefersReducedMotion
                      ? undefined
                      : {
                          duration: 7,
                          ease: 'easeInOut',
                        }
                  }
                  className="h-full w-full object-cover object-center opacity-100 sm:opacity-90"
                />
              </motion.div>
            ) : null,
          )}
        </AnimatePresence>

        {/* Subtle directional scrim keeping mobile scene crystal clear and grounding desktop lower card bar */}
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#080808]/45 sm:from-[#080808]/20 sm:via-[#080808]/20 sm:to-[#080808]/88" />
      </div>
    </section>
  );
}
