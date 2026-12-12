import {
  Building2,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CreditCard,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Inbox,
  LogIn,
  Mail,
  MapPin,
  MessageSquareText,
  Paperclip,
  Phone,
  Search,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import { Fragment, useMemo, useState } from 'react';
import {
  StatusDot,
  enquiryStageTone,
  quotationStageTone,
} from './AdminDashboardViews';
import type {
  AdminEnquiryItem,
  AdminLoginItem,
  CustomerSummary,
  EnquiryStage,
} from './types';
import {
  ENQUIRY_STAGES,
  SERVICE_OPTIONS,
  downloadCsvFile,
  formatDateShort,
  formatDateTime,
  formatInr,
  getContactFormBriefEntries,
  getEnquiryPincode,
  todayIsoDate,
} from './types';

/* ============================================================================
 * SPECIAL SECTION 1: GET IN TOUCH — COMPLETE CONTACT FORM INFORMATION
 * ========================================================================== */
export function GetInTouchSectionView({
  enquiries,
  adminToken,
  onInspectEnquiry,
  onManageQuotation,
  onStageChange,
  onDeleteEnquiry,
  busyId,
}: {
  enquiries: AdminEnquiryItem[];
  adminToken: string;
  onInspectEnquiry: (item: AdminEnquiryItem) => void;
  onManageQuotation: (item: AdminEnquiryItem) => void;
  onStageChange: (refId: string, stage: EnquiryStage) => Promise<void>;
  onDeleteEnquiry: (refId: string) => Promise<void>;
  busyId: string | null;
}) {
  const [search, setSearch] = useState('');
  const [serviceFilter, setServiceFilter] = useState('all');
  const [stageFilter, setStageFilter] = useState<'all' | EnquiryStage>('all');
  const [attributeFilter, setAttributeFilter] = useState<
    'all' | 'attachments' | 'paid' | 'calls' | 'quotations'
  >('all');
  const [page, setPage] = useState(1);
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());
  const [confirmDeleteRef, setConfirmDeleteRef] = useState<string | null>(null);

  const summary = useMemo(() => {
    const withFiles = enquiries.filter(
      (e) => Boolean(e.details?.sampleStoredAs) || Boolean(e.details?.ipDocumentStoredAs),
    ).length;
    const callsBooked = enquiries.filter((e) => Boolean(e.callDate && e.callSlot)).length;
    const uniqueCities = new Set(
      enquiries.map((e) => e.city.trim().toLowerCase()).filter(Boolean),
    ).size;
    const totalPaidInr = enquiries.reduce((sum, e) => sum + (e.feeInr || 0), 0);
    return {
      total: enquiries.length,
      withFiles,
      callsBooked,
      uniqueCities,
      totalPaidInr,
    };
  }, [enquiries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((item) => {
      if (serviceFilter !== 'all' && item.service !== serviceFilter) return false;
      if (stageFilter !== 'all' && item.enquiryStage !== stageFilter) return false;
      if (
        attributeFilter === 'attachments' &&
        !item.details?.sampleStoredAs &&
        !item.details?.ipDocumentStoredAs
      ) {
        return false;
      }
      if (attributeFilter === 'paid' && !(item.feeInr && item.feeInr > 0)) return false;
      if (attributeFilter === 'calls' && !(item.callDate && item.callSlot)) return false;
      if (attributeFilter === 'quotations' && !item.isQuotationRequest && item.quotationStatus === 'none') {
        return false;
      }

      if (!q) return true;
      const pin = getEnquiryPincode(item);
      const briefText = getContactFormBriefEntries(item)
        .map((b) => `${b.label} ${b.value}`)
        .join(' ')
        .toLowerCase();

      return (
        item.referenceId.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q) ||
        item.whatsapp.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q) ||
        item.address.toLowerCase().includes(q) ||
        pin.toLowerCase().includes(q) ||
        item.qualification.toLowerCase().includes(q) ||
        item.qualificationStream.toLowerCase().includes(q) ||
        item.organizationName.toLowerCase().includes(q) ||
        item.service.toLowerCase().includes(q) ||
        item.projectType.toLowerCase().includes(q) ||
        item.selectedProjectTitle.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q) ||
        briefText.includes(q)
      );
    });
  }, [enquiries, search, serviceFilter, stageFilter, attributeFilter]);

  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const allOnPageCollapsed =
    paged.length > 0 && paged.every((item) => collapsedIds.has(item.referenceId));

  const toggleCard = (refId: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(refId)) next.delete(refId);
      else next.add(refId);
      return next;
    });
  };

  const toggleAllOnPage = () => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (allOnPageCollapsed) {
        paged.forEach((i) => next.delete(i.referenceId));
      } else {
        paged.forEach((i) => next.add(i.referenceId));
      }
      return next;
    });
  };

  const handleDownloadAttachment = async (
    folder: 'samples' | 'ip-documents',
    storedAs: string,
    originalName: string,
  ) => {
    const res = await fetch(
      `/api/admin/uploads/${folder}/${encodeURIComponent(storedAs)}`,
      { headers: { Authorization: `Bearer ${adminToken}` } },
    );
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = originalName || storedAs;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const exportFullContactCsv = () => {
    downloadCsvFile(
      `draftline-get-in-touch-full-${todayIsoDate()}.csv`,
      [
        'Reference ID',
        'Submitted At',
        'Name',
        'Email',
        'Phone',
        'WhatsApp',
        'City',
        'Address',
        'Pincode',
        'Qualification',
        'Stream',
        'Organization',
        'Service',
        'Project Option',
        'Ready-Made Project ID',
        'Ready-Made Project Title',
        'Call Date',
        'Call Slot',
        'Enquiry Stage',
        'Quotation Stage',
        'Quoted INR',
        'Delivery Date',
        'Fee Paid INR',
        'Payment Method',
        'Paid At',
        'Confirmation Email Sent',
        'Message',
        'All Service Brief Fields',
      ],
      filtered.map((item) => [
        item.referenceId,
        item.submittedAt,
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
        item.selectedProjectId,
        item.selectedProjectTitle,
        item.callDate || '',
        item.callSlot || '',
        item.enquiryStage,
        item.quotationStage,
        item.quotedCostInr ?? '',
        item.deliveryDate || '',
        item.feeInr ?? '',
        item.paymentMethod || '',
        item.paidAt || '',
        item.confirmationEmailSent ? 'Yes' : 'No',
        item.message,
        getContactFormBriefEntries(item)
          .map((e) => `${e.label}: ${e.value}`)
          .join(' | '),
      ]),
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-[#16313B] pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <MessageSquareText className="h-5 w-5 text-[#EFA573]" />
            <h2 className="text-lg font-semibold text-white">
              Get In Touch — Complete Contact Form Records
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Full contact form submissions displaying every personal, location, academic/company, service-brief, attachment, and payment field
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleAllOnPage}
            className="inline-flex cursor-pointer items-center gap-1.5 border border-[#1B3A45] bg-[#0B2027] px-3 py-2 text-xs text-[#CBD5E1] hover:border-[#38BDF8] hover:text-white"
          >
            {allOnPageCollapsed ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronUp className="h-3.5 w-3.5" />
            )}
            <span>{allOnPageCollapsed ? 'Expand All Cards' : 'Collapse All Cards'}</span>
          </button>
          <button
            type="button"
            onClick={exportFullContactCsv}
            className="inline-flex cursor-pointer items-center gap-1.5 border border-[#E15F09] bg-[#C45308] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#E15F09]"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>Export Full Contact CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="border border-[#1B3A45] bg-[#0B2027] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#94A3B8]">
            Total Submissions
          </div>
          <div className="font-mono-tech mt-1.5 text-2xl font-bold tabular-nums text-white">
            {summary.total}
          </div>
          <div className="mt-1 text-[11px] text-[#38BDF8]">
            Across {summary.uniqueCities} {summary.uniqueCities === 1 ? 'city' : 'cities'}
          </div>
        </div>
        <div className="border border-[#1B3A45] bg-[#0B2027] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#94A3B8]">
            Uploaded Files
          </div>
          <div className="font-mono-tech mt-1.5 text-2xl font-bold tabular-nums text-[#EFA573]">
            {summary.withFiles}
          </div>
          <div className="mt-1 text-[11px] text-[#94A3B8]">Sample &amp; IP attachments</div>
        </div>
        <div className="border border-[#1B3A45] bg-[#0B2027] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#94A3B8]">
            1:1 Calls Booked
          </div>
          <div className="font-mono-tech mt-1.5 text-2xl font-bold tabular-nums text-[#38BDF8]">
            {summary.callsBooked}
          </div>
          <div className="mt-1 text-[11px] text-[#94A3B8]">Scheduled consultation slots</div>
        </div>
        <div className="border border-[#1B3A45] bg-[#0B2027] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#94A3B8]">
            Collected via Form / Orders
          </div>
          <div className="font-mono-tech mt-1.5 text-2xl font-bold tabular-nums text-[#34D399]">
            {formatInr(summary.totalPaidInr)}
          </div>
          <div className="mt-1 text-[11px] text-[#94A3B8]">Verified customer payments</div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5 border border-[#1B3A45] bg-[#0B2027] p-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#64748B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, phone, WhatsApp, email, city, pincode, college/org, qualification, service, ref ID..."
            className="h-8 w-full border border-[#1B3A45] bg-[#071A21] pl-8 pr-3 text-xs text-white placeholder-[#64748B] focus:border-[#E15F09] focus:outline-none"
          />
        </div>
        <select
          value={serviceFilter}
          onChange={(e) => {
            setServiceFilter(e.target.value);
            setPage(1);
          }}
          className="h-8 border border-[#1B3A45] bg-[#071A21] px-2.5 text-xs text-white focus:border-[#E15F09] focus:outline-none"
        >
          <option value="all">All Services</option>
          {SERVICE_OPTIONS.map((svc) => (
            <option key={svc} value={svc}>
              {svc}
            </option>
          ))}
        </select>
        <select
          value={stageFilter}
          onChange={(e) => {
            setStageFilter(e.target.value as 'all' | EnquiryStage);
            setPage(1);
          }}
          className="h-8 border border-[#1B3A45] bg-[#071A21] px-2.5 text-xs text-white focus:border-[#E15F09] focus:outline-none"
        >
          <option value="all">All Stages</option>
          {ENQUIRY_STAGES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
        <select
          value={attributeFilter}
          onChange={(e) => {
            setAttributeFilter(
              e.target.value as 'all' | 'attachments' | 'paid' | 'calls' | 'quotations',
            );
            setPage(1);
          }}
          className="h-8 border border-[#1B3A45] bg-[#071A21] px-2.5 text-xs text-white focus:border-[#E15F09] focus:outline-none"
        >
          <option value="all">All Submissions</option>
          <option value="attachments">With Uploaded Files</option>
          <option value="calls">With 1:1 Call Slot</option>
          <option value="quotations">Quotation Requests</option>
          <option value="paid">Paid Orders Only</option>
        </select>
      </div>

      {/* Complete Contact Form Cards */}
      <div className="space-y-3.5">
        {paged.length === 0 ? (
          <div className="border border-[#1B3A45] bg-[#0B2027] px-6 py-12 text-center text-xs text-[#94A3B8]">
            No Get In Touch submissions match the current filter criteria.
          </div>
        ) : (
          paged.map((item) => {
            const isCollapsed = collapsedIds.has(item.referenceId);
            const pincode = getEnquiryPincode(item);
            const briefEntries = getContactFormBriefEntries(item);
            const sampleStored =
              typeof item.details?.sampleStoredAs === 'string'
                ? item.details.sampleStoredAs
                : '';
            const ipStored =
              typeof item.details?.ipDocumentStoredAs === 'string'
                ? item.details.ipDocumentStoredAs
                : '';
            const rzpOrderId =
              typeof item.details?.razorpayOrderId === 'string'
                ? item.details.razorpayOrderId
                : '';
            const rzpPaymentId =
              typeof item.details?.razorpayPaymentId === 'string'
                ? item.details.razorpayPaymentId
                : '';
            const upiId =
              typeof item.details?.upiId === 'string' ? item.details.upiId : '';

            return (
              <div
                key={item.referenceId}
                className="border border-[#1B3A45] bg-[#0B2027] text-xs transition-colors hover:border-[#254D5B]"
              >
                {/* Top Card Header Bar */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#16313B] bg-[#0E252D] px-4 py-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => toggleCard(item.referenceId)}
                      className="flex h-6 w-6 cursor-pointer items-center justify-center border border-[#1B3A45] bg-[#071A21] text-[#CBD5E1] hover:border-[#38BDF8] hover:text-white"
                      aria-label={isCollapsed ? 'Expand submission' : 'Collapse submission'}
                    >
                      {isCollapsed ? (
                        <ChevronDown className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronUp className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <span className="font-mono-tech font-bold text-[#38BDF8]">
                      {item.referenceId}
                    </span>
                    <span className="font-semibold text-white">{item.name}</span>
                    <span className="text-[#94A3B8]">·</span>
                    <span className="font-medium text-[#EFA573]">{item.service}</span>
                    <span className="font-mono-tech text-[11px] tabular-nums text-[#94A3B8]">
                      Submitted: {formatDateTime(item.submittedAt)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={item.enquiryStage}
                      disabled={busyId === item.referenceId}
                      onChange={(e) =>
                        void onStageChange(item.referenceId, e.target.value as EnquiryStage)
                      }
                      className="h-7 border border-[#1B3A45] bg-[#071A21] px-2 text-[11px] text-white focus:border-[#E15F09] focus:outline-none"
                    >
                      {ENQUIRY_STAGES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <StatusDot
                      label={item.enquiryStage}
                      tone={enquiryStageTone(item.enquiryStage)}
                    />
                    <button
                      type="button"
                      onClick={() => onInspectEnquiry(item)}
                      className="inline-flex h-7 cursor-pointer items-center gap-1 border border-[#1B3A45] bg-[#071A21] px-2.5 text-[11px] text-white hover:border-[#38BDF8]"
                    >
                      <Edit3 className="h-3 w-3" />
                      <span>Edit</span>
                    </button>
                    {(item.isQuotationRequest || item.quotationStatus !== 'none') && (
                      <button
                        type="button"
                        onClick={() => onManageQuotation(item)}
                        className="inline-flex h-7 cursor-pointer items-center gap-1 border border-[#E15F09]/60 bg-[#C45308]/20 px-2.5 text-[11px] text-[#EFA573] hover:bg-[#C45308] hover:text-white"
                      >
                        <FileText className="h-3 w-3" />
                        <span>Quote</span>
                      </button>
                    )}
                    {confirmDeleteRef === item.referenceId ? (
                      <button
                        type="button"
                        onClick={() => {
                          void onDeleteEnquiry(item.referenceId);
                          setConfirmDeleteRef(null);
                        }}
                        className="h-7 cursor-pointer bg-[#B91C1C] px-2.5 text-[11px] font-medium text-white"
                      >
                        Confirm Delete
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteRef(item.referenceId)}
                        className="flex h-7 w-7 cursor-pointer items-center justify-center border border-[#1B3A45] text-[#94A3B8] hover:border-[#FB7185] hover:text-[#FB7185]"
                        aria-label={`Delete ${item.referenceId}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Complete Information Body */}
                {!isCollapsed && (
                  <div className="grid grid-cols-1 gap-4 p-4 lg:grid-cols-3">
                    {/* Block 1: Contact, Address & Academic/Organization Info */}
                    <div className="space-y-3 border border-[#16313B] bg-[#071A21]/70 p-3.5">
                      <div className="flex items-center gap-2 border-b border-[#16313B] pb-2 font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-[#38BDF8]">
                        <User className="h-3.5 w-3.5" />
                        <span>Applicant Contact &amp; Profile</span>
                      </div>

                      <dl className="space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <dt className="text-[#94A3B8]">Full Name</dt>
                          <dd className="text-right font-semibold text-white">{item.name}</dd>
                        </div>
                        <div className="flex items-start justify-between gap-3">
                          <dt className="flex items-center gap-1 text-[#94A3B8]">
                            <Mail className="h-3 w-3" /> Email
                          </dt>
                          <dd className="break-all text-right text-[#CBD5E1]">{item.email}</dd>
                        </div>
                        <div className="flex items-start justify-between gap-3">
                          <dt className="flex items-center gap-1 text-[#94A3B8]">
                            <Phone className="h-3 w-3" /> Phone
                          </dt>
                          <dd className="font-mono-tech text-right tabular-nums text-white">
                            {item.phone}
                          </dd>
                        </div>
                        <div className="flex items-start justify-between gap-3">
                          <dt className="text-[#94A3B8]">WhatsApp</dt>
                          <dd className="font-mono-tech text-right tabular-nums text-[#34D399]">
                            {item.whatsapp || '—'}
                          </dd>
                        </div>
                        <div className="flex items-start justify-between gap-3">
                          <dt className="flex items-center gap-1 text-[#94A3B8]">
                            <MapPin className="h-3 w-3" /> City / Pincode
                          </dt>
                          <dd className="text-right text-[#CBD5E1]">
                            {[item.city, pincode].filter(Boolean).join(' · ') || '—'}
                          </dd>
                        </div>
                        <div className="flex items-start justify-between gap-3">
                          <dt className="text-[#94A3B8]">Full Address</dt>
                          <dd className="max-w-[65%] text-right text-[#CBD5E1]">
                            {item.address || '—'}
                          </dd>
                        </div>
                      </dl>

                      <div className="border-t border-[#16313B] pt-2.5">
                        <dl className="space-y-2">
                          <div className="flex items-start justify-between gap-3">
                            <dt className="flex items-center gap-1 text-[#94A3B8]">
                              <GraduationCap className="h-3 w-3" /> Qualification
                            </dt>
                            <dd className="text-right text-white">
                              {[item.qualification, item.qualificationStream]
                                .filter(Boolean)
                                .join(' · ') || '—'}
                            </dd>
                          </div>
                          <div className="flex items-start justify-between gap-3">
                            <dt className="flex items-center gap-1 text-[#94A3B8]">
                              <Building2 className="h-3 w-3" /> Organization
                            </dt>
                            <dd className="text-right text-[#CBD5E1]">
                              {item.organizationName || '—'}
                            </dd>
                          </div>
                        </dl>
                      </div>
                    </div>

                    {/* Block 2: Service Options & ALL Submitted Form Fields */}
                    <div className="space-y-3 border border-[#16313B] bg-[#071A21]/70 p-3.5">
                      <div className="flex items-center gap-2 border-b border-[#16313B] pb-2 font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-[#EFA573]">
                        <Inbox className="h-3.5 w-3.5" />
                        <span>Service Selection &amp; Complete Form Brief</span>
                      </div>

                      <dl className="space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <dt className="text-[#94A3B8]">Service</dt>
                          <dd className="text-right font-semibold text-white">{item.service}</dd>
                        </div>
                        {item.projectType && (
                          <div className="flex items-start justify-between gap-3">
                            <dt className="text-[#94A3B8]">Selected Option</dt>
                            <dd className="text-right text-[#CBD5E1]">{item.projectType}</dd>
                          </div>
                        )}
                        {(item.selectedProjectId || item.selectedProjectTitle) && (
                          <div className="flex items-start justify-between gap-3">
                            <dt className="text-[#94A3B8]">Ready-Made Project</dt>
                            <dd className="text-right text-[#38BDF8]">
                              {[item.selectedProjectId, item.selectedProjectTitle]
                                .filter(Boolean)
                                .join(' · ')}
                            </dd>
                          </div>
                        )}
                        {(item.callDate || item.callSlot) && (
                          <div className="flex items-start justify-between gap-3">
                            <dt className="flex items-center gap-1 text-[#94A3B8]">
                              <Calendar className="h-3 w-3" /> 1:1 Call Slot
                            </dt>
                            <dd className="font-mono-tech text-right text-[#EFA573]">
                              {[item.callDate, item.callSlot].filter(Boolean).join(' · ')}
                            </dd>
                          </div>
                        )}
                      </dl>

                      {briefEntries.length > 0 && (
                        <div className="border-t border-[#16313B] pt-2.5">
                          <div className="mb-1.5 text-[10px] uppercase tracking-wider text-[#64748B]">
                            Service-Specific Responses ({briefEntries.length})
                          </div>
                          <dl className="space-y-1.5">
                            {briefEntries.map((entry) => (
                              <div
                                key={entry.key}
                                className="flex items-start justify-between gap-3 border-b border-[#112730] pb-1 last:border-b-0 last:pb-0"
                              >
                                <dt className="text-[#94A3B8]">{entry.label}</dt>
                                <dd className="max-w-[60%] text-right font-medium text-white">
                                  {entry.value}
                                </dd>
                              </div>
                            ))}
                          </dl>
                        </div>
                      )}

                      <div className="border-t border-[#16313B] pt-2.5">
                        <div className="mb-1 text-[10px] uppercase tracking-wider text-[#64748B]">
                          Client Message / Requirements
                        </div>
                        <p className="whitespace-pre-wrap border border-[#16313B] bg-[#0B2027] p-2.5 text-[#E2E8F0]">
                          {item.message || 'No additional message provided.'}
                        </p>
                      </div>
                    </div>

                    {/* Block 3: Payment, Quotation & Uploaded Documents */}
                    <div className="space-y-3 border border-[#16313B] bg-[#071A21]/70 p-3.5">
                      <div className="flex items-center gap-2 border-b border-[#16313B] pb-2 font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-[#34D399]">
                        <CreditCard className="h-3.5 w-3.5" />
                        <span>Quotation, Payment &amp; Attachments</span>
                      </div>

                      <dl className="space-y-2">
                        <div className="flex items-center justify-between gap-3">
                          <dt className="text-[#94A3B8]">Quotation Status</dt>
                          <dd>
                            {item.isQuotationRequest || item.quotationStatus !== 'none' ? (
                              <StatusDot
                                label={item.quotationStage}
                                tone={quotationStageTone(item.quotationStage)}
                              />
                            ) : (
                              <span className="text-[#64748B]">Not a quote request</span>
                            )}
                          </dd>
                        </div>
                        <div className="flex items-start justify-between gap-3">
                          <dt className="text-[#94A3B8]">Quoted Amount</dt>
                          <dd className="font-mono-tech font-semibold tabular-nums text-white">
                            {formatInr(item.quotedCostInr)}
                          </dd>
                        </div>
                        <div className="flex items-start justify-between gap-3">
                          <dt className="text-[#94A3B8]">Fee Paid</dt>
                          <dd className="font-mono-tech font-semibold tabular-nums text-[#34D399]">
                            {formatInr(item.feeInr)}
                          </dd>
                        </div>
                        <div className="flex items-start justify-between gap-3">
                          <dt className="text-[#94A3B8]">Payment Method</dt>
                          <dd className="text-right text-[#CBD5E1]">
                            {item.paymentMethod || '—'}
                          </dd>
                        </div>
                        {upiId && (
                          <div className="flex items-start justify-between gap-3">
                            <dt className="text-[#94A3B8]">UPI ID</dt>
                            <dd className="font-mono-tech text-right text-[#38BDF8]">{upiId}</dd>
                          </div>
                        )}
                        {rzpOrderId && (
                          <div className="flex items-start justify-between gap-3">
                            <dt className="text-[#94A3B8]">Razorpay Order</dt>
                            <dd className="font-mono-tech text-right text-[11px] text-[#CBD5E1]">
                              {rzpOrderId}
                            </dd>
                          </div>
                        )}
                        {rzpPaymentId && (
                          <div className="flex items-start justify-between gap-3">
                            <dt className="text-[#94A3B8]">Razorpay Payment</dt>
                            <dd className="font-mono-tech text-right text-[11px] text-[#34D399]">
                              {rzpPaymentId}
                            </dd>
                          </div>
                        )}
                        <div className="flex items-start justify-between gap-3">
                          <dt className="text-[#94A3B8]">Delivery Date</dt>
                          <dd className="font-mono-tech text-right tabular-nums text-white">
                            {item.deliveryDate || '—'}
                          </dd>
                        </div>
                        <div className="flex items-start justify-between gap-3">
                          <dt className="text-[#94A3B8]">Paid At</dt>
                          <dd className="font-mono-tech text-right tabular-nums text-[#CBD5E1]">
                            {item.paidAt ? formatDateTime(item.paidAt) : '—'}
                          </dd>
                        </div>
                        <div className="flex items-start justify-between gap-3">
                          <dt className="text-[#94A3B8]">Confirmation Email</dt>
                          <dd className="text-right">
                            <StatusDot
                              label={
                                item.confirmationEmailSent
                                  ? `Sent (${formatDateShort(item.confirmationEmailSentAt)})`
                                  : 'Not sent'
                              }
                              tone={item.confirmationEmailSent ? 'emerald' : 'silver'}
                            />
                          </dd>
                        </div>
                      </dl>

                      {/* File Attachments */}
                      <div className="border-t border-[#16313B] pt-2.5">
                        <div className="mb-2 flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[#64748B]">
                          <Paperclip className="h-3 w-3" />
                          <span>Uploaded Documents</span>
                        </div>
                        {!sampleStored && !ipStored ? (
                          <div className="text-[11px] text-[#64748B]">
                            No files attached to this submission.
                          </div>
                        ) : (
                          <div className="flex flex-col gap-2">
                            {sampleStored && (
                              <button
                                type="button"
                                onClick={() =>
                                  void handleDownloadAttachment(
                                    'samples',
                                    sampleStored,
                                    String(item.details?.sampleOriginalName || sampleStored),
                                  )
                                }
                                className="inline-flex cursor-pointer items-center justify-between gap-2 border border-[#38BDF8]/50 bg-[#0B2027] px-3 py-2 text-[11px] text-[#38BDF8] hover:border-[#38BDF8]"
                              >
                                <span className="truncate">
                                  Sample: {String(item.details?.sampleOriginalName || sampleStored)}
                                </span>
                                <Download className="h-3.5 w-3.5 shrink-0" />
                              </button>
                            )}
                            {ipStored && (
                              <button
                                type="button"
                                onClick={() =>
                                  void handleDownloadAttachment(
                                    'ip-documents',
                                    ipStored,
                                    String(item.details?.ipDocumentOriginalName || ipStored),
                                  )
                                }
                                className="inline-flex cursor-pointer items-center justify-between gap-2 border border-[#E15F09]/50 bg-[#0B2027] px-3 py-2 text-[11px] text-[#EFA573] hover:border-[#E15F09]"
                              >
                                <span className="truncate">
                                  IP Doc: {String(item.details?.ipDocumentOriginalName || ipStored)}
                                </span>
                                <Download className="h-3.5 w-3.5 shrink-0" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between border border-[#1B3A45] bg-[#0B2027] px-5 py-2.5 text-[11px] text-[#94A3B8]">
        <span className="tabular-nums">
          Showing {paged.length} of {filtered.length} Get In Touch submissions
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="cursor-pointer border border-[#1B3A45] p-1 text-white disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className="font-mono-tech px-2 tabular-nums">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="cursor-pointer border border-[#1B3A45] p-1 text-white disabled:opacity-40"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * SPECIAL SECTION 2: PORTAL LOGINS — FULL SIGN-IN & LINKED ACTIVITY DETAILS
 * ========================================================================== */
export function LoginsSectionView({
  logins,
  enquiries,
  customers,
  onSelectCustomer,
  onInspectEnquiry,
  onDeleteLogin,
  busyId,
}: {
  logins: AdminLoginItem[];
  enquiries: AdminEnquiryItem[];
  customers: CustomerSummary[];
  onSelectCustomer: (c: CustomerSummary) => void;
  onInspectEnquiry: (item: AdminEnquiryItem) => void;
  onDeleteLogin: (loginId: string) => void;
  busyId: string | null;
}) {
  const [search, setSearch] = useState('');
  const [activityFilter, setActivityFilter] = useState<
    'all' | 'with-enquiries' | 'with-payments' | 'login-only'
  >('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest' | 'most-active'>('newest');
  const [expandedLoginId, setExpandedLoginId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const enrichedLogins = useMemo(() => {
    const customerByEmailOrPhone = new Map<string, CustomerSummary>();
    for (const c of customers) {
      if (c.email) customerByEmailOrPhone.set(c.email.trim().toLowerCase(), c);
      if (c.phone) customerByEmailOrPhone.set(c.phone.trim(), c);
    }

    const loginCountByIdentity = new Map<string, AdminLoginItem[]>();
    for (const l of logins) {
      const key = l.email.trim().toLowerCase() || l.phone.trim();
      const arr = loginCountByIdentity.get(key) || [];
      arr.push(l);
      loginCountByIdentity.set(key, arr);
    }

    return logins.map((login) => {
      const emailLower = login.email.trim().toLowerCase();
      const phoneTrim = login.phone.trim();
      const matchedCustomer =
        customerByEmailOrPhone.get(emailLower) || customerByEmailOrPhone.get(phoneTrim) || null;
      const linkedEnquiries = enquiries.filter(
        (e) =>
          (emailLower && e.email.trim().toLowerCase() === emailLower) ||
          (phoneTrim && e.phone.trim() === phoneTrim),
      );
      const totalSpentInr = linkedEnquiries.reduce((sum, e) => sum + (e.feeInr || 0), 0);
      const quotationCount = linkedEnquiries.filter(
        (e) => e.isQuotationRequest || e.quotationStatus !== 'none',
      ).length;
      const allSessions =
        loginCountByIdentity.get(emailLower || phoneTrim) || [login];

      return {
        login,
        matchedCustomer,
        linkedEnquiries,
        totalSpentInr,
        quotationCount,
        sessionCount: allSessions.length,
        allSessions,
      };
    });
  }, [logins, enquiries, customers]);

  const summary = useMemo(() => {
    const uniqueAccounts = new Set(
      logins.map((l) => l.email.trim().toLowerCase() || l.phone.trim()).filter(Boolean),
    ).size;
    const withEnquiries = enrichedLogins.filter((r) => r.linkedEnquiries.length > 0).length;
    const paidUsersSpend = Array.from(
      new Map(
        enrichedLogins.map((r) => [
          r.login.email.trim().toLowerCase() || r.login.phone.trim(),
          r.totalSpentInr,
        ]),
      ).values(),
    ).reduce((sum, v) => sum + v, 0);
    return {
      totalEvents: logins.length,
      uniqueAccounts,
      withEnquiries,
      paidUsersSpend,
    };
  }, [logins, enrichedLogins]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = enrichedLogins.filter((row) => {
      if (activityFilter === 'with-enquiries' && row.linkedEnquiries.length === 0) return false;
      if (activityFilter === 'with-payments' && row.totalSpentInr <= 0) return false;
      if (activityFilter === 'login-only' && row.linkedEnquiries.length > 0) return false;

      if (!q) return true;
      return (
        row.login.loginId.toLowerCase().includes(q) ||
        row.login.name.toLowerCase().includes(q) ||
        row.login.email.toLowerCase().includes(q) ||
        row.login.phone.toLowerCase().includes(q) ||
        (row.matchedCustomer?.customerId || '').toLowerCase().includes(q) ||
        row.linkedEnquiries.some((e) => e.referenceId.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      if (sortOrder === 'oldest') {
        return Date.parse(a.login.loggedInAt) - Date.parse(b.login.loggedInAt);
      }
      if (sortOrder === 'most-active') {
        return (
          b.linkedEnquiries.length - a.linkedEnquiries.length ||
          b.totalSpentInr - a.totalSpentInr
        );
      }
      return Date.parse(b.login.loggedInAt) - Date.parse(a.login.loggedInAt);
    });
  }, [enrichedLogins, search, activityFilter, sortOrder]);

  const pageSize = 12;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const exportLoginsCsv = () => {
    downloadCsvFile(
      `draftline-portal-logins-${todayIsoDate()}.csv`,
      [
        'Login ID',
        'Full Name',
        'Phone',
        'Email',
        'Logged In At',
        'Total Sign-Ins',
        'Linked Enquiries',
        'Linked Quotations',
        'Total Spent INR',
        'City',
        'Organization',
        'Account Status',
      ],
      filtered.map((r) => [
        r.login.loginId,
        r.login.name,
        r.login.phone,
        r.login.email,
        r.login.loggedInAt,
        r.sessionCount,
        r.linkedEnquiries.length,
        r.quotationCount,
        r.totalSpentInr,
        r.matchedCustomer?.city || '',
        r.matchedCustomer?.organizationName || '',
        r.matchedCustomer?.accountStatus || 'Active',
      ]),
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-[#16313B] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <LogIn className="h-5 w-5 text-[#38BDF8]" />
            <h2 className="text-lg font-semibold text-white">
              Portal Logins — Customer Sign-In &amp; Session Registry
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Every customer login record with full contact credentials, sign-in timestamps, session history, and cross-referenced Get In Touch / Quotation activity
          </p>
        </div>

        <button
          type="button"
          onClick={exportLoginsCsv}
          className="inline-flex cursor-pointer items-center gap-1.5 border border-[#E15F09] bg-[#C45308] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#E15F09]"
        >
          <FileSpreadsheet className="h-3.5 w-3.5" />
          <span>Export Logins CSV</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="border border-[#1B3A45] bg-[#0B2027] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#94A3B8]">
            Total Sign-In Events
          </div>
          <div className="font-mono-tech mt-1.5 text-2xl font-bold tabular-nums text-white">
            {summary.totalEvents}
          </div>
          <div className="mt-1 text-[11px] text-[#94A3B8]">All logged customer sessions</div>
        </div>
        <div className="border border-[#1B3A45] bg-[#0B2027] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#94A3B8]">
            Unique Portal Users
          </div>
          <div className="font-mono-tech mt-1.5 text-2xl font-bold tabular-nums text-[#38BDF8]">
            {summary.uniqueAccounts}
          </div>
          <div className="mt-1 text-[11px] text-[#94A3B8]">Distinct customer identities</div>
        </div>
        <div className="border border-[#1B3A45] bg-[#0B2027] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#94A3B8]">
            Sign-Ins With Enquiries
          </div>
          <div className="font-mono-tech mt-1.5 text-2xl font-bold tabular-nums text-[#EFA573]">
            {summary.withEnquiries}
          </div>
          <div className="mt-1 text-[11px] text-[#94A3B8]">Matched to contact submissions</div>
        </div>
        <div className="border border-[#1B3A45] bg-[#0B2027] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#94A3B8]">
            Logged Users Spend
          </div>
          <div className="font-mono-tech mt-1.5 text-2xl font-bold tabular-nums text-[#34D399]">
            {formatInr(summary.paidUsersSpend)}
          </div>
          <div className="mt-1 text-[11px] text-[#94A3B8]">Total verified payments</div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5 border border-[#1B3A45] bg-[#0B2027] p-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#64748B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search Login ID (USR-...), full name, phone, email, or order ref..."
            className="h-8 w-full border border-[#1B3A45] bg-[#071A21] pl-8 pr-3 text-xs text-white placeholder-[#64748B] focus:border-[#E15F09] focus:outline-none"
          />
        </div>
        <select
          value={activityFilter}
          onChange={(e) => {
            setActivityFilter(
              e.target.value as 'all' | 'with-enquiries' | 'with-payments' | 'login-only',
            );
            setPage(1);
          }}
          className="h-8 border border-[#1B3A45] bg-[#071A21] px-2.5 text-xs text-white focus:border-[#E15F09] focus:outline-none"
        >
          <option value="all">All Sign-Ins</option>
          <option value="with-enquiries">With Enquiries / Quotes</option>
          <option value="with-payments">With Paid Orders</option>
          <option value="login-only">Sign-In Only (No Enquiry Yet)</option>
        </select>
        <select
          value={sortOrder}
          onChange={(e) =>
            setSortOrder(e.target.value as 'newest' | 'oldest' | 'most-active')
          }
          className="h-8 border border-[#1B3A45] bg-[#071A21] px-2.5 text-xs text-white focus:border-[#E15F09] focus:outline-none"
        >
          <option value="newest">Newest Sign-Ins First</option>
          <option value="oldest">Oldest Sign-Ins First</option>
          <option value="most-active">Most Active Customers</option>
        </select>
      </div>

      {/* Table with Expandable Full Details */}
      <div className="border border-[#1B3A45] bg-[#0B2027]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#16313B] bg-[#071A21]/80 text-[11px] uppercase tracking-wider text-[#94A3B8]">
              <tr>
                <th className="px-4 py-3 font-medium">Login ID</th>
                <th className="px-4 py-3 font-medium">Full Name</th>
                <th className="px-4 py-3 font-medium">Phone &amp; Email</th>
                <th className="px-4 py-3 font-medium">Sign-In Date &amp; Time</th>
                <th className="px-4 py-3 font-medium">Linked Activity</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#132C36]">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-[#94A3B8]">
                    No login records match your filter criteria.
                  </td>
                </tr>
              ) : (
                paged.map((row) => {
                  const isExpanded = expandedLoginId === row.login.loginId;
                  return (
                    <Fragment key={row.login.loginId}>
                      <tr
                        onClick={() =>
                          setExpandedLoginId((prev) =>
                            prev === row.login.loginId ? null : row.login.loginId,
                          )
                        }
                        className={`cursor-pointer transition-colors ${
                          isExpanded ? 'bg-[#0E2730]' : 'hover:bg-[#102932]/80'
                        }`}
                      >
                        <td className="px-4 py-3">
                          <div className="font-mono-tech font-semibold text-[#38BDF8]">
                            {row.login.loginId}
                          </div>
                          {row.sessionCount > 1 && (
                            <div className="text-[10px] text-[#94A3B8]">
                              {row.sessionCount} total sign-ins
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-white">{row.login.name}</div>
                          {row.matchedCustomer?.city && (
                            <div className="text-[11px] text-[#94A3B8]">
                              {row.matchedCustomer.city}
                              {row.matchedCustomer.organizationName
                                ? ` · ${row.matchedCustomer.organizationName}`
                                : ''}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-mono-tech tabular-nums text-white">
                            {row.login.phone}
                          </div>
                          <div className="text-[11px] text-[#CBD5E1]">{row.login.email}</div>
                        </td>
                        <td className="px-4 py-3 font-mono-tech tabular-nums text-[#CBD5E1]">
                          {formatDateTime(row.login.loggedInAt)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-mono-tech text-[11px] tabular-nums text-[#EFA573]">
                            {row.linkedEnquiries.length} enquiries · {row.quotationCount} quotes
                          </div>
                          {row.totalSpentInr > 0 && (
                            <div className="font-mono-tech text-[11px] font-semibold tabular-nums text-[#34D399]">
                              Paid: {formatInr(row.totalSpentInr)}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <StatusDot
                            label={row.matchedCustomer?.accountStatus || 'Active'}
                            tone={
                              row.matchedCustomer?.accountStatus === 'Suspended'
                                ? 'rose'
                                : 'emerald'
                            }
                          />
                        </td>
                        <td
                          className="px-4 py-3 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedLoginId((prev) =>
                                  prev === row.login.loginId ? null : row.login.loginId,
                                )
                              }
                              className="inline-flex cursor-pointer items-center gap-1 border border-[#1B3A45] bg-[#071A21] px-2 py-1 text-[11px] text-white hover:border-[#38BDF8]"
                            >
                              {isExpanded ? (
                                <ChevronUp className="h-3 w-3" />
                              ) : (
                                <ChevronDown className="h-3 w-3" />
                              )}
                              <span>Info</span>
                            </button>
                            {row.matchedCustomer && (
                              <button
                                type="button"
                                onClick={() => onSelectCustomer(row.matchedCustomer!)}
                                className="inline-flex cursor-pointer items-center gap-1 border border-[#1B3A45] bg-[#071A21] px-2 py-1 text-[11px] text-[#38BDF8] hover:border-[#38BDF8]"
                              >
                                <Users className="h-3 w-3" />
                                <span>Profile</span>
                              </button>
                            )}
                            {confirmDeleteId === row.login.loginId ? (
                              <button
                                type="button"
                                disabled={busyId === row.login.loginId}
                                onClick={() => {
                                  onDeleteLogin(row.login.loginId);
                                  setConfirmDeleteId(null);
                                }}
                                className="cursor-pointer bg-[#B91C1C] px-2 py-1 text-[11px] text-white"
                              >
                                Confirm
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(row.login.loginId)}
                                className="cursor-pointer border border-[#1B3A45] p-1 text-[#94A3B8] hover:border-[#FB7185] hover:text-[#FB7185]"
                                aria-label={`Delete login ${row.login.loginId}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>

                      {/* Expanded Full Information Panel */}
                      {isExpanded && (
                        <tr className="bg-[#071A21]/90">
                          <td colSpan={7} className="p-4">
                            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                              {/* Column 1: Complete Login Record Information */}
                              <div className="border border-[#1B3A45] bg-[#0B2027] p-3.5">
                                <div className="mb-2 border-b border-[#16313B] pb-1.5 font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-[#38BDF8]">
                                  Complete Login Metadata
                                </div>
                                <dl className="space-y-1.5 text-xs">
                                  <div className="flex justify-between gap-2">
                                    <dt className="text-[#94A3B8]">Login ID</dt>
                                    <dd className="font-mono-tech text-[#38BDF8]">
                                      {row.login.loginId}
                                    </dd>
                                  </div>
                                  <div className="flex justify-between gap-2">
                                    <dt className="text-[#94A3B8]">Name</dt>
                                    <dd className="font-semibold text-white">{row.login.name}</dd>
                                  </div>
                                  <div className="flex justify-between gap-2">
                                    <dt className="text-[#94A3B8]">Phone</dt>
                                    <dd className="font-mono-tech text-white">{row.login.phone}</dd>
                                  </div>
                                  <div className="flex justify-between gap-2">
                                    <dt className="text-[#94A3B8]">Email</dt>
                                    <dd className="break-all text-[#CBD5E1]">{row.login.email}</dd>
                                  </div>
                                  <div className="flex justify-between gap-2">
                                    <dt className="text-[#94A3B8]">Signed In At</dt>
                                    <dd className="font-mono-tech text-white">
                                      {formatDateTime(row.login.loggedInAt)}
                                    </dd>
                                  </div>
                                  {row.matchedCustomer && (
                                    <>
                                      <div className="flex justify-between gap-2">
                                        <dt className="text-[#94A3B8]">Customer ID</dt>
                                        <dd className="font-mono-tech text-[#EFA573]">
                                          {row.matchedCustomer.customerId}
                                        </dd>
                                      </div>
                                      <div className="flex justify-between gap-2">
                                        <dt className="text-[#94A3B8]">Qualification</dt>
                                        <dd className="text-[#CBD5E1]">
                                          {row.matchedCustomer.qualification || '—'}
                                        </dd>
                                      </div>
                                      <div className="flex justify-between gap-2">
                                        <dt className="text-[#94A3B8]">Organization</dt>
                                        <dd className="text-[#CBD5E1]">
                                          {row.matchedCustomer.organizationName || '—'}
                                        </dd>
                                      </div>
                                    </>
                                  )}
                                </dl>
                              </div>

                              {/* Column 2: All Sign-In Sessions for this Customer */}
                              <div className="border border-[#1B3A45] bg-[#0B2027] p-3.5">
                                <div className="mb-2 border-b border-[#16313B] pb-1.5 font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-[#EFA573]">
                                  Sign-In History ({row.allSessions.length})
                                </div>
                                <div className="max-h-44 space-y-1.5 overflow-y-auto">
                                  {row.allSessions.map((sess) => (
                                    <div
                                      key={sess.loginId}
                                      className="flex items-center justify-between border border-[#16313B] bg-[#071A21] px-2.5 py-1.5 text-[11px]"
                                    >
                                      <span className="font-mono-tech text-[#38BDF8]">
                                        {sess.loginId}
                                      </span>
                                      <span className="font-mono-tech tabular-nums text-[#CBD5E1]">
                                        {formatDateTime(sess.loggedInAt)}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>

                              {/* Column 3: Linked Get In Touch & Order Records */}
                              <div className="border border-[#1B3A45] bg-[#0B2027] p-3.5">
                                <div className="mb-2 border-b border-[#16313B] pb-1.5 font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-[#34D399]">
                                  Linked Enquiries &amp; Orders ({row.linkedEnquiries.length})
                                </div>
                                {row.linkedEnquiries.length === 0 ? (
                                  <div className="py-4 text-[11px] text-[#94A3B8]">
                                    This customer has signed in to the portal without submitting a contact form enquiry yet.
                                  </div>
                                ) : (
                                  <div className="max-h-44 space-y-2 overflow-y-auto">
                                    {row.linkedEnquiries.map((enq) => (
                                      <div
                                        key={enq.referenceId}
                                        className="flex items-center justify-between gap-2 border border-[#16313B] bg-[#071A21] p-2 text-[11px]"
                                      >
                                        <div>
                                          <div className="font-mono-tech font-semibold text-[#38BDF8]">
                                            {enq.referenceId}
                                          </div>
                                          <div className="text-white">{enq.service}</div>
                                          <div className="text-[10px] text-[#94A3B8]">
                                            Stage: {enq.enquiryStage}
                                            {enq.feeInr
                                              ? ` · Paid ${formatInr(enq.feeInr)}`
                                              : enq.quotedCostInr
                                                ? ` · Quoted ${formatInr(enq.quotedCostInr)}`
                                                : ''}
                                          </div>
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() => onInspectEnquiry(enq)}
                                          className="inline-flex shrink-0 cursor-pointer items-center gap-1 border border-[#1B3A45] bg-[#0B2027] px-2 py-1 text-[10px] text-white hover:border-[#E15F09]"
                                        >
                                          <Eye className="h-3 w-3" />
                                          <span>Inspect</span>
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-[#16313B] px-5 py-2.5 text-[11px] text-[#94A3B8]">
          <span className="tabular-nums">
            Showing {paged.length} of {filtered.length} portal logins
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="cursor-pointer border border-[#1B3A45] p-1 text-white disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono-tech px-2 tabular-nums">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="cursor-pointer border border-[#1B3A45] p-1 text-white disabled:opacity-40"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
