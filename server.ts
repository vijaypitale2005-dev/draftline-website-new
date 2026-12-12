import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import express, { type Request, type Response } from 'express';
import dotenv from 'dotenv';
import nodemailer from 'nodemailer';
import QRCode from 'qrcode';
import { READY_MADE_PROJECTS } from './src/data/readyMadeProjects.ts';

dotenv.config();

const PORT = 3000;
const SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const ADMIN_SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const revokedSessionIds = new Set<string>();
const revokedAdminSessionIds = new Set<string>();
const ALLOWED_SERVICES = new Set([
  'Projects & Prototyping',
  'Technical Documentation',
  'Idea Validation & Market Feasibility',
  'Intellectual Property Support',
  'Website Development',
  'Social Media & Digital Marketing',
  'Multiple Services / General Enquiry',
]);

const PROJECT_SERVICE = 'Projects & Prototyping';
const CUSTOM_PROJECT_TYPE = 'Build Custom Project';
const CALL_FEE_INR = 49;

const DOC_SERVICE = 'Technical Documentation';
const DOC_FEE_INR = 499;
const MAX_SAMPLE_BYTES = 2 * 1024 * 1024;

const FEASIBILITY_SERVICE = 'Idea Validation & Market Feasibility';
const FEASIBILITY_REPORT_FEE_INR = 999;
const IP_SERVICE = 'Intellectual Property Support';
const WEB_SERVICE = 'Website Development';
const SOCIAL_SERVICE = 'Social Media & Digital Marketing';
const GENERAL_SERVICE = 'Multiple Services / General Enquiry';
const QUOTATION_ELIGIBLE_SERVICES = new Set([
  PROJECT_SERVICE,
  IP_SERVICE,
  WEB_SERVICE,
  SOCIAL_SERVICE,
]);

const ALLOWED_PROJECT_TYPES = new Set([
  CUSTOM_PROJECT_TYPE,
  'Ready-Made Project',
]);

const READY_MADE_PROJECT_MAP = new Map(READY_MADE_PROJECTS.map((item) => [item.id, item]));

const ALLOWED_PROJECT_DOMAINS = new Set([
  'Hardware / IoT',
  'Embedded / Robotics',
  'Software / AI',
  'Mechanical / Hybrid',
]);

const ALLOWED_PROJECT_LEVELS = new Set([
  'School',
  'Diploma',
  'B.E. / B.Tech',
  'M.Tech / Startup R&D',
]);

const ALLOWED_PROJECT_TIMELINES = new Set([
  'Urgent (Within 1 Week)',
  '2–3 Weeks',
  '1 Month+',
  'Flexible',
]);

const ALLOWED_DOC_TYPES = new Set([
  'Project Report',
  'Technical PPT',
  'Report & Technical PPT',
]);

const ALLOWED_DOC_PURPOSES = new Set([
  'Academic Project',
  'Thesis / Dissertation',
  'Synopsis / Proposal',
  'Research Paper',
]);

const ALLOWED_DOC_FORMATS = new Set([
  'IEEE Format',
  'University / College',
  'APA / Springer',
  'Custom Sample',
]);

const ALLOWED_DOC_SCOPES = new Set([
  'Under 25 Pages / Slides',
  '25–50 Pages',
  '50+ Pages',
  'Not Sure',
]);

const ALLOWED_FEASIBILITY_STAGES = new Set([
  'Concept Only',
  'Research / Sketch',
  'Early Prototype',
  'MVP Built',
]);

const ALLOWED_FEASIBILITY_AUDIENCES = new Set([
  'Consumers (B2C)',
  'Businesses (B2B)',
  'Students / EduTech',
  'Industrial / Niche',
]);

const ALLOWED_FEASIBILITY_FOCUSES = new Set([
  'Technical Feasibility',
  'Market & Competitor',
  'Pricing & Viability',
  'Full Feasibility Brief',
]);

const ALLOWED_FEASIBILITY_TIMELINES = new Set([
  'Within 1 Week',
  '2–3 Weeks',
  '1 Month+',
  'Exploratory',
]);

const ALLOWED_IP_CATEGORIES = new Set([
  'Patent Filing',
  'Trademark Filing',
  'Copyright Filing',
]);

const ALLOWED_IP_JURISDICTIONS = new Set([
  'India (IPO)',
  'International (PCT / WIPO)',
  'US / EU',
  'Need Guidance',
]);

const ALLOWED_IP_TIMELINES = new Set([
  'Urgent / Pre-Launch',
  'Within 2–4 Weeks',
  '1–3 Months',
  'Exploratory',
]);

const ALLOWED_IP_SUB_OPTIONS: Record<string, Set<string>> = {
  'Patent Filing': new Set(['Prior Art Search', 'Patent Drafting', 'Patent Filing']),
  'Trademark Filing': new Set(['Trademark Search Report', 'Search Report & Filing']),
  'Copyright Filing': new Set([
    'Software / Source Code',
    'Technical / Literary Work',
    'Visual / Media Work',
  ]),
};

const ALLOWED_WEB_TYPES = new Set([
  'Business Website',
  'Portfolio',
  'E-commerce',
  'Landing Page',
  'Educational Website',
  'Custom Website',
]);

const ALLOWED_WEB_NEEDS = new Set([
  'New Website',
  'Website Redesign',
  'Existing Website Improvement',
]);

const ALLOWED_WEB_PAGES = new Set([
  '1–3',
  '4–6',
  '7–10',
  'More than 10',
  'Not Sure',
]);

const ALLOWED_WEB_FEATURES = new Set([
  'Contact Form',
  'Login/Register',
  'Payment Gateway',
  'Booking System',
  'Admin Dashboard',
  'Blog',
  'Other',
]);

const ALLOWED_WEB_HOSTING = new Set([
  'Already Available',
  'Need Assistance',
  'Not Sure',
]);

const ALLOWED_WEB_DESIGN = new Set([
  'Minimal',
  'Modern',
  'Premium',
  'Corporate',
  'Have a Reference Website',
]);

const ALLOWED_SOCIAL_NEEDS = new Set([
  'Social Media Management',
  'Graphic Design',
  'Content Creation',
  'Digital Marketing',
  'Brand Development',
]);

const ALLOWED_SOCIAL_PLATFORMS = new Set([
  'Instagram',
  'Facebook',
  'LinkedIn',
  'YouTube',
  'Multiple Platforms',
]);

const ALLOWED_SOCIAL_STATUSES = new Set([
  'New Brand',
  'Existing Brand',
  'Not Started',
]);

const ALLOWED_SOCIAL_OBJECTIVES = new Set([
  'Brand Awareness',
  'Lead Generation',
  'Sales',
  'Audience Growth',
]);

const ALLOWED_SOCIAL_DURATIONS = new Set([
  'One-time Project',
  'Monthly Service',
  'Long-term Support',
]);

const ALLOWED_GENERAL_FOCUSES = new Set([
  'Projects & Docs',
  'IP & Validation',
  'Web & Marketing',
  'Full-Cycle Combo',
]);

const ALLOWED_GENERAL_PROFILES = new Set([
  'Student / Researcher',
  'Startup / Innovator',
  'Business / Brand',
  'Institution / Agency',
]);

const ALLOWED_GENERAL_CONTACT_MODES = new Set([
  'Phone Call',
  'WhatsApp',
  'Email',
  'Video Meeting',
]);

const ALLOWED_GENERAL_TIMELINES = new Set([
  'Immediate (This Week)',
  'Within 2–4 Weeks',
  '1–2 Months',
  'Exploring Options',
]);

const ALLOWED_SAMPLE_EXTS = new Set(['.pdf', '.doc', '.docx', '.ppt', '.pptx']);

const ALLOWED_CALL_SLOTS = new Set([
  '10:00 AM – 10:30 AM',
  '11:00 AM – 11:30 AM',
  '12:00 PM – 12:30 PM',
  '01:00 PM – 01:30 PM',
  '02:00 PM – 02:30 PM',
  '03:00 PM – 03:30 PM',
  '04:00 PM – 04:30 PM',
  '05:00 PM – 05:30 PM',
  '06:00 PM – 06:30 PM',
]);

const ALLOWED_PAYMENT_METHODS = new Set(['UPI', 'Card', 'NetBanking', 'Razorpay']);

const ALLOWED_QUALIFICATIONS = new Set([
  'School Student (1–12)',
  'Diploma Student',
  'B.E. / B.Tech Student',
  'Graduate',
  'Postgraduate',
  'Working Professional',
  'Business Owner',
  'Entrepreneur',
  'Other',
]);

interface ContactPayload {
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  whatsapp?: unknown;
  city?: unknown;
  address?: unknown;
  pincode?: unknown;
  qualification?: unknown;
  qualificationStream?: unknown;
  organizationName?: unknown;
  service?: unknown;
  projectType?: unknown;
  projectDomain?: unknown;
  projectLevel?: unknown;
  projectTimeline?: unknown;
  selectedProjectId?: unknown;
  selectedProjectTitle?: unknown;
  callDate?: unknown;
  callSlot?: unknown;
  docType?: unknown;
  docPurpose?: unknown;
  docFormat?: unknown;
  docScope?: unknown;
  docDeliveryDate?: unknown;
  sampleFileName?: unknown;
  sampleFileData?: unknown;
  feasibilityStage?: unknown;
  feasibilityAudience?: unknown;
  feasibilityFocus?: unknown;
  feasibilityTimeline?: unknown;
  feasibilityDetailedReport?: unknown;
  ipCategory?: unknown;
  ipSubOption?: unknown;
  ipJurisdiction?: unknown;
  ipTimeline?: unknown;
  ipDocumentName?: unknown;
  ipDocumentData?: unknown;
  webType?: unknown;
  webNeed?: unknown;
  webPages?: unknown;
  webFeatures?: unknown;
  webOtherFeature?: unknown;
  webHosting?: unknown;
  webDesign?: unknown;
  webReferenceUrl?: unknown;
  socialNeed?: unknown;
  socialPlatform?: unknown;
  socialStatus?: unknown;
  socialObjective?: unknown;
  socialDuration?: unknown;
  generalFocus?: unknown;
  generalProfile?: unknown;
  generalContactMode?: unknown;
  generalTimeline?: unknown;
  requestQuotation?: unknown;
  paymentMethod?: unknown;
  upiId?: unknown;
  razorpayOrderId?: unknown;
  razorpayPaymentId?: unknown;
  razorpaySignature?: unknown;
  razorpayQrId?: unknown;
  message?: unknown;
}

interface LoginPayload {
  name?: unknown;
  phone?: unknown;
  email?: unknown;
}

interface SessionClaims {
  jti: string;
  name: string;
  phone: string;
  email: string;
  exp: number;
}

type AdminRole =
  | 'Super Admin'
  | 'Operations Manager'
  | 'Finance & Quotations'
  | 'Engineering Lead'
  | 'Support';

interface AdminSessionClaims {
  jti: string;
  role: 'admin';
  adminName?: string;
  adminEmail?: string;
  adminRole?: AdminRole;
  exp: number;
}

const adminSessionCredentials = new Map<string, string>();

type QuotationStatus = 'none' | 'pending' | 'approved' | 'rejected' | 'paid';
type EnquiryStage =
  | 'New'
  | 'Under Review'
  | 'In Discussion'
  | 'Quotation Pending'
  | 'Quotation Sent'
  | 'Converted'
  | 'Closed';
type QuotationStage =
  | 'Draft'
  | 'Sent'
  | 'Approved'
  | 'Awaiting Payment'
  | 'Paid'
  | 'Expired'
  | 'Cancelled';
type ProjectStatus =
  | 'Not Started'
  | 'Planning'
  | 'In Progress'
  | 'Development'
  | 'Testing'
  | 'Completed'
  | 'Delivered';
type NotificationType =
  | 'registration'
  | 'enquiry'
  | 'quotation_created'
  | 'quotation_updated'
  | 'payment_confirmed'
  | 'project_progress'
  | 'project_completed'
  | 'system';

interface QuotationRecord {
  referenceId: string;
  name: string;
  email: string;
  phone: string;
  service: string;
  projectType: string;
  selectedProjectTitle: string;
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
  submittedAt: string;
}

interface AdminEnquiryRecord extends QuotationRecord {
  whatsapp: string;
  city: string;
  address: string;
  pincode: string;
  qualification: string;
  qualificationStream: string;
  organizationName: string;
  callDate: string | null;
  callSlot: string | null;
  selectedProjectId: string;
  details: Record<string, unknown>;
  confirmationEmailSentAt: string | null;
  enquiryStage: EnquiryStage;
  quotationStage: QuotationStage;
  quotationValidUntil: string | null;
  quotationDescription: string;
  razorpayPaymentLinkId: string | null;
  razorpayPaymentLinkUrl: string | null;
}

interface ProjectUpdateEntry {
  id: string;
  message: string;
  status: ProjectStatus;
  author: string;
  customerVisible: boolean;
  createdAt: string;
}

interface ProjectRecord {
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

interface NotificationRecord {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  referenceId: string | null;
  customerEmail: string | null;
  channel: 'system' | 'email' | 'razorpay';
  emailSent: boolean;
  isRead: boolean;
  createdAt: string;
}

interface TeamMemberRecord {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  status: 'active' | 'inactive';
  passcodeHash?: string;
  createdAt: string;
  lastActiveAt: string | null;
}

interface AdminLoginRecord {
  loginId: string;
  name: string;
  phone: string;
  email: string;
  loggedInAt: string;
}

interface AdminEmailLogRecord {
  referenceId: string;
  to: string;
  subject: string;
  costInr: number;
  deliveryDate: string;
  provider: string;
  sent: boolean;
  loggedAt: string;
}

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 8;

function isRateLimited(clientKey: string, maxRequests = RATE_MAX_REQUESTS): boolean {
  const now = Date.now();
  const existing = rateBuckets.get(clientKey);
  if (!existing || now > existing.resetAt) {
    rateBuckets.set(clientKey, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return false;
  }
  existing.count += 1;
  return existing.count > maxRequests;
}

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value) && value.length <= 254;
}

function isValidPhone(value: string): boolean {
  return /^\d{10}$/.test(value);
}

function isSafeWebhookUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') {
      return null;
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function isValidCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [y, m, d] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(y, m - 1, d));
  return (
    parsed.getUTCFullYear() === y &&
    parsed.getUTCMonth() === m - 1 &&
    parsed.getUTCDate() === d
  );
}

function isWithinBookingWindow(value: string): boolean {
  if (!isValidCalendarDate(value)) {
    return false;
  }
  const targetMs = Date.parse(`${value}T00:00:00Z`);
  const now = new Date();
  const minMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 1);
  const maxMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 62);
  return targetMs >= minMs && targetMs <= maxMs;
}

function isValidUpiId(value: string): boolean {
  return /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9.-]{2,32}$/.test(value);
}

function isValidWebReferenceUrl(value: string): boolean {
  const candidate = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try {
    const parsed = new URL(candidate);
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      parsed.hostname.includes('.') &&
      parsed.hostname.length <= 253
    );
  } catch {
    return false;
  }
}

function resolveDataFile(
  filename:
    | 'enquiries.jsonl'
    | 'logins.jsonl'
    | 'admin.json'
    | 'emails.jsonl'
    | 'projects.jsonl'
    | 'notifications.jsonl'
    | 'team.json'
    | 'customer_status.json',
): string {
  const dataDir = path.resolve(process.cwd(), 'data');
  fs.mkdirSync(dataDir, { recursive: true, mode: 0o700 });
  const logFile = path.resolve(dataDir, filename);
  if (!logFile.startsWith(dataDir + path.sep)) {
    throw new Error('Invalid storage path');
  }
  return logFile;
}

function resolveEnquiriesFile(): string {
  return resolveDataFile('enquiries.jsonl');
}

const ALLOWED_ENQUIRY_STAGES = new Set<EnquiryStage>([
  'New',
  'Under Review',
  'In Discussion',
  'Quotation Pending',
  'Quotation Sent',
  'Converted',
  'Closed',
]);

const ALLOWED_QUOTATION_STAGES = new Set<QuotationStage>([
  'Draft',
  'Sent',
  'Approved',
  'Awaiting Payment',
  'Paid',
  'Expired',
  'Cancelled',
]);

const ALLOWED_PROJECT_STATUSES = new Set<ProjectStatus>([
  'Not Started',
  'Planning',
  'In Progress',
  'Development',
  'Testing',
  'Completed',
  'Delivered',
]);

const ALLOWED_ADMIN_ROLES = new Set<AdminRole>([
  'Super Admin',
  'Operations Manager',
  'Finance & Quotations',
  'Engineering Lead',
  'Support',
]);

function deriveDefaultEnquiryStage(
  quotationStatus: QuotationStatus,
  isQuotationRequest: boolean,
  explicit?: unknown,
): EnquiryStage {
  if (typeof explicit === 'string' && ALLOWED_ENQUIRY_STAGES.has(explicit as EnquiryStage)) {
    return explicit as EnquiryStage;
  }
  if (quotationStatus === 'paid') return 'Converted';
  if (quotationStatus === 'approved') return 'Quotation Sent';
  if (quotationStatus === 'rejected') return 'Closed';
  if (quotationStatus === 'pending' || isQuotationRequest) return 'Quotation Pending';
  return 'New';
}

function deriveDefaultQuotationStage(
  quotationStatus: QuotationStatus,
  hasLink: boolean,
  explicit?: unknown,
): QuotationStage {
  if (typeof explicit === 'string' && ALLOWED_QUOTATION_STAGES.has(explicit as QuotationStage)) {
    return explicit as QuotationStage;
  }
  if (quotationStatus === 'paid') return 'Paid';
  if (quotationStatus === 'rejected') return 'Cancelled';
  if (quotationStatus === 'approved') return hasLink ? 'Awaiting Payment' : 'Approved';
  return 'Draft';
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeQuotationStatus(value: unknown): QuotationStatus {
  if (
    value === 'pending' ||
    value === 'approved' ||
    value === 'rejected' ||
    value === 'paid' ||
    value === 'none'
  ) {
    return value;
  }
  return 'none';
}

function readLocalEnquiries(): Array<Record<string, unknown>> {
  const logFile = resolveEnquiriesFile();
  if (!fs.existsSync(logFile)) {
    return [];
  }
  const raw = fs.readFileSync(logFile, 'utf8');
  const items: Array<Record<string, unknown>> = [];
  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      if (parsed && typeof parsed === 'object') {
        items.push(parsed);
      }
    } catch {
      // Ignore malformed lines
    }
  }
  return items;
}

function writeLocalEnquiries(records: Array<Record<string, unknown>>): void {
  const logFile = resolveEnquiriesFile();
  const tmpFile = `${logFile}.${process.pid}.tmp`;
  const body = records.map((row) => JSON.stringify(row)).join('\n') + (records.length ? '\n' : '');
  fs.writeFileSync(tmpFile, body, { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpFile, logFile);
}

function upsertLocalEnquiryPatch(
  referenceId: string,
  patch: Record<string, unknown>,
  fallbackInsert?: Record<string, unknown>,
): Record<string, unknown> | null {
  const normalizedRef = referenceId.trim().toUpperCase();
  const records = readLocalEnquiries();
  let updated: Record<string, unknown> | null = null;
  const nextRecords = records.map((row) => {
    const rowRef = typeof row.referenceId === 'string' ? row.referenceId.toUpperCase() : '';
    if (rowRef === normalizedRef) {
      updated = { ...row, ...patch };
      return updated;
    }
    return row;
  });
  if (!updated && fallbackInsert) {
    updated = { ...fallbackInsert, ...patch };
    nextRecords.push(updated);
  }
  if (updated) {
    writeLocalEnquiries(nextRecords);
  }
  return updated;
}

function deleteLocalEnquiry(referenceId: string): boolean {
  const normalizedRef = referenceId.trim().toUpperCase();
  const records = readLocalEnquiries();
  const nextRecords = records.filter((row) => {
    const rowRef = typeof row.referenceId === 'string' ? row.referenceId.toUpperCase() : '';
    return rowRef !== normalizedRef;
  });
  if (nextRecords.length === records.length) {
    return false;
  }
  writeLocalEnquiries(nextRecords);
  return true;
}

function readLocalLogins(): AdminLoginRecord[] {
  const logFile = resolveDataFile('logins.jsonl');
  if (!fs.existsSync(logFile)) {
    return [];
  }
  const raw = fs.readFileSync(logFile, 'utf8');
  const items: AdminLoginRecord[] = [];
  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      if (parsed && typeof parsed === 'object' && typeof parsed.loginId === 'string') {
        items.push({
          loginId: parsed.loginId,
          name: typeof parsed.name === 'string' ? parsed.name : '',
          phone: typeof parsed.phone === 'string' ? parsed.phone : '',
          email: typeof parsed.email === 'string' ? parsed.email : '',
          loggedInAt:
            typeof parsed.loggedInAt === 'string' ? parsed.loggedInAt : new Date().toISOString(),
        });
      }
    } catch {
      // Ignore malformed lines
    }
  }
  return items;
}

function deleteLocalLogin(loginId: string): boolean {
  const normalizedId = loginId.trim().toUpperCase();
  const records = readLocalLogins();
  const nextRecords = records.filter((row) => row.loginId.toUpperCase() !== normalizedId);
  if (nextRecords.length === records.length) {
    return false;
  }
  const logFile = resolveDataFile('logins.jsonl');
  const tmpFile = `${logFile}.${process.pid}.tmp`;
  const body =
    nextRecords.map((row) => JSON.stringify(row)).join('\n') + (nextRecords.length ? '\n' : '');
  fs.writeFileSync(tmpFile, body, { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpFile, logFile);
  return true;
}

function readLocalEmails(): AdminEmailLogRecord[] {
  const logFile = resolveDataFile('emails.jsonl');
  if (!fs.existsSync(logFile)) {
    return [];
  }
  const raw = fs.readFileSync(logFile, 'utf8');
  const items: AdminEmailLogRecord[] = [];
  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      if (parsed && typeof parsed === 'object' && typeof parsed.referenceId === 'string') {
        items.push({
          referenceId: parsed.referenceId,
          to: typeof parsed.to === 'string' ? parsed.to : '',
          subject: typeof parsed.subject === 'string' ? parsed.subject : '',
          costInr: typeof parsed.costInr === 'number' ? parsed.costInr : 0,
          deliveryDate: typeof parsed.deliveryDate === 'string' ? parsed.deliveryDate : '',
          provider: typeof parsed.provider === 'string' ? parsed.provider : 'recorded',
          sent: parsed.sent === true,
          loggedAt:
            typeof parsed.loggedAt === 'string' ? parsed.loggedAt : new Date().toISOString(),
        });
      }
    } catch {
      // Ignore malformed lines
    }
  }
  return items.sort((a, b) => Date.parse(b.loggedAt) - Date.parse(a.loggedAt));
}

function parseOptionalInt(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.trunc(value);
  }
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
    return Number(value.trim());
  }
  return null;
}

function mapSupabaseRowToQuotation(row: Record<string, unknown>): QuotationRecord {
  const quotedCost = parseOptionalInt(row.quoted_cost_inr ?? row.quotation_cost);
  return {
    referenceId: typeof row.reference_id === 'string' ? row.reference_id : '',
    name: typeof row.name === 'string' ? row.name : '',
    email: typeof row.email === 'string' ? row.email : '',
    phone: typeof row.phone === 'string' ? row.phone : '',
    service: typeof row.service === 'string' ? row.service : '',
    projectType: typeof row.project_type === 'string' ? row.project_type : '',
    selectedProjectTitle:
      typeof row.selected_project_title === 'string' ? row.selected_project_title : '',
    message: typeof row.message === 'string' ? row.message : '',
    isQuotationRequest: row.is_quotation_request === true,
    quotationStatus: normalizeQuotationStatus(row.quotation_status),
    quotedCostInr: quotedCost,
    deliveryDate: typeof row.delivery_date === 'string' ? row.delivery_date : null,
    feeInr: parseOptionalInt(row.fee_inr),
    paymentMethod: typeof row.payment_method === 'string' ? row.payment_method : null,
    approvedAt: typeof row.approved_at === 'string' ? row.approved_at : null,
    paidAt: typeof row.paid_at === 'string' ? row.paid_at : null,
    confirmationEmailSent: row.confirmation_email_sent === true,
    submittedAt:
      typeof row.submitted_at === 'string' ? row.submitted_at : new Date().toISOString(),
  };
}

function mapSupabaseRowToFullEnquiry(row: Record<string, unknown>): AdminEnquiryRecord {
  const base = mapSupabaseRowToQuotation(row);
  const details =
    row.details && typeof row.details === 'object' && !Array.isArray(row.details)
      ? (row.details as Record<string, unknown>)
      : {};
  const linkId =
    typeof row.razorpay_payment_link_id === 'string'
      ? row.razorpay_payment_link_id
      : typeof details.razorpayPaymentLinkId === 'string'
        ? details.razorpayPaymentLinkId
        : null;
  const linkUrl =
    typeof row.razorpay_payment_link_url === 'string'
      ? row.razorpay_payment_link_url
      : typeof details.razorpayPaymentLinkUrl === 'string'
        ? details.razorpayPaymentLinkUrl
        : null;
  return {
    ...base,
    whatsapp: typeof row.whatsapp === 'string' ? row.whatsapp : '',
    city: typeof row.city === 'string' ? row.city : '',
    address: typeof row.address === 'string' ? row.address : '',
    pincode:
      typeof row.pincode === 'string'
        ? row.pincode
        : typeof details.pincode === 'string'
          ? details.pincode
          : '',
    qualification: typeof row.qualification === 'string' ? row.qualification : '',
    qualificationStream:
      typeof row.qualification_stream === 'string' ? row.qualification_stream : '',
    organizationName: typeof row.organization_name === 'string' ? row.organization_name : '',
    callDate: typeof row.call_date === 'string' && row.call_date ? row.call_date : null,
    callSlot: typeof row.call_slot === 'string' && row.call_slot ? row.call_slot : null,
    selectedProjectId:
      typeof row.selected_project_id === 'string' ? row.selected_project_id : '',
    details,
    confirmationEmailSentAt:
      typeof row.confirmation_email_sent_at === 'string' ? row.confirmation_email_sent_at : null,
    enquiryStage: deriveDefaultEnquiryStage(
      base.quotationStatus,
      base.isQuotationRequest,
      row.enquiry_stage ?? details.enquiryStage,
    ),
    quotationStage: deriveDefaultQuotationStage(
      base.quotationStatus,
      Boolean(linkId),
      row.quotation_stage ?? details.quotationStage,
    ),
    quotationValidUntil:
      typeof row.quotation_valid_until === 'string'
        ? row.quotation_valid_until
        : typeof details.quotationValidUntil === 'string'
          ? details.quotationValidUntil
          : null,
    quotationDescription:
      typeof row.quotation_description === 'string'
        ? row.quotation_description
        : typeof details.quotationDescription === 'string'
          ? details.quotationDescription
          : base.message,
    razorpayPaymentLinkId: linkId,
    razorpayPaymentLinkUrl: linkUrl,
  };
}

function mapLocalRowToQuotation(row: Record<string, unknown>): QuotationRecord {
  return {
    referenceId: typeof row.referenceId === 'string' ? row.referenceId : '',
    name: typeof row.name === 'string' ? row.name : '',
    email: typeof row.email === 'string' ? row.email : '',
    phone: typeof row.phone === 'string' ? row.phone : '',
    service: typeof row.service === 'string' ? row.service : '',
    projectType: typeof row.projectType === 'string' ? row.projectType : '',
    selectedProjectTitle:
      typeof row.selectedProjectTitle === 'string' ? row.selectedProjectTitle : '',
    message: typeof row.message === 'string' ? row.message : '',
    isQuotationRequest: row.isQuotationRequest === true,
    quotationStatus: normalizeQuotationStatus(row.quotationStatus),
    quotedCostInr: parseOptionalInt(row.quotedCostInr),
    deliveryDate: typeof row.deliveryDate === 'string' ? row.deliveryDate : null,
    feeInr: parseOptionalInt(row.feeInr),
    paymentMethod: typeof row.paymentMethod === 'string' ? row.paymentMethod : null,
    approvedAt: typeof row.approvedAt === 'string' ? row.approvedAt : null,
    paidAt: typeof row.paidAt === 'string' ? row.paidAt : null,
    confirmationEmailSent: row.confirmationEmailSent === true,
    submittedAt:
      typeof row.submittedAt === 'string' ? row.submittedAt : new Date().toISOString(),
  };
}

const CORE_LOCAL_ENQUIRY_KEYS = new Set([
  'referenceId',
  'name',
  'email',
  'phone',
  'whatsapp',
  'city',
  'address',
  'pincode',
  'qualification',
  'qualificationStream',
  'organizationName',
  'service',
  'projectType',
  'selectedProjectId',
  'selectedProjectTitle',
  'callDate',
  'callSlot',
  'feeInr',
  'paymentMethod',
  'isQuotationRequest',
  'quotationStatus',
  'quotedCostInr',
  'deliveryDate',
  'approvedAt',
  'paidAt',
  'confirmationEmailSent',
  'confirmationEmailSentAt',
  'message',
  'submittedAt',
  'details',
  'enquiryStage',
  'quotationStage',
  'quotationValidUntil',
  'quotationDescription',
  'razorpayPaymentLinkId',
  'razorpayPaymentLinkUrl',
]);

function mapLocalRowToFullEnquiry(row: Record<string, unknown>): AdminEnquiryRecord {
  const base = mapLocalRowToQuotation(row);
  const details: Record<string, unknown> =
    row.details && typeof row.details === 'object' && !Array.isArray(row.details)
      ? { ...(row.details as Record<string, unknown>) }
      : {};
  for (const [key, value] of Object.entries(row)) {
    if (!CORE_LOCAL_ENQUIRY_KEYS.has(key) && value !== undefined && value !== '') {
      details[key] = value;
    }
  }
  const linkId =
    typeof row.razorpayPaymentLinkId === 'string'
      ? row.razorpayPaymentLinkId
      : typeof details.razorpayPaymentLinkId === 'string'
        ? details.razorpayPaymentLinkId
        : null;
  const linkUrl =
    typeof row.razorpayPaymentLinkUrl === 'string'
      ? row.razorpayPaymentLinkUrl
      : typeof details.razorpayPaymentLinkUrl === 'string'
        ? details.razorpayPaymentLinkUrl
        : null;
  return {
    ...base,
    whatsapp: typeof row.whatsapp === 'string' ? row.whatsapp : '',
    city: typeof row.city === 'string' ? row.city : '',
    address: typeof row.address === 'string' ? row.address : '',
    pincode:
      typeof row.pincode === 'string'
        ? row.pincode
        : typeof details.pincode === 'string'
          ? details.pincode
          : '',
    qualification: typeof row.qualification === 'string' ? row.qualification : '',
    qualificationStream:
      typeof row.qualificationStream === 'string' ? row.qualificationStream : '',
    organizationName: typeof row.organizationName === 'string' ? row.organizationName : '',
    callDate: typeof row.callDate === 'string' && row.callDate ? row.callDate : null,
    callSlot: typeof row.callSlot === 'string' && row.callSlot ? row.callSlot : null,
    selectedProjectId:
      typeof row.selectedProjectId === 'string' ? row.selectedProjectId : '',
    details,
    confirmationEmailSentAt:
      typeof row.confirmationEmailSentAt === 'string' ? row.confirmationEmailSentAt : null,
    enquiryStage: deriveDefaultEnquiryStage(
      base.quotationStatus,
      base.isQuotationRequest,
      row.enquiryStage ?? details.enquiryStage,
    ),
    quotationStage: deriveDefaultQuotationStage(
      base.quotationStatus,
      Boolean(linkId),
      row.quotationStage ?? details.quotationStage,
    ),
    quotationValidUntil:
      typeof row.quotationValidUntil === 'string'
        ? row.quotationValidUntil
        : typeof details.quotationValidUntil === 'string'
          ? details.quotationValidUntil
          : null,
    quotationDescription:
      typeof row.quotationDescription === 'string'
        ? row.quotationDescription
        : typeof details.quotationDescription === 'string'
          ? details.quotationDescription
          : base.message,
    razorpayPaymentLinkId: linkId,
    razorpayPaymentLinkUrl: linkUrl,
  };
}

function isQuotationCandidateRecord(q: QuotationRecord): boolean {
  if (q.projectType === 'Ready-Made Project') return false;
  if (q.isQuotationRequest || q.quotationStatus !== 'none') return true;
  if (q.service === PROJECT_SERVICE) return q.projectType === CUSTOM_PROJECT_TYPE;
  return QUOTATION_ELIGIBLE_SERVICES.has(q.service);
}

function hashAdminPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyScryptPasscode(passcode: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(passcode, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function verifyEnvPasscode(candidate: string, configured: string): boolean {
  const a = crypto.createHash('sha256').update(candidate).digest();
  const b = crypto.createHash('sha256').update(configured).digest();
  return crypto.timingSafeEqual(a, b);
}

async function getStoredAdminHash(): Promise<string | null> {
  const adminFile = resolveDataFile('admin.json');
  if (fs.existsSync(adminFile)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(adminFile, 'utf8')) as { passcodeHash?: unknown };
      if (typeof parsed.passcodeHash === 'string' && parsed.passcodeHash.startsWith('scrypt:')) {
        return parsed.passcodeHash;
      }
    } catch {
      // Ignore malformed file
    }
  }
  const sb = getSupabaseConnection();
  if (sb?.hasServiceRole) {
    const { data, error } = await sb.client
      .from('admin_config')
      .select('passcode_hash')
      .eq('id', 'primary')
      .maybeSingle();
    if (!error && data && typeof data.passcode_hash === 'string') {
      return data.passcode_hash;
    }
  }
  return null;
}

async function saveStoredAdminHash(passcodeHash: string): Promise<void> {
  const adminFile = resolveDataFile('admin.json');
  fs.writeFileSync(
    adminFile,
    JSON.stringify({ passcodeHash, updatedAt: new Date().toISOString() }, null, 2),
    { encoding: 'utf8', mode: 0o600 },
  );
  const sb = getSupabaseConnection();
  if (sb?.hasServiceRole) {
    await sb.client.from('admin_config').upsert({
      id: 'primary',
      passcode_hash: passcodeHash,
      updated_at: new Date().toISOString(),
    });
  }
}

function signAdminToken(claims: AdminSessionClaims): string {
  const payload = Buffer.from(JSON.stringify(claims), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`admin:${payload}`)
    .digest('base64url');
  return `${payload}.${signature}`;
}

function verifyAdminToken(rawToken: string): AdminSessionClaims | null {
  const parts = rawToken.split('.');
  if (parts.length !== 2) return null;
  const [payload, signature] = parts;
  if (!payload || !signature) return null;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`admin:${payload}`)
    .digest('base64url');
  const sigBuf = Buffer.from(signature, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as AdminSessionClaims;
    if (
      !parsed ||
      parsed.role !== 'admin' ||
      typeof parsed.jti !== 'string' ||
      typeof parsed.exp !== 'number' ||
      Date.now() > parsed.exp ||
      revokedAdminSessionIds.has(parsed.jti)
    ) {
      return null;
    }
    return parsed;
  } catch {
    adminSessionCredentials.delete(rawToken.split('.')[0] || '');
    return null;
  }
}

function requireAdminToken(req: Request, res: Response): AdminSessionClaims | null {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const claims = token ? verifyAdminToken(token) : null;
  if (!claims) {
    res.status(401).json({ ok: false, error: 'Admin authentication required.' });
    return null;
  }
  return claims;
}

async function fetchAllAdminEnquiries(adminPasscode: string): Promise<{
  enquiries: AdminEnquiryRecord[];
  supabaseSynced: boolean;
  supabaseWarning?: string;
}> {
  const byRef = new Map<string, AdminEnquiryRecord>();
  for (const row of readLocalEnquiries()) {
    const mapped = mapLocalRowToFullEnquiry(row);
    if (mapped.referenceId) {
      byRef.set(mapped.referenceId.toUpperCase(), mapped);
    }
  }

  let supabaseSynced = false;
  let supabaseWarning: string | undefined;
  const sb = getSupabaseConnection();
  if (sb) {
    try {
      if (sb.hasServiceRole) {
        const { data, error } = await sb.client
          .from('enquiries')
          .select('*')
          .order('submitted_at', { ascending: false })
          .limit(500);
        if (!error && Array.isArray(data)) {
          supabaseSynced = true;
          for (const row of data as Array<Record<string, unknown>>) {
            const mapped = mapSupabaseRowToFullEnquiry(row);
            if (!mapped.referenceId) continue;
            const key = mapped.referenceId.toUpperCase();
            const existing = byRef.get(key);
            if (existing) {
              const merged = mergeQuotationRecord(existing, mapped);
              byRef.set(key, {
                ...existing,
                ...mapped,
                ...merged,
              });
            } else {
              byRef.set(key, mapped);
            }
          }
        } else if (error) {
          supabaseWarning = error.message;
        }
      } else if (adminPasscode) {
        const { data, error } = await sb.client.rpc('admin_list_enquiries', {
          p_passcode: adminPasscode,
        });
        if (!error && Array.isArray(data)) {
          supabaseSynced = true;
          for (const row of data as Array<Record<string, unknown>>) {
            const mapped = mapSupabaseRowToFullEnquiry(row);
            if (!mapped.referenceId) continue;
            const key = mapped.referenceId.toUpperCase();
            const existing = byRef.get(key);
            if (existing) {
              const merged = mergeQuotationRecord(existing, mapped);
              byRef.set(key, {
                ...existing,
                ...mapped,
                ...merged,
              });
            } else {
              byRef.set(key, mapped);
            }
          }
        } else if (error) {
          supabaseWarning = error.message;
        }
      }
    } catch (err) {
      supabaseWarning = err instanceof Error ? err.message : 'Supabase lookup skipped.';
    }
  }

  const enquiries = Array.from(byRef.values()).sort(
    (a, b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt),
  );
  return { enquiries, supabaseSynced, supabaseWarning };
}

async function fetchAllAdminLogins(adminPasscode: string): Promise<{
  logins: AdminLoginRecord[];
  supabaseSynced: boolean;
}> {
  const byId = new Map<string, AdminLoginRecord>();
  for (const item of readLocalLogins()) {
    if (item.loginId) {
      byId.set(item.loginId.toUpperCase(), item);
    }
  }

  let supabaseSynced = false;
  const sb = getSupabaseConnection();
  if (sb) {
    try {
      if (sb.hasServiceRole) {
        const { data, error } = await sb.client
          .from('logins')
          .select('login_id, name, phone, email, logged_in_at')
          .order('logged_in_at', { ascending: false })
          .limit(500);
        if (!error && Array.isArray(data)) {
          supabaseSynced = true;
          for (const row of data as Array<Record<string, unknown>>) {
            const loginId = typeof row.login_id === 'string' ? row.login_id : '';
            if (!loginId) continue;
            byId.set(loginId.toUpperCase(), {
              loginId,
              name: typeof row.name === 'string' ? row.name : '',
              phone: typeof row.phone === 'string' ? row.phone : '',
              email: typeof row.email === 'string' ? row.email : '',
              loggedInAt:
                typeof row.logged_in_at === 'string'
                  ? row.logged_in_at
                  : new Date().toISOString(),
            });
          }
        }
      } else if (adminPasscode) {
        const { data, error } = await sb.client.rpc('admin_list_logins', {
          p_passcode: adminPasscode,
        });
        if (!error && Array.isArray(data)) {
          supabaseSynced = true;
          for (const row of data as Array<Record<string, unknown>>) {
            const loginId = typeof row.login_id === 'string' ? row.login_id : '';
            if (!loginId) continue;
            byId.set(loginId.toUpperCase(), {
              loginId,
              name: typeof row.name === 'string' ? row.name : '',
              phone: typeof row.phone === 'string' ? row.phone : '',
              email: typeof row.email === 'string' ? row.email : '',
              loggedInAt:
                typeof row.logged_in_at === 'string'
                  ? row.logged_in_at
                  : new Date().toISOString(),
            });
          }
        }
      }
    } catch {
      // Fallback to local logins
    }
  }

  const logins = Array.from(byId.values()).sort(
    (a, b) => Date.parse(b.loggedInAt) - Date.parse(a.loggedInAt),
  );
  return { logins, supabaseSynced };
}

interface EmailDispatchResult {
  sent: boolean;
  provider: 'resend' | 'smtp' | 'recorded';
  note: string;
}

async function sendConfirmationEmail(params: {
  to: string;
  name: string;
  referenceId: string;
  service: string;
  costInr: number;
  deliveryDate: string;
  paymentMethod: string;
}): Promise<EmailDispatchResult> {
  const fromAddress = process.env.MAIL_FROM?.trim() || 'Draftline <onboarding@resend.dev>';
  const subject = `Draftline Order Confirmed · Reference ID ${params.referenceId}`;
  const formattedCost = `₹${params.costInr.toLocaleString('en-IN')}`;

  const textBody = [
    `Hello ${params.name},`,
    '',
    `Your payment of ${formattedCost} (${params.paymentMethod}) has been confirmed.`,
    `Reference ID: ${params.referenceId}`,
    `Service: ${params.service}`,
    `Scheduled Delivery Date: ${params.deliveryDate}`,
    '',
    `You can track your order anytime on Draftline using Reference ID: ${params.referenceId}.`,
    '',
    'Regards,',
    'Draftline Team',
  ].join('\n');

  const htmlBody = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#0b0b0d;color:#ffffff;border:1px solid #27272a;">
      <div style="border-bottom:2px solid #C45308;padding-bottom:12px;margin-bottom:20px;">
        <strong style="font-size:16px;letter-spacing:0.04em;">DRAFTLINE</strong>
      </div>
      <p style="margin:0 0 12px;font-size:15px;">Hello ${escapeHtml(params.name)},</p>
      <p style="margin:0 0 18px;font-size:14px;color:#d4d4d8;">
        Your quotation payment has been received and your order is now confirmed.
      </p>
      <div style="background:#141416;border:1px solid #3f3f46;border-left:3px solid #E15F09;padding:16px;margin-bottom:20px;">
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.12em;color:#EFA573;">Reference ID (Use to Track Order)</div>
        <div style="font-size:20px;font-weight:700;font-family:monospace;margin:4px 0 12px;color:#ffffff;">${escapeHtml(params.referenceId)}</div>
        <div style="font-size:13px;color:#e4e4e7;line-height:1.6;">
          <div><strong>Service:</strong> ${escapeHtml(params.service)}</div>
          <div><strong>Amount Paid:</strong> ${escapeHtml(formattedCost)} (${escapeHtml(params.paymentMethod)})</div>
          <div><strong>Delivery Date:</strong> ${escapeHtml(params.deliveryDate)}</div>
        </div>
      </div>
      <p style="margin:0;font-size:13px;color:#a1a1aa;">
        Open <strong>Track Your Order</strong> on Draftline and enter <strong>${escapeHtml(params.referenceId)}</strong> to monitor progress.
      </p>
    </div>
  `.trim();

  let sent = false;
  let provider: 'resend' | 'smtp' | 'recorded' = 'recorded';
  let note = `Payment confirmed for Reference ID ${params.referenceId}. Confirmation receipt logged (configure RESEND_API_KEY or SMTP credentials for live inbox delivery).`;

  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpPort = Number(process.env.SMTP_PORT || '587');
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();

  if (resendApiKey) {
    try {
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [params.to],
          subject,
          text: textBody,
          html: htmlBody,
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (resendRes.ok) {
        sent = true;
        provider = 'resend';
        note = `Confirmation email with Reference ID ${params.referenceId} sent to ${params.to}.`;
      } else {
        const errText = await resendRes.text().catch(() => '');
        console.warn('Resend email dispatch returned error:', resendRes.status, errText);
      }
    } catch (err) {
      console.warn('Resend email dispatch failed:', err);
    }
  } else if (smtpHost && smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: Number.isFinite(smtpPort) ? smtpPort : 587,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });
      await transporter.sendMail({
        from: process.env.MAIL_FROM?.trim() || smtpUser,
        to: params.to,
        subject,
        text: textBody,
        html: htmlBody,
      });
      sent = true;
      provider = 'smtp';
      note = `Confirmation email with Reference ID ${params.referenceId} sent to ${params.to}.`;
    } catch (err) {
      console.warn('SMTP email dispatch failed:', err);
    }
  }

  try {
    const emailsFile = resolveDataFile('emails.jsonl');
    fs.appendFileSync(
      emailsFile,
      `${JSON.stringify({
        referenceId: params.referenceId,
        to: params.to,
        subject,
        costInr: params.costInr,
        deliveryDate: params.deliveryDate,
        provider,
        sent,
        loggedAt: new Date().toISOString(),
      })}\n`,
      { encoding: 'utf8', mode: 0o600 },
    );
  } catch (logErr) {
    console.warn('Failed to log email dispatch:', logErr);
  }

  return { sent, provider, note };
}

async function sendLifecycleEmail(params: {
  to: string;
  subject: string;
  heading: string;
  bodyLines: string[];
  referenceId?: string;
  costInr?: number;
  deliveryDate?: string;
}): Promise<EmailDispatchResult> {
  const fromAddress = process.env.MAIL_FROM?.trim() || 'Draftline <onboarding@resend.dev>';
  const textBody = [params.heading, '', ...params.bodyLines, '', 'Regards,', 'Draftline Team'].join(
    '\n',
  );
  const htmlBody = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#071A21;color:#ffffff;border:1px solid #163845;">
      <div style="border-bottom:2px solid #C45308;padding-bottom:12px;margin-bottom:20px;">
        <strong style="font-size:15px;letter-spacing:0.06em;">DRAFTLINE</strong>
      </div>
      <h2 style="margin:0 0 12px;font-size:17px;color:#ffffff;">${escapeHtml(params.heading)}</h2>
      ${params.bodyLines
        .map(
          (line) =>
            `<p style="margin:0 0 10px;font-size:14px;line-height:1.6;color:#cbd5e1;">${escapeHtml(line)}</p>`,
        )
        .join('')}
      ${
        params.referenceId
          ? `<div style="margin-top:16px;padding:12px 14px;background:#0C222A;border:1px solid #1e4b5b;font-family:monospace;font-size:13px;color:#38BDF8;">Reference: ${escapeHtml(params.referenceId)}</div>`
          : ''
      }
    </div>
  `.trim();

  let sent = false;
  let provider: 'resend' | 'smtp' | 'recorded' = 'recorded';
  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  const smtpHost = process.env.SMTP_HOST?.trim();
  const smtpPort = Number(process.env.SMTP_PORT || '587');
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();

  if (resendApiKey) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [params.to],
          subject: params.subject,
          text: textBody,
          html: htmlBody,
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        sent = true;
        provider = 'resend';
      }
    } catch {
      // Fallback to recorded log
    }
  } else if (smtpHost && smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: Number.isFinite(smtpPort) ? smtpPort : 587,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });
      await transporter.sendMail({
        from: process.env.MAIL_FROM?.trim() || smtpUser,
        to: params.to,
        subject: params.subject,
        text: textBody,
        html: htmlBody,
      });
      sent = true;
      provider = 'smtp';
    } catch {
      // Fallback to recorded log
    }
  }

  try {
    const emailsFile = resolveDataFile('emails.jsonl');
    fs.appendFileSync(
      emailsFile,
      `${JSON.stringify({
        referenceId: params.referenceId || 'SYS-NOTE',
        to: params.to,
        subject: params.subject,
        costInr: params.costInr ?? 0,
        deliveryDate: params.deliveryDate ?? '',
        provider,
        sent,
        loggedAt: new Date().toISOString(),
      })}\n`,
      { encoding: 'utf8', mode: 0o600 },
    );
  } catch {
    // Ignore logging error
  }

  return {
    sent,
    provider,
    note: sent
      ? `Email sent to ${params.to} via ${provider}.`
      : `Notification recorded (configure RESEND_API_KEY or SMTP credentials for live inbox delivery).`,
  };
}

function readLocalProjects(): ProjectRecord[] {
  const file = resolveDataFile('projects.jsonl');
  if (!fs.existsSync(file)) return [];
  const raw = fs.readFileSync(file, 'utf8');
  const map = new Map<string, ProjectRecord>();
  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const parsed = JSON.parse(trimmed) as ProjectRecord;
      if (parsed && typeof parsed.projectRef === 'string') {
        map.set(parsed.projectRef.toUpperCase(), parsed);
      }
    } catch {
      // Ignore malformed line
    }
  }
  return Array.from(map.values()).sort(
    (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
  );
}

function writeLocalProjects(projects: ProjectRecord[]): void {
  const file = resolveDataFile('projects.jsonl');
  const tmpFile = `${file}.${process.pid}.tmp`;
  const body = projects.map((p) => JSON.stringify(p)).join('\n') + (projects.length ? '\n' : '');
  fs.writeFileSync(tmpFile, body, { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpFile, file);
}

function mapSupabaseProjectRow(row: Record<string, unknown>): ProjectRecord {
  const rawUpdates = Array.isArray(row.updates) ? row.updates : [];
  return {
    projectRef: typeof row.project_ref === 'string' ? row.project_ref : '',
    enquiryReferenceId:
      typeof row.enquiry_reference_id === 'string' ? row.enquiry_reference_id : null,
    customerName: typeof row.customer_name === 'string' ? row.customer_name : '',
    customerEmail: typeof row.customer_email === 'string' ? row.customer_email : '',
    customerPhone: typeof row.customer_phone === 'string' ? row.customer_phone : '',
    service: typeof row.service === 'string' ? row.service : '',
    title: typeof row.title === 'string' ? row.title : '',
    startDate: typeof row.start_date === 'string' ? row.start_date : '',
    expectedCompletionDate:
      typeof row.expected_completion_date === 'string' ? row.expected_completion_date : '',
    assignedTo: typeof row.assigned_to === 'string' ? row.assigned_to : 'Unassigned',
    status: ALLOWED_PROJECT_STATUSES.has(row.status as ProjectStatus)
      ? (row.status as ProjectStatus)
      : 'Planning',
    progressPercent: typeof row.progress_percent === 'number' ? row.progress_percent : 0,
    updates: rawUpdates as ProjectUpdateEntry[],
    createdAt: typeof row.created_at === 'string' ? row.created_at : new Date().toISOString(),
    updatedAt: typeof row.updated_at === 'string' ? row.updated_at : new Date().toISOString(),
  };
}

async function fetchAllAdminProjects(): Promise<ProjectRecord[]> {
  const byRef = new Map<string, ProjectRecord>();
  for (const p of readLocalProjects()) {
    byRef.set(p.projectRef.toUpperCase(), p);
  }
  const sb = getSupabaseConnection();
  if (sb?.hasServiceRole) {
    try {
      const { data, error } = await sb.client
        .from('projects')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(500);
      if (!error && Array.isArray(data)) {
        for (const row of data as Array<Record<string, unknown>>) {
          const mapped = mapSupabaseProjectRow(row);
          if (mapped.projectRef) {
            byRef.set(mapped.projectRef.toUpperCase(), mapped);
          }
        }
      }
    } catch {
      // Table may not be migrated yet; use local store
    }
  }
  return Array.from(byRef.values()).sort(
    (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
  );
}

async function upsertProjectRecord(project: ProjectRecord): Promise<void> {
  const existing = readLocalProjects();
  const key = project.projectRef.toUpperCase();
  const filtered = existing.filter((p) => p.projectRef.toUpperCase() !== key);
  writeLocalProjects([project, ...filtered]);

  const sb = getSupabaseConnection();
  if (sb?.hasServiceRole) {
    try {
      await sb.client.from('projects').upsert({
        project_ref: project.projectRef,
        enquiry_reference_id: project.enquiryReferenceId,
        customer_name: project.customerName,
        customer_email: project.customerEmail,
        customer_phone: project.customerPhone,
        service: project.service,
        title: project.title,
        start_date: project.startDate,
        expected_completion_date: project.expectedCompletionDate,
        assigned_to: project.assignedTo,
        status: project.status,
        progress_percent: project.progressPercent,
        updates: project.updates,
        created_at: project.createdAt,
        updated_at: project.updatedAt,
      });
    } catch {
      // Ignore if table is not migrated yet
    }
  }
}

async function deleteProjectRecord(projectRef: string): Promise<boolean> {
  const key = projectRef.trim().toUpperCase();
  const existing = readLocalProjects();
  const next = existing.filter((p) => p.projectRef.toUpperCase() !== key);
  const deletedLocal = next.length !== existing.length;
  if (deletedLocal) writeLocalProjects(next);

  let deletedRemote = false;
  const sb = getSupabaseConnection();
  if (sb?.hasServiceRole) {
    try {
      const { data, error } = await sb.client
        .from('projects')
        .delete()
        .eq('project_ref', key)
        .select('project_ref');
      if (!error && Array.isArray(data) && data.length > 0) deletedRemote = true;
    } catch {
      // Ignore if table is not migrated yet
    }
  }
  return deletedLocal || deletedRemote;
}

function readLocalNotifications(): NotificationRecord[] {
  const file = resolveDataFile('notifications.jsonl');
  if (!fs.existsSync(file)) return [];
  const raw = fs.readFileSync(file, 'utf8');
  const map = new Map<string, NotificationRecord>();
  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const parsed = JSON.parse(trimmed) as NotificationRecord;
      if (parsed && typeof parsed.id === 'string') {
        map.set(parsed.id, parsed);
      }
    } catch {
      // Ignore malformed line
    }
  }
  return Array.from(map.values())
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 300);
}

function writeLocalNotifications(items: NotificationRecord[]): void {
  const file = resolveDataFile('notifications.jsonl');
  const tmpFile = `${file}.${process.pid}.tmp`;
  const trimmed = items.slice(0, 300);
  const body = trimmed.map((n) => JSON.stringify(n)).join('\n') + (trimmed.length ? '\n' : '');
  fs.writeFileSync(tmpFile, body, { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpFile, file);
}

async function recordNotification(params: {
  type: NotificationType;
  title: string;
  message: string;
  referenceId?: string | null;
  customerEmail?: string | null;
  channel?: 'system' | 'email' | 'razorpay';
  emailSent?: boolean;
}): Promise<NotificationRecord> {
  const entry: NotificationRecord = {
    id: `NTF-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    type: params.type,
    title: params.title,
    message: params.message,
    referenceId: params.referenceId ?? null,
    customerEmail: params.customerEmail ?? null,
    channel: params.channel ?? 'system',
    emailSent: Boolean(params.emailSent),
    isRead: false,
    createdAt: new Date().toISOString(),
  };

  try {
    const existing = readLocalNotifications();
    writeLocalNotifications([entry, ...existing]);
  } catch {
    // Ignore local write errors
  }

  const sb = getSupabaseConnection();
  if (sb?.hasServiceRole) {
    try {
      await sb.client.from('notifications').insert({
        id: entry.id,
        type: entry.type,
        title: entry.title,
        message: entry.message,
        reference_id: entry.referenceId,
        customer_email: entry.customerEmail,
        channel: entry.channel,
        email_sent: entry.emailSent,
        is_read: entry.isRead,
        created_at: entry.createdAt,
      });
    } catch {
      // Ignore if table not migrated
    }
  }
  return entry;
}

async function fetchAllNotifications(): Promise<NotificationRecord[]> {
  const byId = new Map<string, NotificationRecord>();
  for (const item of readLocalNotifications()) {
    byId.set(item.id, item);
  }
  const sb = getSupabaseConnection();
  if (sb?.hasServiceRole) {
    try {
      const { data, error } = await sb.client
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
      if (!error && Array.isArray(data)) {
        for (const row of data as Array<Record<string, unknown>>) {
          const id = typeof row.id === 'string' ? row.id : '';
          if (!id) continue;
          byId.set(id, {
            id,
            type: (typeof row.type === 'string' ? row.type : 'system') as NotificationType,
            title: typeof row.title === 'string' ? row.title : '',
            message: typeof row.message === 'string' ? row.message : '',
            referenceId: typeof row.reference_id === 'string' ? row.reference_id : null,
            customerEmail: typeof row.customer_email === 'string' ? row.customer_email : null,
            channel: (typeof row.channel === 'string' ? row.channel : 'system') as
              | 'system'
              | 'email'
              | 'razorpay',
            emailSent: row.email_sent === true,
            isRead: row.is_read === true,
            createdAt:
              typeof row.created_at === 'string' ? row.created_at : new Date().toISOString(),
          });
        }
      }
    } catch {
      // Ignore if table not migrated
    }
  }
  return Array.from(byId.values()).sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  );
}

async function markNotificationsRead(id?: string): Promise<void> {
  const existing = readLocalNotifications();
  const next = existing.map((item) => (!id || item.id === id ? { ...item, isRead: true } : item));
  writeLocalNotifications(next);

  const sb = getSupabaseConnection();
  if (sb?.hasServiceRole) {
    try {
      if (id) {
        await sb.client.from('notifications').update({ is_read: true }).eq('id', id);
      } else {
        await sb.client.from('notifications').update({ is_read: true }).eq('is_read', false);
      }
    } catch {
      // Ignore if table not migrated
    }
  }
}

function readTeamMembers(): TeamMemberRecord[] {
  const file = resolveDataFile('team.json');
  if (!fs.existsSync(file)) {
    return [
      {
        id: 'TM-PRIMARY',
        name: 'Primary Super Admin',
        email: 'admin@draftline.in',
        role: 'Super Admin',
        status: 'active',
        createdAt: new Date().toISOString(),
        lastActiveAt: new Date().toISOString(),
      },
    ];
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as TeamMemberRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveTeamMembers(members: TeamMemberRecord[]): void {
  const file = resolveDataFile('team.json');
  const tmpFile = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(members, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpFile, file);
}

async function fetchAllTeamMembers(): Promise<TeamMemberRecord[]> {
  const byEmail = new Map<string, TeamMemberRecord>();
  for (const m of readTeamMembers()) {
    byEmail.set(m.email.toLowerCase(), m);
  }
  const sb = getSupabaseConnection();
  if (sb?.hasServiceRole) {
    try {
      const { data, error } = await sb.client
        .from('admin_team_members')
        .select('id, name, email, role, status, created_at, last_active_at')
        .order('created_at', { ascending: true });
      if (!error && Array.isArray(data)) {
        for (const row of data as Array<Record<string, unknown>>) {
          const email = typeof row.email === 'string' ? row.email.toLowerCase() : '';
          if (!email) continue;
          const existing = byEmail.get(email);
          byEmail.set(email, {
            id: typeof row.id === 'string' ? row.id : `TM-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
            name: typeof row.name === 'string' ? row.name : 'Team Member',
            email,
            role: ALLOWED_ADMIN_ROLES.has(row.role as AdminRole)
              ? (row.role as AdminRole)
              : 'Operations Manager',
            status: row.status === 'inactive' ? 'inactive' : 'active',
            passcodeHash: existing?.passcodeHash,
            createdAt:
              typeof row.created_at === 'string' ? row.created_at : new Date().toISOString(),
            lastActiveAt:
              typeof row.last_active_at === 'string' ? row.last_active_at : null,
          });
        }
      }
    } catch {
      // Ignore if table not migrated
    }
  }
  return Array.from(byEmail.values());
}

function readCustomerStatusOverrides(): Record<string, 'Active' | 'Suspended'> {
  const file = resolveDataFile('customer_status.json');
  if (!fs.existsSync(file)) return {};
  try {
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
    const out: Record<string, 'Active' | 'Suspended'> = {};
    for (const [k, v] of Object.entries(parsed || {})) {
      if (v === 'Suspended' || v === 'Active') {
        out[k] = v;
      }
    }
    return out;
  } catch {
    return {};
  }
}

function setCustomerStatusOverride(customerKey: string, status: 'Active' | 'Suspended'): void {
  const file = resolveDataFile('customer_status.json');
  const current = readCustomerStatusOverrides();
  current[customerKey] = status;
  const tmpFile = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(current, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpFile, file);
}

async function createRazorpayStandalonePaymentLink(params: {
  config: RazorpayRuntimeConfig;
  amountPaise: number;
  description: string;
  customerName: string;
  email: string;
  phone: string;
  referenceId: string;
}): Promise<{ linkId: string; shortUrl: string; qrImageUrl: string }> {
  const auth = Buffer.from(`${params.config.keyId}:${params.config.keySecret}`).toString('base64');
  const expireBy = Math.floor(Date.now() / 1000) + 14 * 24 * 60 * 60;
  const res = await fetch('https://api.razorpay.com/v1/payment_links', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: params.amountPaise,
      currency: 'INR',
      accept_partial: false,
      description: params.description.slice(0, 200),
      reference_id: params.referenceId.slice(0, 40),
      customer: {
        name: params.customerName.slice(0, 80) || 'Draftline Client',
        email: params.email,
        contact: `+91${params.phone.replace(/\D/g, '').slice(-10)}`,
      },
      notify: { sms: false, email: false },
      reminder_enable: true,
      expire_by: expireBy,
      notes: {
        referenceId: params.referenceId,
        flow: 'quotation_payment_link',
      },
    }),
    signal: AbortSignal.timeout(10000),
  });
  const payload = (await res.json().catch(() => ({}))) as {
    id?: unknown;
    short_url?: unknown;
    error?: { description?: unknown };
  };
  if (!res.ok || typeof payload.id !== 'string' || typeof payload.short_url !== 'string') {
    const reason =
      typeof payload.error?.description === 'string'
        ? payload.error.description
        : 'Unable to create Razorpay payment link.';
    throw new Error(reason);
  }
  const qrImageUrl = await QRCode.toDataURL(payload.short_url, {
    width: 240,
    margin: 2,
    color: { dark: '#071A21', light: '#FFFFFF' },
  });
  return {
    linkId: payload.id,
    shortUrl: payload.short_url,
    qrImageUrl,
  };
}

function signSessionToken(claims: SessionClaims): string {
  const payload = Buffer.from(JSON.stringify(claims), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${signature}`;
}

function verifySessionToken(rawToken: string): SessionClaims | null {
  const parts = rawToken.split('.');
  if (parts.length !== 2) return null;
  const [payload, signature] = parts;
  if (!payload || !signature) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');

  const sigBuf = Buffer.from(signature, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as SessionClaims;
    if (
      !parsed ||
      typeof parsed.jti !== 'string' ||
      typeof parsed.name !== 'string' ||
      typeof parsed.phone !== 'string' ||
      typeof parsed.email !== 'string' ||
      typeof parsed.exp !== 'number' ||
      Date.now() > parsed.exp ||
      revokedSessionIds.has(parsed.jti)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function getBookedSlotsForDate(date: string): string[] {
  const dataDir = path.resolve(process.cwd(), 'data');
  const logFile = path.resolve(dataDir, 'enquiries.jsonl');
  if (!logFile.startsWith(dataDir + path.sep) || !fs.existsSync(logFile)) {
    return [];
  }
  const raw = fs.readFileSync(logFile, 'utf8');
  const booked: string[] = [];
  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      const parsed = JSON.parse(trimmed) as { callDate?: unknown; callSlot?: unknown };
      if (
        parsed.callDate === date &&
        typeof parsed.callSlot === 'string' &&
        ALLOWED_CALL_SLOTS.has(parsed.callSlot) &&
        !booked.includes(parsed.callSlot)
      ) {
        booked.push(parsed.callSlot);
      }
    } catch {
      // Ignore malformed lines
    }
  }
  return booked;
}

function sanitizeSampleBasename(rawName: string): string {
  const base = path.basename(rawName).replace(/[^a-zA-Z0-9._ -]/g, '_').trim();
  return base.slice(0, 120);
}

function hasValidDocumentMagicBytes(ext: string, buf: Buffer): boolean {
  if (buf.length < 4) return false;
  if (ext === '.pdf') {
    return buf.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  const isZip = buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04;
  if (ext === '.docx' || ext === '.pptx') {
    return isZip;
  }
  const isOle = buf[0] === 0xd0 && buf[1] === 0xcf && buf[2] === 0x11 && buf[3] === 0xe0;
  const isRtf = ext === '.doc' && buf.subarray(0, 5).toString('ascii') === '{\\rtf';
  return isOle || isZip || isRtf;
}

function saveUploadedDocument(
  folder: 'samples' | 'ip-documents',
  referenceId: string,
  ext: string,
  buf: Buffer,
): string {
  const dataDir = path.resolve(process.cwd(), 'data');
  const targetDir = path.resolve(dataDir, folder);
  fs.mkdirSync(targetDir, { recursive: true, mode: 0o700 });
  const storedName = `${referenceId}${ext}`;
  const targetPath = path.resolve(targetDir, storedName);
  if (!targetPath.startsWith(targetDir + path.sep)) {
    throw new Error('Invalid storage path');
  }
  fs.writeFileSync(targetPath, buf, { mode: 0o600 });
  return storedName;
}

interface SupabaseConnection {
  client: SupabaseClient;
  hasServiceRole: boolean;
}

let cachedSupabaseUrl = '';
let cachedSupabaseKey = '';
let cachedSupabaseConn: SupabaseConnection | null = null;

function resolveSupabaseUrl(): string {
  const rawUrl = process.env.SUPABASE_URL?.trim();
  const rawProjectId = process.env.SUPABASE_PROJECT_ID?.trim();
  const candidate =
    rawUrl ||
    (rawProjectId && /^[a-z0-9-]{8,40}$/i.test(rawProjectId)
      ? `https://${rawProjectId}.supabase.co`
      : '');
  if (!candidate) return '';
  try {
    const parsed = new URL(candidate);
    if (
      parsed.protocol === 'https:' &&
      (parsed.hostname.endsWith('.supabase.co') || parsed.hostname.endsWith('.supabase.in'))
    ) {
      return parsed.origin;
    }
    return '';
  } catch {
    return '';
  }
}

