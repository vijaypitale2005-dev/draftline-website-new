import {
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FolderCheck,
  FolderKanban,
  IndianRupee,
  Inbox,
  Search,
  Send,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BusinessOverviewLineChart,
  KpiSparkline,
  ProjectStatusDonut,
} from './AdminCharts';
import type {
  AdminEnquiryItem,
  AdminNavSection,
  CustomerSummary,
  DateFilterPreset,
  EnquiryStage,
  PaymentRecord,
  ProjectRecord,
  QuotationStage,
} from './types';
import {
  CALL_SLOT_LIST,
  ENQUIRY_STAGES,
  QUOTATION_STAGES,
  SERVICE_OPTIONS,
  downloadCsvFile,
  formatDateShort,
  formatInr,
  getDateRangeBounds,
  isQuotationItem,
  todayIsoDate,
} from './types';

function computeGrowthPct(current: number, previous: number): { label: string; positive: boolean } {
  if (previous <= 0 && current <= 0) return { label: '0.0%', positive: true };
  if (previous <= 0) return { label: '+100%', positive: true };
  const pct = ((current - previous) / previous) * 100;
  const rounded = pct.toFixed(1);
  return {
    label: `${pct >= 0 ? '+' : ''}${rounded}%`,
    positive: pct >= 0,
  };
}

