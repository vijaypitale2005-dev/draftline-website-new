import {
  AlertCircle,
  BarChart3,
  Bell,
  CheckCheck,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CreditCard,
  FileText,
  FolderKanban,
  Inbox,
  KeyRound,
  Layers,
  LayoutDashboard,
  Loader2,
  LogIn,
  LogOut,
  Menu,
  MessageSquareText,
  RefreshCw,
  Settings,
  Shield,
  ShieldCheck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AllCustomersView,
  CustomerOverviewView,
  CustomerProfileDrawer,
} from './admin/AdminCustomerViews';
import {
  DashboardOverviewView,
  ReportsAnalyticsView,
  ServicesOrdersView,
} from './admin/AdminDashboardViews';
import {
  GetInTouchSectionView,
  LoginsSectionView,
} from './admin/AdminGetInTouchAndLoginsViews';
import {
  EnquiriesView,
  EnquiryDetailDrawer,
  NotificationsView,
  PaymentsView,
  ProjectsView,
  QuotationDetailModal,
  QuotationsView,
  SettingsView,
  TeamAccessView,
} from './admin/AdminOperationsViews';
import type {
  AdminEmailLogItem,
  AdminEnquiryItem,
  AdminLoginItem,
  AdminNavSection,
  AdminProfile,
  CustomerSummary,
  DatabaseOverview,
  EnquiryStage,
  NotificationItem,
  PaymentRecord,
  ProjectRecord,
  TeamMemberItem,
} from './admin/types';
import { formatDateTime } from './admin/types';

export type { AdminEnquiryItem };

interface AdminPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ADMIN_TOKEN_STORAGE_KEY = 'draftline_admin_console_token';

const CUSTOMER_MANAGEMENT_SECTIONS = new Set<AdminNavSection>([
  'customer-overview',
  'customers',
  'enquiries',
  'quotations',
  'payments',
  'projects',
  'notifications',
]);

