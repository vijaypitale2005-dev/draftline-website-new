export type AdminNavSection =
  | 'dashboard'
  | 'get-in-touch'
  | 'logins'
  | 'customer-overview'
  | 'customers'
  | 'enquiries'
  | 'quotations'
  | 'payments'
  | 'projects'
  | 'notifications'
  | 'services-orders'
  | 'reports'
  | 'team'
  | 'settings';

export type DateFilterPreset = 'today' | '7d' | '30d' | '90d' | 'all' | 'custom';

export type QuotationStatus = 'none' | 'pending' | 'approved' | 'rejected' | 'paid';

export type EnquiryStage =
  | 'New'
  | 'Under Review'
  | 'In Discussion'
  | 'Quotation Pending'
  | 'Quotation Sent'
  | 'Converted'
  | 'Closed';

export type QuotationStage =
  | 'Draft'
  | 'Sent'
  | 'Approved'
  | 'Awaiting Payment'
  | 'Paid'
  | 'Expired'
  | 'Cancelled';

export type ProjectStatus =
  | 'Not Started'
  | 'Planning'
  | 'In Progress'
  | 'Development'
  | 'Testing'
  | 'Completed'
  | 'Delivered';

export type AdminRole =
  | 'Super Admin'
  | 'Operations Manager'
  | 'Finance & Quotations'
  | 'Engineering Lead'
  | 'Support';

export interface AdminProfile {
  name: string;
  email: string;
  role: AdminRole;
}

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
  enquiryStage: EnquiryStage;
  quotationStage: QuotationStage;
  quotationValidUntil: string | null;
  quotationDescription: string;
  razorpayPaymentLinkId: string | null;
  razorpayPaymentLinkUrl: string | null;
}

export interface AdminLoginItem {
  loginId: string;
  name: string;
  phone: string;
  email: string;
  loggedInAt: string;
}

export interface AdminEmailLogItem {
  referenceId: string;
  to: string;
  subject: string;
  costInr: number;
  deliveryDate: string;
  provider: string;
  sent: boolean;
  loggedAt: string;
}

export interface ProjectUpdateEntry {
  id: string;
  message: string;
  status: ProjectStatus;
  author: string;
  customerVisible: boolean;
  createdAt: string;
}

