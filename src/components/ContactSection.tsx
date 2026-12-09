import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  ExternalLink,
  IndianRupee,
  Landmark,
  Layers,
  Loader2,
  Lock,
  QrCode,
  RefreshCw,
  Send,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { type ChangeEvent, type FormEvent, lazy, Suspense, useEffect, useRef, useState } from 'react';
import contactLaptopPhoto from '../assets/images/contact_laptop_coffee_1796482944297.jpg';
import type { ReadyMadeProject } from '../data/readyMadeProjects';
import { SERVICES } from '../data/siteContent';
import {
  fetchRazorpayPaymentConfig,
  openRazorpayCheckout,
  toRazorpayMethod,
  type RazorpayPaymentConfig,
  type RazorpayQrSession,
} from '../lib/razorpay';
import type { LoggedInUser } from './LoginModal';
import { Reveal } from './MotionPrimitives';

const loadReadyMadeProjectsPage = () =>
  import('./ReadyMadeProjectsPage').then((m) => ({ default: m.ReadyMadeProjectsPage }));
const ReadyMadeProjectsPage = lazy(loadReadyMadeProjectsPage);

interface ContactSectionProps {
  selectedService: string;
  selectionNonce?: number;
  loggedInUser?: LoggedInUser | null;
  onReadyOrderPlaced?: (referenceId: string) => void;
}

type SubmissionState = 'idle' | 'submitting' | 'success' | 'error';

const PROJECT_SERVICE = 'Projects & Prototyping';
const CUSTOM_PROJECT_TYPE = 'Build Custom Project';
const CALL_FEE_INR = 49;

const DOC_SERVICE = 'Technical Documentation';
const DOC_FEE_INR = 499;
const MAX_SAMPLE_BYTES = 2 * 1024 * 1024;
const ALLOWED_SAMPLE_EXTS = ['.pdf', '.doc', '.docx', '.ppt', '.pptx'] as const;

const FEASIBILITY_SERVICE = 'Idea Validation & Market Feasibility';
const FEASIBILITY_REPORT_FEE_INR = 999;
const IP_SERVICE = 'Intellectual Property Support';
const WEB_SERVICE = 'Website Development';
const SOCIAL_SERVICE = 'Social Media & Digital Marketing';
const GENERAL_SERVICE = 'Multiple Services / General Enquiry';

const IP_CATEGORIES = [
  'Patent Filing',
  'Trademark Filing',
  'Copyright Filing',
] as const;

const IP_SUB_OPTIONS: Record<string, { label: string; options: readonly string[] }> = {
  'Patent Filing': {
    label: 'Patent Service Scope',
    options: ['Prior Art Search', 'Patent Drafting', 'Patent Filing'],
  },
  'Trademark Filing': {
    label: 'Trademark Service Scope',
    options: ['Trademark Search Report', 'Search Report & Filing'],
  },
  'Copyright Filing': {
    label: 'Copyright Work Type',
    options: ['Software / Source Code', 'Technical / Literary Work', 'Visual / Media Work'],
  },
};

const WEB_TYPES = [
  'Business Website',
  'Portfolio',
  'E-commerce',
  'Landing Page',
  'Educational Website',
  'Custom Website',
] as const;

const WEB_NEEDS = [
  'New Website',
  'Website Redesign',
  'Existing Website Improvement',
] as const;

const WEB_PAGES = [
  '1–3',
  '4–6',
  '7–10',
  'More than 10',
  'Not Sure',
] as const;

const WEB_FEATURES = [
  'Contact Form',
  'Login/Register',
  'Payment Gateway',
  'Booking System',
  'Admin Dashboard',
  'Blog',
  'Other',
] as const;

const WEB_HOSTING_OPTIONS = [
  'Already Available',
  'Need Assistance',
  'Not Sure',
] as const;

const WEB_DESIGN_OPTIONS = [
  'Minimal',
  'Modern',
  'Premium',
  'Corporate',
  'Have a Reference Website',
] as const;

const SOCIAL_NEEDS = [
  'Social Media Management',
  'Graphic Design',
  'Content Creation',
  'Digital Marketing',
  'Brand Development',
] as const;

const SOCIAL_PLATFORMS = [
  'Instagram',
  'Facebook',
  'LinkedIn',
  'YouTube',
  'Multiple Platforms',
] as const;

const SOCIAL_STATUSES = [
  'New Brand',
  'Existing Brand',
  'Not Started',
] as const;

const SOCIAL_OBJECTIVES = [
  'Brand Awareness',
  'Lead Generation',
  'Sales',
  'Audience Growth',
] as const;

const SOCIAL_DURATIONS = [
  'One-time Project',
  'Monthly Service',
  'Long-term Support',
] as const;

const PROJECT_DOMAINS = [
  'Hardware / IoT',
  'Embedded / Robotics',
  'Software / AI',
  'Mechanical / Hybrid',
] as const;

const PROJECT_LEVELS = [
  'School',
  'Diploma',
  'B.E. / B.Tech',
  'M.Tech / Startup R&D',
] as const;

const PROJECT_TIMELINES = [
  'Urgent (Within 1 Week)',
  '2–3 Weeks',
  '1 Month+',
  'Flexible',
] as const;

const DOC_PURPOSES = [
  'Academic Project',
  'Thesis / Dissertation',
  'Synopsis / Proposal',
  'Research Paper',
] as const;

const DOC_FORMATS = [
  'IEEE Format',
  'University / College',
  'APA / Springer',
  'Custom Sample',
] as const;

const DOC_SCOPES = [
  'Under 25 Pages / Slides',
  '25–50 Pages',
  '50+ Pages',
  'Not Sure',
] as const;

const FEASIBILITY_STAGES = [
  'Concept Only',
  'Research / Sketch',
  'Early Prototype',
  'MVP Built',
] as const;

const FEASIBILITY_AUDIENCES = [
  'Consumers (B2C)',
  'Businesses (B2B)',
  'Students / EduTech',
  'Industrial / Niche',
] as const;

const FEASIBILITY_FOCUSES = [
  'Technical Feasibility',
  'Market & Competitor',
  'Pricing & Viability',
  'Full Feasibility Brief',
] as const;

const FEASIBILITY_TIMELINES = [
  'Within 1 Week',
  '2–3 Weeks',
  '1 Month+',
  'Exploratory',
] as const;

const IP_JURISDICTIONS = [
  'India (IPO)',
  'International (PCT / WIPO)',
  'US / EU',
  'Need Guidance',
] as const;

const IP_TIMELINES = [
  'Urgent / Pre-Launch',
  'Within 2–4 Weeks',
  '1–3 Months',
  'Exploratory',
] as const;

const GENERAL_FOCUSES = [
  'Projects & Docs',
  'IP & Validation',
  'Web & Marketing',
  'Full-Cycle Combo',
] as const;

const GENERAL_PROFILES = [
  'Student / Researcher',
  'Startup / Innovator',
  'Business / Brand',
  'Institution / Agency',
] as const;

const GENERAL_CONTACT_MODES = [
  'Phone Call',
  'WhatsApp',
  'Email',
  'Video Meeting',
] as const;

const GENERAL_TIMELINES = [
  'Immediate (This Week)',
  'Within 2–4 Weeks',
  '1–2 Months',
  'Exploring Options',
] as const;

const PROJECT_TYPES = [
  {
    value: CUSTOM_PROJECT_TYPE,
    description: 'Tailored hardware, firmware, or software built to your specifications.',
  },
  {
    value: 'Ready-Made Project',
    description: 'Pre-tested model structured for quick setup and academic review.',
  },
] as const;

const DOC_TYPES = [
  'Project Report',
  'Technical PPT',
  'Report & Technical PPT',
] as const;

const CALL_SLOTS = [
  '10:00 AM – 10:30 AM',
  '11:00 AM – 11:30 AM',
  '12:00 PM – 12:30 PM',
  '01:00 PM – 01:30 PM',
  '02:00 PM – 02:30 PM',
  '03:00 PM – 03:30 PM',
  '04:00 PM – 04:30 PM',
  '05:00 PM – 05:30 PM',
  '06:00 PM – 06:30 PM',
] as const;

const PAYMENT_METHODS = ['UPI', 'Card', 'NetBanking'] as const;

const ALLOWED_PROJECT_TYPES: readonly string[] = PROJECT_TYPES.map((option) => option.value);

const QUALIFICATION_OPTIONS = [
  'School Student (1–12)',
  'Diploma Student',
  'B.E. / B.Tech Student',
  'Graduate',
  'Postgraduate',
  'Working Professional',
  'Business Owner',
  'Entrepreneur',
  'Other',
] as const;

const SERVICE_OPTIONS = [
  ...SERVICES.map((s) => s.formValue),
  'Multiple Services / General Enquiry',
];

function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getBookingDateBounds(): { minDate: string; maxDate: string } {
  const now = new Date();
  const max = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 60);
  return {
    minDate: formatLocalDate(now),
    maxDate: formatLocalDate(max),
  };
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

interface SampleFilePayload {
  name: string;
  data: string;
}

