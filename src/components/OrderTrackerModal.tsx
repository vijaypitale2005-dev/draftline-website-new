import { Check, PackageCheck, RefreshCw, X } from 'lucide-react';
import { motion } from 'motion/react';
import { type FormEvent, useCallback, useEffect, useState } from 'react';

export interface TrackedOrderDetails {
  referenceId: string;
  service?: string;
  projectTitle: string;
  projectLevel: string;
  projectDomain: string;
  projectTimeline: string;
  quotationStatus?: 'none' | 'pending' | 'approved' | 'rejected' | 'paid';
  quotedCostInr?: number | null;
  deliveryDate?: string | null;
  feeInr?: number | null;
  paidAt?: string | null;
  submittedAt: string;
  statusStep: number;
  stages: string[];
  projectStatus?: string;
  progressPercent?: number;
  projectUpdates?: Array<{
    id: string;
    message: string;
    status: string;
    createdAt: string;
  }>;
}

interface OrderTrackerModalProps {
  isOpen: boolean;
  initialReferenceId?: string;
  onClose: () => void;
}

export function OrderTrackerModal({
  isOpen,
  initialReferenceId = '',
  onClose,
}: OrderTrackerModalProps) {
  const [queryRef, setQueryRef] = useState(initialReferenceId);
  const [order, setOrder] = useState<TrackedOrderDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchOrder = useCallback(async (refId: string) => {
    const trimmed = refId.trim().toUpperCase();
    if (!trimmed) {
      setError('Enter your Order ID.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`/api/orders/track?ref=${encodeURIComponent(trimmed)}`);
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        order?: TrackedOrderDetails;
      };
      if (!response.ok || !data.ok || !data.order) {
        setOrder(null);
        setError(data.error || 'Order not found.');
        return;
      }
      setOrder(data.order);
      setQueryRef(data.order.referenceId);
    } catch {
      setError('Unable to load order status.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (initialReferenceId) {
      setQueryRef(initialReferenceId);
      void fetchOrder(initialReferenceId);
    } else {
      setOrder(null);
      setQueryRef('');
    }
  }, [isOpen, initialReferenceId, fetchOrder]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  function handleLookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void fetchOrder(queryRef);
  }

  if (!isOpen) {
    return null;
  }

  const displayCost = order?.feeInr ?? order?.quotedCostInr ?? null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-tracker-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md border border-white/15 border-t-2 border-t-[#C45308] bg-[#0B0B0D] p-5 text-white shadow-[0_24px_60px_rgba(0,0,0,0.8)]"
      >
        <div className="flex items-center justify-between gap-3 border-b border-white/12 pb-3">
          <div className="flex items-center gap-2.5">
            <PackageCheck className="h-4 w-4 text-[#EFA573]" aria-hidden="true" />
            <h2
              id="order-tracker-title"
              className="font-display text-base font-bold tracking-tight text-white"
            >
              Track Your Order
            </h2>
            {order?.referenceId && (
              <span className="border border-[#C45308]/60 bg-[#C45308]/15 px-2 py-0.5 font-mono-tech text-[11px] font-semibold text-[#EFA573]">
                {order.referenceId}
              </span>
            )}
          </div>
          <button
            type="button"
            aria-label="Close order tracker"
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer touch-manipulation items-center justify-center border border-white/15 bg-[#141416] text-[#B4B4B4] transition-colors hover:border-[#E15F09] hover:text-white active:scale-95"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleLookup} className="mt-4 flex flex-col gap-2 min-[380px]:flex-row">
          <input
            type="text"
            value={queryRef}
            onChange={(e) => setQueryRef(e.target.value)}
            placeholder="Order / Reference ID (e.g. QTN-1A2B3C)"
            aria-label="Order Reference ID"
            className="h-[38px] min-w-0 flex-1 border border-white/15 bg-[#070709] px-3 font-mono-tech text-xs uppercase text-white placeholder:normal-case placeholder:font-sans placeholder:text-white/35 focus:border-[#E15F09] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="min-h-[38px] shrink-0 cursor-pointer touch-manipulation border border-[#E15F09] bg-[#C45308] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#E15F09] active:scale-[0.98] disabled:opacity-60"
          >
            {loading ? 'Checking...' : 'Track'}
          </button>
        </form>

        {error && (
          <div className="mt-3 border border-[#FCA5A5]/45 bg-[#FCA5A5]/10 px-3 py-2 text-xs text-[#FEE2E2]">
            {error}
          </div>
        )}

        {order && (
          <div className="mt-4 space-y-4">
            <div className="border border-white/12 bg-[#080808] px-3.5 py-2.5">
              <p className="text-sm font-semibold text-white">{order.projectTitle}</p>
              {(order.projectLevel || order.projectDomain) && (
                <p className="mt-0.5 text-xs text-[#B4B4B4]">
                  {[order.projectLevel, order.projectDomain].filter(Boolean).join(' · ')}
                </p>
              )}
              {(displayCost || order.deliveryDate) && (
                <p className="mt-1 font-mono-tech text-[11px] text-[#EFA573]">
                  {[
                    displayCost ? `Cost: ₹${displayCost.toLocaleString('en-IN')}` : '',
                    order.deliveryDate ? `Delivery: ${order.deliveryDate}` : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              )}
            </div>

            <ol className="space-y-2.5">
              {order.stages.map((stage, idx) => {
                const isDone = idx <= order.statusStep;
                const isCurrent = idx === order.statusStep;
                return (
                  <li
                    key={stage}
                    className={`flex items-center justify-between gap-3 border px-3.5 py-2.5 text-xs ${
                      isCurrent
                        ? 'border-[#E15F09] bg-[#1D120B] text-white'
                        : isDone
                          ? 'border-[#C45308]/50 bg-[#120C08] text-[#E8E6E6]'
                          : 'border-white/10 bg-[#080808] text-white/45'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className={`flex h-4 w-4 shrink-0 items-center justify-center border ${
                          isDone
                            ? 'border-[#E15F09] bg-[#C45308] text-white'
                            : 'border-white/25 bg-transparent'
                        }`}
                      >
                        {isDone && <Check className="h-2.5 w-2.5" />}
                      </span>
                      <span className="font-medium">{stage}</span>
                    </div>
                    {isCurrent && (
                      <span className="font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-[#EFA573]">
                        Active
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>

            {typeof order.progressPercent === 'number' && (
              <div className="border border-white/12 bg-[#080808] p-3">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#B4B4B4]">
                    Engineering Progress {order.projectStatus ? `(${order.projectStatus})` : ''}
                  </span>
                  <span className="font-mono-tech font-semibold text-[#EFA573]">
                    {order.progressPercent}%
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full bg-white/10">
                  <div
                    className="h-full bg-[#C45308] transition-all"
                    style={{ width: `${Math.min(100, Math.max(0, order.progressPercent))}%` }}
                  />
                </div>
              </div>
            )}

            {order.projectUpdates && order.projectUpdates.length > 0 && (
              <div className="border border-white/12 bg-[#080808] p-3">
                <p className="font-mono-tech text-[10px] uppercase tracking-wider text-[#EFA573]">
                  Recent Engineering Updates
                </p>
                <div className="mt-2 max-h-32 space-y-2 overflow-y-auto">
                  {order.projectUpdates.map((upd) => (
                    <div
                      key={upd.id}
                      className="border-b border-white/8 pb-1.5 text-[11px] last:border-b-0 last:pb-0"
                    >
                      <div className="flex items-center justify-between text-[10px] text-[#B4B4B4]">
                        <span className="font-medium text-white">{upd.status}</span>
                        <span className="font-mono-tech">
                          {new Date(upd.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                          })}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[#D4D4D4]">{upd.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-3 text-[11px] text-[#B4B4B4]">
              <span>
                {order.projectTimeline ? `Timeline: ${order.projectTimeline}` : 'Status synced'}
              </span>
              <button
                type="button"
                onClick={() => void fetchOrder(order.referenceId)}
                className="inline-flex cursor-pointer touch-manipulation items-center gap-1.5 border border-white/15 bg-[#141416] px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:border-[#E15F09] hover:text-[#EFA573] active:scale-95"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                <span>Refresh</span>
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
