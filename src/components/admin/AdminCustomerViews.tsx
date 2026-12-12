import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Clock,
  Eye,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { StatusDot } from './AdminDashboardViews';
import type {
  AdminEnquiryItem,
  AdminLoginItem,
  CustomerSummary,
  ProjectRecord,
} from './types';
import { formatDateShort, formatDateTime, formatInr } from './types';

export function CustomerOverviewView({
  customers,
  logins,
  onSelectCustomer,
  onDeleteLogin,
  busyId,
}: {
  customers: CustomerSummary[];
  logins: AdminLoginItem[];
  onSelectCustomer: (c: CustomerSummary) => void;
  onDeleteLogin: (loginId: string) => void;
  busyId: string | null;
}) {
  const [loginSearch, setLoginSearch] = useState('');
  const [confirmDeleteLoginId, setConfirmDeleteLoginId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const activeCount = customers.filter((c) => c.accountStatus === 'Active').length;
    const paidCustomers = customers.filter((c) => c.paymentStatus === 'Paid').length;
    const repeatCustomers = customers.filter((c) => c.enquiryCount > 1).length;
    const totalRevenue = customers.reduce((sum, c) => sum + c.totalSpentInr, 0);
    return { activeCount, paidCustomers, repeatCustomers, totalRevenue };
  }, [customers]);

  const topCustomers = useMemo(
    () =>
      [...customers]
        .sort((a, b) => b.totalSpentInr - a.totalSpentInr || b.enquiryCount - a.enquiryCount)
        .slice(0, 5),
    [customers],
  );

  const filteredLogins = useMemo(() => {
    const q = loginSearch.trim().toLowerCase();
    if (!q) return logins;
    return logins.filter(
      (l) =>
        l.loginId.toLowerCase().includes(q) ||
        l.name.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q) ||
        l.phone.includes(q),
    );
  }, [logins, loginSearch]);

  return (
    <div className="space-y-6">
      <div className="border-b border-[#16313B] pb-4">
        <h2 className="text-lg font-semibold text-white">Customer Overview</h2>
        <p className="mt-1 text-xs text-[#94A3B8]">
          Customer acquisition health, repeat engagement, high-value accounts, and portal sign-in history
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="border border-[#1B3A45] bg-[#0B2027] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#94A3B8]">
            Active Accounts
          </div>
          <div className="font-mono-tech mt-2 text-2xl font-bold tabular-nums text-white">
            {stats.activeCount}
          </div>
        </div>
        <div className="border border-[#1B3A45] bg-[#0B2027] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#94A3B8]">
            Paying Customers
          </div>
          <div className="font-mono-tech mt-2 text-2xl font-bold tabular-nums text-[#34D399]">
            {stats.paidCustomers}
          </div>
        </div>
        <div className="border border-[#1B3A45] bg-[#0B2027] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#94A3B8]">
            Repeat Customers
          </div>
          <div className="font-mono-tech mt-2 text-2xl font-bold tabular-nums text-[#38BDF8]">
            {stats.repeatCustomers}
          </div>
        </div>
        <div className="border border-[#1B3A45] bg-[#0B2027] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#94A3B8]">
            Lifetime Value
          </div>
          <div className="font-mono-tech mt-2 text-2xl font-bold tabular-nums text-[#EFA573]">
            {formatInr(stats.totalRevenue)}
          </div>
        </div>
      </div>

      {/* Top Accounts */}
      <div className="border border-[#1B3A45] bg-[#0B2027]">
        <div className="border-b border-[#16313B] px-5 py-3.5">
          <h3 className="text-sm font-semibold text-white">Top Customer Accounts</h3>
        </div>
        <div className="divide-y divide-[#132C36]">
          {topCustomers.length === 0 ? (
            <div className="px-5 py-6 text-center text-xs text-[#94A3B8]">
              No customer records available yet.
            </div>
          ) : (
            topCustomers.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => onSelectCustomer(c)}
                className="flex w-full cursor-pointer items-center justify-between px-5 py-3 text-left transition-colors hover:bg-[#102932]"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tech text-xs font-semibold text-[#38BDF8]">
                      {c.customerId}
                    </span>
                    <span className="text-xs font-semibold text-white">{c.name}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#94A3B8]">
                    {c.email} · {c.enquiryCount} enquiries · {c.quotationCount} quotations
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono-tech text-xs font-semibold tabular-nums text-[#34D399]">
                    {formatInr(c.totalSpentInr)}
                  </div>
                  <div className="text-[11px] text-[#94A3B8]">View journey</div>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Portal Sign-In Activity */}
      <div className="border border-[#1B3A45] bg-[#0B2027]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#16313B] px-5 py-3.5">
          <h3 className="text-sm font-semibold text-white">Customer Portal Sign-In Log</h3>
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#64748B]" />
            <input
              type="text"
              value={loginSearch}
              onChange={(e) => setLoginSearch(e.target.value)}
              placeholder="Search logins..."
              className="h-8 w-52 border border-[#1B3A45] bg-[#071A21] pl-8 pr-2.5 text-xs text-white placeholder-[#64748B] focus:border-[#E15F09] focus:outline-none"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#16313B] bg-[#071A21]/80 text-[11px] uppercase tracking-wider text-[#94A3B8]">
              <tr>
                <th className="px-5 py-3 font-medium">Login ID</th>
                <th className="px-4 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Phone</th>
                <th className="px-4 py-3 font-medium">Signed In At</th>
                <th className="px-5 py-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#132C36]">
              {filteredLogins.slice(0, 25).map((login) => (
                <tr key={login.loginId} className="hover:bg-[#102932]/60">
                  <td className="px-5 py-2.5 font-mono-tech text-[#38BDF8]">{login.loginId}</td>
                  <td className="px-4 py-2.5">
                    <div className="font-medium text-white">{login.name}</div>
                    <div className="text-[11px] text-[#94A3B8]">{login.email}</div>
                  </td>
                  <td className="px-4 py-2.5 font-mono-tech tabular-nums text-[#CBD5E1]">
                    {login.phone}
                  </td>
                  <td className="px-4 py-2.5 font-mono-tech tabular-nums text-[#94A3B8]">
                    {formatDateTime(login.loggedInAt)}
                  </td>
                  <td className="px-5 py-2.5 text-right">
                    {confirmDeleteLoginId === login.loginId ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busyId === login.loginId}
                          onClick={() => {
                            onDeleteLogin(login.loginId);
                            setConfirmDeleteLoginId(null);
                          }}
                          className="cursor-pointer bg-[#B91C1C] px-2 py-1 text-[11px] font-medium text-white"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteLoginId(null)}
                          className="cursor-pointer border border-[#1B3A45] px-2 py-1 text-[11px] text-[#94A3B8]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteLoginId(login.loginId)}
                        className="cursor-pointer border border-[#1B3A45] p-1.5 text-[#94A3B8] hover:border-[#FB7185] hover:text-[#FB7185]"
                        title="Remove login record"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function AllCustomersView({
  customers,
  onSelectCustomer,
}: {
  customers: CustomerSummary[];
  onSelectCustomer: (c: CustomerSummary) => void;
}) {
  const [search, setSearch] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'Paid' | 'Pending' | 'No Payments'>(
    'all',
  );
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (paymentFilter !== 'all' && c.paymentStatus !== paymentFilter) return false;
      if (!q) return true;
      return (
        c.customerId.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.includes(q)
      );
    });
  }, [customers, search, paymentFilter]);

  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 border-b border-[#16313B] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white">All Customers</h2>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Unified directory aggregating registrations, enquiries, quotations, payments, and projects
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search ID, name, email, phone..."
              className="h-8 w-56 border border-[#1B3A45] bg-[#0B2027] pl-8 pr-2.5 text-xs text-white placeholder-[#64748B] focus:border-[#E15F09] focus:outline-none"
            />
          </div>
          <select
            value={paymentFilter}
            onChange={(e) => {
              setPaymentFilter(
                e.target.value as 'all' | 'Paid' | 'Pending' | 'No Payments',
              );
              setPage(1);
            }}
            className="h-8 border border-[#1B3A45] bg-[#0B2027] px-2.5 text-xs text-white focus:border-[#E15F09] focus:outline-none"
          >
            <option value="all">All Payment Statuses</option>
            <option value="Paid">Paid</option>
            <option value="Pending">Pending</option>
            <option value="No Payments">No Payments</option>
          </select>
        </div>
      </div>

      <div className="border border-[#1B3A45] bg-[#0B2027]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#16313B] bg-[#071A21]/80 text-[11px] uppercase tracking-wider text-[#94A3B8]">
              <tr>
                <th className="px-4 py-3 font-medium">Customer ID</th>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Email / Phone</th>
                <th className="px-4 py-3 font-medium">Registered</th>
                <th className="px-3 py-3 text-center font-medium">Enquiries</th>
                <th className="px-3 py-3 text-center font-medium">Quotations</th>
                <th className="px-4 py-3 font-medium">Payment Status</th>
                <th className="px-4 py-3 font-medium">Account Status</th>
                <th className="px-4 py-3 text-right font-medium">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#132C36]">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-5 py-8 text-center text-[#94A3B8]">
                    No customers match your filter criteria.
                  </td>
                </tr>
              ) : (
                paged.map((c) => (
                  <tr
                    key={c.key}
                    onClick={() => onSelectCustomer(c)}
                    className="cursor-pointer transition-colors hover:bg-[#102932]/80"
                  >
                    <td className="px-4 py-3 font-mono-tech font-semibold text-[#38BDF8]">
                      {c.customerId}
                    </td>
                    <td className="px-4 py-3 font-medium text-white">{c.name}</td>
                    <td className="px-4 py-3">
                      <div className="text-[#CBD5E1]">{c.email}</div>
                      <div className="font-mono-tech text-[11px] tabular-nums text-[#94A3B8]">
                        {c.phone}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono-tech tabular-nums text-[#94A3B8]">
                      {formatDateShort(c.registrationDate)}
                    </td>
                    <td className="px-3 py-3 text-center font-mono-tech tabular-nums text-white">
                      {c.enquiryCount}
                    </td>
                    <td className="px-3 py-3 text-center font-mono-tech tabular-nums text-[#EFA573]">
                      {c.quotationCount}
                    </td>
                    <td className="px-4 py-3">
                      <StatusDot
                        label={c.paymentStatus}
                        tone={
                          c.paymentStatus === 'Paid'
                            ? 'emerald'
                            : c.paymentStatus === 'Pending'
                              ? 'amber'
                              : 'silver'
                        }
                      />
                    </td>
                    <td className="px-4 py-3">
                      <StatusDot
                        label={c.accountStatus}
                        tone={c.accountStatus === 'Active' ? 'cyan' : 'rose'}
                      />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectCustomer(c);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 border border-[#1B3A45] bg-[#071A21] px-2.5 py-1 text-[11px] text-white hover:border-[#38BDF8]"
                      >
                        <Eye className="h-3 w-3" />
                        <span>View</span>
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
            Showing {paged.length} of {filtered.length} customers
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

export function CustomerProfileDrawer({
  customer,
  onClose,
  onToggleStatus,
  onInspectEnquiry,
  onOpenProject,
}: {
  customer: CustomerSummary | null;
  onClose: () => void;
  onToggleStatus: (customerKey: string, nextStatus: 'Active' | 'Suspended') => void;
  onInspectEnquiry: (item: AdminEnquiryItem) => void;
  onOpenProject: (project: ProjectRecord) => void;
}) {
  if (!customer) return null;

  const journeySteps = [
    { label: 'Registration', timestamp: customer.journey.registeredAt || customer.registrationDate },
    { label: 'Enquiry Submitted', timestamp: customer.journey.enquirySubmittedAt },
    { label: 'Quotation Created', timestamp: customer.journey.quotationCreatedAt },
    { label: 'Quotation Sent', timestamp: customer.journey.quotationSentAt },
    { label: 'Payment Completed', timestamp: customer.journey.paymentCompletedAt },
    { label: 'Project Started', timestamp: customer.journey.projectStartedAt },
    { label: 'Project Completed', timestamp: customer.journey.projectCompletedAt },
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-3xl flex-col border-l border-[#1B3A45] bg-[#071A21] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#16313B] bg-[#0B2027] px-6 py-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="font-mono-tech text-xs font-semibold text-[#38BDF8]">
                {customer.customerId}
              </span>
              <StatusDot
                label={customer.accountStatus}
                tone={customer.accountStatus === 'Active' ? 'emerald' : 'rose'}
              />
            </div>
            <h3 className="mt-1 text-base font-semibold text-white">{customer.name}</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onToggleStatus(
                  customer.key,
                  customer.accountStatus === 'Active' ? 'Suspended' : 'Active',
                )
              }
              className={`inline-flex cursor-pointer items-center gap-1.5 border px-3 py-1.5 text-xs font-medium ${
                customer.accountStatus === 'Active'
                  ? 'border-[#FB7185]/40 text-[#FB7185] hover:bg-[#FB7185]/10'
                  : 'border-[#34D399]/40 text-[#34D399] hover:bg-[#34D399]/10'
              }`}
            >
              {customer.accountStatus === 'Active' ? (
                <>
                  <ShieldAlert className="h-3.5 w-3.5" />
                  <span>Suspend Account</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Reactivate Account</span>
                </>
              )}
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

        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {/* Personal Details */}
          <div className="grid grid-cols-1 gap-3 border border-[#1B3A45] bg-[#0B2027] p-4 sm:grid-cols-2">
            <div className="flex items-center gap-2.5 text-xs text-[#CBD5E1]">
              <Mail className="h-3.5 w-3.5 text-[#38BDF8]" />
              <span>{customer.email}</span>
            </div>
            <div className="flex items-center gap-2.5 font-mono-tech text-xs tabular-nums text-[#CBD5E1]">
              <Phone className="h-3.5 w-3.5 text-[#38BDF8]" />
              <span>{customer.phone || '—'}</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-[#CBD5E1]">
              <MapPin className="h-3.5 w-3.5 text-[#EFA573]" />
              <span>{customer.city || 'City not provided'}</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-[#CBD5E1]">
              <Users className="h-3.5 w-3.5 text-[#EFA573]" />
              <span>
                {customer.organizationName || customer.qualification || 'Individual Client'}
              </span>
            </div>
            <div className="flex items-center gap-2.5 text-xs text-[#CBD5E1]">
              <Clock className="h-3.5 w-3.5 text-[#94A3B8]" />
              <span>Registered: {formatDateShort(customer.registrationDate)}</span>
            </div>
            <div className="flex items-center gap-2.5 text-xs font-semibold text-[#34D399]">
              <UserCheck className="h-3.5 w-3.5" />
              <span className="font-mono-tech tabular-nums">
                Total Spent: {formatInr(customer.totalSpentInr)}
              </span>
            </div>
          </div>

          {/* 7-Step Customer Journey */}
          <div className="border border-[#1B3A45] bg-[#0B2027] p-5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#EFA573]">
              Customer Lifecycle Journey
            </h4>
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {journeySteps.map((step, idx) => {
                const done = Boolean(step.timestamp);
                return (
                  <div
                    key={step.label}
                    className={`border p-3 ${
                      done
                        ? 'border-[#164A3E] bg-[#07241D]'
                        : 'border-[#16313B] bg-[#071A21]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-mono-tech text-[#94A3B8]">0{idx + 1}</span>
                      {done ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#34D399]" />
                      ) : (
                        <CircleDot className="h-3.5 w-3.5 text-[#475569]" />
                      )}
                    </div>
                    <div className="mt-1.5 text-xs font-medium text-white">{step.label}</div>
                    <div className="mt-1 font-mono-tech text-[10px] tabular-nums text-[#94A3B8]">
                      {step.timestamp ? formatDateShort(step.timestamp) : 'Pending'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Linked Enquiries & Projects */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className="border border-[#1B3A45] bg-[#0B2027] p-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#38BDF8]">
                Enquiries &amp; Quotations ({customer.enquiries.length})
              </h4>
              <div className="mt-3 space-y-2">
                {customer.enquiries.map((enq) => (
                  <button
                    key={enq.referenceId}
                    type="button"
                    onClick={() => onInspectEnquiry(enq)}
                    className="flex w-full cursor-pointer items-center justify-between border border-[#16313B] bg-[#071A21] px-3 py-2 text-left text-xs hover:border-[#38BDF8]"
                  >
                    <div>
                      <div className="font-mono-tech font-semibold text-[#38BDF8]">
                        {enq.referenceId}
                      </div>
                      <div className="text-[11px] text-[#94A3B8]">{enq.service}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] text-white">{enq.enquiryStage}</div>
                      <div className="font-mono-tech text-[10px] tabular-nums text-[#34D399]">
                        {formatInr(enq.feeInr ?? enq.quotedCostInr)}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="border border-[#1B3A45] bg-[#0B2027] p-4">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#EFA573]">
                Linked Projects ({customer.projects.length})
              </h4>
              <div className="mt-3 space-y-2">
                {customer.projects.length === 0 ? (
                  <div className="py-4 text-center text-xs text-[#94A3B8]">
                    No projects assigned yet.
                  </div>
                ) : (
                  customer.projects.map((proj) => (
                    <button
                      key={proj.projectRef}
                      type="button"
                      onClick={() => onOpenProject(proj)}
                      className="flex w-full cursor-pointer items-center justify-between border border-[#16313B] bg-[#071A21] px-3 py-2 text-left text-xs hover:border-[#E15F09]"
                    >
                      <div>
                        <div className="font-mono-tech font-semibold text-[#EFA573]">
                          {proj.projectRef}
                        </div>
                        <div className="text-[11px] text-[#CBD5E1]">{proj.title}</div>
                      </div>
                      <div className="text-right font-mono-tech text-[11px] tabular-nums text-white">
                        {proj.progressPercent}% · {proj.status}
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Chronological Activity Timeline */}
          <div className="border border-[#1B3A45] bg-[#0B2027] p-5">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
              Activity Timeline
            </h4>
            <div className="mt-4 space-y-3">
              {customer.timeline.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-start justify-between gap-4 border-b border-[#16313B] pb-2.5 text-xs last:border-b-0 last:pb-0"
                >
                  <div>
                    <div className="font-medium text-white">{ev.title}</div>
                    <div className="mt-0.5 text-[11px] text-[#94A3B8]">{ev.detail}</div>
                  </div>
                  <div className="shrink-0 font-mono-tech text-[10px] tabular-nums text-[#64748B]">
                    {formatDateTime(ev.timestamp)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
