import { MotionConfig } from 'motion/react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { AboutSection } from './components/AboutSection';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import type { LoggedInUser } from './components/LoginModal';
import { ScrollProgressRail } from './components/MotionPrimitives';
import { Navbar } from './components/Navbar';
import { ProcessSection } from './components/ProcessSection';
import { ServicesSection } from './components/ServicesSection';
import type { ServiceId } from './data/siteContent';

const loadLoginModal = () =>
  import('./components/LoginModal').then((m) => ({ default: m.LoginModal }));
const loadOrderTrackerModal = () =>
  import('./components/OrderTrackerModal').then((m) => ({ default: m.OrderTrackerModal }));
const loadAdminPanelModal = () =>
  import('./components/AdminPanelModal').then((m) => ({ default: m.AdminPanelModal }));

const LoginModal = lazy(loadLoginModal);
const OrderTrackerModal = lazy(loadOrderTrackerModal);
const AdminPanelModal = lazy(loadAdminPanelModal);

export default function App() {
  const [activeServiceId, setActiveServiceId] = useState<ServiceId>('prototyping');
  const [selectedServiceRequest, setSelectedServiceRequest] = useState<{
    service: string;
    nonce: number;
  }>({ service: '', nonce: 0 });
  const [loggedInUser, setLoggedInUser] = useState<LoggedInUser | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [hasOpenedLogin, setHasOpenedLogin] = useState(false);
  const [latestReadyOrderRef, setLatestReadyOrderRef] = useState('');
  const [orderTrackerOpen, setOrderTrackerOpen] = useState(false);
  const [hasOpenedTracker, setHasOpenedTracker] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [hasOpenedAdmin, setHasOpenedAdmin] = useState(false);

  useEffect(() => {
    const SECRET_WORD = 'MAHAKAL';
    let buffer = '';
    let lastKeyAt = 0;

    const handleSecretPhrase = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (event.ctrlKey || event.altKey || event.metaKey) return;

      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.key === 'Escape') {
        buffer = '';
        return;
      }

      if (event.key.length !== 1) return;

      const now = Date.now();
      if (now - lastKeyAt > 3500) {
        buffer = '';
      }
      lastKeyAt = now;

      buffer = (buffer + event.key.toUpperCase()).slice(-SECRET_WORD.length);
      if (buffer === SECRET_WORD) {
        buffer = '';
        setHasOpenedAdmin(true);
        setAdminModalOpen(true);
      }
    };

    document.addEventListener('keydown', handleSecretPhrase, { capture: true });
    return () => {
      document.removeEventListener('keydown', handleSecretPhrase, { capture: true });
    };
  }, []);

  function handleSelectServiceForEnquiry(serviceFormValue: string) {
    setSelectedServiceRequest((prev) => ({
      service: serviceFormValue,
      nonce: prev.nonce + 1,
    }));
  }

  function handleLoginSuccess(user: LoggedInUser, token: string) {
    setLoggedInUser(user);
    setAuthToken(token);
  }

  function handleLogout() {
    const token = authToken;
    setLoggedInUser(null);
    setAuthToken(null);
    if (token) {
      fetch('/api/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
  }

  function handleOpenLogin() {
    setHasOpenedLogin(true);
    setLoginModalOpen(true);
  }

  function handleOpenTracker() {
    setHasOpenedTracker(true);
    setOrderTrackerOpen(true);
  }

  function handleTrackOrderFromAccount(referenceId: string) {
    setLatestReadyOrderRef(referenceId);
    setLoginModalOpen(false);
    setHasOpenedTracker(true);
    setOrderTrackerOpen(true);
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-white text-black">
        <ScrollProgressRail />

        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-[#C45308] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to main content
        </a>

        <Navbar
          loggedInUser={loggedInUser}
          onOpenLogin={handleOpenLogin}
          onLogout={handleLogout}
          onOpenTrackOrder={handleOpenTracker}
          onPreloadLogin={() => {
            void loadLoginModal();
          }}
          onPreloadTrackOrder={() => {
            void loadOrderTrackerModal();
          }}
        />

        <main id="main-content">
          <HeroSection onJumpToService={setActiveServiceId} />
          <ProcessSection />
          <ServicesSection
            activeServiceId={activeServiceId}
            onChangeActiveService={setActiveServiceId}
            onSelectServiceForEnquiry={handleSelectServiceForEnquiry}
          />
          <AboutSection />
          <ContactSection
            selectedService={selectedServiceRequest.service}
            selectionNonce={selectedServiceRequest.nonce}
            loggedInUser={loggedInUser}
            onReadyOrderPlaced={setLatestReadyOrderRef}
          />
        </main>

        <Footer onSelectService={setActiveServiceId} />

        {hasOpenedLogin && (
          <Suspense fallback={null}>
            <LoginModal
              isOpen={loginModalOpen}
              onClose={() => setLoginModalOpen(false)}
              onLoginSuccess={handleLoginSuccess}
              loggedInUser={loggedInUser}
              authToken={authToken}
              onLogout={handleLogout}
              onTrackOrder={handleTrackOrderFromAccount}
            />
          </Suspense>
        )}

        {hasOpenedTracker && (
          <Suspense fallback={null}>
            <OrderTrackerModal
              isOpen={orderTrackerOpen}
              initialReferenceId={latestReadyOrderRef}
              onClose={() => setOrderTrackerOpen(false)}
            />
          </Suspense>
        )}

        {hasOpenedAdmin && (
          <Suspense fallback={null}>
            <AdminPanelModal
              isOpen={adminModalOpen}
              onClose={() => setAdminModalOpen(false)}
            />
          </Suspense>
        )}
      </div>
    </MotionConfig>
  );
}
