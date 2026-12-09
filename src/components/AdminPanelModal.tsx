import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Database,
  Download,
  Edit3,
  Eye,
  FileText,
  IndianRupee,
  KeyRound,
  Loader2,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react';

interface AdminPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type AdminTab =
  | 'overview'
  | 'intouch'
  | 'enquiries'
  | 'quotations'
  | 'logins'
  | 'slots'
  | 'emails'
  | 'settings';

type QuotationStatus = 'none' | 'pending' | 'approved' | 'rejected' | 'paid';

export interface AdminEnquiryItem {
  referenceId: string;
  name: string;
  email: string;
  phone: string;
  whatsapp: string;
  city: string;
  address: string;
  pincode?: string;
  qualification: string;
  qualificationStream: string;
  organizationName: string;
  service: string;
  projectType: string;
  selectedProjectId: string;
  selectedProjectTitle: string;
  callDate: string | null;
  callSlot: string | null;
  message: string;
  isQuotationRequest: boolean;
  quotationStatus: QuotationStatus;
  quotedCostInr: number | null;
  deliveryDate: string | null;
  feeInr: number | null;
  paymentMethod: string | null;
  approvedAt: string | null;
  paidAt: string | null;
  confirmationEmailSent: boolean;
  confirmationEmailSentAt: string | null;
  submittedAt: string;
  details: Record<string, unknown>;
}

interface AdminLoginItem {
  loginId: string;
  name: string;
  phone: string;
  email: string;
  loggedInAt: string;
}

interface AdminEmailLogItem {
  referenceId: string;
  to: string;
  subject: string;
  costInr: number;
  deliveryDate: string;
  provider: string;
  sent: boolean;
  loggedAt: string;
}

interface DatabaseOverview {
  totalEnquiries: number;
  quotationRequests: number;
  pendingQuotations: number;
  approvedQuotations: number;
  paidQuotations: number;
  rejectedQuotations: number;
  paidRevenueInr: number;
  bookedCallsCount: number;
  totalLogins: number;
  totalEmails: number;
  storage: {
    supabaseConfigured: boolean;
    supabaseHasServiceRole: boolean;
    supabaseSynced: boolean;
    supabaseWarning: string | null;
    emailProvider: 'resend' | 'smtp' | 'log-only';
    passcodeSource: 'env' | 'configured';
    razorpayConfigured?: boolean;
    razorpayMode?: 'test' | 'live' | null;
  };
}

const SERVICE_OPTIONS = [
  'Projects & Prototyping',
  'Technical Documentation',
  'Idea Validation & Market Feasibility',
  'Intellectual Property Support',
  'Website Development',
  'Social Media & Digital Marketing',
  'Multiple Services / General Enquiry',
];

const QUOTATION_SERVICES = new Set([
  'Projects & Prototyping',
  'Intellectual Property Support',
  'Website Development',
  'Social Media & Digital Marketing',
]);

const CALL_SLOT_LIST = [
  '10:00 AM – 10:30 AM',
  '11:00 AM – 11:30 AM',
  '12:00 PM – 12:30 PM',
  '01:00 PM – 01:30 PM',
  '02:00 PM – 02:30 PM',
  '03:00 PM – 03:30 PM',
  '04:00 PM – 04:30 PM',
  '05:00 PM – 05:30 PM',
  '06:00 PM – 06:30 PM',
];

function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return iso;
  return new Date(parsed).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getEnquiryPincode(item: AdminEnquiryItem): string {
  if (typeof item.pincode === 'string' && item.pincode.trim()) {
    return item.pincode.trim();
  }
  const detailPin = item.details?.pincode;
  return typeof detailPin === 'string' ? detailPin.trim() : '';
}

function isQuotationItem(item: AdminEnquiryItem): boolean {
  if (item.projectType === 'Ready-Made Project') return false;
  if (item.isQuotationRequest || item.quotationStatus !== 'none') return true;
  if (item.service === 'Projects & Prototyping') return item.projectType === 'Build Custom Project';
  return QUOTATION_SERVICES.has(item.service);
}

function csvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  return `"${str.replace(/"/g, '""')}"`;
}

