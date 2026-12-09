import { LogOut, Menu, User, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { SITE_META } from '../data/siteContent';
import type { LoggedInUser } from './LoginModal';

const NAV_LINKS = [
  { href: '#process', label: 'How It Works' },
  { href: '#services', label: 'Services' },
  { href: '#about', label: 'About' },
  { href: '#contact', label: 'Contact' },
];

interface NavbarProps {
  loggedInUser: LoggedInUser | null;
  onOpenLogin: () => void;
  onLogout: () => void;
  onOpenTrackOrder: () => void;
  onPreloadLogin?: () => void;
  onPreloadTrackOrder?: () => void;
}

export function Navbar({
  loggedInUser,
  onOpenLogin,
  onLogout,
  onOpenTrackOrder,
  onPreloadLogin,
  onPreloadTrackOrder,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-white/12 bg-[#080808]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:gap-6 sm:px-6 lg:px-8">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#top"
          className="font-display shrink-0 whitespace-nowrap text-lg font-bold tracking-tight text-white transition-colors hover:text-[#EFA573]"
        >
          {SITE_META.brandName}
        </a>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-4 md:flex lg:gap-7">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="group relative shrink-0 whitespace-nowrap py-1 text-[13px] font-medium text-[#B4B4B4] transition-colors duration-150 hover:text-white lg:text-sm"
            >
              {item.label}
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-0 h-[1.5px] w-full origin-left scale-x-0 bg-[#C45308] transition-transform duration-200 group-hover:scale-x-100"
              />
            </a>
          ))}
          <button
            type="button"
            onClick={onOpenTrackOrder}
            onMouseEnter={onPreloadTrackOrder}
            onFocus={onPreloadTrackOrder}
            className="group relative shrink-0 cursor-pointer touch-manipulation whitespace-nowrap py-1 text-[13px] font-medium text-[#B4B4B4] transition-colors duration-150 hover:text-white lg:text-sm"
          >
            Track Your Order
            <span
              aria-hidden="true"
              className="absolute bottom-0 left-0 h-[1.5px] w-full origin-left scale-x-0 bg-[#C45308] transition-transform duration-200 group-hover:scale-x-100"
            />
          </button>
        </nav>

        {/* Zone 3: Login / Account + Primary action + mobile menu toggle */}
        <div className="flex shrink-0 items-center gap-2.5">
          {loggedInUser ? (
            <div className="flex items-center gap-1.5 border border-[#C45308]/55 bg-[#141416] px-2.5 py-1.5">
              <button
                type="button"
                onClick={onOpenLogin}
                className="inline-flex cursor-pointer items-center gap-1.5 text-left transition-colors hover:text-[#EFA573]"
                title="Open your quotations & account area"
              >
                <User className="h-3.5 w-3.5 shrink-0 text-[#EFA573]" aria-hidden="true" />
                <span className="max-w-[110px] truncate text-xs font-semibold text-white">
                  {loggedInUser.name}
                </span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                title="Log out"
                aria-label="Log out"
                className="ml-1 inline-flex cursor-pointer items-center gap-1 border-l border-white/15 pl-2 text-[11px] font-medium text-[#B4B4B4] transition-colors hover:text-[#EFA573]"
              >
                <LogOut className="h-3 w-3" aria-hidden="true" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          ) : (
            <motion.button
              type="button"
              onClick={onOpenLogin}
              onMouseEnter={onPreloadLogin}
              onFocus={onPreloadLogin}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.15 }}
              className="inline-flex shrink-0 cursor-pointer touch-manipulation items-center gap-1.5 whitespace-nowrap border border-white/25 bg-[#141416] px-3 py-2 text-xs font-semibold tracking-wide text-white transition-colors duration-150 hover:border-[#E15F09] hover:text-[#EFA573] sm:px-3.5"
            >
              <User className="h-3.5 w-3.5 text-[#EFA573]" aria-hidden="true" />
              <span>Login</span>
            </motion.button>
          )}

          <motion.a
            href="#contact"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="hidden shrink-0 whitespace-nowrap bg-[#C45308] px-4 py-2 text-xs font-semibold tracking-wide text-white transition-colors duration-150 hover:bg-[#E15F09] sm:inline-flex"
          >
            Discuss Your Idea
          </motion.a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 items-center justify-center border border-white/15 text-white transition-colors hover:border-white/40 md:hidden"
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Animated Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            id="mobile-navigation"
            aria-label="Mobile navigation"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="border-t border-white/12 bg-[#080808] px-4 py-5 md:hidden"
          >
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-[44px] items-center border-b border-white/8 text-sm font-medium text-[#E8E6E6] transition-colors hover:text-[#EFA573]"
                >
                  {item.label}
                </a>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenTrackOrder();
                }}
                className="flex min-h-[44px] w-full cursor-pointer items-center border-b border-white/8 text-left text-sm font-medium text-[#E8E6E6] transition-colors hover:text-[#EFA573]"
              >
                Track Your Order
              </button>
              {loggedInUser ? (
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenLogin();
                    }}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 border border-[#C45308]/60 bg-[#141416] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:border-[#E15F09]"
                  >
                    <User className="h-4 w-4 text-[#EFA573]" aria-hidden="true" />
                    My Quotations
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onLogout();
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center gap-1.5 border border-white/25 bg-[#141416] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:border-[#E15F09]"
                  >
                    <LogOut className="h-4 w-4 text-[#EFA573]" aria-hidden="true" />
                    Logout
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenLogin();
                  }}
                  className="mt-3 inline-flex min-h-[44px] items-center justify-center gap-2 border border-white/25 bg-[#141416] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:border-[#E15F09]"
                >
                  <User className="h-4 w-4 text-[#EFA573]" aria-hidden="true" />
                  Login
                </button>
              )}
              <a
                href="#contact"
                onClick={() => setMobileOpen(false)}
                className="mt-2 inline-flex min-h-[44px] items-center justify-center bg-[#C45308] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#E15F09]"
              >
                Discuss Your Idea
              </a>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