const SECTION_LABELS: Record<AdminNavSection, { group?: string; title: string }> = {
  dashboard: { title: 'Dashboard' },
  'get-in-touch': { group: 'Direct Records', title: 'Get In Touch' },
  logins: { group: 'Direct Records', title: 'Portal Logins' },
  'customer-overview': { group: 'Customer Management', title: 'Customer Overview' },
  customers: { group: 'Customer Management', title: 'All Customers' },
  enquiries: { group: 'Customer Management', title: 'Enquiries' },
  quotations: { group: 'Customer Management', title: 'Quotations' },
  payments: { group: 'Customer Management', title: 'Payments' },
  projects: { group: 'Customer Management', title: 'Projects' },
  notifications: { group: 'Customer Management', title: 'Notifications' },
  'services-orders': { title: 'Services & Orders' },
  reports: { title: 'Reports & Analytics' },
  team: { title: 'Team & Access' },
  settings: { title: 'Settings' },
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DA';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AdminPanelModal({ isOpen, onClose }: AdminPanelModalProps) {
  const shouldReduceMotion = useReducedMotion();

  // Auth state
  const [adminToken, setAdminToken] = useState<string>(() => {
    try {
      return window.sessionStorage.getItem(ADMIN_TOKEN_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [adminProfile, setAdminProfile] = useState<AdminProfile>({
    name: 'Draftline Super Admin',
    email: 'admin@draftline.in',
    role: 'Super Admin',
  });
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [useTeamEmailLogin, setUseTeamEmailLogin] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [passcodeInput, setPasscodeInput] = useState('');
  const [confirmPasscodeInput, setConfirmPasscodeInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Navigation & shell UI state
  const [activeSection, setActiveSection] = useState<AdminNavSection>('dashboard');
  const [customerGroupOpen, setCustomerGroupOpen] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  // Live data collections
  const [loadingData, setLoadingData] = useState(false);
  const [overview, setOverview] = useState<DatabaseOverview | null>(null);
  const [enquiries, setEnquiries] = useState<AdminEnquiryItem[]>([]);
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [teamMembers, setTeamMembers] = useState<TeamMemberItem[]>([]);
  const [logins, setLogins] = useState<AdminLoginItem[]>([]);
  const [emails, setEmails] = useState<AdminEmailLogItem[]>([]);

  // Active inspect drawers / modals
  const [selectedCustomerKey, setSelectedCustomerKey] = useState<string | null>(null);
  const [inspectingEnquiry, setInspectingEnquiry] = useState<AdminEnquiryItem | null>(null);
  const [managingQuotation, setManagingQuotation] = useState<AdminEnquiryItem | null>(null);
  const [selectedProject, setSelectedProject] = useState<ProjectRecord | null>(null);

  // Action busy/toast states
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; isError?: boolean } | null>(null);

  const bellRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const showNotice = useCallback((text: string, isError = false) => {
    setNotice({ text, isError });
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const persistToken = useCallback((token: string) => {
    setAdminToken(token);
    try {
      if (token) {
        window.sessionStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, token);
      } else {
        window.sessionStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleLogout = useCallback(async () => {
    if (adminToken) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` },
        });
      } catch {
        // Ignore logout network failures
      }
    }
    persistToken('');
    setPasscodeInput('');
    setConfirmPasscodeInput('');
    setAuthError('');
    setProfileMenuOpen(false);
    setBellOpen(false);
    setSelectedCustomerKey(null);
    setInspectingEnquiry(null);
    setManagingQuotation(null);
    setSelectedProject(null);
  }, [adminToken, persistToken]);

  const fetchDashboardData = useCallback(
    async (tokenOverride?: string) => {
      const token = tokenOverride ?? adminToken;
      if (!token) return;
      setLoadingData(true);
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const [
          sessionRes,
          overviewRes,
          enquiriesRes,
          customersRes,
          paymentsRes,
          projectsRes,
          notificationsRes,
          teamRes,
          loginsRes,
          emailsRes,
        ] = await Promise.all([
          fetch('/api/admin/session', { headers }),
          fetch('/api/admin/database/overview', { headers }),
          fetch('/api/admin/enquiries', { headers }),
          fetch('/api/admin/customers', { headers }),
          fetch('/api/admin/payments', { headers }),
          fetch('/api/admin/projects', { headers }),
          fetch('/api/admin/notifications', { headers }),
          fetch('/api/admin/team', { headers }),
          fetch('/api/admin/logins', { headers }),
          fetch('/api/admin/emails', { headers }),
        ]);

        if (sessionRes.status === 401 || overviewRes.status === 401) {
          persistToken('');
          setAuthError('Your admin session expired. Please sign in again.');
          return;
        }

        const [
          sessionJson,
          overviewJson,
          enquiriesJson,
          customersJson,
          paymentsJson,
          projectsJson,
          notificationsJson,
          teamJson,
          loginsJson,
          emailsJson,
        ] = await Promise.all([
          sessionRes.json(),
          overviewRes.json(),
          enquiriesRes.json(),
          customersRes.json(),
          paymentsRes.json(),
          projectsRes.json(),
          notificationsRes.json(),
          teamRes.json(),
          loginsRes.json(),
          emailsRes.json(),
        ]);

        if (sessionJson?.ok && sessionJson?.profile) {
          setAdminProfile(sessionJson.profile as AdminProfile);
        }
        if (overviewJson?.ok && overviewJson?.overview) {
          setOverview(overviewJson.overview as DatabaseOverview);
        }
        if (enquiriesJson?.ok && Array.isArray(enquiriesJson.enquiries)) {
          setEnquiries(enquiriesJson.enquiries as AdminEnquiryItem[]);
        }
        if (customersJson?.ok && Array.isArray(customersJson.customers)) {
          setCustomers(customersJson.customers as CustomerSummary[]);
        }
        if (paymentsJson?.ok && Array.isArray(paymentsJson.payments)) {
          setPayments(paymentsJson.payments as PaymentRecord[]);
        }
        if (projectsJson?.ok && Array.isArray(projectsJson.projects)) {
          setProjects(projectsJson.projects as ProjectRecord[]);
        }
        if (notificationsJson?.ok) {
          setNotifications(
            Array.isArray(notificationsJson.notifications)
              ? (notificationsJson.notifications as NotificationItem[])
              : [],
          );
          setUnreadCount(
            typeof notificationsJson.unreadCount === 'number' ? notificationsJson.unreadCount : 0,
          );
        }
        if (teamJson?.ok && Array.isArray(teamJson.members)) {
          setTeamMembers(teamJson.members as TeamMemberItem[]);
        }
        if (loginsJson?.ok && Array.isArray(loginsJson.logins)) {
          setLogins(loginsJson.logins as AdminLoginItem[]);
        }
        if (emailsJson?.ok && Array.isArray(emailsJson.emails)) {
          setEmails(emailsJson.emails as AdminEmailLogItem[]);
        }
      } catch {
        showNotice('Unable to synchronize console data. Please check server connectivity.', true);
      } finally {
        setLoadingData(false);
      }
    },
    [adminToken, persistToken, showNotice],
  );

  // Initial status & session validation when modal opens
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    const init = async () => {
      setCheckingStatus(true);
      setAuthError('');
      try {
        const statusRes = await fetch('/api/admin/status');
        const statusJson = (await statusRes.json()) as { ok?: boolean; configured?: boolean };
        if (!cancelled) {
          setConfigured(statusJson.configured !== false);
        }
        if (adminToken) {
          await fetchDashboardData(adminToken);
        }
      } catch {
        if (!cancelled) {
          setConfigured(true);
        }
      } finally {
        if (!cancelled) {
          setCheckingStatus(false);
        }
      }
    };

    void init();
    return () => {
      cancelled = true;
    };
  }, [isOpen, adminToken, fetchDashboardData]);

  // Close popovers on outside click
  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (bellOpen && bellRef.current && !bellRef.current.contains(target)) {
        setBellOpen(false);
      }
      if (profileMenuOpen && profileRef.current && !profileRef.current.contains(target)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [isOpen, bellOpen, profileMenuOpen]);

  // Handle Escape cleanly for open drawers first, otherwise close auth screen
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (managingQuotation) {
        setManagingQuotation(null);
      } else if (inspectingEnquiry) {
        setInspectingEnquiry(null);
      } else if (selectedProject) {
        setSelectedProject(null);
      } else if (selectedCustomerKey) {
        setSelectedCustomerKey(null);
      } else if (bellOpen || profileMenuOpen) {
        setBellOpen(false);
        setProfileMenuOpen(false);
      } else if (!adminToken) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isOpen,
    managingQuotation,
    inspectingEnquiry,
    selectedProject,
    selectedCustomerKey,
    bellOpen,
    profileMenuOpen,
    adminToken,
    onClose,
  ]);

  const selectedCustomer = useMemo(
    () =>
      selectedCustomerKey
        ? customers.find((c) => c.key === selectedCustomerKey) || null
        : null,
    [customers, selectedCustomerKey],
  );

  // Auth submit handlers
  const handleBootstrap = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (passcodeInput.length < 8) {
      setAuthError('Passcode must be at least 8 characters.');
      return;
    }
    if (passcodeInput !== confirmPasscodeInput) {
      setAuthError('Passcodes do not match.');
      return;
    }
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput }),
      });
      const data = (await res.json()) as { ok?: boolean; token?: string; error?: string };
      if (!res.ok || !data.ok || !data.token) {
        setAuthError(data.error || 'Unable to configure admin passcode.');
        return;
      }
      persistToken(data.token);
      setConfigured(true);
      setPasscodeInput('');
      setConfirmPasscodeInput('');
      await fetchDashboardData(data.token);
    } catch {
      setAuthError('Network error connecting to Draftline server.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSignIn = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          passcode: passcodeInput,
          ...(useTeamEmailLogin && loginEmail.trim() ? { email: loginEmail.trim() } : {}),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        token?: string;
        error?: string;
        profile?: AdminProfile;
      };
      if (!res.ok || !data.ok || !data.token) {
        setAuthError(data.error || 'Invalid credentials.');
        return;
      }
      if (data.profile) {
        setAdminProfile(data.profile);
      }
      persistToken(data.token);
      setPasscodeInput('');
      await fetchDashboardData(data.token);
    } catch {
      setAuthError('Network error signing into Draftline Admin Console.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  // CRUD Action handlers wired to Admin views
  const handleCreateEnquiry = async (payload: Record<string, unknown>): Promise<boolean> => {
    try {
      const res = await fetch('/api/admin/enquiries', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; enquiry?: AdminEnquiryItem };
      if (!res.ok || !data.ok) {
        showNotice(data.error || 'Unable to create enquiry.', true);
        return false;
      }
      showNotice(`Created record ${data.enquiry?.referenceId || ''}.`);
      await fetchDashboardData();
      return true;
    } catch {
      showNotice('Network error creating enquiry.', true);
      return false;
    }
  };

  const handleStageChange = async (refId: string, enquiryStage: EnquiryStage) => {
    setBusyId(refId);
    try {
      const res = await fetch(`/api/admin/enquiries/${encodeURIComponent(refId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ enquiryStage }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        showNotice(data.error || 'Failed to update enquiry stage.', true);
        return;
      }
      showNotice(`Updated ${refId} stage to "${enquiryStage}".`);
      await fetchDashboardData();
    } catch {
      showNotice('Network error updating enquiry stage.', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteEnquiry = async (refId: string) => {
    setBusyId(refId);
    try {
      const res = await fetch(`/api/admin/enquiries/${encodeURIComponent(refId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        showNotice(data.error || 'Unable to delete enquiry.', true);
        return;
      }
      showNotice(`Deleted record ${refId}.`);
      if (inspectingEnquiry?.referenceId === refId) setInspectingEnquiry(null);
      if (managingQuotation?.referenceId === refId) setManagingQuotation(null);
      await fetchDashboardData();
    } catch {
      showNotice('Network error deleting enquiry.', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateQuotation = async (payload: Record<string, unknown>): Promise<boolean> => {
    try {
      const res = await fetch('/api/admin/quotations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        quotation?: AdminEnquiryItem;
      };
      if (!res.ok || !data.ok) {
        showNotice(data.error || 'Unable to issue quotation.', true);
        return false;
      }
      showNotice(`Issued quotation ${data.quotation?.referenceId || ''}.`);
      await fetchDashboardData();
      return true;
    } catch {
      showNotice('Network error creating quotation.', true);
      return false;
    }
  };

  const handleApproveQuotation = async (
    refId: string,
    costInr: number,
    deliveryDate: string,
  ) => {
    setBusyId(refId);
    try {
      const res = await fetch(`/api/admin/quotations/${encodeURIComponent(refId)}/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ costInr, deliveryDate }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        showNotice(data.error || 'Unable to approve quotation.', true);
        return;
      }
      showNotice(`Approved quotation ${refId} for ₹${costInr.toLocaleString('en-IN')}.`);
      await fetchDashboardData();
    } catch {
      showNotice('Network error approving quotation.', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectQuotation = async (refId: string) => {
    setBusyId(refId);
    try {
      const res = await fetch(`/api/admin/quotations/${encodeURIComponent(refId)}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        showNotice(data.error || 'Unable to reject quotation.', true);
        return;
      }
      showNotice(`Rejected quotation ${refId}.`);
      await fetchDashboardData();
    } catch {
      showNotice('Network error rejecting quotation.', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleResendReceipt = async (refId: string) => {
    setBusyId(refId);
    try {
      const res = await fetch(`/api/admin/emails/${encodeURIComponent(refId)}/resend`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        emailSent?: boolean;
        note?: string;
      };
      if (!res.ok || !data.ok) {
        showNotice(data.error || 'Unable to resend receipt email.', true);
        return;
      }
      showNotice(data.note || `Receipt email triggered for ${refId}.`);
      await fetchDashboardData();
    } catch {
      showNotice('Network error sending receipt.', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleCustomerStatus = async (
    customerKey: string,
    nextStatus: 'Active' | 'Suspended',
  ) => {
    try {
      const res = await fetch(
        `/api/admin/customers/${encodeURIComponent(customerKey)}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ status: nextStatus }),
        },
      );
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        showNotice(data.error || 'Unable to update customer status.', true);
        return;
      }
      showNotice(`Customer account status updated to ${nextStatus}.`);
      await fetchDashboardData();
    } catch {
      showNotice('Network error updating customer status.', true);
    }
  };

  const handleDeleteLogin = async (loginId: string) => {
    setBusyId(loginId);
    try {
      const res = await fetch(`/api/admin/logins/${encodeURIComponent(loginId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (res.ok) {
        showNotice(`Removed sign-in record ${loginId}.`);
        await fetchDashboardData();
      }
    } catch {
      showNotice('Network error deleting sign-in record.', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkNotificationRead = async (id: string) => {
    try {
      const res = await fetch('/api/admin/notifications/read', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        await fetchDashboardData();
      }
    } catch {
      // Ignore network hiccup
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await fetch('/api/admin/notifications/read', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ all: true }),
      });
      if (res.ok) {
        showNotice('Marked all notifications as read.');
        await fetchDashboardData();
      }
    } catch {
      showNotice('Unable to mark notifications read.', true);
    }
  };

  const navigateTo = useCallback((section: AdminNavSection) => {
    setActiveSection(section);
    if (CUSTOMER_MANAGEMENT_SECTIONS.has(section)) {
      setCustomerGroupOpen(true);
    }
    setMobileNavOpen(false);
    setBellOpen(false);
    setProfileMenuOpen(false);
  }, []);

  if (!isOpen) return null;

  /* --------------------------------------------------------------------------
   * UNAUTHENTICATED LOGIN / FIRST-TIME SETUP VIEW
   * ------------------------------------------------------------------------ */
  if (!adminToken) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Draftline Admin Authentication"
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#061318]/95 p-4 backdrop-blur-sm"
      >
        <div className="w-full max-w-md border border-[#1B3A45] bg-[#0B2027] shadow-[0_30px_80px_rgba(0,0,0,0.75)]">
          <div className="flex items-center justify-between border-b border-[#16313B] bg-[#10171B] px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center border border-[#E15F09]/70 bg-[#C45308]/20">
                <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#EFA573]" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M4 4h11l5 5v11H4V4z" />
                  <path d="M14 4v6h6" />
                  <path d="M8 14h8M8 17h5" />
                </svg>
              </div>
              <div>
                <div className="font-display text-sm font-bold tracking-wide text-white">
                  DRAFTLINE
                </div>
                <div className="text-[11px] text-[#94A3B8]">Enterprise Operations Console</div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Admin Login"
              className="cursor-pointer border border-[#1B3A45] p-1.5 text-[#94A3B8] hover:border-[#E15F09] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-6">
            {checkingStatus ? (
              <div className="flex items-center justify-center gap-2 py-8 text-xs text-[#94A3B8]">
                <Loader2 className="h-4 w-4 animate-spin text-[#38BDF8]" />
                <span>Checking console security state...</span>
              </div>
            ) : !configured ? (
              <form onSubmit={handleBootstrap} className="space-y-4 text-xs">
                <div className="flex items-start gap-2.5 border border-[#1E4350] bg-[#071A21] p-3 text-[#CBD5E1]">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#38BDF8]" />
                  <div>
                    <div className="font-semibold text-white">Initialize Super Admin Access</div>
                    <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                      Set an enterprise passcode (8+ characters) to protect Draftline customer, quotation, and payment records.
                    </p>
                  </div>
                </div>
                {authError && (
                  <div className="flex items-center gap-2 border border-[#FB7185]/50 bg-[#2C0E16] px-3 py-2 text-[#FDA4AF]">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{authError}</span>
                  </div>
                )}
                <div>
                  <label className="mb-1 block text-[11px] text-[#94A3B8]">
                    Create Admin Passcode
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={passcodeInput}
                    onChange={(e) => setPasscodeInput(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="h-10 w-full border border-[#1B3A45] bg-[#071A21] px-3 text-white focus:border-[#E15F09] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-[#94A3B8]">
                    Confirm Admin Passcode
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={confirmPasscodeInput}
                    onChange={(e) => setConfirmPasscodeInput(e.target.value)}
                    placeholder="Re-enter passcode"
                    className="h-10 w-full border border-[#1B3A45] bg-[#071A21] px-3 text-white focus:border-[#E15F09] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 border border-[#E15F09] bg-[#C45308] font-semibold text-white hover:bg-[#E15F09] disabled:opacity-60"
                >
                  {authSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Configure &amp; Enter Console</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleSignIn} className="space-y-4 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-semibold text-white">
                    <KeyRound className="h-4 w-4 text-[#EFA573]" />
                    <span>Console Sign In</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setUseTeamEmailLogin((v) => !v);
                      setAuthError('');
                    }}
                    className="cursor-pointer text-[11px] text-[#38BDF8] hover:underline"
                  >
                    {useTeamEmailLogin ? 'Use Super Admin Passcode' : 'Team Member Login'}
                  </button>
                </div>

                {authError && (
                  <div className="flex items-center gap-2 border border-[#FB7185]/50 bg-[#2C0E16] px-3 py-2 text-[#FDA4AF]">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{authError}</span>
                  </div>
                )}

                {useTeamEmailLogin && (
                  <div>
                    <label className="mb-1 block text-[11px] text-[#94A3B8]">
                      Team Member Work Email
                    </label>
                    <input
                      type="email"
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="member@draftline.in"
                      className="h-10 w-full border border-[#1B3A45] bg-[#071A21] px-3 text-white focus:border-[#E15F09] focus:outline-none"
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-[11px] text-[#94A3B8]">
                    {useTeamEmailLogin ? 'Member Passcode' : 'Super Admin Passcode'}
                  </label>
                  <input
                    type="password"
                    required
                    autoFocus
                    value={passcodeInput}
                    onChange={(e) => setPasscodeInput(e.target.value)}
                    placeholder="Enter console passcode"
                    className="h-10 w-full border border-[#1B3A45] bg-[#071A21] px-3 text-white focus:border-[#E15F09] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 border border-[#E15F09] bg-[#C45308] font-semibold text-white hover:bg-[#E15F09] disabled:opacity-60"
                >
                  {authSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Sign In to Draftline Admin</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* --------------------------------------------------------------------------
   * FULL-SCREEN ENTERPRISE ADMIN WORKSPACE
   * ------------------------------------------------------------------------ */
  const pendingEnquiryCount = enquiries.filter(
    (e) => e.enquiryStage === 'New' || e.enquiryStage === 'Quotation Pending',
  ).length;
  const pendingQuotationCount = enquiries.filter(
    (e) => e.quotationStatus === 'pending' || e.quotationStatus === 'approved',
  ).length;
  const activeBreadcrumbs = SECTION_LABELS[activeSection];

  const customerSubNav: Array<{
    id: AdminNavSection;
    label: string;
    icon: typeof Users;
    count?: number;
  }> = [
    { id: 'customer-overview', label: 'Customer Overview', icon: UserCheck },
    { id: 'customers', label: 'All Customers', icon: Users, count: customers.length },
    { id: 'enquiries', label: 'Enquiries', icon: Inbox, count: pendingEnquiryCount || undefined },
    { id: 'quotations', label: 'Quotations', icon: FileText, count: pendingQuotationCount || undefined },
    { id: 'payments', label: 'Payments', icon: CreditCard },
    { id: 'projects', label: 'Projects', icon: FolderKanban, count: projects.length || undefined },
    { id: 'notifications', label: 'Notifications', icon: Bell, count: unreadCount || undefined },
  ];

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-[#10171B]">
      <div>
        {/* Brand Block */}
        <div className="flex h-14 items-center justify-between border-b border-[#16313B] px-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center border border-[#E15F09]/80 bg-[#C45308]/20">
              <svg
                viewBox="0 0 24 24"
                className="h-4 w-4 text-[#EFA573]"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path d="M4 4h11l5 5v11H4V4z" />
                <path d="M14 4v6h6" />
                <path d="M8 14h8M8 17h5" />
              </svg>
            </div>
            <div>
              <div className="font-display text-sm font-bold tracking-wider text-[#F8FAFC]">
                DRAFTLINE
              </div>
              <div className="text-[10px] tracking-wide text-[#94A3B8]">
                Engineering Operations
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="cursor-pointer p-1 text-[#94A3B8] hover:text-white lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Admin Sidebar Navigation" className="space-y-1 p-3 text-xs">
          {/* 1. Dashboard */}
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className={`flex w-full cursor-pointer items-center justify-between border px-3 py-2.5 text-left font-medium transition-colors ${
              activeSection === 'dashboard'
                ? 'border-[#E15F09]/60 bg-[#C45308]/20 text-white'
                : 'border-transparent text-[#CBD5E1] hover:bg-[#162228] hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <LayoutDashboard
                className={`h-4 w-4 ${activeSection === 'dashboard' ? 'text-[#EFA573]' : 'text-[#94A3B8]'}`}
              />
              <span>Dashboard</span>
            </span>
          </button>

          {/* Dedicated Special Records: Get In Touch & Portal Logins */}
          <div className="pt-2 pb-1">
            <div className="px-3 pb-1.5 font-mono-tech text-[10px] uppercase tracking-wider text-[#64748B]">
              Submissions &amp; Logins
            </div>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => navigateTo('get-in-touch')}
                className={`flex w-full cursor-pointer items-center justify-between border px-3 py-2.5 text-left font-medium transition-colors ${
                  activeSection === 'get-in-touch'
                    ? 'border-[#E15F09]/60 bg-[#C45308]/20 text-white'
                    : 'border-transparent text-[#CBD5E1] hover:bg-[#162228] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <MessageSquareText
                    className={`h-4 w-4 ${activeSection === 'get-in-touch' ? 'text-[#EFA573]' : 'text-[#38BDF8]'}`}
                  />
                  <span>Get In Touch</span>
                </span>
                <span className="font-mono-tech text-[10px] tabular-nums text-[#EFA573]">
                  {enquiries.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigateTo('logins')}
                className={`flex w-full cursor-pointer items-center justify-between border px-3 py-2.5 text-left font-medium transition-colors ${
                  activeSection === 'logins'
                    ? 'border-[#E15F09]/60 bg-[#C45308]/20 text-white'
                    : 'border-transparent text-[#CBD5E1] hover:bg-[#162228] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <LogIn
                    className={`h-4 w-4 ${activeSection === 'logins' ? 'text-[#EFA573]' : 'text-[#38BDF8]'}`}
                  />
                  <span>Logins</span>
                </span>
                <span className="font-mono-tech text-[10px] tabular-nums text-[#38BDF8]">
                  {logins.length}
                </span>
              </button>
            </div>
          </div>

          {/* 2. Customer Management Expandable Group */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setCustomerGroupOpen((v) => !v)}
              className={`flex w-full cursor-pointer items-center justify-between border px-3 py-2.5 text-left font-medium transition-colors ${
                CUSTOMER_MANAGEMENT_SECTIONS.has(activeSection)
                  ? 'border-[#1B3A45] bg-[#131F25] text-white'
                  : 'border-transparent text-[#CBD5E1] hover:bg-[#162228] hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Users
                  className={`h-4 w-4 ${
                    CUSTOMER_MANAGEMENT_SECTIONS.has(activeSection)
                      ? 'text-[#38BDF8]'
                      : 'text-[#94A3B8]'
                  }`}
                />
                <span>Customer Management</span>
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-[#94A3B8] transition-transform duration-150 ${
                  customerGroupOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            <AnimatePresence initial={false}>
              {customerGroupOpen && (
                <motion.div
                  initial={shouldReduceMotion ? false : { height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={shouldReduceMotion ? undefined : { height: 0, opacity: 0 }}
                  transition={{ duration: 0.16, ease: 'easeOut' }}
                  className="overflow-hidden"
                >
                  <div className="mt-1 space-y-0.5 border-l border-[#1B3A45] pl-2.5 ml-4">
                    {customerSubNav.map((sub) => {
                      const Icon = sub.icon;
                      const isActive = activeSection === sub.id;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => navigateTo(sub.id)}
                          className={`flex w-full cursor-pointer items-center justify-between border px-2.5 py-2 text-left transition-colors ${
                            isActive
                              ? 'border-[#E15F09]/60 bg-[#C45308]/20 font-semibold text-white'
                              : 'border-transparent text-[#94A3B8] hover:bg-[#162228] hover:text-white'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <Icon
                              className={`h-3.5 w-3.5 ${isActive ? 'text-[#EFA573]' : 'text-[#64748B]'}`}
                            />
                            <span>{sub.label}</span>
                          </span>
                          {typeof sub.count === 'number' && sub.count > 0 && (
                            <span
                              className={`font-mono-tech text-[10px] tabular-nums ${
                                sub.id === 'notifications'
                                  ? 'bg-[#C45308] px-1.5 py-0.5 text-white'
                                  : isActive
                                    ? 'text-[#EFA573]'
                                    : 'text-[#64748B]'
                              }`}
                            >
                              {sub.count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 3. Services & Orders */}
          <button
            type="button"
            onClick={() => navigateTo('services-orders')}
            className={`flex w-full cursor-pointer items-center gap-2.5 border px-3 py-2.5 text-left font-medium transition-colors ${
              activeSection === 'services-orders'
                ? 'border-[#E15F09]/60 bg-[#C45308]/20 text-white'
                : 'border-transparent text-[#CBD5E1] hover:bg-[#162228] hover:text-white'
            }`}
          >
            <Layers
              className={`h-4 w-4 ${activeSection === 'services-orders' ? 'text-[#EFA573]' : 'text-[#94A3B8]'}`}
            />
            <span>Services &amp; Orders</span>
          </button>

          {/* 4. Reports & Analytics */}
          <button
            type="button"
            onClick={() => navigateTo('reports')}
            className={`flex w-full cursor-pointer items-center gap-2.5 border px-3 py-2.5 text-left font-medium transition-colors ${
              activeSection === 'reports'
                ? 'border-[#E15F09]/60 bg-[#C45308]/20 text-white'
                : 'border-transparent text-[#CBD5E1] hover:bg-[#162228] hover:text-white'
            }`}
          >
            <BarChart3
              className={`h-4 w-4 ${activeSection === 'reports' ? 'text-[#EFA573]' : 'text-[#94A3B8]'}`}
            />
            <span>Reports &amp; Analytics</span>
          </button>

          {/* 5. Team & Access */}
          <button
            type="button"
            onClick={() => navigateTo('team')}
            className={`flex w-full cursor-pointer items-center gap-2.5 border px-3 py-2.5 text-left font-medium transition-colors ${
              activeSection === 'team'
                ? 'border-[#E15F09]/60 bg-[#C45308]/20 text-white'
                : 'border-transparent text-[#CBD5E1] hover:bg-[#162228] hover:text-white'
            }`}
          >
            <Shield
              className={`h-4 w-4 ${activeSection === 'team' ? 'text-[#EFA573]' : 'text-[#94A3B8]'}`}
            />
            <span>Team &amp; Access</span>
          </button>

          {/* 6. Settings */}
          <button
            type="button"
            onClick={() => navigateTo('settings')}
            className={`flex w-full cursor-pointer items-center gap-2.5 border px-3 py-2.5 text-left font-medium transition-colors ${
              activeSection === 'settings'
                ? 'border-[#E15F09]/60 bg-[#C45308]/20 text-white'
                : 'border-transparent text-[#CBD5E1] hover:bg-[#162228] hover:text-white'
            }`}
          >
            <Settings
              className={`h-4 w-4 ${activeSection === 'settings' ? 'text-[#EFA573]' : 'text-[#94A3B8]'}`}
            />
            <span>Settings</span>
          </button>
        </nav>
      </div>

      {/* Sidebar Bottom Controls */}
      <div className="space-y-2 border-t border-[#16313B] p-3 text-xs">
        <button
          type="button"
          onClick={onClose}
          className="flex w-full cursor-pointer items-center justify-center gap-1.5 border border-[#1B3A45] bg-[#071A21] py-2 text-[#CBD5E1] hover:border-[#38BDF8] hover:text-white"
        >
          <span>Return to Website</span>
        </button>
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="flex w-full cursor-pointer items-center justify-center gap-1.5 border border-[#3B1B22] bg-[#1D0F13] py-2 text-[#FDA4AF] hover:border-[#FB7185]"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Draftline Admin Console"
      className="fixed inset-0 z-50 flex bg-[#061318] text-[#F8FAFC]"
    >
      {/* Desktop Left Sidebar */}
      <aside className="hidden w-[260px] shrink-0 border-r border-[#16313B] bg-[#10171B] lg:block">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      <AnimatePresence>
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/70"
              onClick={() => setMobileNavOpen(false)}
            />
            <motion.aside
              initial={shouldReduceMotion ? false : { x: -260 }}
              animate={{ x: 0 }}
              exit={shouldReduceMotion ? undefined : { x: -260 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="relative z-10 w-[260px] border-r border-[#16313B] bg-[#10171B]"
            >
              {renderSidebarContent()}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Right Main Column: Top Bar + Active Section */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navigation Bar */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-[#16313B] bg-[#10171B] px-4 lg:px-7">
          {/* Breadcrumbs */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="cursor-pointer border border-[#1B3A45] p-1.5 text-[#CBD5E1] hover:text-white lg:hidden"
              aria-label="Open admin navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => navigateTo('dashboard')}
                className="cursor-pointer text-[#94A3B8] hover:text-white"
              >
                Draftline Console
              </button>
              {activeBreadcrumbs.group && (
                <>
                  <ChevronRight className="h-3.5 w-3.5 text-[#475569]" />
                  <span className="hidden text-[#94A3B8] sm:inline">
                    {activeBreadcrumbs.group}
                  </span>
                </>
              )}
              <ChevronRight className="h-3.5 w-3.5 text-[#475569]" />
              <span className="font-semibold text-[#F8FAFC]">{activeBreadcrumbs.title}</span>
            </nav>
          </div>

          {/* Right Action Controls: Refresh, Notification Bell, Admin Profile Dropdown */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void fetchDashboardData()}
              disabled={loadingData}
              title="Refresh live records"
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 border border-[#1B3A45] bg-[#0B2027] px-2.5 text-xs text-[#CBD5E1] hover:border-[#38BDF8] hover:text-white"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin text-[#38BDF8]' : ''}`} />
              <span className="hidden sm:inline">Sync</span>
            </button>

            {/* Notification Bell + Dropdown */}
            <div ref={bellRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setBellOpen((v) => !v);
                  setProfileMenuOpen(false);
                }}
                aria-label="Notifications"
                className="relative flex h-8 w-8 cursor-pointer items-center justify-center border border-[#1B3A45] bg-[#0B2027] text-[#CBD5E1] hover:border-[#E15F09] hover:text-white"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="font-mono-tech absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center bg-[#C45308] px-1 text-[9px] font-bold text-white">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              {bellOpen && (
                <div className="absolute right-0 mt-2 w-80 border border-[#1B3A45] bg-[#0B2027] shadow-2xl z-40">
                  <div className="flex items-center justify-between border-b border-[#16313B] bg-[#10171B] px-3.5 py-2.5 text-xs">
                    <span className="font-semibold text-white">
                      Notifications ({unreadCount} unread)
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => void handleMarkAllRead()}
                        className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-[#38BDF8] hover:underline"
                      >
                        <CheckCheck className="h-3 w-3" />
                        Mark all
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 divide-y divide-[#132C36] overflow-y-auto text-xs">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-center text-[#94A3B8]">
                        No notifications recorded yet.
                      </div>
                    ) : (
                      notifications.slice(0, 6).map((n) => (
                        <div
                          key={n.id}
                          onClick={() => {
                            if (!n.isRead) void handleMarkNotificationRead(n.id);
                          }}
                          className={`cursor-pointer px-3.5 py-2.5 hover:bg-[#102932] ${
                            n.isRead ? 'opacity-65' : 'bg-[#0E2730]/50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-white">{n.title}</span>
                            {!n.isRead && (
                              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#E15F09]" />
                            )}
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-[11px] text-[#94A3B8]">
                            {n.message}
                          </p>
                          <div className="mt-1 font-mono-tech text-[10px] text-[#64748B]">
                            {formatDateTime(n.createdAt)}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="border-t border-[#16313B] bg-[#10171B] px-3.5 py-2 text-center">
                    <button
                      type="button"
                      onClick={() => navigateTo('notifications')}
                      className="cursor-pointer text-[11px] font-medium text-[#EFA573] hover:underline"
                    >
                      Open Notification Center
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Admin Profile Dropdown */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((v) => !v);
                  setBellOpen(false);
                }}
                className="flex cursor-pointer items-center gap-2.5 border border-[#1B3A45] bg-[#0B2027] px-2.5 py-1 hover:border-[#E15F09]"
              >
                <div className="flex h-6 w-6 items-center justify-center border border-[#E15F09]/70 bg-[#C45308]/25 font-mono-tech text-[10px] font-bold text-[#EFA573]">
                  {getInitials(adminProfile.name)}
                </div>
                <div className="hidden text-left sm:block">
                  <div className="text-[11px] font-semibold leading-tight text-white">
                    {adminProfile.name}
                  </div>
                  <div className="text-[10px] leading-tight text-[#38BDF8]">
                    {adminProfile.role}
                  </div>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-[#94A3B8]" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 border border-[#1B3A45] bg-[#0B2027] py-1 text-xs shadow-2xl z-40">
                  <div className="border-b border-[#16313B] px-3.5 py-2.5">
                    <div className="font-semibold text-white">{adminProfile.name}</div>
                    <div className="text-[11px] text-[#94A3B8]">{adminProfile.email}</div>
                    <div className="mt-1 inline-block border border-[#1E4350] bg-[#071A21] px-1.5 py-0.5 font-mono-tech text-[10px] text-[#38BDF8]">
                      {adminProfile.role}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateTo('team')}
                    className="flex w-full cursor-pointer items-center gap-2 px-3.5 py-2 text-left text-[#CBD5E1] hover:bg-[#102932] hover:text-white"
                  >
                    <Shield className="h-3.5 w-3.5 text-[#94A3B8]" />
                    <span>Team &amp; Access</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('settings')}
                    className="flex w-full cursor-pointer items-center gap-2 px-3.5 py-2 text-left text-[#CBD5E1] hover:bg-[#102932] hover:text-white"
                  >
                    <Settings className="h-3.5 w-3.5 text-[#94A3B8]" />
                    <span>Settings &amp; Integrations</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex w-full cursor-pointer items-center gap-2 px-3.5 py-2 text-left text-[#CBD5E1] hover:bg-[#102932] hover:text-white"
                  >
                    <X className="h-3.5 w-3.5 text-[#94A3B8]" />
                    <span>Return to Website</span>
                  </button>
                  <div className="my-1 border-t border-[#16313B]" />
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className="flex w-full cursor-pointer items-center gap-2 px-3.5 py-2 text-left text-[#FDA4AF] hover:bg-[#2A1016]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Logout Session</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace Scroll Area */}
        <main className="flex-1 overflow-y-auto bg-[#061318] p-4 sm:p-6 lg:p-7">
          {notice && (
            <div
              className={`mb-4 flex items-center justify-between gap-3 border px-4 py-2.5 text-xs ${
                notice.isError
                  ? 'border-[#FB7185]/50 bg-[#2A0F17] text-[#FDA4AF]'
                  : 'border-[#34D399]/50 bg-[#08221C] text-[#A7F3D0]'
              }`}
            >
              <span className="flex items-center gap-2">
                {notice.isError ? (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                )}
                <span>{notice.text}</span>
              </span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="cursor-pointer opacity-80 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {activeSection === 'dashboard' && (
            <DashboardOverviewView
              enquiries={enquiries}
              customers={customers}
              payments={payments}
              projects={projects}
              onNavigate={navigateTo}
              onInspectEnquiry={(item) => setInspectingEnquiry(item)}
              onManageQuotation={(item) => setManagingQuotation(item)}
            />
          )}

          {activeSection === 'get-in-touch' && (
            <GetInTouchSectionView
              enquiries={enquiries}
              adminToken={adminToken}
              onInspectEnquiry={(item) => setInspectingEnquiry(item)}
              onManageQuotation={(item) => setManagingQuotation(item)}
              onStageChange={handleStageChange}
              onDeleteEnquiry={handleDeleteEnquiry}
              busyId={busyId}
            />
          )}

          {activeSection === 'logins' && (
            <LoginsSectionView
              logins={logins}
              enquiries={enquiries}
              customers={customers}
              onSelectCustomer={(c) => setSelectedCustomerKey(c.key)}
              onInspectEnquiry={(item) => setInspectingEnquiry(item)}
              onDeleteLogin={(loginId) => void handleDeleteLogin(loginId)}
              busyId={busyId}
            />
          )}

          {activeSection === 'customer-overview' && (
            <CustomerOverviewView
              customers={customers}
              logins={logins}
              onSelectCustomer={(c) => setSelectedCustomerKey(c.key)}
              onDeleteLogin={(loginId) => void handleDeleteLogin(loginId)}
              busyId={busyId}
            />
          )}

          {activeSection === 'customers' && (
            <AllCustomersView
              customers={customers}
              onSelectCustomer={(c) => setSelectedCustomerKey(c.key)}
            />
          )}

          {activeSection === 'enquiries' && (
            <EnquiriesView
              enquiries={enquiries}
              adminToken={adminToken}
              onInspectEnquiry={(item) => setInspectingEnquiry(item)}
              onCreateEnquiry={handleCreateEnquiry}
              onStageChange={handleStageChange}
              onDeleteEnquiry={handleDeleteEnquiry}
              busyId={busyId}
            />
          )}

          {activeSection === 'quotations' && (
            <QuotationsView
              enquiries={enquiries}
              onManageQuotation={(item) => setManagingQuotation(item)}
              onCreateQuotation={handleCreateQuotation}
              onApproveQuotation={handleApproveQuotation}
              onRejectQuotation={handleRejectQuotation}
              busyId={busyId}
            />
          )}

          {activeSection === 'payments' && (
            <PaymentsView
              payments={payments}
              onResendReceipt={handleResendReceipt}
              busyId={busyId}
            />
          )}

          {activeSection === 'projects' && (
            <ProjectsView
              projects={projects}
              enquiries={enquiries}
              teamMembers={teamMembers}
              adminToken={adminToken}
              selectedProject={selectedProject}
              onSelectProject={(proj) => setSelectedProject(proj)}
              onRefresh={() => fetchDashboardData()}
              onNotify={showNotice}
            />
          )}

          {activeSection === 'notifications' && (
            <NotificationsView
              notifications={notifications}
              emails={emails}
              onMarkRead={handleMarkNotificationRead}
              onMarkAllRead={handleMarkAllRead}
            />
          )}

          {activeSection === 'services-orders' && (
            <ServicesOrdersView
              enquiries={enquiries}
              onInspectEnquiry={(item) => setInspectingEnquiry(item)}
            />
          )}

          {activeSection === 'reports' && (
            <ReportsAnalyticsView
              enquiries={enquiries}
              customers={customers}
              payments={payments}
              projects={projects}
            />
          )}

          {activeSection === 'team' && (
            <TeamAccessView
              members={teamMembers}
              currentRole={adminProfile.role}
              adminToken={adminToken}
              onRefresh={() => fetchDashboardData()}
              onNotify={showNotice}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              overview={overview}
              adminToken={adminToken}
              onNotify={showNotice}
            />
          )}
        </main>
      </div>

      {/* Drawers & Detail Modals */}
      {selectedCustomer && (
        <CustomerProfileDrawer
          customer={selectedCustomer}
          onClose={() => setSelectedCustomerKey(null)}
          onToggleStatus={(key, nextStatus) => void handleToggleCustomerStatus(key, nextStatus)}
          onInspectEnquiry={(item) => {
            setSelectedCustomerKey(null);
            setInspectingEnquiry(item);
          }}
          onOpenProject={(proj) => {
            setSelectedCustomerKey(null);
            setActiveSection('projects');
            setCustomerGroupOpen(true);
            setSelectedProject(proj);
          }}
        />
      )}

      {inspectingEnquiry && (
        <EnquiryDetailDrawer
          key={inspectingEnquiry.referenceId}
          item={inspectingEnquiry}
          adminToken={adminToken}
          onClose={() => setInspectingEnquiry(null)}
          onRefresh={() => fetchDashboardData()}
          onNotify={showNotice}
        />
      )}

      {managingQuotation && (
        <QuotationDetailModal
          key={managingQuotation.referenceId}
          item={managingQuotation}
          adminToken={adminToken}
          onClose={() => setManagingQuotation(null)}
          onRefresh={() => fetchDashboardData()}
          onNotify={showNotice}
        />
      )}
    </div>
  );
}
