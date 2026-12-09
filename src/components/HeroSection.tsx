import { ArrowRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { SERVICES, type ServiceId } from '../data/siteContent';
import { HeroSchematic } from './ServiceVisuals';

interface HeroSectionProps {
  onJumpToService: (serviceId: ServiceId) => void;
}

const EXPO_OUT = [0.16, 1, 0.3, 1] as const;

export function HeroSection({ onJumpToService }: HeroSectionProps) {
  const [activeStage, setActiveStage] = useState(0);
  const currentService = SERVICES[activeStage] ?? SERVICES[0];

  return (
    <section
      id="top"
      className="relative overflow-hidden border-b border-white/12 bg-[#080808] bg-engineering-grid text-white"
    >
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <div className="grid grid-cols-1 items-center gap-9 lg:grid-cols-12 lg:gap-10">
          {/* Primary Statement */}
          <div className="lg:col-span-6">
            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.06, ease: EXPO_OUT }}
              className="font-display font-bold tracking-tight text-white [text-wrap:balance]"
              style={{ fontSize: 'clamp(1.85rem, 4.2vw, 3.5rem)', lineHeight: 1.12 }}
            >
              Build projects, protect ideas, and launch your online presence.
            </motion.h1>

            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.5, delay: 0.16, ease: EXPO_OUT }}
              className="mt-5 h-[2px] w-16 origin-left bg-[#C45308]"
              aria-hidden="true"
            />

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.14, ease: EXPO_OUT }}
              className="mt-5 max-w-xl text-base leading-relaxed text-[#B4B4B4] sm:text-lg"
            >
              One practical partner for custom prototypes, technical documentation, market feasibility, patent and trademark filings, websites, and creator-led digital marketing.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.22, ease: EXPO_OUT }}
              className="mt-8 flex flex-wrap items-center gap-4"
            >
              <motion.a
                href="#contact"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.15 }}
                className="inline-flex min-h-[44px] items-center gap-2 bg-[#C45308] px-6 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#E15F09] whitespace-nowrap shrink-0"
              >
                Discuss Your Idea
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </motion.a>
              <motion.a
                href="#services"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.15 }}
                className="inline-flex min-h-[44px] items-center border border-white/25 px-6 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:border-white hover:bg-white/5 whitespace-nowrap shrink-0"
              >
                Explore Services
              </motion.a>
            </motion.div>
          </div>

          {/* Hand-Coded Interactive Vector Schematic */}
          <motion.div
            initial={{ opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.55, delay: 0.12, ease: EXPO_OUT }}
            className="lg:col-span-6"
          >
            <HeroSchematic activeStage={activeStage} onSelectStage={setActiveStage} />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border border-white/10 bg-[#111113] px-4 py-3 sm:gap-4">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentService.id}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.18, ease: EXPO_OUT }}
                  className="min-w-0"
                >
                  <p className="font-display text-sm font-semibold text-white">
                    {currentService.title}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-[#B4B4B4]">
                    {currentService.audience}
                  </p>
                </motion.div>
              </AnimatePresence>

              <a
                href="#services"
                onClick={() => onJumpToService(currentService.id)}
                className="shrink-0 whitespace-nowrap text-xs font-semibold text-[#EFA573] transition-colors hover:text-white"
              >
                View details &rarr;
              </a>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