function getSupabaseConnection(): SupabaseConnection | null {
  const url = resolveSupabaseUrl();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '';
  const publishableKey =
    process.env.SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.SUPABASE_ANON_KEY?.trim() ||
    process.env.SUPABASE_KEY?.trim() ||
    '';
  const key = serviceRoleKey || publishableKey;
  if (!url || !key) {
    return null;
  }
  if (cachedSupabaseConn && cachedSupabaseUrl === url && cachedSupabaseKey === key) {
    return cachedSupabaseConn;
  }
  const client = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  cachedSupabaseUrl = url;
  cachedSupabaseKey = key;
  cachedSupabaseConn = {
    client,
    hasServiceRole: Boolean(serviceRoleKey),
  };
  return cachedSupabaseConn;
}

async function fetchBookedSlotsWithSupabase(date: string): Promise<string[]> {
  const localSlots = getBookedSlotsForDate(date);
  const sb = getSupabaseConnection();
  if (!sb) {
    return localSlots;
  }

  const merged = new Set(localSlots);
  try {
    if (sb.hasServiceRole) {
      const { data, error } = await sb.client
        .from('enquiries')
        .select('call_slot')
        .eq('call_date', date)
        .not('call_slot', 'is', null);
      if (!error && Array.isArray(data)) {
        for (const row of data) {
          if (typeof row.call_slot === 'string' && ALLOWED_CALL_SLOTS.has(row.call_slot)) {
            merged.add(row.call_slot);
          }
        }
      }
    } else {
      const { data, error } = await sb.client.rpc('get_booked_slots', { p_date: date });
      if (!error && Array.isArray(data)) {
        for (const row of data as Array<{ call_slot?: unknown }>) {
          if (typeof row.call_slot === 'string' && ALLOWED_CALL_SLOTS.has(row.call_slot)) {
            merged.add(row.call_slot);
          }
        }
      }
    }
  } catch (err) {
    console.warn('Supabase slot lookup skipped:', err);
  }
  return Array.from(merged);
}

interface TrackableOrderRow {
  referenceId: string;
  service: string;
  projectTitle: string;
  projectLevel: string;
  projectDomain: string;
  projectTimeline: string;
  quotationStatus: QuotationStatus;
  quotedCostInr: number | null;
  deliveryDate: string | null;
  feeInr: number | null;
  paidAt: string | null;
  submittedAt: string;
}

const QUOTATION_STATUS_RANK: Record<QuotationStatus, number> = {
  none: 0,
  pending: 1,
  approved: 2,
  rejected: 2,
  paid: 3,
};

function pickMostAdvancedQuotationStatus(a: QuotationStatus, b: QuotationStatus): QuotationStatus {
  return QUOTATION_STATUS_RANK[b] > QUOTATION_STATUS_RANK[a] ? b : a;
}

function mergeQuotationRecord<T extends QuotationRecord>(
  existing: T | undefined,
  incoming: T,
): T {
  if (!existing) return incoming;
  const mergedStatus = pickMostAdvancedQuotationStatus(
    incoming.quotationStatus,
    existing.quotationStatus,
  );
  const existingApprovedAt = existing.approvedAt ? Date.parse(existing.approvedAt) : 0;
  const incomingApprovedAt = incoming.approvedAt ? Date.parse(incoming.approvedAt) : 0;
  const preferExistingApproval =
    mergedStatus === existing.quotationStatus &&
    existing.quotationStatus !== 'none' &&
    existingApprovedAt > incomingApprovedAt;

  return {
    ...existing,
    ...incoming,
    isQuotationRequest: incoming.isQuotationRequest || existing.isQuotationRequest,
    quotationStatus: mergedStatus,
    quotedCostInr: preferExistingApproval
      ? existing.quotedCostInr ?? incoming.quotedCostInr
      : incoming.quotedCostInr && incoming.quotedCostInr > 0
        ? incoming.quotedCostInr
        : existing.quotedCostInr,
    deliveryDate: preferExistingApproval
      ? existing.deliveryDate || incoming.deliveryDate
      : incoming.deliveryDate && incoming.deliveryDate.trim()
        ? incoming.deliveryDate
        : existing.deliveryDate,
    feeInr:
      incoming.feeInr && incoming.feeInr > 0 ? incoming.feeInr : existing.feeInr,
    paymentMethod: incoming.paymentMethod || existing.paymentMethod,
    approvedAt: preferExistingApproval
      ? existing.approvedAt || incoming.approvedAt
      : incoming.approvedAt || existing.approvedAt,
    paidAt: incoming.paidAt || existing.paidAt,
    confirmationEmailSent:
      incoming.confirmationEmailSent || existing.confirmationEmailSent,
  };
}

async function findOrderForTracking(refId: string): Promise<TrackableOrderRow | null> {
  const localMatch = readLocalEnquiries().find(
    (row) => typeof row.referenceId === 'string' && row.referenceId.toUpperCase() === refId,
  );
  const localStatus = normalizeQuotationStatus(localMatch?.quotationStatus);

  const sb = getSupabaseConnection();
  if (sb) {
    try {
      if (sb.hasServiceRole) {
        let data: Record<string, unknown> | null = null;
        let error: { message?: string } | null = null;
        const fullRes = await sb.client
          .from('enquiries')
          .select(
            'reference_id, service, selected_project_title, quotation_status, quoted_cost_inr, delivery_date, fee_inr, paid_at, details, submitted_at',
          )
          .eq('reference_id', refId)
          .maybeSingle();
        data = (fullRes.data as Record<string, unknown> | null) ?? null;
        error = fullRes.error;
        if (error) {
          const legacyRes = await sb.client
            .from('enquiries')
            .select('reference_id, service, selected_project_title, fee_inr, details, submitted_at')
            .eq('reference_id', refId)
            .maybeSingle();
          data = (legacyRes.data as Record<string, unknown> | null) ?? null;
          error = legacyRes.error;
        }
        if (!error && data) {
          const details =
            data.details && typeof data.details === 'object'
              ? (data.details as Record<string, unknown>)
              : {};
          const projectDomain =
            typeof details.projectDomain === 'string' ? details.projectDomain : '';
          const projectLevel =
            typeof details.projectLevel === 'string' ? details.projectLevel : '';
          const projectTimeline =
            typeof details.projectTimeline === 'string' ? details.projectTimeline : '';
          const projectTitle =
            typeof data.selected_project_title === 'string' && data.selected_project_title
              ? data.selected_project_title
              : projectDomain || (typeof data.service === 'string' ? data.service : 'Draftline Order');
          const sbStatus = normalizeQuotationStatus(data.quotation_status ?? details.quotationStatus);
          return {
            referenceId: refId,
            service: typeof data.service === 'string' ? data.service : '',
            projectTitle,
            projectLevel,
            projectDomain,
            projectTimeline,
            quotationStatus: pickMostAdvancedQuotationStatus(sbStatus, localStatus),
            quotedCostInr:
              typeof data.quoted_cost_inr === 'number'
                ? data.quoted_cost_inr
                : typeof localMatch?.quotedCostInr === 'number'
                  ? localMatch.quotedCostInr
                  : typeof details.quotedCostInr === 'number'
                    ? details.quotedCostInr
                    : null,
            deliveryDate:
              typeof data.delivery_date === 'string' && data.delivery_date
                ? data.delivery_date
                : typeof localMatch?.deliveryDate === 'string' && localMatch.deliveryDate
                  ? localMatch.deliveryDate
                  : typeof details.deliveryDate === 'string' && details.deliveryDate
                    ? details.deliveryDate
                    : null,
            feeInr:
              typeof data.fee_inr === 'number'
                ? data.fee_inr
                : typeof localMatch?.feeInr === 'number'
                  ? localMatch.feeInr
                  : null,
            paidAt:
              typeof data.paid_at === 'string' && data.paid_at
                ? data.paid_at
                : typeof localMatch?.paidAt === 'string' && localMatch.paidAt
                  ? localMatch.paidAt
                  : null,
            submittedAt:
              typeof data.submitted_at === 'string' ? data.submitted_at : new Date().toISOString(),
          };
        }
      } else {
        const { data, error } = await sb.client.rpc('track_order', { p_ref: refId });
        const row = Array.isArray(data) ? data[0] : null;
        if (!error && row && typeof row === 'object') {
          const r = row as Record<string, unknown>;
          const projectDomain =
            typeof r.project_domain === 'string' ? r.project_domain : '';
          const projectTitle =
            typeof r.selected_project_title === 'string' && r.selected_project_title
              ? r.selected_project_title
              : projectDomain || (typeof r.service === 'string' ? r.service : 'Draftline Order');
          const sbStatus = normalizeQuotationStatus(r.quotation_status);
          return {
            referenceId: refId,
            service: typeof r.service === 'string' ? r.service : '',
            projectTitle,
            projectLevel: typeof r.project_level === 'string' ? r.project_level : '',
            projectDomain,
            projectTimeline: typeof r.project_timeline === 'string' ? r.project_timeline : '',
            quotationStatus: pickMostAdvancedQuotationStatus(sbStatus, localStatus),
            quotedCostInr:
              typeof r.quoted_cost_inr === 'number' && r.quoted_cost_inr > 0
                ? r.quoted_cost_inr
                : typeof localMatch?.quotedCostInr === 'number'
                  ? localMatch.quotedCostInr
                  : null,
            deliveryDate:
              typeof r.delivery_date === 'string' && r.delivery_date
                ? r.delivery_date
                : typeof localMatch?.deliveryDate === 'string' && localMatch.deliveryDate
                  ? localMatch.deliveryDate
                  : null,
            feeInr:
              typeof r.fee_inr === 'number' && r.fee_inr > 0
                ? r.fee_inr
                : typeof localMatch?.feeInr === 'number'
                  ? localMatch.feeInr
                  : null,
            paidAt:
              typeof r.paid_at === 'string' && r.paid_at
                ? r.paid_at
                : typeof localMatch?.paidAt === 'string' && localMatch.paidAt
                  ? localMatch.paidAt
                  : null,
            submittedAt:
              typeof r.submitted_at === 'string' ? r.submitted_at : new Date().toISOString(),
          };
        }
      }
    } catch (err) {
      console.warn('Supabase order tracking lookup skipped:', err);
    }
  }

  if (localMatch) {
    const projectTitle =
      typeof localMatch.selectedProjectTitle === 'string' && localMatch.selectedProjectTitle
        ? localMatch.selectedProjectTitle
        : typeof localMatch.projectDomain === 'string' && localMatch.projectDomain
          ? localMatch.projectDomain
          : typeof localMatch.service === 'string'
            ? localMatch.service
            : 'Draftline Order';
    return {
      referenceId: refId,
      service: typeof localMatch.service === 'string' ? localMatch.service : '',
      projectTitle,
      projectLevel: typeof localMatch.projectLevel === 'string' ? localMatch.projectLevel : '',
      projectDomain: typeof localMatch.projectDomain === 'string' ? localMatch.projectDomain : '',
      projectTimeline:
        typeof localMatch.projectTimeline === 'string' ? localMatch.projectTimeline : '',
      quotationStatus: normalizeQuotationStatus(localMatch.quotationStatus),
      quotedCostInr:
        typeof localMatch.quotedCostInr === 'number' ? localMatch.quotedCostInr : null,
      deliveryDate: typeof localMatch.deliveryDate === 'string' ? localMatch.deliveryDate : null,
      feeInr: typeof localMatch.feeInr === 'number' ? localMatch.feeInr : null,
      paidAt: typeof localMatch.paidAt === 'string' ? localMatch.paidAt : null,
      submittedAt:
        typeof localMatch.submittedAt === 'string' ? localMatch.submittedAt : new Date().toISOString(),
    };
  }
  return null;
}

interface RazorpayRuntimeConfig {
  keyId: string;
  keySecret: string;
  mode: 'test' | 'live';
}

interface PendingRazorpayOrder {
  orderId: string;
  kind: 'quotation' | 'contact';
  amountPaise: number;
  feeInr: number;
  referenceId?: string;
  email: string;
  phone: string;
  service: string;
  createdAt: number;
}

interface PendingRazorpayQrOrder {
  qrId: string;
  qrType: 'razorpay_qr' | 'payment_link';
  kind: 'quotation' | 'contact';
  amountPaise: number;
  feeInr: number;
  referenceId?: string;
  email: string;
  phone: string;
  service: string;
  imageUrl: string;
  shortUrl?: string;
  createdAt: number;
}

const pendingRazorpayOrders = new Map<string, PendingRazorpayOrder>();
const pendingRazorpayQrOrders = new Map<string, PendingRazorpayQrOrder>();
const RAZORPAY_ORDER_TTL_MS = 30 * 60 * 1000;

function getRazorpayConfig(): RazorpayRuntimeConfig | null {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || '';
  if (!keyId || !keySecret) {
    return null;
  }
  return {
    keyId,
    keySecret,
    mode: keyId.startsWith('rzp_test_') ? 'test' : 'live',
  };
}

function cleanExpiredRazorpayOrders(): void {
  const now = Date.now();
  for (const [id, entry] of pendingRazorpayOrders.entries()) {
    if (now - entry.createdAt > RAZORPAY_ORDER_TTL_MS) {
      pendingRazorpayOrders.delete(id);
    }
  }
  for (const [id, entry] of pendingRazorpayQrOrders.entries()) {
    if (now - entry.createdAt > RAZORPAY_ORDER_TTL_MS) {
      pendingRazorpayQrOrders.delete(id);
    }
  }
}

async function createRazorpayOrder(params: {
  config: RazorpayRuntimeConfig;
  amountPaise: number;
  receipt: string;
  notes: Record<string, string>;
}): Promise<{ id: string; amount: number; currency: string }> {
  const auth = Buffer.from(`${params.config.keyId}:${params.config.keySecret}`).toString('base64');
  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: params.amountPaise,
      currency: 'INR',
      receipt: params.receipt.slice(0, 40),
      payment_capture: 1,
      notes: params.notes,
    }),
    signal: AbortSignal.timeout(10000),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    id?: unknown;
    amount?: unknown;
    currency?: unknown;
    error?: { description?: unknown };
  };

  if (!response.ok || typeof payload.id !== 'string') {
    const reason =
      typeof payload.error?.description === 'string'
        ? payload.error.description
        : 'Unable to create Razorpay order.';
    throw new Error(reason);
  }

  return {
    id: payload.id,
    amount: typeof payload.amount === 'number' ? payload.amount : params.amountPaise,
    currency: typeof payload.currency === 'string' ? payload.currency : 'INR',
  };
}

function verifyRazorpaySignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
  keySecret: string;
}): boolean {
  if (!/^[a-f0-9]{64}$/i.test(params.signature)) {
    return false;
  }
  const expectedHex = crypto
    .createHmac('sha256', params.keySecret)
    .update(`${params.orderId}|${params.paymentId}`)
    .digest('hex');
  try {
    const expectedBuf = Buffer.from(expectedHex, 'hex');
    const providedBuf = Buffer.from(params.signature, 'hex');
    return expectedBuf.length === providedBuf.length && crypto.timingSafeEqual(expectedBuf, providedBuf);
  } catch {
    return false;
  }
}

async function fetchAndVerifyRazorpayPayment(params: {
  config: RazorpayRuntimeConfig;
  paymentId: string;
  expectedOrderId: string;
  expectedAmountPaise: number;
}): Promise<{ ok: true; method: string | null } | { ok: false; error: string }> {
  const auth = Buffer.from(`${params.config.keyId}:${params.config.keySecret}`).toString('base64');
  const response = await fetch(
    `https://api.razorpay.com/v1/payments/${encodeURIComponent(params.paymentId)}`,
    {
      method: 'GET',
      headers: {
        Authorization: `Basic ${auth}`,
      },
      signal: AbortSignal.timeout(10000),
    },
  );

  const payload = (await response.json().catch(() => ({}))) as {
    id?: unknown;
    order_id?: unknown;
    amount?: unknown;
    currency?: unknown;
    status?: unknown;
    method?: unknown;
    error?: { description?: unknown };
  };

  if (!response.ok || typeof payload.id !== 'string') {
    const reason =
      typeof payload.error?.description === 'string'
        ? payload.error.description
        : 'Unable to verify payment with Razorpay.';
    return { ok: false, error: reason };
  }

  if (payload.id !== params.paymentId || payload.order_id !== params.expectedOrderId) {
    return { ok: false, error: 'Razorpay payment does not match the created order.' };
  }
  if (payload.amount !== params.expectedAmountPaise || payload.currency !== 'INR') {
    return { ok: false, error: 'Razorpay payment amount does not match the order total.' };
  }
  if (payload.status !== 'captured' && payload.status !== 'authorized') {
    return { ok: false, error: 'Razorpay payment has not been authorized or captured.' };
  }

  return {
    ok: true,
    method: typeof payload.method === 'string' ? payload.method : null,
  };
}

async function createRazorpayQrOrLink(params: {
  config: RazorpayRuntimeConfig;
  amountPaise: number;
  description: string;
  customerName: string;
  email: string;
  phone: string;
  notes: Record<string, string>;
}): Promise<{
  qrId: string;
  qrType: 'razorpay_qr' | 'payment_link';
  imageUrl: string;
  shortUrl?: string;
}> {
  const auth = Buffer.from(`${params.config.keyId}:${params.config.keySecret}`).toString('base64');
  const closeBy = Math.floor(Date.now() / 1000) + 1800;

  try {
    const qrRes = await fetch('https://api.razorpay.com/v1/payments/qr_codes', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        type: 'upi_qr',
        name: params.customerName.slice(0, 80) || 'Draftline Studios',
        usage: 'single_use',
        fixed_amount: true,
        payment_amount: params.amountPaise,
        description: params.description.slice(0, 120),
        close_by: closeBy,
        notes: params.notes,
      }),
      signal: AbortSignal.timeout(10000),
    });

    const qrPayload = (await qrRes.json().catch(() => ({}))) as {
      id?: unknown;
      image_url?: unknown;
    };
    if (qrRes.ok && typeof qrPayload.id === 'string' && typeof qrPayload.image_url === 'string') {
      return {
        qrId: qrPayload.id,
        qrType: 'razorpay_qr',
        imageUrl: qrPayload.image_url,
      };
    }
  } catch {
    // Fall back to Razorpay Payment Link + server-generated QR code
  }

  const linkRes = await fetch('https://api.razorpay.com/v1/payment_links', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: params.amountPaise,
      currency: 'INR',
      accept_partial: false,
      description: params.description.slice(0, 200),
      customer: {
        name: params.customerName.slice(0, 80) || 'Customer',
        email: params.email,
        contact: `+91${params.phone}`,
      },
      notify: { sms: false, email: false },
      reminder_enable: false,
      expire_by: closeBy,
      notes: params.notes,
    }),
    signal: AbortSignal.timeout(10000),
  });

  const linkPayload = (await linkRes.json().catch(() => ({}))) as {
    id?: unknown;
    short_url?: unknown;
    error?: { description?: unknown };
  };

  if (!linkRes.ok || typeof linkPayload.id !== 'string' || typeof linkPayload.short_url !== 'string') {
    const reason =
      typeof linkPayload.error?.description === 'string'
        ? linkPayload.error.description
        : 'Unable to generate Razorpay QR or Payment Link.';
    throw new Error(reason);
  }

  const imageUrl = await QRCode.toDataURL(linkPayload.short_url, {
    width: 240,
    margin: 2,
    color: {
      dark: '#111114',
      light: '#FFFFFF',
    },
  });

  return {
    qrId: linkPayload.id,
    qrType: 'payment_link',
    imageUrl,
    shortUrl: linkPayload.short_url,
  };
}

async function checkRazorpayQrOrLinkPayment(params: {
  config: RazorpayRuntimeConfig;
  pending: PendingRazorpayQrOrder;
}): Promise<{ paid: true; paymentId: string; method: string | null } | { paid: false }> {
  const auth = Buffer.from(`${params.config.keyId}:${params.config.keySecret}`).toString('base64');

  if (params.pending.qrType === 'razorpay_qr') {
    const res = await fetch(
      `https://api.razorpay.com/v1/payments/qr_codes/${encodeURIComponent(params.pending.qrId)}/payments?count=5`,
      {
        method: 'GET',
        headers: { Authorization: `Basic ${auth}` },
        signal: AbortSignal.timeout(10000),
      },
    );
    if (!res.ok) return { paid: false };
    const payload = (await res.json().catch(() => ({}))) as {
      items?: Array<{
        id?: unknown;
        status?: unknown;
        amount?: unknown;
        currency?: unknown;
        method?: unknown;
      }>;
    };
    const items = Array.isArray(payload.items) ? payload.items : [];
    const match = items.find(
      (item) =>
        typeof item.id === 'string' &&
        (item.status === 'captured' || item.status === 'authorized') &&
        item.amount === params.pending.amountPaise &&
        item.currency === 'INR',
    );
    if (!match || typeof match.id !== 'string') {
      return { paid: false };
    }
    return {
      paid: true,
      paymentId: match.id,
      method: typeof match.method === 'string' ? match.method : 'upi',
    };
  }

  const res = await fetch(
    `https://api.razorpay.com/v1/payment_links/${encodeURIComponent(params.pending.qrId)}`,
    {
      method: 'GET',
      headers: { Authorization: `Basic ${auth}` },
      signal: AbortSignal.timeout(10000),
    },
  );
  if (!res.ok) return { paid: false };
  const payload = (await res.json().catch(() => ({}))) as {
    status?: unknown;
    amount?: unknown;
    amount_paid?: unknown;
    payments?: Array<{ payment_id?: unknown; amount?: unknown; status?: unknown }>;
  };

  if (payload.status !== 'paid') {
    return { paid: false };
  }

  const payments = Array.isArray(payload.payments) ? payload.payments : [];
  const firstPaid = payments.find((item) => typeof item.payment_id === 'string');
  const paymentId =
    firstPaid && typeof firstPaid.payment_id === 'string' ? firstPaid.payment_id : '';
  if (!paymentId) {
    if (payload.amount_paid === params.pending.amountPaise) {
      return { paid: true, paymentId: params.pending.qrId, method: 'upi' };
    }
    return { paid: false };
  }

  const payRes = await fetch(
    `https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`,
    {
      method: 'GET',
      headers: { Authorization: `Basic ${auth}` },
      signal: AbortSignal.timeout(10000),
    },
  );
  const payData = (await payRes.json().catch(() => ({}))) as {
    status?: unknown;
    amount?: unknown;
    currency?: unknown;
    method?: unknown;
  };
  if (
    payRes.ok &&
    (payData.status === 'captured' || payData.status === 'authorized') &&
    payData.amount === params.pending.amountPaise &&
    payData.currency === 'INR'
  ) {
    return {
      paid: true,
      paymentId,
      method: typeof payData.method === 'string' ? payData.method : 'upi',
    };
  }

  return { paid: false };
}

interface VerifiedUserQuotationLookup {
  referenceId: string;
  name: string;
  email: string;
  phone: string;
  service: string;
  quotedCostInr: number;
  deliveryDate: string;
  existingSupabaseDetails: Record<string, unknown> | null;
  hasSupabaseRow: boolean;
}

async function lookupApprovedUserQuotation(
  refId: string,
  normalizedEmail: string,
  normalizedPhone: string,
): Promise<
  | { ok: true; quotation: VerifiedUserQuotationLookup }
  | { ok: false; status: number; error: string }
> {
  const localMatch = readLocalEnquiries().find(
    (row) => typeof row.referenceId === 'string' && row.referenceId.toUpperCase() === refId,
  );
  const localQuotation = localMatch ? mapLocalRowToQuotation(localMatch) : undefined;

  let remoteQuotation: QuotationRecord | undefined;
  let existingSupabaseDetails: Record<string, unknown> | null = null;
  let hasSupabaseRow = false;

  const sb = getSupabaseConnection();
  if (sb) {
    try {
      if (sb.hasServiceRole) {
        const { data, error } = await sb.client
          .from('enquiries')
          .select(
            'reference_id, name, email, phone, service, project_type, selected_project_title, message, is_quotation_request, quotation_status, quoted_cost_inr, delivery_date, fee_inr, payment_method, approved_at, paid_at, confirmation_email_sent, submitted_at, details',
          )
          .eq('reference_id', refId)
          .maybeSingle();
        if (!error && data) {
          hasSupabaseRow = true;
          remoteQuotation = mapSupabaseRowToQuotation(data as Record<string, unknown>);
          existingSupabaseDetails =
            data.details && typeof data.details === 'object' && !Array.isArray(data.details)
              ? (data.details as Record<string, unknown>)
              : {};
        }
      } else {
        const { data, error } = await sb.client.rpc('get_user_quotations', {
          p_email: normalizedEmail,
          p_phone: normalizedPhone,
        });
        if (!error && Array.isArray(data)) {
          const found = (data as Array<Record<string, unknown>>).find(
            (row) =>
              typeof row.reference_id === 'string' && row.reference_id.toUpperCase() === refId,
          );
          if (found) {
            hasSupabaseRow = true;
            remoteQuotation = mapSupabaseRowToQuotation(found);
          }
        }
      }
    } catch (err) {
      console.warn('Supabase quotation lookup skipped:', err);
    }
  }

  const candidate = remoteQuotation
    ? mergeQuotationRecord(localQuotation, remoteQuotation)
    : localQuotation;

  if (!candidate) {
    return { ok: false, status: 404, error: 'Quotation not found or not yet approved.' };
  }

  const ownerEmail = candidate.email.trim().toLowerCase();
  const ownerPhone = candidate.phone.trim();
  if (ownerEmail !== normalizedEmail || ownerPhone !== normalizedPhone) {
    return { ok: false, status: 403, error: 'This quotation does not belong to your account.' };
  }
  if (candidate.quotationStatus === 'paid') {
    return { ok: false, status: 409, error: 'Payment for this quotation is already confirmed.' };
  }
  if (
    candidate.quotationStatus !== 'approved' ||
    typeof candidate.quotedCostInr !== 'number' ||
    candidate.quotedCostInr <= 0 ||
    typeof candidate.deliveryDate !== 'string' ||
    !candidate.deliveryDate
  ) {
    return {
      ok: false,
      status: 400,
      error: 'This quotation has not been approved with cost and delivery date yet.',
    };
  }

  return {
    ok: true,
    quotation: {
      referenceId: refId,
      name: candidate.name,
      email: candidate.email,
      phone: candidate.phone,
      service: candidate.service,
      quotedCostInr: candidate.quotedCostInr,
      deliveryDate: candidate.deliveryDate,
      existingSupabaseDetails,
      hasSupabaseRow,
    },
  };
}

interface ValidatedContactSubmission {
  name: string;
  email: string;
  phone: string;
  whatsapp: string;
  city: string;
  address: string;
  pincode: string;
  qualification: string;
  qualificationStream: string;
  organizationName: string;
  service: string;
  projectType: string;
  projectDomain: string;
  projectLevel: string;
  projectTimeline: string;
  matchedReadyProject: (typeof READY_MADE_PROJECTS)[number] | undefined;
  callDate: string;
  callSlot: string;
  docType: string;
  docPurpose: string;
  docFormat: string;
  docScope: string;
  docDeliveryDate: string;
  sampleOriginalName: string;
  sampleExt: string;
  sampleBuffer: Buffer | null;
  feasibilityStage: string;
  feasibilityAudience: string;
  feasibilityFocus: string;
  feasibilityTimeline: string;
  feasibilityDetailedReport: boolean;
  ipCategory: string;
  ipSubOption: string;
  ipJurisdiction: string;
  ipTimeline: string;
  ipDocOriginalName: string;
  ipDocExt: string;
  ipDocBuffer: Buffer | null;
  webType: string;
  webNeed: string;
  webPages: string;
  webFeatures: string[];
  webOtherFeature: string;
  webHosting: string;
  webDesign: string;
  webReferenceUrl: string;
  socialNeed: string;
  socialPlatform: string;
  socialStatus: string;
  socialObjective: string;
  socialDuration: string;
  generalFocus: string;
  generalProfile: string;
  generalContactMode: string;
  generalTimeline: string;
  paymentMethod: string;
  upiId: string;
  message: string;
  isReadyMadeOrder: boolean;
  isCustomProjectSelected: boolean;
  isIpSupportOrder: boolean;
  isWebDevOrder: boolean;
  isSocialOrder: boolean;
  requestQuotation: boolean;
  isCustomProjectCall: boolean;
  isDocumentationOrder: boolean;
  isFeasibilityOrder: boolean;
  isFeasibilityReportPaid: boolean;
  isGeneralOrder: boolean;
  isPaidOrder: boolean;
  feeInr: number | null;
}

