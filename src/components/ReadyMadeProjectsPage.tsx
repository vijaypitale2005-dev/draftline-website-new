import { ArrowLeft, Check, Search } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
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

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ready-made-page-title"
      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 overflow-y-auto bg-[#07131e]/28 text-white backdrop-blur-[10px]"
    >
      <header className="sticky top-0 z-20 border-b border-[#B84A06] bg-[#E15F09] shadow-[0_8px_28px_rgba(0,0,0,0.28)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 bg-[#E15F09] px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex cursor-pointer touch-manipulation items-center gap-2 border border-white/35 bg-black/20 px-3.5 py-2 text-xs font-semibold text-white transition-all duration-150 hover:border-white hover:bg-black/35 active:scale-[0.98]"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-white" aria-hidden="true" />
              <span>Back</span>
            </button>
            <h1
              id="ready-made-page-title"
              className="font-display text-lg font-bold tracking-tight text-white sm:text-xl"
            >
              Ready-Made Projects
            </h1>
          </div>

          <div className="relative w-full sm:w-64">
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
              className="h-[38px] w-full border border-white/35 bg-black/20 pl-9 pr-3 text-xs text-white placeholder:text-white/75 transition-colors focus:border-white focus:bg-black/30 focus:outline-none"
            />
          </div>
        </div>
      </header>

      <motion.div
        initial={prefersReducedMotion ? false : { opacity: 0, y: 18, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 mx-auto flex min-h-[calc(100dvh-70px)] max-w-6xl flex-col justify-between px-4 py-6 sm:px-6 lg:px-8"
      >
        {/* Split, Clear Level & Domain Filters */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
          <div className="rounded-lg border border-white/20 bg-white/[0.06] px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur-xl lg:col-span-5">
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
                    className={`shrink-0 cursor-pointer touch-manipulation whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-medium transition-all duration-150 active:scale-[0.98] ${
                      isActive
                        ? 'border-[#E15F09] bg-[#C45308] text-white shadow-[0_2px_10px_rgba(196,83,8,0.35)] hover:border-[#E15F09]'
                        : 'border-white/20 bg-white/[0.05] text-white/85 hover:border-[#E15F09] hover:bg-white/[0.12] hover:text-white'
                    }`}
                  >
                    {level === 'All' ? 'All Levels' : level}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg border border-white/20 bg-white/[0.06] px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur-xl lg:col-span-7">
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
                    className={`shrink-0 cursor-pointer touch-manipulation whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-medium transition-all duration-150 active:scale-[0.98] ${
                      isActive
                        ? 'border-[#E15F09] bg-white/20 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3)] hover:border-[#E15F09]'
                        : 'border-white/20 bg-white/[0.05] text-white/85 hover:border-[#E15F09] hover:bg-white/[0.12] hover:text-white'
                    }`}
                  >
                    {discipline === 'All' ? 'All Domains' : discipline}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Floating White Project Cards over Transparent Clear Ice */}
        <div className="my-auto py-4">
          {filteredProjects.length === 0 ? (
            <div className="border border-white/22 bg-white/[0.08] p-10 text-center backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]">
              <p className="text-sm font-medium text-white/85">
                No matching projects found.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveLevel('All');
                  setActiveDiscipline('All');
                  setSearchQuery('');
                }}
                className="mt-4 inline-flex cursor-pointer border border-[#C45308] bg-[#C45308]/85 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#E15F09]"
              >
                Reset
              </button>
            </div>
          ) : filteredProjects.length === 1 ? (
            <div className="flex justify-center py-6">
              {(() => {
                const project = filteredProjects[0];
                const isSelected = selectedProjectId === project.id;
                return (
                  <motion.article
                    key={project.id}
                    animate={prefersReducedMotion ? undefined : { y: [0, -8, 0] }}
                    transition={
                      prefersReducedMotion
                        ? undefined
                        : {
                            duration: 4.2,
                            repeat: Infinity,
                            ease: 'easeInOut',
                          }
                    }
                    whileHover={
                      prefersReducedMotion
                        ? undefined
                        : {
                            y: -12,
                            scale: 1.018,
                            transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
                          }
                    }
                    className={`flex min-h-[235px] w-full max-w-md flex-col justify-between border bg-white/95 p-4 backdrop-blur-md transition-colors duration-200 sm:min-h-[260px] sm:p-5 ${
                      isSelected
                        ? 'border-[#E15F09] ring-2 ring-[#E15F09] shadow-[0_28px_56px_-12px_rgba(225,95,9,0.45),0_12px_28px_-8px_rgba(255,255,255,0.3)]'
                        : 'border-white/80 shadow-[0_26px_52px_-14px_rgba(2,12,27,0.55),0_8px_24px_-6px_rgba(186,230,253,0.28)] hover:border-sky-200'
                    }`}
                  >
                    <div>
                      <h2 className="font-display text-base font-bold leading-snug text-black">
                        {project.title}
                      </h2>

                      <p className="mt-2.5 text-xs leading-relaxed text-[#52525B]">
                        {project.summary}
                      </p>

                      <p className="font-mono-tech mt-3.5 text-[11px] text-[#71717A]">
                        {project.stack.join(' · ')}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-3 border-t border-black/10 pt-4">
                      <span className="font-mono-tech text-base font-bold text-black">
                        ₹{project.priceInr.toLocaleString('en-IN')}
                      </span>

                      <button
                        type="button"
                        onClick={() => onSelectProject(project)}
                        className={`inline-flex min-h-[38px] cursor-pointer touch-manipulation items-center justify-center gap-1.5 border px-4 py-2 text-xs font-semibold transition-all duration-150 active:scale-[0.985] ${
                          isSelected
                            ? 'border-[#C45308] bg-[#C45308] text-white hover:border-[#E15F09]'
                            : 'border-black/20 bg-white text-black hover:border-[#E15F09] hover:bg-[#C45308] hover:text-white'
                        }`}
                      >
                        {isSelected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                        <span>{isSelected ? 'Selected' : 'Select Project'}</span>
                      </button>
                    </div>
                  </motion.article>
                );
              })()}
            </div>
          ) : (
            <div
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
                        <motion.article
                          animate={
                            prefersReducedMotion
                              ? undefined
                              : { y: [0, -8, 0] }
                          }
                          transition={
                            prefersReducedMotion
                              ? undefined
                              : {
                                  duration: 3.8 + (idx % 4) * 0.55,
                                  repeat: Infinity,
                                  ease: 'easeInOut',
                                  delay: (idx % 5) * 0.35,
                                }
                          }
                          whileHover={
                            prefersReducedMotion
                              ? undefined
                              : {
                                  y: -12,
                                  scale: 1.018,
                                  transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
                                }
                          }
                          className={`flex h-full min-h-[235px] flex-col justify-between border bg-white/95 p-4 backdrop-blur-md transition-colors duration-200 sm:min-h-[260px] sm:p-5 ${
                            isSelected
                              ? 'border-[#E15F09] ring-2 ring-[#E15F09] shadow-[0_28px_56px_-12px_rgba(225,95,9,0.45),0_12px_28px_-8px_rgba(255,255,255,0.3)]'
                              : 'border-white/80 shadow-[0_26px_52px_-14px_rgba(2,12,27,0.55),0_8px_24px_-6px_rgba(186,230,253,0.28)] hover:border-sky-200 hover:shadow-[0_32px_60px_-14px_rgba(2,12,27,0.65),0_10px_28px_-6px_rgba(186,230,253,0.4)]'
                          }`}
                        >
                          <div>
                            <h2 className="font-display text-base font-bold leading-snug text-black">
                              {project.title}
                            </h2>

                            <p className="mt-2.5 text-xs leading-relaxed text-[#52525B]">
                              {project.summary}
                            </p>

                            <p className="font-mono-tech mt-3.5 text-[11px] text-[#71717A]">
                              {project.stack.join(' · ')}
                            </p>
                          </div>

                          <div className="mt-5 flex items-center justify-between gap-3 border-t border-black/10 pt-4">
                            <span className="font-mono-tech text-base font-bold text-black">
                              ₹{project.priceInr.toLocaleString('en-IN')}
                            </span>

                            <button
                              type="button"
                              tabIndex={isDuplicate ? -1 : undefined}
                              onClick={() => onSelectProject(project)}
                              className={`inline-flex min-h-[38px] cursor-pointer touch-manipulation items-center justify-center gap-1.5 border px-4 py-2 text-xs font-semibold transition-all duration-150 active:scale-[0.985] ${
                                isSelected
                                  ? 'border-[#C45308] bg-[#C45308] text-white hover:border-[#E15F09]'
                                  : 'border-black/20 bg-white text-black hover:border-[#E15F09] hover:bg-[#C45308] hover:text-white'
                              }`}
                            >
                              {isSelected && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                              <span>{isSelected ? 'Selected' : 'Select Project'}</span>
                            </button>
                          </div>
                        </motion.article>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Clear-Ice Summary Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/18 pt-4 text-xs text-white/75">
          <span className="font-mono-tech">
            {filteredProjects.length} {filteredProjects.length === 1 ? 'project' : 'projects'} available
          </span>
          <span className="sm:hidden">Touch or swipe vertically to pause and inspect any build</span>
          <span className="hidden sm:inline">Hover or scroll horizontally to pause and inspect any build</span>
        </div>
      </motion.div>

      {/* Clear-ice crystalline surface sheen, subtle refraction & inner frost rim */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[linear-gradient(135deg,rgba(224,242,254,0.12)_0%,rgba(255,255,255,0.02)_46%,rgba(186,230,253,0.08)_100%)] shadow-[inset_0_0_96px_rgba(224,242,254,0.1)]"
      />
      <motion.div
        aria-hidden="true"
        animate={
          prefersReducedMotion
            ? undefined
            : {
                x: ['-6%', '6%', '-6%'],
                opacity: [0.35, 0.65, 0.35],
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
        className="pointer-events-none fixed -inset-x-16 inset-y-0 z-0 bg-[radial-gradient(ellipse_at_25%_20%,rgba(224,242,254,0.14),transparent_52%),radial-gradient(ellipse_at_78%_72%,rgba(186,230,253,0.1),transparent_55%)]"
      />
    </motion.div>
  );
}
