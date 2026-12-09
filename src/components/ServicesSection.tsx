import { ArrowUpRight } from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react';
import type { KeyboardEvent, MouseEvent } from 'react';
import { SERVICES, type ServiceId } from '../data/siteContent';
import { Reveal } from './MotionPrimitives';
import { ServiceDiagram } from './ServiceVisuals';

interface ServicesSectionProps {
  activeServiceId: ServiceId;
  onChangeActiveService: (serviceId: ServiceId) => void;
  onSelectServiceForEnquiry: (serviceFormValue: string) => void;
}

const EXPO_OUT = [0.16, 1, 0.3, 1] as const;

export function ServicesSection({
  activeServiceId,
  onChangeActiveService,
  onSelectServiceForEnquiry,
}: ServicesSectionProps) {
  const selectedIndex = Math.max(
    0,
    SERVICES.findIndex((s) => s.id === activeServiceId),
  );
  const selected = SERVICES[selectedIndex] ?? SERVICES[0];
  const prefersReducedMotion = useReducedMotion();

  const pointerX = useMotionValue(320);
  const pointerY = useMotionValue(220);
  const spotX = useSpring(pointerX, { stiffness: 260, damping: 32, mass: 0.6 });
  const spotY = useSpring(pointerY, { stiffness: 260, damping: 32, mass: 0.6 });
  const spotOpacity = useMotionValue(0);
  const smoothSpotOpacity = useSpring(spotOpacity, { stiffness: 220, damping: 28 });

  const spotlightBg = useMotionTemplate`radial-gradient(420px circle at ${spotX}px ${spotY}px, rgba(196, 83, 8, 0.13), transparent 72%)`;

  function handleStagePointerMove(event: MouseEvent<HTMLDivElement>) {
    if (prefersReducedMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    pointerX.set(event.clientX - rect.left);
    pointerY.set(event.clientY - rect.top);
    spotOpacity.set(1);
  }

  function handleStagePointerLeave() {
    spotOpacity.set(0);
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const delta = event.key === 'ArrowRight' ? 1 : -1;
    const nextIdx = (index + delta + SERVICES.length) % SERVICES.length;
    onChangeActiveService(SERVICES[nextIdx].id);
  }

  return (
    <section
      id="services"
      className="relative overflow-hidden border-b border-[#B4B4B4]/50 bg-white bg-drafting-dots py-14 sm:py-16 lg:py-20"
    >
      {/* Soft radial paper vignette so drafting texture stays subtle around edges */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.92)_42%,rgba(255,255,255,0.48)_100%)]"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col items-center justify-center pb-5 text-center">
            <h2 className="font-display text-xl font-bold tracking-tight text-black sm:text-2xl [text-wrap:balance]">
              Built for innovators turning ideas into reality
            </h2>
            <motion.div
              aria-hidden="true"
              initial={prefersReducedMotion ? false : { scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.6, delay: 0.1, ease: EXPO_OUT }}
              className="mt-3.5 h-[2px] w-12 origin-center bg-[#C45308]"
            />
          </div>
        </Reveal>

        {/* Architectural Shared-Layout Tab Rail */}
        <div
          role="tablist"
          aria-label="Service disciplines"
          className="mt-2 flex items-center gap-1 overflow-x-auto border-y border-black/12 bg-white/85 px-1 py-1.5 backdrop-blur-xs [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {SERVICES.map((service, idx) => {
            const isSelected = service.id === selected.id;
            return (
              <button
                key={service.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onChangeActiveService(service.id)}
                onKeyDown={(event) => handleTabKeyDown(event, idx)}
                className={`relative shrink-0 cursor-pointer whitespace-nowrap px-3.5 py-2 text-xs font-semibold tracking-wide transition-colors duration-150 ${
                  isSelected ? 'text-black' : 'text-[#686868] hover:text-black'
                }`}
              >
                {isSelected && (
                  <motion.span
                    layoutId="service-tab-backdrop"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 380, damping: 32 }
                    }
                    className="pointer-events-none absolute inset-0 bg-black/[0.045]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{service.title}</span>
                {isSelected && (
                  <motion.span
                    layoutId="service-tab-indicator"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 420, damping: 34 }
                    }
                    className="absolute bottom-0 left-0 right-0 z-10 h-[2px] bg-[#C45308]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Monolith Showcase Stage (Left = Schematic, Right = Content) */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.14 }}
          transition={{ duration: 0.55, ease: EXPO_OUT }}
          onMouseMove={handleStagePointerMove}
          onMouseLeave={handleStagePointerLeave}
          className="relative mt-5 overflow-hidden border border-black bg-[#080808] text-white shadow-[0_28px_72px_-28px_rgba(0,0,0,0.42)] ring-1 ring-inset ring-white/[0.08]"
        >
          {/* Optical cursor spotlight across obsidian stage */}
          {!prefersReducedMotion && (
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10"
              style={{
                background: spotlightBg,
                opacity: smoothSpotOpacity,
              }}
            />
          )}

          {/* Precision geometric corner reticles (pure vector framing, zero text) */}
          <span aria-hidden="true" className="pointer-events-none absolute left-2.5 top-2.5 z-20 h-2.5 w-2.5 border-l border-t border-white/25" />
          <span aria-hidden="true" className="pointer-events-none absolute right-2.5 top-2.5 z-20 h-2.5 w-2.5 border-r border-t border-white/25" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-2.5 left-2.5 z-20 h-2.5 w-2.5 border-b border-l border-white/25" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-2.5 right-2.5 z-20 h-2.5 w-2.5 border-b border-r border-white/25" />

          <AnimatePresence mode="wait">
            <motion.div
              key={selected.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: 0.26, ease: EXPO_OUT }}
              className="relative z-10 grid min-h-[380px] grid-cols-1 items-stretch lg:min-h-[520px] lg:grid-cols-12"
            >
              {/* Left: Live Animated Schematic */}
              <div className="relative flex flex-col justify-center overflow-hidden border-b border-white/10 bg-[#0A0A0C] bg-engineering-grid p-6 sm:p-8 lg:col-span-6 lg:border-b-0 lg:border-r lg:p-10">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_45%,rgba(8,8,8,0.75)_100%)]"
                />
                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.34, ease: EXPO_OUT }}
                  className="relative z-10 w-full"
                >
                  <ServiceDiagram serviceId={selected.id} />
                </motion.div>
              </div>

              {/* Right: Staggered Deliverables & Action */}
              <div className="flex flex-col justify-between p-5 sm:p-8 lg:col-span-6 lg:p-12">
                <div>
                  <motion.h3
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, ease: EXPO_OUT }}
                    className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl"
                  >
                    {selected.title}
                  </motion.h3>

                  <motion.div
                    aria-hidden="true"
                    initial={prefersReducedMotion ? false : { scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.42, delay: 0.06, ease: EXPO_OUT }}
                    className="mt-4 h-[2px] w-12 origin-left bg-[#C45308]"
                  />

                  <motion.p
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.05, ease: EXPO_OUT }}
                    className="mt-4 text-base leading-relaxed text-[#E8E6E6]"
                  >
                    {selected.summary}
                  </motion.p>

                  <ul className="mt-7 space-y-3.5 border-t border-white/12 pt-6">
                    {selected.deliverables.map((item, idx) => (
                      <motion.li
                        key={item}
                        initial={prefersReducedMotion ? false : { opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.3, delay: 0.07 + idx * 0.06, ease: EXPO_OUT }}
                        className="group/item flex items-start gap-3 text-sm leading-relaxed text-[#B4B4B4] transition-colors duration-150 hover:text-white sm:text-base"
                      >
                        <span
                          className="mt-2.5 h-1.5 w-1.5 shrink-0 bg-[#C45308] transition-all duration-150 group-hover/item:scale-125 group-hover/item:bg-[#EFA573]"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </motion.li>
                    ))}
                  </ul>

                  {selected.disclaimer && (
                    <motion.p
                      initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.28, delay: 0.2, ease: EXPO_OUT }}
                      className="mt-6 border border-white/15 bg-[#141416]/90 p-4 text-xs leading-relaxed text-[#EFA573]"
                    >
                      {selected.disclaimer}
                    </motion.p>
                  )}
                </div>

                <div className="mt-9">
                  <motion.a
                    href="#contact"
                    whileHover={prefersReducedMotion ? undefined : { y: -1 }}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
                    transition={{ duration: 0.16, ease: EXPO_OUT }}
                    onClick={() => onSelectServiceForEnquiry(selected.formValue)}
                    className="group/cta relative inline-flex min-h-[46px] w-full items-center justify-center gap-2 overflow-hidden bg-[#C45308] px-5 py-3 text-center text-sm font-semibold leading-snug text-white transition-colors duration-150 hover:bg-[#E15F09] sm:w-auto sm:px-6"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 transition-all duration-500 group-hover/cta:left-[120%] group-hover/cta:opacity-100"
                    />
                    <span className="relative z-10">Request Support for {selected.title}</span>
                    <ArrowUpRight
                      className="relative z-10 h-4 w-4 transition-transform duration-200 group-hover/cta:translate-x-0.5 group-hover/cta:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </motion.a>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
}