export interface ProjectRecord {
  projectRef: string;
  enquiryReferenceId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  service: string;
  title: string;
  startDate: string;
  expectedCompletionDate: string;
  assignedTo: string;
  status: ProjectStatus;
  progressPercent: number;
  updates: ProjectUpdateEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface CustomerJourney {
  registeredAt: string | null;
  enquirySubmittedAt: string | null;
  quotationCreatedAt: string | null;
  quotationSentAt: string | null;
  paymentCompletedAt: string | null;
  projectStartedAt: string | null;
  projectCompletedAt: string | null;
}

export interface CustomerSummary {
  key: string;
  customerId: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  organizationName: string;
  qualification: string;
  registrationDate: string;
  lastActivityAt: string;
  enquiryCount: number;
  quotationCount: number;
  paidCount: number;
  totalSpentInr: number;
  paymentStatus: 'Paid' | 'Pending' | 'No Payments';
  accountStatus: 'Active' | 'Suspended';
  enquiries: AdminEnquiryItem[];
  projects: ProjectRecord[];
  journey: CustomerJourney;
  timeline: Array<{
    id: string;
    timestamp: string;
    title: string;
    detail: string;
    kind: string;
  }>;
}

export interface PaymentRecord {
  referenceId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  service: string;
  amountInr: number;
  paymentMethod: string;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  status: string;
  paidAt: string;
  confirmationEmailSent: boolean;
}

export interface NotificationItem {
  id: string;
  type:
    | 'registration'
    | 'enquiry'
    | 'quotation_created'
    | 'quotation_updated'
    | 'payment_confirmed'
    | 'project_progress'
    | 'project_completed'
    | 'system';
  title: string;
  message: string;
  referenceId: string | null;
  customerEmail: string | null;
  channel: 'system' | 'email' | 'razorpay';
  emailSent: boolean;
  isRead: boolean;
  createdAt: string;
}

export interface TeamMemberItem {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  status: 'active' | 'inactive';
  createdAt: string;
  lastActiveAt: string | null;
}

export interface DatabaseOverview {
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

export const SERVICE_OPTIONS = [
  'Projects & Prototyping',
  'Technical Documentation',
  'Idea Validation & Market Feasibility',
  'Intellectual Property Support',
  'Website Development',
  'Social Media & Digital Marketing',
  'Multiple Services / General Enquiry',
];

export const QUOTATION_SERVICES = new Set([
  'Projects & Prototyping',
  'Intellectual Property Support',
  'Website Development',
  'Social Media & Digital Marketing',
]);

export const ENQUIRY_STAGES: EnquiryStage[] = [
  'New',
  'Under Review',
  'In Discussion',
  'Quotation Pending',
  'Quotation Sent',
  'Converted',
  'Closed',
];

export const QUOTATION_STAGES: QuotationStage[] = [
  'Draft',
  'Sent',
  'Approved',
  'Awaiting Payment',
  'Paid',
  'Expired',
  'Cancelled',
];

export const PROJECT_STATUSES: ProjectStatus[] = [
  'Not Started',
  'Planning',
  'In Progress',
  'Development',
  'Testing',
  'Completed',
  'Delivered',
];

export const CALL_SLOT_LIST = [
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

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatInr(amount: number | null | undefined): string {
  if (typeof amount !== 'number' || Number.isNaN(amount)) return '—';
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function formatDateShort(iso: string | null | undefined): string {
  if (!iso) return '—';
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return iso;
  return new Date(parsed).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string | null | undefined): string {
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

export function isQuotationItem(item: AdminEnquiryItem): boolean {
  if (item.projectType === 'Ready-Made Project') return false;
  if (item.isQuotationRequest || item.quotationStatus !== 'none') return true;
  if (item.service === 'Projects & Prototyping') return item.projectType === 'Build Custom Project';
  return QUOTATION_SERVICES.has(item.service);
}

export function getEnquiryPincode(item: AdminEnquiryItem): string {
  if (typeof item.pincode === 'string' && item.pincode.trim()) return item.pincode.trim();
  const detailPin = item.details?.pincode;
  return typeof detailPin === 'string' ? detailPin.trim() : '';
}

const BRIEF_FIELD_LABELS: Record<string, string> = {
  projectType: 'Project Option',
  projectDomain: 'Project Domain',
  projectLevel: 'Project Level',
  projectTimeline: 'Project Timeline',
  selectedProjectId: 'Ready-Made Project ID',
  selectedProjectTitle: 'Selected Ready-Made Project',
  callDate: '1:1 Call Date',
  callSlot: '1:1 Call Time Slot',
  docType: 'Document Option',
  docPurpose: 'Document Purpose',
  docFormat: 'Formatting Standard',
  docScope: 'Approximate Scope',
  docDeliveryDate: 'Required Delivery Date',
  sampleOriginalName: 'Uploaded Sample File',
  sampleBytes: 'Sample File Size',
  feasibilityStage: 'Current Idea Stage',
  feasibilityAudience: 'Target Audience',
  feasibilityFocus: 'Validation Focus',
  feasibilityTimeline: 'Decision Timeline',
  feasibilityDetailedReport: 'Detailed Feasibility Report',
  ipCategory: 'IP Category',
  ipSubOption: 'Specific IP Service',
  ipJurisdiction: 'Target Jurisdiction',
  ipTimeline: 'Filing Timeline',
  ipDocumentOriginalName: 'Confidential Disclosure File',
  ipDocumentBytes: 'Disclosure File Size',
  confidentiality: 'Confidentiality',
  webType: 'Website Type',
  webNeed: 'Website Requirement',
  webPages: 'Approximate Pages',
  webFeatures: 'Required Features',
  webOtherFeature: 'Other Feature Specified',
  webHosting: 'Domain & Hosting Status',
  webDesign: 'Design Preference',
  webReferenceUrl: 'Reference Website URL',
  socialNeed: 'Marketing Service Need',
  socialPlatform: 'Primary Platforms',
  socialStatus: 'Current Brand Status',
  socialObjective: 'Main Campaign Objective',
  socialDuration: 'Required Duration',
  generalFocus: 'Primary Focus Area',
  generalProfile: 'Client Profile',
  generalContactMode: 'Preferred Contact Mode',
  generalTimeline: 'Target Timeline',
  upiId: 'UPI ID',
  razorpayOrderId: 'Razorpay Order ID',
  razorpayPaymentId: 'Razorpay Payment ID',
  razorpayMethod: 'Razorpay Method',
  orderStatus: 'Order Status',
  slotStatus: 'Call Slot Status',
  source: 'Submission Source',
};

const HIDDEN_BRIEF_KEYS = new Set([
  'pincode',
  'isQuotationRequest',
  'quotationStatus',
  'paymentMethod',
  'sampleStoredAs',
  'ipDocumentStoredAs',
  'enquiryStage',
  'quotationStage',
  'quotationValidUntil',
  'quotationDescription',
  'razorpayPaymentLinkId',
  'razorpayPaymentLinkUrl',
]);

export function getContactFormBriefEntries(
  item: AdminEnquiryItem,
): Array<{ key: string; label: string; value: string }> {
  const seen = new Set<string>();
  const entries: Array<{ key: string; label: string; value: string }> = [];

  const pushEntry = (key: string, rawVal: unknown) => {
    if (seen.has(key) || HIDDEN_BRIEF_KEYS.has(key)) return;
    if (rawVal === null || rawVal === undefined || rawVal === '') return;
    let formatted = '';
    if (typeof rawVal === 'boolean') formatted = rawVal ? 'Yes' : 'No';
    else if ((key === 'sampleBytes' || key === 'ipDocumentBytes') && typeof rawVal === 'number') {
      formatted = rawVal < 1024 ? `${rawVal} B` : `${(rawVal / 1024).toFixed(1)} KB`;
    } else if (Array.isArray(rawVal)) {
      formatted = rawVal.map((v) => String(v)).join(', ');
    } else if (typeof rawVal === 'object') {
      formatted = JSON.stringify(rawVal);
    } else {
      formatted = String(rawVal);
    }
    if (!formatted) return;
    seen.add(key);
    const label =
      BRIEF_FIELD_LABELS[key] ||
      key
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/[_-]+/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
    entries.push({ key, label, value: formatted });
  };

  if (item.projectType) pushEntry('projectType', item.projectType);
  if (item.selectedProjectId) pushEntry('selectedProjectId', item.selectedProjectId);
  if (item.selectedProjectTitle) pushEntry('selectedProjectTitle', item.selectedProjectTitle);
  if (item.callDate) pushEntry('callDate', item.callDate);
  if (item.callSlot) pushEntry('callSlot', item.callSlot);

  for (const [k, v] of Object.entries(item.details || {})) {
    pushEntry(k, v);
  }

  return entries;
}

function csvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  return `"${str.replace(/"/g, '""')}"`;
}

export function downloadCsvFile(filename: string, headers: string[], rows: Array<Array<unknown>>) {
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

export function getDateRangeBounds(
  preset: DateFilterPreset,
  customStart: string,
  customEnd: string,
): { startMs: number; endMs: number; prevStartMs: number; prevEndMs: number } {
  const now = new Date();
  const endToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).getTime();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).getTime();

  if (preset === 'today') {
    const span = 24 * 60 * 60 * 1000;
    return {
      startMs: startToday,
      endMs: endToday,
      prevStartMs: startToday - span,
      prevEndMs: startToday - 1,
    };
  }
  if (preset === '7d' || preset === '30d' || preset === '90d') {
    const days = preset === '7d' ? 7 : preset === '30d' ? 30 : 90;
    const span = days * 24 * 60 * 60 * 1000;
    const startMs = endToday - span + 1;
    return {
      startMs,
      endMs: endToday,
      prevStartMs: startMs - span,
      prevEndMs: startMs - 1,
    };
  }
  if (preset === 'custom' && customStart && customEnd) {
    const s = Date.parse(`${customStart}T00:00:00`);
    const e = Date.parse(`${customEnd}T23:59:59.999`);
    if (!Number.isNaN(s) && !Number.isNaN(e) && e >= s) {
      const span = e - s + 1;
      return {
        startMs: s,
        endMs: e,
        prevStartMs: s - span,
        prevEndMs: s - 1,
      };
    }
  }
  return {
    startMs: 0,
    endMs: endToday,
    prevStartMs: 0,
    prevEndMs: 0,
  };
}
