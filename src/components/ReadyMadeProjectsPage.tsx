import { ArrowLeft, ArrowUpRight, Check, Search, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  READY_MADE_PROJECTS,
  READY_PROJECT_DISCIPLINES,
  READY_PROJECT_LEVELS,
  type ReadyMadeProject,
  type ReadyProjectDiscipline,
  type ReadyProjectLevel,
} from '../data/readyMadeProjects';

interface ReadyMadeProjectsPageProps {
  isOpen: boolean;
  initialLevel?: string;
  selectedProjectId?: string;
  onClose: () => void;
  onSelectProject: (project: ReadyMadeProject) => void;
}

function mapInitialLevel(raw?: string): ReadyProjectLevel | 'All' {
  if (raw === 'School') return 'School (1–12)';
  if (raw === 'Diploma') return 'Diploma';
  if (raw === 'B.E. / B.Tech') return 'B.E. / B.Tech';
  return 'All';
}

const EXPO_EASE = [0.22, 1, 0.36, 1] as const;

interface ProjectCardProps {
  project: ReadyMadeProject;
  isSelected: boolean;
  isDuplicate?: boolean;
  floatDuration: number;
  floatDelay: number;
  prefersReducedMotion: boolean | null;
  onSelect: (project: ReadyMadeProject) => void;
}