function parseAndValidateContactSubmission(
  body: ContactPayload,
  opts: { skipPaymentValidation: boolean },
):
  | { ok: true; data: ValidatedContactSubmission }
  | { ok: false; error: string; fieldErrors: Record<string, string> } {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const whatsapp = typeof body.whatsapp === 'string' ? body.whatsapp.trim() : '';
  const city = typeof body.city === 'string' ? body.city.trim() : '';
  const address = typeof body.address === 'string' ? body.address.trim() : '';
  const pincode = typeof body.pincode === 'string' ? body.pincode.trim() : '';
  const qualification = typeof body.qualification === 'string' ? body.qualification.trim() : '';
  const qualificationStream =
    typeof body.qualificationStream === 'string' ? body.qualificationStream.trim() : '';
  const organizationName =
    typeof body.organizationName === 'string' ? body.organizationName.trim() : '';
  const service = typeof body.service === 'string' ? body.service.trim() : '';
  const projectType = typeof body.projectType === 'string' ? body.projectType.trim() : '';
  const projectDomain =
    typeof body.projectDomain === 'string' ? body.projectDomain.trim() : '';
  const projectLevel = typeof body.projectLevel === 'string' ? body.projectLevel.trim() : '';
  const projectTimeline =
    typeof body.projectTimeline === 'string' ? body.projectTimeline.trim() : '';
  const selectedProjectId =
    typeof body.selectedProjectId === 'string' ? body.selectedProjectId.trim().slice(0, 24) : '';
  const callDate = typeof body.callDate === 'string' ? body.callDate.trim() : '';
  const callSlot = typeof body.callSlot === 'string' ? body.callSlot.trim() : '';
  const docType = typeof body.docType === 'string' ? body.docType.trim() : '';
  const docPurpose = typeof body.docPurpose === 'string' ? body.docPurpose.trim() : '';
  const docFormat = typeof body.docFormat === 'string' ? body.docFormat.trim() : '';
  const docScope = typeof body.docScope === 'string' ? body.docScope.trim() : '';
  const docDeliveryDate =
    typeof body.docDeliveryDate === 'string' ? body.docDeliveryDate.trim() : '';
  const rawSampleName =
    typeof body.sampleFileName === 'string' ? body.sampleFileName.trim() : '';
  const rawSampleData =
    typeof body.sampleFileData === 'string' ? body.sampleFileData.trim() : '';
  const feasibilityStage =
    typeof body.feasibilityStage === 'string' ? body.feasibilityStage.trim() : '';
  const feasibilityAudience =
    typeof body.feasibilityAudience === 'string' ? body.feasibilityAudience.trim() : '';
  const feasibilityFocus =
    typeof body.feasibilityFocus === 'string' ? body.feasibilityFocus.trim() : '';
  const feasibilityTimeline =
    typeof body.feasibilityTimeline === 'string' ? body.feasibilityTimeline.trim() : '';
  const feasibilityDetailedReport = body.feasibilityDetailedReport === true;
  const ipCategory = typeof body.ipCategory === 'string' ? body.ipCategory.trim() : '';
  const ipSubOption = typeof body.ipSubOption === 'string' ? body.ipSubOption.trim() : '';
  const ipJurisdiction =
    typeof body.ipJurisdiction === 'string' ? body.ipJurisdiction.trim() : '';
  const ipTimeline = typeof body.ipTimeline === 'string' ? body.ipTimeline.trim() : '';
  const rawIpDocName =
    typeof body.ipDocumentName === 'string' ? body.ipDocumentName.trim() : '';
  const rawIpDocData =
    typeof body.ipDocumentData === 'string' ? body.ipDocumentData.trim() : '';
  const webType = typeof body.webType === 'string' ? body.webType.trim() : '';
  const webNeed = typeof body.webNeed === 'string' ? body.webNeed.trim() : '';
  const webPages = typeof body.webPages === 'string' ? body.webPages.trim() : '';
  const webFeaturesRaw = Array.isArray(body.webFeatures) ? body.webFeatures : [];
  const webFeatures = Array.from(
    new Set(
      webFeaturesRaw
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim())
        .filter((item) => ALLOWED_WEB_FEATURES.has(item)),
    ),
  );
  const webOtherFeature =
    typeof body.webOtherFeature === 'string' ? body.webOtherFeature.trim() : '';
  const webHosting = typeof body.webHosting === 'string' ? body.webHosting.trim() : '';
  const webDesign = typeof body.webDesign === 'string' ? body.webDesign.trim() : '';
  const webReferenceUrl =
    typeof body.webReferenceUrl === 'string' ? body.webReferenceUrl.trim() : '';
  const socialNeed = typeof body.socialNeed === 'string' ? body.socialNeed.trim() : '';
  const socialPlatform =
    typeof body.socialPlatform === 'string' ? body.socialPlatform.trim() : '';
  const socialStatus = typeof body.socialStatus === 'string' ? body.socialStatus.trim() : '';
  const socialObjective =
    typeof body.socialObjective === 'string' ? body.socialObjective.trim() : '';
  const socialDuration =
    typeof body.socialDuration === 'string' ? body.socialDuration.trim() : '';
  const generalFocus = typeof body.generalFocus === 'string' ? body.generalFocus.trim() : '';
  const generalProfile =
    typeof body.generalProfile === 'string' ? body.generalProfile.trim() : '';
  const generalContactMode =
    typeof body.generalContactMode === 'string' ? body.generalContactMode.trim() : '';
  const generalTimeline =
    typeof body.generalTimeline === 'string' ? body.generalTimeline.trim() : '';
  const paymentMethod = typeof body.paymentMethod === 'string' ? body.paymentMethod.trim() : '';
  const upiId = typeof body.upiId === 'string' ? body.upiId.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';

  const isReadyMadeOrder = service === PROJECT_SERVICE && projectType === 'Ready-Made Project';
  const isCustomProjectSelected =
    service === PROJECT_SERVICE && projectType === CUSTOM_PROJECT_TYPE;
  const isIpSupportOrder = service === IP_SERVICE;
  const isWebDevOrder = service === WEB_SERVICE;
  const isSocialOrder = service === SOCIAL_SERVICE;
  const isQuotationEligible =
    isCustomProjectSelected || isIpSupportOrder || isWebDevOrder || isSocialOrder;
  const requestQuotation = body.requestQuotation === true && isQuotationEligible;
  const isCustomProjectCall = isCustomProjectSelected && !requestQuotation;
  const isDocumentationOrder = service === DOC_SERVICE;
  const isFeasibilityOrder = service === FEASIBILITY_SERVICE;
  const isFeasibilityReportPaid = isFeasibilityOrder && feasibilityDetailedReport;
  const isGeneralOrder = service === GENERAL_SERVICE;
  const isPaidOrder =
    isCustomProjectCall || isDocumentationOrder || isFeasibilityReportPaid || isReadyMadeOrder;

  const fieldErrors: Record<string, string> = {};

  if (name.length < 2 || name.length > 100) {
    fieldErrors.name = 'Please enter your name (2 to 100 characters).';
  } else if (!/^[A-Za-z ]+$/.test(name)) {
    fieldErrors.name = 'Name can only contain letters and spaces.';
  }
  if (!email || !isValidEmail(email)) {
    fieldErrors.email = 'Please enter a valid email address.';
  }
  if (!phone || !isValidPhone(phone)) {
    fieldErrors.phone = 'Please enter a valid 10-digit phone number.';
  }
  if (whatsapp && !isValidPhone(whatsapp)) {
    fieldErrors.whatsapp = 'Please enter a valid 10-digit WhatsApp number.';
  }
  if (city.length < 2 || city.length > 80) {
    fieldErrors.city = 'Please enter your city (2 to 80 characters).';
  }
  if (isReadyMadeOrder) {
    if (address.length < 5 || address.length > 250) {
      fieldErrors.address = 'Please enter your delivery address (5 to 250 characters).';
    }
  } else if (address && (address.length < 5 || address.length > 250)) {
    fieldErrors.address = 'Please enter a valid address (5 to 250 characters).';
  }
  if (!/^\d{6}$/.test(pincode)) {
    fieldErrors.pincode = 'Please enter a valid 6-digit pincode.';
  }
  if (!ALLOWED_QUALIFICATIONS.has(qualification)) {
    fieldErrors.qualification = 'Please select your profile.';
  }
  if (qualificationStream.length < 2 || qualificationStream.length > 100) {
    fieldErrors.qualificationStream = 'Please enter your field of study or work.';
  }
  if (organizationName.length < 2 || organizationName.length > 150) {
    fieldErrors.organizationName = 'Please enter your organization name.';
  }
  if (!ALLOWED_SERVICES.has(service)) {
    fieldErrors.service = 'Please select one of the listed services.';
  }
  const matchedReadyProject =
    isReadyMadeOrder && selectedProjectId ? READY_MADE_PROJECT_MAP.get(selectedProjectId) : undefined;
  if (service === PROJECT_SERVICE) {
    if (!ALLOWED_PROJECT_TYPES.has(projectType)) {
      fieldErrors.projectType = 'Please select a valid project option.';
    }
    if (!ALLOWED_PROJECT_DOMAINS.has(projectDomain)) {
      fieldErrors.projectDomain = 'Please select your project domain.';
    }
    if (!ALLOWED_PROJECT_LEVELS.has(projectLevel)) {
      fieldErrors.projectLevel = 'Please select your academic or build level.';
    }
    if (!ALLOWED_PROJECT_TIMELINES.has(projectTimeline)) {
      fieldErrors.projectTimeline = 'Please select your target timeline.';
    }
    if (isReadyMadeOrder && !matchedReadyProject) {
      fieldErrors.selectedReadyProject = 'Please select a valid ready-made project from the catalog.';
    }
  }
  if (isCustomProjectCall) {
    if (!isWithinBookingWindow(callDate)) {
      fieldErrors.callDate = 'Please select today or an upcoming date within 60 days.';
    }
    if (!ALLOWED_CALL_SLOTS.has(callSlot)) {
      fieldErrors.callSlot = 'Please select an available 1:1 call time slot.';
    }
  }

  let sampleOriginalName = '';
  let sampleExt = '';
  let sampleBuffer: Buffer | null = null;

  if (isDocumentationOrder) {
    if (!ALLOWED_DOC_TYPES.has(docType)) {
      fieldErrors.docType = 'Please select what documentation you require.';
    }
    if (!ALLOWED_DOC_PURPOSES.has(docPurpose)) {
      fieldErrors.docPurpose = 'Please select the document purpose.';
    }
    if (!ALLOWED_DOC_FORMATS.has(docFormat)) {
      fieldErrors.docFormat = 'Please select the formatting standard.';
    }
    if (!ALLOWED_DOC_SCOPES.has(docScope)) {
      fieldErrors.docScope = 'Please select the approximate document scope.';
    }
    if (!isWithinBookingWindow(docDeliveryDate)) {
      fieldErrors.docDeliveryDate = 'Please select a valid delivery date within 60 days.';
    }
    sampleOriginalName = sanitizeSampleBasename(rawSampleName);
    sampleExt = path.extname(sampleOriginalName).toLowerCase();
    if (!sampleOriginalName || !ALLOWED_SAMPLE_EXTS.has(sampleExt)) {
      fieldErrors.sampleFile = 'Upload a sample file (.pdf, .doc, .docx, .ppt, or .pptx).';
    } else if (!rawSampleData || !/^[A-Za-z0-9+/=]+$/.test(rawSampleData)) {
      fieldErrors.sampleFile = 'Please upload a valid sample report file.';
    } else {
      const decoded = Buffer.from(rawSampleData, 'base64');
      if (decoded.length === 0 || decoded.length > MAX_SAMPLE_BYTES) {
        fieldErrors.sampleFile = 'Sample file must be under 2 MB.';
      } else if (!hasValidDocumentMagicBytes(sampleExt, decoded)) {
        fieldErrors.sampleFile = 'Uploaded file does not match a valid PDF, Word, or PPT format.';
      } else {
        sampleBuffer = decoded;
      }
    }
  }

  if (isFeasibilityOrder) {
    if (!ALLOWED_FEASIBILITY_STAGES.has(feasibilityStage)) {
      fieldErrors.feasibilityStage = 'Please select your current idea stage.';
    }
    if (!ALLOWED_FEASIBILITY_AUDIENCES.has(feasibilityAudience)) {
      fieldErrors.feasibilityAudience = 'Please select your target audience.';
    }
    if (!ALLOWED_FEASIBILITY_FOCUSES.has(feasibilityFocus)) {
      fieldErrors.feasibilityFocus = 'Please select your validation focus.';
    }
    if (!ALLOWED_FEASIBILITY_TIMELINES.has(feasibilityTimeline)) {
      fieldErrors.feasibilityTimeline = 'Please select your decision timeline.';
    }
  }

  let ipDocOriginalName = '';
  let ipDocExt = '';
  let ipDocBuffer: Buffer | null = null;

  if (isIpSupportOrder) {
    if (!ALLOWED_IP_CATEGORIES.has(ipCategory)) {
      fieldErrors.ipCategory = 'Please select an intellectual property category.';
    } else {
      const allowedSubs = ALLOWED_IP_SUB_OPTIONS[ipCategory];
      if (!allowedSubs || !allowedSubs.has(ipSubOption)) {
        fieldErrors.ipSubOption = 'Please select the specific filing or search service required.';
      }
    }
    if (!ALLOWED_IP_JURISDICTIONS.has(ipJurisdiction)) {
      fieldErrors.ipJurisdiction = 'Please select your target jurisdiction.';
    }
    if (!ALLOWED_IP_TIMELINES.has(ipTimeline)) {
      fieldErrors.ipTimeline = 'Please select your filing timeline.';
    }

    ipDocOriginalName = sanitizeSampleBasename(rawIpDocName);
    ipDocExt = path.extname(ipDocOriginalName).toLowerCase();
    if (!ipDocOriginalName || !ALLOWED_SAMPLE_EXTS.has(ipDocExt)) {
      fieldErrors.ipDocument =
        'Upload your confidential disclosure (.pdf, .doc, .docx, .ppt, or .pptx).';
    } else if (!rawIpDocData || !/^[A-Za-z0-9+/=]+$/.test(rawIpDocData)) {
      fieldErrors.ipDocument = 'Please upload a valid confidential document.';
    } else {
      const decoded = Buffer.from(rawIpDocData, 'base64');
      if (decoded.length === 0 || decoded.length > MAX_SAMPLE_BYTES) {
        fieldErrors.ipDocument = 'Confidential document must be under 2 MB.';
      } else if (!hasValidDocumentMagicBytes(ipDocExt, decoded)) {
        fieldErrors.ipDocument = 'Uploaded file does not match a valid PDF, Word, or PPT format.';
      } else {
        ipDocBuffer = decoded;
      }
    }
  }

  if (isWebDevOrder) {
    if (!ALLOWED_WEB_TYPES.has(webType)) {
      fieldErrors.webType = 'Please select what type of website you need.';
    }
    if (!ALLOWED_WEB_NEEDS.has(webNeed)) {
      fieldErrors.webNeed = 'Please select what you need.';
    }
    if (!ALLOWED_WEB_PAGES.has(webPages)) {
      fieldErrors.webPages = 'Please select approximate number of pages.';
    }
    if (webFeatures.length === 0) {
      fieldErrors.webFeatures = 'Please select at least one required feature.';
    } else if (
      webFeatures.includes('Other') &&
      (webOtherFeature.length < 2 || webOtherFeature.length > 120)
    ) {
      fieldErrors.webOtherFeature = 'Please specify the additional feature required.';
    }
    if (!ALLOWED_WEB_HOSTING.has(webHosting)) {
      fieldErrors.webHosting = 'Please select your domain and hosting status.';
    }
    if (!ALLOWED_WEB_DESIGN.has(webDesign)) {
      fieldErrors.webDesign = 'Please choose your design preference.';
    } else if (
      webDesign === 'Have a Reference Website' &&
      (!webReferenceUrl || !isValidWebReferenceUrl(webReferenceUrl))
    ) {
      fieldErrors.webReferenceUrl = 'Please enter a valid reference website URL.';
    }
  }

  if (isSocialOrder) {
    if (!ALLOWED_SOCIAL_NEEDS.has(socialNeed)) {
      fieldErrors.socialNeed = 'Please select what you need.';
    }
    if (!ALLOWED_SOCIAL_PLATFORMS.has(socialPlatform)) {
      fieldErrors.socialPlatform = 'Please select primary platforms.';
    }
    if (!ALLOWED_SOCIAL_STATUSES.has(socialStatus)) {
      fieldErrors.socialStatus = 'Please select current brand status.';
    }
    if (!ALLOWED_SOCIAL_OBJECTIVES.has(socialObjective)) {
      fieldErrors.socialObjective = 'Please select your main campaign objective.';
    }
    if (!ALLOWED_SOCIAL_DURATIONS.has(socialDuration)) {
      fieldErrors.socialDuration = 'Please select required project duration.';
    }
  }

  if (isGeneralOrder) {
    if (!ALLOWED_GENERAL_FOCUSES.has(generalFocus)) {
      fieldErrors.generalFocus = 'Please select your primary focus area.';
    }
    if (!ALLOWED_GENERAL_PROFILES.has(generalProfile)) {
      fieldErrors.generalProfile = 'Please select your client profile.';
    }
    if (!ALLOWED_GENERAL_CONTACT_MODES.has(generalContactMode)) {
      fieldErrors.generalContactMode = 'Please select preferred contact mode.';
    }
    if (!ALLOWED_GENERAL_TIMELINES.has(generalTimeline)) {
      fieldErrors.generalTimeline = 'Please select your target timeline.';
    }
  }

  const feeInr = !isPaidOrder
    ? null
    : isDocumentationOrder
      ? DOC_FEE_INR
      : isFeasibilityReportPaid
        ? FEASIBILITY_REPORT_FEE_INR
        : isReadyMadeOrder && matchedReadyProject
          ? matchedReadyProject.priceInr
          : CALL_FEE_INR;

  if (isPaidOrder && !opts.skipPaymentValidation) {
    if (!ALLOWED_PAYMENT_METHODS.has(paymentMethod) || paymentMethod === 'Razorpay') {
      fieldErrors.paymentMethod = `Please choose a payment method for the ₹${(feeInr ?? 0).toLocaleString('en-IN')} fee.`;
    }
    if (paymentMethod === 'UPI' && (!upiId || !isValidUpiId(upiId))) {
      fieldErrors.upiId = 'Please enter a valid UPI ID (for example, name@bank).';
    }
  }

  if (message.length < 10 || message.length > 1500) {
    fieldErrors.message = isCustomProjectSelected
      ? 'Please write about your project (10 to 1,500 characters).'
      : isDocumentationOrder
        ? 'Please specify document topic and guidelines (10 to 1,500 characters).'
        : isFeasibilityOrder
          ? 'Please summarize your idea and target market (10 to 1,500 characters).'
          : isIpSupportOrder
            ? 'Please provide a brief summary of your invention, mark, or work (10 to 1,500 characters).'
            : isWebDevOrder
              ? 'Please share your website goals, target audience, or timeline (10 to 1,500 characters).'
              : isSocialOrder
                ? 'Please describe your brand positioning, target audience, or campaign details (10 to 1,500 characters).'
                : 'Please share a brief requirement (10 to 1,500 characters).';
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      error: 'Please check the highlighted fields.',
      fieldErrors,
    };
  }

  return {
    ok: true,
    data: {
      name,
      email,
      phone,
      whatsapp,
      city,
      address,
      pincode,
      qualification,
      qualificationStream,
      organizationName,
      service,
      projectType,
      projectDomain,
      projectLevel,
      projectTimeline,
      matchedReadyProject,
      callDate,
      callSlot,
      docType,
      docPurpose,
      docFormat,
      docScope,
      docDeliveryDate,
      sampleOriginalName,
      sampleExt,
      sampleBuffer,
      feasibilityStage,
      feasibilityAudience,
      feasibilityFocus,
      feasibilityTimeline,
      feasibilityDetailedReport,
      ipCategory,
      ipSubOption,
      ipJurisdiction,
      ipTimeline,
      ipDocOriginalName,
      ipDocExt,
      ipDocBuffer,
      webType,
      webNeed,
      webPages,
      webFeatures,
      webOtherFeature,
      webHosting,
      webDesign,
      webReferenceUrl,
      socialNeed,
      socialPlatform,
      socialStatus,
      socialObjective,
      socialDuration,
      generalFocus,
      generalProfile,
      generalContactMode,
      generalTimeline,
      paymentMethod,
      upiId,
      message,
      isReadyMadeOrder,
      isCustomProjectSelected,
      isIpSupportOrder,
      isWebDevOrder,
      isSocialOrder,
      requestQuotation,
      isCustomProjectCall,
      isDocumentationOrder,
      isFeasibilityOrder,
      isFeasibilityReportPaid,
      isGeneralOrder,
      isPaidOrder,
      feeInr,
    },
  };
}