function downloadCsvFile(filename: string, headers: string[], rows: Array<Array<unknown>>) {
  const csv = [headers.map(csvCell).join(','), ...rows.map((r) => r.map(csvCell).join(','))].join(
    '\n',
  );
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function AdminPanelModal({ isOpen, onClose }: AdminPanelModalProps) {
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [configured, setConfigured] = useState(true);
  const [passcode, setPasscode] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [loadingData, setLoadingData] = useState(false);
  const [globalError, setGlobalError] = useState('');
  const [globalNotice, setGlobalNotice] = useState('');

  const [overview, setOverview] = useState<DatabaseOverview | null>(null);
  const [enquiries, setEnquiries] = useState<AdminEnquiryItem[]>([]);
  const [logins, setLogins] = useState<AdminLoginItem[]>([]);
  const [emails, setEmails] = useState<AdminEmailLogItem[]>([]);

  // Enquiry & Quotation filters
  const [searchQuery, setSearchQuery] = useState('');
  const [serviceFilter, setServiceFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | QuotationStatus>('all');
  const [loginSearch, setLoginSearch] = useState('');
  const [slotDate, setSlotDate] = useState(todayIsoDate);

  // Inline approval / edit / delete states
  const [approvingRef, setApprovingRef] = useState<string | null>(null);
  const [costInput, setCostInput] = useState('');
  const [dateInput, setDateInput] = useState(todayIsoDate);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteRef, setConfirmDeleteRef] = useState<string | null>(null);
  const [confirmDeleteLoginId, setConfirmDeleteLoginId] = useState<string | null>(null);

  // Edit / inspect record drawer
  const [editingItem, setEditingItem] = useState<AdminEnquiryItem | null>(null);
  const [editForm, setEditForm] = useState({
    name: '',
    email: '',
    phone: '',
    whatsapp: '',
    city: '',
    address: '',
    pincode: '',
    qualification: '',
    qualificationStream: '',
    organizationName: '',
    service: '',
    quotationStatus: 'none' as QuotationStatus,
    quotedCostInr: '',
    deliveryDate: '',
    feeInr: '',
    paymentMethod: '',
    callDate: '',
    callSlot: '',
    message: '',
  });
  const [savingEdit, setSavingEdit] = useState(false);

  // Create new enquiry modal section
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    email: '',
    phone: '',
    city: 'Bengaluru',
    service: SERVICE_OPTIONS[0],
    projectType: 'Build Custom Project',
    quotationStatus: 'pending' as QuotationStatus,
    quotedCostInr: '',
    deliveryDate: todayIsoDate(),
    message: '',
  });
  const [creatingRecord, setCreatingRecord] = useState(false);

  // Settings: change passcode
  const [oldPassInput, setOldPassInput] = useState('');
  const [newPassInput, setNewPassInput] = useState('');
  const [confirmPassInput, setConfirmPassInput] = useState('');
  const [changingPasscode, setChangingPasscode] = useState(false);

  const fetchAdminStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const res = await fetch('/api/admin/status');
      const data = (await res.json()) as { ok?: boolean; configured?: boolean };
      if (res.ok && data.ok) {
        setConfigured(Boolean(data.configured));
      }
    } catch {
      // Keep default
    } finally {
      setStatusLoading(false);
    }
  }, []);

  const fetchAllDatabaseData = useCallback(async (tokenToUse: string) => {
    setLoadingData(true);
    setGlobalError('');
    try {
      const headers = { Authorization: `Bearer ${tokenToUse}` };
      const [ovRes, enqRes, logRes, emailRes] = await Promise.all([
        fetch('/api/admin/database/overview', { headers }),
        fetch('/api/admin/enquiries', { headers }),
        fetch('/api/admin/logins', { headers }),
        fetch('/api/admin/emails', { headers }),
      ]);

      if (ovRes.status === 401 || enqRes.status === 401) {
        setAdminToken(null);
        setGlobalError('Admin session expired. Please sign in again.');
        return;
      }

      const [ovJson, enqJson, logJson, emailJson] = (await Promise.all([
        ovRes.json(),
        enqRes.json(),
        logRes.json(),
        emailRes.json(),
      ])) as [
        { ok?: boolean; overview?: DatabaseOverview; error?: string },
        { ok?: boolean; enquiries?: AdminEnquiryItem[]; error?: string },
        { ok?: boolean; logins?: AdminLoginItem[]; error?: string },
        { ok?: boolean; emails?: AdminEmailLogItem[]; error?: string },
      ];

      if (ovJson.ok && ovJson.overview) setOverview(ovJson.overview);
      if (enqJson.ok && Array.isArray(enqJson.enquiries)) setEnquiries(enqJson.enquiries);
      if (logJson.ok && Array.isArray(logJson.logins)) setLogins(logJson.logins);
      if (emailJson.ok && Array.isArray(emailJson.emails)) setEmails(emailJson.emails);
    } catch {
      setGlobalError('Network error while loading database records.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setAuthError('');
    setGlobalError('');
    setGlobalNotice('');
    if (adminToken) {
      void fetchAllDatabaseData(adminToken);
    } else {
      void fetchAdminStatus();
    }
  }, [isOpen, adminToken, fetchAdminStatus, fetchAllDatabaseData]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !authSubmitting && !busyId && !savingEdit && !creatingRecord) {
        if (editingItem) {
          setEditingItem(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, authSubmitting, busyId, savingEdit, creatingRecord, editingItem, onClose]);

  async function handleAdminAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthError('');
    const trimmed = passcode.trim();
    if (!configured && trimmed.length < 8) {
      setAuthError('Please set a passcode of at least 8 characters.');
      return;
    }
    if (configured && !trimmed) {
      setAuthError('Please enter your admin passcode.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const endpoint = configured ? '/api/admin/login' : '/api/admin/bootstrap';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: trimmed }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; token?: string };
      if (!res.ok || !data.ok || !data.token) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setPasscode('');
      setConfigured(true);
      setAdminToken(data.token);
      void fetchAllDatabaseData(data.token);
    } catch {
      setAuthError('Network error during authentication.');
    } finally {
      setAuthSubmitting(false);
    }
  }

  function handleAdminLogout() {
    const token = adminToken;
    setAdminToken(null);
    setEnquiries([]);
    setLogins([]);
    setEmails([]);
    setOverview(null);
    setEditingItem(null);
    setApprovingRef(null);
    if (token) {
      fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
  }

  function openEditDrawer(item: AdminEnquiryItem) {
    setEditingItem(item);
    setEditForm({
      name: item.name,
      email: item.email,
      phone: item.phone,
      whatsapp: item.whatsapp || '',
      city: item.city || '',
      address: item.address || '',
      pincode: getEnquiryPincode(item),
      qualification: item.qualification || '',
      qualificationStream: item.qualificationStream || '',
      organizationName: item.organizationName || '',
      service: item.service,
      quotationStatus: item.quotationStatus,
      quotedCostInr: item.quotedCostInr !== null ? String(item.quotedCostInr) : '',
      deliveryDate: item.deliveryDate || '',
      feeInr: item.feeInr !== null ? String(item.feeInr) : '',
      paymentMethod: item.paymentMethod || '',
      callDate: item.callDate || '',
      callSlot: item.callSlot || '',
      message: item.message,
    });
    setGlobalError('');
    setGlobalNotice('');
  }

  async function handleSaveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!adminToken || !editingItem) return;
    setSavingEdit(true);
    setGlobalError('');
    setGlobalNotice('');

    try {
      const payload = {
        name: editForm.name.trim(),
        email: editForm.email.trim(),
        phone: editForm.phone.trim(),
        whatsapp: editForm.whatsapp.trim(),
        city: editForm.city.trim(),
        address: editForm.address.trim(),
        pincode: editForm.pincode.trim(),
        qualification: editForm.qualification.trim(),
        qualificationStream: editForm.qualificationStream.trim(),
        organizationName: editForm.organizationName.trim(),
        service: editForm.service,
        quotationStatus: editForm.quotationStatus,
        quotedCostInr: editForm.quotedCostInr.trim() ? Number(editForm.quotedCostInr) : null,
        deliveryDate: editForm.deliveryDate.trim() || null,
        feeInr: editForm.feeInr.trim() ? Number(editForm.feeInr) : null,
        paymentMethod: editForm.paymentMethod.trim() || null,
        callDate: editForm.callDate.trim() || null,
        callSlot: editForm.callSlot.trim() || null,
        message: editForm.message.trim(),
      };

      const res = await fetch(
        `/api/admin/enquiries/${encodeURIComponent(editingItem.referenceId)}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify(payload),
        },
      );
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        enquiry?: AdminEnquiryItem;
      };
      if (!res.ok || !data.ok || !data.enquiry) {
        setGlobalError(data.error || 'Unable to save changes.');
        return;
      }
      setEditingItem(null);
      setGlobalNotice(`Record ${data.enquiry.referenceId} updated.`);
      window.dispatchEvent(new CustomEvent('draftline:quotations-updated'));
      await fetchAllDatabaseData(adminToken);
    } catch {
      setGlobalError('Network error while saving record.');
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleConfirmApprove(referenceId: string) {
    if (!adminToken) return;
    const costNum = Number(costInput);
    if (!Number.isInteger(costNum) || costNum <= 0) {
      setGlobalError('Enter a valid whole-rupee cost greater than zero.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
      setGlobalError('Choose a valid delivery date.');
      return;
    }

    setBusyId(referenceId);
    setGlobalError('');
    setGlobalNotice('');
    try {
      const res = await fetch(
        `/api/admin/quotations/${encodeURIComponent(referenceId)}/approve`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ costInr: costNum, deliveryDate: dateInput }),
        },
      );
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        quotation?: AdminEnquiryItem;
      };
      if (!res.ok || !data.ok || !data.quotation) {
        setGlobalError(data.error || 'Unable to approve quotation.');
        return;
      }
      setApprovingRef(null);
      setCostInput('');
      setGlobalNotice(
        `Approved ${referenceId} for ₹${costNum.toLocaleString('en-IN')} · Delivery ${dateInput}.`,
      );
      window.dispatchEvent(new CustomEvent('draftline:quotations-updated'));
      await fetchAllDatabaseData(adminToken);
    } catch {
      setGlobalError('Network error while approving quotation.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleReject(referenceId: string) {
    if (!adminToken) return;
    setBusyId(referenceId);
    setGlobalError('');
    setGlobalNotice('');
    try {
      const res = await fetch(
        `/api/admin/quotations/${encodeURIComponent(referenceId)}/reject`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` },
        },
      );
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setGlobalError(data.error || 'Unable to reject quotation.');
        return;
      }
      if (approvingRef === referenceId) setApprovingRef(null);
      setGlobalNotice(`Quotation ${referenceId} marked as rejected.`);
      window.dispatchEvent(new CustomEvent('draftline:quotations-updated'));
      await fetchAllDatabaseData(adminToken);
    } catch {
      setGlobalError('Network error while rejecting quotation.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteEnquiry(referenceId: string) {
    if (!adminToken) return;
    setBusyId(referenceId);
    setGlobalError('');
    setGlobalNotice('');
    try {
      const res = await fetch(`/api/admin/enquiries/${encodeURIComponent(referenceId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setGlobalError(data.error || 'Unable to delete record.');
        return;
      }
      setConfirmDeleteRef(null);
      if (editingItem?.referenceId === referenceId) setEditingItem(null);
      setGlobalNotice(`Deleted enquiry ${referenceId}.`);
      window.dispatchEvent(new CustomEvent('draftline:quotations-updated'));
      await fetchAllDatabaseData(adminToken);
    } catch {
      setGlobalError('Network error while deleting record.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreateEnquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!adminToken) return;
    setCreatingRecord(true);
    setGlobalError('');
    setGlobalNotice('');
    try {
      const res = await fetch('/api/admin/enquiries', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          ...createForm,
          quotedCostInr: createForm.quotedCostInr ? Number(createForm.quotedCostInr) : null,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        enquiry?: AdminEnquiryItem;
      };
      if (!res.ok || !data.ok || !data.enquiry) {
        setGlobalError(data.error || 'Unable to create record.');
        return;
      }
      setShowCreateForm(false);
      setCreateForm({
        name: '',
        email: '',
        phone: '',
        city: 'Bengaluru',
        service: SERVICE_OPTIONS[0],
        projectType: 'Build Custom Project',
        quotationStatus: 'pending',
        quotedCostInr: '',
        deliveryDate: todayIsoDate(),
        message: '',
      });
      setGlobalNotice(`Created new record ${data.enquiry.referenceId}.`);
      await fetchAllDatabaseData(adminToken);
    } catch {
      setGlobalError('Network error while creating record.');
    } finally {
      setCreatingRecord(false);
    }
  }

  async function handleDeleteLogin(loginId: string) {
    if (!adminToken) return;
    setBusyId(loginId);
    setGlobalError('');
    setGlobalNotice('');
    try {
      const res = await fetch(`/api/admin/logins/${encodeURIComponent(loginId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setGlobalError(data.error || 'Unable to delete login entry.');
        return;
      }
      setConfirmDeleteLoginId(null);
      setGlobalNotice(`Deleted login record ${loginId}.`);
      await fetchAllDatabaseData(adminToken);
    } catch {
      setGlobalError('Network error while deleting login record.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleReleaseSlot(referenceId: string) {
    if (!adminToken) return;
    setBusyId(referenceId);
    setGlobalError('');
    setGlobalNotice('');
    try {
      const res = await fetch(`/api/admin/enquiries/${encodeURIComponent(referenceId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ callDate: null, callSlot: null }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setGlobalError(data.error || 'Unable to release call slot.');
        return;
      }
      setGlobalNotice(`Released call slot for ${referenceId}.`);
      await fetchAllDatabaseData(adminToken);
    } catch {
      setGlobalError('Network error while releasing call slot.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleResendEmail(referenceId: string) {
    if (!adminToken) return;
    setBusyId(`email-${referenceId}`);
    setGlobalError('');
    setGlobalNotice('');
    try {
      const res = await fetch(`/api/admin/emails/${encodeURIComponent(referenceId)}/resend`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; note?: string };
      if (!res.ok || !data.ok) {
        setGlobalError(data.error || 'Unable to dispatch confirmation email.');
        return;
      }
      setGlobalNotice(data.note || `Confirmation email processed for ${referenceId}.`);
      await fetchAllDatabaseData(adminToken);
    } catch {
      setGlobalError('Network error while sending email.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleChangePasscode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!adminToken) return;
    setGlobalError('');
    setGlobalNotice('');
    if (newPassInput.trim().length < 8) {
      setGlobalError('New passcode must be at least 8 characters.');
      return;
    }
    if (newPassInput.trim() !== confirmPassInput.trim()) {
      setGlobalError('New passcode and confirmation do not match.');
      return;
    }
    setChangingPasscode(true);
    try {
      const res = await fetch('/api/admin/change-passcode', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          oldPasscode: oldPassInput.trim(),
          newPasscode: newPassInput.trim(),
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; message?: string };
      if (!res.ok || !data.ok) {
        setGlobalError(data.error || 'Unable to update admin passcode.');
        return;
      }
      setOldPassInput('');
      setNewPassInput('');
      setConfirmPassInput('');
      setGlobalNotice(data.message || 'Admin passcode updated.');
    } catch {
      setGlobalError('Network error while updating passcode.');
    } finally {
      setChangingPasscode(false);
    }
  }

  const quotationList = useMemo(
    () => enquiries.filter((item) => isQuotationItem(item)),
    [enquiries],
  );

  const filteredEnquiries = useMemo(() => {
    const source = activeTab === 'quotations' ? quotationList : enquiries;
    const q = searchQuery.trim().toLowerCase();
    return source.filter((item) => {
      if (serviceFilter !== 'all' && item.service !== serviceFilter) return false;
      if (statusFilter !== 'all' && item.quotationStatus !== statusFilter) return false;
      if (!q) return true;
      const pincode = getEnquiryPincode(item).toLowerCase();
      return (
        item.referenceId.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q) ||
        item.whatsapp.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q) ||
        item.address.toLowerCase().includes(q) ||
        pincode.includes(q) ||
        item.qualification.toLowerCase().includes(q) ||
        item.qualificationStream.toLowerCase().includes(q) ||
        item.organizationName.toLowerCase().includes(q) ||
        item.service.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q)
      );
    });
  }, [activeTab, enquiries, quotationList, searchQuery, serviceFilter, statusFilter]);

  const filteredLogins = useMemo(() => {
    const q = loginSearch.trim().toLowerCase();
    if (!q) return logins;
    return logins.filter(
      (item) =>
        item.loginId.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q),
    );
  }, [logins, loginSearch]);

  const slotsForSelectedDate = useMemo(() => {
    const map = new Map<string, AdminEnquiryItem>();
    for (const item of enquiries) {
      if (item.callDate === slotDate && item.callSlot) {
        map.set(item.callSlot, item);
      }
    }
    return map;
  }, [enquiries, slotDate]);

  function exportInTouchCsv() {
    downloadCsvFile(
      `draftline-in-touch-${todayIsoDate()}.csv`,
      [
        'Identity',
        'Reference ID',
        'Name',
        'Phone',
        'Email',
        'WhatsApp Number',
        'City',
        'Address',
        'Pincode',
        'Your Profile',
        'Your Field of Study / Work',
        'Name of Organization',
        'Service Required',
        'Message',
        'Submitted At',
      ],
      filteredEnquiries.map((item) => [
        'IN TOUCH',
        item.referenceId,
        item.name,
        item.phone,
        item.email,
        item.whatsapp,
        item.city,
        item.address,
        getEnquiryPincode(item),
        item.qualification,
        item.qualificationStream,
        item.organizationName,
        item.service,
        item.message,
        item.submittedAt,
      ]),
    );
  }

  function exportEnquiriesCsv() {
    downloadCsvFile(
      `draftline-enquiries-${todayIsoDate()}.csv`,
      [
        'Reference ID',
        'Name',
        'Email',
        'Phone',
        'WhatsApp',
        'City',
        'Address',
        'Pincode',
        'Profile',
        'Field of Study / Work',
        'Organization',
        'Service',
        'Project Type',
        'Quotation Status',
        'Quoted Cost (INR)',
        'Delivery Date',
        'Fee Paid (INR)',
        'Payment Method',
        'Call Date',
        'Call Slot',
        'Message',
        'Submitted At',
      ],
      filteredEnquiries.map((item) => [
        item.referenceId,
        item.name,
        item.email,
        item.phone,
        item.whatsapp,
        item.city,
        item.address,
        getEnquiryPincode(item),
        item.qualification,
        item.qualificationStream,
        item.organizationName,
        item.service,
        item.projectType,
        item.quotationStatus,
        item.quotedCostInr ?? '',
        item.deliveryDate ?? '',
        item.feeInr ?? '',
        item.paymentMethod ?? '',
        item.callDate ?? '',
        item.callSlot ?? '',
        item.message,
        item.submittedAt,
      ]),
    );
  }

  function exportLoginsCsv() {
    downloadCsvFile(
      `draftline-logins-${todayIsoDate()}.csv`,
      ['Login ID', 'Name', 'Phone', 'Email', 'Logged In At'],
      filteredLogins.map((item) => [
        item.loginId,
        item.name,
        item.phone,
        item.email,
        item.loggedInAt,
      ]),
    );
  }

  const pendingBadge = quotationList.filter(
    (q) => q.quotationStatus === 'pending' || q.quotationStatus === 'none',
  ).length;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="admin-console-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={() => {
            if (!authSubmitting && !busyId && !savingEdit && !creatingRecord) onClose();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-xs sm:p-5"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-console-title"
            initial={{ opacity: 0, y: 10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.985 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className={`relative flex max-h-[92vh] w-full flex-col overflow-hidden border border-white/15 border-t-2 border-t-[#E15F09] bg-[#0B0B0D] text-white shadow-[0_28px_80px_rgba(0,0,0,0.85)] ${
              adminToken ? 'max-w-6xl' : 'max-w-md'
            }`}
          >
            {/* Header Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#121215] px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center border border-[#C45308]/60 bg-[#C45308]/15">
                  <Database className="h-4 w-4 text-[#EFA573]" aria-hidden="true" />
                </div>
                <div>
                  <h2
                    id="admin-console-title"
                    className="font-display text-base font-bold tracking-tight text-white sm:text-lg"
                  >
                    {adminToken ? 'Draftline Database Console' : 'Admin Database Access'}
                  </h2>
                  {adminToken && overview && (
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono-tech text-[10px] uppercase tracking-wider text-[#B4B4B4]">
                      <span
                        className={`inline-flex items-center gap-1 ${
                          overview.storage.supabaseSynced ? 'text-emerald-400' : 'text-[#EFA573]'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            overview.storage.supabaseSynced ? 'bg-emerald-400' : 'bg-[#E15F09]'
                          }`}
                        />
                        {overview.storage.supabaseSynced
                          ? 'Supabase Connected'
                          : overview.storage.supabaseConfigured
                            ? 'Local + Pending SQL Sync'
                            : 'Local Server Storage'}
                      </span>
                      <span>·</span>
                      <span>Mail: {overview.storage.emailProvider}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {adminToken && (
                  <>
                    <button
                      type="button"
                      onClick={() => void fetchAllDatabaseData(adminToken)}
                      disabled={loadingData}
                      className="inline-flex h-8 cursor-pointer items-center gap-1.5 border border-white/15 bg-[#080808] px-2.5 text-xs font-medium text-[#D4D4D4] transition-colors hover:border-[#E15F09] hover:text-white disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                      <span className="hidden sm:inline">Refresh</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleAdminLogout}
                      className="inline-flex h-8 cursor-pointer items-center gap-1.5 border border-white/15 bg-[#080808] px-2.5 text-xs font-medium text-[#D4D4D4] transition-colors hover:border-[#E15F09] hover:text-[#EFA573]"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">Lock</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  aria-label="Close admin panel"
                  disabled={authSubmitting || Boolean(busyId) || savingEdit || creatingRecord}
                  onClick={onClose}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center border border-white/15 bg-[#080808] text-[#B4B4B4] transition-colors hover:border-[#E15F09] hover:text-white disabled:opacity-50"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {!adminToken ? (
              <form onSubmit={handleAdminAuth} className="space-y-4 p-6">
                <p className="text-xs leading-relaxed text-[#B4B4B4]">
                  {statusLoading
                    ? 'Checking admin configuration...'
                    : configured
                      ? 'Enter your admin passcode to manage enquiries, quotation approvals, user logins, call slots, and confirmation emails.'
                      : 'First-time setup: create a secure admin passcode (minimum 8 characters) to unlock the database management panel.'}
                </p>

                <div>
                  <label
                    htmlFor="admin-passcode"
                    className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#D4D4D4]"
                  >
                    <KeyRound className="h-3.5 w-3.5 text-[#EFA573]" aria-hidden="true" />
                    <span>{configured ? 'Admin Passcode' : 'Create Admin Passcode'}</span>
                  </label>
                  <input
                    id="admin-passcode"
                    type="password"
                    required
                    value={passcode}
                    onChange={(e) => {
                      setPasscode(e.target.value);
                      if (authError) setAuthError('');
                    }}
                    placeholder={configured ? 'Enter passcode' : 'Minimum 8 characters'}
                    className="mt-1.5 h-[42px] w-full border border-white/15 bg-[#070709] px-3.5 text-sm text-white placeholder:text-white/35 focus:border-[#E15F09] focus:outline-none focus:ring-1 focus:ring-[#E15F09]/30"
                  />
                </div>

                {authError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 border border-[#FCA5A5]/45 bg-[#FCA5A5]/10 p-3 text-xs text-[#FEE2E2]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FCA5A5]" aria-hidden="true" />
                    <p>{authError}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting || statusLoading}
                  className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 border border-[#EFA573]/30 bg-gradient-to-r from-[#C45308] via-[#D35908] to-[#C45308] px-5 py-2.5 text-sm font-bold text-white transition-all hover:from-[#E15F09] hover:to-[#E15F09] disabled:opacity-60"
                >
                  {authSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Verifying...
                    </>
                  ) : configured ? (
                    'Unlock Database Console'
                  ) : (
                    'Save Passcode & Unlock Console'
                  )}
                </button>
              </form>
            ) : (
              <>
                {/* Navigation Tabs */}
                <div className="flex items-center gap-1 overflow-x-auto border-b border-white/10 bg-[#0F0F12] px-4 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:px-6">
                  {(
                    [
                      { id: 'overview', label: 'Overview', icon: Database },
                      {
                        id: 'intouch',
                        label: `IN TOUCH (${enquiries.length})`,
                        icon: FileText,
                      },
                      {
                        id: 'enquiries',
                        label: `Enquiries (${enquiries.length})`,
                        icon: ShieldCheck,
                      },
                      {
                        id: 'quotations',
                        label: `Quotations${pendingBadge > 0 ? ` (${pendingBadge} pending)` : ''}`,
                        icon: IndianRupee,
                      },
                      { id: 'logins', label: `Logins (${logins.length})`, icon: Users },
                      { id: 'slots', label: 'Call Slots', icon: Clock },
                      { id: 'emails', label: `Emails (${emails.length})`, icon: Mail },
                      { id: 'settings', label: 'Settings', icon: Settings },
                    ] as const
                  ).map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(tab.id);
                          setGlobalError('');
                          setGlobalNotice('');
                        }}
                        className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? 'border-[#E15F09] bg-[#C45308] text-white'
                            : 'border-transparent bg-transparent text-[#B4B4B4] hover:border-white/15 hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Main Scrollable Content Area */}
                <div className="flex-1 overflow-y-auto p-5 sm:p-6">
                  {globalError && (
                    <div
                      role="alert"
                      className="mb-4 flex items-start justify-between gap-3 border border-[#FCA5A5]/45 bg-[#FCA5A5]/10 p-3 text-xs text-[#FEE2E2]"
                    >
                      <div className="flex items-start gap-2">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FCA5A5]" />
                        <span>{globalError}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setGlobalError('')}
                        className="cursor-pointer text-[#FCA5A5] hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  {globalNotice && (
                    <div
                      role="status"
                      className="mb-4 flex items-start justify-between gap-3 border border-emerald-500/45 bg-emerald-500/10 p-3 text-xs text-emerald-200"
                    >
                      <div className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        <span>{globalNotice}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setGlobalNotice('')}
                        className="cursor-pointer text-emerald-300 hover:text-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}

                  {/* TAB 1: OVERVIEW */}
                  {activeTab === 'overview' && (
                    <div className="space-y-6">
                      {overview?.storage.supabaseConfigured &&
                        !overview.storage.supabaseSynced && (
                          <div className="border border-[#E15F09]/50 bg-[#C45308]/10 p-4 text-xs leading-relaxed text-[#EFA573]">
                            <p className="font-semibold text-white">
                              Supabase Admin RPCs Pending Migration
                            </p>
                            <p className="mt-1 text-[#D4D4D4]">
                              Run the updated <code className="font-mono-tech text-white">supabase/schema.sql</code> in your Supabase SQL Editor so remote Supabase reads, edits, approvals, and deletions sync live alongside local server storage.
                            </p>
                          </div>
                        )}

                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                        {[
                          {
                            label: 'Total Enquiries',
                            value: overview?.totalEnquiries ?? enquiries.length,
                            sub: 'All submitted records',
                          },
                          {
                            label: 'Pending Quotes',
                            value: overview?.pendingQuotations ?? pendingBadge,
                            sub: 'Awaiting cost & date',
                            highlight: (overview?.pendingQuotations ?? pendingBadge) > 0,
                          },
                          {
                            label: 'Approved Quotes',
                            value: overview?.approvedQuotations ?? 0,
                            sub: 'Ready for client payment',
                          },
                          {
                            label: 'Paid Orders Revenue',
                            value: `₹${(overview?.paidRevenueInr ?? 0).toLocaleString('en-IN')}`,
                            sub: `${overview?.paidQuotations ?? 0} paid quotation(s)`,
                          },
                          {
                            label: 'Booked Call Slots',
                            value: overview?.bookedCallsCount ?? 0,
                            sub: 'Active 1:1 schedule entries',
                          },
                          {
                            label: 'User Logins',
                            value: overview?.totalLogins ?? logins.length,
                            sub: 'Registered client sessions',
                          },
                          {
                            label: 'Email Receipts',
                            value: overview?.totalEmails ?? emails.length,
                            sub: 'Confirmation dispatches',
                          },
                          {
                            label: 'Rejected Quotes',
                            value: overview?.rejectedQuotations ?? 0,
                            sub: 'Closed quotation requests',
                          },
                        ].map((card) => (
                          <div
                            key={card.label}
                            className={`border p-4 ${
                              card.highlight
                                ? 'border-[#E15F09]/60 bg-[#C45308]/10'
                                : 'border-white/10 bg-[#121215]'
                            }`}
                          >
                            <div className="font-mono-tech text-[10px] uppercase tracking-wider text-[#B4B4B4]">
                              {card.label}
                            </div>
                            <div className="mt-1.5 font-display text-2xl font-bold text-white">
                              {card.value}
                            </div>
                            <div className="mt-1 text-[11px] text-[#9A9A9A]">{card.sub}</div>
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        <div className="border border-white/10 bg-[#121215] p-5">
                          <h3 className="font-display text-sm font-bold text-white">
                            Quick Database Actions
                          </h3>
                          <p className="mt-1 text-xs text-[#B4B4B4]">
                            Jump directly to pending approvals, add manual database entries, or export CSV snapshots.
                          </p>
                          <div className="mt-4 flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => setActiveTab('intouch')}
                              className="inline-flex cursor-pointer items-center gap-1.5 border border-[#E15F09] bg-[#C45308] px-3 py-2 text-xs font-semibold text-white hover:bg-[#E15F09]"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              <span>IN TOUCH Records ({enquiries.length})</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveTab('quotations');
                                setStatusFilter('pending');
                              }}
                              className="inline-flex cursor-pointer items-center gap-1.5 border border-white/15 bg-[#080808] px-3 py-2 text-xs font-semibold text-white hover:border-[#E15F09]"
                            >
                              <IndianRupee className="h-3.5 w-3.5 text-[#EFA573]" />
                              <span>Review Pending Quotations ({pendingBadge})</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveTab('enquiries');
                                setShowCreateForm(true);
                              }}
                              className="inline-flex cursor-pointer items-center gap-1.5 border border-white/15 bg-[#080808] px-3 py-2 text-xs font-semibold text-white hover:border-[#E15F09]"
                            >
                              <Plus className="h-3.5 w-3.5 text-[#EFA573]" />
                              <span>Add New Enquiry</span>
                            </button>
                            <button
                              type="button"
                              onClick={exportEnquiriesCsv}
                              className="inline-flex cursor-pointer items-center gap-1.5 border border-white/15 bg-[#080808] px-3 py-2 text-xs font-semibold text-[#D4D4D4] hover:border-white/40 hover:text-white"
                            >
                              <Download className="h-3.5 w-3.5 text-[#EFA573]" />
                              <span>Export Enquiries CSV</span>
                            </button>
                            <button
                              type="button"
                              onClick={exportLoginsCsv}
                              className="inline-flex cursor-pointer items-center gap-1.5 border border-white/15 bg-[#080808] px-3 py-2 text-xs font-semibold text-[#D4D4D4] hover:border-white/40 hover:text-white"
                            >
                              <Download className="h-3.5 w-3.5 text-[#EFA573]" />
                              <span>Export Logins CSV</span>
                            </button>
                          </div>
                        </div>

                        <div className="border border-white/10 bg-[#121215] p-5">
                          <h3 className="font-display text-sm font-bold text-white">
                            Storage & Mail Diagnostics
                          </h3>
                          <dl className="mt-3 space-y-2 text-xs">
                            <div className="flex justify-between border-b border-white/5 pb-1.5">
                              <dt className="text-[#9A9A9A]">Supabase Env</dt>
                              <dd className="font-mono-tech text-white">
                                {overview?.storage.supabaseConfigured ? 'Configured' : 'Not Set'}
                              </dd>
                            </div>
                            <div className="flex justify-between border-b border-white/5 pb-1.5">
                              <dt className="text-[#9A9A9A]">Supabase Remote Sync</dt>
                              <dd className="font-mono-tech text-white">
                                {overview?.storage.supabaseSynced ? 'Active' : 'Fallback Only'}
                              </dd>
                            </div>
                            <div className="flex justify-between border-b border-white/5 pb-1.5">
                              <dt className="text-[#9A9A9A]">Email Transport</dt>
                              <dd className="font-mono-tech uppercase text-[#EFA573]">
                                {overview?.storage.emailProvider || 'log-only'}
                              </dd>
                            </div>
                            <div className="flex justify-between border-b border-white/5 pb-1.5">
                              <dt className="text-[#9A9A9A]">Razorpay Gateway</dt>
                              <dd className="font-mono-tech uppercase text-white">
                                {overview?.storage.razorpayConfigured
                                  ? overview.storage.razorpayMode === 'test'
                                    ? 'Test Mode'
                                    : 'Live Mode'
                                  : 'Not Set'}
                              </dd>
                            </div>
                            <div className="flex justify-between">
                              <dt className="text-[#9A9A9A]">Passcode Source</dt>
                              <dd className="font-mono-tech uppercase text-white">
                                {overview?.storage.passcodeSource || 'configured'}
                              </dd>
                            </div>
                          </dl>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: IN TOUCH (GET IN TOUCH CONTACT FIELDS) */}
                  {activeTab === 'intouch' && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3 border border-[#C45308]/50 bg-[#121215] p-4">
                        <div className="flex items-center gap-3">
                          <span className="border border-[#E15F09] bg-[#C45308] px-2.5 py-1 font-mono-tech text-[11px] font-bold tracking-widest text-white">
                            IN TOUCH
                          </span>
                          <div>
                            <h3 className="font-display text-sm font-bold text-white">
                              Contact Form Submissions
                            </h3>
                            <p className="text-[11px] text-[#9A9A9A]">
                              Complete client details submitted from the Get In Touch form.
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono-tech text-[11px] text-[#9A9A9A]">
                            {filteredEnquiries.length} record
                            {filteredEnquiries.length === 1 ? '' : 's'}
                          </span>
                          <button
                            type="button"
                            onClick={exportInTouchCsv}
                            className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-white/15 bg-[#080808] px-3 text-xs font-medium text-[#D4D4D4] hover:border-[#E15F09] hover:text-white"
                          >
                            <Download className="h-3.5 w-3.5 text-[#EFA573]" />
                            <span>Export IN TOUCH CSV</span>
                          </button>
                        </div>
                      </div>

                      {/* Search & Service Filter */}
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="relative min-w-full flex-1 sm:min-w-[220px] sm:max-w-sm">
                          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9A9A9A]" />
                          <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search name, email, phone, pincode, organization..."
                            className="h-9 w-full border border-white/15 bg-[#070709] pl-8 pr-3 text-xs text-white placeholder:text-white/35 focus:border-[#E15F09] focus:outline-none"
                          />
                        </div>

                        <select
                          aria-label="Filter IN TOUCH records by service"
                          value={serviceFilter}
                          onChange={(e) => setServiceFilter(e.target.value)}
                          className="h-9 border border-white/15 bg-[#070709] px-2.5 text-xs text-white focus:border-[#E15F09] focus:outline-none"
                        >
                          <option value="all">All Services</option>
                          {SERVICE_OPTIONS.map((svc) => (
                            <option key={svc} value={svc}>
                              {svc}
                            </option>
                          ))}
                        </select>
                      </div>

                      {loadingData && enquiries.length === 0 ? (
                        <div className="flex items-center justify-center gap-2 border border-white/10 bg-[#121215] py-12 text-xs text-[#B4B4B4]">
                          <Loader2 className="h-4 w-4 animate-spin text-[#EFA573]" />
                          <span>Loading IN TOUCH records...</span>
                        </div>
                      ) : filteredEnquiries.length === 0 ? (
                        <div className="border border-white/10 bg-[#121215] p-8 text-center text-xs text-[#9A9A9A]">
                          No IN TOUCH submissions match your current search or filter.
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {filteredEnquiries.map((item) => {
                            const pincode = getEnquiryPincode(item);
                            const isBusy = busyId === item.referenceId;
                            const isConfirmingDelete = confirmDeleteRef === item.referenceId;

                            return (
                              <div
                                key={`intouch-${item.referenceId}`}
                                className="border border-white/12 border-l-2 border-l-[#E15F09] bg-[#121215] p-4"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="border border-[#E15F09] bg-[#C45308] px-2 py-0.5 font-mono-tech text-[10px] font-bold tracking-wider text-white">
                                      IN TOUCH
                                    </span>
                                    <span className="border border-[#C45308]/60 bg-[#C45308]/15 px-2 py-0.5 font-mono-tech text-[11px] font-semibold text-[#EFA573]">
                                      {item.referenceId}
                                    </span>
                                    <span className="text-xs font-semibold text-white">
                                      {item.service}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono-tech text-[10px] text-[#8E8E95]">
                                      {formatDateTime(item.submittedAt)}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => openEditDrawer(item)}
                                      className="inline-flex cursor-pointer items-center gap-1 border border-white/15 bg-[#080808] px-2.5 py-1 text-[11px] font-medium text-[#D4D4D4] hover:border-[#E15F09] hover:text-white"
                                    >
                                      <Edit3 className="h-3 w-3 text-[#EFA573]" />
                                      <span>Edit</span>
                                    </button>
                                    {!isConfirmingDelete ? (
                                      <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => setConfirmDeleteRef(item.referenceId)}
                                        className="inline-flex cursor-pointer items-center gap-1 border border-white/10 px-2 py-1 text-[11px] text-[#9A9A9A] hover:border-[#FCA5A5]/60 hover:text-[#FCA5A5]"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </button>
                                    ) : (
                                      <div className="flex items-center gap-1">
                                        <button
                                          type="button"
                                          disabled={isBusy}
                                          onClick={() =>
                                            void handleDeleteEnquiry(item.referenceId)
                                          }
                                          className="cursor-pointer border border-red-500 bg-red-600/80 px-2 py-1 text-[10px] font-semibold text-white"
                                        >
                                          Confirm
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setConfirmDeleteRef(null)}
                                          className="cursor-pointer border border-white/15 px-2 py-1 text-[10px] text-[#B4B4B4]"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                </div>

                                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                                  <div className="border border-white/8 bg-[#09090B] px-3 py-2">
                                    <div className="font-mono-tech text-[10px] uppercase tracking-wider text-[#8E8E95]">
                                      Name
                                    </div>
                                    <div className="mt-0.5 text-xs font-semibold text-white">
                                      {item.name || '—'}
                                    </div>
                                  </div>
                                  <div className="border border-white/8 bg-[#09090B] px-3 py-2">
                                    <div className="font-mono-tech text-[10px] uppercase tracking-wider text-[#8E8E95]">
                                      Phone
                                    </div>
                                    <div className="mt-0.5 text-xs font-semibold text-white">
                                      {item.phone || '—'}
                                    </div>
                                  </div>
                                  <div className="border border-white/8 bg-[#09090B] px-3 py-2">
                                    <div className="font-mono-tech text-[10px] uppercase tracking-wider text-[#8E8E95]">
                                      Email
                                    </div>
                                    <div className="mt-0.5 break-all text-xs font-medium text-white">
                                      {item.email || '—'}
                                    </div>
                                  </div>
                                  <div className="border border-white/8 bg-[#09090B] px-3 py-2">
                                    <div className="font-mono-tech text-[10px] uppercase tracking-wider text-[#8E8E95]">
                                      WhatsApp Number
                                    </div>
                                    <div className="mt-0.5 text-xs text-[#E8E6E6]">
                                      {item.whatsapp || '—'}
                                    </div>
                                  </div>
                                  <div className="border border-white/8 bg-[#09090B] px-3 py-2">
                                    <div className="font-mono-tech text-[10px] uppercase tracking-wider text-[#8E8E95]">
                                      City
                                    </div>
                                    <div className="mt-0.5 text-xs text-[#E8E6E6]">
                                      {item.city || '—'}
                                    </div>
                                  </div>
                                  <div className="border border-white/8 bg-[#09090B] px-3 py-2">
                                    <div className="font-mono-tech text-[10px] uppercase tracking-wider text-[#8E8E95]">
                                      Pincode
                                    </div>
                                    <div className="mt-0.5 font-mono-tech text-xs font-semibold text-[#EFA573]">
                                      {pincode || '—'}
                                    </div>
                                  </div>
                                  <div className="border border-white/8 bg-[#09090B] px-3 py-2 sm:col-span-2 lg:col-span-3">
                                    <div className="font-mono-tech text-[10px] uppercase tracking-wider text-[#8E8E95]">
                                      Address
                                    </div>
                                    <div className="mt-0.5 text-xs text-[#E8E6E6]">
                                      {item.address || '—'}
                                    </div>
                                  </div>
                                  <div className="border border-white/8 bg-[#09090B] px-3 py-2">
                                    <div className="font-mono-tech text-[10px] uppercase tracking-wider text-[#8E8E95]">
                                      Your Profile
                                    </div>
                                    <div className="mt-0.5 text-xs text-[#E8E6E6]">
                                      {item.qualification || '—'}
                                    </div>
                                  </div>
                                  <div className="border border-white/8 bg-[#09090B] px-3 py-2">
                                    <div className="font-mono-tech text-[10px] uppercase tracking-wider text-[#8E8E95]">
                                      Field of Study / Work
                                    </div>
                                    <div className="mt-0.5 text-xs text-[#E8E6E6]">
                                      {item.qualificationStream || '—'}
                                    </div>
                                  </div>
                                  <div className="border border-white/8 bg-[#09090B] px-3 py-2">
                                    <div className="font-mono-tech text-[10px] uppercase tracking-wider text-[#8E8E95]">
                                      Name of Organization
                                    </div>
                                    <div className="mt-0.5 text-xs text-[#E8E6E6]">
                                      {item.organizationName || '—'}
                                    </div>
                                  </div>
                                  <div className="border border-white/8 bg-[#09090B] px-3 py-2 sm:col-span-2 lg:col-span-3">
                                    <div className="font-mono-tech text-[10px] uppercase tracking-wider text-[#8E8E95]">
                                      Message
                                    </div>
                                    <div className="mt-0.5 whitespace-pre-wrap text-xs leading-relaxed text-white">
                                      {item.message || '—'}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 3 & 4: ENQUIRIES & QUOTATIONS */}
                  {(activeTab === 'enquiries' || activeTab === 'quotations') && (
                    <div className="space-y-4">
                      {/* Controls Bar */}
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-1 flex-wrap items-center gap-2">
                          <div className="relative min-w-full flex-1 sm:min-w-[210px] sm:max-w-xs">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9A9A9A]" />
                            <input
                              type="text"
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                              placeholder="Search Ref ID, name, email, phone..."
                              className="h-9 w-full border border-white/15 bg-[#070709] pl-8 pr-3 text-xs text-white placeholder:text-white/35 focus:border-[#E15F09] focus:outline-none"
                            />
                          </div>

                          <select
                            aria-label="Filter by service"
                            value={serviceFilter}
                            onChange={(e) => setServiceFilter(e.target.value)}
                            className="h-9 border border-white/15 bg-[#070709] px-2.5 text-xs text-white focus:border-[#E15F09] focus:outline-none"
                          >
                            <option value="all">All Services</option>
                            {SERVICE_OPTIONS.map((svc) => (
                              <option key={svc} value={svc}>
                                {svc}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setShowCreateForm((v) => !v)}
                            className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-[#E15F09] bg-[#C45308] px-3 text-xs font-semibold text-white hover:bg-[#E15F09]"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            <span>{showCreateForm ? 'Close Form' : 'Add Record'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={exportEnquiriesCsv}
                            className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-white/15 bg-[#080808] px-3 text-xs font-medium text-[#D4D4D4] hover:border-white/40 hover:text-white"
                          >
                            <Download className="h-3.5 w-3.5 text-[#EFA573]" />
                            <span>CSV</span>
                          </button>
                        </div>
                      </div>

                      {/* Status Filter Pills */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5">
                          {(
                            activeTab === 'quotations'
                              ? (['all', 'pending', 'approved', 'paid', 'rejected'] as const)
                              : (['all', 'pending', 'approved', 'paid', 'rejected', 'none'] as const)
                          ).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() => setStatusFilter(st)}
                              className={`cursor-pointer border px-2.5 py-1 font-mono-tech text-[10px] uppercase tracking-wider transition-colors ${
                                statusFilter === st
                                  ? 'border-[#E15F09] bg-[#C45308] text-white'
                                  : 'border-white/15 bg-[#121215] text-[#B4B4B4] hover:border-white/35 hover:text-white'
                              }`}
                            >
                              {st === 'none' ? 'Standard' : st}
                            </button>
                          ))}
                        </div>
                        <span className="font-mono-tech text-[11px] text-[#9A9A9A]">
                          {filteredEnquiries.length} record{filteredEnquiries.length === 1 ? '' : 's'}
                        </span>
                      </div>

                      {/* Add New Enquiry / Quotation Panel */}
                      {showCreateForm && (
                        <form
                          onSubmit={handleCreateEnquiry}
                          className="space-y-3 border border-[#C45308]/60 bg-[#121215] p-4"
                        >
                          <div className="flex items-center justify-between border-b border-white/10 pb-2">
                            <h3 className="font-display text-sm font-bold text-white">
                              Create New Database Record
                            </h3>
                            <button
                              type="button"
                              onClick={() => setShowCreateForm(false)}
                              className="cursor-pointer text-xs text-[#9A9A9A] hover:text-white"
                            >
                              Cancel
                            </button>
                          </div>
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                            <input
                              type="text"
                              required
                              placeholder="Full Name *"
                              value={createForm.name}
                              onChange={(e) =>
                                setCreateForm((p) => ({ ...p, name: e.target.value }))
                              }
                              className="h-9 border border-white/15 bg-[#070709] px-3 text-xs text-white focus:border-[#E15F09] focus:outline-none"
                            />
                            <input
                              type="email"
                              required
                              placeholder="Email Address *"
                              value={createForm.email}
                              onChange={(e) =>
                                setCreateForm((p) => ({ ...p, email: e.target.value }))
                              }
                              className="h-9 border border-white/15 bg-[#070709] px-3 text-xs text-white focus:border-[#E15F09] focus:outline-none"
                            />
                            <input
                              type="tel"
                              required
                              placeholder="10-Digit Phone *"
                              value={createForm.phone}
                              onChange={(e) =>
                                setCreateForm((p) => ({ ...p, phone: e.target.value }))
                              }
                              className="h-9 border border-white/15 bg-[#070709] px-3 text-xs text-white focus:border-[#E15F09] focus:outline-none"
                            />
                            <select
                              value={createForm.service}
                              onChange={(e) =>
                                setCreateForm((p) => ({ ...p, service: e.target.value }))
                              }
                              className="h-9 border border-white/15 bg-[#070709] px-3 text-xs text-white focus:border-[#E15F09] focus:outline-none"
                            >
                              {SERVICE_OPTIONS.map((svc) => (
                                <option key={svc} value={svc}>
                                  {svc}
                                </option>
                              ))}
                            </select>
                            <select
                              value={createForm.quotationStatus}
                              onChange={(e) =>
                                setCreateForm((p) => ({
                                  ...p,
                                  quotationStatus: e.target.value as QuotationStatus,
                                }))
                              }
                              className="h-9 border border-white/15 bg-[#070709] px-3 text-xs text-white focus:border-[#E15F09] focus:outline-none"
                            >
                              <option value="pending">Quotation: Pending</option>
                              <option value="approved">Quotation: Approved</option>
                              <option value="paid">Quotation: Paid</option>
                              <option value="none">Standard Enquiry (None)</option>
                            </select>
                            <input
                              type="text"
                              placeholder="City"
                              value={createForm.city}
                              onChange={(e) =>
                                setCreateForm((p) => ({ ...p, city: e.target.value }))
                              }
                              className="h-9 border border-white/15 bg-[#070709] px-3 text-xs text-white focus:border-[#E15F09] focus:outline-none"
                            />
                          </div>
                          {(createForm.quotationStatus === 'approved' ||
                            createForm.quotationStatus === 'paid') && (
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              <input
                                type="number"
                                min={1}
                                required
                                placeholder="Cost (INR) *"
                                value={createForm.quotedCostInr}
                                onChange={(e) =>
                                  setCreateForm((p) => ({ ...p, quotedCostInr: e.target.value }))
                                }
                                className="h-9 border border-white/15 bg-[#070709] px-3 text-xs text-white focus:border-[#E15F09] focus:outline-none"
                              />
                              <input
                                type="date"
                                required
                                value={createForm.deliveryDate}
                                onChange={(e) =>
                                  setCreateForm((p) => ({ ...p, deliveryDate: e.target.value }))
                                }
                                className="h-9 border border-white/15 bg-[#070709] px-3 text-xs text-white [color-scheme:dark] focus:border-[#E15F09] focus:outline-none"
                              />
                            </div>
                          )}
                          <textarea
                            required
                            rows={2}
                            placeholder="Project brief or requirement details *"
                            value={createForm.message}
                            onChange={(e) =>
                              setCreateForm((p) => ({ ...p, message: e.target.value }))
                            }
                            className="w-full border border-white/15 bg-[#070709] p-2.5 text-xs text-white focus:border-[#E15F09] focus:outline-none"
                          />
                          <div className="flex justify-end">
                            <button
                              type="submit"
                              disabled={creatingRecord}
                              className="inline-flex cursor-pointer items-center gap-1.5 border border-[#E15F09] bg-[#C45308] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#E15F09] disabled:opacity-50"
                            >
                              {creatingRecord ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Plus className="h-3.5 w-3.5" />
                              )}
                              <span>Save Record</span>
                            </button>
                          </div>
                        </form>
                      )}

                      {/* Records List */}
                      {loadingData && enquiries.length === 0 ? (
                        <div className="flex items-center justify-center gap-2 border border-white/10 bg-[#121215] py-12 text-xs text-[#B4B4B4]">
                          <Loader2 className="h-4 w-4 animate-spin text-[#EFA573]" />
                          <span>Loading database records...</span>
                        </div>
                      ) : filteredEnquiries.length === 0 ? (
                        <div className="border border-white/10 bg-[#121215] p-8 text-center text-xs text-[#9A9A9A]">
                          No enquiries match your current search or filter.
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          {filteredEnquiries.map((item) => {
                            const isApprovingThis = approvingRef === item.referenceId;
                            const isBusy = busyId === item.referenceId;
                            const isConfirmingDelete = confirmDeleteRef === item.referenceId;
                            const canQuoteApprove =
                              isQuotationItem(item) &&
                              item.quotationStatus !== 'paid' &&
                              item.quotationStatus !== 'rejected';

                            return (
                              <div
                                key={item.referenceId}
                                className="border border-white/10 bg-[#121215] p-4 transition-colors hover:border-white/25"
                              >
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="border border-[#C45308]/60 bg-[#C45308]/15 px-2 py-0.5 font-mono-tech text-[11px] font-semibold text-[#EFA573]">
                                        {item.referenceId}
                                      </span>
                                      <span className="text-sm font-bold text-white">
                                        {item.projectType
                                          ? `${item.service} · ${item.projectType}`
                                          : item.service}
                                      </span>
                                      {item.selectedProjectTitle && (
                                        <span className="text-xs text-[#EFA573]">
                                          ({item.selectedProjectTitle})
                                        </span>
                                      )}
                                    </div>
                                    <p className="mt-1 text-xs text-[#D4D4D4]">
                                      <span className="font-semibold text-white">{item.name}</span> ·{' '}
                                      {item.email} · {item.phone}
                                      {item.city ? ` · ${item.city}` : ''}
                                    </p>
                                    <p className="mt-1 line-clamp-2 text-xs text-[#9A9A9A]">
                                      {item.message}
                                    </p>
                                  </div>

                                  <div className="flex flex-col items-end gap-1">
                                    <span
                                      className={`border px-2 py-0.5 font-mono-tech text-[10px] uppercase tracking-wider ${
                                        item.quotationStatus === 'paid'
                                          ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                                          : item.quotationStatus === 'approved'
                                            ? 'border-[#E15F09] bg-[#C45308]/25 text-[#EFA573]'
                                            : item.quotationStatus === 'rejected'
                                              ? 'border-[#FCA5A5]/50 bg-[#FCA5A5]/10 text-[#FCA5A5]'
                                              : item.quotationStatus === 'pending'
                                                ? 'border-amber-400/50 bg-amber-400/15 text-amber-200'
                                                : 'border-white/20 bg-white/5 text-[#B4B4B4]'
                                      }`}
                                    >
                                      {item.quotationStatus === 'none'
                                        ? 'standard'
                                        : item.quotationStatus}
                                    </span>
                                    <span className="font-mono-tech text-[10px] text-[#7A7A7A]">
                                      {formatDateTime(item.submittedAt)}
                                    </span>
                                  </div>
                                </div>

                                {(item.quotedCostInr ||
                                  item.feeInr ||
                                  item.deliveryDate ||
                                  item.callDate) && (
                                  <div className="mt-2.5 flex flex-wrap items-center gap-4 border-t border-white/10 pt-2 text-xs text-[#E8E6E6]">
                                    {(item.quotedCostInr ?? item.feeInr) && (
                                      <span className="inline-flex items-center gap-1 font-semibold">
                                        <IndianRupee className="h-3.5 w-3.5 text-[#EFA573]" />
                                        {(item.quotedCostInr ?? item.feeInr)!.toLocaleString(
                                          'en-IN',
                                        )}
                                        {item.paymentMethod ? ` (${item.paymentMethod})` : ''}
                                      </span>
                                    )}
                                    {item.deliveryDate && (
                                      <span className="inline-flex items-center gap-1.5">
                                        <Calendar className="h-3.5 w-3.5 text-[#EFA573]" />
                                        Delivery: {item.deliveryDate}
                                      </span>
                                    )}
                                    {item.callDate && item.callSlot && (
                                      <span className="inline-flex items-center gap-1.5 text-[#D4D4D4]">
                                        <Clock className="h-3.5 w-3.5 text-[#EFA573]" />
                                        {item.callDate} · {item.callSlot}
                                      </span>
                                    )}
                                  </div>
                                )}

                                {/* Action Row */}
                                {!isApprovingThis && (
                                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                      {canQuoteApprove && (
                                        <>
                                          <button
                                            type="button"
                                            disabled={isBusy}
                                            onClick={() => {
                                              setApprovingRef(item.referenceId);
                                              setCostInput(
                                                item.quotedCostInr
                                                  ? String(item.quotedCostInr)
                                                  : '',
                                              );
                                              setDateInput(item.deliveryDate || todayIsoDate());
                                              setGlobalError('');
                                            }}
                                            className="inline-flex cursor-pointer items-center gap-1 border border-[#E15F09] bg-[#C45308] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#E15F09] disabled:opacity-50"
                                          >
                                            <Check className="h-3 w-3" />
                                            <span>
                                              {item.quotationStatus === 'approved'
                                                ? 'Update Quote'
                                                : 'Approve'}
                                            </span>
                                          </button>
                                          <button
                                            type="button"
                                            disabled={isBusy}
                                            onClick={() => void handleReject(item.referenceId)}
                                            className="inline-flex cursor-pointer items-center gap-1 border border-white/15 bg-[#080808] px-2.5 py-1 text-[11px] font-semibold text-[#FCA5A5] hover:border-[#FCA5A5] disabled:opacity-50"
                                          >
                                            <X className="h-3 w-3" />
                                            <span>Reject</span>
                                          </button>
                                        </>
                                      )}

                                      <button
                                        type="button"
                                        onClick={() => openEditDrawer(item)}
                                        className="inline-flex cursor-pointer items-center gap-1 border border-white/15 bg-[#080808] px-2.5 py-1 text-[11px] font-medium text-[#D4D4D4] hover:border-[#E15F09] hover:text-white"
                                      >
                                        <Edit3 className="h-3 w-3 text-[#EFA573]" />
                                        <span>Edit / Inspect</span>
                                      </button>

                                      {(item.quotationStatus === 'paid' ||
                                        (item.feeInr && item.feeInr > 0)) && (
                                        <button
                                          type="button"
                                          disabled={busyId === `email-${item.referenceId}`}
                                          onClick={() => void handleResendEmail(item.referenceId)}
                                          className="inline-flex cursor-pointer items-center gap-1 border border-white/15 bg-[#080808] px-2.5 py-1 text-[11px] font-medium text-[#D4D4D4] hover:border-[#E15F09] hover:text-white disabled:opacity-50"
                                        >
                                          <Send className="h-3 w-3 text-[#EFA573]" />
                                          <span>
                                            {item.confirmationEmailSent
                                              ? 'Resend Mail'
                                              : 'Send Mail'}
                                          </span>
                                        </button>
                                      )}
                                    </div>

                                    {!isConfirmingDelete ? (
                                      <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => setConfirmDeleteRef(item.referenceId)}
                                        className="inline-flex cursor-pointer items-center gap-1 border border-white/10 px-2 py-1 text-[11px] text-[#9A9A9A] hover:border-[#FCA5A5]/60 hover:text-[#FCA5A5]"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                        <span>Delete</span>
                                      </button>
                                    ) : (
                                      <div className="flex items-center gap-1.5">
                                        <button
                                          type="button"
                                          disabled={isBusy}
                                          onClick={() =>
                                            void handleDeleteEnquiry(item.referenceId)
                                          }
                                          className="cursor-pointer border border-red-500 bg-red-600/80 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-600"
                                        >
                                          {isBusy ? 'Deleting...' : 'Confirm Delete'}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setConfirmDeleteRef(null)}
                                          className="cursor-pointer border border-white/15 px-2 py-1 text-[11px] text-[#B4B4B4] hover:text-white"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                )}

                                {isApprovingThis && (
                                  <div className="mt-3 space-y-3 border-t border-[#C45308]/40 bg-[#09090B] p-3">
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                      <div>
                                        <label
                                          htmlFor={`cost-${item.referenceId}`}
                                          className="block text-[11px] font-semibold text-[#D4D4D4]"
                                        >
                                          1. Payment Cost (INR){' '}
                                          <span className="text-[#EFA573]">*</span>
                                        </label>
                                        <input
                                          id={`cost-${item.referenceId}`}
                                          type="number"
                                          min={1}
                                          step={1}
                                          value={costInput}
                                          onChange={(e) => setCostInput(e.target.value)}
                                          placeholder="e.g. 4500"
                                          className="mt-1 h-9 w-full border border-white/20 bg-[#070709] px-3 text-xs text-white focus:border-[#E15F09] focus:outline-none"
                                        />
                                      </div>
                                      <div>
                                        <label
                                          htmlFor={`delivery-${item.referenceId}`}
                                          className="block text-[11px] font-semibold text-[#D4D4D4]"
                                        >
                                          2. Delivery Date{' '}
                                          <span className="text-[#EFA573]">*</span>
                                        </label>
                                        <input
                                          id={`delivery-${item.referenceId}`}
                                          type="date"
                                          value={dateInput}
                                          onChange={(e) => setDateInput(e.target.value)}
                                          className="mt-1 h-9 w-full border border-white/20 bg-[#070709] px-3 text-xs text-white [color-scheme:dark] focus:border-[#E15F09] focus:outline-none"
                                        />
                                      </div>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                      <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => void handleConfirmApprove(item.referenceId)}
                                        className="inline-flex cursor-pointer items-center gap-1.5 border border-[#E15F09] bg-[#C45308] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#E15F09] disabled:opacity-60"
                                      >
                                        {isBusy ? (
                                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                        ) : (
                                          <Check className="h-3.5 w-3.5" />
                                        )}
                                        <span>Confirm Approval</span>
                                      </button>
                                      <button
                                        type="button"
                                        disabled={isBusy}
                                        onClick={() => setApprovingRef(null)}
                                        className="cursor-pointer border border-white/15 px-3 py-1.5 text-xs font-medium text-[#B4B4B4] hover:text-white"
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 4: USER LOGINS */}
                  {activeTab === 'logins' && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="relative min-w-full flex-1 sm:min-w-[220px] sm:max-w-xs">
                          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9A9A9A]" />
                          <input
                            type="text"
                            value={loginSearch}
                            onChange={(e) => setLoginSearch(e.target.value)}
                            placeholder="Search Login ID, name, phone, email..."
                            className="h-9 w-full border border-white/15 bg-[#070709] pl-8 pr-3 text-xs text-white placeholder:text-white/35 focus:border-[#E15F09] focus:outline-none"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={exportLoginsCsv}
                          className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-white/15 bg-[#080808] px-3 text-xs font-medium text-[#D4D4D4] hover:border-white/40 hover:text-white"
                        >
                          <Download className="h-3.5 w-3.5 text-[#EFA573]" />
                          <span>Export CSV</span>
                        </button>
                      </div>

                      {filteredLogins.length === 0 ? (
                        <div className="border border-white/10 bg-[#121215] p-8 text-center text-xs text-[#9A9A9A]">
                          No login records found.
                        </div>
                      ) : (
                        <div className="overflow-x-auto border border-white/10 bg-[#121215]">
                          <table className="w-full text-left text-xs">
                            <thead className="border-b border-white/10 bg-[#0A0A0C] font-mono-tech text-[10px] uppercase tracking-wider text-[#9A9A9A]">
                              <tr>
                                <th className="px-4 py-3">Login ID</th>
                                <th className="px-4 py-3">Name</th>
                                <th className="px-4 py-3">Phone</th>
                                <th className="px-4 py-3">Email</th>
                                <th className="px-4 py-3">Logged In</th>
                                <th className="px-4 py-3 text-right">Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                              {filteredLogins.map((item) => {
                                const confirming = confirmDeleteLoginId === item.loginId;
                                const busy = busyId === item.loginId;
                                return (
                                  <tr key={item.loginId} className="hover:bg-white/[0.02]">
                                    <td className="px-4 py-3 font-mono-tech text-[11px] text-[#EFA573]">
                                      {item.loginId}
                                    </td>
                                    <td className="px-4 py-3 font-medium text-white">
                                      {item.name}
                                    </td>
                                    <td className="px-4 py-3 text-[#D4D4D4]">{item.phone}</td>
                                    <td className="px-4 py-3 text-[#D4D4D4]">{item.email}</td>
                                    <td className="px-4 py-3 font-mono-tech text-[11px] text-[#9A9A9A]">
                                      {formatDateTime(item.loggedInAt)}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                      {!confirming ? (
                                        <button
                                          type="button"
                                          disabled={busy}
                                          onClick={() => setConfirmDeleteLoginId(item.loginId)}
                                          className="inline-flex cursor-pointer items-center gap-1 border border-white/15 px-2.5 py-1 text-[11px] text-[#9A9A9A] hover:border-[#FCA5A5]/60 hover:text-[#FCA5A5]"
                                        >
                                          <Trash2 className="h-3 w-3" />
                                          <span>Delete</span>
                                        </button>
                                      ) : (
                                        <div className="inline-flex items-center gap-1.5">
                                          <button
                                            type="button"
                                            disabled={busy}
                                            onClick={() => void handleDeleteLogin(item.loginId)}
                                            className="cursor-pointer border border-red-500 bg-red-600/80 px-2.5 py-1 text-[11px] font-semibold text-white"
                                          >
                                            Confirm
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => setConfirmDeleteLoginId(null)}
                                            className="cursor-pointer border border-white/15 px-2 py-1 text-[11px] text-[#B4B4B4]"
                                          >
                                            Cancel
                                          </button>
                                        </div>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 5: CALL SLOTS */}
                  {activeTab === 'slots' && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3 border border-white/10 bg-[#121215] p-4">
                        <div>
                          <h3 className="font-display text-sm font-bold text-white">
                            1:1 Consultation Slot Schedule
                          </h3>
                          <p className="mt-0.5 text-xs text-[#9A9A9A]">
                            Inspect booked slots by date or release a slot so clients can re-book.
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <label
                            htmlFor="admin-slot-date"
                            className="text-xs font-semibold text-[#D4D4D4]"
                          >
                            Date:
                          </label>
                          <input
                            id="admin-slot-date"
                            type="date"
                            value={slotDate}
                            onChange={(e) => setSlotDate(e.target.value)}
                            className="h-9 border border-white/20 bg-[#070709] px-3 text-xs text-white [color-scheme:dark] focus:border-[#E15F09] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {CALL_SLOT_LIST.map((slot) => {
                          const booking = slotsForSelectedDate.get(slot);
                          return (
                            <div
                              key={slot}
                              className={`border p-4 ${
                                booking
                                  ? 'border-[#C45308]/60 bg-[#C45308]/10'
                                  : 'border-white/10 bg-[#121215]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono-tech text-xs font-semibold text-white">
                                  {slot}
                                </span>
                                <span
                                  className={`border px-2 py-0.5 font-mono-tech text-[10px] uppercase ${
                                    booking
                                      ? 'border-[#E15F09] bg-[#C45308] text-white'
                                      : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                                  }`}
                                >
                                  {booking ? 'Booked' : 'Open'}
                                </span>
                              </div>
                              {booking ? (
                                <div className="mt-3 space-y-1 border-t border-white/10 pt-2.5 text-xs">
                                  <div className="font-mono-tech text-[11px] text-[#EFA573]">
                                    {booking.referenceId}
                                  </div>
                                  <div className="font-semibold text-white">{booking.name}</div>
                                  <div className="text-[#D4D4D4]">{booking.phone}</div>
                                  <div className="pt-2">
                                    <button
                                      type="button"
                                      disabled={busyId === booking.referenceId}
                                      onClick={() => void handleReleaseSlot(booking.referenceId)}
                                      className="cursor-pointer border border-white/20 bg-[#080808] px-2.5 py-1 text-[11px] font-medium text-[#FCA5A5] hover:border-[#FCA5A5] disabled:opacity-50"
                                    >
                                      {busyId === booking.referenceId
                                        ? 'Releasing...'
                                        : 'Release Slot'}
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <p className="mt-2 text-[11px] text-[#7A7A7A]">
                                  Available for custom project booking.
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* TAB 6: EMAIL LOGS */}
                  {activeTab === 'emails' && (
                    <div className="space-y-4">
                      {emails.length === 0 ? (
                        <div className="border border-white/10 bg-[#121215] p-8 text-center text-xs text-[#9A9A9A]">
                          No confirmation email dispatches recorded yet. Emails are logged here whenever an approved quotation payment is confirmed or manually resent.
                        </div>
                      ) : (
                        <div className="overflow-x-auto border border-white/10 bg-[#121215]">
                          <table className="w-full text-left text-xs">
                            <thead className="border-b border-white/10 bg-[#0A0A0C] font-mono-tech text-[10px] uppercase tracking-wider text-[#9A9A9A]">
                              <tr>
                                <th className="px-4 py-3">Ref ID</th>
                                <th className="px-4 py-3">Recipient</th>
                                <th className="px-4 py-3">Amount</th>
                                <th className="px-4 py-3">Delivery</th>
                                <th className="px-4 py-3">Provider</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3">Logged At</th>
                                <th className="px-4 py-3 text-right">Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                              {emails.map((item, idx) => (
                                <tr
                                  key={`${item.referenceId}-${item.loggedAt}-${idx}`}
                                  className="hover:bg-white/[0.02]"
                                >
                                  <td className="px-4 py-3 font-mono-tech text-[11px] text-[#EFA573]">
                                    {item.referenceId}
                                  </td>
                                  <td className="px-4 py-3 text-white">{item.to}</td>
                                  <td className="px-4 py-3 font-semibold text-white">
                                    ₹{item.costInr.toLocaleString('en-IN')}
                                  </td>
                                  <td className="px-4 py-3 text-[#D4D4D4]">
                                    {item.deliveryDate || '—'}
                                  </td>
                                  <td className="px-4 py-3 font-mono-tech text-[11px] uppercase text-[#B4B4B4]">
                                    {item.provider}
                                  </td>
                                  <td className="px-4 py-3">
                                    <span
                                      className={`border px-2 py-0.5 font-mono-tech text-[10px] uppercase ${
                                        item.sent
                                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                                          : 'border-white/20 bg-white/5 text-[#D4D4D4]'
                                      }`}
                                    >
                                      {item.sent ? 'Delivered' : 'Logged'}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 font-mono-tech text-[11px] text-[#9A9A9A]">
                                    {formatDateTime(item.loggedAt)}
                                  </td>
                                  <td className="px-4 py-3 text-right">
                                    <button
                                      type="button"
                                      disabled={busyId === `email-${item.referenceId}`}
                                      onClick={() => void handleResendEmail(item.referenceId)}
                                      className="inline-flex cursor-pointer items-center gap-1 border border-white/15 px-2.5 py-1 text-[11px] text-[#D4D4D4] hover:border-[#E15F09] hover:text-white disabled:opacity-50"
                                    >
                                      <Send className="h-3 w-3 text-[#EFA573]" />
                                      <span>Resend</span>
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 7: SETTINGS */}
                  {activeTab === 'settings' && (
                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                      <form
                        onSubmit={handleChangePasscode}
                        className="space-y-4 border border-white/10 bg-[#121215] p-5"
                      >
                        <div>
                          <h3 className="font-display text-sm font-bold text-white">
                            Update Admin Passcode
                          </h3>
                          <p className="mt-1 text-xs text-[#9A9A9A]">
                            Rotate the passcode used to unlock the Draftline Database Console and remote Supabase admin RPCs.
                          </p>
                        </div>

                        {overview?.storage.passcodeSource === 'env' ? (
                          <div className="border border-white/15 bg-[#080808] p-3 text-xs text-[#D4D4D4]">
                            Admin passcode is currently locked to your <code className="font-mono-tech text-[#EFA573]">ADMIN_PASSCODE</code> environment variable. Update it in Settings → Secrets.
                          </div>
                        ) : (
                          <>
                            <div>
                              <label
                                htmlFor="old-passcode"
                                className="block text-xs font-semibold text-[#D4D4D4]"
                              >
                                Current Passcode
                              </label>
                              <input
                                id="old-passcode"
                                type="password"
                                required
                                value={oldPassInput}
                                onChange={(e) => setOldPassInput(e.target.value)}
                                className="mt-1 h-9 w-full border border-white/15 bg-[#070709] px-3 text-xs text-white focus:border-[#E15F09] focus:outline-none"
                              />
                            </div>
                            <div>
                              <label
                                htmlFor="new-passcode"
                                className="block text-xs font-semibold text-[#D4D4D4]"
                              >
                                New Passcode (minimum 8 characters)
                              </label>
                              <input
                                id="new-passcode"
                                type="password"
                                required
                                value={newPassInput}
                                onChange={(e) => setNewPassInput(e.target.value)}
                                className="mt-1 h-9 w-full border border-white/15 bg-[#070709] px-3 text-xs text-white focus:border-[#E15F09] focus:outline-none"
                              />
                            </div>
                            <div>
                              <label
                                htmlFor="confirm-passcode"
                                className="block text-xs font-semibold text-[#D4D4D4]"
                              >
                                Confirm New Passcode
                              </label>
                              <input
                                id="confirm-passcode"
                                type="password"
                                required
                                value={confirmPassInput}
                                onChange={(e) => setConfirmPassInput(e.target.value)}
                                className="mt-1 h-9 w-full border border-white/15 bg-[#070709] px-3 text-xs text-white focus:border-[#E15F09] focus:outline-none"
                              />
                            </div>
                            <button
                              type="submit"
                              disabled={changingPasscode}
                              className="inline-flex cursor-pointer items-center gap-1.5 border border-[#E15F09] bg-[#C45308] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E15F09] disabled:opacity-50"
                            >
                              {changingPasscode ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <KeyRound className="h-3.5 w-3.5" />
                              )}
                              <span>Update Passcode</span>
                            </button>
                          </>
                        )}
                      </form>

                      <div className="space-y-3 border border-white/10 bg-[#121215] p-5 text-xs">
                        <h3 className="font-display text-sm font-bold text-white">
                          Supabase Synchronization Status
                        </h3>
                        <p className="leading-relaxed text-[#B4B4B4]">
                          All enquiries, quotation approvals, user logins, and call slots support synchronized storage between Supabase and local server records.
                        </p>
                        <div className="border border-white/10 bg-[#080808] p-3 font-mono-tech text-[11px] text-[#D4D4D4]">
                          <div>
                            Remote Sync:{' '}
                            <span
                              className={
                                overview?.storage.supabaseSynced
                                  ? 'text-emerald-400'
                                  : 'text-[#EFA573]'
                              }
                            >
                              {overview?.storage.supabaseSynced ? 'ACTIVE' : 'PENDING SQL SCHEMA'}
                            </span>
                          </div>
                          {overview?.storage.supabaseWarning && (
                            <div className="mt-1 text-[#FCA5A5]">
                              Note: {overview.storage.supabaseWarning}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Edit / Inspect Overlay Drawer */}
                {editingItem && (
                  <div className="absolute inset-0 z-20 flex justify-end bg-black/70 backdrop-blur-[1px]">
                    <form
                      onSubmit={handleSaveEdit}
                      className="flex h-full w-full max-w-xl flex-col border-l border-white/15 bg-[#101013] shadow-2xl"
                    >
                      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                        <div className="flex items-center gap-2">
                          <Eye className="h-4 w-4 text-[#EFA573]" />
                          <div>
                            <h3 className="font-display text-sm font-bold text-white">
                              Edit Record · {editingItem.referenceId}
                            </h3>
                            <p className="font-mono-tech text-[10px] text-[#9A9A9A]">
                              Submitted {formatDateTime(editingItem.submittedAt)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditingItem(null)}
                          className="flex h-7 w-7 cursor-pointer items-center justify-center border border-white/15 bg-[#080808] text-[#B4B4B4] hover:text-white"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex-1 space-y-3 overflow-y-auto p-5 text-xs">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label className="block font-semibold text-[#D4D4D4]">Name</label>
                            <input
                              type="text"
                              required
                              value={editForm.name}
                              onChange={(e) =>
                                setEditForm((p) => ({ ...p, name: e.target.value }))
                              }
                              className="mt-1 h-9 w-full border border-white/15 bg-[#070709] px-3 text-white focus:border-[#E15F09] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-[#D4D4D4]">Email</label>
                            <input
                              type="email"
                              required
                              value={editForm.email}
                              onChange={(e) =>
                                setEditForm((p) => ({ ...p, email: e.target.value }))
                              }
                              className="mt-1 h-9 w-full border border-white/15 bg-[#070709] px-3 text-white focus:border-[#E15F09] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-[#D4D4D4]">Phone</label>
                            <input
                              type="tel"
                              required
                              value={editForm.phone}
                              onChange={(e) =>
                                setEditForm((p) => ({ ...p, phone: e.target.value }))
                              }
                              className="mt-1 h-9 w-full border border-white/15 bg-[#070709] px-3 text-white focus:border-[#E15F09] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-[#D4D4D4]">City</label>
                            <input
                              type="text"
                              required
                              value={editForm.city}
                              onChange={(e) =>
                                setEditForm((p) => ({ ...p, city: e.target.value }))
                              }
                              className="mt-1 h-9 w-full border border-white/15 bg-[#070709] px-3 text-white focus:border-[#E15F09] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-[#D4D4D4]">WhatsApp</label>
                            <input
                              type="tel"
                              value={editForm.whatsapp}
                              onChange={(e) =>
                                setEditForm((p) => ({
                                  ...p,
                                  whatsapp: e.target.value.replace(/\D/g, '').slice(0, 10),
                                }))
                              }
                              className="mt-1 h-9 w-full border border-white/15 bg-[#070709] px-3 text-white focus:border-[#E15F09] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-[#D4D4D4]">Pincode</label>
                            <input
                              type="text"
                              maxLength={6}
                              value={editForm.pincode}
                              onChange={(e) =>
                                setEditForm((p) => ({
                                  ...p,
                                  pincode: e.target.value.replace(/\D/g, '').slice(0, 6),
                                }))
                              }
                              className="mt-1 h-9 w-full border border-white/15 bg-[#070709] px-3 text-white focus:border-[#E15F09] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-[#D4D4D4]">Profile</label>
                            <input
                              type="text"
                              value={editForm.qualification}
                              onChange={(e) =>
                                setEditForm((p) => ({ ...p, qualification: e.target.value }))
                              }
                              className="mt-1 h-9 w-full border border-white/15 bg-[#070709] px-3 text-white focus:border-[#E15F09] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-[#D4D4D4]">
                              Field of Study / Work
                            </label>
                            <input
                              type="text"
                              value={editForm.qualificationStream}
                              onChange={(e) =>
                                setEditForm((p) => ({
                                  ...p,
                                  qualificationStream: e.target.value,
                                }))
                              }
                              className="mt-1 h-9 w-full border border-white/15 bg-[#070709] px-3 text-white focus:border-[#E15F09] focus:outline-none"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block font-semibold text-[#D4D4D4]">
                              Name of Organization
                            </label>
                            <input
                              type="text"
                              value={editForm.organizationName}
                              onChange={(e) =>
                                setEditForm((p) => ({ ...p, organizationName: e.target.value }))
                              }
                              className="mt-1 h-9 w-full border border-white/15 bg-[#070709] px-3 text-white focus:border-[#E15F09] focus:outline-none"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block font-semibold text-[#D4D4D4]">Service</label>
                          <select
                            value={editForm.service}
                            onChange={(e) =>
                              setEditForm((p) => ({ ...p, service: e.target.value }))
                            }
                            className="mt-1 h-9 w-full border border-white/15 bg-[#070709] px-3 text-white focus:border-[#E15F09] focus:outline-none"
                          >
                            {SERVICE_OPTIONS.map((svc) => (
                              <option key={svc} value={svc}>
                                {svc}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                          <div>
                            <label className="block font-semibold text-[#D4D4D4]">
                              Quotation Status
                            </label>
                            <select
                              value={editForm.quotationStatus}
                              onChange={(e) =>
                                setEditForm((p) => ({
                                  ...p,
                                  quotationStatus: e.target.value as QuotationStatus,
                                }))
                              }
                              className="mt-1 h-9 w-full border border-white/15 bg-[#070709] px-2.5 text-white focus:border-[#E15F09] focus:outline-none"
                            >
                              <option value="none">None / Standard</option>
                              <option value="pending">Pending</option>
                              <option value="approved">Approved</option>
                              <option value="paid">Paid</option>
                              <option value="rejected">Rejected</option>
                            </select>
                          </div>
                          <div>
                            <label className="block font-semibold text-[#D4D4D4]">
                              Quoted Cost (INR)
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={editForm.quotedCostInr}
                              onChange={(e) =>
                                setEditForm((p) => ({ ...p, quotedCostInr: e.target.value }))
                              }
                              placeholder="Optional"
                              className="mt-1 h-9 w-full border border-white/15 bg-[#070709] px-3 text-white focus:border-[#E15F09] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-[#D4D4D4]">
                              Delivery Date
                            </label>
                            <input
                              type="date"
                              value={editForm.deliveryDate}
                              onChange={(e) =>
                                setEditForm((p) => ({ ...p, deliveryDate: e.target.value }))
                              }
                              className="mt-1 h-9 w-full border border-white/15 bg-[#070709] px-2.5 text-white [color-scheme:dark] focus:border-[#E15F09] focus:outline-none"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label className="block font-semibold text-[#D4D4D4]">
                              Fee Paid (INR)
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={editForm.feeInr}
                              onChange={(e) =>
                                setEditForm((p) => ({ ...p, feeInr: e.target.value }))
                              }
                              placeholder="Optional"
                              className="mt-1 h-9 w-full border border-white/15 bg-[#070709] px-3 text-white focus:border-[#E15F09] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-[#D4D4D4]">
                              Payment Method
                            </label>
                            <select
                              value={editForm.paymentMethod}
                              onChange={(e) =>
                                setEditForm((p) => ({ ...p, paymentMethod: e.target.value }))
                              }
                              className="mt-1 h-9 w-full border border-white/15 bg-[#070709] px-2.5 text-white focus:border-[#E15F09] focus:outline-none"
                            >
                              <option value="">None</option>
                              <option value="Razorpay">Razorpay</option>
                              <option value="UPI">UPI</option>
                              <option value="Card">Card</option>
                              <option value="NetBanking">NetBanking</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label className="block font-semibold text-[#D4D4D4]">Call Date</label>
                            <input
                              type="date"
                              value={editForm.callDate}
                              onChange={(e) =>
                                setEditForm((p) => ({ ...p, callDate: e.target.value }))
                              }
                              className="mt-1 h-9 w-full border border-white/15 bg-[#070709] px-2.5 text-white [color-scheme:dark] focus:border-[#E15F09] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-[#D4D4D4]">Call Slot</label>
                            <select
                              value={editForm.callSlot}
                              onChange={(e) =>
                                setEditForm((p) => ({ ...p, callSlot: e.target.value }))
                              }
                              className="mt-1 h-9 w-full border border-white/15 bg-[#070709] px-2.5 text-white focus:border-[#E15F09] focus:outline-none"
                            >
                              <option value="">None</option>
                              {CALL_SLOT_LIST.map((slot) => (
                                <option key={slot} value={slot}>
                                  {slot}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block font-semibold text-[#D4D4D4]">Address</label>
                          <input
                            type="text"
                            value={editForm.address}
                            onChange={(e) =>
                              setEditForm((p) => ({ ...p, address: e.target.value }))
                            }
                            className="mt-1 h-9 w-full border border-white/15 bg-[#070709] px-3 text-white focus:border-[#E15F09] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block font-semibold text-[#D4D4D4]">Message</label>
                          <textarea
                            rows={3}
                            required
                            value={editForm.message}
                            onChange={(e) =>
                              setEditForm((p) => ({ ...p, message: e.target.value }))
                            }
                            className="mt-1 w-full border border-white/15 bg-[#070709] p-2.5 text-white focus:border-[#E15F09] focus:outline-none"
                          />
                        </div>

                        {Object.keys(editingItem.details || {}).length > 0 && (
                          <div className="border border-white/10 bg-[#070709] p-3">
                            <div className="font-mono-tech text-[10px] uppercase tracking-wider text-[#EFA573]">
                              Extended Brief Metadata
                            </div>
                            <dl className="mt-2 space-y-1">
                              {Object.entries(editingItem.details).map(([k, v]) => (
                                <div key={k} className="flex justify-between gap-3 text-[11px]">
                                  <dt className="font-mono-tech text-[#9A9A9A]">{k}</dt>
                                  <dd className="text-right text-white">
                                    {Array.isArray(v)
                                      ? v.join(', ')
                                      : typeof v === 'object' && v !== null
                                        ? JSON.stringify(v)
                                        : String(v)}
                                  </dd>
                                </div>
                              ))}
                            </dl>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-end gap-2 border-t border-white/10 bg-[#0C0C0E] px-5 py-3.5">
                        <button
                          type="button"
                          disabled={savingEdit}
                          onClick={() => setEditingItem(null)}
                          className="cursor-pointer border border-white/15 px-3.5 py-2 text-xs font-medium text-[#B4B4B4] hover:text-white"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={savingEdit}
                          className="inline-flex cursor-pointer items-center gap-1.5 border border-[#E15F09] bg-[#C45308] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E15F09] disabled:opacity-60"
                        >
                          {savingEdit ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          )}
                          <span>Save Changes</span>
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