function validateClient(fields: {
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
  selectedReadyProjectId: string;
  callDate: string;
  callSlot: string;
  docType: string;
  docPurpose: string;
  docFormat: string;
  docScope: string;
  docDeliveryDate: string;
  sampleFile: SampleFilePayload | null;
  feasibilityStage: string;
  feasibilityAudience: string;
  feasibilityFocus: string;
  feasibilityTimeline: string;
  feasibilityDetailedReport: boolean;
  ipCategory: string;
  ipSubOption: string;
  ipJurisdiction: string;
  ipTimeline: string;
  ipDocument: SampleFilePayload | null;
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
  requestQuotation: boolean;
  useRazorpay?: boolean;
  paymentMethod: string;
  upiId: string;
  message: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = fields.name.trim();
  const email = fields.email.trim();
  const phone = fields.phone.trim();
  const whatsapp = fields.whatsapp.trim();
  const city = fields.city.trim();
  const address = fields.address.trim();
  const pincode = fields.pincode.trim();
  const qualification = fields.qualification.trim();
  const qualificationStream = fields.qualificationStream.trim();
  const organizationName = fields.organizationName.trim();
  const message = fields.message.trim();
  const isReadyMadeProject =
    fields.service === PROJECT_SERVICE && fields.projectType === 'Ready-Made Project';
  const isCustomProjectSelected =
    fields.service === PROJECT_SERVICE && fields.projectType === CUSTOM_PROJECT_TYPE;
  const isIpSupportOrder = fields.service === IP_SERVICE;
  const isWebDevOrder = fields.service === WEB_SERVICE;
  const isSocialOrder = fields.service === SOCIAL_SERVICE;
  const isQuotationEligible =
    isCustomProjectSelected || isIpSupportOrder || isWebDevOrder || isSocialOrder;
  const activeRequestQuotation = fields.requestQuotation && isQuotationEligible;
  const isCustomProjectCall = isCustomProjectSelected && !activeRequestQuotation;
  const isDocumentationOrder = fields.service === DOC_SERVICE;
  const isFeasibilityOrder = fields.service === FEASIBILITY_SERVICE;
  const isFeasibilityReportPaid = isFeasibilityOrder && fields.feasibilityDetailedReport;
  const isGeneralOrder = fields.service === GENERAL_SERVICE;
  const isReadyMadePaidOrder = isReadyMadeProject && Boolean(fields.selectedReadyProjectId);
  const isPaidOrder =
    isCustomProjectCall || isDocumentationOrder || isFeasibilityReportPaid || isReadyMadePaidOrder;

  if (name.length < 2 || name.length > 100) {
    errors.name = 'Please enter your name (at least 2 characters).';
  } else if (!/^[A-Za-z ]+$/.test(name)) {
    errors.name = 'Name can only contain letters and spaces.';
  }

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254) {
    errors.email = 'Please enter a valid email address.';
  }

  if (!/^\d{10}$/.test(phone)) {
    errors.phone = 'Please enter a valid 10-digit phone number.';
  }

  if (whatsapp && !/^\d{10}$/.test(whatsapp)) {
    errors.whatsapp = 'Please enter a valid 10-digit WhatsApp number.';
  }

  if (city.length < 2 || city.length > 80) {
    errors.city = 'Please enter your city.';
  }

  if (isReadyMadeProject) {
    if (address.length < 5 || address.length > 250) {
      errors.address = 'Please enter your delivery address (at least 5 characters).';
    }
  } else if (address && (address.length < 5 || address.length > 250)) {
    errors.address = 'Please enter a valid address (5 to 250 characters).';
  }

  if (!/^\d{6}$/.test(pincode)) {
    errors.pincode = 'Please enter a valid 6-digit pincode.';
  }

  if (!QUALIFICATION_OPTIONS.includes(qualification as (typeof QUALIFICATION_OPTIONS)[number])) {
    errors.qualification = 'Please select your profile.';
  }

  if (qualificationStream.length < 2 || qualificationStream.length > 100) {
    errors.qualificationStream = 'Please enter your field of study or work.';
  }

  if (organizationName.length < 2 || organizationName.length > 150) {
    errors.organizationName = 'Please enter your school, college, or organization name.';
  }

  if (!SERVICE_OPTIONS.includes(fields.service)) {
    errors.service = 'Please select a service.';
  }

  if (fields.service === PROJECT_SERVICE) {
    if (!ALLOWED_PROJECT_TYPES.includes(fields.projectType)) {
      errors.projectType = 'Please select a project option.';
    }
    if (!PROJECT_DOMAINS.includes(fields.projectDomain as (typeof PROJECT_DOMAINS)[number])) {
      errors.projectDomain = 'Please select your project domain.';
    }
    if (!PROJECT_LEVELS.includes(fields.projectLevel as (typeof PROJECT_LEVELS)[number])) {
      errors.projectLevel = 'Please select your academic or build level.';
    }
    if (
      !PROJECT_TIMELINES.includes(fields.projectTimeline as (typeof PROJECT_TIMELINES)[number])
    ) {
      errors.projectTimeline = 'Please select your target timeline.';
    }
    if (isReadyMadeProject && !fields.selectedReadyProjectId) {
      errors.selectedReadyProject = 'Please select a ready-made project to view pricing and pay.';
    }
  }

  if (isCustomProjectCall) {
    if (!fields.callDate) {
      errors.callDate = 'Please select a call date.';
    }
    if (!CALL_SLOTS.includes(fields.callSlot as (typeof CALL_SLOTS)[number])) {
      errors.callSlot = 'Please select a 1:1 call time slot.';
    }
  }

  if (isDocumentationOrder) {
    if (!DOC_TYPES.includes(fields.docType as (typeof DOC_TYPES)[number])) {
      errors.docType = 'Please select the document option you require.';
    }
    if (!DOC_PURPOSES.includes(fields.docPurpose as (typeof DOC_PURPOSES)[number])) {
      errors.docPurpose = 'Please select the document purpose.';
    }
    if (!DOC_FORMATS.includes(fields.docFormat as (typeof DOC_FORMATS)[number])) {
      errors.docFormat = 'Please select the formatting standard.';
    }
    if (!DOC_SCOPES.includes(fields.docScope as (typeof DOC_SCOPES)[number])) {
      errors.docScope = 'Please select the approximate scope.';
    }
    if (!fields.docDeliveryDate) {
      errors.docDeliveryDate = 'Please select your required delivery date.';
    }
    if (!fields.sampleFile) {
      errors.sampleFile = 'Please upload a sample report (.pdf, .doc, .docx, .ppt, or .pptx).';
    }
  }

  if (isFeasibilityOrder) {
    if (
      !FEASIBILITY_STAGES.includes(
        fields.feasibilityStage as (typeof FEASIBILITY_STAGES)[number],
      )
    ) {
      errors.feasibilityStage = 'Please select your current idea stage.';
    }
    if (
      !FEASIBILITY_AUDIENCES.includes(
        fields.feasibilityAudience as (typeof FEASIBILITY_AUDIENCES)[number],
      )
    ) {
      errors.feasibilityAudience = 'Please select your target audience.';
    }
    if (
      !FEASIBILITY_FOCUSES.includes(
        fields.feasibilityFocus as (typeof FEASIBILITY_FOCUSES)[number],
      )
    ) {
      errors.feasibilityFocus = 'Please select your validation focus.';
    }
    if (
      !FEASIBILITY_TIMELINES.includes(
        fields.feasibilityTimeline as (typeof FEASIBILITY_TIMELINES)[number],
      )
    ) {
      errors.feasibilityTimeline = 'Please select your decision timeline.';
    }
  }

  if (isIpSupportOrder) {
    if (!IP_CATEGORIES.includes(fields.ipCategory as (typeof IP_CATEGORIES)[number])) {
      errors.ipCategory = 'Please select an intellectual property category.';
    } else {
      const subConfig = IP_SUB_OPTIONS[fields.ipCategory];
      if (!subConfig || !subConfig.options.includes(fields.ipSubOption)) {
        errors.ipSubOption = 'Please select the specific IP service required.';
      }
    }
    if (!IP_JURISDICTIONS.includes(fields.ipJurisdiction as (typeof IP_JURISDICTIONS)[number])) {
      errors.ipJurisdiction = 'Please select your target jurisdiction.';
    }
    if (!IP_TIMELINES.includes(fields.ipTimeline as (typeof IP_TIMELINES)[number])) {
      errors.ipTimeline = 'Please select your filing timeline.';
    }
    if (!fields.ipDocument) {
      errors.ipDocument =
        'Please upload your confidential disclosure (.pdf, .doc, .docx, .ppt, or .pptx).';
    }
  }

  if (isWebDevOrder) {
    if (!WEB_TYPES.includes(fields.webType as (typeof WEB_TYPES)[number])) {
      errors.webType = 'Please select what type of website you need.';
    }
    if (!WEB_NEEDS.includes(fields.webNeed as (typeof WEB_NEEDS)[number])) {
      errors.webNeed = 'Please select what you need.';
    }
    if (!WEB_PAGES.includes(fields.webPages as (typeof WEB_PAGES)[number])) {
      errors.webPages = 'Please select approximate number of pages.';
    }
    if (fields.webFeatures.length === 0) {
      errors.webFeatures = 'Please select at least one required feature.';
    } else if (
      fields.webFeatures.includes('Other') &&
      (fields.webOtherFeature.trim().length < 2 || fields.webOtherFeature.trim().length > 120)
    ) {
      errors.webOtherFeature = 'Please specify the other feature you require.';
    }
    if (!WEB_HOSTING_OPTIONS.includes(fields.webHosting as (typeof WEB_HOSTING_OPTIONS)[number])) {
      errors.webHosting = 'Please select your domain and hosting status.';
    }
    if (!WEB_DESIGN_OPTIONS.includes(fields.webDesign as (typeof WEB_DESIGN_OPTIONS)[number])) {
      errors.webDesign = 'Please choose your design preference.';
    } else if (
      fields.webDesign === 'Have a Reference Website' &&
      (!fields.webReferenceUrl.trim() || !isValidWebReferenceUrl(fields.webReferenceUrl.trim()))
    ) {
      errors.webReferenceUrl = 'Please enter a valid reference website URL (e.g. https://example.com).';
    }
  }

  if (isSocialOrder) {
    if (!SOCIAL_NEEDS.includes(fields.socialNeed as (typeof SOCIAL_NEEDS)[number])) {
      errors.socialNeed = 'Please select what you need.';
    }
    if (!SOCIAL_PLATFORMS.includes(fields.socialPlatform as (typeof SOCIAL_PLATFORMS)[number])) {
      errors.socialPlatform = 'Please select primary platforms.';
    }
    if (!SOCIAL_STATUSES.includes(fields.socialStatus as (typeof SOCIAL_STATUSES)[number])) {
      errors.socialStatus = 'Please select current brand status.';
    }
    if (!SOCIAL_OBJECTIVES.includes(fields.socialObjective as (typeof SOCIAL_OBJECTIVES)[number])) {
      errors.socialObjective = 'Please select your main objective.';
    }
    if (!SOCIAL_DURATIONS.includes(fields.socialDuration as (typeof SOCIAL_DURATIONS)[number])) {
      errors.socialDuration = 'Please select required duration.';
    }
  }

  if (isGeneralOrder) {
    if (!GENERAL_FOCUSES.includes(fields.generalFocus as (typeof GENERAL_FOCUSES)[number])) {
      errors.generalFocus = 'Please select your primary focus area.';
    }
    if (!GENERAL_PROFILES.includes(fields.generalProfile as (typeof GENERAL_PROFILES)[number])) {
      errors.generalProfile = 'Please select your client profile.';
    }
    if (
      !GENERAL_CONTACT_MODES.includes(
        fields.generalContactMode as (typeof GENERAL_CONTACT_MODES)[number],
      )
    ) {
      errors.generalContactMode = 'Please select preferred contact mode.';
    }
    if (!GENERAL_TIMELINES.includes(fields.generalTimeline as (typeof GENERAL_TIMELINES)[number])) {
      errors.generalTimeline = 'Please select your target timeline.';
    }
  }

  if (isPaidOrder) {
    if (!PAYMENT_METHODS.includes(fields.paymentMethod as (typeof PAYMENT_METHODS)[number])) {
      errors.paymentMethod = 'Please choose a payment method.';
    }
    const trimmedUpi = fields.upiId.trim();
    if (
      !fields.useRazorpay &&
      fields.paymentMethod === 'UPI' &&
      (!trimmedUpi || !/^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9.-]{2,32}$/.test(trimmedUpi))
    ) {
      errors.upiId = 'Please enter a valid UPI ID (for example, name@bank).';
    }
  }

  if (message.length < 10 || message.length > 1500) {
    errors.message = isCustomProjectSelected
      ? 'Please write about your project (at least 10 characters).'
      : isDocumentationOrder
        ? 'Please specify document topic and guidelines (at least 10 characters).'
        : isFeasibilityOrder
          ? 'Please summarize your idea and target market (at least 10 characters).'
          : isIpSupportOrder
            ? 'Please summarize your invention, mark, or work (at least 10 characters).'
            : isWebDevOrder
              ? 'Please share your website goals or timeline (at least 10 characters).'
              : isSocialOrder
                ? 'Please describe your brand positioning or campaign scope (at least 10 characters).'
                : isGeneralOrder
                  ? 'Please describe the combined services or goal you have in mind (at least 10 characters).'
                  : 'Please describe your requirement in at least 10 characters.';
  }

  return errors;
}