async function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use(
    express.json({
      limit: '4mb',
      verify: (req, _res, buf) => {
        (req as Request & { rawBody?: Buffer }).rawBody = buf;
      },
    }),
  );

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/payments/config', (_req: Request, res: Response) => {
    const rzpCfg = getRazorpayConfig();
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      razorpayConfigured: Boolean(rzpCfg),
      mode: rzpCfg ? rzpCfg.mode : null,
    });
  });

  app.post('/api/login', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(`login:${clientIp}`)) {
      res.status(429).json({
        ok: false,
        error: 'Too many login attempts. Please try again in a few minutes.',
      });
      return;
    }

    const body = (req.body ?? {}) as LoginPayload;
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';

    const fieldErrors: Record<string, string> = {};
    if (name.length < 2 || name.length > 100) {
      fieldErrors.name = 'Please enter your full name (2 to 100 characters).';
    }
    if (!phone || !isValidPhone(phone)) {
      fieldErrors.phone = 'Please enter a valid 10-digit phone number.';
    }
    if (!email || !isValidEmail(email)) {
      fieldErrors.email = 'Please enter a valid email address.';
    }

    if (Object.keys(fieldErrors).length > 0) {
      res.status(400).json({
        ok: false,
        error: 'Please fill in all compulsory login fields.',
        fieldErrors,
      });
      return;
    }

    const loginId = `USR-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const loggedInAt = new Date().toISOString();
    const loginRecord = {
      loginId,
      name,
      phone,
      email,
      loggedInAt,
    };

    try {
      const logFile = resolveDataFile('logins.jsonl');
      fs.appendFileSync(logFile, `${JSON.stringify(loginRecord)}\n`, { encoding: 'utf8' });
    } catch (storageErr) {
      console.error('Failed to record login:', storageErr);
      res.status(500).json({
        ok: false,
        error: 'Unable to complete login right now. Please try again.',
      });
      return;
    }

    const sb = getSupabaseConnection();
    if (sb) {
      const { error: sbLoginError } = await sb.client.from('logins').insert({
        login_id: loginId,
        name,
        phone,
        email,
        logged_in_at: loggedInAt,
      });
      if (sbLoginError) {
        console.error('Failed to store login in Supabase:', sbLoginError.message);
        res.status(500).json({
          ok: false,
          error:
            'Unable to save login to Supabase. Verify the logins table and insert policy are configured.',
        });
        return;
      }
    }

    const token = signSessionToken({
      jti: crypto.randomUUID(),
      name,
      phone,
      email,
      exp: Date.now() + SESSION_TTL_MS,
    });

    await recordNotification({
      type: 'registration',
      title: 'Customer Portal Sign-In',
      message: `${name} (${email}) signed in to the Draftline customer portal.`,
      referenceId: loginId,
      customerEmail: email,
      channel: 'system',
    });

    res.status(200).json({
      ok: true,
      token,
      user: { name, phone, email },
    });
  });

  app.get('/api/session', (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const claims = token ? verifySessionToken(token) : null;
    if (!claims) {
      res.status(401).json({ ok: false, error: 'Not authenticated.' });
      return;
    }
    res.json({
      ok: true,
      user: { name: claims.name, phone: claims.phone, email: claims.email },
    });
  });

  app.post('/api/logout', (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const claims = token ? verifySessionToken(token) : null;
    if (claims) {
      revokedSessionIds.add(claims.jti);
    }
    res.json({ ok: true });
  });

  app.get('/api/user/quotations', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const claims = token ? verifySessionToken(token) : null;
    if (!claims) {
      res.status(401).json({ ok: false, error: 'Please log in to view your quotations.' });
      return;
    }

    const normalizedEmail = claims.email.trim().toLowerCase();
    const normalizedPhone = claims.phone.trim();
    const byRef = new Map<string, QuotationRecord>();

    for (const row of readLocalEnquiries()) {
      const q = mapLocalRowToQuotation(row);
      if (
        q.referenceId &&
        q.email.trim().toLowerCase() === normalizedEmail &&
        q.phone.trim() === normalizedPhone &&
        isQuotationCandidateRecord(q)
      ) {
        byRef.set(q.referenceId.toUpperCase(), q);
      }
    }

    const sb = getSupabaseConnection();
    if (sb) {
      try {
        if (sb.hasServiceRole) {
          const { data, error } = await sb.client
            .from('enquiries')
            .select(
              'reference_id, name, email, phone, service, project_type, selected_project_title, message, is_quotation_request, quotation_status, quoted_cost_inr, delivery_date, fee_inr, payment_method, approved_at, paid_at, confirmation_email_sent, submitted_at',
            )
            .ilike('email', normalizedEmail)
            .eq('phone', normalizedPhone)
            .order('submitted_at', { ascending: false });
          if (!error && Array.isArray(data)) {
            for (const row of data as Array<Record<string, unknown>>) {
              const q = mapSupabaseRowToQuotation(row);
              if (q.referenceId) {
                const key = q.referenceId.toUpperCase();
                const merged = mergeQuotationRecord(byRef.get(key), q);
                if (isQuotationCandidateRecord(merged)) {
                  byRef.set(key, merged);
                }
              }
            }
          }
        } else {
          const { data, error } = await sb.client.rpc('get_user_quotations', {
            p_email: normalizedEmail,
            p_phone: normalizedPhone,
          });
          if (!error && Array.isArray(data)) {
            for (const row of data as Array<Record<string, unknown>>) {
              const q = mapSupabaseRowToQuotation(row);
              if (q.referenceId) {
                const key = q.referenceId.toUpperCase();
                const merged = mergeQuotationRecord(byRef.get(key), q);
                if (isQuotationCandidateRecord(merged)) {
                  byRef.set(key, merged);
                }
              }
            }
          }
        }
      } catch (err) {
        console.warn('Supabase user quotations lookup skipped:', err);
      }
    }

    const quotations = Array.from(byRef.values()).sort(
      (a, b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt),
    );
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, quotations });
  });

  app.post(
    '/api/user/quotations/:ref/razorpay-order',
    async (req: Request, res: Response) => {
      const authHeader = req.headers.authorization || '';
      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const claims = token ? verifySessionToken(token) : null;
      if (!claims) {
        res.status(401).json({ ok: false, error: 'Please log in to initiate payment.' });
        return;
      }

      const rzpCfg = getRazorpayConfig();
      if (!rzpCfg) {
        res.status(503).json({
          ok: false,
          error: 'Razorpay keys are not configured on the server yet.',
        });
        return;
      }

      const refId = String(req.params.ref || '').trim().toUpperCase();
      if (!/^[A-Z]{2,5}-[A-F0-9]{4,12}$/.test(refId)) {
        res.status(400).json({ ok: false, error: 'Invalid quotation reference ID.' });
        return;
      }

      const normalizedEmail = claims.email.trim().toLowerCase();
      const normalizedPhone = claims.phone.trim();
      const lookup = await lookupApprovedUserQuotation(refId, normalizedEmail, normalizedPhone);
      if (lookup.ok === false) {
        res.status(lookup.status).json({ ok: false, error: lookup.error });
        return;
      }

      const quotation = lookup.quotation;
      const amountPaise = quotation.quotedCostInr * 100;
      cleanExpiredRazorpayOrders();

      try {
        const order = await createRazorpayOrder({
          config: rzpCfg,
          amountPaise,
          receipt: `qtn_${refId}_${Date.now()}`,
          notes: {
            referenceId: refId,
            service: quotation.service,
            email: normalizedEmail,
          },
        });

        pendingRazorpayOrders.set(order.id, {
          orderId: order.id,
          kind: 'quotation',
          amountPaise,
          feeInr: quotation.quotedCostInr,
          referenceId: refId,
          email: normalizedEmail,
          phone: normalizedPhone,
          service: quotation.service,
          createdAt: Date.now(),
        });

        res.json({
          ok: true,
          keyId: rzpCfg.keyId,
          orderId: order.id,
          amount: order.amount,
          currency: order.currency,
          referenceId: refId,
          costInr: quotation.quotedCostInr,
          mode: rzpCfg.mode,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to initialize Razorpay order.';
        res.status(502).json({ ok: false, error: message });
      }
    },
  );

  app.post(
    '/api/user/quotations/:ref/razorpay-qr',
    async (req: Request, res: Response) => {
      const clientIp = req.ip || 'unknown';
      if (isRateLimited(`rzp-qr:${clientIp}`, 25)) {
        res.status(429).json({
          ok: false,
          error: 'Too many QR requests from this connection. Please wait a few minutes.',
        });
        return;
      }

      const authHeader = req.headers.authorization || '';
      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const claims = token ? verifySessionToken(token) : null;
      if (!claims) {
        res.status(401).json({ ok: false, error: 'Please log in to generate a payment QR.' });
        return;
      }

      const rzpCfg = getRazorpayConfig();
      if (!rzpCfg) {
        res.status(503).json({
          ok: false,
          error: 'Razorpay keys are not configured on the server yet.',
        });
        return;
      }

      const refId = String(req.params.ref || '').trim().toUpperCase();
      if (!/^[A-Z]{2,5}-[A-F0-9]{4,12}$/.test(refId)) {
        res.status(400).json({ ok: false, error: 'Invalid quotation reference ID.' });
        return;
      }

      const normalizedEmail = claims.email.trim().toLowerCase();
      const normalizedPhone = claims.phone.trim();
      const lookup = await lookupApprovedUserQuotation(refId, normalizedEmail, normalizedPhone);
      if (lookup.ok === false) {
        res.status(lookup.status).json({ ok: false, error: lookup.error });
        return;
      }

      const quotation = lookup.quotation;
      const amountPaise = quotation.quotedCostInr * 100;
      cleanExpiredRazorpayOrders();

      try {
        const qr = await createRazorpayQrOrLink({
          config: rzpCfg,
          amountPaise,
          description: `${quotation.service} (${refId})`,
          customerName: quotation.name,
          email: normalizedEmail,
          phone: normalizedPhone,
          notes: {
            referenceId: refId,
            service: quotation.service,
          },
        });

        pendingRazorpayQrOrders.set(qr.qrId, {
          qrId: qr.qrId,
          qrType: qr.qrType,
          kind: 'quotation',
          amountPaise,
          feeInr: quotation.quotedCostInr,
          referenceId: refId,
          email: normalizedEmail,
          phone: normalizedPhone,
          service: quotation.service,
          imageUrl: qr.imageUrl,
          shortUrl: qr.shortUrl,
          createdAt: Date.now(),
        });

        res.json({
          ok: true,
          qrId: qr.qrId,
          qrType: qr.qrType,
          imageUrl: qr.imageUrl,
          ...(qr.shortUrl ? { shortUrl: qr.shortUrl } : {}),
          amountPaise,
          costInr: quotation.quotedCostInr,
          mode: rzpCfg.mode,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to generate Razorpay QR.';
        res.status(502).json({ ok: false, error: message });
      }
    },
  );

  app.post('/api/user/quotations/:ref/pay', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const claims = token ? verifySessionToken(token) : null;
    if (!claims) {
      res.status(401).json({ ok: false, error: 'Please log in to complete payment.' });
      return;
    }

    const refId = String(req.params.ref || '').trim().toUpperCase();
    if (!/^[A-Z]{2,5}-[A-F0-9]{4,12}$/.test(refId)) {
      res.status(400).json({ ok: false, error: 'Invalid quotation reference ID.' });
      return;
    }

    const body = (req.body ?? {}) as {
      paymentMethod?: unknown;
      upiId?: unknown;
      razorpayOrderId?: unknown;
      razorpayPaymentId?: unknown;
      razorpaySignature?: unknown;
      razorpayQrId?: unknown;
    };

    const normalizedEmail = claims.email.trim().toLowerCase();
    const normalizedPhone = claims.phone.trim();
    const rzpCfg = getRazorpayConfig();

    let paymentMethod = '';
    let upiId = '';
    let razorpayOrderId = '';
    let razorpayPaymentId = '';
    let razorpayMethod: string | null = null;

    if (rzpCfg) {
      cleanExpiredRazorpayOrders();
      const razorpayQrId =
        typeof body.razorpayQrId === 'string' ? body.razorpayQrId.trim() : '';

      if (razorpayQrId) {
        if (!/^(qr|plink)_[A-Za-z0-9]+$/.test(razorpayQrId)) {
          res.status(400).json({ ok: false, error: 'Invalid Razorpay QR payment reference.' });
          return;
        }
        const pendingQr = pendingRazorpayQrOrders.get(razorpayQrId);
        if (
          !pendingQr ||
          pendingQr.kind !== 'quotation' ||
          pendingQr.referenceId !== refId ||
          pendingQr.email !== normalizedEmail ||
          pendingQr.phone !== normalizedPhone
        ) {
          res.status(400).json({
            ok: false,
            error: 'Payment QR session expired or mismatched. Please generate a fresh QR code.',
          });
          return;
        }

        const lookup = await lookupApprovedUserQuotation(refId, normalizedEmail, normalizedPhone);
        if (lookup.ok === false) {
          res.status(lookup.status).json({ ok: false, error: lookup.error });
          return;
        }
        if (pendingQr.amountPaise !== lookup.quotation.quotedCostInr * 100) {
          res.status(400).json({
            ok: false,
            error: 'Quotation amount changed. Please generate a fresh payment QR.',
          });
          return;
        }

        const qrCheck = await checkRazorpayQrOrLinkPayment({
          config: rzpCfg,
          pending: pendingQr,
        });
        if (!qrCheck.paid) {
          res.status(400).json({
            ok: false,
            error: 'QR payment has not been received yet. Complete payment first, then verify.',
          });
          return;
        }

        pendingRazorpayQrOrders.delete(razorpayQrId);
        razorpayOrderId = razorpayQrId;
        razorpayPaymentId = qrCheck.paymentId;
        paymentMethod = 'Razorpay';
        razorpayMethod = qrCheck.method || 'upi';
      } else {
        razorpayOrderId =
          typeof body.razorpayOrderId === 'string' ? body.razorpayOrderId.trim() : '';
        razorpayPaymentId =
          typeof body.razorpayPaymentId === 'string' ? body.razorpayPaymentId.trim() : '';
        const razorpaySignature =
          typeof body.razorpaySignature === 'string' ? body.razorpaySignature.trim() : '';

        if (
          !/^order_[A-Za-z0-9]+$/.test(razorpayOrderId) ||
          !/^pay_[A-Za-z0-9]+$/.test(razorpayPaymentId) ||
          !razorpaySignature
        ) {
          res.status(400).json({
            ok: false,
            error: 'Valid Razorpay payment verification details are required.',
          });
          return;
        }

        const pendingOrder = pendingRazorpayOrders.get(razorpayOrderId);
        if (
          !pendingOrder ||
          pendingOrder.kind !== 'quotation' ||
          pendingOrder.referenceId !== refId ||
          pendingOrder.email !== normalizedEmail ||
          pendingOrder.phone !== normalizedPhone
        ) {
          res.status(400).json({
            ok: false,
            error: 'Razorpay order session is invalid or expired. Please try paying again.',
          });
          return;
        }

        const lookup = await lookupApprovedUserQuotation(refId, normalizedEmail, normalizedPhone);
        if (lookup.ok === false) {
          res.status(lookup.status).json({ ok: false, error: lookup.error });
          return;
        }

        if (pendingOrder.amountPaise !== lookup.quotation.quotedCostInr * 100) {
          res.status(400).json({
            ok: false,
            error: 'Quotation amount changed. Please start a fresh Razorpay checkout.',
          });
          return;
        }

        const sigValid = verifyRazorpaySignature({
          orderId: razorpayOrderId,
          paymentId: razorpayPaymentId,
          signature: razorpaySignature,
          keySecret: rzpCfg.keySecret,
        });
        if (!sigValid) {
          res.status(400).json({
            ok: false,
            error: 'Razorpay payment signature verification failed.',
          });
          return;
        }

        const paymentCheck = await fetchAndVerifyRazorpayPayment({
          config: rzpCfg,
          paymentId: razorpayPaymentId,
          expectedOrderId: razorpayOrderId,
          expectedAmountPaise: pendingOrder.amountPaise,
        });
        if (paymentCheck.ok === false) {
          res.status(400).json({ ok: false, error: paymentCheck.error });
          return;
        }

        pendingRazorpayOrders.delete(razorpayOrderId);
        paymentMethod = 'Razorpay';
        razorpayMethod = paymentCheck.method;
      }
    } else {
      paymentMethod = typeof body.paymentMethod === 'string' ? body.paymentMethod.trim() : '';
      upiId = typeof body.upiId === 'string' ? body.upiId.trim() : '';

      if (!ALLOWED_PAYMENT_METHODS.has(paymentMethod) || paymentMethod === 'Razorpay') {
        res.status(400).json({
          ok: false,
          error: 'Please select a payment method (UPI, Card, or NetBanking).',
        });
        return;
      }
      if (paymentMethod === 'UPI' && (!upiId || !isValidUpiId(upiId))) {
        res.status(400).json({
          ok: false,
          error: 'Please enter a valid UPI ID (for example, name@bank).',
        });
        return;
      }
    }

    const paidAt = new Date().toISOString();
    let confirmed: {
      referenceId: string;
      name: string;
      email: string;
      service: string;
      costInr: number;
      deliveryDate: string;
      paidAt: string;
    } | null = null;

    const sb = getSupabaseConnection();
    if (sb) {
      try {
        if (sb.hasServiceRole) {
          const { data: existing, error: fetchErr } = await sb.client
            .from('enquiries')
            .select(
              'reference_id, name, email, phone, service, quotation_status, quoted_cost_inr, delivery_date, details',
            )
            .eq('reference_id', refId)
            .maybeSingle();

          if (!fetchErr && existing) {
            const ownerEmail =
              typeof existing.email === 'string' ? existing.email.trim().toLowerCase() : '';
            const ownerPhone = typeof existing.phone === 'string' ? existing.phone.trim() : '';
            if (ownerEmail !== normalizedEmail || ownerPhone !== normalizedPhone) {
              res.status(403).json({ ok: false, error: 'This quotation does not belong to your account.' });
              return;
            }
            if (existing.quotation_status === 'paid') {
              res.status(409).json({ ok: false, error: 'Payment for this quotation is already confirmed.' });
              return;
            }
            if (
              existing.quotation_status !== 'approved' ||
              typeof existing.quoted_cost_inr !== 'number' ||
              existing.quoted_cost_inr <= 0 ||
              typeof existing.delivery_date !== 'string' ||
              !existing.delivery_date
            ) {
              res.status(400).json({ ok: false, error: 'This quotation has not been approved with cost and delivery date yet.' });
              return;
            }

            const existingDetails =
              existing.details && typeof existing.details === 'object'
                ? (existing.details as Record<string, unknown>)
                : {};
            const { error: updateErr } = await sb.client
              .from('enquiries')
              .update({
                quotation_status: 'paid',
                fee_inr: existing.quoted_cost_inr,
                payment_method: paymentMethod,
                paid_at: paidAt,
                details: {
                  ...existingDetails,
                  paymentMethod,
                  ...(paymentMethod === 'UPI' && upiId ? { upiId } : {}),
                  ...(razorpayOrderId ? { razorpayOrderId } : {}),
                  ...(razorpayPaymentId ? { razorpayPaymentId } : {}),
                  ...(razorpayMethod ? { razorpayMethod } : {}),
                  orderStatus: 'confirmed',
                },
              })
              .eq('reference_id', refId)
              .eq('quotation_status', 'approved');

            if (updateErr) {
              res.status(500).json({ ok: false, error: 'Unable to record payment in Supabase.' });
              return;
            }

            confirmed = {
              referenceId: refId,
              name: typeof existing.name === 'string' ? existing.name : claims.name,
              email: claims.email,
              service: typeof existing.service === 'string' ? existing.service : '',
              costInr: existing.quoted_cost_inr,
              deliveryDate: existing.delivery_date,
              paidAt,
            };
          }
        } else {
          const { data: rpcRows, error: rpcErr } = await sb.client.rpc('confirm_quotation_payment', {
            p_ref: refId,
            p_email: normalizedEmail,
            p_phone: normalizedPhone,
            p_payment_method: paymentMethod,
            p_upi_id: paymentMethod === 'UPI' ? upiId : null,
          });
          const row = Array.isArray(rpcRows) ? rpcRows[0] : null;
          if (!rpcErr && row && typeof row === 'object') {
            const r = row as Record<string, unknown>;
            if (
              typeof r.quoted_cost_inr === 'number' &&
              r.quoted_cost_inr > 0 &&
              typeof r.delivery_date === 'string'
            ) {
              confirmed = {
                referenceId: refId,
                name: typeof r.name === 'string' ? r.name : claims.name,
                email: typeof r.email === 'string' ? r.email : claims.email,
                service: typeof r.service === 'string' ? r.service : '',
                costInr: r.quoted_cost_inr,
                deliveryDate: r.delivery_date,
                paidAt: typeof r.paid_at === 'string' ? r.paid_at : paidAt,
              };
            }
          }
        }
      } catch (err) {
        console.warn('Supabase payment confirmation check skipped:', err);
      }
    }

    if (!confirmed) {
      const localMatch = readLocalEnquiries().find(
        (row) => typeof row.referenceId === 'string' && row.referenceId.toUpperCase() === refId,
      );
      if (!localMatch) {
        res.status(404).json({ ok: false, error: 'Quotation not found or not yet approved.' });
        return;
      }
      const ownerEmail =
        typeof localMatch.email === 'string' ? localMatch.email.trim().toLowerCase() : '';
      const ownerPhone = typeof localMatch.phone === 'string' ? localMatch.phone.trim() : '';
      if (ownerEmail !== normalizedEmail || ownerPhone !== normalizedPhone) {
        res.status(403).json({ ok: false, error: 'This quotation does not belong to your account.' });
        return;
      }
      if (localMatch.quotationStatus === 'paid') {
        res.status(409).json({ ok: false, error: 'Payment for this quotation is already confirmed.' });
        return;
      }
      if (
        localMatch.quotationStatus !== 'approved' ||
        typeof localMatch.quotedCostInr !== 'number' ||
        localMatch.quotedCostInr <= 0 ||
        typeof localMatch.deliveryDate !== 'string' ||
        !localMatch.deliveryDate
      ) {
        res.status(400).json({ ok: false, error: 'This quotation has not been approved with cost and delivery date yet.' });
        return;
      }
      confirmed = {
        referenceId: refId,
        name: typeof localMatch.name === 'string' ? localMatch.name : claims.name,
        email: typeof localMatch.email === 'string' ? localMatch.email : claims.email,
        service: typeof localMatch.service === 'string' ? localMatch.service : '',
        costInr: localMatch.quotedCostInr,
        deliveryDate: localMatch.deliveryDate,
        paidAt,
      };
    }

    const emailDispatch = await sendConfirmationEmail({
      to: confirmed.email,
      name: confirmed.name,
      referenceId: confirmed.referenceId,
      service: confirmed.service,
      costInr: confirmed.costInr,
      deliveryDate: confirmed.deliveryDate,
      paymentMethod: razorpayMethod ? `Razorpay (${razorpayMethod})` : paymentMethod,
    });

    if (sb) {
      try {
        if (sb.hasServiceRole) {
          await sb.client
            .from('enquiries')
            .update({
              confirmation_email_sent: true,
              confirmation_email_sent_at: new Date().toISOString(),
            })
            .eq('reference_id', refId);
        } else {
          await sb.client.rpc('mark_confirmation_email_sent', { p_ref: refId });
        }
      } catch (err) {
        console.warn('Unable to mark confirmation email timestamp:', err);
      }
    }

    upsertLocalEnquiryPatch(
      refId,
      {
        isQuotationRequest: true,
        quotationStatus: 'paid',
        quotedCostInr: confirmed.costInr,
        deliveryDate: confirmed.deliveryDate,
        feeInr: confirmed.costInr,
        paymentMethod,
        ...(paymentMethod === 'UPI' && upiId ? { upiId } : {}),
        ...(razorpayOrderId ? { razorpayOrderId } : {}),
        ...(razorpayPaymentId ? { razorpayPaymentId } : {}),
        ...(razorpayMethod ? { razorpayMethod } : {}),
        orderStatus: 'confirmed',
        paidAt: confirmed.paidAt,
        confirmationEmailSent: true,
      },
      {
        referenceId: refId,
        name: confirmed.name,
        email: confirmed.email,
        phone: claims.phone,
        service: confirmed.service,
        submittedAt: confirmed.paidAt,
      },
    );

    await recordNotification({
      type: 'payment_confirmed',
      title: `Payment Confirmed · ${confirmed.referenceId}`,
      message: `${confirmed.name} paid ₹${confirmed.costInr.toLocaleString('en-IN')} via ${paymentMethod} for ${confirmed.service}.`,
      referenceId: confirmed.referenceId,
      customerEmail: confirmed.email,
      channel: 'razorpay',
      emailSent: emailDispatch.sent,
    });

    res.json({
      ok: true,
      referenceId: confirmed.referenceId,
      costInr: confirmed.costInr,
      deliveryDate: confirmed.deliveryDate,
      paidAt: confirmed.paidAt,
      emailSent: emailDispatch.sent,
      emailStatus: emailDispatch.provider,
      emailNote: emailDispatch.note,
    });
  });

  app.get('/api/admin/status', async (_req: Request, res: Response) => {
    const envConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
    const storedHash = envConfigured ? null : await getStoredAdminHash();
    let supabaseConfigured = false;
    if (!envConfigured && !storedHash) {
      const sb = getSupabaseConnection();
      if (sb) {
        try {
          const { data, error } = await sb.client.rpc('admin_has_passcode');
          if (!error && data === true) {
            supabaseConfigured = true;
          }
        } catch {
          // RPC not yet migrated
        }
      }
    }
    res.json({
      ok: true,
      configured: envConfigured || Boolean(storedHash) || supabaseConfigured,
      source: envConfigured
        ? 'env'
        : storedHash
          ? 'configured'
          : supabaseConfigured
            ? 'supabase'
            : 'unset',
    });
  });

  app.post('/api/admin/bootstrap', async (req: Request, res: Response) => {
    const envConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
    const existingHash = await getStoredAdminHash();
    const sb = getSupabaseConnection();
    let sbHasPasscode = false;
    if (sb && !sb.hasServiceRole) {
      try {
        const { data, error } = await sb.client.rpc('admin_has_passcode');
        if (!error && data === true) {
          sbHasPasscode = true;
        }
      } catch {
        // Ignore if RPC not created yet
      }
    }
    if (envConfigured || existingHash || sbHasPasscode) {
      res.status(409).json({
        ok: false,
        error: 'Admin passcode is already configured. Please sign in with your passcode.',
      });
      return;
    }
    const body = (req.body ?? {}) as { passcode?: unknown };
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
    if (passcode.length < 8 || passcode.length > 128) {
      res.status(400).json({
        ok: false,
        error: 'Please choose an admin passcode between 8 and 128 characters.',
      });
      return;
    }
    const hash = hashAdminPasscode(passcode);
    await saveStoredAdminHash(hash);
    if (sb && !sb.hasServiceRole) {
      try {
        await sb.client.rpc('admin_bootstrap_passcode', { p_passcode: passcode });
      } catch {
        // Ignore if RPC not yet applied in SQL Editor
      }
    }
    const jti = crypto.randomUUID();
    adminSessionCredentials.set(jti, passcode);
    const token = signAdminToken({
      jti,
      role: 'admin',
      exp: Date.now() + ADMIN_SESSION_TTL_MS,
    });
    res.json({ ok: true, token });
  });

  app.post('/api/admin/login', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(`admin-login:${clientIp}`)) {
      res.status(429).json({
        ok: false,
        error: 'Too many admin login attempts. Please wait a few minutes.',
      });
      return;
    }

    const body = (req.body ?? {}) as { passcode?: unknown; email?: unknown };
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
    const loginEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!passcode) {
      res.status(400).json({ ok: false, error: 'Please enter the admin passcode.' });
      return;
    }

    let adminName = 'Draftline Super Admin';
    let adminEmail = 'admin@draftline.in';
    let adminRole: AdminRole = 'Super Admin';
    let authenticatedViaTeam = false;

    if (loginEmail && loginEmail !== 'admin@draftline.in') {
      const teamMembers = await fetchAllTeamMembers();
      const member = teamMembers.find((m) => m.email.toLowerCase() === loginEmail);
      if (member && member.status === 'active' && member.passcodeHash) {
        if (!verifyScryptPasscode(passcode, member.passcodeHash)) {
          res.status(401).json({ ok: false, error: 'Invalid team member passcode.' });
          return;
        }
        adminName = member.name;
        adminEmail = member.email;
        adminRole = member.role;
        authenticatedViaTeam = true;
        const nextMembers = teamMembers.map((m) =>
          m.id === member.id ? { ...m, lastActiveAt: new Date().toISOString() } : m,
        );
        saveTeamMembers(nextMembers);
      }
    }

    const sb = getSupabaseConnection();
    if (!authenticatedViaTeam) {
      const envPasscode = process.env.ADMIN_PASSCODE?.trim() || '';
      if (envPasscode) {
        if (!verifyEnvPasscode(passcode, envPasscode)) {
          res.status(401).json({ ok: false, error: 'Invalid admin passcode.' });
          return;
        }
      } else {
        const storedHash = await getStoredAdminHash();
        if (storedHash) {
          if (!verifyScryptPasscode(passcode, storedHash)) {
            res.status(401).json({ ok: false, error: 'Invalid admin passcode.' });
            return;
          }
        } else if (sb) {
          const { data: rpcOk, error: rpcErr } = await sb.client.rpc('admin_verify_passcode', {
            p_passcode: passcode,
          });
          if (rpcErr || rpcOk !== true) {
            res.status(401).json({ ok: false, error: 'Invalid admin passcode.' });
            return;
          }
        } else {
          res.status(400).json({ ok: false, error: 'Admin passcode is not configured yet.' });
          return;
        }
      }

      if (sb && !sb.hasServiceRole) {
        try {
          const { data: hasRemote, error: hasErr } = await sb.client.rpc('admin_has_passcode');
          if (!hasErr && hasRemote === false) {
            await sb.client.rpc('admin_bootstrap_passcode', { p_passcode: passcode });
          }
        } catch {
          // Ignore if admin RPCs are not migrated yet
        }
      }
    }

    const jti = crypto.randomUUID();
    if (!authenticatedViaTeam) {
      adminSessionCredentials.set(jti, passcode);
    }
    const token = signAdminToken({
      jti,
      role: 'admin',
      adminName,
      adminEmail,
      adminRole,
      exp: Date.now() + ADMIN_SESSION_TTL_MS,
    });
    res.json({
      ok: true,
      token,
      profile: { name: adminName, email: adminEmail, role: adminRole },
    });
  });

  app.get('/api/admin/session', (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;
    res.json({
      ok: true,
      profile: {
        name: claims.adminName || 'Draftline Super Admin',
        email: claims.adminEmail || 'admin@draftline.in',
        role: claims.adminRole || 'Super Admin',
      },
    });
  });

  app.post('/api/admin/logout', (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const claims = token ? verifyAdminToken(token) : null;
    if (claims) {
      revokedAdminSessionIds.add(claims.jti);
      adminSessionCredentials.delete(claims.jti);
    }
    res.json({ ok: true });
  });

  app.post('/api/admin/change-passcode', async (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;

    if (process.env.ADMIN_PASSCODE?.trim()) {
      res.status(400).json({
        ok: false,
        error: 'Admin passcode is currently controlled by the ADMIN_PASSCODE environment secret.',
      });
      return;
    }

    const body = (req.body ?? {}) as { oldPasscode?: unknown; newPasscode?: unknown };
    const oldPasscode = typeof body.oldPasscode === 'string' ? body.oldPasscode.trim() : '';
    const newPasscode = typeof body.newPasscode === 'string' ? body.newPasscode.trim() : '';

    if (!oldPasscode) {
      res.status(400).json({ ok: false, error: 'Please enter your current passcode.' });
      return;
    }
    if (newPasscode.length < 8 || newPasscode.length > 128) {
      res.status(400).json({
        ok: false,
        error: 'New passcode must be between 8 and 128 characters.',
      });
      return;
    }

    const storedHash = await getStoredAdminHash();
    const sb = getSupabaseConnection();
    let oldValid = storedHash ? verifyScryptPasscode(oldPasscode, storedHash) : false;
    if (!oldValid && sb && !sb.hasServiceRole) {
      try {
        const { data } = await sb.client.rpc('admin_verify_passcode', {
          p_passcode: oldPasscode,
        });
        oldValid = data === true;
      } catch {
        oldValid = false;
      }
    }
    if (!oldValid) {
      res.status(401).json({ ok: false, error: 'Current passcode is incorrect.' });
      return;
    }

    const newHash = hashAdminPasscode(newPasscode);
    await saveStoredAdminHash(newHash);
    if (sb && !sb.hasServiceRole) {
      try {
        const { data: hasRemote } = await sb.client.rpc('admin_has_passcode');
        if (hasRemote === true) {
          await sb.client.rpc('admin_change_passcode', {
            p_old_passcode: oldPasscode,
            p_new_passcode: newPasscode,
          });
        } else {
          await sb.client.rpc('admin_bootstrap_passcode', { p_passcode: newPasscode });
        }
      } catch {
        // Ignore if remote RPC is not yet installed
      }
    }
    adminSessionCredentials.set(claims.jti, newPasscode);
    res.json({ ok: true, message: 'Admin passcode updated successfully.' });
  });

  app.get('/api/admin/database/overview', async (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;

    const adminPasscode = adminSessionCredentials.get(claims.jti) || '';
    const [{ enquiries, supabaseSynced, supabaseWarning }, { logins }, emails] = await Promise.all([
      fetchAllAdminEnquiries(adminPasscode),
      fetchAllAdminLogins(adminPasscode),
      Promise.resolve(readLocalEmails()),
    ]);

    const quotationRequests = enquiries.filter((item) => isQuotationCandidateRecord(item));
    const pendingQuotations = quotationRequests.filter(
      (item) => item.quotationStatus === 'pending' || item.quotationStatus === 'none',
    ).length;
    const approvedQuotations = quotationRequests.filter(
      (item) => item.quotationStatus === 'approved',
    ).length;
    const paidQuotations = quotationRequests.filter(
      (item) => item.quotationStatus === 'paid',
    ).length;
    const rejectedQuotations = quotationRequests.filter(
      (item) => item.quotationStatus === 'rejected',
    ).length;
    const paidRevenueInr = enquiries.reduce((sum, item) => {
      if (typeof item.feeInr === 'number' && item.feeInr > 0) {
        return sum + item.feeInr;
      }
      return sum;
    }, 0);
    const bookedCallsCount = enquiries.filter(
      (item) => Boolean(item.callDate && item.callSlot),
    ).length;

    const sb = getSupabaseConnection();
    const rzpCfg = getRazorpayConfig();
    const resendKey = Boolean(process.env.RESEND_API_KEY?.trim());
    const smtpConfigured = Boolean(
      process.env.SMTP_HOST?.trim() &&
        process.env.SMTP_USER?.trim() &&
        process.env.SMTP_PASS?.trim(),
    );

    res.json({
      ok: true,
      overview: {
        totalEnquiries: enquiries.length,
        quotationRequests: quotationRequests.length,
        pendingQuotations,
        approvedQuotations,
        paidQuotations,
        rejectedQuotations,
        paidRevenueInr,
        bookedCallsCount,
        totalLogins: logins.length,
        totalEmails: emails.length,
        storage: {
          supabaseConfigured: Boolean(sb),
          supabaseHasServiceRole: Boolean(sb?.hasServiceRole),
          supabaseSynced,
          supabaseWarning: supabaseWarning || null,
          emailProvider: resendKey ? 'resend' : smtpConfigured ? 'smtp' : 'log-only',
          passcodeSource: process.env.ADMIN_PASSCODE?.trim() ? 'env' : 'configured',
          razorpayConfigured: Boolean(rzpCfg),
          razorpayMode: rzpCfg ? rzpCfg.mode : null,
        },
      },
    });
  });

  app.get('/api/admin/enquiries', async (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;

    const adminPasscode = adminSessionCredentials.get(claims.jti) || '';
    const result = await fetchAllAdminEnquiries(adminPasscode);
    res.json({
      ok: true,
      enquiries: result.enquiries,
      supabaseSynced: result.supabaseSynced,
      ...(result.supabaseWarning ? { warning: result.supabaseWarning } : {}),
    });
  });

  app.post('/api/admin/enquiries', async (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;

    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const city = typeof body.city === 'string' && body.city.trim() ? body.city.trim() : 'Bengaluru';
    const address = typeof body.address === 'string' ? body.address.trim() : '';
    const service = typeof body.service === 'string' ? body.service.trim() : '';
    const projectType = typeof body.projectType === 'string' ? body.projectType.trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const callDate = typeof body.callDate === 'string' ? body.callDate.trim() : '';
    const callSlot = typeof body.callSlot === 'string' ? body.callSlot.trim() : '';
    const quotationStatus = normalizeQuotationStatus(body.quotationStatus);
    const quotedCostInr = parseOptionalInt(body.quotedCostInr);
    const deliveryDate = typeof body.deliveryDate === 'string' ? body.deliveryDate.trim() : '';

    if (name.length < 2 || name.length > 100) {
      res.status(400).json({ ok: false, error: 'Name must be between 2 and 100 characters.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
      return;
    }
    if (!isValidPhone(phone)) {
      res.status(400).json({ ok: false, error: 'Please enter a valid 10-digit phone number.' });
      return;
    }
    if (!ALLOWED_SERVICES.has(service)) {
      res.status(400).json({ ok: false, error: 'Please select a valid Draftline service.' });
      return;
    }
    if (message.length < 5 || message.length > 1500) {
      res.status(400).json({ ok: false, error: 'Message must be between 5 and 1,500 characters.' });
      return;
    }
    if ((callDate && !callSlot) || (!callDate && callSlot)) {
      res.status(400).json({ ok: false, error: 'Provide both call date and call slot, or leave both blank.' });
      return;
    }
    if (callDate && !isValidCalendarDate(callDate)) {
      res.status(400).json({ ok: false, error: 'Invalid call date (use YYYY-MM-DD).' });
      return;
    }
    if (callSlot && !ALLOWED_CALL_SLOTS.has(callSlot)) {
      res.status(400).json({ ok: false, error: 'Invalid call slot selected.' });
      return;
    }
    if ((quotationStatus === 'approved' || quotationStatus === 'paid') && (!quotedCostInr || quotedCostInr <= 0 || !isValidCalendarDate(deliveryDate))) {
      res.status(400).json({ ok: false, error: 'Approved or paid quotations require a positive cost and valid delivery date.' });
      return;
    }

    const isQuotation = quotationStatus !== 'none' || QUOTATION_ELIGIBLE_SERVICES.has(service);
    const prefix = isQuotation ? 'QTN' : callDate ? 'CALL' : 'ENQ';
    const referenceId = `${prefix}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const nowIso = new Date().toISOString();
    const feeInr = quotationStatus === 'paid' ? quotedCostInr : parseOptionalInt(body.feeInr);

    const pincode = typeof body.pincode === 'string' ? body.pincode.trim().slice(0, 6) : '';
    const localRecord: Record<string, unknown> = {
      referenceId,
      name,
      email,
      phone,
      whatsapp: typeof body.whatsapp === 'string' ? body.whatsapp.trim() : phone,
      city,
      address,
      ...(pincode ? { pincode } : {}),
      qualification:
        typeof body.qualification === 'string' && body.qualification.trim()
          ? body.qualification.trim()
          : 'Working Professional',
      qualificationStream:
        typeof body.qualificationStream === 'string' && body.qualificationStream.trim()
          ? body.qualificationStream.trim()
          : 'Engineering & Operations',
      organizationName:
        typeof body.organizationName === 'string' && body.organizationName.trim()
          ? body.organizationName.trim()
          : 'Admin Entry',
      service,
      projectType: projectType || null,
      callDate: callDate || null,
      callSlot: callSlot || null,
      feeInr,
      paymentMethod: typeof body.paymentMethod === 'string' && body.paymentMethod.trim() ? body.paymentMethod.trim() : null,
      isQuotationRequest: isQuotation,
      quotationStatus,
      quotedCostInr,
      deliveryDate: deliveryDate || null,
      approvedAt: quotationStatus === 'approved' || quotationStatus === 'paid' ? nowIso : null,
      paidAt: quotationStatus === 'paid' ? nowIso : null,
      confirmationEmailSent: false,
      message,
      submittedAt: nowIso,
    };

    const sb = getSupabaseConnection();
    const adminPasscode = adminSessionCredentials.get(claims.jti) || '';
    const createDetails = { source: 'admin-panel', ...(pincode ? { pincode } : {}) };
    if (sb) {
      try {
        if (sb.hasServiceRole) {
          await sb.client.from('enquiries').insert({
            reference_id: referenceId,
            name,
            email,
            phone,
            whatsapp: String(localRecord.whatsapp),
            city,
            address,
            qualification: String(localRecord.qualification),
            qualification_stream: String(localRecord.qualificationStream),
            organization_name: String(localRecord.organizationName),
            service,
            message,
            call_date: callDate || null,
            call_slot: callSlot || null,
            project_type: projectType || null,
            fee_inr: feeInr,
            payment_method: localRecord.paymentMethod,
            details: createDetails,
            is_quotation_request: isQuotation,
            quotation_status: quotationStatus,
            quoted_cost_inr: quotedCostInr,
            delivery_date: deliveryDate || null,
            approved_at: localRecord.approvedAt,
            paid_at: localRecord.paidAt,
            confirmation_email_sent: false,
            submitted_at: nowIso,
          });
        } else {
          const initialStatus = quotationStatus === 'pending' ? 'pending' : 'none';
          const { error: insertErr } = await sb.client.from('enquiries').insert({
            reference_id: referenceId,
            name,
            email,
            phone,
            whatsapp: String(localRecord.whatsapp),
            city,
            address,
            qualification: String(localRecord.qualification),
            qualification_stream: String(localRecord.qualificationStream),
            organization_name: String(localRecord.organizationName),
            service,
            message,
            call_date: callDate || null,
            call_slot: callSlot || null,
            project_type: projectType || null,
            fee_inr: feeInr,
            payment_method: localRecord.paymentMethod,
            details: createDetails,
            is_quotation_request: isQuotation,
            quotation_status: initialStatus,
            quoted_cost_inr: null,
            delivery_date: null,
            approved_at: null,
            paid_at: null,
            confirmation_email_sent: false,
            submitted_at: nowIso,
          });
          if (!insertErr && quotationStatus !== initialStatus && adminPasscode) {
            await sb.client.rpc('admin_update_enquiry', {
              p_passcode: adminPasscode,
              p_ref: referenceId,
              p_patch: {
                quotationStatus,
                isQuotationRequest: isQuotation,
                quotedCostInr,
                deliveryDate: deliveryDate || null,
                feeInr,
              },
            });
          }
        }
      } catch (err) {
        console.warn('Supabase admin create enquiry fallback to local:', err);
      }
    }

    const logFile = resolveEnquiriesFile();
    fs.appendFileSync(logFile, `${JSON.stringify(localRecord)}\n`, { encoding: 'utf8' });
    res.status(201).json({ ok: true, enquiry: mapLocalRowToFullEnquiry(localRecord) });
  });

  app.patch('/api/admin/enquiries/:ref', async (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;

    const refId = String(req.params.ref || '').trim().toUpperCase();
    if (!/^[A-Z]{2,5}-[A-F0-9]{4,12}$/.test(refId)) {
      res.status(400).json({ ok: false, error: 'Invalid reference ID.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const localPatch: Record<string, unknown> = {};
    const rpcPatch: Record<string, unknown> = {};
    const dbPatch: Record<string, unknown> = {};

    if (typeof body.name === 'string') {
      const val = body.name.trim();
      if (val.length < 2 || val.length > 100) {
        res.status(400).json({ ok: false, error: 'Name must be between 2 and 100 characters.' });
        return;
      }
      localPatch.name = val;
      rpcPatch.name = val;
      dbPatch.name = val;
    }
    if (typeof body.email === 'string') {
      const val = body.email.trim();
      if (!isValidEmail(val)) {
        res.status(400).json({ ok: false, error: 'Please enter a valid email address.' });
        return;
      }
      localPatch.email = val;
      rpcPatch.email = val;
      dbPatch.email = val;
    }
    if (typeof body.phone === 'string') {
      const val = body.phone.trim();
      if (!isValidPhone(val)) {
        res.status(400).json({ ok: false, error: 'Phone number must be 10 digits.' });
        return;
      }
      localPatch.phone = val;
      rpcPatch.phone = val;
      dbPatch.phone = val;
    }
    if (typeof body.city === 'string') {
      const val = body.city.trim();
      if (val.length < 2 || val.length > 80) {
        res.status(400).json({ ok: false, error: 'City must be between 2 and 80 characters.' });
        return;
      }
      localPatch.city = val;
      rpcPatch.city = val;
      dbPatch.city = val;
    }
    if (typeof body.address === 'string') {
      const val = body.address.trim().slice(0, 250);
      localPatch.address = val;
      rpcPatch.address = val;
      dbPatch.address = val;
    }
    if (typeof body.whatsapp === 'string') {
      const val = body.whatsapp.trim();
      if (val && !isValidPhone(val)) {
        res.status(400).json({ ok: false, error: 'WhatsApp number must be 10 digits.' });
        return;
      }
      localPatch.whatsapp = val;
      rpcPatch.whatsapp = val;
      dbPatch.whatsapp = val;
    }
    if (typeof body.pincode === 'string') {
      const val = body.pincode.trim();
      if (val && !/^\d{6}$/.test(val)) {
        res.status(400).json({ ok: false, error: 'Pincode must be a 6-digit number.' });
        return;
      }
      localPatch.pincode = val;
    }
    if (typeof body.qualification === 'string') {
      const val = body.qualification.trim();
      if (val && !ALLOWED_QUALIFICATIONS.has(val)) {
        res.status(400).json({ ok: false, error: 'Invalid profile selected.' });
        return;
      }
      localPatch.qualification = val;
      rpcPatch.qualification = val;
      dbPatch.qualification = val;
    }
    if (typeof body.qualificationStream === 'string') {
      const val = body.qualificationStream.trim().slice(0, 100);
      localPatch.qualificationStream = val;
      rpcPatch.qualificationStream = val;
      dbPatch.qualification_stream = val;
    }
    if (typeof body.organizationName === 'string') {
      const val = body.organizationName.trim().slice(0, 150);
      localPatch.organizationName = val;
      rpcPatch.organizationName = val;
      dbPatch.organization_name = val;
    }
    if (typeof body.service === 'string') {
      const val = body.service.trim();
      if (!ALLOWED_SERVICES.has(val)) {
        res.status(400).json({ ok: false, error: 'Invalid service selected.' });
        return;
      }
      localPatch.service = val;
      rpcPatch.service = val;
      dbPatch.service = val;
    }
    if (typeof body.message === 'string') {
      const val = body.message.trim();
      if (val.length < 3 || val.length > 1500) {
        res.status(400).json({ ok: false, error: 'Message must be between 3 and 1,500 characters.' });
        return;
      }
      localPatch.message = val;
      rpcPatch.message = val;
      dbPatch.message = val;
    }
    if ('callDate' in body) {
      const val = typeof body.callDate === 'string' ? body.callDate.trim() : '';
      if (val && !isValidCalendarDate(val)) {
        res.status(400).json({ ok: false, error: 'Invalid call date format.' });
        return;
      }
      localPatch.callDate = val || null;
      rpcPatch.callDate = val || null;
      dbPatch.call_date = val || null;
    }
    if ('callSlot' in body) {
      const val = typeof body.callSlot === 'string' ? body.callSlot.trim() : '';
      if (val && !ALLOWED_CALL_SLOTS.has(val)) {
        res.status(400).json({ ok: false, error: 'Invalid call time slot.' });
        return;
      }
      localPatch.callSlot = val || null;
      rpcPatch.callSlot = val || null;
      dbPatch.call_slot = val || null;
    }
    if ('quotationStatus' in body) {
      const nextStatus = normalizeQuotationStatus(body.quotationStatus);
      localPatch.quotationStatus = nextStatus;
      rpcPatch.quotationStatus = nextStatus;
      dbPatch.quotation_status = nextStatus;
      if (nextStatus !== 'none') {
        localPatch.isQuotationRequest = true;
        rpcPatch.isQuotationRequest = true;
        dbPatch.is_quotation_request = true;
      }
      if (nextStatus === 'approved') {
        localPatch.approvedAt = new Date().toISOString();
        dbPatch.approved_at = localPatch.approvedAt;
      }
      if (nextStatus === 'paid') {
        localPatch.paidAt = new Date().toISOString();
        dbPatch.paid_at = localPatch.paidAt;
      }
    }
    if ('quotedCostInr' in body) {
      if (body.quotedCostInr === null || body.quotedCostInr === '') {
        localPatch.quotedCostInr = null;
        rpcPatch.quotedCostInr = null;
        dbPatch.quoted_cost_inr = null;
      } else {
        const val = Number(body.quotedCostInr);
        if (!Number.isInteger(val) || val < 1 || val > 10_000_000) {
          res.status(400).json({ ok: false, error: 'Quoted cost must be a positive whole number.' });
          return;
        }
        localPatch.quotedCostInr = val;
        rpcPatch.quotedCostInr = val;
        dbPatch.quoted_cost_inr = val;
      }
    }
    if ('deliveryDate' in body) {
      const val = typeof body.deliveryDate === 'string' ? body.deliveryDate.trim() : '';
      if (val && !isValidCalendarDate(val)) {
        res.status(400).json({ ok: false, error: 'Delivery date must use YYYY-MM-DD format.' });
        return;
      }
      localPatch.deliveryDate = val || null;
      rpcPatch.deliveryDate = val || null;
      dbPatch.delivery_date = val || null;
    }
    if ('feeInr' in body) {
      if (body.feeInr === null || body.feeInr === '') {
        localPatch.feeInr = null;
        rpcPatch.feeInr = null;
        dbPatch.fee_inr = null;
      } else {
        const val = Number(body.feeInr);
        if (!Number.isInteger(val) || val < 0 || val > 10_000_000) {
          res.status(400).json({ ok: false, error: 'Fee must be a valid whole-rupee integer.' });
          return;
        }
        localPatch.feeInr = val;
        rpcPatch.feeInr = val;
        dbPatch.fee_inr = val;
      }
    }
    if ('paymentMethod' in body) {
      const val = typeof body.paymentMethod === 'string' ? body.paymentMethod.trim() : '';
      if (val && !ALLOWED_PAYMENT_METHODS.has(val)) {
        res.status(400).json({ ok: false, error: 'Payment method must be UPI, Card, NetBanking, or Razorpay.' });
        return;
      }
      localPatch.paymentMethod = val || null;
      rpcPatch.paymentMethod = val || null;
      dbPatch.payment_method = val || null;
    }
    if (typeof body.enquiryStage === 'string') {
      const stage = body.enquiryStage.trim() as EnquiryStage;
      if (!ALLOWED_ENQUIRY_STAGES.has(stage)) {
        res.status(400).json({ ok: false, error: 'Invalid enquiry stage selected.' });
        return;
      }
      localPatch.enquiryStage = stage;
    }
    if (typeof body.quotationStage === 'string') {
      const qStage = body.quotationStage.trim() as QuotationStage;
      if (!ALLOWED_QUOTATION_STAGES.has(qStage)) {
        res.status(400).json({ ok: false, error: 'Invalid quotation stage selected.' });
        return;
      }
      localPatch.quotationStage = qStage;
    }
    if ('quotationValidUntil' in body) {
      const val = typeof body.quotationValidUntil === 'string' ? body.quotationValidUntil.trim() : '';
      if (val && !isValidCalendarDate(val)) {
        res.status(400).json({ ok: false, error: 'Validity date must use YYYY-MM-DD format.' });
        return;
      }
      localPatch.quotationValidUntil = val || null;
    }
    if (typeof body.quotationDescription === 'string') {
      localPatch.quotationDescription = body.quotationDescription.trim().slice(0, 2000);
    }

    const sb = getSupabaseConnection();
    const adminPasscode = adminSessionCredentials.get(claims.jti) || '';
    const existingBefore = await fetchAllAdminEnquiries(adminPasscode);
    const baseRecord = existingBefore.enquiries.find(
      (item) => item.referenceId.toUpperCase() === refId,
    );

    if (
      'pincode' in localPatch ||
      'enquiryStage' in localPatch ||
      'quotationStage' in localPatch ||
      'quotationValidUntil' in localPatch ||
      'quotationDescription' in localPatch
    ) {
      const mergedDetails: Record<string, unknown> = {
        ...(baseRecord?.details ?? {}),
        ...('pincode' in localPatch ? { pincode: localPatch.pincode } : {}),
        ...('enquiryStage' in localPatch ? { enquiryStage: localPatch.enquiryStage } : {}),
        ...('quotationStage' in localPatch ? { quotationStage: localPatch.quotationStage } : {}),
        ...('quotationValidUntil' in localPatch
          ? { quotationValidUntil: localPatch.quotationValidUntil }
          : {}),
        ...('quotationDescription' in localPatch
          ? { quotationDescription: localPatch.quotationDescription }
          : {}),
      };
      localPatch.details = mergedDetails;
      rpcPatch.details = mergedDetails;
      dbPatch.details = mergedDetails;
    }

    if (sb && Object.keys(rpcPatch).length > 0) {
      try {
        if (sb.hasServiceRole) {
          const { error: updErr } = await sb.client
            .from('enquiries')
            .update(dbPatch)
            .eq('reference_id', refId);
          if (updErr) {
            res.status(500).json({ ok: false, error: updErr.message || 'Unable to update Supabase record.' });
            return;
          }
        } else if (adminPasscode) {
          const { error: rpcErr } = await sb.client.rpc('admin_update_enquiry', {
            p_passcode: adminPasscode,
            p_ref: refId,
            p_patch: rpcPatch,
          });
          if (rpcErr && !/does not exist|schema cache/i.test(rpcErr.message)) {
            res.status(500).json({ ok: false, error: rpcErr.message || 'Unable to update Supabase record.' });
            return;
          }
        }
      } catch (err) {
        console.warn('Supabase admin update fallback:', err);
      }
    }

    const localUpdated = upsertLocalEnquiryPatch(
      refId,
      localPatch,
      baseRecord
        ? {
            referenceId: baseRecord.referenceId,
            name: baseRecord.name,
            email: baseRecord.email,
            phone: baseRecord.phone,
            whatsapp: baseRecord.whatsapp,
            city: baseRecord.city,
            address: baseRecord.address,
            pincode: baseRecord.pincode,
            qualification: baseRecord.qualification,
            qualificationStream: baseRecord.qualificationStream,
            organizationName: baseRecord.organizationName,
            service: baseRecord.service,
            projectType: baseRecord.projectType,
            message: baseRecord.message,
            submittedAt: baseRecord.submittedAt,
          }
        : undefined,
    );
    const allResult = await fetchAllAdminEnquiries(adminPasscode);
    const refreshed =
      allResult.enquiries.find((item) => item.referenceId.toUpperCase() === refId) ||
      (localUpdated ? mapLocalRowToFullEnquiry(localUpdated) : null);

    if (!refreshed) {
      res.status(404).json({ ok: false, error: 'Enquiry record not found.' });
      return;
    }

    res.json({ ok: true, enquiry: refreshed });
  });

  app.delete('/api/admin/enquiries/:ref', async (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;

    const refId = String(req.params.ref || '').trim().toUpperCase();
    if (!/^[A-Z]{2,5}-[A-F0-9]{4,12}$/.test(refId)) {
      res.status(400).json({ ok: false, error: 'Invalid reference ID.' });
      return;
    }

    let deletedRemote = false;
    const sb = getSupabaseConnection();
    const adminPasscode = adminSessionCredentials.get(claims.jti) || '';
    if (sb) {
      try {
        if (sb.hasServiceRole) {
          const { data, error } = await sb.client
            .from('enquiries')
            .delete()
            .eq('reference_id', refId)
            .select('reference_id');
          if (!error && Array.isArray(data) && data.length > 0) {
            deletedRemote = true;
          }
        } else if (adminPasscode) {
          const { data, error } = await sb.client.rpc('admin_delete_enquiry', {
            p_passcode: adminPasscode,
            p_ref: refId,
          });
          if (!error && data === true) {
            deletedRemote = true;
          }
        }
      } catch (err) {
        console.warn('Supabase admin delete enquiry fallback:', err);
      }
    }

    const deletedLocal = deleteLocalEnquiry(refId);
    if (!deletedRemote && !deletedLocal) {
      res.status(404).json({ ok: false, error: 'Record not found.' });
      return;
    }

    res.json({ ok: true, referenceId: refId });
  });

  app.get('/api/admin/logins', async (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;

    const adminPasscode = adminSessionCredentials.get(claims.jti) || '';
    const result = await fetchAllAdminLogins(adminPasscode);
    res.json({ ok: true, logins: result.logins, supabaseSynced: result.supabaseSynced });
  });

  app.delete('/api/admin/logins/:id', async (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;

    const loginId = String(req.params.id || '').trim().toUpperCase();
    if (!/^[A-Z]{2,6}-[A-F0-9]{4,12}$/.test(loginId)) {
      res.status(400).json({ ok: false, error: 'Invalid login ID.' });
      return;
    }

    let deletedRemote = false;
    const sb = getSupabaseConnection();
    const adminPasscode = adminSessionCredentials.get(claims.jti) || '';
    if (sb) {
      try {
        if (sb.hasServiceRole) {
          const { data, error } = await sb.client
            .from('logins')
            .delete()
            .eq('login_id', loginId)
            .select('login_id');
          if (!error && Array.isArray(data) && data.length > 0) {
            deletedRemote = true;
          }
        } else if (adminPasscode) {
          const { data, error } = await sb.client.rpc('admin_delete_login', {
            p_passcode: adminPasscode,
            p_login_id: loginId,
          });
          if (!error && data === true) {
            deletedRemote = true;
          }
        }
      } catch (err) {
        console.warn('Supabase admin delete login fallback:', err);
      }
    }

    const deletedLocal = deleteLocalLogin(loginId);
    if (!deletedRemote && !deletedLocal) {
      res.status(404).json({ ok: false, error: 'Login record not found.' });
      return;
    }

    res.json({ ok: true, loginId });
  });

  app.get('/api/admin/emails', (req: Request, res: Response) => {
    if (!requireAdminToken(req, res)) return;
    res.json({ ok: true, emails: readLocalEmails() });
  });

  app.get('/api/admin/uploads/:folder/:filename', (req: Request, res: Response) => {
    if (!requireAdminToken(req, res)) return;

    const folder = String(req.params.folder || '').trim();
    const filename = path.basename(String(req.params.filename || '').trim());
    if (folder !== 'samples' && folder !== 'ip-documents') {
      res.status(400).json({ ok: false, error: 'Invalid upload folder.' });
      return;
    }
    if (!/^[A-Z]{2,5}-[A-F0-9]{4,12}\.(pdf|doc|docx|ppt|pptx)$/i.test(filename)) {
      res.status(400).json({ ok: false, error: 'Invalid uploaded filename.' });
      return;
    }

    const dataDir = path.resolve(process.cwd(), 'data');
    const targetDir = path.resolve(dataDir, folder);
    const targetPath = path.resolve(targetDir, filename);
    if (!targetPath.startsWith(targetDir + path.sep) || !fs.existsSync(targetPath)) {
      res.status(404).json({ ok: false, error: 'Uploaded file not found on server.' });
      return;
    }

    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.sendFile(targetPath);
  });

  app.post('/api/admin/emails/:ref/resend', async (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;

    const refId = String(req.params.ref || '').trim().toUpperCase();
    if (!/^[A-Z]{2,5}-[A-F0-9]{4,12}$/.test(refId)) {
      res.status(400).json({ ok: false, error: 'Invalid reference ID.' });
      return;
    }

    const adminPasscode = adminSessionCredentials.get(claims.jti) || '';
    const { enquiries } = await fetchAllAdminEnquiries(adminPasscode);
    const matched = enquiries.find((item) => item.referenceId.toUpperCase() === refId);
    if (!matched) {
      res.status(404).json({ ok: false, error: 'Order record not found.' });
      return;
    }

    const costInr = matched.feeInr ?? matched.quotedCostInr ?? 0;
    const deliveryDate = matched.deliveryDate || 'To be confirmed';
    if (costInr <= 0) {
      res.status(400).json({
        ok: false,
        error: 'Set a valid cost before sending an order confirmation email.',
      });
      return;
    }

    const dispatch = await sendConfirmationEmail({
      to: matched.email,
      name: matched.name,
      referenceId: matched.referenceId,
      service: matched.service,
      costInr,
      deliveryDate,
      paymentMethod: matched.paymentMethod || 'Confirmed',
    });

    const sb = getSupabaseConnection();
    if (sb) {
      try {
        if (sb.hasServiceRole) {
          await sb.client
            .from('enquiries')
            .update({
              confirmation_email_sent: true,
              confirmation_email_sent_at: new Date().toISOString(),
            })
            .eq('reference_id', refId);
        } else {
          await sb.client.rpc('mark_confirmation_email_sent', { p_ref: refId });
        }
      } catch {
        // Ignore if RPC not migrated yet
      }
    }

    upsertLocalEnquiryPatch(refId, {
      confirmationEmailSent: true,
      confirmationEmailSentAt: new Date().toISOString(),
    });

    res.json({
      ok: true,
      emailSent: dispatch.sent,
      provider: dispatch.provider,
      note: dispatch.note,
    });
  });

  app.get('/api/admin/quotations', async (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;

    const adminPasscode = adminSessionCredentials.get(claims.jti) || '';
    const { enquiries } = await fetchAllAdminEnquiries(adminPasscode);
    const quotations = enquiries.filter((item) => isQuotationCandidateRecord(item));
    res.json({ ok: true, quotations });
  });

  app.post('/api/admin/quotations/:ref/approve', async (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;

    const refId = String(req.params.ref || '').trim().toUpperCase();
    if (!/^[A-Z]{2,5}-[A-F0-9]{4,12}$/.test(refId)) {
      res.status(400).json({ ok: false, error: 'Invalid reference ID.' });
      return;
    }

    const body = (req.body ?? {}) as { costInr?: unknown; deliveryDate?: unknown };
    const costInr = Number(body.costInr);
    const deliveryDate = typeof body.deliveryDate === 'string' ? body.deliveryDate.trim() : '';

    if (!Number.isInteger(costInr) || costInr < 1 || costInr > 10_000_000) {
      res.status(400).json({
        ok: false,
        error: 'Please enter a valid whole-rupee cost between ₹1 and ₹1,00,00,000.',
      });
      return;
    }
    if (!isValidCalendarDate(deliveryDate)) {
      res.status(400).json({ ok: false, error: 'Please choose a valid delivery date (YYYY-MM-DD).' });
      return;
    }

    const approvedAt = new Date().toISOString();
    let updatedRemote: AdminEnquiryRecord | null = null;
    const adminPasscode = adminSessionCredentials.get(claims.jti) || '';

    const sb = getSupabaseConnection();
    if (sb) {
      if (sb.hasServiceRole) {
        const { data: rpcRows, error: rpcErr } = await sb.client.rpc('approve_quotation', {
          p_ref: refId,
          p_cost_inr: costInr,
          p_delivery_date: deliveryDate,
        });
        if (rpcErr) {
          res.status(500).json({ ok: false, error: rpcErr.message || 'Unable to approve quotation in Supabase.' });
          return;
        }
        const { data: fullRow } = await sb.client
          .from('enquiries')
          .select('*')
          .eq('reference_id', refId)
          .maybeSingle();
        if (fullRow && Array.isArray(rpcRows) && rpcRows.length > 0) {
          updatedRemote = mapSupabaseRowToFullEnquiry(fullRow as Record<string, unknown>);
        }
      } else if (adminPasscode) {
        try {
          const { data: rpcRows, error: rpcErr } = await sb.client.rpc('admin_approve_quotation', {
            p_passcode: adminPasscode,
            p_ref: refId,
            p_cost_inr: costInr,
            p_delivery_date: deliveryDate,
          });
          if (rpcErr && !/does not exist|schema cache/i.test(rpcErr.message)) {
            res.status(500).json({ ok: false, error: rpcErr.message || 'Unable to approve quotation in Supabase.' });
            return;
          }
          if (!rpcErr && Array.isArray(rpcRows) && rpcRows.length > 0) {
            const { enquiries } = await fetchAllAdminEnquiries(adminPasscode);
            updatedRemote = enquiries.find((item) => item.referenceId.toUpperCase() === refId) || null;
          }
        } catch (err) {
          console.warn('Supabase admin approve fallback:', err);
        }
      }
    }

    let fallbackRecord = updatedRemote;
    if (!fallbackRecord) {
      const existingAll = await fetchAllAdminEnquiries(adminPasscode);
      fallbackRecord =
        existingAll.enquiries.find((item) => item.referenceId.toUpperCase() === refId) || null;
    }

    const localUpdated = upsertLocalEnquiryPatch(
      refId,
      {
        isQuotationRequest: true,
        quotationStatus: 'approved',
        quotedCostInr: costInr,
        deliveryDate,
        approvedAt,
      },
      fallbackRecord
        ? {
            referenceId: fallbackRecord.referenceId,
            name: fallbackRecord.name,
            email: fallbackRecord.email,
            phone: fallbackRecord.phone,
            service: fallbackRecord.service,
            projectType: fallbackRecord.projectType,
            message: fallbackRecord.message,
            submittedAt: fallbackRecord.submittedAt,
          }
        : undefined,
    );

    const quotation = updatedRemote || (localUpdated ? mapLocalRowToFullEnquiry(localUpdated) : null);
    if (!quotation) {
      res.status(404).json({ ok: false, error: 'Quotation request not found.' });
      return;
    }

    res.json({ ok: true, quotation });
  });

  app.post('/api/admin/quotations/:ref/reject', async (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;

    const refId = String(req.params.ref || '').trim().toUpperCase();
    if (!/^[A-Z]{2,5}-[A-F0-9]{4,12}$/.test(refId)) {
      res.status(400).json({ ok: false, error: 'Invalid reference ID.' });
      return;
    }

    let updatedRemote: AdminEnquiryRecord | null = null;
    const adminPasscode = adminSessionCredentials.get(claims.jti) || '';
    const sb = getSupabaseConnection();
    if (sb) {
      if (sb.hasServiceRole) {
        const { error: rpcErr } = await sb.client.rpc('reject_quotation', { p_ref: refId });
        if (rpcErr) {
          res.status(500).json({ ok: false, error: rpcErr.message || 'Unable to reject quotation.' });
          return;
        }
        const { data: fullRow } = await sb.client
          .from('enquiries')
          .select('*')
          .eq('reference_id', refId)
          .maybeSingle();
        if (fullRow) {
          updatedRemote = mapSupabaseRowToFullEnquiry(fullRow as Record<string, unknown>);
        }
      } else if (adminPasscode) {
        try {
          const { error: rpcErr } = await sb.client.rpc('admin_reject_quotation', {
            p_passcode: adminPasscode,
            p_ref: refId,
          });
          if (rpcErr && !/does not exist|schema cache/i.test(rpcErr.message)) {
            res.status(500).json({ ok: false, error: rpcErr.message || 'Unable to reject quotation.' });
            return;
          }
          if (!rpcErr) {
            const { enquiries } = await fetchAllAdminEnquiries(adminPasscode);
            updatedRemote = enquiries.find((item) => item.referenceId.toUpperCase() === refId) || null;
          }
        } catch (err) {
          console.warn('Supabase admin reject fallback:', err);
        }
      }
    }

    let fallbackRecord = updatedRemote;
    if (!fallbackRecord) {
      const existingAll = await fetchAllAdminEnquiries(adminPasscode);
      fallbackRecord =
        existingAll.enquiries.find((item) => item.referenceId.toUpperCase() === refId) || null;
    }

    const localUpdated = upsertLocalEnquiryPatch(
      refId,
      {
        isQuotationRequest: true,
        quotationStatus: 'rejected',
      },
      fallbackRecord
        ? {
            referenceId: fallbackRecord.referenceId,
            name: fallbackRecord.name,
            email: fallbackRecord.email,
            phone: fallbackRecord.phone,
            service: fallbackRecord.service,
            projectType: fallbackRecord.projectType,
            message: fallbackRecord.message,
            submittedAt: fallbackRecord.submittedAt,
          }
        : undefined,
    );

    const quotation = updatedRemote || (localUpdated ? mapLocalRowToFullEnquiry(localUpdated) : null);
    if (!quotation) {
      res.status(404).json({ ok: false, error: 'Quotation request not found.' });
      return;
    }

    res.json({ ok: true, quotation });
  });

  app.post('/api/admin/quotations', async (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;

    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const service = typeof body.service === 'string' ? body.service.trim() : PROJECT_SERVICE;
    const description =
      typeof body.quotationDescription === 'string'
        ? body.quotationDescription.trim()
        : typeof body.message === 'string'
          ? body.message.trim()
          : '';
    const quotedCostInr = Number(body.quotedCostInr);
    const deliveryDate = typeof body.deliveryDate === 'string' ? body.deliveryDate.trim() : '';
    const validUntil =
      typeof body.quotationValidUntil === 'string' ? body.quotationValidUntil.trim() : '';
    const quotationStage = ALLOWED_QUOTATION_STAGES.has(body.quotationStage as QuotationStage)
      ? (body.quotationStage as QuotationStage)
      : 'Approved';
    const sendEmail = body.sendEmail === true;

    if (name.length < 2 || !isValidEmail(email) || !isValidPhone(phone)) {
      res.status(400).json({
        ok: false,
        error: 'Customer name, valid email, and 10-digit phone are required.',
      });
      return;
    }
    if (!ALLOWED_SERVICES.has(service)) {
      res.status(400).json({ ok: false, error: 'Please select a valid service.' });
      return;
    }
    if (!Number.isInteger(quotedCostInr) || quotedCostInr < 1 || quotedCostInr > 10_000_000) {
      res.status(400).json({ ok: false, error: 'Enter a valid quotation amount in INR.' });
      return;
    }
    if (!isValidCalendarDate(deliveryDate)) {
      res.status(400).json({ ok: false, error: 'Select a valid delivery date (YYYY-MM-DD).' });
      return;
    }

    const referenceId = `QTN-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const nowIso = new Date().toISOString();
    const mappedDbStatus: QuotationStatus =
      quotationStage === 'Paid'
        ? 'paid'
        : quotationStage === 'Cancelled' || quotationStage === 'Expired'
          ? 'rejected'
          : quotationStage === 'Draft'
            ? 'pending'
            : 'approved';
    const enquiryStage: EnquiryStage =
      mappedDbStatus === 'paid'
        ? 'Converted'
        : mappedDbStatus === 'approved'
          ? 'Quotation Sent'
          : 'Quotation Pending';

    const details = {
      source: 'admin_quotation_builder',
      enquiryStage,
      quotationStage,
      quotationValidUntil: validUntil || null,
      quotationDescription: description || `${service} project quotation`,
    };

    const localRecord: Record<string, unknown> = {
      referenceId,
      name,
      email,
      phone,
      whatsapp: phone,
      city: typeof body.city === 'string' && body.city.trim() ? body.city.trim() : 'Bengaluru',
      address: '',
      pincode: '',
      qualification: 'Working Professional',
      qualificationStream: '',
      organizationName: '',
      service,
      projectType: service === PROJECT_SERVICE ? CUSTOM_PROJECT_TYPE : '',
      selectedProjectId: '',
      selectedProjectTitle: '',
      callDate: null,
      callSlot: null,
      feeInr: mappedDbStatus === 'paid' ? quotedCostInr : null,
      paymentMethod: null,
      isQuotationRequest: true,
      quotationStatus: mappedDbStatus,
      quotedCostInr,
      deliveryDate,
      approvedAt: mappedDbStatus === 'approved' || mappedDbStatus === 'paid' ? nowIso : null,
      paidAt: mappedDbStatus === 'paid' ? nowIso : null,
      confirmationEmailSent: false,
      confirmationEmailSentAt: null,
      message: description || `${service} custom quotation`,
      submittedAt: nowIso,
      enquiryStage,
      quotationStage,
      quotationValidUntil: validUntil || null,
      quotationDescription: description || `${service} custom quotation`,
      details,
    };

    const sb = getSupabaseConnection();
    if (sb?.hasServiceRole) {
      try {
        await sb.client.from('enquiries').insert({
          reference_id: referenceId,
          name,
          email,
          phone,
          whatsapp: phone,
          city: String(localRecord.city),
          address: '',
          qualification: 'Working Professional',
          qualification_stream: '',
          organization_name: '',
          service,
          message: String(localRecord.message),
          project_type: service === PROJECT_SERVICE ? CUSTOM_PROJECT_TYPE : null,
          details,
          is_quotation_request: true,
          quotation_status: mappedDbStatus,
          quoted_cost_inr: quotedCostInr,
          delivery_date: deliveryDate,
          approved_at: localRecord.approvedAt,
          paid_at: localRecord.paidAt,
          confirmation_email_sent: false,
          submitted_at: nowIso,
        });
      } catch {
        // Fallback already captured locally
      }
    }

    fs.appendFileSync(resolveEnquiriesFile(), `${JSON.stringify(localRecord)}\n`, {
      encoding: 'utf8',
    });

    let emailSent = false;
    if (sendEmail) {
      const dispatch = await sendLifecycleEmail({
        to: email,
        subject: `Draftline Quotation ${referenceId} · ₹${quotedCostInr.toLocaleString('en-IN')}`,
        heading: `Your Quotation ${referenceId} is Ready`,
        bodyLines: [
          `Hello ${name},`,
          `We have prepared a formal quotation for ${service}.`,
          `Quoted Amount: ₹${quotedCostInr.toLocaleString('en-IN')}`,
          `Scheduled Delivery: ${deliveryDate}`,
          validUntil ? `Valid Until: ${validUntil}` : '',
          description ? `Scope Summary: ${description}` : '',
          `Sign in to your Draftline Customer Portal with your email and phone to review and complete payment securely.`,
        ].filter(Boolean),
        referenceId,
        costInr: quotedCostInr,
        deliveryDate,
      });
      emailSent = dispatch.sent;
    }

    await recordNotification({
      type: 'quotation_created',
      title: `Quotation Created · ${referenceId}`,
      message: `Quotation ${referenceId} created for ${name} (₹${quotedCostInr.toLocaleString('en-IN')}, ${quotationStage}).`,
      referenceId,
      customerEmail: email,
      channel: sendEmail ? 'email' : 'system',
      emailSent,
    });

    res.status(201).json({
      ok: true,
      quotation: mapLocalRowToFullEnquiry(localRecord),
      emailSent,
    });
  });

  app.patch('/api/admin/quotations/:ref', async (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;

    const refId = String(req.params.ref || '').trim().toUpperCase();
    if (!/^[A-Z]{2,5}-[A-F0-9]{4,12}$/.test(refId)) {
      res.status(400).json({ ok: false, error: 'Invalid reference ID.' });
      return;
    }

    const adminPasscode = adminSessionCredentials.get(claims.jti) || '';
    const { enquiries } = await fetchAllAdminEnquiries(adminPasscode);
    const baseRecord = enquiries.find((item) => item.referenceId.toUpperCase() === refId);
    if (!baseRecord) {
      res.status(404).json({ ok: false, error: 'Quotation record not found.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const nextCost =
      body.quotedCostInr !== undefined ? Number(body.quotedCostInr) : baseRecord.quotedCostInr;
    if (
      body.quotedCostInr !== undefined &&
      (!Number.isInteger(nextCost) || (nextCost ?? 0) < 1 || (nextCost ?? 0) > 10_000_000)
    ) {
      res.status(400).json({ ok: false, error: 'Quoted cost must be a valid integer.' });
      return;
    }

    const nextDelivery =
      typeof body.deliveryDate === 'string' ? body.deliveryDate.trim() : baseRecord.deliveryDate;
    if (body.deliveryDate !== undefined && nextDelivery && !isValidCalendarDate(nextDelivery)) {
      res.status(400).json({ ok: false, error: 'Delivery date must use YYYY-MM-DD format.' });
      return;
    }

    const nextValidUntil =
      body.quotationValidUntil !== undefined
        ? typeof body.quotationValidUntil === 'string'
          ? body.quotationValidUntil.trim() || null
          : null
        : baseRecord.quotationValidUntil;

    const nextDescription =
      typeof body.quotationDescription === 'string'
        ? body.quotationDescription.trim().slice(0, 2000)
        : baseRecord.quotationDescription;

    const requestedStage =
      typeof body.quotationStage === 'string' &&
      ALLOWED_QUOTATION_STAGES.has(body.quotationStage as QuotationStage)
        ? (body.quotationStage as QuotationStage)
        : baseRecord.quotationStage;

    // Never allow client-supplied "Paid" transition without verified Razorpay payment or existing paid status
    if (requestedStage === 'Paid' && baseRecord.quotationStatus !== 'paid') {
      res.status(400).json({
        ok: false,
        error:
          'Payments can only be marked Paid via verified Razorpay payment or payment link verification.',
      });
      return;
    }

    const nextDbStatus: QuotationStatus =
      requestedStage === 'Paid'
        ? 'paid'
        : requestedStage === 'Cancelled' || requestedStage === 'Expired'
          ? 'rejected'
          : requestedStage === 'Draft'
            ? 'pending'
            : 'approved';

    const nextEnquiryStage: EnquiryStage =
      nextDbStatus === 'paid'
        ? 'Converted'
        : nextDbStatus === 'rejected'
          ? 'Closed'
          : requestedStage === 'Sent' || requestedStage === 'Approved' || requestedStage === 'Awaiting Payment'
            ? 'Quotation Sent'
            : 'Quotation Pending';

    const mergedDetails = {
      ...(baseRecord.details ?? {}),
      enquiryStage: nextEnquiryStage,
      quotationStage: requestedStage,
      quotationValidUntil: nextValidUntil,
      quotationDescription: nextDescription,
    };

    const sb = getSupabaseConnection();
    if (sb) {
      try {
        if (sb.hasServiceRole) {
          await sb.client
            .from('enquiries')
            .update({
              is_quotation_request: true,
              quotation_status: nextDbStatus,
              quoted_cost_inr: nextCost,
              delivery_date: nextDelivery,
              approved_at:
                nextDbStatus === 'approved' && !baseRecord.approvedAt
                  ? new Date().toISOString()
                  : baseRecord.approvedAt,
              details: mergedDetails,
            })
            .eq('reference_id', refId);
        } else if (adminPasscode) {
          await sb.client.rpc('admin_update_enquiry', {
            p_passcode: adminPasscode,
            p_ref: refId,
            p_patch: {
              isQuotationRequest: true,
              quotationStatus: nextDbStatus,
              quotedCostInr: nextCost,
              deliveryDate: nextDelivery,
              details: mergedDetails,
            },
          });
        }
      } catch {
        // Ignore if RPC/columns fallback to local
      }
    }

    const updatedLocal = upsertLocalEnquiryPatch(
      refId,
      {
        isQuotationRequest: true,
        quotationStatus: nextDbStatus,
        quotedCostInr: nextCost,
        deliveryDate: nextDelivery,
        approvedAt:
          nextDbStatus === 'approved' && !baseRecord.approvedAt
            ? new Date().toISOString()
            : baseRecord.approvedAt,
        enquiryStage: nextEnquiryStage,
        quotationStage: requestedStage,
        quotationValidUntil: nextValidUntil,
        quotationDescription: nextDescription,
        details: mergedDetails,
      },
      {
        referenceId: baseRecord.referenceId,
        name: baseRecord.name,
        email: baseRecord.email,
        phone: baseRecord.phone,
        service: baseRecord.service,
        message: baseRecord.message,
        submittedAt: baseRecord.submittedAt,
      },
    );

    let emailSent = false;
    if (body.sendEmail === true && nextCost && nextDelivery) {
      const dispatch = await sendLifecycleEmail({
        to: baseRecord.email,
        subject: `Draftline Quotation Update · ${refId}`,
        heading: `Quotation ${refId} Updated (${requestedStage})`,
        bodyLines: [
          `Hello ${baseRecord.name},`,
          `Your quotation for ${baseRecord.service} has been updated.`,
          `Amount: ₹${nextCost.toLocaleString('en-IN')}`,
          `Scheduled Delivery: ${nextDelivery}`,
          nextValidUntil ? `Valid Until: ${nextValidUntil}` : '',
          nextDescription ? `Notes: ${nextDescription}` : '',
          baseRecord.razorpayPaymentLinkUrl
            ? `Direct Razorpay Payment Link: ${baseRecord.razorpayPaymentLinkUrl}`
            : `Please sign in to your Draftline Customer Portal to view details and proceed.`,
        ].filter(Boolean),
        referenceId: refId,
        costInr: nextCost,
        deliveryDate: nextDelivery,
      });
      emailSent = dispatch.sent;
    }

    await recordNotification({
      type: 'quotation_updated',
      title: `Quotation Updated · ${refId}`,
      message: `Quotation ${refId} moved to ${requestedStage}${nextCost ? ` (₹${nextCost.toLocaleString('en-IN')})` : ''}.`,
      referenceId: refId,
      customerEmail: baseRecord.email,
      channel: body.sendEmail === true ? 'email' : 'system',
      emailSent,
    });

    res.json({
      ok: true,
      quotation: updatedLocal ? mapLocalRowToFullEnquiry(updatedLocal) : baseRecord,
      emailSent,
    });
  });

  app.post('/api/admin/quotations/:ref/payment-link', async (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;

    const rzpCfg = getRazorpayConfig();
    if (!rzpCfg) {
      res.status(400).json({
        ok: false,
        error: 'Razorpay credentials are not configured on the server.',
      });
      return;
    }

    const refId = String(req.params.ref || '').trim().toUpperCase();
    const adminPasscode = adminSessionCredentials.get(claims.jti) || '';
    const { enquiries } = await fetchAllAdminEnquiries(adminPasscode);
    const target = enquiries.find((item) => item.referenceId.toUpperCase() === refId);
    if (!target) {
      res.status(404).json({ ok: false, error: 'Quotation not found.' });
      return;
    }
    if (!target.quotedCostInr || target.quotedCostInr <= 0) {
      res.status(400).json({
        ok: false,
        error: 'Set a valid quotation amount before generating a Razorpay payment link.',
      });
      return;
    }
    if (target.quotationStatus === 'paid') {
      res.status(409).json({ ok: false, error: 'This quotation is already paid.' });
      return;
    }

    try {
      const link = await createRazorpayStandalonePaymentLink({
        config: rzpCfg,
        amountPaise: target.quotedCostInr * 100,
        description: `Draftline · ${target.service} (${target.referenceId})`,
        customerName: target.name,
        email: target.email,
        phone: target.phone,
        referenceId: target.referenceId,
      });

      const mergedDetails = {
        ...(target.details ?? {}),
        quotationStage: 'Awaiting Payment',
        enquiryStage: 'Quotation Sent',
        razorpayPaymentLinkId: link.linkId,
        razorpayPaymentLinkUrl: link.shortUrl,
      };

      const sb = getSupabaseConnection();
      if (sb?.hasServiceRole) {
        try {
          await sb.client
            .from('enquiries')
            .update({
              quotation_status: 'approved',
              is_quotation_request: true,
              approved_at: target.approvedAt || new Date().toISOString(),
              details: mergedDetails,
            })
            .eq('reference_id', refId);
        } catch {
          // Fallback to local
        }
      }

      upsertLocalEnquiryPatch(
        refId,
        {
          isQuotationRequest: true,
          quotationStatus: 'approved',
          approvedAt: target.approvedAt || new Date().toISOString(),
          quotationStage: 'Awaiting Payment',
          enquiryStage: 'Quotation Sent',
          razorpayPaymentLinkId: link.linkId,
          razorpayPaymentLinkUrl: link.shortUrl,
          details: mergedDetails,
        },
        {
          referenceId: target.referenceId,
          name: target.name,
          email: target.email,
          phone: target.phone,
          service: target.service,
          message: target.message,
          submittedAt: target.submittedAt,
        },
      );

      res.json({
        ok: true,
        paymentLink: {
          linkId: link.linkId,
          shortUrl: link.shortUrl,
          qrImageUrl: link.qrImageUrl,
          mode: rzpCfg.mode,
        },
      });
    } catch (err) {
      res.status(502).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to create Razorpay payment link.',
      });
    }
  });

  app.post('/api/admin/quotations/:ref/verify-payment', async (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;

    const rzpCfg = getRazorpayConfig();
    if (!rzpCfg) {
      res.status(400).json({ ok: false, error: 'Razorpay is not configured on the server.' });
      return;
    }

    const refId = String(req.params.ref || '').trim().toUpperCase();
    const adminPasscode = adminSessionCredentials.get(claims.jti) || '';
    const { enquiries } = await fetchAllAdminEnquiries(adminPasscode);
    const target = enquiries.find((item) => item.referenceId.toUpperCase() === refId);
    if (!target) {
      res.status(404).json({ ok: false, error: 'Quotation not found.' });
      return;
    }
    if (target.quotationStatus === 'paid') {
      res.json({ ok: true, paid: true, quotation: target });
      return;
    }
    if (!target.razorpayPaymentLinkId || !target.quotedCostInr) {
      res.status(400).json({
        ok: false,
        error: 'Generate a Razorpay payment link before verifying payment status.',
      });
      return;
    }

    const check = await checkRazorpayQrOrLinkPayment({
      config: rzpCfg,
      pending: {
        qrId: target.razorpayPaymentLinkId,
        qrType: 'payment_link',
        kind: 'quotation',
        amountPaise: target.quotedCostInr * 100,
        feeInr: target.quotedCostInr,
        referenceId: target.referenceId,
        email: target.email,
        phone: target.phone,
        service: target.service,
        imageUrl: target.razorpayPaymentLinkUrl || '',
        createdAt: Date.now(),
      },
    });

    if (!check.paid) {
      res.json({ ok: true, paid: false, message: 'Payment has not been completed on Razorpay yet.' });
      return;
    }

    const paidAt = new Date().toISOString();
    const mergedDetails = {
      ...(target.details ?? {}),
      razorpayPaymentId: check.paymentId,
      razorpayMethod: check.method || 'razorpay_link',
      quotationStage: 'Paid',
      enquiryStage: 'Converted',
      orderStatus: 'confirmed',
    };

    const sb = getSupabaseConnection();
    if (sb?.hasServiceRole) {
      try {
        await sb.client
          .from('enquiries')
          .update({
            quotation_status: 'paid',
            fee_inr: target.quotedCostInr,
            payment_method: 'Razorpay',
            paid_at: paidAt,
            details: mergedDetails,
          })
          .eq('reference_id', refId);
      } catch {
        // Fallback to local
      }
    }

    const dispatch = await sendConfirmationEmail({
      to: target.email,
      name: target.name,
      referenceId: target.referenceId,
      service: target.service,
      costInr: target.quotedCostInr,
      deliveryDate: target.deliveryDate || 'To be confirmed',
      paymentMethod: `Razorpay (${check.method || 'Payment Link'})`,
    });

    const updatedLocal = upsertLocalEnquiryPatch(refId, {
      quotationStatus: 'paid',
      feeInr: target.quotedCostInr,
      paymentMethod: 'Razorpay',
      paidAt,
      confirmationEmailSent: true,
      confirmationEmailSentAt: new Date().toISOString(),
      quotationStage: 'Paid',
      enquiryStage: 'Converted',
      details: mergedDetails,
    });

    await recordNotification({
      type: 'payment_confirmed',
      title: `Payment Verified · ${refId}`,
      message: `Razorpay verified ₹${target.quotedCostInr.toLocaleString('en-IN')} from ${target.name} via payment link.`,
      referenceId: refId,
      customerEmail: target.email,
      channel: 'razorpay',
      emailSent: dispatch.sent,
    });

    res.json({
      ok: true,
      paid: true,
      quotation: updatedLocal ? mapLocalRowToFullEnquiry(updatedLocal) : target,
      emailSent: dispatch.sent,
    });
  });

  app.post('/api/webhooks/razorpay', async (req: Request, res: Response) => {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
    if (!webhookSecret) {
      res.status(503).json({ ok: false, error: 'Razorpay webhook secret not configured.' });
      return;
    }

    const signature = String(req.headers['x-razorpay-signature'] || '').trim();
    const rawBuf = (req as Request & { rawBody?: Buffer }).rawBody;
    if (!signature || !rawBuf) {
      res.status(400).json({ ok: false, error: 'Missing webhook signature or payload.' });
      return;
    }

    const expectedHex = crypto.createHmac('sha256', webhookSecret).update(rawBuf).digest('hex');
    const sigBuf = Buffer.from(signature, 'utf8');
    const expectedBuf = Buffer.from(expectedHex, 'utf8');
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      res.status(401).json({ ok: false, error: 'Invalid webhook signature.' });
      return;
    }

    const event = (req.body ?? {}) as {
      event?: string;
      payload?: {
        payment?: { entity?: Record<string, unknown> };
        payment_link?: { entity?: Record<string, unknown> };
      };
    };

    const paymentEntity = event.payload?.payment?.entity;
    const linkEntity = event.payload?.payment_link?.entity;
    const notes =
      (linkEntity?.notes as Record<string, unknown> | undefined) ||
      (paymentEntity?.notes as Record<string, unknown> | undefined) ||
      {};
    const rawRef =
      typeof notes.referenceId === 'string'
        ? notes.referenceId.trim().toUpperCase()
        : typeof linkEntity?.reference_id === 'string'
          ? linkEntity.reference_id.trim().toUpperCase()
          : '';

    if (
      rawRef &&
      (event.event === 'payment.captured' || event.event === 'payment_link.paid')
    ) {
      const localMatch = readLocalEnquiries().find(
        (r) => typeof r.referenceId === 'string' && r.referenceId.toUpperCase() === rawRef,
      );
      if (localMatch && localMatch.quotationStatus !== 'paid') {
        const amountPaise =
          typeof paymentEntity?.amount === 'number'
            ? paymentEntity.amount
            : typeof linkEntity?.amount_paid === 'number'
              ? linkEntity.amount_paid
              : 0;
        const expectedCost = parseOptionalInt(localMatch.quotedCostInr) ?? 0;
        if (expectedCost > 0 && amountPaise === expectedCost * 100) {
          const paidAt = new Date().toISOString();
          const rzpPayId =
            typeof paymentEntity?.id === 'string' ? paymentEntity.id : undefined;
          const rzpMethod =
            typeof paymentEntity?.method === 'string' ? paymentEntity.method : 'razorpay';

          const sb = getSupabaseConnection();
          if (sb?.hasServiceRole) {
            await sb.client
              .from('enquiries')
              .update({
                quotation_status: 'paid',
                fee_inr: expectedCost,
                payment_method: 'Razorpay',
                paid_at: paidAt,
              })
              .eq('reference_id', rawRef);
          }

          upsertLocalEnquiryPatch(rawRef, {
            quotationStatus: 'paid',
            quotationStage: 'Paid',
            enquiryStage: 'Converted',
            feeInr: expectedCost,
            paymentMethod: 'Razorpay',
            paidAt,
            razorpayPaymentId: rzpPayId,
            razorpayMethod: rzpMethod,
            confirmationEmailSent: true,
          });

          const emailDispatch = await sendConfirmationEmail({
            to: String(localMatch.email || ''),
            name: String(localMatch.name || 'Customer'),
            referenceId: rawRef,
            service: String(localMatch.service || 'Draftline Service'),
            costInr: expectedCost,
            deliveryDate: String(localMatch.deliveryDate || 'To be confirmed'),
            paymentMethod: `Razorpay (${rzpMethod})`,
          });

          await recordNotification({
            type: 'payment_confirmed',
            title: `Webhook Payment Captured · ${rawRef}`,
            message: `Razorpay webhook verified ₹${expectedCost.toLocaleString('en-IN')} payment for ${rawRef}.`,
            referenceId: rawRef,
            customerEmail: String(localMatch.email || ''),
            channel: 'razorpay',
            emailSent: emailDispatch.sent,
          });
        }
      }
    }

    res.json({ ok: true, received: true });
  });

  app.get('/api/admin/customers', async (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;

    const adminPasscode = adminSessionCredentials.get(claims.jti) || '';
    const [{ enquiries }, { logins }, projects] = await Promise.all([
      fetchAllAdminEnquiries(adminPasscode),
      fetchAllAdminLogins(adminPasscode),
      fetchAllAdminProjects(),
    ]);
    const statusOverrides = readCustomerStatusOverrides();

    interface CustomerBucket {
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
      enquiries: AdminEnquiryRecord[];
      projects: ProjectRecord[];
      journey: {
        registeredAt: string | null;
        enquirySubmittedAt: string | null;
        quotationCreatedAt: string | null;
        quotationSentAt: string | null;
        paymentCompletedAt: string | null;
        projectStartedAt: string | null;
        projectCompletedAt: string | null;
      };
      timeline: Array<{ id: string; timestamp: string; title: string; detail: string; kind: string }>;
    }

    const buckets = new Map<string, CustomerBucket>();

    const ensureBucket = (emailRaw: string, phoneRaw: string, nameRaw: string, ts: string) => {
      const email = emailRaw.trim().toLowerCase();
      const phone = phoneRaw.trim();
      const key = email || phone || nameRaw.toLowerCase();
      let bucket = buckets.get(key);
      if (!bucket) {
        const hash = crypto.createHash('sha1').update(key).digest('hex').slice(0, 6).toUpperCase();
        bucket = {
          key,
          customerId: `CUS-${hash}`,
          name: nameRaw || 'Customer',
          email: emailRaw.trim(),
          phone,
          city: '',
          organizationName: '',
          qualification: '',
          registrationDate: ts,
          lastActivityAt: ts,
          enquiryCount: 0,
          quotationCount: 0,
          paidCount: 0,
          totalSpentInr: 0,
          paymentStatus: 'No Payments',
          accountStatus: statusOverrides[key] || 'Active',
          enquiries: [],
          projects: [],
          journey: {
            registeredAt: null,
            enquirySubmittedAt: null,
            quotationCreatedAt: null,
            quotationSentAt: null,
            paymentCompletedAt: null,
            projectStartedAt: null,
            projectCompletedAt: null,
          },
          timeline: [],
        };
        buckets.set(key, bucket);
      }
      if (Date.parse(ts) < Date.parse(bucket.registrationDate)) {
        bucket.registrationDate = ts;
      }
      if (Date.parse(ts) > Date.parse(bucket.lastActivityAt)) {
        bucket.lastActivityAt = ts;
      }
      return bucket;
    };

    for (const login of logins) {
      const b = ensureBucket(login.email, login.phone, login.name, login.loggedInAt);
      if (!b.journey.registeredAt || Date.parse(login.loggedInAt) < Date.parse(b.journey.registeredAt)) {
        b.journey.registeredAt = login.loggedInAt;
      }
      b.timeline.push({
        id: login.loginId,
        timestamp: login.loggedInAt,
        title: 'Customer Portal Sign-In',
        detail: `Session ${login.loginId} recorded`,
        kind: 'registration',
      });
    }

    for (const enq of enquiries) {
      const b = ensureBucket(enq.email, enq.phone, enq.name, enq.submittedAt);
      if (!b.city && enq.city) b.city = enq.city;
      if (!b.organizationName && enq.organizationName) b.organizationName = enq.organizationName;
      if (!b.qualification && enq.qualification) b.qualification = enq.qualification;
      b.enquiryCount += 1;
      b.enquiries.push(enq);

      if (!b.journey.enquirySubmittedAt || Date.parse(enq.submittedAt) < Date.parse(b.journey.enquirySubmittedAt)) {
        b.journey.enquirySubmittedAt = enq.submittedAt;
      }
      b.timeline.push({
        id: `ENQ-${enq.referenceId}`,
        timestamp: enq.submittedAt,
        title: `Enquiry Submitted · ${enq.referenceId}`,
        detail: `${enq.service}${enq.projectType ? ` (${enq.projectType})` : ''}`,
        kind: 'enquiry',
      });

      if (isQuotationCandidateRecord(enq)) {
        b.quotationCount += 1;
        if (!b.journey.quotationCreatedAt) b.journey.quotationCreatedAt = enq.submittedAt;
        if (enq.approvedAt) {
          if (!b.journey.quotationSentAt) b.journey.quotationSentAt = enq.approvedAt;
          b.timeline.push({
            id: `QTN-${enq.referenceId}`,
            timestamp: enq.approvedAt,
            title: `Quotation Sent · ${enq.referenceId}`,
            detail: enq.quotedCostInr ? `₹${enq.quotedCostInr.toLocaleString('en-IN')}` : 'Approved',
            kind: 'quotation',
          });
        }
      }

      if (enq.feeInr && enq.feeInr > 0 && (enq.paidAt || enq.paymentMethod || enq.quotationStatus === 'paid')) {
        b.paidCount += 1;
        b.totalSpentInr += enq.feeInr;
        const paidTs = enq.paidAt || enq.submittedAt;
        if (!b.journey.paymentCompletedAt) b.journey.paymentCompletedAt = paidTs;
        b.timeline.push({
          id: `PAY-${enq.referenceId}`,
          timestamp: paidTs,
          title: `Payment Completed · ${enq.referenceId}`,
          detail: `₹${enq.feeInr.toLocaleString('en-IN')} (${enq.paymentMethod || 'Confirmed'})`,
          kind: 'payment',
        });
      }
    }

    for (const proj of projects) {
      const b = ensureBucket(proj.customerEmail, proj.customerPhone, proj.customerName, proj.createdAt);
      b.projects.push(proj);
      if (!b.journey.projectStartedAt) b.journey.projectStartedAt = proj.createdAt;
      if (proj.status === 'Completed' || proj.status === 'Delivered') {
        b.journey.projectCompletedAt = proj.updatedAt;
      }
      b.timeline.push({
        id: `PRJ-${proj.projectRef}`,
        timestamp: proj.updatedAt,
        title: `Project ${proj.status} · ${proj.projectRef}`,
        detail: `${proj.title} (${proj.progressPercent}%)`,
        kind: 'project',
      });
    }

    const customers = Array.from(buckets.values()).map((b) => {
      const hasPendingQuotation = b.enquiries.some(
        (e) => e.quotationStatus === 'approved' || e.quotationStatus === 'pending',
      );
      b.paymentStatus =
        b.paidCount > 0 ? 'Paid' : hasPendingQuotation ? 'Pending' : 'No Payments';
      b.timeline.sort((a, z) => Date.parse(z.timestamp) - Date.parse(a.timestamp));
      return b;
    });

    customers.sort((a, z) => Date.parse(z.lastActivityAt) - Date.parse(a.lastActivityAt));
    res.json({ ok: true, customers });
  });

  app.patch('/api/admin/customers/:key/status', (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;

    const rawKey = decodeURIComponent(String(req.params.key || '')).trim().toLowerCase();
    const status = (req.body as { accountStatus?: unknown })?.accountStatus;
    if (!rawKey || (status !== 'Active' && status !== 'Suspended')) {
      res.status(400).json({ ok: false, error: 'Valid customer key and Active/Suspended status required.' });
      return;
    }
    setCustomerStatusOverride(rawKey, status);
    res.json({ ok: true, key: rawKey, accountStatus: status });
  });

  app.get('/api/admin/payments', async (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;

    const adminPasscode = adminSessionCredentials.get(claims.jti) || '';
    const { enquiries } = await fetchAllAdminEnquiries(adminPasscode);
    const payments = enquiries
      .filter(
        (item) =>
          (typeof item.feeInr === 'number' && item.feeInr > 0) ||
          item.quotationStatus === 'paid',
      )
      .map((item) => ({
        referenceId: item.referenceId,
        customerName: item.name,
        customerEmail: item.email,
        customerPhone: item.phone,
        service: item.service,
        amountInr: item.feeInr ?? item.quotedCostInr ?? 0,
        paymentMethod: item.paymentMethod || 'Razorpay',
        razorpayOrderId:
          typeof item.details?.razorpayOrderId === 'string' ? item.details.razorpayOrderId : null,
        razorpayPaymentId:
          typeof item.details?.razorpayPaymentId === 'string' ? item.details.razorpayPaymentId : null,
        status: 'Verified',
        paidAt: item.paidAt || item.submittedAt,
        confirmationEmailSent: item.confirmationEmailSent,
      }));
    res.json({ ok: true, payments });
  });

  app.get('/api/admin/projects', async (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;

    const projects = await fetchAllAdminProjects();
    res.json({ ok: true, projects });
  });

  app.post('/api/admin/projects', async (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;

    const body = (req.body ?? {}) as Record<string, unknown>;
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : '';
    const customerEmail = typeof body.customerEmail === 'string' ? body.customerEmail.trim() : '';
    const customerPhone = typeof body.customerPhone === 'string' ? body.customerPhone.trim() : '';
    const service = typeof body.service === 'string' ? body.service.trim() : PROJECT_SERVICE;
    const enquiryReferenceId =
      typeof body.enquiryReferenceId === 'string' && body.enquiryReferenceId.trim()
        ? body.enquiryReferenceId.trim().toUpperCase()
        : null;
    const startDate =
      typeof body.startDate === 'string' && isValidCalendarDate(body.startDate.trim())
        ? body.startDate.trim()
        : new Date().toISOString().slice(0, 10);
    const expectedCompletionDate =
      typeof body.expectedCompletionDate === 'string' &&
      isValidCalendarDate(body.expectedCompletionDate.trim())
        ? body.expectedCompletionDate.trim()
        : startDate;
    const assignedTo =
      typeof body.assignedTo === 'string' && body.assignedTo.trim()
        ? body.assignedTo.trim()
        : claims.adminName || 'Draftline Engineering';
    const status = ALLOWED_PROJECT_STATUSES.has(body.status as ProjectStatus)
      ? (body.status as ProjectStatus)
      : 'Planning';
    const progressPercent = Number.isFinite(Number(body.progressPercent))
      ? Math.max(0, Math.min(100, Math.round(Number(body.progressPercent))))
      : status === 'Completed' || status === 'Delivered'
        ? 100
        : status === 'Testing'
          ? 80
          : status === 'In Progress' || status === 'Development'
            ? 45
            : 15;

    if (title.length < 3 || customerName.length < 2 || !isValidEmail(customerEmail)) {
      res.status(400).json({
        ok: false,
        error: 'Project title, customer name, and valid customer email are required.',
      });
      return;
    }

    const nowIso = new Date().toISOString();
    const projectRef = `PRJ-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const project: ProjectRecord = {
      projectRef,
      enquiryReferenceId,
      customerName,
      customerEmail,
      customerPhone,
      service,
      title,
      startDate,
      expectedCompletionDate,
      assignedTo,
      status,
      progressPercent,
      updates: [
        {
          id: `UPD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
          message: `Project initialized under ${status} (${assignedTo}).`,
          status,
          author: claims.adminName || 'Super Admin',
          customerVisible: true,
          createdAt: nowIso,
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await upsertProjectRecord(project);
    await recordNotification({
      type: 'project_progress',
      title: `Project Started · ${projectRef}`,
      message: `${title} assigned to ${assignedTo} for ${customerName}.`,
      referenceId: enquiryReferenceId || projectRef,
      customerEmail,
      channel: 'system',
    });

    res.status(201).json({ ok: true, project });
  });

  app.patch('/api/admin/projects/:ref', async (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;

    const projectRef = String(req.params.ref || '').trim().toUpperCase();
    const projects = await fetchAllAdminProjects();
    const existing = projects.find((p) => p.projectRef.toUpperCase() === projectRef);
    if (!existing) {
      res.status(404).json({ ok: false, error: 'Project not found.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const nextStatus = ALLOWED_PROJECT_STATUSES.has(body.status as ProjectStatus)
      ? (body.status as ProjectStatus)
      : existing.status;
    const nextProgress =
      body.progressPercent !== undefined
        ? Math.max(0, Math.min(100, Math.round(Number(body.progressPercent))))
        : nextStatus === 'Completed' || nextStatus === 'Delivered'
          ? 100
          : existing.progressPercent;

    const updated: ProjectRecord = {
      ...existing,
      title: typeof body.title === 'string' && body.title.trim() ? body.title.trim() : existing.title,
      assignedTo:
        typeof body.assignedTo === 'string' && body.assignedTo.trim()
          ? body.assignedTo.trim()
          : existing.assignedTo,
      expectedCompletionDate:
        typeof body.expectedCompletionDate === 'string' &&
        isValidCalendarDate(body.expectedCompletionDate.trim())
          ? body.expectedCompletionDate.trim()
          : existing.expectedCompletionDate,
      status: nextStatus,
      progressPercent: Number.isFinite(nextProgress) ? nextProgress : existing.progressPercent,
      updatedAt: new Date().toISOString(),
    };

    await upsertProjectRecord(updated);
    res.json({ ok: true, project: updated });
  });

  app.post('/api/admin/projects/:ref/updates', async (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;

    const projectRef = String(req.params.ref || '').trim().toUpperCase();
    const projects = await fetchAllAdminProjects();
    const existing = projects.find((p) => p.projectRef.toUpperCase() === projectRef);
    if (!existing) {
      res.status(404).json({ ok: false, error: 'Project not found.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const status = ALLOWED_PROJECT_STATUSES.has(body.status as ProjectStatus)
      ? (body.status as ProjectStatus)
      : existing.status;
    const progressPercent =
      body.progressPercent !== undefined
        ? Math.max(0, Math.min(100, Math.round(Number(body.progressPercent))))
        : status === 'Completed' || status === 'Delivered'
          ? 100
          : existing.progressPercent;
    const customerVisible = body.customerVisible !== false;
    const sendEmail = body.sendEmail === true;

    if (message.length < 3) {
      res.status(400).json({ ok: false, error: 'Update note must be at least 3 characters.' });
      return;
    }

    const nowIso = new Date().toISOString();
    const entry: ProjectUpdateEntry = {
      id: `UPD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      message,
      status,
      author: claims.adminName || 'Super Admin',
      customerVisible,
      createdAt: nowIso,
    };

    const updated: ProjectRecord = {
      ...existing,
      status,
      progressPercent,
      updates: [entry, ...existing.updates],
      updatedAt: nowIso,
    };

    await upsertProjectRecord(updated);

    let emailSent = false;
    if (sendEmail && existing.customerEmail) {
      const isCompleted = status === 'Completed' || status === 'Delivered';
      const dispatch = await sendLifecycleEmail({
        to: existing.customerEmail,
        subject: isCompleted
          ? `Draftline Project Completed · ${existing.title}`
          : `Draftline Project Update · ${existing.title}`,
        heading: isCompleted
          ? `Project ${status}: ${existing.title}`
          : `Progress Update (${progressPercent}%)`,
        bodyLines: [
          `Hello ${existing.customerName},`,
          `Status: ${status} (${progressPercent}% complete)`,
          `Update Note: ${message}`,
          `Expected Completion: ${existing.expectedCompletionDate}`,
          existing.enquiryReferenceId
            ? `Track anytime on Draftline using Reference ID ${existing.enquiryReferenceId}.`
            : '',
        ].filter(Boolean),
        referenceId: existing.enquiryReferenceId || existing.projectRef,
        deliveryDate: existing.expectedCompletionDate,
      });
      emailSent = dispatch.sent;
    }

    await recordNotification({
      type:
        status === 'Completed' || status === 'Delivered'
          ? 'project_completed'
          : 'project_progress',
      title: `${status} · ${existing.projectRef}`,
      message: `${existing.title}: ${message}`,
      referenceId: existing.enquiryReferenceId || existing.projectRef,
      customerEmail: existing.customerEmail,
      channel: sendEmail ? 'email' : 'system',
      emailSent,
    });

    res.json({ ok: true, project: updated, emailSent });
  });

  app.delete('/api/admin/projects/:ref', async (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;

    const projectRef = String(req.params.ref || '').trim().toUpperCase();
    const deleted = await deleteProjectRecord(projectRef);
    if (!deleted) {
      res.status(404).json({ ok: false, error: 'Project not found.' });
      return;
    }
    res.json({ ok: true, projectRef });
  });

  app.get('/api/admin/notifications', async (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;

    const notifications = await fetchAllNotifications();
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    res.json({ ok: true, notifications, unreadCount });
  });

  app.post('/api/admin/notifications/read', async (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;

    const id = typeof (req.body as { id?: unknown })?.id === 'string'
      ? String((req.body as { id?: string }).id).trim()
      : undefined;
    await markNotificationsRead(id);
    const notifications = await fetchAllNotifications();
    res.json({
      ok: true,
      unreadCount: notifications.filter((n) => !n.isRead).length,
    });
  });

  app.get('/api/admin/team', async (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;

    const members = await fetchAllTeamMembers();
    res.json({
      ok: true,
      members: members.map(({ passcodeHash: _ph, ...safe }) => safe),
    });
  });

  app.post('/api/admin/team', async (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;
    if ((claims.adminRole || 'Super Admin') !== 'Super Admin') {
      res.status(403).json({ ok: false, error: 'Only Super Admin can manage team members.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const role = ALLOWED_ADMIN_ROLES.has(body.role as AdminRole)
      ? (body.role as AdminRole)
      : 'Operations Manager';
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';

    if (name.length < 2 || !isValidEmail(email)) {
      res.status(400).json({ ok: false, error: 'Valid name and email are required.' });
      return;
    }
    if (passcode && (passcode.length < 8 || passcode.length > 128)) {
      res.status(400).json({ ok: false, error: 'Passcode must be 8–128 characters if provided.' });
      return;
    }

    const existing = await fetchAllTeamMembers();
    if (existing.some((m) => m.email.toLowerCase() === email)) {
      res.status(409).json({ ok: false, error: 'A team member with this email already exists.' });
      return;
    }

    const member: TeamMemberRecord = {
      id: `TM-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      name,
      email,
      role,
      status: 'active',
      ...(passcode ? { passcodeHash: hashAdminPasscode(passcode) } : {}),
      createdAt: new Date().toISOString(),
      lastActiveAt: null,
    };

    const next = [...existing, member];
    saveTeamMembers(next);

    const sb = getSupabaseConnection();
    if (sb?.hasServiceRole) {
      try {
        await sb.client.from('admin_team_members').upsert({
          id: member.id,
          name: member.name,
          email: member.email,
          role: member.role,
          status: member.status,
          passcode_hash: member.passcodeHash || null,
          created_at: member.createdAt,
        });
      } catch {
        // Fallback saved locally
      }
    }

    const { passcodeHash: _ph, ...safeMember } = member;
    res.status(201).json({ ok: true, member: safeMember });
  });

  app.patch('/api/admin/team/:id', async (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;
    if ((claims.adminRole || 'Super Admin') !== 'Super Admin') {
      res.status(403).json({ ok: false, error: 'Only Super Admin can update team permissions.' });
      return;
    }

    const memberId = String(req.params.id || '').trim().toUpperCase();
    if (memberId === 'TM-PRIMARY') {
      res.status(400).json({ ok: false, error: 'Primary Super Admin role cannot be modified here.' });
      return;
    }
    const existing = await fetchAllTeamMembers();
    const target = existing.find((m) => m.id.toUpperCase() === memberId);
    if (!target) {
      res.status(404).json({ ok: false, error: 'Team member not found.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const updated: TeamMemberRecord = {
      ...target,
      name: typeof body.name === 'string' && body.name.trim() ? body.name.trim() : target.name,
      role: ALLOWED_ADMIN_ROLES.has(body.role as AdminRole)
        ? (body.role as AdminRole)
        : target.role,
      status: body.status === 'inactive' || body.status === 'active' ? body.status : target.status,
    };

    saveTeamMembers(existing.map((m) => (m.id.toUpperCase() === memberId ? updated : m)));
    const sb = getSupabaseConnection();
    if (sb?.hasServiceRole) {
      try {
        await sb.client
          .from('admin_team_members')
          .update({ name: updated.name, role: updated.role, status: updated.status })
          .eq('id', updated.id);
      } catch {
        // Ignore if table not migrated
      }
    }
    const { passcodeHash: _ph, ...safe } = updated;
    res.json({ ok: true, member: safe });
  });

  app.delete('/api/admin/team/:id', async (req: Request, res: Response) => {
    const claims = requireAdminToken(req, res);
    if (!claims) return;
    if ((claims.adminRole || 'Super Admin') !== 'Super Admin') {
      res.status(403).json({ ok: false, error: 'Only Super Admin can remove team members.' });
      return;
    }

    const memberId = String(req.params.id || '').trim().toUpperCase();
    if (memberId === 'TM-PRIMARY') {
      res.status(400).json({ ok: false, error: 'Primary Super Admin cannot be removed.' });
      return;
    }
    const existing = await fetchAllTeamMembers();
    const next = existing.filter((m) => m.id.toUpperCase() !== memberId);
    if (next.length === existing.length) {
      res.status(404).json({ ok: false, error: 'Team member not found.' });
      return;
    }
    saveTeamMembers(next);
    const sb = getSupabaseConnection();
    if (sb?.hasServiceRole) {
      try {
        await sb.client.from('admin_team_members').delete().eq('id', memberId);
      } catch {
        // Ignore
      }
    }
    res.json({ ok: true, id: memberId });
  });

  app.get('/api/slots', async (req: Request, res: Response) => {
    const date = typeof req.query.date === 'string' ? req.query.date.trim() : '';
    if (!isValidCalendarDate(date)) {
      res.status(400).json({ ok: false, error: 'Invalid date format. Use YYYY-MM-DD.' });
      return;
    }
    try {
      const bookedSlots = await fetchBookedSlotsWithSupabase(date);
      res.json({ ok: true, date, bookedSlots });
    } catch (err) {
      console.error('Failed to read booked slots:', err);
      res.status(500).json({ ok: false, error: 'Unable to load slot availability.' });
    }
  });

  app.get('/api/orders/track', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(`track:${clientIp}`)) {
      res.status(429).json({
        ok: false,
        error: 'Too many tracking requests. Please wait a few minutes.',
      });
      return;
    }

    const rawRef = typeof req.query.ref === 'string' ? req.query.ref.trim().toUpperCase() : '';
    if (!/^[A-Z]{3,4}-[A-F0-9]{6}$/.test(rawRef)) {
      res.status(400).json({ ok: false, error: 'Invalid order reference ID.' });
      return;
    }

    try {
      const [matched, projects] = await Promise.all([
        findOrderForTracking(rawRef),
        fetchAllAdminProjects(),
      ]);
      const linkedProject = projects.find(
        (p) =>
          p.projectRef.toUpperCase() === rawRef ||
          (p.enquiryReferenceId && p.enquiryReferenceId.toUpperCase() === rawRef),
      );
      if (!matched && !linkedProject) {
        res.status(404).json({ ok: false, error: 'Order not found.' });
        return;
      }

      const isQuotationOrder =
        (matched && matched.quotationStatus !== 'none') || rawRef.startsWith('QTN-');

      let stages: string[];
      let statusStep: number;

      if (linkedProject) {
        stages = ['Planning', 'In Progress', 'Testing', 'Completed'];
        statusStep =
          linkedProject.status === 'Completed' || linkedProject.status === 'Delivered'
            ? 3
            : linkedProject.status === 'Testing'
              ? 2
              : linkedProject.status === 'In Progress' || linkedProject.status === 'Development'
                ? 1
                : 0;
      } else if (isQuotationOrder && matched) {
        if (matched.quotationStatus === 'rejected') {
          stages = ['Quotation Requested', 'Request Closed'];
          statusStep = 1;
        } else {
          stages = [
            'Quotation Requested',
            'Approved & Priced',
            'Payment Confirmed',
            'Delivery Scheduled',
          ];
          if (matched.quotationStatus === 'paid') {
            const paidAnchor = matched.paidAt || matched.submittedAt;
            const paidHours = Math.max(
              0,
              (Date.now() - Date.parse(paidAnchor)) / (1000 * 60 * 60),
            );
            statusStep = paidHours >= 6 ? 3 : 2;
          } else if (matched.quotationStatus === 'approved') {
            statusStep = 1;
          } else {
            statusStep = 0;
          }
        }
      } else if (matched) {
        const elapsedHours = Math.max(
          0,
          (Date.now() - Date.parse(matched.submittedAt)) / (1000 * 60 * 60),
        );
        statusStep =
          elapsedHours >= 48 ? 3 : elapsedHours >= 24 ? 2 : elapsedHours >= 6 ? 1 : 0;
        stages = [
          'Order Confirmed',
          'Components & Setup',
          'Quality Check',
          'Ready for Dispatch',
        ];
      } else {
        stages = ['Planning', 'In Progress', 'Testing', 'Completed'];
        statusStep = 0;
      }

      res.json({
        ok: true,
        order: {
          referenceId: matched?.referenceId || linkedProject?.projectRef || rawRef,
          service: matched?.service || linkedProject?.service || '',
          projectTitle: matched?.projectTitle || linkedProject?.title || '',
          projectLevel: matched?.projectLevel || '',
          projectDomain: matched?.projectDomain || '',
          projectTimeline: matched?.projectTimeline || '',
          quotationStatus: matched?.quotationStatus || 'paid',
          quotedCostInr: matched?.quotedCostInr ?? null,
          deliveryDate: matched?.deliveryDate || linkedProject?.expectedCompletionDate || null,
          feeInr: matched?.feeInr ?? null,
          paidAt: matched?.paidAt ?? null,
          submittedAt: matched?.submittedAt || linkedProject?.createdAt || new Date().toISOString(),
          statusStep,
          stages,
          ...(linkedProject
            ? {
                projectStatus: linkedProject.status,
                progressPercent: linkedProject.progressPercent,
                projectUpdates: linkedProject.updates.filter((u) => u.customerVisible),
              }
            : {}),
        },
      });
    } catch (err) {
      console.error('Failed to track order:', err);
      res.status(500).json({ ok: false, error: 'Unable to load order status.' });
    }
  });

  app.post('/api/contact/razorpay-order', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(`rzp-order:${clientIp}`, 25)) {
      res.status(429).json({
        ok: false,
        error: 'Too many payment attempts from this connection. Please try again in a few minutes.',
      });
      return;
    }

    const rzpCfg = getRazorpayConfig();
    if (!rzpCfg) {
      res.status(503).json({
        ok: false,
        error: 'Razorpay keys are not configured on the server yet.',
      });
      return;
    }

    const body = (req.body ?? {}) as ContactPayload;
    const validation = parseAndValidateContactSubmission(body, { skipPaymentValidation: true });
    if (validation.ok === false) {
      res.status(400).json({
        ok: false,
        error: validation.error,
        fieldErrors: validation.fieldErrors,
      });
      return;
    }

    const data = validation.data;
    if (!data.isPaidOrder || !data.feeInr || data.feeInr <= 0) {
      res.status(400).json({
        ok: false,
        error: 'This enquiry option does not require an online payment.',
      });
      return;
    }

    if (data.isCustomProjectCall) {
      try {
        const booked = await fetchBookedSlotsWithSupabase(data.callDate);
        if (booked.includes(data.callSlot)) {
          res.status(409).json({
            ok: false,
            error: 'That slot was just reserved. Please select another available time slot.',
            fieldErrors: {
              callSlot: 'This time slot is already booked for the selected date.',
            },
          });
          return;
        }
      } catch (slotErr) {
        console.error('Failed to verify slot availability before Razorpay order:', slotErr);
        res.status(500).json({
          ok: false,
          error: 'Could not verify slot availability. Please try again.',
        });
        return;
      }
    }

    cleanExpiredRazorpayOrders();
    const amountPaise = data.feeInr * 100;

    try {
      const order = await createRazorpayOrder({
        config: rzpCfg,
        amountPaise,
        receipt: `dl_${Date.now()}`,
        notes: {
          service: data.service,
          email: data.email.toLowerCase(),
          ...(data.matchedReadyProject ? { projectId: data.matchedReadyProject.id } : {}),
        },
      });

      pendingRazorpayOrders.set(order.id, {
        orderId: order.id,
        kind: 'contact',
        amountPaise,
        feeInr: data.feeInr,
        email: data.email.toLowerCase(),
        phone: data.phone,
        service: data.service,
        createdAt: Date.now(),
      });

      res.json({
        ok: true,
        keyId: rzpCfg.keyId,
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        feeInr: data.feeInr,
        mode: rzpCfg.mode,
      });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Unable to start Razorpay Checkout.';
      res.status(502).json({ ok: false, error: errMsg });
    }
  });

  app.post('/api/contact/razorpay-qr', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(`rzp-qr:${clientIp}`, 25)) {
      res.status(429).json({
        ok: false,
        error: 'Too many QR payment requests from this connection. Please wait a few minutes.',
      });
      return;
    }

    const rzpCfg = getRazorpayConfig();
    if (!rzpCfg) {
      res.status(503).json({
        ok: false,
        error: 'Razorpay keys are not configured on the server yet.',
      });
      return;
    }

    const body = (req.body ?? {}) as ContactPayload;
    const validation = parseAndValidateContactSubmission(body, { skipPaymentValidation: true });
    if (validation.ok === false) {
      res.status(400).json({
        ok: false,
        error: validation.error,
        fieldErrors: validation.fieldErrors,
      });
      return;
    }

    const data = validation.data;
    if (!data.isPaidOrder || !data.feeInr || data.feeInr <= 0) {
      res.status(400).json({
        ok: false,
        error: 'This enquiry option does not require an online payment.',
      });
      return;
    }

    if (data.isCustomProjectCall) {
      try {
        const booked = await fetchBookedSlotsWithSupabase(data.callDate);
        if (booked.includes(data.callSlot)) {
          res.status(409).json({
            ok: false,
            error: 'That slot was just reserved. Please select another available time slot.',
            fieldErrors: {
              callSlot: 'This time slot is already booked for the selected date.',
            },
          });
          return;
        }
      } catch (slotErr) {
        console.error('Failed to verify slot availability before Razorpay QR:', slotErr);
        res.status(500).json({
          ok: false,
          error: 'Could not verify slot availability. Please try again.',
        });
        return;
      }
    }

    cleanExpiredRazorpayOrders();
    const amountPaise = data.feeInr * 100;
    const description = data.isDocumentationOrder
      ? `Draftline Documentation (${data.docType})`
      : data.isFeasibilityReportPaid
        ? 'Draftline Detailed Feasibility Report'
        : data.isReadyMadeOrder && data.matchedReadyProject
          ? `Draftline ${data.matchedReadyProject.title}`
          : `Draftline 1:1 Project Call (${data.callDate})`;

    try {
      const qr = await createRazorpayQrOrLink({
        config: rzpCfg,
        amountPaise,
        description,
        customerName: data.name,
        email: data.email.toLowerCase(),
        phone: data.phone,
        notes: {
          service: data.service,
          email: data.email.toLowerCase(),
          ...(data.matchedReadyProject ? { projectId: data.matchedReadyProject.id } : {}),
        },
      });

      pendingRazorpayQrOrders.set(qr.qrId, {
        qrId: qr.qrId,
        qrType: qr.qrType,
        kind: 'contact',
        amountPaise,
        feeInr: data.feeInr,
        email: data.email.toLowerCase(),
        phone: data.phone,
        service: data.service,
        imageUrl: qr.imageUrl,
        shortUrl: qr.shortUrl,
        createdAt: Date.now(),
      });

      res.json({
        ok: true,
        qrId: qr.qrId,
        qrType: qr.qrType,
        imageUrl: qr.imageUrl,
        ...(qr.shortUrl ? { shortUrl: qr.shortUrl } : {}),
        amountPaise,
        feeInr: data.feeInr,
        mode: rzpCfg.mode,
      });
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Unable to generate payment QR code.';
      res.status(502).json({ ok: false, error: errMsg });
    }
  });

  app.get('/api/payments/razorpay-qr/:qrId/status', async (req: Request, res: Response) => {
    const qrId = String(req.params.qrId || '').trim();
    if (!/^(qr|plink)_[A-Za-z0-9]+$/.test(qrId)) {
      res.status(400).json({ ok: false, error: 'Invalid QR session identifier.' });
      return;
    }

    const rzpCfg = getRazorpayConfig();
    if (!rzpCfg) {
      res.status(503).json({ ok: false, error: 'Razorpay is not configured.' });
      return;
    }

    cleanExpiredRazorpayOrders();
    const pending = pendingRazorpayQrOrders.get(qrId);
    if (!pending) {
      res.status(404).json({ ok: false, error: 'QR session not found or expired.' });
      return;
    }

    if (pending.kind === 'quotation') {
      const authHeader = req.headers.authorization || '';
      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const claims = token ? verifySessionToken(token) : null;
      if (
        !claims ||
        claims.email.trim().toLowerCase() !== pending.email ||
        claims.phone.trim() !== pending.phone
      ) {
        res.status(403).json({ ok: false, error: 'Not authorized to check this QR session.' });
        return;
      }
    } else {
      const qEmail =
        typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
      const qPhone = typeof req.query.phone === 'string' ? req.query.phone.trim() : '';
      if (qEmail !== pending.email || qPhone !== pending.phone) {
        res.status(403).json({ ok: false, error: 'Not authorized to check this QR session.' });
        return;
      }
    }

    try {
      const status = await checkRazorpayQrOrLinkPayment({ config: rzpCfg, pending });
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        ok: true,
        paid: status.paid,
        ...(status.paid ? { paymentId: status.paymentId, method: status.method } : {}),
      });
    } catch {
      res.setHeader('Cache-Control', 'no-store');
      res.json({ ok: true, paid: false });
    }
  });

  app.post('/api/contact', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({
        ok: false,
        error: 'Too many enquiries sent from this connection. Please try again in a few minutes.',
      });
      return;
    }

    const body = (req.body ?? {}) as ContactPayload;
    const rzpCfg = getRazorpayConfig();
    const validation = parseAndValidateContactSubmission(body, {
      skipPaymentValidation: Boolean(rzpCfg),
    });
    if (validation.ok === false) {
      res.status(400).json({
        ok: false,
        error: validation.error,
        fieldErrors: validation.fieldErrors,
      });
      return;
    }

    const {
      name,
      email,
      phone,
      whatsapp,
      city,
      address,
      pincode,
      qualification,
      qualificationStream,
      organizationName,
      service,
      projectType,
      projectDomain,
      projectLevel,
      projectTimeline,
      matchedReadyProject,
      callDate,
      callSlot,
      docType,
      docPurpose,
      docFormat,
      docScope,
      docDeliveryDate,
      sampleOriginalName,
      sampleExt,
      sampleBuffer,
      feasibilityStage,
      feasibilityAudience,
      feasibilityFocus,
      feasibilityTimeline,
      feasibilityDetailedReport,
      ipCategory,
      ipSubOption,
      ipJurisdiction,
      ipTimeline,
      ipDocOriginalName,
      ipDocExt,
      ipDocBuffer,
      webType,
      webNeed,
      webPages,
      webFeatures,
      webOtherFeature,
      webHosting,
      webDesign,
      webReferenceUrl,
      socialNeed,
      socialPlatform,
      socialStatus,
      socialObjective,
      socialDuration,
      generalFocus,
      generalProfile,
      generalContactMode,
      generalTimeline,
      paymentMethod: rawPaymentMethod,
      upiId: rawUpiId,
      message,
      isReadyMadeOrder,
      isCustomProjectSelected,
      isIpSupportOrder,
      isWebDevOrder,
      isSocialOrder,
      requestQuotation,
      isCustomProjectCall,
      isDocumentationOrder,
      isFeasibilityOrder,
      isFeasibilityReportPaid,
      isGeneralOrder,
      isPaidOrder,
      feeInr,
    } = validation.data;

    if (isCustomProjectCall) {
      try {
        const booked = await fetchBookedSlotsWithSupabase(callDate);
        if (booked.includes(callSlot)) {
          res.status(409).json({
            ok: false,
            error: 'That slot was just reserved. Please select another available time slot.',
            fieldErrors: {
              callSlot: 'This time slot is already booked for the selected date.',
            },
          });
          return;
        }
      } catch (slotErr) {
        console.error('Failed to verify slot availability:', slotErr);
        res.status(500).json({
          ok: false,
          error: 'Could not verify slot availability. Please try again.',
        });
        return;
      }
    }

    let paymentMethod = rawPaymentMethod;
    let upiId = rawUpiId;
    let razorpayOrderId = '';
    let razorpayPaymentId = '';
    let razorpayMethod: string | null = null;
    let paidAtIso: string | null = null;

    if (isPaidOrder && rzpCfg) {
      cleanExpiredRazorpayOrders();
      const razorpayQrId =
        typeof body.razorpayQrId === 'string' ? body.razorpayQrId.trim() : '';

      if (razorpayQrId) {
        if (!/^(qr|plink)_[A-Za-z0-9]+$/.test(razorpayQrId)) {
          res.status(400).json({
            ok: false,
            error: 'Invalid Razorpay QR payment reference.',
          });
          return;
        }

        const pendingQr = pendingRazorpayQrOrders.get(razorpayQrId);
        if (
          !pendingQr ||
          pendingQr.kind !== 'contact' ||
          pendingQr.email !== email.toLowerCase() ||
          pendingQr.phone !== phone ||
          pendingQr.service !== service ||
          !feeInr ||
          pendingQr.amountPaise !== feeInr * 100
        ) {
          res.status(400).json({
            ok: false,
            error: 'Payment QR session expired or mismatched. Please generate a fresh QR code.',
          });
          return;
        }

        const qrCheck = await checkRazorpayQrOrLinkPayment({
          config: rzpCfg,
          pending: pendingQr,
        });
        if (!qrCheck.paid) {
          res.status(400).json({
            ok: false,
            error: 'QR payment has not been received yet. Complete payment first, then verify.',
          });
          return;
        }

        pendingRazorpayQrOrders.delete(razorpayQrId);
        razorpayOrderId = razorpayQrId;
        razorpayPaymentId = qrCheck.paymentId;
        paymentMethod = 'Razorpay';
        upiId = '';
        razorpayMethod = qrCheck.method || 'upi';
        paidAtIso = new Date().toISOString();
      } else {
        razorpayOrderId =
          typeof body.razorpayOrderId === 'string' ? body.razorpayOrderId.trim() : '';
        razorpayPaymentId =
          typeof body.razorpayPaymentId === 'string' ? body.razorpayPaymentId.trim() : '';
        const razorpaySignature =
          typeof body.razorpaySignature === 'string' ? body.razorpaySignature.trim() : '';

        if (
          !/^order_[A-Za-z0-9]+$/.test(razorpayOrderId) ||
          !/^pay_[A-Za-z0-9]+$/.test(razorpayPaymentId) ||
          !razorpaySignature
        ) {
          res.status(400).json({
            ok: false,
            error: 'Please complete Razorpay payment before confirming this order.',
          });
          return;
        }

        const pendingOrder = pendingRazorpayOrders.get(razorpayOrderId);
        if (
          !pendingOrder ||
          pendingOrder.kind !== 'contact' ||
          pendingOrder.email !== email.toLowerCase() ||
          pendingOrder.phone !== phone ||
          pendingOrder.service !== service ||
          !feeInr ||
          pendingOrder.amountPaise !== feeInr * 100
        ) {
          res.status(400).json({
            ok: false,
            error: 'Razorpay payment session mismatch or expired. Please try paying again.',
          });
          return;
        }

        const sigValid = verifyRazorpaySignature({
          orderId: razorpayOrderId,
          paymentId: razorpayPaymentId,
          signature: razorpaySignature,
          keySecret: rzpCfg.keySecret,
        });
        if (!sigValid) {
          res.status(400).json({
            ok: false,
            error: 'Razorpay payment signature verification failed.',
          });
          return;
        }

        const paymentCheck = await fetchAndVerifyRazorpayPayment({
          config: rzpCfg,
          paymentId: razorpayPaymentId,
          expectedOrderId: razorpayOrderId,
          expectedAmountPaise: pendingOrder.amountPaise,
        });
        if (paymentCheck.ok === false) {
          res.status(400).json({ ok: false, error: paymentCheck.error });
          return;
        }

        pendingRazorpayOrders.delete(razorpayOrderId);
        paymentMethod = 'Razorpay';
        upiId = '';
        razorpayMethod = paymentCheck.method;
        paidAtIso = new Date().toISOString();
      }
    }

    const referencePrefix = requestQuotation
      ? 'QTN'
      : isCustomProjectCall
        ? 'CALL'
        : isReadyMadeOrder
          ? 'RMP'
          : isDocumentationOrder
            ? 'DOC'
            : isFeasibilityOrder
              ? 'FEA'
              : isIpSupportOrder
                ? 'IPS'
                : isWebDevOrder
                  ? 'WEB'
                  : isSocialOrder
                    ? 'SOC'
                    : 'ENQ';
    const referenceId = `${referencePrefix}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    let sampleStoredAs = '';
    if (isDocumentationOrder && sampleBuffer) {
      try {
        sampleStoredAs = saveUploadedDocument('samples', referenceId, sampleExt, sampleBuffer);
      } catch (fileErr) {
        console.error('Failed to store sample file:', fileErr);
        res.status(500).json({
          ok: false,
          error: 'Unable to store your sample file right now. Please try again.',
        });
        return;
      }
    }

    let ipDocumentStoredAs = '';
    if (isIpSupportOrder && ipDocBuffer) {
      try {
        ipDocumentStoredAs = saveUploadedDocument(
          'ip-documents',
          referenceId,
          ipDocExt,
          ipDocBuffer,
        );
      } catch (fileErr) {
        console.error('Failed to store confidential IP document:', fileErr);
        res.status(500).json({
          ok: false,
          error: 'Unable to store your confidential document right now. Please try again.',
        });
        return;
      }
    }

    const razorpayDetails =
      isPaidOrder && razorpayOrderId
        ? {
            razorpayOrderId,
            razorpayPaymentId,
            ...(razorpayMethod ? { razorpayMethod } : {}),
          }
        : {};

    const record = {
      referenceId,
      name,
      email,
      phone,
      whatsapp,
      city,
      address,
      pincode,
      qualification,
      qualificationStream,
      organizationName,
      service,
      ...(service === PROJECT_SERVICE
        ? {
            projectType,
            projectDomain,
            projectLevel,
            projectTimeline,
            ...(isReadyMadeOrder && matchedReadyProject
              ? {
                  selectedProjectId: matchedReadyProject.id,
                  selectedProjectTitle: matchedReadyProject.title,
                  feeInr: matchedReadyProject.priceInr,
                  paymentMethod,
                  ...(paymentMethod === 'UPI' && upiId ? { upiId } : {}),
                  ...razorpayDetails,
                  orderStatus: 'confirmed',
                }
              : {}),
          }
        : {}),
      ...(isCustomProjectCall
        ? {
            callDate,
            callSlot,
            feeInr: CALL_FEE_INR,
            paymentMethod,
            ...(paymentMethod === 'UPI' && upiId ? { upiId } : {}),
            ...razorpayDetails,
            slotStatus: 'confirmed',
          }
        : {}),
      ...(isDocumentationOrder
        ? {
            docType,
            docPurpose,
            docFormat,
            docScope,
            docDeliveryDate,
            sampleOriginalName,
            sampleStoredAs,
            sampleBytes: sampleBuffer?.length ?? 0,
            feeInr: DOC_FEE_INR,
            paymentMethod,
            ...(paymentMethod === 'UPI' && upiId ? { upiId } : {}),
            ...razorpayDetails,
            orderStatus: 'confirmed',
          }
        : {}),
      ...(isFeasibilityOrder
        ? {
            feasibilityStage,
            feasibilityAudience,
            feasibilityFocus,
            feasibilityTimeline,
            feasibilityDetailedReport,
            ...(isFeasibilityReportPaid
              ? {
                  feeInr: FEASIBILITY_REPORT_FEE_INR,
                  paymentMethod,
                  ...(paymentMethod === 'UPI' && upiId ? { upiId } : {}),
                  ...razorpayDetails,
                  orderStatus: 'confirmed',
                }
              : {}),
          }
        : {}),
      ...(isIpSupportOrder
        ? {
            ipCategory,
            ipSubOption,
            ipJurisdiction,
            ipTimeline,
            ipDocumentOriginalName: ipDocOriginalName,
            ipDocumentStoredAs,
            ipDocumentBytes: ipDocBuffer?.length ?? 0,
            confidentiality: 'protected',
          }
        : {}),
      ...(isWebDevOrder
        ? {
            webType,
            webNeed,
            webPages,
            webFeatures,
            ...(webFeatures.includes('Other') && webOtherFeature ? { webOtherFeature } : {}),
            webHosting,
            webDesign,
            ...(webDesign === 'Have a Reference Website' && webReferenceUrl
              ? { webReferenceUrl }
              : {}),
          }
        : {}),
      ...(isSocialOrder
        ? {
            socialNeed,
            socialPlatform,
            socialStatus,
            socialObjective,
            socialDuration,
          }
        : {}),
      ...(isGeneralOrder
        ? {
            generalFocus,
            generalProfile,
            generalContactMode,
            generalTimeline,
          }
        : {}),
      isQuotationRequest: requestQuotation,
      quotationStatus: requestQuotation ? 'pending' : 'none',
      quotedCostInr: null,
      deliveryDate: null,
      approvedAt: null,
      paidAt: paidAtIso,
      confirmationEmailSent: false,
      message,
      submittedAt: new Date().toISOString(),
    };

    const sb = getSupabaseConnection();
    let savedToSupabase = false;
    if (sb) {
      const {
        referenceId: _ref,
        name: _name,
        email: _email,
        phone: _phone,
        whatsapp: _wa,
        city: _city,
        address: _addr,
        qualification: _qual,
        qualificationStream: _qs,
        organizationName: _org,
        service: _svc,
        isQuotationRequest: _iqr,
        quotationStatus: _qs2,
        quotedCostInr: _qci,
        deliveryDate: _dd,
        approvedAt: _aa,
        paidAt: _pa,
        confirmationEmailSent: _ces,
        message: _msg,
        submittedAt: _ts,
        ...serviceDetails
      } = record as Record<string, unknown>;

      const legacyInsertPayload = {
        reference_id: referenceId,
        name,
        email,
        phone,
        whatsapp,
        city,
        address,
        qualification,
        qualification_stream: qualificationStream,
        organization_name: organizationName,
        service,
        message,
        call_date: isCustomProjectCall ? callDate : null,
        call_slot: isCustomProjectCall ? callSlot : null,
        project_type: service === PROJECT_SERVICE ? projectType : null,
        selected_project_id:
          isReadyMadeOrder && matchedReadyProject ? matchedReadyProject.id : null,
        selected_project_title:
          isReadyMadeOrder && matchedReadyProject ? matchedReadyProject.title : null,
        fee_inr: feeInr,
        payment_method: isPaidOrder ? paymentMethod : null,
        details: {
          ...serviceDetails,
          isQuotationRequest: requestQuotation,
          quotationStatus: requestQuotation ? 'pending' : 'none',
        },
        submitted_at: record.submittedAt,
      };

      let { error: sbInsertError } = await sb.client.from('enquiries').insert({
        ...legacyInsertPayload,
        details: serviceDetails,
        is_quotation_request: requestQuotation,
        quotation_status: requestQuotation ? 'pending' : 'none',
        quoted_cost_inr: null,
        delivery_date: null,
        approved_at: null,
        paid_at: paidAtIso,
        confirmation_email_sent: false,
      });

      if (
        sbInsertError &&
        /column|schema cache|is_quotation_request|quotation_status/i.test(sbInsertError.message)
      ) {
        console.warn(
          'Supabase quotation columns not yet migrated; saving with legacy columns until schema.sql is applied:',
          sbInsertError.message,
        );
        const retry = await sb.client.from('enquiries').insert(legacyInsertPayload);
        sbInsertError = retry.error;
      }

      if (sbInsertError) {
        console.error('Failed to store enquiry in Supabase:', sbInsertError.message);
        res.status(500).json({
          ok: false,
          error:
            'Unable to save enquiry to Supabase. Verify the enquiries table and insert policy are configured.',
        });
        return;
      }
      savedToSupabase = true;
    }

    try {
      const logFile = resolveEnquiriesFile();
      fs.appendFileSync(logFile, `${JSON.stringify(record)}\n`, { encoding: 'utf8' });
    } catch (storageErr) {
      console.error('Failed to record enquiry locally:', storageErr);
      if (!savedToSupabase) {
        res.status(500).json({
          ok: false,
          error: 'We could not record your enquiry right now. Please reach out directly by email.',
        });
        return;
      }
    }

    let forwarded = false;
    const rawWebhook = process.env.CONTACT_WEBHOOK_URL?.trim();
    if (rawWebhook) {
      const safeUrl = isSafeWebhookUrl(rawWebhook);
      if (safeUrl) {
        try {
          const webhookRes = await fetch(safeUrl.toString(), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(record),
            signal: AbortSignal.timeout(5000),
          });
          forwarded = webhookRes.ok;
        } catch (webhookErr) {
          console.warn('Webhook forwarding skipped due to network error:', webhookErr);
        }
      }
    }

    const displayMethod = razorpayMethod ? `Razorpay · ${razorpayMethod}` : paymentMethod;
    const responseMessage = requestQuotation
      ? `Quotation request ${referenceId} (${isCustomProjectSelected ? CUSTOM_PROJECT_TYPE : service}) submitted. Once approved with cost and delivery date, review and pay in your Login area.`
      : isCustomProjectCall
        ? `1:1 Call Slot ${referenceId} confirmed for ${callDate} (${callSlot}) · ₹${CALL_FEE_INR} (${displayMethod}) recorded.`
        : isReadyMadeOrder && matchedReadyProject
          ? `Order ${referenceId} (${matchedReadyProject.title}) confirmed · ₹${matchedReadyProject.priceInr.toLocaleString('en-IN')} (${displayMethod}) recorded.`
          : isDocumentationOrder
            ? `Documentation Order ${referenceId} (${docType}) confirmed for ${docDeliveryDate} · ₹${DOC_FEE_INR} (${displayMethod}) recorded.`
            : isFeasibilityReportPaid
              ? `Detailed Feasibility Report ${referenceId} confirmed · ₹${FEASIBILITY_REPORT_FEE_INR} (${displayMethod}) recorded.`
              : isIpSupportOrder
                ? `Our Agent will call you soon. Reference ${referenceId} (${ipCategory} — ${ipSubOption}) has been securely recorded.`
                : isWebDevOrder
                  ? `Website brief ${referenceId} (${webType} · ${webNeed}) received. Our team will contact you shortly.`
                  : isSocialOrder
                    ? `Social Media brief ${referenceId} (${socialNeed} · ${socialPlatform}) received. Our team will contact you shortly.`
                    : forwarded
                      ? `Enquiry ${referenceId} received and forwarded. We will respond within one business day.`
                      : savedToSupabase
                        ? `Enquiry ${referenceId} received. We will respond within one business day.`
                        : `Enquiry ${referenceId} saved on the server. Connect CONTACT_WEBHOOK_URL in environment settings to forward notifications to your inbox.`;

    await recordNotification({
      type: isPaidOrder ? 'payment_confirmed' : 'enquiry',
      title: isPaidOrder
        ? `Order Paid · ${referenceId}`
        : requestQuotation
          ? `New Quotation Request · ${referenceId}`
          : `New Enquiry · ${referenceId}`,
      message: `${name} submitted ${service}${feeInr ? ` (₹${feeInr.toLocaleString('en-IN')})` : ''}.`,
      referenceId,
      customerEmail: email,
      channel: isPaidOrder ? 'razorpay' : 'system',
    });

    res.status(201).json({
      ok: true,
      referenceId,
      isQuotationRequest: requestQuotation,
      forwarded,
      message: responseMessage,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      express.static(distDir, {
        maxAge: '1y',
        immutable: true,
        setHeaders(res, filePath) {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      }),
    );
    app.get('*', (_req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Draftline server listening on http://0.0.0.0:${PORT}`);
  });
}

createApp();