function ProjectCard({
  project,
  isSelected,
  isDuplicate = false,
  floatDuration,
  floatDelay,
  prefersReducedMotion,
  onSelect,
}: ProjectCardProps) {
  return (
    <motion.article
      animate={prefersReducedMotion ? undefined : { y: [0, -8, 0] }}
      transition={
        prefersReducedMotion
          ? undefined
          : {
              duration: floatDuration,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: floatDelay,
            }
      }
      whileHover={
        prefersReducedMotion
          ? undefined
          : {
              y: -14,
              scale: 1.022,
              transition: { duration: 0.24, ease: EXPO_EASE },
            }
      }
      className={`group relative flex h-full min-h-[245px] flex-col justify-between overflow-hidden border bg-white/95 p-4 backdrop-blur-md transition-[border-color,box-shadow] duration-300 sm:min-h-[268px] sm:p-5 ${
        isSelected
          ? 'border-[#E15F09] ring-2 ring-[#E15F09] shadow-[0_28px_58px_-12px_rgba(225,95,9,0.48),0_12px_28px_-8px_rgba(255,255,255,0.32)]'
          : 'border-white/85 shadow-[0_26px_52px_-14px_rgba(2,12,27,0.55),0_8px_24px_-6px_rgba(186,230,253,0.28)] hover:border-sky-200 hover:shadow-[0_34px_64px_-14px_rgba(2,12,27,0.68),0_12px_30px_-6px_rgba(186,230,253,0.45)]'
      }`}
    >
      {/* Top optical highlight bar that shifts to copper-orange on hover or selection */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-[3px] origin-left transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isSelected
            ? 'scale-x-100 bg-gradient-to-r from-[#C45308] via-[#E15F09] to-amber-400'
            : 'scale-x-0 bg-gradient-to-r from-[#E15F09] via-amber-400 to-sky-400 group-hover:scale-x-100'
        }`}
      />

      {/* Specular diagonal light sweep across card surface on hover */}
      {!prefersReducedMotion && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-y-10 -left-1/2 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-sky-100/55 to-transparent opacity-0 transition-all duration-700 ease-out group-hover:translate-x-[420%] group-hover:opacity-100"
        />
      )}

      <div className="relative z-10">
        <p className="font-mono-tech text-[11px] font-medium tracking-wide text-[#C45308]">
          {project.level} · {project.discipline}
        </p>

        <h2 className="font-display mt-1.5 text-base font-bold leading-snug text-black transition-colors duration-200 group-hover:text-[#0B1622]">
          {project.title}
        </h2>

        <p className="mt-2.5 text-xs leading-relaxed text-[#52525B]">
          {project.summary}
        </p>

        <p className="font-mono-tech mt-3.5 text-[11px] text-[#71717A]">
          {project.stack.join(' · ')}
        </p>
      </div>

      <div className="relative z-10 mt-5 flex items-center justify-between gap-3 border-t border-black/10 pt-4">
        <div>
          <span className="font-mono-tech block text-base font-bold tabular-nums text-black">
            ₹{project.priceInr.toLocaleString('en-IN')}
          </span>
        </div>

        <motion.button
          type="button"
          tabIndex={isDuplicate ? -1 : undefined}
          onClick={() => onSelect(project)}
          whileHover={prefersReducedMotion ? undefined : { scale: 1.03 }}
          whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
          transition={{ duration: 0.16, ease: EXPO_EASE }}
          className={`group/btn inline-flex min-h-[38px] cursor-pointer touch-manipulation items-center justify-center gap-1.5 border px-4 py-2 text-xs font-semibold transition-colors duration-200 ${
            isSelected
              ? 'border-[#C45308] bg-[#C45308] text-white shadow-[0_4px_14px_rgba(196,83,8,0.35)] hover:border-[#E15F09] hover:bg-[#E15F09]'
              : 'border-black/20 bg-white text-black hover:border-[#E15F09] hover:bg-[#C45308] hover:text-white'
          }`}
        >
          {isSelected ? (
            <motion.span
              initial={prefersReducedMotion ? false : { scale: 0.5, rotate: -15 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 420, damping: 22 }}
              className="inline-flex items-center"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            </motion.span>
          ) : null}
          <span>{isSelected ? 'Selected' : 'Select Project'}</span>
          {!isSelected && (
            <ArrowUpRight
              className="h-3.5 w-3.5 transition-transform duration-200 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5"
              aria-hidden="true"
            />
          )}
        </motion.button>
      </div>
    </motion.article>
  );
}

export function ReadyMadeProjectsPage({
  isOpen,
  initialLevel,
  selectedProjectId,
  onClose,
  onSelectProject,
}: ReadyMadeProjectsPageProps) {
  const [activeLevel, setActiveLevel] = useState<ReadyProjectLevel | 'All'>('All');
  const [activeDiscipline, setActiveDiscipline] = useState<ReadyProjectDiscipline | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 639px)').matches : false,
  );
  const prefersReducedMotion = useReducedMotion();
  const railRef = useRef<HTMLDivElement | null>(null);
  const isPausedRef = useRef(false);
  const virtualScrollRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia('(max-width: 639px)');
    const syncViewport = () => setIsMobileViewport(mql.matches);
    syncViewport();
    mql.addEventListener('change', syncViewport);
    return () => mql.removeEventListener('change', syncViewport);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setActiveLevel(mapInitialLevel(initialLevel));
    setActiveDiscipline('All');
    setSearchQuery('');
  }, [isOpen, initialLevel]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return READY_MADE_PROJECTS.filter((project) => {
      if (activeLevel !== 'All' && project.level !== activeLevel) return false;
      if (activeDiscipline !== 'All' && project.discipline !== activeDiscipline) return false;
      if (!q) return true;
      return (
        project.title.toLowerCase().includes(q) ||
        project.summary.toLowerCase().includes(q) ||
        project.discipline.toLowerCase().includes(q) ||
        project.stack.some((item) => item.toLowerCase().includes(q))
      );
    });
  }, [activeLevel, activeDiscipline, searchQuery]);

  useEffect(() => {
    const rail = railRef.current;
    virtualScrollRef.current = null;
    if (rail) {
      if (isMobileViewport) {
        rail.scrollLeft = 0;
        rail.scrollTop = 0;
      } else {
        rail.scrollTop = 0;
      }
    }
    if (!isOpen || prefersReducedMotion || filteredProjects.length <= 1 || !rail) return;

    let rafId = 0;
    let lastTime = performance.now();
    const SPEED_PX_PER_SEC = isMobileViewport ? 42 : 48;

    const step = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      if (isMobileViewport) {
        const halfHeight = rail.scrollHeight / 2;
        if (halfHeight > 0 && rail.scrollHeight > rail.clientHeight) {
          if (virtualScrollRef.current === null) {
            virtualScrollRef.current = 0;
            rail.scrollTop = 0;
          }

          if (!isPausedRef.current && !document.hidden) {
            let next = virtualScrollRef.current + SPEED_PX_PER_SEC * dt;
            if (next >= halfHeight) {
              next -= halfHeight;
            }
            virtualScrollRef.current = next;
            rail.scrollTop = next;
          }
        }
      } else {
        const halfWidth = rail.scrollWidth / 2;
        if (halfWidth > 0 && rail.scrollWidth > rail.clientWidth) {
          if (virtualScrollRef.current === null) {
            virtualScrollRef.current = halfWidth;
            rail.scrollLeft = halfWidth;
          }

          if (!isPausedRef.current && !document.hidden) {
            let next = virtualScrollRef.current - SPEED_PX_PER_SEC * dt;
            if (next <= 0) {
              next += halfWidth;
            }
            virtualScrollRef.current = next;
            rail.scrollLeft = next;
          }
        }
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [isOpen, filteredProjects, prefersReducedMotion, isMobileViewport]);

  if (!isOpen) {
    return null;
  }

  const stageMode =
    filteredProjects.length === 0
      ? 'empty'
      : filteredProjects.length === 1
        ? 'single'
        : 'marquee';

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ready-made-page-title"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.28, ease: EXPO_EASE }}
      className="fixed inset-0 z-50 overflow-y-auto bg-[#07131e]/34 text-white backdrop-blur-[12px]"
    >
      <header className="sticky top-0 z-20 overflow-hidden border-b border-[#B84A06] bg-[#E15F09] shadow-[0_10px_32px_rgba(0,0,0,0.3)]">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, ease: EXPO_EASE }}
          className="relative mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 bg-[#E15F09] px-4 py-3.5 sm:px-6 lg:px-8"
        >
          {/* Ambient optical sheen drifting across the header bar */}
          {!prefersReducedMotion && (
            <motion.span
              aria-hidden="true"
              initial={{ x: '-110%' }}
              animate={{ x: ['-110%', '220%'] }}
              transition={{
                duration: 4.5,
                repeat: Infinity,
                repeatDelay: 4.5,
                ease: 'easeInOut',
              }}
              className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/15 to-transparent"
            />
          )}

          <div className="relative z-10 flex items-center gap-4">
            <motion.button
              type="button"
              onClick={onClose}
              whileHover={prefersReducedMotion ? undefined : { scale: 1.02 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
              transition={{ duration: 0.15, ease: EXPO_EASE }}
              className="group inline-flex cursor-pointer touch-manipulation items-center gap-2 border border-white/35 bg-black/20 px-3.5 py-2 text-xs font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] transition-colors duration-150 hover:border-white hover:bg-black/35"
            >
              <ArrowLeft
                className="h-3.5 w-3.5 text-white transition-transform duration-200 group-hover:-translate-x-0.5"
                aria-hidden="true"
              />
              <span>Back</span>
            </motion.button>

            <div className="relative">
              <h1
                id="ready-made-page-title"
                className="font-display text-lg font-bold tracking-tight text-white sm:text-xl"
              >
                Ready-Made Projects
              </h1>
              <motion.span
                aria-hidden="true"
                initial={prefersReducedMotion ? false : { scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.55, delay: 0.14, ease: EXPO_EASE }}
                className="mt-0.5 block h-[2px] w-12 origin-left bg-white/65"
              />
            </div>
          </div>

          <div className="relative z-10 w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/80"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search projects..."
              aria-label="Search ready-made projects"
              className="h-[38px] w-full border border-white/35 bg-black/20 pl-9 pr-8 text-xs text-white placeholder:text-white/75 transition-all duration-200 focus:border-white focus:bg-black/32 focus:shadow-[0_0_0_3px_rgba(255,255,255,0.16)] focus:outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            <AnimatePresence>
              {searchQuery && (
                <motion.button
                  type="button"
                  aria-label="Clear search"
                  initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.7 }}
                  transition={{ duration: 0.15 }}
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-sm p-0.5 text-white/80 transition-colors hover:bg-white/15 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </header>

      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 20, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.42, ease: EXPO_EASE }}
        className="relative z-10 mx-auto flex min-h-[calc(100dvh-70px)] max-w-6xl flex-col justify-between px-4 py-6 sm:px-6 lg:px-8"
      >
        {/* Split, Clear Level & Domain Filters with Shared-Layout Spring Glides */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, delay: 0.06, ease: EXPO_EASE }}
            className="rounded-lg border border-white/22 bg-white/[0.07] px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.24),0_12px_30px_-14px_rgba(0,0,0,0.45)] backdrop-blur-xl lg:col-span-5"
          >
            <span className="block text-xs font-semibold tracking-wide text-white/90">
              Education Level
            </span>
            <div className="mt-2 flex flex-nowrap items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible sm:pb-0">
              {(['All', ...READY_PROJECT_LEVELS] as const).map((level) => {
                const isActive = activeLevel === level;
                return (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setActiveLevel(level)}
                    className={`relative shrink-0 cursor-pointer touch-manipulation whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-medium transition-colors duration-150 active:scale-[0.97] ${
                      isActive
                        ? 'border-[#E15F09] text-white hover:border-[#E15F09]'
                        : 'border-white/20 bg-white/[0.05] text-white/85 hover:border-[#E15F09] hover:bg-white/[0.12] hover:text-white'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="rm-active-level"
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 420, damping: 32 }
                        }
                        aria-hidden="true"
                        className="absolute inset-0 z-0 rounded-[5px] bg-[#C45308] shadow-[0_2px_12px_rgba(196,83,8,0.45)]"
                      />
                    )}
                    <span className="relative z-10">
                      {level === 'All' ? 'All Levels' : level}
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, delay: 0.12, ease: EXPO_EASE }}
            className="rounded-lg border border-white/22 bg-white/[0.07] px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.24),0_12px_30px_-14px_rgba(0,0,0,0.45)] backdrop-blur-xl lg:col-span-7"
          >
            <span className="block text-xs font-semibold tracking-wide text-white/90">
              Project Domain
            </span>
            <div className="mt-2 flex flex-nowrap items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible sm:pb-0">
              {(['All', ...READY_PROJECT_DISCIPLINES] as const).map((discipline) => {
                const isActive = activeDiscipline === discipline;
                return (
                  <button
                    key={discipline}
                    type="button"
                    onClick={() => setActiveDiscipline(discipline)}
                    className={`relative shrink-0 cursor-pointer touch-manipulation whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-medium transition-colors duration-150 active:scale-[0.97] ${
                      isActive
                        ? 'border-[#E15F09] text-white hover:border-[#E15F09]'
                        : 'border-white/20 bg-white/[0.05] text-white/85 hover:border-[#E15F09] hover:bg-white/[0.12] hover:text-white'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="rm-active-domain"
                        transition={
                          prefersReducedMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 420, damping: 32 }
                        }
                        aria-hidden="true"
                        className="absolute inset-0 z-0 rounded-[5px] bg-white/22 shadow-[inset_0_1px_0_rgba(255,255,255,0.34)]"
                      />
                    )}
                    <span className="relative z-10">
                      {discipline === 'All' ? 'All Domains' : discipline}
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        </div>

        {/* Floating White Project Cards over Transparent Clear Ice */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.16, ease: EXPO_EASE }}
          className="my-auto py-4"
        >
          <AnimatePresence mode="wait">
            {stageMode === 'empty' ? (
              <motion.div
                key="empty"
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -8 }}
                transition={{ duration: 0.25, ease: EXPO_EASE }}
                className="border border-white/22 bg-white/[0.08] p-10 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] backdrop-blur-xl"
              >
                <p className="text-sm font-medium text-white/85">
                  No matching projects found.
                </p>
                <motion.button
                  type="button"
                  whileHover={prefersReducedMotion ? undefined : { scale: 1.03 }}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
                  onClick={() => {
                    setActiveLevel('All');
                    setActiveDiscipline('All');
                    setSearchQuery('');
                  }}
                  className="mt-4 inline-flex cursor-pointer border border-[#C45308] bg-[#C45308]/85 px-4 py-2 text-xs font-semibold text-white transition-colors hover:border-[#E15F09] hover:bg-[#E15F09]"
                >
                  Reset Filters
                </motion.button>
              </motion.div>
            ) : stageMode === 'single' ? (
              <motion.div
                key={`single-${filteredProjects[0].id}`}
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -10 }}
                transition={{ duration: 0.28, ease: EXPO_EASE }}
                className="flex justify-center py-6"
              >
                <div className="w-full max-w-md">
                  <ProjectCard
                    project={filteredProjects[0]}
                    isSelected={selectedProjectId === filteredProjects[0].id}
                    floatDuration={4.2}
                    floatDelay={0}
                    prefersReducedMotion={prefersReducedMotion}
                    onSelect={onSelectProject}
                  />
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="marquee"
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                transition={{ duration: 0.28, ease: EXPO_EASE }}
                className="relative [mask-image:linear-gradient(to_bottom,transparent,black_28px,black_calc(100%-28px),transparent)] [-webkit-mask-image:linear-gradient(to_bottom,transparent,black_28px,black_calc(100%-28px),transparent)] sm:[mask-image:linear-gradient(to_right,transparent,black_52px,black_calc(100%-52px),transparent)] sm:[-webkit-mask-image:linear-gradient(to_right,transparent,black_52px,black_calc(100%-52px),transparent)]"
                onMouseEnter={() => {
                  isPausedRef.current = true;
                }}
                onMouseLeave={() => {
                  isPausedRef.current = false;
                }}
                onFocusCapture={() => {
                  isPausedRef.current = true;
                }}
                onBlurCapture={() => {
                  isPausedRef.current = false;
                }}
                onTouchStart={() => {
                  isPausedRef.current = true;
                }}
                onTouchEnd={() => {
                  isPausedRef.current = false;
                }}
              >
                <div
                  ref={railRef}
                  onScroll={() => {
                    const rail = railRef.current;
                    if (!rail) return;
                    if (isPausedRef.current) {
                      virtualScrollRef.current = isMobileViewport ? rail.scrollTop : rail.scrollLeft;
                    }
                  }}
                  onWheel={(e) => {
                    if (isMobileViewport) return;
                    const rail = railRef.current;
                    if (!rail) return;
                    const halfWidth = rail.scrollWidth / 2;
                    if (halfWidth <= 0) return;
                    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
                    if (delta !== 0) {
                      e.preventDefault();
                      let next = rail.scrollLeft + delta;
                      if (next <= 0) next += halfWidth;
                      if (next >= halfWidth) next -= halfWidth;
                      rail.scrollLeft = next;
                      virtualScrollRef.current = next;
                    }
                  }}
                  className="h-[56svh] min-h-[340px] max-h-[520px] overflow-y-auto overflow-x-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:h-auto sm:min-h-0 sm:max-h-none sm:overflow-x-auto sm:overflow-y-visible"
                >
                  <div className="flex w-full flex-col gap-4 py-6 sm:w-max sm:flex-row sm:flex-nowrap sm:gap-0 sm:py-7">
                    {[...filteredProjects, ...filteredProjects].map((project, idx) => {
                      const isDuplicate = idx >= filteredProjects.length;
                      const isSelected = selectedProjectId === project.id;
                      return (
                        <div
                          key={`${project.id}-${idx}`}
                          aria-hidden={isDuplicate ? 'true' : undefined}
                          className="w-full shrink-0 sm:w-[345px] sm:pr-5 lg:w-[375px]"
                        >
                          <ProjectCard
                            project={project}
                            isSelected={isSelected}
                            isDuplicate={isDuplicate}
                            floatDuration={3.8 + (idx % 4) * 0.55}
                            floatDelay={(idx % 5) * 0.35}
                            prefersReducedMotion={prefersReducedMotion}
                            onSelect={onSelectProject}
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Clear-Ice Summary Bar */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, delay: 0.22, ease: EXPO_EASE }}
          className="flex flex-wrap items-center justify-between gap-2 border-t border-white/18 pt-4 text-xs text-white/75"
        >
          <span className="font-mono-tech tabular-nums">
            <motion.span
              key={filteredProjects.length}
              initial={prefersReducedMotion ? false : { opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, ease: EXPO_EASE }}
              className="inline-block font-semibold text-white"
            >
              {filteredProjects.length}
            </motion.span>{' '}
            {filteredProjects.length === 1 ? 'project' : 'projects'} available
          </span>
          <span className="sm:hidden">Touch or swipe vertically to pause and inspect any build</span>
          <span className="hidden sm:inline">Hover or scroll horizontally to pause and inspect any build</span>
        </motion.div>
      </motion.div>

      {/* Clear-ice crystalline surface sheen, subtle refraction & dual drifting aurora */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[linear-gradient(135deg,rgba(224,242,254,0.14)_0%,rgba(255,255,255,0.02)_46%,rgba(186,230,253,0.09)_100%)] shadow-[inset_0_0_96px_rgba(224,242,254,0.12)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-[0.045] [background-image:linear-gradient(to_right,rgba(255,255,255,0.6)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.6)_1px,transparent_1px)] [background-size:44px_44px]"
      />
      <motion.div
        aria-hidden="true"
        animate={
          prefersReducedMotion
            ? undefined
            : {
                x: ['-6%', '6%', '-6%'],
                opacity: [0.38, 0.7, 0.38],
              }
        }
        transition={
          prefersReducedMotion
            ? undefined
            : {
                duration: 12,
                repeat: Infinity,
                ease: 'easeInOut',
              }
        }
        className="pointer-events-none fixed -inset-x-16 inset-y-0 z-0 bg-[radial-gradient(ellipse_at_24%_18%,rgba(224,242,254,0.16),transparent_52%),radial-gradient(ellipse_at_78%_72%,rgba(186,230,253,0.12),transparent_55%)]"
      />
      <motion.div
        aria-hidden="true"
        animate={
          prefersReducedMotion
            ? undefined
            : {
                x: ['5%', '-5%', '5%'],
                opacity: [0.22, 0.45, 0.22],
              }
        }
        transition={
          prefersReducedMotion
            ? undefined
            : {
                duration: 15,
                repeat: Infinity,
                ease: 'easeInOut',
              }
        }
        className="pointer-events-none fixed -inset-x-16 inset-y-0 z-0 bg-[radial-gradient(ellipse_at_74%_24%,rgba(225,95,9,0.12),transparent_48%)]"
      />
    </motion.div>
  );
}