export function StatusDot({
  label,
  tone,
}: {
  label: string;
  tone: 'cyan' | 'copper' | 'emerald' | 'amber' | 'rose' | 'silver';
}) {
  const colors: Record<typeof tone, string> = {
    cyan: 'bg-[#38BDF8] text-[#38BDF8]',
    copper: 'bg-[#E15F09] text-[#EFA573]',
    emerald: 'bg-[#34D399] text-[#34D399]',
    amber: 'bg-[#FBBF24] text-[#FBBF24]',
    rose: 'bg-[#FB7185] text-[#FB7185]',
    silver: 'bg-[#94A3B8] text-[#94A3B8]',
  };
  const [dotClass, textClass] = colors[tone].split(' ');
  return (
    <span className={`inline-flex items-center gap-2 text-xs font-medium ${textClass}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} />
      <span>{label}</span>
    </span>
  );
}

export function enquiryStageTone(
  stage: EnquiryStage,
): 'cyan' | 'copper' | 'emerald' | 'amber' | 'rose' | 'silver' {
  if (stage === 'Converted') return 'emerald';
  if (stage === 'Quotation Sent') return 'cyan';
  if (stage === 'Quotation Pending' || stage === 'In Discussion') return 'amber';
  if (stage === 'Closed') return 'rose';
  if (stage === 'Under Review') return 'copper';
  return 'silver';
}

export function quotationStageTone(
  stage: QuotationStage,
): 'cyan' | 'copper' | 'emerald' | 'amber' | 'rose' | 'silver' {
  if (stage === 'Paid') return 'emerald';
  if (stage === 'Approved' || stage === 'Sent') return 'cyan';
  if (stage === 'Awaiting Payment') return 'copper';
  if (stage === 'Expired' || stage === 'Cancelled') return 'rose';
  return 'amber';
}

interface DashboardOverviewViewProps {
  enquiries: AdminEnquiryItem[];
  customers: CustomerSummary[];
  payments: PaymentRecord[];
  projects: ProjectRecord[];
  onNavigate: (section: AdminNavSection) => void;
  onInspectEnquiry: (item: AdminEnquiryItem) => void;
  onManageQuotation: (item: AdminEnquiryItem) => void;
}

export function DashboardOverviewView({
  enquiries,
  customers,
  payments,
  projects,
  onNavigate,
  onInspectEnquiry,
  onManageQuotation,
}: DashboardOverviewViewProps) {
  const [datePreset, setDatePreset] = useState<DateFilterPreset>('30d');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState(todayIsoDate);

  // Recent Enquiries table state
  const [enqSearch, setEnqSearch] = useState('');
  const [enqStageFilter, setEnqStageFilter] = useState<'all' | EnquiryStage>('all');
  const [enqPage, setEnqPage] = useState(1);

  // Recent Quotations table state
  const [qtnSearch, setQtnSearch] = useState('');
  const [qtnStageFilter, setQtnStageFilter] = useState<'all' | QuotationStage>('all');
  const [qtnPage, setQtnPage] = useState(1);

  const bounds = useMemo(
    () => getDateRangeBounds(datePreset, customStart, customEnd),
    [datePreset, customStart, customEnd],
  );

  const inCurrentRange = useCallback(
    (iso: string | null | undefined) => {
      if (!iso) return false;
      const ms = Date.parse(iso);
      if (Number.isNaN(ms)) return false;
      if (bounds.startMs === 0) return true;
      return ms >= bounds.startMs && ms <= bounds.endMs;
    },
    [bounds],
  );

  const inPreviousRange = useCallback(
    (iso: string | null | undefined) => {
      if (!iso || bounds.prevEndMs === 0) return false;
      const ms = Date.parse(iso);
      if (Number.isNaN(ms)) return false;
      return ms >= bounds.prevStartMs && ms <= bounds.prevEndMs;
    },
    [bounds],
  );

  const metrics = useMemo(() => {
    const currCustomers = customers.filter((c) => inCurrentRange(c.registrationDate));
    const prevCustomers = customers.filter((c) => inPreviousRange(c.registrationDate));

    const currEnquiries = enquiries.filter((e) => inCurrentRange(e.submittedAt));
    const prevEnquiries = enquiries.filter((e) => inPreviousRange(e.submittedAt));

    const currQuotationsSent = enquiries.filter(
      (e) =>
        isQuotationItem(e) &&
        (e.quotationStatus === 'approved' ||
          e.quotationStatus === 'paid' ||
          e.quotationStage === 'Sent' ||
          e.quotationStage === 'Awaiting Payment') &&
        inCurrentRange(e.approvedAt || e.submittedAt),
    );
    const prevQuotationsSent = enquiries.filter(
      (e) =>
        isQuotationItem(e) &&
        (e.quotationStatus === 'approved' || e.quotationStatus === 'paid') &&
        inPreviousRange(e.approvedAt || e.submittedAt),
    );

    const currPayments = payments.filter((p) => inCurrentRange(p.paidAt));
    const prevPayments = payments.filter((p) => inPreviousRange(p.paidAt));
    const currRevenue = currPayments.reduce((sum, p) => sum + (p.amountInr || 0), 0);
    const prevRevenue = prevPayments.reduce((sum, p) => sum + (p.amountInr || 0), 0);

    const pendingEnquiriesCount = enquiries.filter(
      (e) =>
        e.enquiryStage === 'New' ||
        e.enquiryStage === 'Under Review' ||
        e.enquiryStage === 'In Discussion' ||
        e.enquiryStage === 'Quotation Pending',
    ).length;

    const awaitingPaymentCount = enquiries.filter(
      (e) =>
        isQuotationItem(e) &&
        e.quotationStatus === 'approved' &&
        e.quotationStage !== 'Cancelled' &&
        e.quotationStage !== 'Expired',
    ).length;

    const activeProjectsCount = projects.filter(
      (p) => p.status !== 'Completed' && p.status !== 'Delivered',
    ).length;

    const completedProjectsCount = projects.filter(
      (p) => p.status === 'Completed' || p.status === 'Delivered',
    ).length;

    // 7-point real sparkline for customers by week/day across last 7 days
    const nowMs = Date.now();
    const customerSpark: number[] = [];
    for (let i = 6; i >= 0; i -= 1) {
      const dayEnd = nowMs - i * 86400000;
      const dayStart = dayEnd - 86400000;
      customerSpark.push(
        customers.filter((c) => {
          const ts = Date.parse(c.registrationDate);
          return ts >= dayStart && ts < dayEnd;
        }).length,
      );
    }

    return {
      totalCustomers: bounds.startMs === 0 ? customers.length : currCustomers.length,
      customerGrowth: computeGrowthPct(currCustomers.length, prevCustomers.length),
      customerSpark,
      totalEnquiries: bounds.startMs === 0 ? enquiries.length : currEnquiries.length,
      enquiryGrowth: computeGrowthPct(currEnquiries.length, prevEnquiries.length),
      quotationsSent: currQuotationsSent.length,
      quotationGrowth: computeGrowthPct(currQuotationsSent.length, prevQuotationsSent.length),
      paymentsCount: currPayments.length,
      paymentsRevenueInr: currRevenue,
      paymentGrowth: computeGrowthPct(currRevenue, prevRevenue),
      pendingEnquiriesCount,
      awaitingPaymentCount,
      activeProjectsCount,
      completedProjectsCount,
    };
  }, [customers, enquiries, payments, projects, bounds, inCurrentRange, inPreviousRange]);

  const filteredEnquiries = useMemo(() => {
    const q = enqSearch.trim().toLowerCase();
    return enquiries.filter((item) => {
      if (enqStageFilter !== 'all' && item.enquiryStage !== enqStageFilter) return false;
      if (!q) return true;
      return (
        item.referenceId.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.service.toLowerCase().includes(q)
      );
    });
  }, [enquiries, enqSearch, enqStageFilter]);

  const enqPageSize = 5;
  const enqTotalPages = Math.max(1, Math.ceil(filteredEnquiries.length / enqPageSize));
  const pagedEnquiries = filteredEnquiries.slice(
    (enqPage - 1) * enqPageSize,
    enqPage * enqPageSize,
  );

  const quotationRows = useMemo(() => {
    const q = qtnSearch.trim().toLowerCase();
    return enquiries.filter((item) => {
      if (!isQuotationItem(item)) return false;
      if (qtnStageFilter !== 'all' && item.quotationStage !== qtnStageFilter) return false;
      if (!q) return true;
      return (
        item.referenceId.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.service.toLowerCase().includes(q)
      );
    });
  }, [enquiries, qtnSearch, qtnStageFilter]);

  const qtnPageSize = 5;
  const qtnTotalPages = Math.max(1, Math.ceil(quotationRows.length / qtnPageSize));
  const pagedQuotations = quotationRows.slice(
    (qtnPage - 1) * qtnPageSize,
    qtnPage * qtnPageSize,
  );

  return (
    <div className="space-y-6">
      {/* Header + Date Filter */}
      <div className="flex flex-col gap-4 border-b border-[#16313B] pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
            Welcome back, Admin
          </h1>
          <p className="mt-1 text-xs text-[#94A3B8] sm:text-sm">
            Manage customers, enquiries, quotations, payments and projects from one place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center border border-[#1B3A45] bg-[#0B2027] p-0.5">
            {(
              [
                { id: 'today', label: 'Today' },
                { id: '7d', label: 'Last 7 Days' },
                { id: '30d', label: 'Last 30 Days' },
                { id: '90d', label: 'Last 90 Days' },
                { id: 'all', label: 'All Time' },
                { id: 'custom', label: 'Custom Range' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDatePreset(opt.id)}
                className={`cursor-pointer px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                  datePreset === opt.id
                    ? 'bg-[#C45308] text-white'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {datePreset === 'custom' && (
            <div className="flex items-center gap-1.5 border border-[#1B3A45] bg-[#0B2027] px-2 py-1 text-xs">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="bg-transparent text-[11px] text-white [color-scheme:dark] focus:outline-none"
              />
              <span className="text-[#64748B]">to</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="bg-transparent text-[11px] text-white [color-scheme:dark] focus:outline-none"
              />
            </div>
          )}
        </div>
      </div>

      {/* 8 KPI Metric Panels in Two Rows */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {/* Panel 1: Total Customers */}
        <div className="border border-[#1B3A45] bg-[#0B2027] p-4 transition-colors hover:border-[#26505F]">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
                Total Customers
              </p>
              <p className="font-mono-tech mt-2 text-2xl font-bold tabular-nums text-white">
                {metrics.totalCustomers}
              </p>
            </div>
            <div className="border border-[#1E4350] bg-[#071A21] p-2 text-[#38BDF8]">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-end justify-between">
            <span
              className={`inline-flex items-center gap-1 font-mono-tech text-[11px] font-medium tabular-nums ${
                metrics.customerGrowth.positive ? 'text-[#34D399]' : 'text-[#FB7185]'
              }`}
            >
              {metrics.customerGrowth.positive ? (
                <ArrowUpRight className="h-3.5 w-3.5" />
              ) : (
                <ArrowDownRight className="h-3.5 w-3.5" />
              )}
              {metrics.customerGrowth.label} vs prior
            </span>
            <KpiSparkline values={metrics.customerSpark} strokeColor="#38BDF8" />
          </div>
        </div>

        {/* Panel 2: Total Enquiries */}
        <div className="border border-[#1B3A45] bg-[#0B2027] p-4 transition-colors hover:border-[#26505F]">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
                Total Enquiries
              </p>
              <p className="font-mono-tech mt-2 text-2xl font-bold tabular-nums text-white">
                {metrics.totalEnquiries}
              </p>
            </div>
            <div className="border border-[#1E4350] bg-[#071A21] p-2 text-[#38BDF8]">
              <Inbox className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-[11px]">
            <span
              className={`inline-flex items-center gap-1 font-mono-tech font-medium tabular-nums ${
                metrics.enquiryGrowth.positive ? 'text-[#34D399]' : 'text-[#FB7185]'
              }`}
            >
              {metrics.enquiryGrowth.positive ? (
                <ArrowUpRight className="h-3.5 w-3.5" />
              ) : (
                <ArrowDownRight className="h-3.5 w-3.5" />
              )}
              {metrics.enquiryGrowth.label} vs prior
            </span>
            <span className="text-[#94A3B8]">Briefs &amp; calls</span>
          </div>
        </div>

        {/* Panel 3: Quotations Sent */}
        <div className="border border-[#1B3A45] bg-[#0B2027] p-4 transition-colors hover:border-[#26505F]">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
                Quotations Sent
              </p>
              <p className="font-mono-tech mt-2 text-2xl font-bold tabular-nums text-white">
                {metrics.quotationsSent}
              </p>
            </div>
            <div className="border border-[#3D2414] bg-[#1D120B] p-2 text-[#EFA573]">
              <Send className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-[11px]">
            <span
              className={`inline-flex items-center gap-1 font-mono-tech font-medium tabular-nums ${
                metrics.quotationGrowth.positive ? 'text-[#34D399]' : 'text-[#FB7185]'
              }`}
            >
              {metrics.quotationGrowth.positive ? (
                <ArrowUpRight className="h-3.5 w-3.5" />
              ) : (
                <ArrowDownRight className="h-3.5 w-3.5" />
              )}
              {metrics.quotationGrowth.label} vs prior
            </span>
            <span className="text-[#94A3B8]">Approved &amp; priced</span>
          </div>
        </div>

        {/* Panel 4: Payments Received */}
        <div className="border border-[#1B3A45] bg-[#0B2027] p-4 transition-colors hover:border-[#26505F]">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
                Payments Received
              </p>
              <p className="font-mono-tech mt-2 text-2xl font-bold tabular-nums text-[#34D399]">
                {formatInr(metrics.paymentsRevenueInr)}
              </p>
            </div>
            <div className="border border-[#163B32] bg-[#08221C] p-2 text-[#34D399]">
              <IndianRupee className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-[11px]">
            <span
              className={`inline-flex items-center gap-1 font-mono-tech font-medium tabular-nums ${
                metrics.paymentGrowth.positive ? 'text-[#34D399]' : 'text-[#FB7185]'
              }`}
            >
              {metrics.paymentGrowth.positive ? (
                <ArrowUpRight className="h-3.5 w-3.5" />
              ) : (
                <ArrowDownRight className="h-3.5 w-3.5" />
              )}
              {metrics.paymentGrowth.label}
            </span>
            <span className="font-mono-tech tabular-nums text-[#94A3B8]">
              {metrics.paymentsCount} verified txns
            </span>
          </div>
        </div>

        {/* Row 2 - Panel 5: Pending Enquiries */}
        <div className="border border-[#1B3A45] bg-[#0B2027] p-4 transition-colors hover:border-[#26505F]">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
                Pending Enquiries
              </p>
              <p className="font-mono-tech mt-2 text-2xl font-bold tabular-nums text-[#FBBF24]">
                {metrics.pendingEnquiriesCount}
              </p>
            </div>
            <div className="border border-[#3E3014] bg-[#1E1709] p-2 text-[#FBBF24]">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-[11px] text-[#94A3B8]">
            Requiring team review or initial quote
          </p>
        </div>

        {/* Row 2 - Panel 6: Awaiting Payment */}
        <div className="border border-[#1B3A45] bg-[#0B2027] p-4 transition-colors hover:border-[#26505F]">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
                Awaiting Payment
              </p>
              <p className="font-mono-tech mt-2 text-2xl font-bold tabular-nums text-[#EFA573]">
                {metrics.awaitingPaymentCount}
              </p>
            </div>
            <div className="border border-[#3D2414] bg-[#1D120B] p-2 text-[#E15F09]">
              <IndianRupee className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-[11px] text-[#94A3B8]">
            Approved quotations pending settlement
          </p>
        </div>

        {/* Row 2 - Panel 7: Active Projects */}
        <div className="border border-[#1B3A45] bg-[#0B2027] p-4 transition-colors hover:border-[#26505F]">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
                Active Projects
              </p>
              <p className="font-mono-tech mt-2 text-2xl font-bold tabular-nums text-[#38BDF8]">
                {metrics.activeProjectsCount}
              </p>
            </div>
            <div className="border border-[#1E4350] bg-[#071A21] p-2 text-[#38BDF8]">
              <FolderKanban className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-[11px] text-[#94A3B8]">
            In planning, development or QA testing
          </p>
        </div>

        {/* Row 2 - Panel 8: Completed Projects */}
        <div className="border border-[#1B3A45] bg-[#0B2027] p-4 transition-colors hover:border-[#26505F]">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
                Completed Projects
              </p>
              <p className="font-mono-tech mt-2 text-2xl font-bold tabular-nums text-[#34D399]">
                {metrics.completedProjectsCount}
              </p>
            </div>
            <div className="border border-[#163B32] bg-[#08221C] p-2 text-[#34D399]">
              <FolderCheck className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-[11px] text-[#94A3B8]">
            Completed &amp; delivered to customers
          </p>
        </div>
      </div>

      {/* Analytics Row: Interactive Line Chart + Project Donut */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <BusinessOverviewLineChart
            enquiries={enquiries}
            datePreset={datePreset}
            customStart={customStart}
            customEnd={customEnd}
          />
        </div>
        <div>
          <ProjectStatusDonut projects={projects} />
        </div>
      </div>

      {/* Recent Enquiries Table */}
      <div className="border border-[#1B3A45] bg-[#0B2027]">
        <div className="flex flex-col gap-3 border-b border-[#16313B] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white">Recent Enquiries</h3>
            <p className="text-xs text-[#94A3B8]">
              Click any enquiry row to inspect contact brief, attachments, and lifecycle status
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#64748B]" />
              <input
                type="text"
                value={enqSearch}
                onChange={(e) => {
                  setEnqSearch(e.target.value);
                  setEnqPage(1);
                }}
                placeholder="Search reference or client..."
                className="h-8 w-48 border border-[#1B3A45] bg-[#071A21] pl-8 pr-2.5 text-xs text-white placeholder-[#64748B] focus:border-[#E15F09] focus:outline-none"
              />
            </div>
            <select
              value={enqStageFilter}
              onChange={(e) => {
                setEnqStageFilter(e.target.value as 'all' | EnquiryStage);
                setEnqPage(1);
              }}
              className="h-8 border border-[#1B3A45] bg-[#071A21] px-2.5 text-xs text-white focus:border-[#E15F09] focus:outline-none"
            >
              <option value="all">All Statuses</option>
              {ENQUIRY_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {stage}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => onNavigate('enquiries')}
              className="inline-flex h-8 cursor-pointer items-center gap-1 border border-[#1B3A45] bg-[#102932] px-3 text-xs font-medium text-[#38BDF8] hover:border-[#38BDF8]"
            >
              <span>View All</span>
              <ExternalLink className="h-3 w-3" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#16313B] bg-[#071A21]/80 text-[11px] uppercase tracking-wider text-[#94A3B8]">
              <tr>
                <th className="px-5 py-3 font-medium">Enquiry Reference</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Service</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-5 py-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#132C36]">
              {pagedEnquiries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-[#94A3B8]">
                    No enquiries match the current filter.
                  </td>
                </tr>
              ) : (
                pagedEnquiries.map((item) => (
                  <tr
                    key={item.referenceId}
                    onClick={() => onInspectEnquiry(item)}
                    className="cursor-pointer transition-colors hover:bg-[#102932]/80"
                  >
                    <td className="px-5 py-3 font-mono-tech font-semibold text-[#38BDF8]">
                      {item.referenceId}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-white">{item.name}</div>
                      <div className="text-[11px] text-[#94A3B8]">{item.email}</div>
                    </td>
                    <td className="px-4 py-3 text-[#CBD5E1]">{item.service}</td>
                    <td className="px-4 py-3 font-mono-tech tabular-nums text-[#94A3B8]">
                      {formatDateShort(item.submittedAt)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusDot
                        label={item.enquiryStage}
                        tone={enquiryStageTone(item.enquiryStage)}
                      />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onInspectEnquiry(item);
                        }}
                        className="cursor-pointer border border-[#1B3A45] bg-[#071A21] px-2.5 py-1 text-[11px] font-medium text-white hover:border-[#E15F09]"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-[#16313B] px-5 py-2.5 text-[11px] text-[#94A3B8]">
          <span className="tabular-nums">
            Showing {pagedEnquiries.length} of {filteredEnquiries.length} enquiries
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={enqPage <= 1}
              onClick={() => setEnqPage((p) => Math.max(1, p - 1))}
              className="cursor-pointer border border-[#1B3A45] p-1 text-white disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono-tech px-2 tabular-nums">
              {enqPage} / {enqTotalPages}
            </span>
            <button
              type="button"
              disabled={enqPage >= enqTotalPages}
              onClick={() => setEnqPage((p) => Math.min(enqTotalPages, p + 1))}
              className="cursor-pointer border border-[#1B3A45] p-1 text-white disabled:opacity-40"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Recent Quotations Table */}
      <div className="border border-[#1B3A45] bg-[#0B2027]">
        <div className="flex flex-col gap-3 border-b border-[#16313B] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white">Recent Quotations</h3>
            <p className="text-xs text-[#94A3B8]">
              Track pricing, approval validity, PDF quotes, and Razorpay payment links
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#64748B]" />
              <input
                type="text"
                value={qtnSearch}
                onChange={(e) => {
                  setQtnSearch(e.target.value);
                  setQtnPage(1);
                }}
                placeholder="Search quotation ref..."
                className="h-8 w-44 border border-[#1B3A45] bg-[#071A21] pl-8 pr-2.5 text-xs text-white placeholder-[#64748B] focus:border-[#E15F09] focus:outline-none"
              />
            </div>
            <select
              value={qtnStageFilter}
              onChange={(e) => {
                setQtnStageFilter(e.target.value as 'all' | QuotationStage);
                setQtnPage(1);
              }}
              className="h-8 border border-[#1B3A45] bg-[#071A21] px-2.5 text-xs text-white focus:border-[#E15F09] focus:outline-none"
            >
              <option value="all">All Quotation Stages</option>
              {QUOTATION_STAGES.map((stage) => (
                <option key={stage} value={stage}>
                  {stage}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => onNavigate('quotations')}
              className="inline-flex h-8 cursor-pointer items-center gap-1 border border-[#1B3A45] bg-[#102932] px-3 text-xs font-medium text-[#EFA573] hover:border-[#E15F09]"
            >
              <span>View All</span>
              <ExternalLink className="h-3 w-3" />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#16313B] bg-[#071A21]/80 text-[11px] uppercase tracking-wider text-[#94A3B8]">
              <tr>
                <th className="px-5 py-3 font-medium">Quotation Reference</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Quotation Amount</th>
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-5 py-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#132C36]">
              {pagedQuotations.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-[#94A3B8]">
                    No quotation records match the current filter.
                  </td>
                </tr>
              ) : (
                pagedQuotations.map((item) => (
                  <tr
                    key={item.referenceId}
                    onClick={() => onManageQuotation(item)}
                    className="cursor-pointer transition-colors hover:bg-[#102932]/80"
                  >
                    <td className="px-5 py-3 font-mono-tech font-semibold text-[#EFA573]">
                      {item.referenceId}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-white">{item.name}</div>
                      <div className="text-[11px] text-[#94A3B8]">{item.service}</div>
                    </td>
                    <td className="px-4 py-3 font-mono-tech font-semibold tabular-nums text-white">
                      {formatInr(item.quotedCostInr)}
                    </td>
                    <td className="px-4 py-3 font-mono-tech tabular-nums text-[#94A3B8]">
                      {formatDateShort(item.approvedAt || item.submittedAt)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusDot
                        label={item.quotationStage}
                        tone={quotationStageTone(item.quotationStage)}
                      />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onManageQuotation(item);
                        }}
                        className="cursor-pointer border border-[#1B3A45] bg-[#071A21] px-2.5 py-1 text-[11px] font-medium text-white hover:border-[#E15F09]"
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-[#16313B] px-5 py-2.5 text-[11px] text-[#94A3B8]">
          <span className="tabular-nums">
            Showing {pagedQuotations.length} of {quotationRows.length} quotations
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={qtnPage <= 1}
              onClick={() => setQtnPage((p) => Math.max(1, p - 1))}
              className="cursor-pointer border border-[#1B3A45] p-1 text-white disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono-tech px-2 tabular-nums">
              {qtnPage} / {qtnTotalPages}
            </span>
            <button
              type="button"
              disabled={qtnPage >= qtnTotalPages}
              onClick={() => setQtnPage((p) => Math.min(qtnTotalPages, p + 1))}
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

export function ServicesOrdersView({
  enquiries,
  onInspectEnquiry,
}: {
  enquiries: AdminEnquiryItem[];
  onInspectEnquiry: (item: AdminEnquiryItem) => void;
}) {
  const [slotDate, setSlotDate] = useState(todayIsoDate);
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  const loadSlots = useCallback(async (date: string) => {
    setLoadingSlots(true);
    try {
      const res = await fetch(`/api/slots?date=${encodeURIComponent(date)}`);
      const data = (await res.json()) as { ok?: boolean; bookedSlots?: string[] };
      if (res.ok && data.ok) {
        setBookedSlots(Array.isArray(data.bookedSlots) ? data.bookedSlots : []);
      }
    } catch {
      setBookedSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  }, []);

  useEffect(() => {
    void loadSlots(slotDate);
  }, [slotDate, loadSlots]);

  const serviceBreakdown = useMemo(() => {
    return SERVICE_OPTIONS.map((service) => {
      const rows = enquiries.filter((e) => e.service === service);
      const paidTotal = rows.reduce((sum, r) => sum + (r.feeInr || 0), 0);
      return {
        service,
        count: rows.length,
        paidCount: rows.filter((r) => (r.feeInr || 0) > 0 || r.quotationStatus === 'paid').length,
        revenueInr: paidTotal,
      };
    });
  }, [enquiries]);

  const orderRows = useMemo(
    () =>
      enquiries.filter(
        (e) =>
          e.projectType === 'Ready-Made Project' ||
          (e.feeInr && e.feeInr > 0) ||
          Boolean(e.callDate && e.callSlot),
      ),
    [enquiries],
  );

  return (
    <div className="space-y-6">
      <div className="border-b border-[#16313B] pb-4">
        <h2 className="text-lg font-semibold text-white">Services &amp; Orders</h2>
        <p className="mt-1 text-xs text-[#94A3B8]">
          Service-line volume, Ready-Made &amp; paid service orders, and live 1:1 call slot inventory
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {serviceBreakdown.map((item) => (
          <div key={item.service} className="border border-[#1B3A45] bg-[#0B2027] p-4">
            <div className="text-xs font-medium text-[#CBD5E1]">{item.service}</div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="font-mono-tech text-xl font-bold tabular-nums text-white">
                {item.count}
                <span className="ml-1.5 text-[11px] font-normal text-[#94A3B8]">orders</span>
              </span>
              <span className="font-mono-tech text-sm font-semibold tabular-nums text-[#34D399]">
                {formatInr(item.revenueInr)}
              </span>
            </div>
            <div className="mt-2 text-[11px] text-[#94A3B8] tabular-nums">
              {item.paidCount} paid settlements
            </div>
          </div>
        ))}
      </div>

      {/* 1:1 Call Slot Calendar */}
      <div className="border border-[#1B3A45] bg-[#0B2027] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#16313B] pb-4">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-[#EFA573]" />
            <h3 className="text-sm font-semibold text-white">1:1 Consultation Call Slots</h3>
          </div>
          <input
            type="date"
            value={slotDate}
            onChange={(e) => setSlotDate(e.target.value)}
            className="h-8 border border-[#1B3A45] bg-[#071A21] px-2.5 text-xs text-white [color-scheme:dark] focus:border-[#E15F09] focus:outline-none"
          />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {CALL_SLOT_LIST.map((slot) => {
            const booked = bookedSlots.includes(slot);
            const matchedCall = enquiries.find(
              (e) => e.callDate === slotDate && e.callSlot === slot,
            );
            return (
              <div
                key={slot}
                className={`border p-3 text-xs ${
                  booked
                    ? 'border-[#C45308]/60 bg-[#1B120C]'
                    : 'border-[#16313B] bg-[#071A21]/70'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-tech font-medium text-white">{slot}</span>
                  <StatusDot
                    label={loadingSlots ? 'Checking' : booked ? 'Booked' : 'Available'}
                    tone={booked ? 'copper' : 'emerald'}
                  />
                </div>
                {matchedCall && (
                  <button
                    type="button"
                    onClick={() => onInspectEnquiry(matchedCall)}
                    className="mt-2 block cursor-pointer text-left text-[11px] text-[#38BDF8] hover:underline"
                  >
                    {matchedCall.name} · {matchedCall.referenceId}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Paid & Ready-Made Orders Table */}
      <div className="border border-[#1B3A45] bg-[#0B2027]">
        <div className="border-b border-[#16313B] px-5 py-3.5">
          <h3 className="text-sm font-semibold text-white">Direct Service &amp; Ready-Made Orders</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#16313B] bg-[#071A21]/80 text-[11px] uppercase tracking-wider text-[#94A3B8]">
              <tr>
                <th className="px-5 py-3 font-medium">Reference</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Service / Item</th>
                <th className="px-4 py-3 font-medium">Fee</th>
                <th className="px-4 py-3 font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#132C36]">
              {orderRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-6 text-center text-[#94A3B8]">
                    No service orders recorded yet.
                  </td>
                </tr>
              ) : (
                orderRows.map((row) => (
                  <tr
                    key={row.referenceId}
                    onClick={() => onInspectEnquiry(row)}
                    className="cursor-pointer hover:bg-[#102932]/80"
                  >
                    <td className="px-5 py-3 font-mono-tech font-semibold text-[#38BDF8]">
                      {row.referenceId}
                    </td>
                    <td className="px-4 py-3 text-white">{row.name}</td>
                    <td className="px-4 py-3 text-[#CBD5E1]">
                      {row.selectedProjectTitle || row.service}
                    </td>
                    <td className="px-4 py-3 font-mono-tech tabular-nums text-[#34D399]">
                      {formatInr(row.feeInr)}
                    </td>
                    <td className="px-4 py-3 font-mono-tech tabular-nums text-[#94A3B8]">
                      {formatDateShort(row.submittedAt)}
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

export function ReportsAnalyticsView({
  enquiries,
  customers,
  payments,
  projects,
}: {
  enquiries: AdminEnquiryItem[];
  customers: CustomerSummary[];
  payments: PaymentRecord[];
  projects: ProjectRecord[];
}) {
  const funnel = useMemo(() => {
    const totalEnq = enquiries.length;
    const quotations = enquiries.filter(isQuotationItem).length;
    const approved = enquiries.filter(
      (e) => e.quotationStatus === 'approved' || e.quotationStatus === 'paid',
    ).length;
    const paid = payments.length;
    const completed = projects.filter(
      (p) => p.status === 'Completed' || p.status === 'Delivered',
    ).length;
    const maxVal = Math.max(1, totalEnq, customers.length);
    return [
      { label: 'Registered / Active Customers', count: customers.length, pct: Math.round((customers.length / maxVal) * 100) },
      { label: 'Total Enquiries Received', count: totalEnq, pct: Math.round((totalEnq / maxVal) * 100) },
      { label: 'Quotation Eligible Briefs', count: quotations, pct: Math.round((quotations / maxVal) * 100) },
      { label: 'Quotations Approved & Sent', count: approved, pct: Math.round((approved / maxVal) * 100) },
      { label: 'Verified Payments Completed', count: paid, pct: Math.round((paid / maxVal) * 100) },
      { label: 'Completed Projects Delivered', count: completed, pct: Math.round((completed / maxVal) * 100) },
    ];
  }, [enquiries, customers, payments, projects]);

  const serviceRevenue = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of payments) {
      map.set(p.service, (map.get(p.service) || 0) + p.amountInr);
    }
    const total = Array.from(map.values()).reduce((a, b) => a + b, 0) || 1;
    return Array.from(map.entries())
      .map(([service, revenue]) => ({
        service,
        revenue,
        sharePct: Math.round((revenue / total) * 100),
      }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [payments]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#16313B] pb-4">
        <div>
          <h2 className="text-lg font-semibold text-white">Reports &amp; Analytics</h2>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Live conversion funnel, revenue attribution by service, and CSV ledger exports
          </p>
        </div>
      </div>

      {/* Export Center */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: 'Export Enquiries CSV',
            count: enquiries.length,
            onClick: () =>
              downloadCsvFile(
                `draftline-enquiries-${todayIsoDate()}.csv`,
                ['Reference ID', 'Name', 'Email', 'Phone', 'Service', 'Stage', 'Submitted At'],
                enquiries.map((e) => [
                  e.referenceId,
                  e.name,
                  e.email,
                  e.phone,
                  e.service,
                  e.enquiryStage,
                  e.submittedAt,
                ]),
              ),
          },
          {
            label: 'Export Quotations CSV',
            count: enquiries.filter(isQuotationItem).length,
            onClick: () =>
              downloadCsvFile(
                `draftline-quotations-${todayIsoDate()}.csv`,
                ['Reference ID', 'Customer', 'Service', 'Quoted INR', 'Delivery Date', 'Stage'],
                enquiries
                  .filter(isQuotationItem)
                  .map((e) => [
                    e.referenceId,
                    e.name,
                    e.service,
                    e.quotedCostInr ?? '',
                    e.deliveryDate ?? '',
                    e.quotationStage,
                  ]),
              ),
          },
          {
            label: 'Export Payments CSV',
            count: payments.length,
            onClick: () =>
              downloadCsvFile(
                `draftline-payments-${todayIsoDate()}.csv`,
                ['Reference ID', 'Customer', 'Service', 'Amount INR', 'Method', 'Paid At'],
                payments.map((p) => [
                  p.referenceId,
                  p.customerName,
                  p.service,
                  p.amountInr,
                  p.paymentMethod,
                  p.paidAt,
                ]),
              ),
          },
          {
            label: 'Export Customers CSV',
            count: customers.length,
            onClick: () =>
              downloadCsvFile(
                `draftline-customers-${todayIsoDate()}.csv`,
                ['Customer ID', 'Name', 'Email', 'Phone', 'Enquiries', 'Total Spent INR', 'Status'],
                customers.map((c) => [
                  c.customerId,
                  c.name,
                  c.email,
                  c.phone,
                  c.enquiryCount,
                  c.totalSpentInr,
                  c.accountStatus,
                ]),
              ),
          },
        ].map((exp) => (
          <button
            key={exp.label}
            type="button"
            onClick={exp.onClick}
            className="flex cursor-pointer items-center justify-between border border-[#1B3A45] bg-[#0B2027] p-4 text-left transition-colors hover:border-[#38BDF8]"
          >
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <FileSpreadsheet className="h-4 w-4 text-[#38BDF8]" />
                <span>{exp.label}</span>
              </div>
              <div className="mt-1 font-mono-tech text-[11px] tabular-nums text-[#94A3B8]">
                {exp.count} records ready
              </div>
            </div>
            <Download className="h-4 w-4 text-[#EFA573]" />
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Funnel */}
        <div className="border border-[#1B3A45] bg-[#0B2027] p-5">
          <h3 className="text-sm font-semibold text-white">Business Conversion Funnel</h3>
          <div className="mt-4 space-y-3.5">
            {funnel.map((step) => (
              <div key={step.label}>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#CBD5E1]">{step.label}</span>
                  <span className="font-mono-tech font-semibold tabular-nums text-white">
                    {step.count}
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full bg-[#071A21]">
                  <div
                    className="h-full bg-[#38BDF8]"
                    style={{ width: `${Math.max(4, step.pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Service Revenue */}
        <div className="border border-[#1B3A45] bg-[#0B2027] p-5">
          <h3 className="text-sm font-semibold text-white">Verified Revenue by Service</h3>
          <div className="mt-4 space-y-3.5">
            {serviceRevenue.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#94A3B8]">
                No verified payments recorded yet.
              </div>
            ) : (
              serviceRevenue.map((row) => (
                <div key={row.service}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#CBD5E1]">{row.service}</span>
                    <span className="font-mono-tech font-semibold tabular-nums text-[#34D399]">
                      {formatInr(row.revenue)} ({row.sharePct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full bg-[#071A21]">
                    <div
                      className="h-full bg-[#E15F09]"
                      style={{ width: `${Math.max(4, row.sharePct)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Quick Verification Footnote */}
      <div className="flex items-center gap-2 border border-[#16313B] bg-[#071A21] px-4 py-3 text-xs text-[#94A3B8]">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#34D399]" />
        <span>
          All financial totals and conversion metrics reflect live records verified in your Draftline backend.
        </span>
      </div>
    </div>
  );
}
