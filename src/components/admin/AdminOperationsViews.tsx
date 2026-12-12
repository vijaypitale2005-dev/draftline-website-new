import {
  Bell,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Copy,
  CreditCard,
  Download,
  Edit3,
  Eye,
  FileText,
  FolderKanban,
  KeyRound,
  Link2,
  Loader2,
  Mail,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { type FormEvent, useEffect, useMemo, useState } from 'react';
import {
  StatusDot,
  enquiryStageTone,
  quotationStageTone,
} from './AdminDashboardViews';
import type {
  AdminEmailLogItem,
  AdminEnquiryItem,
  AdminRole,
  DatabaseOverview,
  EnquiryStage,
  NotificationItem,
  PaymentRecord,
  ProjectRecord,
  ProjectStatus,
  QuotationStage,
  TeamMemberItem,
} from './types';
import {
  ENQUIRY_STAGES,
  PROJECT_STATUSES,
  QUOTATION_STAGES,
  SERVICE_OPTIONS,
  formatDateShort,
  formatDateTime,
  formatInr,
  getContactFormBriefEntries,
  getEnquiryPincode,
  isQuotationItem,
  todayIsoDate,
} from './types';

function projectStatusTone(
  status: ProjectStatus,
): 'cyan' | 'copper' | 'emerald' | 'amber' | 'rose' | 'silver' {
  if (status === 'Completed' || status === 'Delivered') return 'emerald';
  if (status === 'Testing') return 'amber';
  if (status === 'In Progress' || status === 'Development') return 'copper';
  if (status === 'Planning') return 'cyan';
  return 'silver';
}

/* ============================================================================
 * 1. ENQUIRIES & CONTACT FORM DATA VIEW
 * ========================================================================== */
export function EnquiriesView({
  enquiries,
  adminToken,
  onInspectEnquiry,
  onCreateEnquiry,
  onStageChange,
  onDeleteEnquiry,
  busyId,
}: {
  enquiries: AdminEnquiryItem[];
  adminToken: string;
  onInspectEnquiry: (item: AdminEnquiryItem) => void;
  onCreateEnquiry: (payload: Record<string, unknown>) => Promise<boolean>;
  onStageChange: (refId: string, stage: EnquiryStage) => Promise<void>;
  onDeleteEnquiry: (refId: string) => Promise<void>;
  busyId: string | null;
}) {
  const [search, setSearch] = useState('');
  const [serviceFilter, setServiceFilter] = useState('all');
  const [stageFilter, setStageFilter] = useState<'all' | EnquiryStage>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'paid' | 'quotation' | 'call' | 'standard'>(
    'all',
  );
  const [page, setPage] = useState(1);
  const [confirmDeleteRef, setConfirmDeleteRef] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState({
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((item) => {
      if (serviceFilter !== 'all' && item.service !== serviceFilter) return false;
      if (stageFilter !== 'all' && item.enquiryStage !== stageFilter) return false;
      if (typeFilter === 'paid' && !(item.feeInr && item.feeInr > 0)) return false;
      if (typeFilter === 'quotation' && !isQuotationItem(item)) return false;
      if (typeFilter === 'call' && !(item.callDate && item.callSlot)) return false;
      if (
        typeFilter === 'standard' &&
        (Boolean(item.feeInr && item.feeInr > 0) ||
          isQuotationItem(item) ||
          Boolean(item.callDate && item.callSlot))
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.referenceId.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.phone.includes(q) ||
        item.service.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q)
      );
    });
  }, [enquiries, search, serviceFilter, stageFilter, typeFilter]);

  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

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

  const submitCreate = async (e: FormEvent) => {
    e.preventDefault();
    setCreating(true);
    const ok = await onCreateEnquiry({
      ...createForm,
      quotedCostInr: createForm.quotedCostInr ? Number(createForm.quotedCostInr) : null,
    });
    setCreating(false);
    if (ok) {
      setShowCreate(false);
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
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 border-b border-[#16313B] pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">Enquiries &amp; Contact Form Data</h2>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Complete customer submissions, technical briefs, attachments, and stage workflows
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex cursor-pointer items-center gap-1.5 border border-[#E15F09] bg-[#C45308] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#E15F09]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add Enquiry</span>
        </button>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center gap-2.5 border border-[#1B3A45] bg-[#0B2027] p-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#64748B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search reference, name, email, phone, or message..."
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
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(
              e.target.value as 'all' | 'paid' | 'quotation' | 'call' | 'standard',
            );
            setPage(1);
          }}
          className="h-8 border border-[#1B3A45] bg-[#071A21] px-2.5 text-xs text-white focus:border-[#E15F09] focus:outline-none"
        >
          <option value="all">All Submissions</option>
          <option value="quotation">Quotation Briefs</option>
          <option value="paid">Paid Orders</option>
          <option value="call">1:1 Call Bookings</option>
          <option value="standard">Standard Contact</option>
        </select>
      </div>

      {showCreate && (
        <form
          onSubmit={submitCreate}
          className="space-y-3 border border-[#E15F09]/50 bg-[#0B2027] p-5 text-xs"
        >
          <div className="flex items-center justify-between border-b border-[#16313B] pb-2.5">
            <h3 className="font-semibold text-white">Create New Enquiry Record</h3>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="cursor-pointer text-[#94A3B8] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              required
              value={createForm.name}
              onChange={(e) => setCreateForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Customer Full Name *"
              className="h-9 border border-[#1B3A45] bg-[#071A21] px-3 text-white focus:border-[#E15F09] focus:outline-none"
            />
            <input
              required
              type="email"
              value={createForm.email}
              onChange={(e) => setCreateForm((p) => ({ ...p, email: e.target.value }))}
              placeholder="Email Address *"
              className="h-9 border border-[#1B3A45] bg-[#071A21] px-3 text-white focus:border-[#E15F09] focus:outline-none"
            />
            <input
              required
              value={createForm.phone}
              onChange={(e) => setCreateForm((p) => ({ ...p, phone: e.target.value }))}
              placeholder="10-Digit Phone *"
              className="h-9 border border-[#1B3A45] bg-[#071A21] px-3 text-white focus:border-[#E15F09] focus:outline-none"
            />
            <input
              required
              value={createForm.city}
              onChange={(e) => setCreateForm((p) => ({ ...p, city: e.target.value }))}
              placeholder="City *"
              className="h-9 border border-[#1B3A45] bg-[#071A21] px-3 text-white focus:border-[#E15F09] focus:outline-none"
            />
            <select
              value={createForm.service}
              onChange={(e) => setCreateForm((p) => ({ ...p, service: e.target.value }))}
              className="h-9 border border-[#1B3A45] bg-[#071A21] px-2.5 text-white focus:border-[#E15F09] focus:outline-none"
            >
              {SERVICE_OPTIONS.map((svc) => (
                <option key={svc} value={svc}>
                  {svc}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              value={createForm.quotedCostInr}
              onChange={(e) => setCreateForm((p) => ({ ...p, quotedCostInr: e.target.value }))}
              placeholder="Optional Quoted Cost (INR)"
              className="h-9 border border-[#1B3A45] bg-[#071A21] px-3 text-white focus:border-[#E15F09] focus:outline-none"
            />
          </div>
          <textarea
            required
            rows={2}
            value={createForm.message}
            onChange={(e) => setCreateForm((p) => ({ ...p, message: e.target.value }))}
            placeholder="Requirement summary / project brief *"
            className="w-full border border-[#1B3A45] bg-[#071A21] p-2.5 text-white focus:border-[#E15F09] focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="cursor-pointer border border-[#1B3A45] px-3 py-1.5 text-[#94A3B8]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex cursor-pointer items-center gap-1.5 bg-[#C45308] px-4 py-1.5 font-semibold text-white hover:bg-[#E15F09]"
            >
              {creating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Save Enquiry</span>
            </button>
          </div>
        </form>
      )}

      {/* Enquiries Data Table */}
      <div className="border border-[#1B3A45] bg-[#0B2027]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#16313B] bg-[#071A21]/80 text-[11px] uppercase tracking-wider text-[#94A3B8]">
              <tr>
                <th className="px-4 py-3 font-medium">Reference</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Service &amp; Brief</th>
                <th className="px-4 py-3 font-medium">Files / Fee</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Lifecycle Stage</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#132C36]">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-[#94A3B8]">
                    No enquiries found.
                  </td>
                </tr>
              ) : (
                paged.map((item) => {
                  const sampleStored =
                    typeof item.details?.sampleStoredAs === 'string'
                      ? item.details.sampleStoredAs
                      : '';
                  const ipStored =
                    typeof item.details?.ipDocumentStoredAs === 'string'
                      ? item.details.ipDocumentStoredAs
                      : '';
                  return (
                    <tr
                      key={item.referenceId}
                      onClick={() => onInspectEnquiry(item)}
                      className="cursor-pointer transition-colors hover:bg-[#102932]/80"
                    >
                      <td className="px-4 py-3 font-mono-tech font-semibold text-[#38BDF8]">
                        {item.referenceId}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-white">{item.name}</div>
                        <div className="text-[11px] text-[#94A3B8]">
                          {item.email} · {item.phone}
                        </div>
                        <div className="text-[10px] text-[#64748B]">
                          {item.city}
                          {getEnquiryPincode(item) ? ` - ${getEnquiryPincode(item)}` : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-[#CBD5E1]">{item.service}</div>
                        <div className="mt-0.5 line-clamp-1 max-w-xs text-[11px] text-[#94A3B8]">
                          {item.selectedProjectTitle || item.message}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {item.feeInr || item.quotedCostInr ? (
                          <div className="font-mono-tech font-semibold tabular-nums text-[#34D399]">
                            {formatInr(item.feeInr ?? item.quotedCostInr)}
                          </div>
                        ) : (
                          <span className="text-[#64748B]">—</span>
                        )}
                        <div className="mt-1 flex gap-1.5">
                          {sampleStored && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleDownloadAttachment(
                                  'samples',
                                  sampleStored,
                                  String(item.details?.sampleOriginalName || sampleStored),
                                );
                              }}
                              className="inline-flex cursor-pointer items-center gap-1 text-[10px] text-[#38BDF8] hover:underline"
                            >
                              <Download className="h-3 w-3" />
                              Sample
                            </button>
                          )}
                          {ipStored && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                void handleDownloadAttachment(
                                  'ip-documents',
                                  ipStored,
                                  String(item.details?.ipDocumentOriginalName || ipStored),
                                );
                              }}
                              className="inline-flex cursor-pointer items-center gap-1 text-[10px] text-[#EFA573] hover:underline"
                            >
                              <Download className="h-3 w-3" />
                              IP Doc
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono-tech tabular-nums text-[#94A3B8]">
                        {formatDateShort(item.submittedAt)}
                      </td>
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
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
                        <div className="mt-1">
                          <StatusDot
                            label={item.enquiryStage}
                            tone={enquiryStageTone(item.enquiryStage)}
                          />
                        </div>
                      </td>
                      <td
                        className="px-4 py-3 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onInspectEnquiry(item)}
                            className="cursor-pointer border border-[#1B3A45] bg-[#071A21] px-2 py-1 text-[11px] text-white hover:border-[#38BDF8]"
                          >
                            Edit
                          </button>
                          {confirmDeleteRef === item.referenceId ? (
                            <button
                              type="button"
                              onClick={() => {
                                void onDeleteEnquiry(item.referenceId);
                                setConfirmDeleteRef(null);
                              }}
                              className="cursor-pointer bg-[#B91C1C] px-2 py-1 text-[11px] text-white"
                            >
                              Confirm
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteRef(item.referenceId)}
                              className="cursor-pointer border border-[#1B3A45] p-1 text-[#94A3B8] hover:border-[#FB7185] hover:text-[#FB7185]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-[#16313B] px-5 py-2.5 text-[11px] text-[#94A3B8]">
          <span className="tabular-nums">
            Showing {paged.length} of {filtered.length} records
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

/* ============================================================================
 * 2. QUOTATIONS MANAGEMENT VIEW + RAZORPAY PAYMENT LINK & PDF GENERATOR
 * ========================================================================== */
export function QuotationsView({
  enquiries,
  onManageQuotation,
  onCreateQuotation,
  onApproveQuotation,
  onRejectQuotation,
  busyId,
}: {
  enquiries: AdminEnquiryItem[];
  onManageQuotation: (item: AdminEnquiryItem) => void;
  onCreateQuotation: (payload: Record<string, unknown>) => Promise<boolean>;
  onApproveQuotation: (refId: string, costInr: number, deliveryDate: string) => Promise<void>;
  onRejectQuotation: (refId: string) => Promise<void>;
  busyId: string | null;
}) {
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<'all' | QuotationStage>('all');
  const [page, setPage] = useState(1);
  const [showBuilder, setShowBuilder] = useState(false);
  const [creating, setCreating] = useState(false);
  const [quickApproveRef, setQuickApproveRef] = useState<string | null>(null);
  const [quickCost, setQuickCost] = useState('');
  const [quickDelivery, setQuickDelivery] = useState(todayIsoDate);
  const [builderForm, setBuilderForm] = useState({
    name: '',
    email: '',
    phone: '',
    service: SERVICE_OPTIONS[0],
    quotedCostInr: '',
    deliveryDate: todayIsoDate(),
    quotationValidUntil: todayIsoDate(),
    quotationStage: 'Approved' as QuotationStage,
    quotationDescription: '',
    sendEmail: true,
  });

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((item) => {
      if (!isQuotationItem(item)) return false;
      if (stageFilter !== 'all' && item.quotationStage !== stageFilter) return false;
      if (!q) return true;
      return (
        item.referenceId.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.service.toLowerCase().includes(q)
      );
    });
  }, [enquiries, search, stageFilter]);

  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const paged = rows.slice((page - 1) * pageSize, page * pageSize);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setCreating(true);
    const ok = await onCreateQuotation({
      ...builderForm,
      quotedCostInr: Number(builderForm.quotedCostInr),
    });
    setCreating(false);
    if (ok) {
      setShowBuilder(false);
      setBuilderForm({
        name: '',
        email: '',
        phone: '',
        service: SERVICE_OPTIONS[0],
        quotedCostInr: '',
        deliveryDate: todayIsoDate(),
        quotationValidUntil: todayIsoDate(),
        quotationStage: 'Approved',
        quotationDescription: '',
        sendEmail: true,
      });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 border-b border-[#16313B] pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">Quotations Management</h2>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Create custom quotations, download PDF quotes, generate Razorpay payment links, and track approvals
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowBuilder((v) => !v)}
          className="inline-flex cursor-pointer items-center gap-1.5 border border-[#E15F09] bg-[#C45308] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#E15F09]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Create Quotation</span>
        </button>
      </div>

      {showBuilder && (
        <form
          onSubmit={handleCreate}
          className="space-y-3 border border-[#E15F09]/60 bg-[#0B2027] p-5 text-xs"
        >
          <div className="flex items-center justify-between border-b border-[#16313B] pb-2.5">
            <h3 className="font-semibold text-white">New Quotation Builder</h3>
            <button
              type="button"
              onClick={() => setShowBuilder(false)}
              className="cursor-pointer text-[#94A3B8] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              required
              value={builderForm.name}
              onChange={(e) => setBuilderForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Customer Name *"
              className="h-9 border border-[#1B3A45] bg-[#071A21] px-3 text-white focus:border-[#E15F09] focus:outline-none"
            />
            <input
              required
              type="email"
              value={builderForm.email}
              onChange={(e) => setBuilderForm((p) => ({ ...p, email: e.target.value }))}
              placeholder="Customer Email *"
              className="h-9 border border-[#1B3A45] bg-[#071A21] px-3 text-white focus:border-[#E15F09] focus:outline-none"
            />
            <input
              required
              value={builderForm.phone}
              onChange={(e) => setBuilderForm((p) => ({ ...p, phone: e.target.value }))}
              placeholder="10-Digit Phone *"
              className="h-9 border border-[#1B3A45] bg-[#071A21] px-3 text-white focus:border-[#E15F09] focus:outline-none"
            />
            <select
              value={builderForm.service}
              onChange={(e) => setBuilderForm((p) => ({ ...p, service: e.target.value }))}
              className="h-9 border border-[#1B3A45] bg-[#071A21] px-2.5 text-white focus:border-[#E15F09] focus:outline-none"
            >
              {SERVICE_OPTIONS.map((svc) => (
                <option key={svc} value={svc}>
                  {svc}
                </option>
              ))}
            </select>
            <input
              required
              type="number"
              min={1}
              value={builderForm.quotedCostInr}
              onChange={(e) => setBuilderForm((p) => ({ ...p, quotedCostInr: e.target.value }))}
              placeholder="Quotation Amount (INR) *"
              className="h-9 border border-[#1B3A45] bg-[#071A21] px-3 text-white focus:border-[#E15F09] focus:outline-none"
            />
            <select
              value={builderForm.quotationStage}
              onChange={(e) =>
                setBuilderForm((p) => ({
                  ...p,
                  quotationStage: e.target.value as QuotationStage,
                }))
              }
              className="h-9 border border-[#1B3A45] bg-[#071A21] px-2.5 text-white focus:border-[#E15F09] focus:outline-none"
            >
              {QUOTATION_STAGES.filter((s) => s !== 'Paid').map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] text-[#94A3B8]">
                Target Delivery Date *
              </label>
              <input
                required
                type="date"
                value={builderForm.deliveryDate}
                onChange={(e) => setBuilderForm((p) => ({ ...p, deliveryDate: e.target.value }))}
                className="h-9 w-full border border-[#1B3A45] bg-[#071A21] px-3 text-white [color-scheme:dark] focus:border-[#E15F09] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-[#94A3B8]">
                Quotation Validity Date
              </label>
              <input
                type="date"
                value={builderForm.quotationValidUntil}
                onChange={(e) =>
                  setBuilderForm((p) => ({ ...p, quotationValidUntil: e.target.value }))
                }
                className="h-9 w-full border border-[#1B3A45] bg-[#071A21] px-3 text-white [color-scheme:dark] focus:border-[#E15F09] focus:outline-none"
              />
            </div>
          </div>
          <textarea
            rows={2}
            value={builderForm.quotationDescription}
            onChange={(e) =>
              setBuilderForm((p) => ({ ...p, quotationDescription: e.target.value }))
            }
            placeholder="Deliverables, milestones, and technical scope description..."
            className="w-full border border-[#1B3A45] bg-[#071A21] p-2.5 text-white focus:border-[#E15F09] focus:outline-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-[#CBD5E1]">
              <input
                type="checkbox"
                checked={builderForm.sendEmail}
                onChange={(e) => setBuilderForm((p) => ({ ...p, sendEmail: e.target.checked }))}
                className="accent-[#E15F09]"
              />
              <span>Email quotation notification to customer immediately</span>
            </label>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex cursor-pointer items-center gap-1.5 bg-[#C45308] px-4 py-2 font-semibold text-white hover:bg-[#E15F09]"
            >
              {creating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Issue Quotation</span>
            </button>
          </div>
        </form>
      )}

      {/* Search & Stage Filter */}
      <div className="flex flex-wrap items-center gap-2.5 border border-[#1B3A45] bg-[#0B2027] p-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#64748B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search quotation reference, customer, or service..."
            className="h-8 w-full border border-[#1B3A45] bg-[#071A21] pl-8 pr-3 text-xs text-white placeholder-[#64748B] focus:border-[#E15F09] focus:outline-none"
          />
        </div>
        <select
          value={stageFilter}
          onChange={(e) => {
            setStageFilter(e.target.value as 'all' | QuotationStage);
            setPage(1);
          }}
          className="h-8 border border-[#1B3A45] bg-[#071A21] px-2.5 text-xs text-white focus:border-[#E15F09] focus:outline-none"
        >
          <option value="all">All Statuses</option>
          {QUOTATION_STAGES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {/* Quotations Table */}
      <div className="border border-[#1B3A45] bg-[#0B2027]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#16313B] bg-[#071A21]/80 text-[11px] uppercase tracking-wider text-[#94A3B8]">
              <tr>
                <th className="px-4 py-3 font-medium">Quotation Ref</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Delivery / Valid Until</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#132C36]">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-[#94A3B8]">
                    No quotations found.
                  </td>
                </tr>
              ) : (
                paged.map((item) => (
                  <tr
                    key={item.referenceId}
                    onClick={() => onManageQuotation(item)}
                    className="cursor-pointer transition-colors hover:bg-[#102932]/80"
                  >
                    <td className="px-4 py-3 font-mono-tech font-semibold text-[#EFA573]">
                      {item.referenceId}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-white">{item.name}</div>
                      <div className="text-[11px] text-[#94A3B8]">{item.service}</div>
                    </td>
                    <td className="px-4 py-3 font-mono-tech font-semibold tabular-nums text-white">
                      {formatInr(item.quotedCostInr)}
                    </td>
                    <td className="px-4 py-3 font-mono-tech text-[11px] tabular-nums text-[#94A3B8]">
                      <div>Delivery: {item.deliveryDate || 'TBD'}</div>
                      {item.quotationValidUntil && <div>Valid: {item.quotationValidUntil}</div>}
                    </td>
                    <td className="px-4 py-3">
                      <StatusDot
                        label={item.quotationStage}
                        tone={quotationStageTone(item.quotationStage)}
                      />
                    </td>
                    <td
                      className="px-4 py-3 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {quickApproveRef === item.referenceId ? (
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          <input
                            type="number"
                            value={quickCost}
                            onChange={(e) => setQuickCost(e.target.value)}
                            placeholder="INR"
                            className="h-7 w-24 border border-[#1B3A45] bg-[#071A21] px-2 text-[11px] text-white"
                          />
                          <input
                            type="date"
                            value={quickDelivery}
                            onChange={(e) => setQuickDelivery(e.target.value)}
                            className="h-7 border border-[#1B3A45] bg-[#071A21] px-2 text-[11px] text-white [color-scheme:dark]"
                          />
                          <button
                            type="button"
                            disabled={busyId === item.referenceId}
                            onClick={async () => {
                              await onApproveQuotation(
                                item.referenceId,
                                Number(quickCost),
                                quickDelivery,
                              );
                              setQuickApproveRef(null);
                            }}
                            className="cursor-pointer bg-[#C45308] px-2.5 py-1 text-[11px] font-semibold text-white"
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => setQuickApproveRef(null)}
                            className="cursor-pointer border border-[#1B3A45] px-2 py-1 text-[11px] text-[#94A3B8]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          {item.quotationStatus === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setQuickApproveRef(item.referenceId);
                                  setQuickCost(item.quotedCostInr ? String(item.quotedCostInr) : '');
                                  setQuickDelivery(item.deliveryDate || todayIsoDate());
                                }}
                                className="cursor-pointer border border-[#E15F09] bg-[#C45308]/20 px-2 py-1 text-[11px] font-medium text-[#EFA573] hover:bg-[#C45308] hover:text-white"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={busyId === item.referenceId}
                                onClick={() => void onRejectQuotation(item.referenceId)}
                                className="cursor-pointer border border-[#1B3A45] px-2 py-1 text-[11px] text-[#94A3B8] hover:border-[#FB7185] hover:text-[#FB7185]"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => onManageQuotation(item)}
                            className="cursor-pointer border border-[#1B3A45] bg-[#071A21] px-2.5 py-1 text-[11px] text-white hover:border-[#38BDF8]"
                          >
                            Open
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-[#16313B] px-5 py-2.5 text-[11px] text-[#94A3B8]">
          <span className="tabular-nums">
            Showing {paged.length} of {rows.length} quotations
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

/* ============================================================================
 * 3. QUOTATION DETAIL + PDF PRINT/DOWNLOAD + RAZORPAY PAYMENT LINK MODAL
 * ========================================================================== */
export function QuotationDetailModal({
  item,
  adminToken,
  onClose,
  onRefresh,
  onNotify,
}: {
  item: AdminEnquiryItem | null;
  adminToken: string;
  onClose: () => void;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [cost, setCost] = useState(item?.quotedCostInr ? String(item.quotedCostInr) : '');
  const [deliveryDate, setDeliveryDate] = useState(item?.deliveryDate || todayIsoDate());
  const [validUntil, setValidUntil] = useState(item?.quotationValidUntil || '');
  const [stage, setStage] = useState<QuotationStage>(item?.quotationStage || 'Draft');
  const [description, setDescription] = useState(
    item?.quotationDescription || item?.message || '',
  );
  const [sendEmail, setSendEmail] = useState(false);
  const [saving, setSaving] = useState(false);
  const [generatingLink, setGeneratingLink] = useState(false);
  const [verifyingPay, setVerifyingPay] = useState(false);
  const [linkResult, setLinkResult] = useState<{
    shortUrl: string;
    qrImageUrl?: string;
    mode?: string;
  } | null>(
    item?.razorpayPaymentLinkUrl ? { shortUrl: item.razorpayPaymentLinkUrl } : null,
  );
  const [showPrintSheet, setShowPrintSheet] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  if (!item) return null;

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(
        `/api/admin/quotations/${encodeURIComponent(item.referenceId)}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({
            quotedCostInr: cost ? Number(cost) : undefined,
            deliveryDate: deliveryDate || undefined,
            quotationValidUntil: validUntil || null,
            quotationDescription: description,
            quotationStage: stage,
            sendEmail,
          }),
        },
      );
      const data = (await res.json()) as { ok?: boolean; error?: string; emailSent?: boolean };
      if (!res.ok || !data.ok) {
        onNotify(data.error || 'Unable to update quotation.', true);
      } else {
        onNotify(
          `Quotation ${item.referenceId} updated${sendEmail ? ' & notification processed' : ''}.`,
        );
        await onRefresh();
        onClose();
      }
    } catch {
      onNotify('Network error while saving quotation.', true);
    } finally {
      setSaving(false);
    }
  };

  const handleGeneratePaymentLink = async () => {
    setGeneratingLink(true);
    try {
      const res = await fetch(
        `/api/admin/quotations/${encodeURIComponent(item.referenceId)}/payment-link`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` },
        },
      );
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        paymentLink?: { linkId: string; shortUrl: string; qrImageUrl: string; mode: string };
      };
      if (!res.ok || !data.ok || !data.paymentLink) {
        onNotify(data.error || 'Unable to generate Razorpay payment link.', true);
      } else {
        setLinkResult({
          shortUrl: data.paymentLink.shortUrl,
          qrImageUrl: data.paymentLink.qrImageUrl,
          mode: data.paymentLink.mode,
        });
        setStage('Awaiting Payment');
        onNotify(
          `Razorpay ${data.paymentLink.mode?.toUpperCase() || ''} payment link created for ${item.referenceId}.`,
        );
        await onRefresh();
      }
    } catch {
      onNotify('Failed to communicate with Razorpay.', true);
    } finally {
      setGeneratingLink(false);
    }
  };

  const handleVerifyPayment = async () => {
    setVerifyingPay(true);
    try {
      const res = await fetch(
        `/api/admin/quotations/${encodeURIComponent(item.referenceId)}/verify-payment`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${adminToken}` },
        },
      );
      const data = (await res.json()) as {
        ok?: boolean;
        paid?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        onNotify(data.error || 'Unable to verify payment status.', true);
      } else if (data.paid) {
        onNotify(`Payment verified via Razorpay for ${item.referenceId}.`);
        await onRefresh();
        onClose();
      } else {
        onNotify(data.message || 'Payment not completed on Razorpay yet.');
      }
    } catch {
      onNotify('Unable to verify Razorpay payment right now.', true);
    } finally {
      setVerifyingPay(false);
    }
  };

  const downloadHtmlQuote = () => {
    const html = `<!doctype html>
<html>
<head><meta charset="utf-8"><title>Draftline Quotation ${item.referenceId}</title>
<style>
  body{font-family:Arial,sans-serif;max-width:740px;margin:40px auto;color:#0f172a;padding:24px;border:1px solid #cbd5e1}
  .top{display:flex;justify-content:space-between;border-bottom:3px solid #C45308;padding-bottom:16px;margin-bottom:24px}
  h1{margin:0;font-size:20px;letter-spacing:0.06em}
  .meta{font-size:12px;color:#475569;text-align:right}
  table{width:100%;border-collapse:collapse;margin-top:20px}
  th,td{border:1px solid #cbd5e1;padding:10px;text-align:left;font-size:13px}
  th{background:#f8fafc}
  .total{margin-top:20px;text-align:right;font-size:18px;font-weight:700;color:#C45308}
</style>
</head>
<body>
  <div class="top">
    <div><h1>DRAFTLINE</h1><div style="font-size:12px;color:#475569;margin-top:4px">Engineering, Prototyping & Digital Solutions</div></div>
    <div class="meta"><div><strong>Quotation Ref:</strong> ${item.referenceId}</div><div><strong>Issued:</strong> ${formatDateShort(item.approvedAt || item.submittedAt)}</div>${validUntil ? `<div><strong>Valid Until:</strong> ${validUntil}</div>` : ''}</div>
  </div>
  <div style="font-size:13px;line-height:1.6">
    <strong>Prepared For:</strong><br/>${item.name}<br/>${item.email} · ${item.phone}${item.city ? `<br/>${item.city}` : ''}
  </div>
  <table>
    <thead><tr><th>Service Category</th><th>Scope & Deliverables</th><th>Target Delivery</th><th>Amount (INR)</th></tr></thead>
    <tbody><tr><td>${item.service}</td><td>${description || item.message}</td><td>${deliveryDate || 'To be confirmed'}</td><td>₹${Number(cost || 0).toLocaleString('en-IN')}</td></tr></tbody>
  </table>
  <div class="total">Total Quoted Fee: ₹${Number(cost || 0).toLocaleString('en-IN')}</div>
  ${linkResult?.shortUrl ? `<p style="margin-top:20px;font-size:12px"><strong>Razorpay Payment Link:</strong> ${linkResult.shortUrl}</p>` : ''}
</body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Draftline-Quotation-${item.referenceId}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col border border-[#1B3A45] bg-[#071A21] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#16313B] bg-[#0B2027] px-5 py-4">
          <div>
            <div className="font-mono-tech text-xs font-semibold text-[#EFA573]">
              {item.referenceId}
            </div>
            <h3 className="mt-0.5 text-sm font-semibold text-white">
              Quotation Details &amp; Payment Link — {item.name}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPrintSheet((v) => !v)}
              className="inline-flex cursor-pointer items-center gap-1 border border-[#1B3A45] bg-[#071A21] px-2.5 py-1.5 text-[11px] text-[#38BDF8] hover:border-[#38BDF8]"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>{showPrintSheet ? 'Edit View' : 'PDF Preview'}</span>
            </button>
            <button
              type="button"
              onClick={downloadHtmlQuote}
              className="inline-flex cursor-pointer items-center gap-1 border border-[#1B3A45] bg-[#071A21] px-2.5 py-1.5 text-[11px] text-white hover:border-[#E15F09]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer border border-[#1B3A45] p-1.5 text-[#94A3B8] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 text-xs">
          {showPrintSheet ? (
            <div className="border border-[#CBD5E1] bg-white p-6 text-slate-900">
              <div className="flex items-start justify-between border-b-2 border-[#C45308] pb-4">
                <div>
                  <div className="text-lg font-bold tracking-wider">DRAFTLINE</div>
                  <div className="text-[11px] text-slate-600">
                    Engineering, Prototyping &amp; Digital Solutions
                  </div>
                </div>
                <div className="text-right font-mono-tech text-[11px]">
                  <div className="font-bold">REF: {item.referenceId}</div>
                  <div>Date: {formatDateShort(item.approvedAt || item.submittedAt)}</div>
                  {validUntil && <div>Valid Until: {validUntil}</div>}
                </div>
              </div>
              <div className="mt-4 text-xs">
                <div className="font-bold text-slate-700">Prepared For:</div>
                <div className="mt-1 font-semibold">{item.name}</div>
                <div className="text-slate-600">
                  {item.email} · {item.phone}
                </div>
              </div>
              <div className="mt-5 border border-slate-300">
                <div className="grid grid-cols-4 bg-slate-100 px-3 py-2 text-[11px] font-bold">
                  <span>Service</span>
                  <span className="col-span-2">Scope &amp; Description</span>
                  <span className="text-right">Amount</span>
                </div>
                <div className="grid grid-cols-4 px-3 py-3 text-xs">
                  <span className="font-medium">{item.service}</span>
                  <span className="col-span-2 text-slate-700">{description || item.message}</span>
                  <span className="text-right font-mono-tech font-bold">
                    {formatInr(Number(cost || 0))}
                  </span>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3">
                <span className="text-[11px] text-slate-600">
                  Target Delivery Date: {deliveryDate || 'To be confirmed'}
                </span>
                <span className="font-mono-tech text-base font-bold text-[#C45308]">
                  Total: {formatInr(Number(cost || 0))}
                </span>
              </div>
              <div className="mt-5 flex justify-end print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex cursor-pointer items-center gap-1.5 bg-[#071A21] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print / Save as PDF</span>
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-medium text-[#CBD5E1]">
                    Quotation Amount (INR)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={cost}
                    onChange={(e) => setCost(e.target.value)}
                    className="h-9 w-full border border-[#1B3A45] bg-[#0B2027] px-3 font-mono-tech text-white focus:border-[#E15F09] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#CBD5E1]">
                    Quotation Status
                  </label>
                  <select
                    value={stage}
                    disabled={item.quotationStatus === 'paid'}
                    onChange={(e) => setStage(e.target.value as QuotationStage)}
                    className="h-9 w-full border border-[#1B3A45] bg-[#0B2027] px-2.5 text-white focus:border-[#E15F09] focus:outline-none disabled:opacity-60"
                  >
                    {QUOTATION_STAGES.filter(
                      (s) => s !== 'Paid' || item.quotationStatus === 'paid',
                    ).map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#CBD5E1]">Delivery Date</label>
                  <input
                    type="date"
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    className="h-9 w-full border border-[#1B3A45] bg-[#0B2027] px-3 text-white [color-scheme:dark] focus:border-[#E15F09] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-medium text-[#CBD5E1]">Validity Date</label>
                  <input
                    type="date"
                    value={validUntil}
                    onChange={(e) => setValidUntil(e.target.value)}
                    className="h-9 w-full border border-[#1B3A45] bg-[#0B2027] px-3 text-white [color-scheme:dark] focus:border-[#E15F09] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-medium text-[#CBD5E1]">
                  Service Scope &amp; Deliverables Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full border border-[#1B3A45] bg-[#0B2027] p-2.5 text-white focus:border-[#E15F09] focus:outline-none"
                />
              </div>

              {/* Razorpay Payment Link Section */}
              <div className="border border-[#1B3A45] bg-[#0B2027] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold text-[#38BDF8]">
                      Razorpay Payment Link Integration
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#94A3B8]">
                      Payment status is only marked Paid after server-verified Razorpay confirmation
                    </div>
                  </div>
                  {item.quotationStatus !== 'paid' && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={generatingLink}
                        onClick={handleGeneratePaymentLink}
                        className="inline-flex cursor-pointer items-center gap-1.5 border border-[#38BDF8]/60 bg-[#071A21] px-3 py-1.5 text-[11px] font-medium text-[#38BDF8] hover:bg-[#38BDF8]/10"
                      >
                        {generatingLink ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Link2 className="h-3.5 w-3.5" />
                        )}
                        <span>Generate Razorpay Link</span>
                      </button>
                      {linkResult?.shortUrl && (
                        <button
                          type="button"
                          disabled={verifyingPay}
                          onClick={handleVerifyPayment}
                          className="inline-flex cursor-pointer items-center gap-1.5 border border-[#34D399]/60 bg-[#08221C] px-3 py-1.5 text-[11px] font-medium text-[#34D399]"
                        >
                          {verifyingPay ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <RefreshCw className="h-3.5 w-3.5" />
                          )}
                          <span>Verify Payment</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {linkResult?.shortUrl && (
                  <div className="mt-3 flex flex-col gap-3 border-t border-[#16313B] pt-3 sm:flex-row sm:items-center">
                    {linkResult.qrImageUrl && (
                      <img
                        src={linkResult.qrImageUrl}
                        alt="Razorpay Payment QR"
                        className="h-24 w-24 border border-white/10 bg-white p-1"
                      />
                    )}
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="text-[11px] text-[#94A3B8]">
                        Shareable Payment Link {linkResult.mode ? `(${linkResult.mode.toUpperCase()} MODE)` : ''}:
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          readOnly
                          value={linkResult.shortUrl}
                          className="h-8 flex-1 border border-[#1B3A45] bg-[#071A21] px-2.5 font-mono-tech text-[11px] text-[#38BDF8]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard.writeText(linkResult.shortUrl);
                            setCopiedUrl(true);
                            setTimeout(() => setCopiedUrl(false), 1800);
                          }}
                          className="inline-flex h-8 cursor-pointer items-center gap-1 border border-[#1B3A45] bg-[#071A21] px-2.5 text-[11px] text-white"
                        >
                          {copiedUrl ? <Check className="h-3.5 w-3.5 text-[#34D399]" /> : <Copy className="h-3.5 w-3.5" />}
                          <span>{copiedUrl ? 'Copied' : 'Copy'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-[#CBD5E1]">
                <input
                  type="checkbox"
                  checked={sendEmail}
                  onChange={(e) => setSendEmail(e.target.checked)}
                  className="accent-[#E15F09]"
                />
                <span>Send quotation update email notification to {item.email}</span>
              </label>

              <div className="flex justify-end gap-2 border-t border-[#16313B] pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="cursor-pointer border border-[#1B3A45] px-4 py-2 text-[#94A3B8] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex cursor-pointer items-center gap-1.5 bg-[#C45308] px-4 py-2 font-semibold text-white hover:bg-[#E15F09]"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Save Quotation</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. PAYMENTS LEDGER VIEW
 * ========================================================================== */
export function PaymentsView({
  payments,
  onResendReceipt,
  busyId,
}: {
  payments: PaymentRecord[];
  onResendReceipt: (refId: string) => Promise<void>;
  busyId: string | null;
}) {
  const [search, setSearch] = useState('');
  const totalInr = payments.reduce((sum, p) => sum + (p.amountInr || 0), 0);
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return payments;
    return payments.filter(
      (p) =>
        p.referenceId.toLowerCase().includes(q) ||
        p.customerName.toLowerCase().includes(q) ||
        p.customerEmail.toLowerCase().includes(q) ||
        (p.razorpayPaymentId || '').toLowerCase().includes(q),
    );
  }, [payments, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 border-b border-[#16313B] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">Payments Ledger</h2>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Verified Razorpay transactions, UPI settlements, and confirmation email receipts
          </p>
        </div>
        <div className="border border-[#163B32] bg-[#08221C] px-4 py-2 text-right">
          <div className="text-[10px] uppercase tracking-wider text-[#94A3B8]">
            Total Verified Collection
          </div>
          <div className="font-mono-tech text-lg font-bold tabular-nums text-[#34D399]">
            {formatInr(totalInr)}
          </div>
        </div>
      </div>

      <div className="border border-[#1B3A45] bg-[#0B2027] p-3">
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#64748B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reference, customer, or payment ID..."
            className="h-8 w-full border border-[#1B3A45] bg-[#071A21] pl-8 pr-3 text-xs text-white placeholder-[#64748B] focus:border-[#E15F09] focus:outline-none"
          />
        </div>
      </div>

      <div className="border border-[#1B3A45] bg-[#0B2027]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#16313B] bg-[#071A21]/80 text-[11px] uppercase tracking-wider text-[#94A3B8]">
              <tr>
                <th className="px-4 py-3 font-medium">Reference</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Service</th>
                <th className="px-4 py-3 font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Method / Gateway ID</th>
                <th className="px-4 py-3 font-medium">Paid At</th>
                <th className="px-4 py-3 text-right font-medium">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#132C36]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-[#94A3B8]">
                    No verified payments recorded yet.
                  </td>
                </tr>
              ) : (
                filtered.map((pay) => (
                  <tr key={pay.referenceId} className="hover:bg-[#102932]/60">
                    <td className="px-4 py-3 font-mono-tech font-semibold text-[#38BDF8]">
                      {pay.referenceId}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-white">{pay.customerName}</div>
                      <div className="text-[11px] text-[#94A3B8]">{pay.customerEmail}</div>
                    </td>
                    <td className="px-4 py-3 text-[#CBD5E1]">{pay.service}</td>
                    <td className="px-4 py-3 font-mono-tech font-semibold tabular-nums text-[#34D399]">
                      {formatInr(pay.amountInr)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="inline-flex items-center gap-1.5 text-white">
                        <CreditCard className="h-3.5 w-3.5 text-[#38BDF8]" />
                        <span>{pay.paymentMethod}</span>
                      </div>
                      {pay.razorpayPaymentId && (
                        <div className="font-mono-tech text-[10px] text-[#94A3B8]">
                          {pay.razorpayPaymentId}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono-tech tabular-nums text-[#94A3B8]">
                      {formatDateTime(pay.paidAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={busyId === pay.referenceId}
                        onClick={() => void onResendReceipt(pay.referenceId)}
                        className="inline-flex cursor-pointer items-center gap-1 border border-[#1B3A45] bg-[#071A21] px-2.5 py-1 text-[11px] text-white hover:border-[#38BDF8]"
                      >
                        <Send className="h-3 w-3" />
                        <span>{pay.confirmationEmailSent ? 'Resend' : 'Send Email'}</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. PROJECTS MANAGEMENT VIEW + CUSTOMER UPDATE COMPOSER
 * ========================================================================== */
export function ProjectsView({
  projects,
  enquiries,
  teamMembers,
  adminToken,
  selectedProject,
  onSelectProject,
  onRefresh,
  onNotify,
}: {
  projects: ProjectRecord[];
  enquiries: AdminEnquiryItem[];
  teamMembers: TeamMemberItem[];
  adminToken: string;
  selectedProject: ProjectRecord | null;
  onSelectProject: (p: ProjectRecord | null) => void;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ProjectStatus>('all');
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createForm, setCreateForm] = useState({
    enquiryReferenceId: '',
    title: '',
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    service: SERVICE_OPTIONS[0],
    startDate: todayIsoDate(),
    expectedCompletionDate: todayIsoDate(),
    assignedTo: teamMembers[0]?.name || 'Draftline Engineering',
    status: 'Planning' as ProjectStatus,
    progressPercent: 15,
  });

  // Update composer for selectedProject
  const [updateMsg, setUpdateMsg] = useState('');
  const [updateStatus, setUpdateStatus] = useState<ProjectStatus>(
    selectedProject?.status || 'In Progress',
  );
  const [updateProgress, setUpdateProgress] = useState<number>(
    selectedProject?.progressPercent ?? 50,
  );
  const [customerVisible, setCustomerVisible] = useState(true);
  const [sendEmail, setSendEmail] = useState(true);
  const [submittingUpdate, setSubmittingUpdate] = useState(false);

  useEffect(() => {
    if (!selectedProject) return;
    setUpdateStatus(selectedProject.status);
    setUpdateProgress(selectedProject.progressPercent);
    setUpdateMsg('');
  }, [selectedProject]);

  const paidOrders = useMemo(
    () => enquiries.filter((e) => e.quotationStatus === 'paid' || (e.feeInr && e.feeInr > 0)),
    [enquiries],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.projectRef.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.customerName.toLowerCase().includes(q) ||
        p.assignedTo.toLowerCase().includes(q)
      );
    });
  }, [projects, search, statusFilter]);

  const handlePrefillFromOrder = (refId: string) => {
    const found = enquiries.find((e) => e.referenceId === refId);
    if (!found) {
      setCreateForm((p) => ({ ...p, enquiryReferenceId: '' }));
      return;
    }
    setCreateForm((p) => ({
      ...p,
      enquiryReferenceId: found.referenceId,
      title: found.selectedProjectTitle || `${found.service} · ${found.name}`,
      customerName: found.name,
      customerEmail: found.email,
      customerPhone: found.phone,
      service: found.service,
      expectedCompletionDate: found.deliveryDate || p.expectedCompletionDate,
    }));
  };

  const handleCreateProject = async (e: FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch('/api/admin/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(createForm),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; project?: ProjectRecord };
      if (!res.ok || !data.ok) {
        onNotify(data.error || 'Failed to create project.', true);
      } else {
        onNotify(`Project ${data.project?.projectRef || ''} created.`);
        setShowCreate(false);
        await onRefresh();
      }
    } catch {
      onNotify('Network error creating project.', true);
    } finally {
      setCreating(false);
    }
  };

  const handlePostUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedProject) return;
    setSubmittingUpdate(true);
    try {
      const res = await fetch(
        `/api/admin/projects/${encodeURIComponent(selectedProject.projectRef)}/updates`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({
            message: updateMsg,
            status: updateStatus,
            progressPercent: updateProgress,
            customerVisible,
            sendEmail,
          }),
        },
      );
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        project?: ProjectRecord;
      };
      if (!res.ok || !data.ok || !data.project) {
        onNotify(data.error || 'Unable to post project update.', true);
      } else {
        onNotify(`Progress update posted for ${selectedProject.projectRef}.`);
        setUpdateMsg('');
        onSelectProject(data.project);
        await onRefresh();
      }
    } catch {
      onNotify('Network error posting update.', true);
    } finally {
      setSubmittingUpdate(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 border-b border-[#16313B] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">Projects Management</h2>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Assign engineers, track milestones, and publish live updates synced to customer Order Tracking
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex cursor-pointer items-center gap-1.5 border border-[#E15F09] bg-[#C45308] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#E15F09]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New Project</span>
        </button>
      </div>

      {showCreate && (
        <form
          onSubmit={handleCreateProject}
          className="space-y-3 border border-[#E15F09]/50 bg-[#0B2027] p-5 text-xs"
        >
          <div className="flex items-center justify-between border-b border-[#16313B] pb-2">
            <h3 className="font-semibold text-white">Initialize Project</h3>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="cursor-pointer text-[#94A3B8]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {paidOrders.length > 0 && (
            <div>
              <label className="mb-1 block text-[11px] text-[#38BDF8]">
                Auto-fill from Paid Order / Quotation (Optional)
              </label>
              <select
                value={createForm.enquiryReferenceId}
                onChange={(e) => handlePrefillFromOrder(e.target.value)}
                className="h-9 w-full border border-[#1B3A45] bg-[#071A21] px-2.5 text-white"
              >
                <option value="">-- Manual entry --</option>
                {paidOrders.map((o) => (
                  <option key={o.referenceId} value={o.referenceId}>
                    {o.referenceId} · {o.name} ({o.service})
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              required
              value={createForm.title}
              onChange={(e) => setCreateForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="Project Title *"
              className="h-9 border border-[#1B3A45] bg-[#071A21] px-3 text-white"
            />
            <input
              required
              value={createForm.customerName}
              onChange={(e) => setCreateForm((p) => ({ ...p, customerName: e.target.value }))}
              placeholder="Customer Name *"
              className="h-9 border border-[#1B3A45] bg-[#071A21] px-3 text-white"
            />
            <input
              required
              type="email"
              value={createForm.customerEmail}
              onChange={(e) => setCreateForm((p) => ({ ...p, customerEmail: e.target.value }))}
              placeholder="Customer Email *"
              className="h-9 border border-[#1B3A45] bg-[#071A21] px-3 text-white"
            />
            <select
              value={createForm.service}
              onChange={(e) => setCreateForm((p) => ({ ...p, service: e.target.value }))}
              className="h-9 border border-[#1B3A45] bg-[#071A21] px-2.5 text-white"
            >
              {SERVICE_OPTIONS.map((svc) => (
                <option key={svc} value={svc}>
                  {svc}
                </option>
              ))}
            </select>
            <input
              value={createForm.assignedTo}
              onChange={(e) => setCreateForm((p) => ({ ...p, assignedTo: e.target.value }))}
              placeholder="Assigned Team Member"
              className="h-9 border border-[#1B3A45] bg-[#071A21] px-3 text-white"
            />
            <select
              value={createForm.status}
              onChange={(e) =>
                setCreateForm((p) => ({ ...p, status: e.target.value as ProjectStatus }))
              }
              className="h-9 border border-[#1B3A45] bg-[#071A21] px-2.5 text-white"
            >
              {PROJECT_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            <div>
              <label className="mb-1 block text-[10px] text-[#94A3B8]">Start Date</label>
              <input
                type="date"
                value={createForm.startDate}
                onChange={(e) => setCreateForm((p) => ({ ...p, startDate: e.target.value }))}
                className="h-9 w-full border border-[#1B3A45] bg-[#071A21] px-2.5 text-white [color-scheme:dark]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] text-[#94A3B8]">
                Expected Completion
              </label>
              <input
                type="date"
                value={createForm.expectedCompletionDate}
                onChange={(e) =>
                  setCreateForm((p) => ({ ...p, expectedCompletionDate: e.target.value }))
                }
                className="h-9 w-full border border-[#1B3A45] bg-[#071A21] px-2.5 text-white [color-scheme:dark]"
              />
            </div>
            <div className="flex items-end justify-end">
              <button
                type="submit"
                disabled={creating}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 bg-[#C45308] px-4 font-semibold text-white hover:bg-[#E15F09]"
              >
                {creating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Create Project</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Search & Status Filter */}
      <div className="flex flex-wrap items-center gap-2.5 border border-[#1B3A45] bg-[#0B2027] p-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#64748B]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search project ref, title, client, or assignee..."
            className="h-8 w-full border border-[#1B3A45] bg-[#071A21] pl-8 pr-3 text-xs text-white placeholder-[#64748B] focus:border-[#E15F09] focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | ProjectStatus)}
          className="h-8 border border-[#1B3A45] bg-[#071A21] px-2.5 text-xs text-white"
        >
          <option value="all">All Project Statuses</option>
          {PROJECT_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {/* Projects Table */}
      <div className="border border-[#1B3A45] bg-[#0B2027]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#16313B] bg-[#071A21]/80 text-[11px] uppercase tracking-wider text-[#94A3B8]">
              <tr>
                <th className="px-4 py-3 font-medium">Project Ref</th>
                <th className="px-4 py-3 font-medium">Customer &amp; Title</th>
                <th className="px-4 py-3 font-medium">Service</th>
                <th className="px-4 py-3 font-medium">Timeline</th>
                <th className="px-4 py-3 font-medium">Assigned To</th>
                <th className="px-4 py-3 font-medium">Status &amp; Progress</th>
                <th className="px-4 py-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#132C36]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-[#94A3B8]">
                    No projects tracked yet. Click &ldquo;New Project&rdquo; to start delivery tracking.
                  </td>
                </tr>
              ) : (
                filtered.map((proj) => (
                  <tr
                    key={proj.projectRef}
                    onClick={() => {
                      onSelectProject(proj);
                      setUpdateStatus(proj.status);
                      setUpdateProgress(proj.progressPercent);
                    }}
                    className="cursor-pointer transition-colors hover:bg-[#102932]/80"
                  >
                    <td className="px-4 py-3 font-mono-tech font-semibold text-[#EFA573]">
                      <div>{proj.projectRef}</div>
                      {proj.enquiryReferenceId && (
                        <div className="text-[10px] text-[#38BDF8]">
                          Link: {proj.enquiryReferenceId}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-white">{proj.title}</div>
                      <div className="text-[11px] text-[#94A3B8]">{proj.customerName}</div>
                    </td>
                    <td className="px-4 py-3 text-[#CBD5E1]">{proj.service}</td>
                    <td className="px-4 py-3 font-mono-tech text-[11px] tabular-nums text-[#94A3B8]">
                      <div>Start: {proj.startDate}</div>
                      <div>Due: {proj.expectedCompletionDate}</div>
                    </td>
                    <td className="px-4 py-3 text-[#CBD5E1]">{proj.assignedTo}</td>
                    <td className="px-4 py-3">
                      <StatusDot label={proj.status} tone={projectStatusTone(proj.status)} />
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="h-1.5 w-24 bg-[#071A21]">
                          <div
                            className="h-full bg-[#38BDF8]"
                            style={{ width: `${proj.progressPercent}%` }}
                          />
                        </div>
                        <span className="font-mono-tech text-[10px] tabular-nums text-[#CBD5E1]">
                          {proj.progressPercent}%
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectProject(proj);
                          setUpdateStatus(proj.status);
                          setUpdateProgress(proj.progressPercent);
                        }}
                        className="cursor-pointer border border-[#1B3A45] bg-[#071A21] px-2.5 py-1 text-[11px] text-white hover:border-[#E15F09]"
                      >
                        Update
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected Project Update Modal */}
      {selectedProject && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-xs">
          <div className="flex h-full w-full max-w-xl flex-col border-l border-[#1B3A45] bg-[#071A21] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#16313B] bg-[#0B2027] px-5 py-4">
              <div>
                <div className="font-mono-tech text-xs font-semibold text-[#EFA573]">
                  {selectedProject.projectRef}
                  {selectedProject.enquiryReferenceId
                    ? ` · Order ${selectedProject.enquiryReferenceId}`
                    : ''}
                </div>
                <h3 className="mt-0.5 text-sm font-semibold text-white">
                  {selectedProject.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onSelectProject(null)}
                className="cursor-pointer border border-[#1B3A45] p-1.5 text-[#94A3B8] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5 text-xs">
              <form
                onSubmit={handlePostUpdate}
                className="space-y-3 border border-[#1B3A45] bg-[#0B2027] p-4"
              >
                <div className="flex items-center gap-2 font-semibold text-white">
                  <FolderKanban className="h-4 w-4 text-[#38BDF8]" />
                  <span>Post Progress Update</span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] text-[#94A3B8]">New Status</label>
                    <select
                      value={updateStatus}
                      onChange={(e) => setUpdateStatus(e.target.value as ProjectStatus)}
                      className="h-9 w-full border border-[#1B3A45] bg-[#071A21] px-2.5 text-white"
                    >
                      {PROJECT_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-[#94A3B8]">
                      Progress: <span className="font-mono-tech text-white">{updateProgress}%</span>
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={updateProgress}
                      onChange={(e) => setUpdateProgress(Number(e.target.value))}
                      className="mt-2 w-full accent-[#E15F09]"
                    />
                  </div>
                </div>
                <textarea
                  required
                  rows={3}
                  value={updateMsg}
                  onChange={(e) => setUpdateMsg(e.target.value)}
                  placeholder="Describe completed milestone, prototype test result, or next step..."
                  className="w-full border border-[#1B3A45] bg-[#071A21] p-2.5 text-white focus:border-[#E15F09] focus:outline-none"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-4">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-[#CBD5E1]">
                      <input
                        type="checkbox"
                        checked={customerVisible}
                        onChange={(e) => setCustomerVisible(e.target.checked)}
                        className="accent-[#38BDF8]"
                      />
                      <span>Show on Customer Order Tracker</span>
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 text-[#CBD5E1]">
                      <input
                        type="checkbox"
                        checked={sendEmail}
                        onChange={(e) => setSendEmail(e.target.checked)}
                        className="accent-[#E15F09]"
                      />
                      <span>Email Customer</span>
                    </label>
                  </div>
                  <button
                    type="submit"
                    disabled={submittingUpdate}
                    className="inline-flex cursor-pointer items-center gap-1.5 bg-[#C45308] px-4 py-2 font-semibold text-white hover:bg-[#E15F09]"
                  >
                    {submittingUpdate && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>Publish Update</span>
                  </button>
                </div>
              </form>

              <div className="border border-[#1B3A45] bg-[#0B2027] p-4">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Milestone History ({selectedProject.updates.length})
                </h4>
                <div className="mt-3 space-y-3">
                  {selectedProject.updates.map((upd) => (
                    <div
                      key={upd.id}
                      className="border-b border-[#16313B] pb-3 last:border-b-0 last:pb-0"
                    >
                      <div className="flex items-center justify-between">
                        <StatusDot label={upd.status} tone={projectStatusTone(upd.status)} />
                        <span className="font-mono-tech text-[10px] tabular-nums text-[#64748B]">
                          {formatDateTime(upd.createdAt)}
                        </span>
                      </div>
                      <p className="mt-1.5 text-white">{upd.message}</p>
                      <div className="mt-1 text-[10px] text-[#94A3B8]">
                        By {upd.author} · {upd.customerVisible ? 'Visible to customer' : 'Internal note'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 6. NOTIFICATIONS & EMAIL DISPATCH VIEW
 * ========================================================================== */
export function NotificationsView({
  notifications,
  emails,
  onMarkRead,
  onMarkAllRead,
}: {
  notifications: NotificationItem[];
  emails: AdminEmailLogItem[];
  onMarkRead: (id: string) => Promise<void>;
  onMarkAllRead: () => Promise<void>;
}) {
  const [tab, setTab] = useState<'alerts' | 'emails'>('alerts');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#16313B] pb-4">
        <div>
          <h2 className="text-lg font-semibold text-white">Notifications &amp; Email Dispatch</h2>
          <p className="mt-1 text-xs text-[#94A3B8]">
            System event alerts (registrations, enquiries, quotes, verified payments, project updates) &amp; email log
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex border border-[#1B3A45] bg-[#0B2027] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setTab('alerts')}
              className={`cursor-pointer px-3 py-1.5 font-medium ${
                tab === 'alerts' ? 'bg-[#C45308] text-white' : 'text-[#94A3B8]'
              }`}
            >
              Alerts ({notifications.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('emails')}
              className={`cursor-pointer px-3 py-1.5 font-medium ${
                tab === 'emails' ? 'bg-[#C45308] text-white' : 'text-[#94A3B8]'
              }`}
            >
              Email History ({emails.length})
            </button>
          </div>
          {tab === 'alerts' && (
            <button
              type="button"
              onClick={() => void onMarkAllRead()}
              className="inline-flex cursor-pointer items-center gap-1.5 border border-[#1B3A45] bg-[#0B2027] px-3 py-1.5 text-xs text-[#38BDF8] hover:border-[#38BDF8]"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              <span>Mark All Read</span>
            </button>
          )}
        </div>
      </div>

      {tab === 'alerts' ? (
        <div className="divide-y divide-[#132C36] border border-[#1B3A45] bg-[#0B2027]">
          {notifications.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#94A3B8]">
              No system notifications recorded yet.
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`flex items-start justify-between gap-4 px-5 py-3.5 text-xs ${
                  n.isRead ? 'opacity-70' : 'bg-[#0E2730]/60'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 border border-[#1B3A45] bg-[#071A21] p-1.5 text-[#38BDF8]">
                    <Bell className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-white">{n.title}</span>
                      {!n.isRead && (
                        <span className="h-1.5 w-1.5 rounded-full bg-[#E15F09]" />
                      )}
                      {n.emailSent && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-[#34D399]">
                          <Mail className="h-3 w-3" /> Email sent
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[#CBD5E1]">{n.message}</p>
                    <div className="mt-1 font-mono-tech text-[10px] text-[#64748B]">
                      {formatDateTime(n.createdAt)} · Channel: {n.channel.toUpperCase()}
                    </div>
                  </div>
                </div>
                {!n.isRead && (
                  <button
                    type="button"
                    onClick={() => void onMarkRead(n.id)}
                    className="shrink-0 cursor-pointer border border-[#1B3A45] px-2.5 py-1 text-[11px] text-[#94A3B8] hover:text-white"
                  >
                    Mark read
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="border border-[#1B3A45] bg-[#0B2027]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#16313B] bg-[#071A21]/80 text-[11px] uppercase tracking-wider text-[#94A3B8]">
                <tr>
                  <th className="px-4 py-3 font-medium">Reference</th>
                  <th className="px-4 py-3 font-medium">Recipient</th>
                  <th className="px-4 py-3 font-medium">Subject</th>
                  <th className="px-4 py-3 font-medium">Provider</th>
                  <th className="px-4 py-3 font-medium">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#132C36]">
                {emails.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-[#94A3B8]">
                      No emails dispatched yet.
                    </td>
                  </tr>
                ) : (
                  emails.map((em, idx) => (
                    <tr key={`${em.referenceId}-${idx}`}>
                      <td className="px-4 py-3 font-mono-tech text-[#38BDF8]">{em.referenceId}</td>
                      <td className="px-4 py-3 text-white">{em.to}</td>
                      <td className="px-4 py-3 text-[#CBD5E1]">{em.subject}</td>
                      <td className="px-4 py-3">
                        <StatusDot
                          label={em.sent ? `Sent (${em.provider})` : 'Recorded only'}
                          tone={em.sent ? 'emerald' : 'amber'}
                        />
                      </td>
                      <td className="px-4 py-3 font-mono-tech tabular-nums text-[#94A3B8]">
                        {formatDateTime(em.loggedAt)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 7. TEAM & ACCESS (RBAC) VIEW
 * ========================================================================== */
export function TeamAccessView({
  members,
  currentRole,
  adminToken,
  onRefresh,
  onNotify,
}: {
  members: TeamMemberItem[];
  currentRole: AdminRole;
  adminToken: string;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<AdminRole>('Operations Manager');
  const [passcode, setPasscode] = useState('');
  const [saving, setSaving] = useState(false);

  const isSuperAdmin = currentRole === 'Super Admin';

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/team', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ name, email, role, passcode }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        onNotify(data.error || 'Unable to add team member.', true);
      } else {
        onNotify(`Added ${name} (${role}).`);
        setShowAdd(false);
        setName('');
        setEmail('');
        setPasscode('');
        await onRefresh();
      }
    } catch {
      onNotify('Network error adding team member.', true);
    } finally {
      setSaving(false);
    }
  };

  const handleRoleUpdate = async (id: string, nextRole: AdminRole, nextStatus?: 'active' | 'inactive') => {
    const res = await fetch(`/api/admin/team/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ role: nextRole, ...(nextStatus ? { status: nextStatus } : {}) }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      onNotify(data.error || 'Failed to update member.', true);
    } else {
      onNotify('Team permissions updated.');
      await onRefresh();
    }
  };

  const handleRemove = async (id: string) => {
    const res = await fetch(`/api/admin/team/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      onNotify('Team member removed.');
      await onRefresh();
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#16313B] pb-4">
        <div>
          <h2 className="text-lg font-semibold text-white">Team &amp; Access Control</h2>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Manage Draftline staff roles, scoped console credentials, and operational permissions
          </p>
        </div>
        {isSuperAdmin && (
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex cursor-pointer items-center gap-1.5 border border-[#E15F09] bg-[#C45308] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#E15F09]"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Add Team Member</span>
          </button>
        )}
      </div>

      {showAdd && isSuperAdmin && (
        <form
          onSubmit={handleAdd}
          className="grid grid-cols-1 gap-3 border border-[#E15F09]/50 bg-[#0B2027] p-4 text-xs sm:grid-cols-2 lg:grid-cols-4"
        >
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full Name *"
            className="h-9 border border-[#1B3A45] bg-[#071A21] px-3 text-white"
          />
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Work Email *"
            className="h-9 border border-[#1B3A45] bg-[#071A21] px-3 text-white"
          />
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as AdminRole)}
            className="h-9 border border-[#1B3A45] bg-[#071A21] px-2.5 text-white"
          >
            {(
              [
                'Super Admin',
                'Operations Manager',
                'Finance & Quotations',
                'Engineering Lead',
                'Support',
              ] as AdminRole[]
            ).map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <input
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Login Passcode (8+ chars)"
              className="h-9 flex-1 border border-[#1B3A45] bg-[#071A21] px-3 text-white"
            />
            <button
              type="submit"
              disabled={saving}
              className="cursor-pointer bg-[#C45308] px-3.5 font-semibold text-white hover:bg-[#E15F09]"
            >
              {saving ? '...' : 'Save'}
            </button>
          </div>
        </form>
      )}

      <div className="border border-[#1B3A45] bg-[#0B2027]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#16313B] bg-[#071A21]/80 text-[11px] uppercase tracking-wider text-[#94A3B8]">
            <tr>
              <th className="px-5 py-3 font-medium">Member</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Last Active</th>
              <th className="px-5 py-3 text-right font-medium">Manage</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#132C36]">
            {members.map((m) => (
              <tr key={m.id}>
                <td className="px-5 py-3">
                  <div className="font-medium text-white">{m.name}</div>
                  <div className="text-[11px] text-[#94A3B8]">{m.email}</div>
                </td>
                <td className="px-4 py-3">
                  {isSuperAdmin && m.id !== 'TM-PRIMARY' ? (
                    <select
                      value={m.role}
                      onChange={(e) => void handleRoleUpdate(m.id, e.target.value as AdminRole)}
                      className="h-7 border border-[#1B3A45] bg-[#071A21] px-2 text-xs text-white"
                    >
                      {(
                        [
                          'Super Admin',
                          'Operations Manager',
                          'Finance & Quotations',
                          'Engineering Lead',
                          'Support',
                        ] as AdminRole[]
                      ).map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="text-[#EFA573]">{m.role}</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <StatusDot
                    label={m.status === 'active' ? 'Active' : 'Inactive'}
                    tone={m.status === 'active' ? 'emerald' : 'rose'}
                  />
                </td>
                <td className="px-4 py-3 font-mono-tech tabular-nums text-[#94A3B8]">
                  {formatDateTime(m.lastActiveAt)}
                </td>
                <td className="px-5 py-3 text-right">
                  {isSuperAdmin && m.id !== 'TM-PRIMARY' ? (
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          void handleRoleUpdate(
                            m.id,
                            m.role,
                            m.status === 'active' ? 'inactive' : 'active',
                          )
                        }
                        className="cursor-pointer border border-[#1B3A45] px-2 py-1 text-[11px] text-[#CBD5E1] hover:border-[#38BDF8]"
                      >
                        {m.status === 'active' ? 'Deactivate' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleRemove(m.id)}
                        className="cursor-pointer border border-[#1B3A45] p-1 text-[#94A3B8] hover:text-[#FB7185]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <span className="text-[11px] text-[#64748B]">Primary Root</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ============================================================================
 * 8. SETTINGS & SYSTEM INTEGRATIONS VIEW
 * ========================================================================== */
export function SettingsView({
  overview,
  adminToken,
  onNotify,
}: {
  overview: DatabaseOverview | null;
  adminToken: string;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [savingPass, setSavingPass] = useState(false);

  const handleChangePasscode = async (e: FormEvent) => {
    e.preventDefault();
    if (newPass !== confirmPass) {
      onNotify('New passcodes do not match.', true);
      return;
    }
    setSavingPass(true);
    try {
      const res = await fetch('/api/admin/change-passcode', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ oldPasscode: oldPass, newPasscode: newPass }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; message?: string };
      if (!res.ok || !data.ok) {
        onNotify(data.error || 'Unable to change passcode.', true);
      } else {
        onNotify(data.message || 'Passcode updated successfully.');
        setOldPass('');
        setNewPass('');
        setConfirmPass('');
      }
    } catch {
      onNotify('Network error updating passcode.', true);
    } finally {
      setSavingPass(false);
    }
  };

  const storage = overview?.storage;
  return (
    <div className="space-y-6">
      <div className="border-b border-[#16313B] pb-4">
        <h2 className="text-lg font-semibold text-white">Settings &amp; Integrations</h2>
        <p className="mt-1 text-xs text-[#94A3B8]">
          Database health, Razorpay test/live gateway status, email transport, and console passcode security
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Integration Status */}
        <div className="space-y-3 border border-[#1B3A45] bg-[#0B2027] p-5 text-xs">
          <div className="flex items-center gap-2 font-semibold text-white">
            <ShieldCheck className="h-4 w-4 text-[#38BDF8]" />
            <span>Platform Integrations</span>
          </div>

          <div className="divide-y divide-[#16313B]">
            <div className="flex items-center justify-between py-2.5">
              <span className="text-[#CBD5E1]">Supabase PostgreSQL</span>
              <StatusDot
                label={
                  storage?.supabaseSynced
                    ? storage.supabaseHasServiceRole
                      ? 'Connected (Service Role)'
                      : 'Connected (Anon + RPC)'
                    : storage?.supabaseConfigured
                      ? 'Configured'
                      : 'Local JSONL Fallback'
                }
                tone={storage?.supabaseSynced ? 'emerald' : 'amber'}
              />
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-[#CBD5E1]">Razorpay Gateway</span>
              <StatusDot
                label={
                  storage?.razorpayConfigured
                    ? `Active (${storage.razorpayMode?.toUpperCase() || 'TEST'} Mode)`
                    : 'Not Configured'
                }
                tone={storage?.razorpayConfigured ? 'cyan' : 'rose'}
              />
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-[#CBD5E1]">Email Delivery Transport</span>
              <StatusDot
                label={
                  storage?.emailProvider === 'resend'
                    ? 'Resend API Live'
                    : storage?.emailProvider === 'smtp'
                      ? 'SMTP Live'
                      : 'Server Log Only'
                }
                tone={storage?.emailProvider === 'log-only' ? 'amber' : 'emerald'}
              />
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-[#CBD5E1]">Razorpay Webhook Endpoint</span>
              <code className="font-mono-tech text-[11px] text-[#38BDF8]">
                /api/webhooks/razorpay
              </code>
            </div>
          </div>
          {storage?.supabaseWarning && (
            <div className="border border-[#FBBF24]/40 bg-[#1E1709] p-3 text-[11px] text-[#FBBF24]">
              Supabase notice: {storage.supabaseWarning}
            </div>
          )}
        </div>

        {/* Passcode Management */}
        <form
          onSubmit={handleChangePasscode}
          className="space-y-3 border border-[#1B3A45] bg-[#0B2027] p-5 text-xs"
        >
          <div className="flex items-center gap-2 font-semibold text-white">
            <KeyRound className="h-4 w-4 text-[#EFA573]" />
            <span>Rotate Primary Admin Passcode</span>
          </div>
          {storage?.passcodeSource === 'env' ? (
            <p className="text-[#94A3B8]">
              Passcode is currently managed via the <code className="text-white">ADMIN_PASSCODE</code> server environment secret.
            </p>
          ) : (
            <>
              <input
                type="password"
                required
                value={oldPass}
                onChange={(e) => setOldPass(e.target.value)}
                placeholder="Current Admin Passcode"
                className="h-9 w-full border border-[#1B3A45] bg-[#071A21] px-3 text-white"
              />
              <input
                type="password"
                required
                minLength={8}
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="New Passcode (8+ characters)"
                className="h-9 w-full border border-[#1B3A45] bg-[#071A21] px-3 text-white"
              />
              <input
                type="password"
                required
                minLength={8}
                value={confirmPass}
                onChange={(e) => setConfirmPass(e.target.value)}
                placeholder="Confirm New Passcode"
                className="h-9 w-full border border-[#1B3A45] bg-[#071A21] px-3 text-white"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingPass}
                  className="inline-flex cursor-pointer items-center gap-1.5 bg-[#C45308] px-4 py-2 font-semibold text-white hover:bg-[#E15F09]"
                >
                  {savingPass && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Update Passcode</span>
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}

/* ============================================================================
 * 9. ENQUIRY INSPECT & EDIT DRAWER (PRESERVING FULL CONTACT BRIEF + UPLOADS)
 * ========================================================================== */
export function EnquiryDetailDrawer({
  item,
  adminToken,
  onClose,
  onRefresh,
  onNotify,
}: {
  item: AdminEnquiryItem | null;
  adminToken: string;
  onClose: () => void;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, isError?: boolean) => void;
}) {
  const [form, setForm] = useState({
    name: item?.name || '',
    email: item?.email || '',
    phone: item?.phone || '',
    whatsapp: item?.whatsapp || '',
    city: item?.city || '',
    address: item?.address || '',
    pincode: item ? getEnquiryPincode(item) : '',
    service: item?.service || SERVICE_OPTIONS[0],
    enquiryStage: item?.enquiryStage || 'New',
    quotedCostInr: item?.quotedCostInr ? String(item.quotedCostInr) : '',
    deliveryDate: item?.deliveryDate || '',
    message: item?.message || '',
  });
  const [saving, setSaving] = useState(false);

  if (!item) return null;

  const briefEntries = getContactFormBriefEntries(item);
  const sampleStored =
    typeof item.details?.sampleStoredAs === 'string' ? item.details.sampleStoredAs : '';
  const ipStored =
    typeof item.details?.ipDocumentStoredAs === 'string' ? item.details.ipDocumentStoredAs : '';

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(
        `/api/admin/enquiries/${encodeURIComponent(item.referenceId)}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({
            ...form,
            quotedCostInr: form.quotedCostInr ? Number(form.quotedCostInr) : null,
          }),
        },
      );
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        onNotify(data.error || 'Unable to save enquiry updates.', true);
      } else {
        onNotify(`Updated enquiry ${item.referenceId}.`);
        await onRefresh();
        onClose();
      }
    } catch {
      onNotify('Network error saving enquiry.', true);
    } finally {
      setSaving(false);
    }
  };

  const downloadUpload = async (
    folder: 'samples' | 'ip-documents',
    storedAs: string,
    origName: string,
  ) => {
    const res = await fetch(`/api/admin/uploads/${folder}/${encodeURIComponent(storedAs)}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = origName || storedAs;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-2xl flex-col border-l border-[#1B3A45] bg-[#071A21] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#16313B] bg-[#0B2027] px-6 py-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono-tech text-xs font-semibold text-[#38BDF8]">
                {item.referenceId}
              </span>
              <span className="text-[11px] text-[#94A3B8]">
                {formatDateTime(item.submittedAt)}
              </span>
            </div>
            <h3 className="mt-0.5 text-sm font-semibold text-white">
              Enquiry &amp; Contact Form Inspector
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer border border-[#1B3A45] p-1.5 text-[#94A3B8] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex-1 space-y-4 overflow-y-auto p-6 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[#94A3B8]">Name</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                className="h-9 w-full border border-[#1B3A45] bg-[#0B2027] px-3 text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[#94A3B8]">Email</label>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                className="h-9 w-full border border-[#1B3A45] bg-[#0B2027] px-3 text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[#94A3B8]">Phone</label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                className="h-9 w-full border border-[#1B3A45] bg-[#0B2027] px-3 text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[#94A3B8]">WhatsApp</label>
              <input
                value={form.whatsapp}
                onChange={(e) => setForm((p) => ({ ...p, whatsapp: e.target.value }))}
                className="h-9 w-full border border-[#1B3A45] bg-[#0B2027] px-3 text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[#94A3B8]">City</label>
              <input
                value={form.city}
                onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                className="h-9 w-full border border-[#1B3A45] bg-[#0B2027] px-3 text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[#94A3B8]">Pincode</label>
              <input
                value={form.pincode}
                onChange={(e) => setForm((p) => ({ ...p, pincode: e.target.value }))}
                className="h-9 w-full border border-[#1B3A45] bg-[#0B2027] px-3 text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-[#94A3B8]">Service</label>
              <select
                value={form.service}
                onChange={(e) => setForm((p) => ({ ...p, service: e.target.value }))}
                className="h-9 w-full border border-[#1B3A45] bg-[#0B2027] px-2.5 text-white"
              >
                {SERVICE_OPTIONS.map((svc) => (
                  <option key={svc} value={svc}>
                    {svc}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[#94A3B8]">Enquiry Lifecycle Stage</label>
              <select
                value={form.enquiryStage}
                onChange={(e) =>
                  setForm((p) => ({ ...p, enquiryStage: e.target.value as EnquiryStage }))
                }
                className="h-9 w-full border border-[#1B3A45] bg-[#0B2027] px-2.5 text-white"
              >
                {ENQUIRY_STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[#94A3B8]">Message / Brief</label>
            <textarea
              rows={3}
              value={form.message}
              onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
              className="w-full border border-[#1B3A45] bg-[#0B2027] p-2.5 text-white"
            />
          </div>

          {(sampleStored || ipStored) && (
            <div className="flex flex-wrap gap-2 border border-[#1B3A45] bg-[#0B2027] p-3">
              {sampleStored && (
                <button
                  type="button"
                  onClick={() =>
                    void downloadUpload(
                      'samples',
                      sampleStored,
                      String(item.details?.sampleOriginalName || sampleStored),
                    )
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 border border-[#38BDF8]/50 bg-[#071A21] px-3 py-1.5 text-[#38BDF8]"
                >
                  <FileText className="h-3.5 w-3.5" />
                  <span>Download Sample ({String(item.details?.sampleOriginalName || sampleStored)})</span>
                </button>
              )}
              {ipStored && (
                <button
                  type="button"
                  onClick={() =>
                    void downloadUpload(
                      'ip-documents',
                      ipStored,
                      String(item.details?.ipDocumentOriginalName || ipStored),
                    )
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 border border-[#E15F09]/50 bg-[#071A21] px-3 py-1.5 text-[#EFA573]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download IP File ({String(item.details?.ipDocumentOriginalName || ipStored)})</span>
                </button>
              )}
            </div>
          )}

          {briefEntries.length > 0 && (
            <div className="border border-[#1B3A45] bg-[#0B2027] p-4">
              <div className="font-mono-tech text-[10px] uppercase tracking-wider text-[#EFA573]">
                Submitted Contact Form &amp; Service Fields
              </div>
              <dl className="mt-2.5 space-y-1.5">
                {briefEntries.map((entry) => (
                  <div
                    key={entry.key}
                    className="flex justify-between gap-4 border-b border-[#132C36] pb-1 last:border-b-0"
                  >
                    <dt className="text-[#94A3B8]">{entry.label}</dt>
                    <dd className="text-right font-medium text-white">{entry.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-[#16313B] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer border border-[#1B3A45] px-4 py-2 text-[#94A3B8] hover:text-white"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex cursor-pointer items-center gap-1.5 bg-[#C45308] px-4 py-2 font-semibold text-white hover:bg-[#E15F09]"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Edit3 className="h-3.5 w-3.5" />}
              <span>Save Changes</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