export function ContactSection({
  selectedService,
  selectionNonce = 0,
  loggedInUser = null,
  onReadyOrderPlaced,
}: ContactSectionProps) {
  const { minDate, maxDate } = getBookingDateBounds();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  useEffect(() => {
    if (!loggedInUser) return;
    setName((prev) => (prev.trim() ? prev : loggedInUser.name.replace(/[^A-Za-z ]/g, '')));
    setEmail((prev) => (prev.trim() ? prev : loggedInUser.email));
    setPhone((prev) => (prev.trim() ? prev : loggedInUser.phone.replace(/\D/g, '').slice(0, 10)));
    setFieldErrors((prev) => ({
      ...prev,
      name: '',
      email: '',
      phone: '',
    }));
  }, [loggedInUser]);
  const [whatsapp, setWhatsapp] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [pincode, setPincode] = useState('');
  const [qualification, setQualification] = useState('');
  const [qualificationStream, setQualificationStream] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [service, setService] = useState('');
  const [projectType, setProjectType] = useState<string>('');
  const [projectDomain, setProjectDomain] = useState<string>('');
  const [projectLevel, setProjectLevel] = useState<string>('');
  const [projectTimeline, setProjectTimeline] = useState<string>('');
  const [readyMadePageOpen, setReadyMadePageOpen] = useState(false);
  const [hasOpenedReadyMade, setHasOpenedReadyMade] = useState(false);
  const [selectedReadyProject, setSelectedReadyProject] = useState<ReadyMadeProject | null>(null);
  const [callDate, setCallDate] = useState<string>(minDate);
  const [callSlot, setCallSlot] = useState<string>('');
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [docType, setDocType] = useState<string>('');
  const [docPurpose, setDocPurpose] = useState<string>('');
  const [docFormat, setDocFormat] = useState<string>('');
  const [docScope, setDocScope] = useState<string>('');
  const [docDeliveryDate, setDocDeliveryDate] = useState<string>(minDate);
  const [sampleFile, setSampleFile] = useState<SampleFilePayload | null>(null);
  const [feasibilityStage, setFeasibilityStage] = useState<string>('');
  const [feasibilityAudience, setFeasibilityAudience] = useState<string>('');
  const [feasibilityFocus, setFeasibilityFocus] = useState<string>('');
  const [feasibilityTimeline, setFeasibilityTimeline] = useState<string>('');
  const [feasibilityDetailedReport, setFeasibilityDetailedReport] = useState<boolean>(false);
  const [ipCategory, setIpCategory] = useState<string>('');
  const [ipSubOption, setIpSubOption] = useState<string>('');
  const [ipJurisdiction, setIpJurisdiction] = useState<string>('');
  const [ipTimeline, setIpTimeline] = useState<string>('');
  const [ipDocument, setIpDocument] = useState<SampleFilePayload | null>(null);
  const [webType, setWebType] = useState<string>('');
  const [webNeed, setWebNeed] = useState<string>('');
  const [webPages, setWebPages] = useState<string>('');
  const [webFeatures, setWebFeatures] = useState<string[]>([]);
  const [webOtherFeature, setWebOtherFeature] = useState<string>('');
  const [webHosting, setWebHosting] = useState<string>('');
  const [webDesign, setWebDesign] = useState<string>('');
  const [webReferenceUrl, setWebReferenceUrl] = useState<string>('');
  const [socialNeed, setSocialNeed] = useState<string>('');
  const [socialPlatform, setSocialPlatform] = useState<string>('');
  const [socialStatus, setSocialStatus] = useState<string>('');
  const [socialObjective, setSocialObjective] = useState<string>('');
  const [socialDuration, setSocialDuration] = useState<string>('');
  const [generalFocus, setGeneralFocus] = useState<string>('');
  const [generalProfile, setGeneralProfile] = useState<string>('');
  const [generalContactMode, setGeneralContactMode] = useState<string>('');
  const [generalTimeline, setGeneralTimeline] = useState<string>('');
  const [activeBriefGroup, setActiveBriefGroup] = useState<string | null>(null);
  const [requestQuotation, setRequestQuotation] = useState<boolean>(false);
  const [paymentMethod, setPaymentMethod] = useState<string>('');
  const [upiId, setUpiId] = useState<string>('');
  const [message, setMessage] = useState('');
  const prefersReducedMotion = useReducedMotion();

  const contactSectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress: sectionScrollProgress } = useScroll({
    target: contactSectionRef,
    offset: ['start end', 'end start'],
  });
  const smoothScrollProgress = useSpring(sectionScrollProgress, {
    stiffness: 120,
    damping: 26,
    restDelta: 0.001,
  });
  const copperBackingY = useTransform(smoothScrollProgress, [0, 1], [18, -18]);
  const photoForegroundY = useTransform(smoothScrollProgress, [0, 1], [-10, 10]);

  const slotRailRef = useRef<HTMLDivElement>(null);
  const sampleInputRef = useRef<HTMLInputElement>(null);
  const ipDocInputRef = useRef<HTMLInputElement>(null);
  const multiDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!activeBriefGroup) return;
    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (
        multiDropdownRef.current &&
        !multiDropdownRef.current.contains(event.target as Node)
      ) {
        setActiveBriefGroup(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveBriefGroup(null);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [activeBriefGroup]);

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<SubmissionState>('idle');
  const [feedback, setFeedback] = useState('');
  const [razorpayConfig, setRazorpayConfig] = useState<RazorpayPaymentConfig>({
    razorpayConfigured: false,
    mode: null,
  });
  const [qrSession, setQrSession] = useState<RazorpayQrSession | null>(null);
  const [qrLoading, setQrLoading] = useState(false);
  const [qrVerifying, setQrVerifying] = useState(false);
  const [qrError, setQrError] = useState('');

  useEffect(() => {
    let active = true;
    fetchRazorpayPaymentConfig().then((cfg) => {
      if (active) setRazorpayConfig(cfg);
    });
    return () => {
      active = false;
    };
  }, []);

  function resetConditionalState() {
    setProjectType('');
    setProjectDomain('');
    setProjectLevel('');
    setProjectTimeline('');
    setSelectedReadyProject(null);
    setReadyMadePageOpen(false);
    setCallSlot('');
    setDocType('');
    setDocPurpose('');
    setDocFormat('');
    setDocScope('');
    setSampleFile(null);
    if (sampleInputRef.current) {
      sampleInputRef.current.value = '';
    }
    setFeasibilityStage('');
    setFeasibilityAudience('');
    setFeasibilityFocus('');
    setFeasibilityTimeline('');
    setFeasibilityDetailedReport(false);
    setIpCategory('');
    setIpSubOption('');
    setIpJurisdiction('');
    setIpTimeline('');
    setIpDocument(null);
    if (ipDocInputRef.current) {
      ipDocInputRef.current.value = '';
    }
    setWebType('');
    setWebNeed('');
    setWebPages('');
    setWebFeatures([]);
    setWebOtherFeature('');
    setWebHosting('');
    setWebDesign('');
    setWebReferenceUrl('');
    setSocialNeed('');
    setSocialPlatform('');
    setSocialStatus('');
    setSocialObjective('');
    setSocialDuration('');
    setGeneralFocus('');
    setGeneralProfile('');
    setGeneralContactMode('');
    setGeneralTimeline('');
    setActiveBriefGroup(null);
    setRequestQuotation(false);
    setPaymentMethod('');
    setUpiId('');
    setQrSession(null);
    setQrError('');
  }

  useEffect(() => {
    if (selectedService && SERVICE_OPTIONS.includes(selectedService)) {
      setService(selectedService);
      resetConditionalState();
      setFieldErrors((prev) => ({
        ...prev,
        service: '',
        projectType: '',
        projectDomain: '',
        projectLevel: '',
        projectTimeline: '',
        selectedReadyProject: '',
        callDate: '',
        callSlot: '',
        docType: '',
        docPurpose: '',
        docFormat: '',
        docScope: '',
        docDeliveryDate: '',
        sampleFile: '',
        feasibilityStage: '',
        feasibilityAudience: '',
        feasibilityFocus: '',
        feasibilityTimeline: '',
        ipCategory: '',
        ipSubOption: '',
        ipJurisdiction: '',
        ipTimeline: '',
        ipDocument: '',
        webType: '',
        webNeed: '',
        webPages: '',
        webFeatures: '',
        webOtherFeature: '',
        webHosting: '',
        webDesign: '',
        webReferenceUrl: '',
        socialNeed: '',
        socialPlatform: '',
        socialStatus: '',
        socialObjective: '',
        socialDuration: '',
        generalFocus: '',
        generalProfile: '',
        generalContactMode: '',
        generalTimeline: '',
        paymentMethod: '',
        upiId: '',
      }));
    }
  }, [selectedService, selectionNonce]);

  const isProjectService = service === PROJECT_SERVICE;
  const isReadyMadeProject = isProjectService && projectType === 'Ready-Made Project';
  const isCustomProjectSelected = isProjectService && projectType === CUSTOM_PROJECT_TYPE;
  const isDocumentationOrder = service === DOC_SERVICE;
  const isFeasibilityOrder = service === FEASIBILITY_SERVICE;
  const isFeasibilityReportPaid = isFeasibilityOrder && feasibilityDetailedReport;
  const isIpSupportOrder = service === IP_SERVICE;
  const isWebDevOrder = service === WEB_SERVICE;
  const isSocialOrder = service === SOCIAL_SERVICE;
  const isQuotationEligible =
    isCustomProjectSelected || isIpSupportOrder || isWebDevOrder || isSocialOrder;
  const activeRequestQuotation = requestQuotation && isQuotationEligible;
  const isCustomProjectCall = isCustomProjectSelected && !activeRequestQuotation;
  const isGeneralOrder = service === GENERAL_SERVICE;
  const isReadyMadePaidOrder = isReadyMadeProject && Boolean(selectedReadyProject);
  const isPaidOrder =
    isCustomProjectCall || isDocumentationOrder || isFeasibilityReportPaid || isReadyMadePaidOrder;
  const activeFeeInr = isDocumentationOrder
    ? DOC_FEE_INR
    : isFeasibilityReportPaid
      ? FEASIBILITY_REPORT_FEE_INR
      : isReadyMadePaidOrder && selectedReadyProject
        ? selectedReadyProject.priceInr
        : CALL_FEE_INR;
  const activePaymentMethod = paymentMethod || (razorpayConfig.razorpayConfigured ? 'UPI' : '');

  useEffect(() => {
    setQrSession(null);
    setQrError('');
  }, [
    service,
    projectType,
    selectedReadyProject?.id,
    callDate,
    callSlot,
    docType,
    feasibilityDetailedReport,
    email,
    phone,
  ]);

  useEffect(() => {
    if (!isCustomProjectCall || !callDate) {
      return;
    }

    let cancelled = false;

    fetch(`/api/slots?date=${encodeURIComponent(callDate)}`)
      .then((res) => res.json())
      .then((data: { ok?: boolean; bookedSlots?: string[] }) => {
        if (cancelled) return;
        const booked = Array.isArray(data.bookedSlots) ? data.bookedSlots : [];
        setBookedSlots(booked);
        if (booked.includes(callSlot)) {
          setCallSlot('');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setBookedSlots([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isCustomProjectCall, callDate]);

  function scrollSlotRail(direction: -1 | 1) {
    const rail = slotRailRef.current;
    if (!rail) return;
    rail.scrollBy({ left: direction * 260, behavior: 'smooth' });
  }

  function handleSelectReadyMadeProject(project: ReadyMadeProject) {
    setProjectType('Ready-Made Project');
    setProjectDomain(project.enquiryDomain);
    setProjectLevel(project.enquiryLevel);
    setSelectedReadyProject(project);
    setMessage((prev) => {
      const trimmed = prev.trim();
      const summaryLine = `Ready-Made Project [${project.id}]: ${project.title} (${project.level} · ${project.discipline}).`;
      if (!trimmed || trimmed.startsWith('Ready-Made Project [RM-')) {
        return summaryLine;
      }
      return `${summaryLine}\n${trimmed}`;
    });
    setFieldErrors((prev) => ({
      ...prev,
      projectType: '',
      projectDomain: '',
      projectLevel: '',
      selectedReadyProject: '',
      message: '',
    }));
    setReadyMadePageOpen(false);
    setActiveBriefGroup('projectTimeline');
  }

  function toggleWebFeature(feature: string) {
    setWebFeatures((prev) => {
      const exists = prev.includes(feature);
      const next = exists ? prev.filter((item) => item !== feature) : [...prev, feature];
      if (!next.includes('Other')) {
        setWebOtherFeature('');
      }
      return next;
    });
    if (fieldErrors.webFeatures || fieldErrors.webOtherFeature) {
      setFieldErrors((prev) => ({ ...prev, webFeatures: '', webOtherFeature: '' }));
    }
  }

  function readValidatedDocumentFile(
    event: ChangeEvent<HTMLInputElement>,
    errorKey: 'sampleFile' | 'ipDocument',
    onLoaded: (payload: SampleFilePayload | null) => void,
  ) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    const lowerName = file.name.toLowerCase();
    const hasAllowedExt = ALLOWED_SAMPLE_EXTS.some((ext) => lowerName.endsWith(ext));
    if (!hasAllowedExt) {
      onLoaded(null);
      event.target.value = '';
      setFieldErrors((prev) => ({
        ...prev,
        [errorKey]: 'Allowed formats: .pdf, .doc, .docx, .ppt, .pptx',
      }));
      return;
    }
    if (file.size === 0 || file.size > MAX_SAMPLE_BYTES) {
      onLoaded(null);
      event.target.value = '';
      setFieldErrors((prev) => ({
        ...prev,
        [errorKey]: 'File size must be under 2 MB.',
      }));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      const base64 = commaIdx >= 0 ? result.slice(commaIdx + 1) : '';
      if (!base64) {
        onLoaded(null);
        setFieldErrors((prev) => ({
          ...prev,
          [errorKey]: 'Could not read the selected file.',
        }));
        return;
      }
      onLoaded({ name: file.name, data: base64 });
      setFieldErrors((prev) => ({ ...prev, [errorKey]: '' }));
    };
    reader.onerror = () => {
      onLoaded(null);
      setFieldErrors((prev) => ({
        ...prev,
        [errorKey]: 'Could not read the selected file.',
      }));
    };
    reader.readAsDataURL(file);
  }

  function runValidation() {
    const errors = validateClient({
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
      selectedReadyProjectId: selectedReadyProject?.id ?? '',
      callDate,
      callSlot,
      docType,
      docPurpose,
      docFormat,
      docScope,
      docDeliveryDate,
      sampleFile,
      feasibilityStage,
      feasibilityAudience,
      feasibilityFocus,
      feasibilityTimeline,
      feasibilityDetailedReport,
      ipCategory,
      ipSubOption,
      ipJurisdiction,
      ipTimeline,
      ipDocument,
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
      requestQuotation,
      useRazorpay: razorpayConfig.razorpayConfigured,
      paymentMethod: activePaymentMethod,
      upiId,
      message,
    });
    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      const firstErrorGroup = [
        'projectType',
        'projectDomain',
        'projectLevel',
        'projectTimeline',
        'docType',
        'docPurpose',
        'docFormat',
        'docScope',
        'feasibilityStage',
        'feasibilityAudience',
        'feasibilityFocus',
        'feasibilityTimeline',
        'ipCategory',
        'ipSubOption',
        'ipJurisdiction',
        'ipTimeline',
        'webType',
        'webNeed',
        'webPages',
        'webFeatures',
        'webHosting',
        'webDesign',
        'socialNeed',
        'socialPlatform',
        'socialStatus',
        'socialObjective',
        'socialDuration',
        'generalFocus',
        'generalProfile',
        'generalContactMode',
        'generalTimeline',
      ].find((key) => Boolean(errors[key]));
      if (firstErrorGroup) {
        setActiveBriefGroup(firstErrorGroup);
      }
      return false;
    }
    return true;
  }

  function buildBasePayload(): Record<string, unknown> {
    const isReadyMadeSubmit = isProjectService && projectType === 'Ready-Made Project';
    return {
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
      ...(isProjectService
        ? {
            projectType,
            projectDomain,
            projectLevel,
            projectTimeline,
            ...(isReadyMadeSubmit && selectedReadyProject
              ? {
                  selectedProjectId: selectedReadyProject.id,
                  selectedProjectTitle: selectedReadyProject.title,
                }
              : {}),
          }
        : {}),
      ...(isCustomProjectCall
        ? {
            callDate,
            callSlot,
          }
        : {}),
      ...(isDocumentationOrder && sampleFile
        ? {
            docType,
            docPurpose,
            docFormat,
            docScope,
            docDeliveryDate,
            sampleFileName: sampleFile.name,
            sampleFileData: sampleFile.data,
          }
        : {}),
      ...(isFeasibilityOrder
        ? {
            feasibilityStage,
            feasibilityAudience,
            feasibilityFocus,
            feasibilityTimeline,
            feasibilityDetailedReport,
          }
        : {}),
      ...(isIpSupportOrder && ipDocument
        ? {
            ipCategory,
            ipSubOption,
            ipJurisdiction,
            ipTimeline,
            ipDocumentName: ipDocument.name,
            ipDocumentData: ipDocument.data,
          }
        : {}),
      ...(isWebDevOrder
        ? {
            webType,
            webNeed,
            webPages,
            webFeatures,
            ...(webFeatures.includes('Other') && webOtherFeature.trim()
              ? { webOtherFeature: webOtherFeature.trim() }
              : {}),
            webHosting,
            webDesign,
            ...(webDesign === 'Have a Reference Website' && webReferenceUrl.trim()
              ? { webReferenceUrl: webReferenceUrl.trim() }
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
      ...(activeRequestQuotation ? { requestQuotation: true } : {}),
      ...(isPaidOrder && !razorpayConfig.razorpayConfigured
        ? {
            paymentMethod: activePaymentMethod,
            ...(activePaymentMethod === 'UPI' && upiId.trim() ? { upiId: upiId.trim() } : {}),
          }
        : {}),
      message,
    };
  }

  function applyContactSuccess(data: { referenceId?: string; message?: string }) {
    const isReadyMadeSubmit = isProjectService && projectType === 'Ready-Made Project';
    if (isCustomProjectCall && callSlot) {
      setBookedSlots((prev) => (prev.includes(callSlot) ? prev : [...prev, callSlot]));
    }
    if (isReadyMadeSubmit && data.referenceId) {
      onReadyOrderPlaced?.(data.referenceId);
    }
    setStatus('success');
    setFeedback(data.message || 'Your enquiry has been received.');
    setName('');
    setEmail('');
    setPhone('');
    setWhatsapp('');
    setCity('');
    setAddress('');
    setPincode('');
    setQualification('');
    setQualificationStream('');
    setOrganizationName('');
    setService('');
    setCallDate(minDate);
    setDocDeliveryDate(minDate);
    resetConditionalState();
    setMessage('');
    setFieldErrors({});
  }

  async function handleGenerateContactQr() {
    if (!isPaidOrder || !razorpayConfig.razorpayConfigured) return;
    setQrError('');
    if (!runValidation()) {
      setQrError('Please fill in the highlighted required fields above first to generate the QR code.');
      return;
    }

    setQrLoading(true);
    try {
      const response = await fetch('/api/contact/razorpay-qr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildBasePayload()),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        fieldErrors?: Record<string, string>;
        qrId?: string;
        qrType?: 'razorpay_qr' | 'payment_link';
        imageUrl?: string;
        shortUrl?: string;
        amountPaise?: number;
        feeInr?: number;
      };
      if (
        !response.ok ||
        !data.ok ||
        !data.qrId ||
        !data.imageUrl ||
        !data.amountPaise ||
        !data.feeInr
      ) {
        if (data.fieldErrors) {
          setFieldErrors(data.fieldErrors);
        }
        if (response.status === 409 && callSlot) {
          setBookedSlots((prev) => (prev.includes(callSlot) ? prev : [...prev, callSlot]));
          setCallSlot('');
        }
        setQrError(data.error || 'Unable to generate payment QR code.');
        return;
      }

      setQrSession({
        qrId: data.qrId,
        qrType: data.qrType === 'razorpay_qr' ? 'razorpay_qr' : 'payment_link',
        imageUrl: data.imageUrl,
        shortUrl: data.shortUrl,
        amountPaise: data.amountPaise,
        feeInr: data.feeInr,
      });
    } catch {
      setQrError('Network error while generating payment QR code.');
    } finally {
      setQrLoading(false);
    }
  }

  async function handleVerifyContactQr(qrId: string) {
    if (qrVerifying || status === 'submitting') return;
    setQrVerifying(true);
    setQrError('');
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...buildBasePayload(),
          razorpayQrId: qrId,
        }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        referenceId?: string;
        error?: string;
        message?: string;
        fieldErrors?: Record<string, string>;
      };

      if (!response.ok || !data.ok) {
        if (data.fieldErrors) {
          setFieldErrors(data.fieldErrors);
        }
        if (response.status === 409 && callSlot) {
          setBookedSlots((prev) => (prev.includes(callSlot) ? prev : [...prev, callSlot]));
          setCallSlot('');
        }
        setQrError(data.error || 'QR payment not received yet. Complete payment and verify again.');
        return;
      }

      applyContactSuccess(data);
    } catch {
      setQrError('Network error while verifying QR payment. Please try again.');
    } finally {
      setQrVerifying(false);
    }
  }

  const verifyQrRef = useRef(handleVerifyContactQr);
  verifyQrRef.current = handleVerifyContactQr;

  useEffect(() => {
    if (
      !qrSession ||
      !razorpayConfig.razorpayConfigured ||
      !isPaidOrder ||
      activePaymentMethod !== 'UPI' ||
      qrVerifying ||
      status === 'submitting'
    ) {
      return;
    }

    const emailParam = encodeURIComponent(email.trim().toLowerCase());
    const phoneParam = encodeURIComponent(phone.trim());
    const intervalId = window.setInterval(() => {
      fetch(
        `/api/payments/razorpay-qr/${encodeURIComponent(qrSession.qrId)}/status?email=${emailParam}&phone=${phoneParam}`,
        { cache: 'no-store' },
      )
        .then((r) => r.json())
        .then((data: { ok?: boolean; paid?: boolean }) => {
          if (data.ok && data.paid) {
            void verifyQrRef.current(qrSession.qrId);
          }
        })
        .catch(() => {
          // Ignore transient poll error
        });
    }, 4000);

    return () => window.clearInterval(intervalId);
  }, [
    qrSession,
    razorpayConfig.razorpayConfigured,
    isPaidOrder,
    activePaymentMethod,
    qrVerifying,
    status,
    email,
    phone,
  ]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!runValidation()) {
      setStatus('error');
      setFeedback('Please correct the highlighted fields before continuing.');
      return;
    }

    const isReadyMadeSubmit = isProjectService && projectType === 'Ready-Made Project';
    setStatus('submitting');
    setFeedback('');

    const basePayload = buildBasePayload();

    try {
      let finalPayload = basePayload;

      if (isPaidOrder && razorpayConfig.razorpayConfigured) {
        const orderRes = await fetch('/api/contact/razorpay-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(basePayload),
        });
        const orderData = (await orderRes.json()) as {
          ok?: boolean;
          error?: string;
          fieldErrors?: Record<string, string>;
          keyId?: string;
          orderId?: string;
          amount?: number;
          currency?: string;
        };

        if (!orderRes.ok || !orderData.ok || !orderData.keyId || !orderData.orderId || !orderData.amount) {
          if (orderData.fieldErrors) {
            setFieldErrors(orderData.fieldErrors);
          }
          if (orderRes.status === 409 && callSlot) {
            setBookedSlots((prev) => (prev.includes(callSlot) ? prev : [...prev, callSlot]));
            setCallSlot('');
          }
          setStatus('error');
          setFeedback(orderData.error || 'Unable to start payment checkout. Please try again.');
          return;
        }

        const checkoutDescription = isDocumentationOrder
          ? `Documentation Order (${docType})`
          : isFeasibilityReportPaid
            ? 'Detailed Feasibility Report'
            : isReadyMadeSubmit && selectedReadyProject
              ? selectedReadyProject.title
              : `1:1 Project Consultation (${callDate})`;

        let rzpResult;
        try {
          rzpResult = await openRazorpayCheckout({
            keyId: orderData.keyId,
            orderId: orderData.orderId,
            amount: orderData.amount,
            currency: orderData.currency || 'INR',
            description: checkoutDescription,
            preferredMethod: toRazorpayMethod(activePaymentMethod),
            prefill: {
              name: name.trim(),
              email: email.trim(),
              contact: phone.trim(),
            },
            notes: {
              service,
              paymentMode: activePaymentMethod,
              ...(isReadyMadeSubmit && selectedReadyProject
                ? { projectId: selectedReadyProject.id }
                : {}),
            },
          });
        } catch (rzpErr) {
          const rzpMsg =
            rzpErr instanceof Error ? rzpErr.message : 'Unable to complete payment checkout.';
          setStatus('error');
          setFeedback(
            rzpMsg === 'RAZORPAY_DISMISSED'
              ? 'Payment popup was closed before completion. Your form details are preserved so you can retry.'
              : rzpMsg,
          );
          return;
        }

        finalPayload = {
          ...basePayload,
          razorpayOrderId: rzpResult.razorpayOrderId,
          razorpayPaymentId: rzpResult.razorpayPaymentId,
          razorpaySignature: rzpResult.razorpaySignature,
        };
      }

      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(finalPayload),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        referenceId?: string;
        error?: string;
        message?: string;
        fieldErrors?: Record<string, string>;
      };

      if (!response.ok || !data.ok) {
        if (data.fieldErrors) {
          setFieldErrors(data.fieldErrors);
        }
        if (response.status === 409 && callSlot) {
          setBookedSlots((prev) => (prev.includes(callSlot) ? prev : [...prev, callSlot]));
          setCallSlot('');
        }
        setStatus('error');
        setFeedback(data.error || 'Unable to confirm your request. Please try again.');
        return;
      }

      applyContactSuccess(data);
    } catch {
      setStatus('error');
      setFeedback('Network error while submitting. Please check your connection and try again.');
    }
  }

  interface BriefGroupConfig {
    key: string;
    label: string;
    errorKey: string;
    value: string | string[];
    options: readonly string[];
    multi?: boolean;
    fallbackKey?: string;
    onSelect: (option: string) => void;
  }

  function renderInlineBriefGrid(groups: BriefGroupConfig[]) {
    return (
      <div className="grid grid-cols-1 gap-x-3.5 gap-y-3 sm:grid-cols-2">
        {groups.map((group, idx) => {
          const isLastOdd = groups.length % 2 === 1 && idx === groups.length - 1;
          const hasError = Boolean(fieldErrors[group.errorKey]);
          const cleanLabel = group.label.replace(/\?$/, '').toLowerCase();
          const isDisabled = group.options.length === 0 && Boolean(group.fallbackKey);
          const placeholderText = isDisabled
            ? 'Select category first...'
            : group.key === 'webNeed' || group.key === 'socialNeed'
              ? 'Select what you need...'
              : `Select ${cleanLabel}...`;

          if (group.multi) {
            const selectedArray = Array.isArray(group.value) ? group.value : [];
            const selectedText = selectedArray.join(', ');
            const isOpen = activeBriefGroup === group.key;

            return (
              <div
                key={group.key}
                ref={multiDropdownRef}
                className={`relative ${isLastOdd ? 'sm:col-span-2' : ''}`}
              >
                <label
                  id={`brief-${group.key}-label`}
                  htmlFor={`enquiry-brief-${group.key}`}
                  className="block text-[11px] font-semibold tracking-wide text-[#D4D4D4]"
                >
                  {group.label} <span className="text-[#EFA573]">*</span>
                </label>
                <div className="relative mt-1">
                  <button
                    id={`enquiry-brief-${group.key}`}
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={isOpen}
                    aria-labelledby={`brief-${group.key}-label`}
                    aria-invalid={hasError}
                    onClick={() =>
                      setActiveBriefGroup((prev) => (prev === group.key ? null : group.key))
                    }
                    className={`flex h-[42px] w-full cursor-pointer items-center justify-between rounded-md border bg-[#0D0D10] px-3.5 pr-9 text-left text-[13px] font-medium transition-colors focus:border-[#E15F09] focus:outline-none focus:ring-2 focus:ring-[#E15F09]/25 ${
                      hasError
                        ? 'border-[#FCA5A5] text-white'
                        : selectedText
                          ? 'border-[#C45308]/75 text-white hover:border-[#E15F09]'
                          : 'border-white/15 text-white/45 hover:border-white/35'
                    }`}
                  >
                    <span className="truncate">{selectedText || placeholderText}</span>
                  </button>
                  <ChevronDown
                    className={`pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#EFA573] transition-transform duration-150 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </div>

                {isOpen && (
                  <div
                    role="group"
                    aria-labelledby={`brief-${group.key}-label`}
                    className="absolute left-0 right-0 top-full z-30 mt-1 space-y-1 rounded-md border border-[#C45308]/65 bg-[#0B0B0D] p-2 shadow-[0_14px_30px_rgba(0,0,0,0.65)]"
                  >
                    {group.options.map((option) => {
                      const isSelected = selectedArray.includes(option);
                      return (
                        <button
                          key={option}
                          type="button"
                          role="checkbox"
                          aria-checked={isSelected}
                          onClick={() => {
                            group.onSelect(option);
                            if (fieldErrors[group.errorKey]) {
                              setFieldErrors((prev) => ({
                                ...prev,
                                [group.errorKey]: '',
                              }));
                            }
                          }}
                          className={`flex w-full cursor-pointer touch-manipulation items-center gap-2.5 rounded px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                            isSelected
                              ? 'bg-[#C45308]/25 text-white'
                              : 'text-[#D4D4D4] hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border ${
                              isSelected
                                ? 'border-[#E15F09] bg-[#C45308]/40'
                                : 'border-white/35 bg-transparent'
                            }`}
                          >
                            <span
                              className={`h-2 w-2 rounded-[1px] bg-[#E15F09] transition-transform duration-150 ${
                                isSelected ? 'scale-100' : 'scale-0'
                              }`}
                            />
                          </span>
                          <span>{option}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {hasError && (
                  <p className="mt-1 text-[11px] font-medium text-[#FCA5A5]">
                    {fieldErrors[group.errorKey]}
                  </p>
                )}
              </div>
            );
          }

          const selectedValue = typeof group.value === 'string' ? group.value : '';

          return (
            <div key={group.key} className={isLastOdd ? 'sm:col-span-2' : undefined}>
              <label
                htmlFor={`enquiry-brief-${group.key}`}
                className="block text-[11px] font-semibold tracking-wide text-[#D4D4D4]"
              >
                {group.label} <span className="text-[#EFA573]">*</span>
              </label>
              <div className="relative mt-1">
                <select
                  id={`enquiry-brief-${group.key}`}
                  name={group.key}
                  required
                  aria-required="true"
                  disabled={isDisabled}
                  value={selectedValue}
                  onChange={(e) => {
                    group.onSelect(e.target.value);
                    if (fieldErrors[group.errorKey]) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        [group.errorKey]: '',
                      }));
                    }
                  }}
                  aria-invalid={hasError}
                  className={`h-[42px] w-full cursor-pointer appearance-none rounded-md border bg-[#0D0D10] px-3.5 pr-9 text-[13px] font-medium transition-colors focus:border-[#E15F09] focus:outline-none focus:ring-2 focus:ring-[#E15F09]/25 disabled:cursor-not-allowed disabled:opacity-55 ${
                    hasError
                      ? 'border-[#FCA5A5] text-white'
                      : selectedValue
                        ? 'border-[#C45308]/75 text-white hover:border-[#E15F09]'
                        : 'border-white/15 text-white/45 hover:border-white/35'
                  }`}
                >
                  <option value="" className="bg-[#0B0B0D] text-[#9CA3AF]">
                    {placeholderText}
                  </option>
                  {group.options.map((option) => (
                    <option key={option} value={option} className="bg-[#0B0B0D] text-white">
                      {option}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#EFA573]"
                  aria-hidden="true"
                />
              </div>
              {hasError && (
                <p className="mt-1 text-[11px] font-medium text-[#FCA5A5]">
                  {fieldErrors[group.errorKey]}
                </p>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  function renderQuotationOptionBox(scopeLabel: string) {
    return (
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-white/15 bg-[#121216] px-3.5 py-2.5">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-white">
            Request Formal Quotation · {scopeLabel}
          </p>
          <p className="text-[11px] text-[#B4B4B4]">
            Receive an approved cost &amp; delivery date in your Login area before paying.
          </p>
        </div>
        <button
          type="button"
          aria-pressed={activeRequestQuotation}
          onClick={() => {
            const next = !requestQuotation;
            setRequestQuotation(next);
            if (next) {
              setPaymentMethod('');
              setUpiId('');
              setFieldErrors((prev) => ({
                ...prev,
                callDate: '',
                callSlot: '',
                paymentMethod: '',
                upiId: '',
              }));
            }
          }}
          className={`inline-flex shrink-0 cursor-pointer touch-manipulation items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-semibold transition-all duration-150 ease-out active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E15F09] ${
            activeRequestQuotation
              ? 'border-[#E15F09] bg-[#C45308] text-white shadow-[0_0_12px_rgba(196,83,8,0.28)]'
              : 'border-[#C45308] bg-[#C45308]/20 text-[#EFA573] hover:bg-[#C45308] hover:text-white'
          }`}
        >
          {activeRequestQuotation ? (
            <span>Quotation Option Selected</span>
          ) : (
            <span>Request Quotation</span>
          )}
        </button>
      </div>
    );
  }

  return (
    <section
      ref={contactSectionRef}
      id="contact"
      className="relative overflow-hidden border-t border-white/12 bg-[#050506] bg-engineering-grid pt-16 pb-10 text-white sm:pt-20 sm:pb-12 lg:pt-24 lg:pb-14"
    >
      {/* Layered architectural dark grain & subtle breathing copper vignette texture */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.065)_1px,transparent_1px)] [background-size:20px_20px] opacity-65"
      />
      <motion.div
        aria-hidden="true"
        animate={
          prefersReducedMotion
            ? undefined
            : { opacity: [0.68, 1, 0.68], scale: [1, 1.05, 1] }
        }
        transition={
          prefersReducedMotion
            ? undefined
            : { duration: 9, repeat: Infinity, ease: 'easeInOut' }
        }
        className="pointer-events-none absolute inset-0 origin-top-right bg-[radial-gradient(ellipse_at_top_right,rgba(196,83,8,0.18),transparent_56%)]"
      />

      <div className="relative z-10 mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          <Reveal direction="up" delay={0.04} className="min-w-0 lg:col-span-6">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="relative flex flex-col justify-between text-white"
            >
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              >
                <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl [text-wrap:balance]">
                  Get In Touch
                </h2>
                <motion.div
                  aria-hidden="true"
                  initial={prefersReducedMotion ? false : { scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ duration: 0.55, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                  className="mt-4 h-[2px] w-14 origin-left bg-[#C45308]"
                />
                <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#B4B4B4]">
                  Share what you are building, your timeline, and which service you need. We review every enquiry directly.
                </p>
              </motion.div>

              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.52, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
                className="mt-6 grid grid-cols-1 gap-x-3.5 gap-y-3 sm:grid-cols-2"
              >
                <div className="sm:col-span-2">
                  <label
                    htmlFor="enquiry-name"
                    className="block text-[11px] font-semibold tracking-wide text-[#D4D4D4]"
                  >
                    Name <span className="text-[#EFA573]">*</span>
                  </label>
                  <input
                    id="enquiry-name"
                    name="name"
                    type="text"
                    pattern="[A-Za-z ]+"
                    maxLength={100}
                    required
                    aria-required="true"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => {
                      const sanitized = e.target.value.replace(/[^A-Za-z ]/g, '');
                      setName(sanitized);
                      if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: '' }));
                    }}
                    placeholder="Name"
                    aria-invalid={Boolean(fieldErrors.name)}
                    className={`mt-1 h-[42px] w-full rounded-md border bg-[#0D0D10] px-3.5 text-[13px] text-white placeholder:text-white/40 transition-colors focus:border-[#E15F09] focus:outline-none focus:ring-2 focus:ring-[#E15F09]/25 ${
                      fieldErrors.name
                        ? 'border-[#FCA5A5]'
                        : name.trim()
                          ? 'border-[#C45308]/75 hover:border-[#E15F09]'
                          : 'border-white/15 hover:border-[#E15F09]'
                    }`}
                  />
                  {fieldErrors.name && (
                    <p className="mt-0.5 text-[11px] font-medium text-[#FCA5A5]">{fieldErrors.name}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="enquiry-phone"
                    className="block text-[11px] font-semibold tracking-wide text-[#D4D4D4]"
                  >
                    Phone <span className="text-[#EFA573]">*</span>
                  </label>
                  <input
                    id="enquiry-phone"
                    name="phone"
                    type="tel"
                    inputMode="numeric"
                    pattern="\d{10}"
                    maxLength={10}
                    required
                    aria-required="true"
                    autoComplete="tel-national"
                    value={phone}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setPhone(digits);
                      if (fieldErrors.phone) setFieldErrors((prev) => ({ ...prev, phone: '' }));
                    }}
                    placeholder="Phone"
                    aria-invalid={Boolean(fieldErrors.phone)}
                    className={`mt-1 h-[42px] w-full rounded-md border bg-[#0D0D10] px-3.5 text-[13px] text-white placeholder:text-white/40 transition-colors focus:border-[#E15F09] focus:outline-none focus:ring-2 focus:ring-[#E15F09]/25 ${
                      fieldErrors.phone
                        ? 'border-[#FCA5A5]'
                        : phone.trim()
                          ? 'border-[#C45308]/75 hover:border-[#E15F09]'
                          : 'border-white/15 hover:border-[#E15F09]'
                    }`}
                  />
                  {fieldErrors.phone && (
                    <p className="mt-0.5 text-[11px] font-medium text-[#FCA5A5]">{fieldErrors.phone}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="enquiry-email"
                    className="block text-[11px] font-semibold tracking-wide text-[#D4D4D4]"
                  >
                    Email <span className="text-[#EFA573]">*</span>
                  </label>
                  <input
                    id="enquiry-email"
                    name="email"
                    type="email"
                    required
                    aria-required="true"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
                    }}
                    placeholder="Email"
                    aria-invalid={Boolean(fieldErrors.email)}
                    className={`mt-1 h-[42px] w-full rounded-md border bg-[#0D0D10] px-3.5 text-[13px] text-white placeholder:text-white/40 transition-colors focus:border-[#E15F09] focus:outline-none focus:ring-2 focus:ring-[#E15F09]/25 ${
                      fieldErrors.email
                        ? 'border-[#FCA5A5]'
                        : email.trim()
                          ? 'border-[#C45308]/75 hover:border-[#E15F09]'
                          : 'border-white/15 hover:border-[#E15F09]'
                    }`}
                  />
                  {fieldErrors.email && (
                    <p className="mt-0.5 text-[11px] font-medium text-[#FCA5A5]">{fieldErrors.email}</p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="enquiry-whatsapp"
                      className="block text-[11px] font-semibold tracking-wide text-[#D4D4D4]"
                    >
                      WhatsApp Number
                    </label>
                    {phone.trim() && (
                      <button
                        type="button"
                        onClick={() => {
                          setWhatsapp(phone);
                          if (fieldErrors.whatsapp) {
                            setFieldErrors((prev) => ({ ...prev, whatsapp: '' }));
                          }
                        }}
                        className="cursor-pointer touch-manipulation text-[10px] font-medium text-[#EFA573] transition-all duration-150 hover:text-white active:scale-95"
                      >
                        Same as Phone
                      </button>
                    )}
                  </div>
                  <input
                    id="enquiry-whatsapp"
                    name="whatsapp"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={whatsapp}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setWhatsapp(digits);
                      if (fieldErrors.whatsapp) {
                        setFieldErrors((prev) => ({ ...prev, whatsapp: '' }));
                      }
                    }}
                    placeholder="9876543210 (optional)"
                    aria-invalid={Boolean(fieldErrors.whatsapp)}
                    className={`mt-1 h-[42px] w-full rounded-md border bg-[#0D0D10] px-3.5 text-[13px] text-white placeholder:text-white/40 transition-colors focus:border-[#E15F09] focus:outline-none focus:ring-2 focus:ring-[#E15F09]/25 ${
                      fieldErrors.whatsapp
                        ? 'border-[#FCA5A5]'
                        : whatsapp.trim()
                          ? 'border-[#C45308]/75 hover:border-[#E15F09]'
                          : 'border-white/15 hover:border-[#E15F09]'
                    }`}
                  />
                  {fieldErrors.whatsapp && (
                    <p className="mt-0.5 text-[11px] font-medium text-[#FCA5A5]">
                      {fieldErrors.whatsapp}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="enquiry-city"
                    className="block text-[11px] font-semibold tracking-wide text-[#D4D4D4]"
                  >
                    City <span className="text-[#EFA573]">*</span>
                  </label>
                  <input
                    id="enquiry-city"
                    name="city"
                    type="text"
                    required
                    aria-required="true"
                    autoComplete="address-level2"
                    value={city}
                    onChange={(e) => {
                      setCity(e.target.value);
                      if (fieldErrors.city) setFieldErrors((prev) => ({ ...prev, city: '' }));
                    }}
                    placeholder="e.g. Pune, Mumbai, Bengaluru"
                    aria-invalid={Boolean(fieldErrors.city)}
                    className={`mt-1 h-[42px] w-full rounded-md border bg-[#0D0D10] px-3.5 text-[13px] text-white placeholder:text-white/40 transition-colors focus:border-[#E15F09] focus:outline-none focus:ring-2 focus:ring-[#E15F09]/25 ${
                      fieldErrors.city
                        ? 'border-[#FCA5A5]'
                        : city.trim()
                          ? 'border-[#C45308]/75 hover:border-[#E15F09]'
                          : 'border-white/15 hover:border-[#E15F09]'
                    }`}
                  />
                  {fieldErrors.city && (
                    <p className="mt-0.5 text-[11px] font-medium text-[#FCA5A5]">{fieldErrors.city}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="enquiry-address"
                    className="block text-[11px] font-semibold tracking-wide text-[#D4D4D4]"
                  >
                    Address {isReadyMadeProject && <span className="text-[#EFA573]">*</span>}
                  </label>
                  <input
                    id="enquiry-address"
                    name="address"
                    type="text"
                    required={isReadyMadeProject}
                    aria-required={isReadyMadeProject}
                    autoComplete="street-address"
                    value={address}
                    onChange={(e) => {
                      setAddress(e.target.value);
                      if (fieldErrors.address) setFieldErrors((prev) => ({ ...prev, address: '' }));
                    }}
                    placeholder={
                      isReadyMadeProject
                        ? 'Street, area, landmark, PIN code'
                        : 'Street, area, PIN code (optional)'
                    }
                    aria-invalid={Boolean(fieldErrors.address)}
                    className={`mt-1 h-[42px] w-full rounded-md border bg-[#0D0D10] px-3.5 text-[13px] text-white placeholder:text-white/40 transition-colors focus:border-[#E15F09] focus:outline-none focus:ring-2 focus:ring-[#E15F09]/25 ${
                      fieldErrors.address
                        ? 'border-[#FCA5A5]'
                        : address.trim()
                          ? 'border-[#C45308]/75 hover:border-[#E15F09]'
                          : 'border-white/15 hover:border-[#E15F09]'
                    }`}
                  />
                  {fieldErrors.address && (
                    <p className="mt-0.5 text-[11px] font-medium text-[#FCA5A5]">{fieldErrors.address}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="enquiry-pincode"
                    className="block text-[11px] font-semibold tracking-wide text-[#D4D4D4]"
                  >
                    Pincode <span className="text-[#EFA573]">*</span>
                  </label>
                  <input
                    id="enquiry-pincode"
                    name="pincode"
                    type="text"
                    inputMode="numeric"
                    pattern="\d{6}"
                    maxLength={6}
                    required
                    aria-required="true"
                    autoComplete="postal-code"
                    value={pincode}
                    onChange={(e) => {
                      const digits = e.target.value.replace(/\D/g, '').slice(0, 6);
                      setPincode(digits);
                      if (fieldErrors.pincode) setFieldErrors((prev) => ({ ...prev, pincode: '' }));
                    }}
                    placeholder="e.g. 411001"
                    aria-invalid={Boolean(fieldErrors.pincode)}
                    className={`mt-1 h-[42px] w-full rounded-md border bg-[#0D0D10] px-3.5 text-[13px] text-white placeholder:text-white/40 transition-colors focus:border-[#E15F09] focus:outline-none focus:ring-2 focus:ring-[#E15F09]/25 ${
                      fieldErrors.pincode
                        ? 'border-[#FCA5A5]'
                        : pincode.trim()
                          ? 'border-[#C45308]/75 hover:border-[#E15F09]'
                          : 'border-white/15 hover:border-[#E15F09]'
                    }`}
                  />
                  {fieldErrors.pincode && (
                    <p className="mt-0.5 text-[11px] font-medium text-[#FCA5A5]">{fieldErrors.pincode}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="enquiry-qualification"
                    className="block text-[11px] font-semibold tracking-wide text-[#D4D4D4]"
                  >
                    Your Profile <span className="text-[#EFA573]">*</span>
                  </label>
                  <div className="relative mt-1">
                    <select
                      id="enquiry-qualification"
                      name="qualification"
                      required
                      aria-required="true"
                      value={qualification}
                      onChange={(e) => {
                        setQualification(e.target.value);
                        if (fieldErrors.qualification) {
                          setFieldErrors((prev) => ({ ...prev, qualification: '' }));
                        }
                      }}
                      aria-invalid={Boolean(fieldErrors.qualification)}
                      className={`h-[42px] w-full cursor-pointer appearance-none rounded-md border bg-[#0D0D10] px-3.5 pr-9 text-[13px] font-medium transition-colors focus:border-[#E15F09] focus:outline-none focus:ring-2 focus:ring-[#E15F09]/25 ${
                        fieldErrors.qualification
                          ? 'border-[#FCA5A5] text-white'
                          : qualification
                            ? 'border-[#C45308]/75 text-white hover:border-[#E15F09]'
                            : 'border-white/15 text-white/45 hover:border-[#E15F09]'
                      }`}
                    >
                      <option value="" className="bg-[#0B0B0D] text-[#9CA3AF]">
                        Select profile...
                      </option>
                      {QUALIFICATION_OPTIONS.map((option) => (
                        <option key={option} value={option} className="bg-[#0B0B0D] text-white">
                          {option}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#EFA573]"
                      aria-hidden="true"
                    />
                  </div>
                  {fieldErrors.qualification && (
                    <p className="mt-0.5 text-[11px] font-medium text-[#FCA5A5]">
                      {fieldErrors.qualification}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="enquiry-stream"
                    className="block text-[11px] font-semibold tracking-wide text-[#D4D4D4]"
                  >
                    Your Field of Study / Work <span className="text-[#EFA573]">*</span>
                  </label>
                  <input
                    id="enquiry-stream"
                    name="qualificationStream"
                    type="text"
                    required
                    aria-required="true"
                    value={qualificationStream}
                    onChange={(e) => {
                      setQualificationStream(e.target.value);
                      if (fieldErrors.qualificationStream) {
                        setFieldErrors((prev) => ({ ...prev, qualificationStream: '' }));
                      }
                    }}
                    placeholder="e.g. Computer Engineering, Manufacturing, Marketing"
                    aria-invalid={Boolean(fieldErrors.qualificationStream)}
                    className={`mt-1 h-[42px] w-full rounded-md border bg-[#0D0D10] px-3.5 text-[13px] text-white placeholder:text-white/40 transition-colors focus:border-[#E15F09] focus:outline-none focus:ring-2 focus:ring-[#E15F09]/25 ${
                      fieldErrors.qualificationStream
                        ? 'border-[#FCA5A5]'
                        : qualificationStream.trim()
                          ? 'border-[#C45308]/75 hover:border-[#E15F09]'
                          : 'border-white/15 hover:border-[#E15F09]'
                    }`}
                  />
                  {fieldErrors.qualificationStream && (
                    <p className="mt-0.5 text-[11px] font-medium text-[#FCA5A5]">
                      {fieldErrors.qualificationStream}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="enquiry-organization"
                    className="block text-[11px] font-semibold tracking-wide text-[#D4D4D4]"
                  >
                    Name of Organization <span className="text-[#EFA573]">*</span>
                  </label>
                  <input
                    id="enquiry-organization"
                    name="organizationName"
                    type="text"
                    required
                    aria-required="true"
                    autoComplete="organization"
                    value={organizationName}
                    onChange={(e) => {
                      setOrganizationName(e.target.value);
                      if (fieldErrors.organizationName) {
                        setFieldErrors((prev) => ({ ...prev, organizationName: '' }));
                      }
                    }}
                    placeholder="School, college, or company name"
                    aria-invalid={Boolean(fieldErrors.organizationName)}
                    className={`mt-1 h-[42px] w-full rounded-md border bg-[#0D0D10] px-3.5 text-[13px] text-white placeholder:text-white/40 transition-colors focus:border-[#E15F09] focus:outline-none focus:ring-2 focus:ring-[#E15F09]/25 ${
                      fieldErrors.organizationName
                        ? 'border-[#FCA5A5]'
                        : organizationName.trim()
                          ? 'border-[#C45308]/75 hover:border-[#E15F09]'
                          : 'border-white/15 hover:border-[#E15F09]'
                    }`}
                  />
                  {fieldErrors.organizationName && (
                    <p className="mt-0.5 text-[11px] font-medium text-[#FCA5A5]">
                      {fieldErrors.organizationName}
                    </p>
                  )}
                </div>
              </motion.div>

              <div className="mt-3.5">
                <label
                  htmlFor="enquiry-service"
                  className="block text-[11px] font-semibold tracking-wide text-[#D4D4D4]"
                >
                  Service Required <span className="text-[#EFA573]">*</span>
                </label>
                <div className="relative mt-1">
                  <select
                    id="enquiry-service"
                    name="service"
                    required
                    aria-required="true"
                    value={service}
                    onChange={(e) => {
                      const nextService = e.target.value;
                      setService(nextService);
                      resetConditionalState();
                      setFieldErrors((prev) => ({
                        ...prev,
                        address: '',
                        service: '',
                        projectType: '',
                        projectDomain: '',
                        projectLevel: '',
                        projectTimeline: '',
                        callDate: '',
                        callSlot: '',
                        docType: '',
                        docPurpose: '',
                        docFormat: '',
                        docScope: '',
                        docDeliveryDate: '',
                        sampleFile: '',
                        feasibilityStage: '',
                        feasibilityAudience: '',
                        feasibilityFocus: '',
                        feasibilityTimeline: '',
                        ipCategory: '',
                        ipSubOption: '',
                        ipJurisdiction: '',
                        ipTimeline: '',
                        ipDocument: '',
                        webType: '',
                        webNeed: '',
                        webPages: '',
                        webFeatures: '',
                        webOtherFeature: '',
                        webHosting: '',
                        webDesign: '',
                        webReferenceUrl: '',
                        socialNeed: '',
                        socialPlatform: '',
                        socialStatus: '',
                        socialObjective: '',
                        socialDuration: '',
                        generalFocus: '',
                        generalProfile: '',
                        generalContactMode: '',
                        generalTimeline: '',
                        paymentMethod: '',
                        upiId: '',
                      }));
                    }}
                    aria-invalid={Boolean(fieldErrors.service)}
                    className={`h-[42px] w-full cursor-pointer appearance-none rounded-md border bg-[#0D0D10] px-3.5 pr-9 text-[13px] font-medium transition-colors focus:border-[#E15F09] focus:outline-none focus:ring-2 focus:ring-[#E15F09]/25 ${
                      fieldErrors.service
                        ? 'border-[#FCA5A5] text-white'
                        : service
                          ? 'border-[#C45308]/75 text-white hover:border-[#E15F09]'
                          : 'border-white/15 text-white/45 hover:border-white/35'
                    }`}
                  >
                    <option value="" className="bg-[#0B0B0D] text-[#9CA3AF]">
                      Select a service...
                    </option>
                    {SERVICE_OPTIONS.map((option) => (
                      <option key={option} value={option} className="bg-[#0B0B0D] text-white">
                        {option}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#EFA573]"
                    aria-hidden="true"
                  />
                </div>
                {fieldErrors.service && (
                  <p className="mt-1 text-[11px] font-medium text-[#FCA5A5]">{fieldErrors.service}</p>
                )}
              </div>

              {(isProjectService ||
                isDocumentationOrder ||
                isFeasibilityOrder ||
                isIpSupportOrder ||
                isWebDevOrder ||
                isSocialOrder ||
                isGeneralOrder) && (
                <motion.div
                  key={service}
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                >
                    {isProjectService && (
                <div className="mt-4 rounded-xl border border-white/15 border-l-[3px] border-l-[#C45308] bg-[#0B0B0E] p-4 shadow-[0_12px_30px_rgba(0,0,0,0.45)] sm:p-5">
                  <div className="mb-3.5 flex items-center gap-2 border-b border-white/12 pb-2.5">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#C45308]" aria-hidden="true" />
                    <span className="font-display text-sm font-extrabold tracking-wide text-white uppercase sm:text-base">
                      PROJECTS &amp; PROTOTYPING
                    </span>
                  </div>

                  {renderInlineBriefGrid([
                    {
                      key: 'projectType',
                      label: 'Project Option',
                      errorKey: 'projectType',
                      value: projectType,
                      options: ALLOWED_PROJECT_TYPES,
                      onSelect: (option) => {
                        setProjectType(option);
                        if (option === 'Ready-Made Project') {
                          setRequestQuotation(false);
                          setHasOpenedReadyMade(true);
                          setReadyMadePageOpen(true);
                        } else {
                          setSelectedReadyProject(null);
                          setFieldErrors((prev) => ({
                            ...prev,
                            address: '',
                            selectedReadyProject: '',
                          }));
                        }
                      },
                    },
                    {
                      key: 'projectDomain',
                      label: 'Domain',
                      errorKey: 'projectDomain',
                      value: projectDomain,
                      options: PROJECT_DOMAINS,
                      onSelect: (option) => setProjectDomain(option),
                    },
                    {
                      key: 'projectLevel',
                      label: 'Level',
                      errorKey: 'projectLevel',
                      value: projectLevel,
                      options: PROJECT_LEVELS,
                      onSelect: (option) => setProjectLevel(option),
                    },
                    {
                      key: 'projectTimeline',
                      label: 'Timeline',
                      errorKey: 'projectTimeline',
                      value: projectTimeline,
                      options: PROJECT_TIMELINES,
                      onSelect: (option) => setProjectTimeline(option),
                    },
                  ])}

                  {projectType === 'Ready-Made Project' && (
                    <div
                      className={`mt-3 rounded-lg border bg-[#121216] px-3.5 py-2.5 ${
                        fieldErrors.selectedReadyProject ? 'border-[#FCA5A5]' : 'border-[#C45308]/60'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2.5">
                        <div className="min-w-0 flex-1">
                          {selectedReadyProject ? (
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                              <span className="font-mono-tech text-[11px] font-semibold text-[#EFA573]">
                                {selectedReadyProject.id}
                              </span>
                              <span className="truncate font-semibold text-white">
                                {selectedReadyProject.title}
                              </span>
                              <span className="text-[11px] text-[#B4B4B4]">
                                ({selectedReadyProject.level} · {selectedReadyProject.discipline})
                              </span>
                              <span className="font-mono-tech text-xs font-bold text-[#EFA573]">
                                ₹{selectedReadyProject.priceInr.toLocaleString('en-IN')}
                              </span>
                            </div>
                          ) : (
                            <p className="text-xs text-[#B4B4B4]">
                              Explore ready-made models for School (1–12), Diploma &amp; B.E. / B.Tech.
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setHasOpenedReadyMade(true);
                            setReadyMadePageOpen(true);
                          }}
                          onMouseEnter={() => {
                            void loadReadyMadeProjectsPage();
                          }}
                          onFocus={() => {
                            void loadReadyMadeProjectsPage();
                          }}
                          className="inline-flex shrink-0 cursor-pointer touch-manipulation items-center gap-1.5 rounded-md border border-[#C45308] bg-[#C45308]/20 px-3 py-1.5 text-xs font-semibold text-[#EFA573] transition-all duration-150 hover:bg-[#C45308] hover:text-white active:scale-[0.98]"
                        >
                          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{selectedReadyProject ? 'Change Project' : 'Browse Ready-Made Projects'}</span>
                        </button>
                      </div>
                      {fieldErrors.selectedReadyProject && (
                        <p className="mt-1.5 text-xs font-medium text-[#FCA5A5]">
                          {fieldErrors.selectedReadyProject}
                        </p>
                      )}
                    </div>
                  )}

                  {isCustomProjectSelected && renderQuotationOptionBox('Build Custom Project')}

                  {isCustomProjectCall && (
                    <div className="mt-3 border-t border-white/12 pt-3">
                      <div className="flex items-center gap-2 pb-2">
                        <Clock className="h-3.5 w-3.5 text-[#EFA573]" aria-hidden="true" />
                        <span className="font-display text-xs font-bold tracking-wide text-white">
                          BOOK 1:1 CALL
                        </span>
                      </div>

                      <div className="grid grid-cols-1 items-start gap-3.5 sm:grid-cols-12">
                        <div className="sm:col-span-5">
                          <label
                            htmlFor="call-date"
                            className="flex h-6 items-center gap-1.5 text-xs font-medium text-[#D4D4D4]"
                          >
                            <Calendar className="h-3.5 w-3.5 text-[#EFA573]" aria-hidden="true" />
                            <span>
                              Call Date <span className="text-[#EFA573]">*</span>
                            </span>
                          </label>
                          <input
                            id="call-date"
                            name="callDate"
                            type="date"
                            required
                            aria-required="true"
                            min={minDate}
                            max={maxDate}
                            value={callDate}
                            onChange={(e) => {
                              setCallDate(e.target.value);
                              setCallSlot('');
                              if (fieldErrors.callDate || fieldErrors.callSlot) {
                                setFieldErrors((prev) => ({
                                  ...prev,
                                  callDate: '',
                                  callSlot: '',
                                }));
                              }
                            }}
                            aria-invalid={Boolean(fieldErrors.callDate)}
                            className={`mt-1.5 h-[40px] w-full rounded-md border bg-[#0D0D10] px-2.5 text-xs font-medium text-white [color-scheme:dark] focus:border-[#E15F09] focus:outline-none ${
                              fieldErrors.callDate ? 'border-[#FCA5A5]' : 'border-white/15'
                            }`}
                          />
                          {fieldErrors.callDate && (
                            <p className="mt-1 text-xs font-medium text-[#FCA5A5]">
                              {fieldErrors.callDate}
                            </p>
                          )}
                        </div>

                        <div className="min-w-0 sm:col-span-7">
                          <div className="flex h-6 items-center justify-between gap-2">
                            <span
                              id="call-slot-label"
                              className="block text-xs font-medium text-[#D4D4D4]"
                            >
                              Select Slot <span className="text-[#EFA573]">*</span>
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                aria-label="Scroll slots left"
                                onClick={() => scrollSlotRail(-1)}
                                className="flex h-6 w-6 cursor-pointer touch-manipulation items-center justify-center rounded border border-white/15 bg-[#141418] text-white transition-all duration-150 ease-out hover:border-[#C45308] hover:text-[#EFA573] active:scale-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E15F09]"
                              >
                                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                aria-label="Scroll slots right"
                                onClick={() => scrollSlotRail(1)}
                                className="flex h-6 w-6 cursor-pointer touch-manipulation items-center justify-center rounded border border-white/15 bg-[#141418] text-white transition-all duration-150 ease-out hover:border-[#C45308] hover:text-[#EFA573] active:scale-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E15F09]"
                              >
                                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>

                          <div
                            ref={slotRailRef}
                            role="radiogroup"
                            aria-labelledby="call-slot-label"
                            aria-required="true"
                            className="mt-1.5 flex snap-x snap-mandatory gap-2 overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                          >
                            {CALL_SLOTS.map((slot) => {
                              const isBooked = bookedSlots.includes(slot);
                              const isSelected = callSlot === slot;
                              return (
                                <button
                                  key={slot}
                                  type="button"
                                  role="radio"
                                  aria-checked={isSelected}
                                  disabled={isBooked}
                                  onClick={(e) => {
                                    setCallSlot(slot);
                                    e.currentTarget.scrollIntoView({
                                      behavior: 'smooth',
                                      inline: 'center',
                                      block: 'nearest',
                                    });
                                    if (fieldErrors.callSlot) {
                                      setFieldErrors((prev) => ({ ...prev, callSlot: '' }));
                                    }
                                  }}
                                  className={`flex h-[40px] shrink-0 snap-center cursor-pointer touch-manipulation select-none items-center justify-center rounded-md border px-3 text-center text-xs font-semibold whitespace-nowrap transition-all duration-150 ease-out active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E15F09] ${
                                    isBooked
                                      ? 'cursor-not-allowed border-white/10 bg-[#141418] text-white/30 line-through'
                                      : isSelected
                                        ? 'border-[#E15F09] bg-[#C45308] text-white shadow-sm'
                                        : 'border-white/15 bg-[#0D0D10] text-white hover:border-[#C45308] hover:bg-[#1A120D]'
                                  }`}
                                >
                                  {slot}
                                </button>
                              );
                            })}
                          </div>

                          {fieldErrors.callSlot && (
                            <p className="mt-1 text-xs font-medium text-[#FCA5A5]">
                              {fieldErrors.callSlot}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {isDocumentationOrder && (
                <div className="mt-4 rounded-xl border border-white/15 border-l-[3px] border-l-[#C45308] bg-[#0B0B0E] p-4 shadow-[0_12px_30px_rgba(0,0,0,0.45)] sm:p-5">
                  <div className="mb-3.5 flex items-center gap-2 border-b border-white/12 pb-2.5">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#C45308]" aria-hidden="true" />
                    <span className="font-display text-sm font-extrabold tracking-wide text-white uppercase sm:text-base">
                      TECHNICAL DOCUMENTATION
                    </span>
                  </div>

                  {renderInlineBriefGrid([
                    {
                      key: 'docType',
                      label: 'Deliverable',
                      errorKey: 'docType',
                      value: docType,
                      options: DOC_TYPES,
                      onSelect: (option) => setDocType(option),
                    },
                    {
                      key: 'docPurpose',
                      label: 'Purpose',
                      errorKey: 'docPurpose',
                      value: docPurpose,
                      options: DOC_PURPOSES,
                      onSelect: (option) => setDocPurpose(option),
                    },
                    {
                      key: 'docFormat',
                      label: 'Format',
                      errorKey: 'docFormat',
                      value: docFormat,
                      options: DOC_FORMATS,
                      onSelect: (option) => setDocFormat(option),
                    },
                    {
                      key: 'docScope',
                      label: 'Scope',
                      errorKey: 'docScope',
                      value: docScope,
                      options: DOC_SCOPES,
                      onSelect: (option) => setDocScope(option),
                    },
                  ])}

                  <div className="mt-3 grid grid-cols-1 items-start gap-3 border-t border-white/12 pt-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="doc-delivery-date"
                        className="flex items-center gap-1.5 text-xs font-medium text-[#D4D4D4]"
                      >
                        <Calendar className="h-3.5 w-3.5 text-[#EFA573]" aria-hidden="true" />
                        <span>
                          Delivery Date <span className="text-[#EFA573]">*</span>
                        </span>
                      </label>
                      <input
                        id="doc-delivery-date"
                        name="docDeliveryDate"
                        type="date"
                        required
                        aria-required="true"
                        min={minDate}
                        max={maxDate}
                        value={docDeliveryDate}
                        onChange={(e) => {
                          setDocDeliveryDate(e.target.value);
                          if (fieldErrors.docDeliveryDate) {
                            setFieldErrors((prev) => ({ ...prev, docDeliveryDate: '' }));
                          }
                        }}
                        aria-invalid={Boolean(fieldErrors.docDeliveryDate)}
                        className={`mt-1.5 h-[40px] w-full rounded-md border bg-[#0D0D10] px-2.5 text-xs font-medium text-white [color-scheme:dark] focus:border-[#E15F09] focus:outline-none ${
                          fieldErrors.docDeliveryDate ? 'border-[#FCA5A5]' : 'border-white/15'
                        }`}
                      />
                      {fieldErrors.docDeliveryDate && (
                        <p className="mt-1 text-xs font-medium text-[#FCA5A5]">
                          {fieldErrors.docDeliveryDate}
                        </p>
                      )}
                    </div>

                    <div className="sm:pt-[22px]">
                      <input
                        ref={sampleInputRef}
                        id="doc-sample-file"
                        name="sampleFile"
                        type="file"
                        accept=".pdf,.doc,.docx,.ppt,.pptx"
                        required
                        aria-required="true"
                        aria-label="Upload Sample Report"
                        onChange={(event) =>
                          readValidatedDocumentFile(event, 'sampleFile', setSampleFile)
                        }
                        className="sr-only"
                      />
                      {sampleFile ? (
                        <div className="flex h-[40px] items-center justify-between gap-2 rounded-md border border-[#C45308] bg-[#121216] px-2.5 text-xs">
                          <span className="truncate font-medium text-white">
                            {sampleFile.name}
                          </span>
                          <button
                            type="button"
                            aria-label="Remove uploaded sample file"
                            onClick={() => {
                              setSampleFile(null);
                              if (sampleInputRef.current) {
                                sampleInputRef.current.value = '';
                              }
                            }}
                            className="shrink-0 cursor-pointer touch-manipulation p-1 text-[#B4B4B4] transition-all duration-150 hover:text-[#FCA5A5] active:scale-90"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => sampleInputRef.current?.click()}
                          aria-invalid={Boolean(fieldErrors.sampleFile)}
                          className={`flex h-[40px] w-full cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-md border border-dashed bg-[#0D0D10] px-3 text-xs font-medium text-white transition-all duration-150 ease-out hover:border-[#C45308] hover:bg-[#1A120D] active:scale-[0.985] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E15F09] ${
                            fieldErrors.sampleFile ? 'border-[#FCA5A5]' : 'border-white/20'
                          }`}
                        >
                          <Upload className="h-3.5 w-3.5 text-[#EFA573]" aria-hidden="true" />
                          <span>Upload PDF / Word / PPT</span>
                        </button>
                      )}
                      {fieldErrors.sampleFile && (
                        <p className="mt-1 text-xs font-medium text-[#FCA5A5]">
                          {fieldErrors.sampleFile}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {isFeasibilityOrder && (
                <div className="mt-4 rounded-xl border border-white/15 border-l-[3px] border-l-[#C45308] bg-[#0B0B0E] p-4 shadow-[0_12px_30px_rgba(0,0,0,0.45)] sm:p-5">
                  <div className="mb-3.5 flex items-center gap-2 border-b border-white/12 pb-2.5">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#C45308]" aria-hidden="true" />
                    <span className="font-display text-sm font-extrabold tracking-wide text-white uppercase sm:text-base">
                      IDEA VALIDATION &amp; FEASIBILITY
                    </span>
                  </div>

                  {renderInlineBriefGrid([
                    {
                      key: 'feasibilityStage',
                      label: 'Idea Stage',
                      errorKey: 'feasibilityStage',
                      value: feasibilityStage,
                      options: FEASIBILITY_STAGES,
                      onSelect: (option) => setFeasibilityStage(option),
                    },
                    {
                      key: 'feasibilityAudience',
                      label: 'Audience',
                      errorKey: 'feasibilityAudience',
                      value: feasibilityAudience,
                      options: FEASIBILITY_AUDIENCES,
                      onSelect: (option) => setFeasibilityAudience(option),
                    },
                    {
                      key: 'feasibilityFocus',
                      label: 'Focus',
                      errorKey: 'feasibilityFocus',
                      value: feasibilityFocus,
                      options: FEASIBILITY_FOCUSES,
                      onSelect: (option) => setFeasibilityFocus(option),
                    },
                    {
                      key: 'feasibilityTimeline',
                      label: 'Timeline',
                      errorKey: 'feasibilityTimeline',
                      value: feasibilityTimeline,
                      options: FEASIBILITY_TIMELINES,
                      onSelect: (option) => setFeasibilityTimeline(option),
                    },
                  ])}

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-white/12 bg-[#121216] px-3.5 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-white">
                        Detailed Feasibility Report
                      </p>
                      <p className="text-[11px] text-[#B4B4B4]">
                        Technical viability, competitor landscape &amp; pricing breakdown.
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-pressed={feasibilityDetailedReport}
                      onClick={() => {
                        const next = !feasibilityDetailedReport;
                        setFeasibilityDetailedReport(next);
                        if (!next) {
                          setPaymentMethod('');
                          setUpiId('');
                          setFieldErrors((prev) => ({
                            ...prev,
                            paymentMethod: '',
                            upiId: '',
                          }));
                        }
                      }}
                      className={`inline-flex shrink-0 cursor-pointer touch-manipulation items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-semibold transition-all duration-150 ease-out active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E15F09] ${
                        feasibilityDetailedReport
                          ? 'border-[#E15F09] bg-[#C45308] text-white shadow-sm'
                          : 'border-[#C45308] bg-[#C45308]/20 text-[#EFA573] hover:bg-[#C45308] hover:text-white'
                      }`}
                    >
                      {feasibilityDetailedReport ? (
                        <span>Detailed Report Added · ₹{FEASIBILITY_REPORT_FEE_INR}</span>
                      ) : (
                        <span>Pay ₹{FEASIBILITY_REPORT_FEE_INR} for Detailed Report</span>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {isIpSupportOrder && (
                <div className="mt-4 rounded-xl border border-white/15 border-l-[3px] border-l-[#C45308] bg-[#0B0B0E] p-4 shadow-[0_12px_30px_rgba(0,0,0,0.45)] sm:p-5">
                  <div className="mb-3.5 flex items-center gap-2 border-b border-white/12 pb-2.5">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#C45308]" aria-hidden="true" />
                    <span className="font-display text-sm font-extrabold tracking-wide text-white uppercase sm:text-base">
                      INTELLECTUAL PROPERTY
                    </span>
                  </div>

                  {renderInlineBriefGrid([
                    {
                      key: 'ipCategory',
                      label: 'Category',
                      errorKey: 'ipCategory',
                      value: ipCategory,
                      options: IP_CATEGORIES,
                      onSelect: (option) => {
                        setIpCategory(option);
                        setIpSubOption('');
                        setFieldErrors((prev) => ({ ...prev, ipSubOption: '' }));
                      },
                    },
                    {
                      key: 'ipSubOption',
                      label: 'Scope',
                      errorKey: 'ipSubOption',
                      value: ipSubOption,
                      options: ipCategory ? IP_SUB_OPTIONS[ipCategory]?.options || [] : [],
                      fallbackKey: 'ipCategory',
                      onSelect: (option) => setIpSubOption(option),
                    },
                    {
                      key: 'ipJurisdiction',
                      label: 'Jurisdiction',
                      errorKey: 'ipJurisdiction',
                      value: ipJurisdiction,
                      options: IP_JURISDICTIONS,
                      onSelect: (option) => setIpJurisdiction(option),
                    },
                    {
                      key: 'ipTimeline',
                      label: 'Timeline',
                      errorKey: 'ipTimeline',
                      value: ipTimeline,
                      options: IP_TIMELINES,
                      onSelect: (option) => setIpTimeline(option),
                    },
                  ])}

                  <div className="mt-3 border-t border-white/12 pt-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor="ip-confidential-file"
                        className="flex items-center gap-1.5 text-xs font-medium text-[#D4D4D4]"
                      >
                        <Lock className="h-3.5 w-3.5 text-[#EFA573]" aria-hidden="true" />
                        <span>
                          Upload Data <span className="text-[#EFA573]">*</span>
                        </span>
                      </label>
                      <span className="inline-flex items-center gap-1 rounded border border-[#C45308]/50 bg-[#C45308]/20 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[#EFA573]">
                        <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                        Strictly Protected
                      </span>
                    </div>
                    <input
                      ref={ipDocInputRef}
                      id="ip-confidential-file"
                      name="ipDocument"
                      type="file"
                      accept=".pdf,.doc,.docx,.ppt,.pptx"
                      required
                      aria-required="true"
                      onChange={(event) =>
                        readValidatedDocumentFile(event, 'ipDocument', setIpDocument)
                      }
                      className="sr-only"
                    />
                    {ipDocument ? (
                      <div className="mt-1.5 flex h-[40px] items-center justify-between gap-2 rounded-md border border-[#C45308] bg-[#121216] px-2.5 text-xs">
                        <span className="truncate font-medium text-white">{ipDocument.name}</span>
                        <button
                          type="button"
                          aria-label="Remove uploaded confidential document"
                          onClick={() => {
                            setIpDocument(null);
                            if (ipDocInputRef.current) {
                              ipDocInputRef.current.value = '';
                            }
                          }}
                          className="shrink-0 cursor-pointer touch-manipulation p-1 text-[#B4B4B4] transition-all duration-150 hover:text-[#FCA5A5] active:scale-90"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => ipDocInputRef.current?.click()}
                        aria-invalid={Boolean(fieldErrors.ipDocument)}
                        className={`mt-1.5 flex h-[40px] w-full cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-md border border-dashed bg-[#0D0D10] px-3 text-xs font-medium text-white transition-all duration-150 ease-out hover:border-[#C45308] hover:bg-[#1A120D] active:scale-[0.985] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E15F09] ${
                          fieldErrors.ipDocument ? 'border-[#FCA5A5]' : 'border-white/20'
                        }`}
                      >
                        <Upload className="h-3.5 w-3.5 text-[#EFA573]" aria-hidden="true" />
                        <span>Upload PDF / Word / PPT</span>
                      </button>
                    )}
                    {fieldErrors.ipDocument && (
                      <p className="mt-1 text-xs font-medium text-[#FCA5A5]">
                        {fieldErrors.ipDocument}
                      </p>
                    )}
                  </div>

                  {renderQuotationOptionBox('Intellectual Property Support')}
                </div>
              )}

              {isWebDevOrder && (
                <div className="mt-4 rounded-xl border border-white/15 border-l-[3px] border-l-[#C45308] bg-[#0B0B0E] p-4 shadow-[0_12px_30px_rgba(0,0,0,0.45)] sm:p-5">
                  <div className="mb-3.5 flex items-center gap-2 border-b border-white/12 pb-2.5">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#C45308]" aria-hidden="true" />
                    <span className="font-display text-sm font-extrabold tracking-wide text-white uppercase sm:text-base">
                      WEBSITE DEVELOPMENT
                    </span>
                  </div>

                  {renderInlineBriefGrid([
                    {
                      key: 'webType',
                      label: 'Website type',
                      errorKey: 'webType',
                      value: webType,
                      options: WEB_TYPES,
                      onSelect: (option) => setWebType(option),
                    },
                    {
                      key: 'webNeed',
                      label: 'What do you need?',
                      errorKey: 'webNeed',
                      value: webNeed,
                      options: WEB_NEEDS,
                      onSelect: (option) => setWebNeed(option),
                    },
                    {
                      key: 'webPages',
                      label: 'Pages',
                      errorKey: 'webPages',
                      value: webPages,
                      options: WEB_PAGES,
                      onSelect: (option) => setWebPages(option),
                    },
                    {
                      key: 'webFeatures',
                      label: 'Features',
                      errorKey: 'webFeatures',
                      value: webFeatures,
                      options: WEB_FEATURES,
                      multi: true,
                      onSelect: (option) => toggleWebFeature(option),
                    },
                    {
                      key: 'webHosting',
                      label: 'Domain & hosting',
                      errorKey: 'webHosting',
                      value: webHosting,
                      options: WEB_HOSTING_OPTIONS,
                      onSelect: (option) => setWebHosting(option),
                    },
                    {
                      key: 'webDesign',
                      label: 'Design',
                      errorKey: 'webDesign',
                      value: webDesign,
                      options: WEB_DESIGN_OPTIONS,
                      onSelect: (option) => {
                        setWebDesign(option);
                        if (option !== 'Have a Reference Website') {
                          setWebReferenceUrl('');
                        }
                        if (fieldErrors.webReferenceUrl) {
                          setFieldErrors((prev) => ({ ...prev, webReferenceUrl: '' }));
                        }
                      },
                    },
                  ])}

                  {(webFeatures.includes('Other') || webDesign === 'Have a Reference Website') && (
                    <div className="mt-3 space-y-3 border-t border-white/12 pt-3">
                      {webFeatures.includes('Other') && (
                        <div>
                          <label
                            htmlFor="web-other-feature"
                            className="block text-[11px] font-medium text-[#D4D4D4]"
                          >
                            Other Feature <span className="text-[#EFA573]">*</span>
                          </label>
                          <input
                            id="web-other-feature"
                            name="webOtherFeature"
                            type="text"
                            required
                            aria-required="true"
                            value={webOtherFeature}
                            onChange={(e) => {
                              setWebOtherFeature(e.target.value);
                              if (fieldErrors.webOtherFeature) {
                                setFieldErrors((prev) => ({ ...prev, webOtherFeature: '' }));
                              }
                            }}
                            placeholder="Specify feature"
                            aria-invalid={Boolean(fieldErrors.webOtherFeature)}
                            className={`mt-1.5 h-[38px] w-full rounded-md border bg-[#0D0D10] px-3 text-xs text-white placeholder:text-white/40 transition-colors focus:border-[#E15F09] focus:outline-none focus:ring-2 focus:ring-[#E15F09]/25 ${
                              fieldErrors.webOtherFeature ? 'border-[#FCA5A5]' : 'border-white/15'
                            }`}
                          />
                          {fieldErrors.webOtherFeature && (
                            <p className="mt-1 text-xs font-medium text-[#FCA5A5]">
                              {fieldErrors.webOtherFeature}
                            </p>
                          )}
                        </div>
                      )}

                      {webDesign === 'Have a Reference Website' && (
                        <div>
                          <label
                            htmlFor="web-reference-url"
                            className="block text-[11px] font-medium text-[#D4D4D4]"
                          >
                            Reference URL <span className="text-[#EFA573]">*</span>
                          </label>
                          <input
                            id="web-reference-url"
                            name="webReferenceUrl"
                            type="url"
                            required
                            aria-required="true"
                            value={webReferenceUrl}
                            onChange={(e) => {
                              setWebReferenceUrl(e.target.value);
                              if (fieldErrors.webReferenceUrl) {
                                setFieldErrors((prev) => ({ ...prev, webReferenceUrl: '' }));
                              }
                            }}
                            placeholder="https://example.com"
                            aria-invalid={Boolean(fieldErrors.webReferenceUrl)}
                            className={`mt-1.5 h-[38px] w-full rounded-md border bg-[#0D0D10] px-3 text-xs text-white placeholder:text-white/40 transition-colors focus:border-[#E15F09] focus:outline-none focus:ring-2 focus:ring-[#E15F09]/25 ${
                              fieldErrors.webReferenceUrl ? 'border-[#FCA5A5]' : 'border-white/15'
                            }`}
                          />
                          {fieldErrors.webReferenceUrl && (
                            <p className="mt-1 text-xs font-medium text-[#FCA5A5]">
                              {fieldErrors.webReferenceUrl}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {renderQuotationOptionBox('Website Development')}
                </div>
              )}

              {isSocialOrder && (
                <div className="mt-4 rounded-xl border border-white/15 border-l-[3px] border-l-[#C45308] bg-[#0B0B0E] p-4 shadow-[0_12px_30px_rgba(0,0,0,0.45)] sm:p-5">
                  <div className="mb-3.5 flex items-center gap-2 border-b border-white/12 pb-2.5">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#C45308]" aria-hidden="true" />
                    <span className="font-display text-sm font-extrabold tracking-wide text-white uppercase sm:text-base">
                      SOCIAL MEDIA &amp; DIGITAL MARKETING
                    </span>
                  </div>

                  {renderInlineBriefGrid([
                    {
                      key: 'socialNeed',
                      label: 'What do you need?',
                      errorKey: 'socialNeed',
                      value: socialNeed,
                      options: SOCIAL_NEEDS,
                      onSelect: (option) => setSocialNeed(option),
                    },
                    {
                      key: 'socialPlatform',
                      label: 'Platforms',
                      errorKey: 'socialPlatform',
                      value: socialPlatform,
                      options: SOCIAL_PLATFORMS,
                      onSelect: (option) => setSocialPlatform(option),
                    },
                    {
                      key: 'socialStatus',
                      label: 'Current status',
                      errorKey: 'socialStatus',
                      value: socialStatus,
                      options: SOCIAL_STATUSES,
                      onSelect: (option) => setSocialStatus(option),
                    },
                    {
                      key: 'socialObjective',
                      label: 'Main objective',
                      errorKey: 'socialObjective',
                      value: socialObjective,
                      options: SOCIAL_OBJECTIVES,
                      onSelect: (option) => setSocialObjective(option),
                    },
                    {
                      key: 'socialDuration',
                      label: 'Duration',
                      errorKey: 'socialDuration',
                      value: socialDuration,
                      options: SOCIAL_DURATIONS,
                      onSelect: (option) => setSocialDuration(option),
                    },
                  ])}

                  {renderQuotationOptionBox('Social Media & Digital Marketing')}
                </div>
              )}

              {isGeneralOrder && (
                <div className="mt-4 rounded-xl border border-white/15 border-l-[3px] border-l-[#C45308] bg-[#0B0B0E] p-4 shadow-[0_12px_30px_rgba(0,0,0,0.45)] sm:p-5">
                  <div className="mb-3.5 flex items-center gap-2 border-b border-white/12 pb-2.5">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#C45308]" aria-hidden="true" />
                    <span className="font-display text-sm font-extrabold tracking-wide text-white uppercase sm:text-base">
                      MULTIPLE SERVICES / GENERAL
                    </span>
                  </div>

                  {renderInlineBriefGrid([
                    {
                      key: 'generalFocus',
                      label: 'Primary Focus',
                      errorKey: 'generalFocus',
                      value: generalFocus,
                      options: GENERAL_FOCUSES,
                      onSelect: (option) => setGeneralFocus(option),
                    },
                    {
                      key: 'generalProfile',
                      label: 'Profile',
                      errorKey: 'generalProfile',
                      value: generalProfile,
                      options: GENERAL_PROFILES,
                      onSelect: (option) => setGeneralProfile(option),
                    },
                    {
                      key: 'generalContactMode',
                      label: 'Contact Mode',
                      errorKey: 'generalContactMode',
                      value: generalContactMode,
                      options: GENERAL_CONTACT_MODES,
                      onSelect: (option) => setGeneralContactMode(option),
                    },
                    {
                      key: 'generalTimeline',
                      label: 'Timeline',
                      errorKey: 'generalTimeline',
                      value: generalTimeline,
                      options: GENERAL_TIMELINES,
                      onSelect: (option) => setGeneralTimeline(option),
                    },
                  ])}
                </div>
              )}
                </motion.div>
              )}

              <div className="mt-3.5">
                <label
                  htmlFor="enquiry-message"
                  className="block text-[11px] font-semibold tracking-wide text-[#D4D4D4]"
                >
                  {isCustomProjectSelected
                    ? 'Write About Your Project'
                    : isDocumentationOrder
                      ? 'Document Specifications'
                      : isFeasibilityOrder
                        ? 'Idea & Market Summary'
                        : isIpSupportOrder
                          ? 'Invention / IP Summary'
                          : isWebDevOrder
                            ? 'Project Brief & Timeline'
                            : isSocialOrder
                              ? 'Campaign Brief & Target Audience'
                              : isGeneralOrder
                                ? 'Combined Scope & Goals'
                                : 'Message'}{' '}
                  <span className="text-[#EFA573]">*</span>
                </label>
                <textarea
                  id="enquiry-message"
                  name="message"
                  rows={4}
                  required
                  aria-required="true"
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (fieldErrors.message) setFieldErrors((prev) => ({ ...prev, message: '' }));
                  }}
                  placeholder={
                    isCustomProjectSelected
                      ? 'Project requirements and timeline.'
                      : isDocumentationOrder
                        ? 'Topic, institute guidelines, page or slide count.'
                        : isFeasibilityOrder
                          ? 'Describe your concept, target users, and key feasibility questions.'
                          : isIpSupportOrder
                            ? 'Brief summary of your invention, brand mark, or original work.'
                            : isWebDevOrder
                              ? 'Share your target audience, launch timeline, or content readiness.'
                              : isSocialOrder
                                ? 'Describe your brand positioning, campaign goals, or content style.'
                                : isGeneralOrder
                                  ? 'List the services you want to combine and your goals.'
                                  : 'Message'
                  }
                  aria-invalid={Boolean(fieldErrors.message)}
                  className={`mt-1 w-full resize-none rounded-md border bg-[#0D0D10] px-3.5 py-2.5 text-[13px] text-white placeholder:text-white/40 transition-colors focus:border-[#E15F09] focus:outline-none focus:ring-2 focus:ring-[#E15F09]/25 ${
                    fieldErrors.message
                      ? 'border-[#FCA5A5]'
                      : message.trim()
                        ? 'border-[#C45308]/75 hover:border-[#E15F09]'
                        : 'border-white/15 hover:border-[#E15F09]'
                  }`}
                />
                {fieldErrors.message && (
                  <p className="mt-0.5 text-[11px] font-medium text-[#FCA5A5]">{fieldErrors.message}</p>
                )}
              </div>

              <AnimatePresence initial={false}>
                {isPaidOrder && (
                  <motion.div
                    key="slot-payment-panel"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="mt-4 rounded-xl border border-white/15 border-l-[3px] border-l-[#E15F09] bg-[#0B0B0E] p-4 text-white shadow-[0_12px_30px_rgba(0,0,0,0.45)]">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/12 pb-2.5">
                        <div className="flex items-center gap-2">
                          <span className="font-display text-xs font-bold tracking-wide text-white">
                            {isDocumentationOrder
                              ? 'Documentation Fee'
                              : isFeasibilityReportPaid
                                ? 'Report Fee'
                                : isReadyMadePaidOrder
                                  ? 'Project Price'
                                  : 'Slot Fee'}
                          </span>
                          {isCustomProjectCall && callSlot && (
                            <span className="text-xs text-[#EFA573]">
                              {callDate} · {callSlot}
                            </span>
                          )}
                          {isReadyMadePaidOrder && selectedReadyProject && (
                            <span className="text-xs text-[#EFA573]">
                              {selectedReadyProject.title}
                            </span>
                          )}
                          {isDocumentationOrder && docType && (
                            <span className="text-xs text-[#EFA573]">
                              {docType} · {docDeliveryDate}
                            </span>
                          )}
                          {isFeasibilityReportPaid && (
                            <span className="text-xs text-[#EFA573]">
                              Detailed Feasibility Report
                              {feasibilityFocus ? ` · ${feasibilityFocus}` : ''}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-0.5 rounded-md border border-[#C45308]/60 bg-[#C45308]/20 px-2.5 py-1 text-xs font-bold text-[#EFA573]">
                          <IndianRupee className="h-3 w-3" aria-hidden="true" />
                          <span>{activeFeeInr.toLocaleString('en-IN')}</span>
                        </div>
                      </div>

                      <div className="mt-2.5">
                        <span
                          id="payment-method-label"
                          className="block text-xs font-medium text-[#B4B4B4]"
                        >
                          Payment Method <span className="text-[#EFA573]">*</span>
                        </span>
                        <div
                          role="radiogroup"
                          aria-labelledby="payment-method-label"
                          aria-required="true"
                          className="mt-1.5 grid grid-cols-1 gap-2 min-[380px]:grid-cols-3"
                        >
                          {PAYMENT_METHODS.map((method) => {
                            const isSelected = activePaymentMethod === method;
                            return (
                              <button
                                key={method}
                                type="button"
                                role="radio"
                                aria-checked={isSelected}
                                onClick={() => {
                                  setPaymentMethod(method);
                                  setQrError('');
                                  if (fieldErrors.paymentMethod || fieldErrors.upiId) {
                                    setFieldErrors((prev) => ({
                                      ...prev,
                                      paymentMethod: '',
                                      upiId: '',
                                    }));
                                  }
                                }}
                                className={`flex min-h-[40px] cursor-pointer touch-manipulation select-none items-center justify-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-semibold transition-all duration-150 ease-out active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E15F09] ${
                                  isSelected
                                    ? 'border-[#E15F09] bg-[#C45308] text-white shadow-[0_0_12px_rgba(196,83,8,0.28)]'
                                    : 'border-white/15 bg-[#121216] text-white hover:border-[#EFA573]/55 hover:bg-[#19191F]'
                                }`}
                              >
                                {method === 'UPI' ? (
                                  <QrCode className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                ) : method === 'Card' ? (
                                  <CreditCard className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                ) : (
                                  <Landmark className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                )}
                                <span>{method === 'UPI' ? 'UPI / QR' : method}</span>
                              </button>
                            );
                          })}
                        </div>
                        {fieldErrors.paymentMethod && (
                          <p className="mt-1 text-xs font-medium text-[#FCA5A5]">
                            {fieldErrors.paymentMethod}
                          </p>
                        )}
                      </div>

                      {razorpayConfig.razorpayConfigured ? (
                        <div className="mt-3">
                          {activePaymentMethod === 'UPI' ? (
                            <div className="rounded-lg border border-white/12 bg-[#121216] p-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <span className="text-xs font-semibold text-white">
                                    UPI / QR Code
                                  </span>
                                  <p className="mt-0.5 text-[11px] text-[#B4B4B4]">
                                    Scan with any UPI app or proceed directly to checkout.
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  disabled={qrLoading || status === 'submitting'}
                                  onClick={() => void handleGenerateContactQr()}
                                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#C45308] bg-[#C45308]/20 px-2.5 py-1.5 text-[11px] font-semibold text-[#EFA573] transition-colors hover:bg-[#C45308] hover:text-white disabled:opacity-60"
                                >
                                  {qrLoading ? (
                                    <>
                                      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                                      Generating QR...
                                    </>
                                  ) : qrSession ? (
                                    <>
                                      <RefreshCw className="h-3 w-3" aria-hidden="true" />
                                      Refresh QR
                                    </>
                                  ) : (
                                    <>
                                      <QrCode className="h-3 w-3" aria-hidden="true" />
                                      Show Payment QR
                                    </>
                                  )}
                                </button>
                              </div>

                              {qrError && (
                                <p className="mt-2 text-xs font-medium text-[#FCA5A5]">{qrError}</p>
                              )}

                              {qrSession && (
                                <div className="mt-3 flex flex-col items-center gap-3 border-t border-white/12 pt-3 sm:flex-row sm:items-start">
                                  <div className="shrink-0 rounded-md border border-white/20 bg-white p-1.5">
                                    <img
                                      src={qrSession.imageUrl}
                                      alt="Payment QR Code"
                                      decoding="async"
                                      className="h-36 w-36 object-contain"
                                    />
                                  </div>
                                  <div className="flex-1 space-y-2 text-center sm:text-left">
                                    <div className="font-mono-tech text-[11px] font-semibold text-[#EFA573]">
                                      Scan QR to Pay ₹{activeFeeInr.toLocaleString('en-IN')}
                                    </div>
                                    <p className="text-[11px] text-[#B4B4B4]">
                                      Verify status right after completing payment.
                                    </p>
                                    <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                                      <button
                                        type="button"
                                        disabled={qrVerifying}
                                        onClick={() => void handleVerifyContactQr(qrSession.qrId)}
                                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-emerald-500/45 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition-colors hover:bg-emerald-500/25 disabled:opacity-60"
                                      >
                                        {qrVerifying ? (
                                          <>
                                            <Loader2
                                              className="h-3.5 w-3.5 animate-spin"
                                              aria-hidden="true"
                                            />
                                            Verifying QR...
                                          </>
                                        ) : (
                                          <>
                                            <CheckCircle2
                                              className="h-3.5 w-3.5"
                                              aria-hidden="true"
                                            />
                                            Verify QR Payment
                                          </>
                                        )}
                                      </button>
                                      {qrSession.shortUrl && (
                                        <a
                                          href={qrSession.shortUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex items-center gap-1 rounded-md border border-white/20 bg-[#18181E] px-2.5 py-1.5 text-[11px] font-medium text-[#D4D4D4] transition-colors hover:border-[#E15F09] hover:text-white"
                                        >
                                          <span>Open Payment Page</span>
                                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                        </a>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          ) : activePaymentMethod === 'Card' ? (
                            <div className="flex items-center gap-2.5 rounded-lg border border-white/12 bg-[#121216] px-3 py-2.5 text-xs">
                              <CreditCard
                                className="h-4 w-4 shrink-0 text-[#EFA573]"
                                aria-hidden="true"
                              />
                              <div>
                                <span className="font-semibold text-white">
                                  Credit &amp; Debit Cards
                                </span>
                                <p className="mt-0.5 text-[11px] text-[#B4B4B4]">
                                  Visa, Mastercard, RuPay &amp; Maestro · 3D Secure
                                </p>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2.5 rounded-lg border border-white/12 bg-[#121216] px-3 py-2.5 text-xs">
                              <Landmark
                                className="h-4 w-4 shrink-0 text-[#EFA573]"
                                aria-hidden="true"
                              />
                              <div>
                                <span className="font-semibold text-white">NetBanking</span>
                                <p className="mt-0.5 text-[11px] text-[#B4B4B4]">
                                  All major Indian banks supported
                                </p>
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        activePaymentMethod === 'UPI' && (
                          <div className="mt-2.5">
                            <label
                              htmlFor="booking-upi"
                              className="block text-xs font-medium text-[#B4B4B4]"
                            >
                              UPI ID <span className="text-[#EFA573]">*</span>
                            </label>
                            <input
                              id="booking-upi"
                              name="upiId"
                              type="text"
                              required
                              aria-required="true"
                              value={upiId}
                              onChange={(e) => {
                                setUpiId(e.target.value);
                                if (fieldErrors.upiId) setFieldErrors((prev) => ({ ...prev, upiId: '' }));
                              }}
                              placeholder="yourname@upi"
                              aria-invalid={Boolean(fieldErrors.upiId)}
                              className="mt-1.5 h-[38px] w-full rounded-md border border-white/15 bg-[#121216] px-3 text-sm text-white placeholder:text-white/40 transition-colors focus:border-[#E15F09] focus:outline-none focus:ring-2 focus:ring-[#E15F09]/25"
                            />
                            {fieldErrors.upiId && (
                              <p className="mt-1 text-xs font-medium text-[#FCA5A5]">
                                {fieldErrors.upiId}
                              </p>
                            )}
                          </div>
                        )
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="mt-5">
                <motion.button
                  type="submit"
                  disabled={status === 'submitting'}
                  whileHover={prefersReducedMotion ? undefined : { y: -1.5 }}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="group relative inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-md bg-[#C45308] px-9 py-2.5 text-sm font-semibold tracking-wide text-white shadow-[0_10px_24px_rgba(196,83,8,0.28)] transition-all duration-200 hover:bg-[#E15F09] hover:shadow-[0_14px_30px_rgba(225,95,9,0.4)] disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[480%]"
                  />
                  {status === 'submitting' ? (
                    isPaidOrder ? (
                      razorpayConfig.razorpayConfigured
                        ? 'Opening Checkout...'
                        : 'Processing...'
                    ) : (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        <span>Sending...</span>
                      </>
                    )
                  ) : activeRequestQuotation ? (
                    <>
                      <Send className="h-4 w-4" aria-hidden="true" />
                      <span>Submit Quotation Request</span>
                    </>
                  ) : isCustomProjectCall ? (
                    <span>Pay ₹49 &amp; Confirm Slot</span>
                  ) : isReadyMadePaidOrder && selectedReadyProject ? (
                    <span>
                      Pay ₹{selectedReadyProject.priceInr.toLocaleString('en-IN')} &amp; Confirm Order
                    </span>
                  ) : isDocumentationOrder ? (
                    <span>Pay ₹{DOC_FEE_INR} &amp; Confirm Order</span>
                  ) : isFeasibilityReportPaid ? (
                    <span>
                      Pay ₹{FEASIBILITY_REPORT_FEE_INR} &amp; Request Detailed Report
                    </span>
                  ) : isIpSupportOrder ? (
                    <>
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      <span>Submit IP Request</span>
                    </>
                  ) : (
                    <span>Send</span>
                  )}
                </motion.button>
              </div>

              <AnimatePresence>
                {status !== 'idle' && feedback && (
                  <motion.div
                    role="status"
                    aria-live="polite"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.2 }}
                    className={`mt-5 flex items-start gap-3 rounded-lg border p-4 text-sm ${
                      status === 'success'
                        ? 'border-[#C45308]/60 bg-[#C45308]/15 text-[#F3F3F3]'
                        : 'border-[#FCA5A5]/45 bg-[#FCA5A5]/10 text-[#FEE2E2]'
                    }`}
                  >
                    {status === 'success' ? (
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#EFA573]"
                        aria-hidden="true"
                      />
                    ) : (
                      <AlertCircle
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#FCA5A5]"
                        aria-hidden="true"
                      />
                    )}
                    <p>{feedback}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </form>
          </Reveal>

          {/* Right studio editorial showcase with continuous bar-free left-to-right sequential scroll & parallax */}
          <div className="lg:col-span-6 lg:sticky lg:top-28">
            <div className="group relative py-7 pr-5 sm:py-10 sm:pr-10">
              {/* Signature burnt copper-orange + engineering grid backing shape with opposing parallax depth */}
              <motion.div
                aria-hidden="true"
                style={prefersReducedMotion ? undefined : { y: copperBackingY }}
                initial={
                  prefersReducedMotion ? false : { opacity: 0, x: 26, y: 18, scale: 0.96 }
                }
                whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.72, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute bottom-0 right-0 top-0 left-[20%] overflow-hidden rounded-[32px] border border-[#EFA573]/30 bg-gradient-to-br from-[#E15F09] via-[#C45308] to-[#963F06] shadow-[0_28px_64px_-20px_rgba(196,83,8,0.45)] transition-transform duration-500 ease-out group-hover:translate-x-1.5 group-hover:-translate-y-1"
              >
                <div className="bg-engineering-grid absolute inset-0 opacity-30" />
                <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-[#EFA573]/80 via-[#EFA573]/40 to-transparent" />
                {!prefersReducedMotion && (
                  <motion.span
                    aria-hidden="true"
                    animate={{ x: ['-30%', '140%'], opacity: [0, 0.9, 0] }}
                    transition={{
                      duration: 3.6,
                      repeat: Infinity,
                      repeatDelay: 3.4,
                      ease: 'easeInOut',
                    }}
                    className="absolute left-0 top-0 h-[2px] w-28 bg-gradient-to-r from-transparent via-white/85 to-transparent"
                  />
                )}
                <span className="absolute right-4 top-4 h-3 w-3 border-r-2 border-t-2 border-white/45 transition-transform duration-500 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                <span className="absolute bottom-4 right-4 h-3 w-3 border-b-2 border-r-2 border-white/45 transition-transform duration-500 ease-out group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
              </motion.div>

              {/* SVG clip mask for smooth slanted left edge + rounded corners matching reference composition */}
              <svg className="pointer-events-none absolute h-0 w-0" aria-hidden="true">
                <defs>
                  <clipPath id="contact-photo-clip" clipPathUnits="objectBoundingBox">
                    <path d="M 0.055,0.035 Q 0.04,0.002 0.1,0.002 L 0.94,0.002 Q 0.998,0.002 0.998,0.06 L 0.998,0.94 Q 0.998,0.998 0.94,0.998 L 0.21,0.998 Q 0.155,0.998 0.142,0.945 L 0.045,0.075 Q 0.04,0.048 0.055,0.035 Z" />
                  </clipPath>
                </defs>
              </svg>

              {/* Editorial workspace conveyor sliding continuously from left to right one after another without bars */}
              <motion.div
                style={prefersReducedMotion ? undefined : { y: photoForegroundY }}
                initial={
                  prefersReducedMotion ? false : { opacity: 0, x: -18, y: 22, scale: 0.97 }
                }
                whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.78, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="relative z-10"
              >
                <motion.div
                  animate={prefersReducedMotion ? undefined : { y: [0, -5, 0] }}
                  transition={
                    prefersReducedMotion
                      ? undefined
                      : { duration: 6.5, repeat: Infinity, ease: 'easeInOut' }
                  }
                  className="relative aspect-[4/3] w-full overflow-hidden rounded-[28px] bg-[#080808] shadow-[0_26px_60px_-15px_rgba(0,0,0,0.65)] ring-1 ring-inset ring-white/15 transition-shadow duration-500 ease-out group-hover:shadow-[0_32px_70px_-15px_rgba(196,83,8,0.3)] [clip-path:url(#contact-photo-clip)]"
                >
                  <img
                    src={contactLaptopPhoto}
                    alt="Hands typing on a sleek laptop next to notebooks and a warm coffee cup on a sunlit desk"
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-center transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#080808]/20 via-transparent to-[#E15F09]/10"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/12 to-transparent opacity-0 transition-all duration-700 ease-out group-hover:translate-x-[320%] group-hover:opacity-100"
                  />
                </motion.div>
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {hasOpenedReadyMade && (
        <Suspense fallback={null}>
          <ReadyMadeProjectsPage
            isOpen={readyMadePageOpen}
            initialLevel={projectLevel}
            selectedProjectId={selectedReadyProject?.id}
            onClose={() => setReadyMadePageOpen(false)}
            onSelectProject={handleSelectReadyMadeProject}
          />
        </Suspense>
      )}
    </section>
  );
}
