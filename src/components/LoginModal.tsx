import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  IndianRupee,
  Landmark,
  Loader2,
  LogOut,
  Mail,
  PackageCheck,
  Phone,
  QrCode,
  RefreshCw,
  User,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchRazorpayPaymentConfig,
  openRazorpayCheckout,
  toRazorpayMethod,
  type RazorpayPaymentConfig,
  type RazorpayQrSession,
} from '../lib/razorpay';

export interface LoggedInUser {
  name: string;
  phone: string;
  email: string;
}

export interface UserQuotationItem {
  referenceId: string;
  name: string;
  email: string;
  phone: string;
  service: string;
  projectType: string;
  selectedProjectTitle: string;
  message: string;
  isQuotationRequest: boolean;
  quotationStatus: 'none' | 'pending' | 'approved' | 'rejected' | 'paid';
  quotedCostInr: number | null;
  deliveryDate: string | null;
  feeInr: number | null;
  paymentMethod: string | null;
  approvedAt: string | null;
  paidAt: string | null;
  confirmationEmailSent: boolean;
  submittedAt: string;
}

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: LoggedInUser, token: string) => void;
  loggedInUser?: LoggedInUser | null;
  authToken?: string | null;
  onLogout?: () => void;
  onTrackOrder?: (referenceId: string) => void;
}

const PAYMENT_METHODS = ['UPI', 'Card', 'NetBanking'] as const;

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value) && value.length <= 254;
}

function isValidPhone(value: string): boolean {
  return /^\d{10}$/.test(value);
}

function isValidUpiId(value: string): boolean {
  return /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9.-]{2,32}$/.test(value);
}

export function LoginModal({
  isOpen,
  onClose,
  onLoginSuccess,
  loggedInUser = null,
  authToken = null,
  onLogout,
  onTrackOrder,
}: LoginModalProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [quotations, setQuotations] = useState<UserQuotationItem[]>([]);
  const [loadingQuotations, setLoadingQuotations] = useState(false);
  const [quotationsError, setQuotationsError] = useState('');

  const [payingRef, setPayingRef] = useState<string | null>(null);
  const [paymentMethodByRef, setPaymentMethodByRef] = useState<Record<string, string>>({});
  const [upiIdByRef, setUpiIdByRef] = useState<Record<string, string>>({});
  const [payErrorByRef, setPayErrorByRef] = useState<Record<string, string>>({});
  const [emailNoticeByRef, setEmailNoticeByRef] = useState<Record<string, string>>({});
  const [razorpayConfig, setRazorpayConfig] = useState<RazorpayPaymentConfig>({
    razorpayConfigured: false,
    mode: null,
  });
  const [qrByRef, setQrByRef] = useState<Record<string, RazorpayQrSession | null>>({});
  const [qrLoadingRef, setQrLoadingRef] = useState<string | null>(null);
  const [qrVerifyingRef, setQrVerifyingRef] = useState<string | null>(null);

  const nameInputRef = useRef<HTMLInputElement>(null);
  const isAuthenticated = Boolean(loggedInUser && authToken);

  const fetchUserQuotations = useCallback(async () => {
    if (!authToken) return;
    setLoadingQuotations(true);
    setQuotationsError('');
    try {
      const response = await fetch('/api/user/quotations', {
        cache: 'no-store',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        quotations?: UserQuotationItem[];
      };
      if (!response.ok || !data.ok || !Array.isArray(data.quotations)) {
        setQuotationsError(data.error || 'Unable to load your quotation requests.');
        return;
      }
      setQuotations(data.quotations);
    } catch {
      setQuotationsError('Network error while loading your quotations.');
    } finally {
      setLoadingQuotations(false);
    }
  }, [authToken]);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    fetchRazorpayPaymentConfig().then((cfg) => {
      if (active) setRazorpayConfig(cfg);
    });

    if (isAuthenticated) {
      void fetchUserQuotations();
    } else {
      const focusTimer = window.setTimeout(() => {
        nameInputRef.current?.focus();
      }, 60);
      return () => {
        active = false;
        window.clearTimeout(focusTimer);
      };
    }
    return () => {
      active = false;
    };
  }, [isOpen, isAuthenticated, fetchUserQuotations]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const handleRefresh = () => {
      if (isOpen) void fetchUserQuotations();
    };
    window.addEventListener('draftline:quotations-updated', handleRefresh);
    return () => window.removeEventListener('draftline:quotations-updated', handleRefresh);
  }, [isOpen, isAuthenticated, fetchUserQuotations]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting && !payingRef) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, submitting, payingRef, onClose]);

  function validateFields() {
    const errors: Record<string, string> = {};
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2 || trimmedName.length > 100) {
      errors.name = 'Please enter your full name (2 to 100 characters).';
    }
    if (!trimmedPhone || !isValidPhone(trimmedPhone)) {
      errors.phone = 'Please enter a valid 10-digit phone number.';
    }
    if (!trimmedEmail || !isValidEmail(trimmedEmail)) {
      errors.email = 'Please enter a valid email address.';
    }

    return errors;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError('');

    const errors = validateFields();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
        }),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        fieldErrors?: Record<string, string>;
        token?: string;
        user?: LoggedInUser;
      };

      if (!response.ok || !data.ok || !data.user || !data.token) {
        if (data.fieldErrors) {
          setFieldErrors(data.fieldErrors);
        }
        setFormError(data.error || 'Unable to log in. Please check your details.');
        return;
      }

      setName('');
      setPhone('');
      setEmail('');
      setFieldErrors({});
      setFormError('');
      onLoginSuccess(data.user, data.token);
    } catch {
      setFormError('Network error while logging in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGenerateQuotationQr(item: UserQuotationItem) {
    if (!authToken) return;
    setQrLoadingRef(item.referenceId);
    setPayErrorByRef((prev) => ({ ...prev, [item.referenceId]: '' }));
    try {
      const response = await fetch(
        `/api/user/quotations/${encodeURIComponent(item.referenceId)}/razorpay-qr`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
        },
      );
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        qrId?: string;
        qrType?: 'razorpay_qr' | 'payment_link';
        imageUrl?: string;
        shortUrl?: string;
        amountPaise?: number;
        costInr?: number;
      };
      if (
        !response.ok ||
        !data.ok ||
        !data.qrId ||
        !data.imageUrl ||
        !data.amountPaise ||
        !data.costInr
      ) {
        setPayErrorByRef((prev) => ({
          ...prev,
          [item.referenceId]: data.error || 'Unable to generate payment QR code.',
        }));
        return;
      }
      setQrByRef((prev) => ({
        ...prev,
        [item.referenceId]: {
          qrId: data.qrId as string,
          qrType: data.qrType === 'razorpay_qr' ? 'razorpay_qr' : 'payment_link',
          imageUrl: data.imageUrl as string,
          shortUrl: data.shortUrl,
          amountPaise: data.amountPaise as number,
          feeInr: data.costInr as number,
        },
      }));
    } catch {
      setPayErrorByRef((prev) => ({
        ...prev,
        [item.referenceId]: 'Network error while generating payment QR code.',
      }));
    } finally {
      setQrLoadingRef(null);
    }
  }

  const handleVerifyQuotationQr = useCallback(
    async (item: UserQuotationItem, qrId: string) => {
      if (!authToken || qrVerifyingRef === item.referenceId || payingRef === item.referenceId) {
        return;
      }
      setQrVerifyingRef(item.referenceId);
      setPayErrorByRef((prev) => ({ ...prev, [item.referenceId]: '' }));
      try {
        const verifyRes = await fetch(
          `/api/user/quotations/${encodeURIComponent(item.referenceId)}/pay`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({ razorpayQrId: qrId }),
          },
        );
        const verifyData = (await verifyRes.json()) as {
          ok?: boolean;
          error?: string;
          costInr?: number;
          paidAt?: string;
          emailNote?: string;
        };
        if (!verifyRes.ok || !verifyData.ok) {
          setPayErrorByRef((prev) => ({
            ...prev,
            [item.referenceId]:
              verifyData.error || 'QR payment not received yet. Complete payment and verify again.',
          }));
          return;
        }
        if (verifyData.emailNote) {
          setEmailNoticeByRef((prev) => ({
            ...prev,
            [item.referenceId]: verifyData.emailNote as string,
          }));
        }
        setQrByRef((prev) => ({ ...prev, [item.referenceId]: null }));
        setQuotations((prev) =>
          prev.map((row) =>
            row.referenceId === item.referenceId
              ? {
                  ...row,
                  quotationStatus: 'paid',
                  feeInr: verifyData.costInr ?? row.quotedCostInr,
                  paymentMethod: 'UPI / QR',
                  paidAt: verifyData.paidAt || new Date().toISOString(),
                  confirmationEmailSent: true,
                }
              : row,
          ),
        );
        window.dispatchEvent(new CustomEvent('draftline:quotations-updated'));
      } catch {
        setPayErrorByRef((prev) => ({
          ...prev,
          [item.referenceId]: 'Network error while verifying QR payment.',
        }));
      } finally {
        setQrVerifyingRef(null);
      }
    },
    [authToken, payingRef, qrVerifyingRef],
  );

  useEffect(() => {
    if (!isOpen || !authToken || !isAuthenticated) return;
    const activeEntries = Object.entries(qrByRef).filter(([, qr]) => Boolean(qr)) as Array<
      [string, RazorpayQrSession]
    >;
    if (activeEntries.length === 0) return;

    const intervalId = window.setInterval(() => {
      for (const [refId, qr] of activeEntries) {
        const target = quotations.find(
          (q) => q.referenceId === refId && q.quotationStatus === 'approved',
        );
        if (!target || qrVerifyingRef === refId || payingRef === refId) continue;
        fetch(`/api/payments/razorpay-qr/${encodeURIComponent(qr.qrId)}/status`, {
          cache: 'no-store',
          headers: { Authorization: `Bearer ${authToken}` },
        })
          .then((r) => r.json())
          .then((data: { ok?: boolean; paid?: boolean }) => {
            if (data.ok && data.paid) {
              void handleVerifyQuotationQr(target, qr.qrId);
            }
          })
          .catch(() => {
            // Ignore transient poll error
          });
      }
    }, 4000);

    return () => window.clearInterval(intervalId);
  }, [
    isOpen,
    authToken,
    isAuthenticated,
    qrByRef,
    quotations,
    qrVerifyingRef,
    payingRef,
    handleVerifyQuotationQr,
  ]);

  async function handlePayQuotation(item: UserQuotationItem) {
    if (!authToken) return;

    if (razorpayConfig.razorpayConfigured) {
      const chosenMode = paymentMethodByRef[item.referenceId] || 'UPI';
      setPayingRef(item.referenceId);
      setPayErrorByRef((prev) => ({ ...prev, [item.referenceId]: '' }));

      try {
        const orderRes = await fetch(
          `/api/user/quotations/${encodeURIComponent(item.referenceId)}/razorpay-order`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
          },
        );
        const orderData = (await orderRes.json()) as {
          ok?: boolean;
          error?: string;
          keyId?: string;
          orderId?: string;
          amount?: number;
          currency?: string;
        };

        if (!orderRes.ok || !orderData.ok || !orderData.keyId || !orderData.orderId || !orderData.amount) {
          setPayErrorByRef((prev) => ({
            ...prev,
            [item.referenceId]: orderData.error || 'Unable to start payment checkout.',
          }));
          return;
        }

        const rzpSuccess = await openRazorpayCheckout({
          keyId: orderData.keyId,
          orderId: orderData.orderId,
          amount: orderData.amount,
          currency: orderData.currency || 'INR',
          description: `${item.service} (${item.referenceId})`,
          preferredMethod: toRazorpayMethod(chosenMode),
          prefill: {
            name: loggedInUser?.name,
            email: loggedInUser?.email,
            contact: loggedInUser?.phone,
          },
          notes: {
            referenceId: item.referenceId,
            service: item.service,
            paymentMode: chosenMode,
          },
        });

        const verifyRes = await fetch(
          `/api/user/quotations/${encodeURIComponent(item.referenceId)}/pay`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({
              razorpayOrderId: rzpSuccess.razorpayOrderId,
              razorpayPaymentId: rzpSuccess.razorpayPaymentId,
              razorpaySignature: rzpSuccess.razorpaySignature,
            }),
          },
        );

        const verifyData = (await verifyRes.json()) as {
          ok?: boolean;
          error?: string;
          costInr?: number;
          paidAt?: string;
          emailNote?: string;
        };

        if (!verifyRes.ok || !verifyData.ok) {
          setPayErrorByRef((prev) => ({
            ...prev,
            [item.referenceId]: verifyData.error || 'Unable to verify payment. Please contact support.',
          }));
          return;
        }

        if (verifyData.emailNote) {
          setEmailNoticeByRef((prev) => ({
            ...prev,
            [item.referenceId]: verifyData.emailNote as string,
          }));
        }

        setQuotations((prev) =>
          prev.map((row) =>
            row.referenceId === item.referenceId
              ? {
                  ...row,
                  quotationStatus: 'paid',
                  feeInr: verifyData.costInr ?? row.quotedCostInr,
                  paymentMethod: chosenMode === 'UPI' ? 'UPI / QR' : chosenMode,
                  paidAt: verifyData.paidAt || new Date().toISOString(),
                  confirmationEmailSent: true,
                }
              : row,
          ),
        );
        window.dispatchEvent(new CustomEvent('draftline:quotations-updated'));
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to complete payment checkout.';
        setPayErrorByRef((prev) => ({
          ...prev,
          [item.referenceId]:
            message === 'RAZORPAY_DISMISSED'
              ? 'Payment popup closed before completion. You can try again anytime.'
              : message,
        }));
      } finally {
        setPayingRef(null);
      }
      return;
    }

    const method = paymentMethodByRef[item.referenceId] || '';
    const upi = (upiIdByRef[item.referenceId] || '').trim();

    if (!PAYMENT_METHODS.includes(method as (typeof PAYMENT_METHODS)[number])) {
      setPayErrorByRef((prev) => ({
        ...prev,
        [item.referenceId]: 'Please choose a payment method.',
      }));
      return;
    }
    if (method === 'UPI' && (!upi || !isValidUpiId(upi))) {
      setPayErrorByRef((prev) => ({
        ...prev,
        [item.referenceId]: 'Please enter a valid UPI ID (e.g. name@bank).',
      }));
      return;
    }

    setPayingRef(item.referenceId);
    setPayErrorByRef((prev) => ({ ...prev, [item.referenceId]: '' }));

    try {
      const response = await fetch(
        `/api/user/quotations/${encodeURIComponent(item.referenceId)}/pay`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            paymentMethod: method,
            ...(method === 'UPI' ? { upiId: upi } : {}),
          }),
        },
      );

      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        referenceId?: string;
        costInr?: number;
        deliveryDate?: string;
        paidAt?: string;
        emailNote?: string;
      };

      if (!response.ok || !data.ok) {
        setPayErrorByRef((prev) => ({
          ...prev,
          [item.referenceId]: data.error || 'Unable to process payment. Please try again.',
        }));
        return;
      }

      if (data.emailNote) {
        setEmailNoticeByRef((prev) => ({
          ...prev,
          [item.referenceId]: data.emailNote as string,
        }));
      }

      setQuotations((prev) =>
        prev.map((row) =>
          row.referenceId === item.referenceId
            ? {
                ...row,
                quotationStatus: 'paid',
                feeInr: data.costInr ?? row.quotedCostInr,
                paymentMethod: method,
                paidAt: data.paidAt || new Date().toISOString(),
                confirmationEmailSent: true,
              }
            : row,
        ),
      );
      window.dispatchEvent(new CustomEvent('draftline:quotations-updated'));
    } catch {
      setPayErrorByRef((prev) => ({
        ...prev,
        [item.referenceId]: 'Network error while confirming payment. Please try again.',
      }));
    } finally {
      setPayingRef(null);
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="login-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={() => {
            if (!submitting && !payingRef) onClose();
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="login-modal-title"
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={(event) => event.stopPropagation()}
            className={`relative max-h-[90vh] w-full overflow-y-auto border border-white/15 border-t-2 border-t-[#E15F09] bg-[#141416] bg-gradient-to-b from-[#16161A] to-[#0B0B0D] p-4 text-white shadow-[0_28px_72px_rgba(0,0,0,0.65)] sm:p-7 ${
              isAuthenticated ? 'max-w-2xl' : 'max-w-md'
            }`}
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 shrink-0 bg-[#E15F09] shadow-[0_0_10px_rgba(225,95,9,0.5)]"
                />
                <h2
                  id="login-modal-title"
                  className="font-display text-xl font-bold tracking-tight text-white"
                >
                  {isAuthenticated ? 'Your Quotations & Orders' : 'Login'}
                </h2>
              </div>

              <div className="flex items-center gap-2">
                {isAuthenticated && (
                  <>
                    <button
                      type="button"
                      onClick={() => void fetchUserQuotations()}
                      disabled={loadingQuotations}
                      aria-label="Refresh quotations"
                      className="inline-flex h-8 cursor-pointer items-center gap-1.5 border border-white/15 bg-[#080808] px-2.5 text-xs font-medium text-[#D4D4D4] transition-colors hover:border-[#E15F09] hover:text-white disabled:opacity-50"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${loadingQuotations ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                      <span className="hidden sm:inline">Refresh</span>
                    </button>
                    {onLogout && (
                      <button
                        type="button"
                        onClick={onLogout}
                        className="inline-flex h-8 cursor-pointer items-center gap-1.5 border border-white/15 bg-[#080808] px-2.5 text-xs font-medium text-[#D4D4D4] transition-colors hover:border-[#E15F09] hover:text-[#EFA573]"
                      >
                        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="hidden sm:inline">Logout</span>
                      </button>
                    )}
                  </>
                )}
                <button
                  type="button"
                  aria-label="Close login modal"
                  disabled={submitting || Boolean(payingRef)}
                  onClick={onClose}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center border border-white/15 bg-[#080808] text-[#B4B4B4] transition-colors hover:border-[#E15F09] hover:text-white disabled:opacity-50"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {isAuthenticated && loggedInUser ? (
              <div className="mt-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border border-white/12 bg-[#09090B] px-3.5 py-2.5 text-xs">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span className="font-semibold text-white">{loggedInUser.name}</span>
                    <span className="text-[#B4B4B4]">{loggedInUser.email}</span>
                    <span className="font-mono-tech text-[#B4B4B4]">{loggedInUser.phone}</span>
                  </div>
                  <span className="font-mono-tech text-[10px] uppercase tracking-wider text-[#EFA573]">
                    Verified Account
                  </span>
                </div>

                {quotationsError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 border border-[#FCA5A5]/45 bg-[#FCA5A5]/10 p-3 text-xs text-[#FEE2E2]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FCA5A5]" aria-hidden="true" />
                    <p>{quotationsError}</p>
                  </div>
                )}

                {loadingQuotations && quotations.length === 0 ? (
                  <div className="flex items-center justify-center gap-2 border border-white/10 bg-[#09090B] py-10 text-xs text-[#B4B4B4]">
                    <Loader2 className="h-4 w-4 animate-spin text-[#EFA573]" aria-hidden="true" />
                    <span>Loading your quotation requests...</span>
                  </div>
                ) : quotations.length === 0 ? (
                  <div className="border border-white/10 bg-[#09090B] p-6 text-center">
                    <p className="text-sm font-semibold text-white">No quotation requests yet</p>
                    <p className="mt-1.5 text-xs text-[#B4B4B4]">
                      Your quotation requests and project orders for {loggedInUser.email} will appear here.
                    </p>
                    <a
                      href="#contact"
                      onClick={onClose}
                      className="mt-4 inline-flex items-center justify-center border border-[#E15F09] bg-[#C45308] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#E15F09]"
                    >
                      Go to Enquiry Form
                    </a>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {quotations.map((item) => {
                      const selectedMethod = paymentMethodByRef[item.referenceId] || '';
                      const enteredUpi = upiIdByRef[item.referenceId] || '';
                      const payError = payErrorByRef[item.referenceId] || '';
                      const emailNote = emailNoticeByRef[item.referenceId] || '';
                      const isPayingThis = payingRef === item.referenceId;

                      return (
                        <div
                          key={item.referenceId}
                          className="border border-white/15 border-l-2 border-l-[#E15F09] bg-[#09090B] p-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-white/10 pb-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="border border-[#C45308]/60 bg-[#C45308]/15 px-2 py-0.5 font-mono-tech text-[11px] font-semibold text-[#EFA573]">
                                  {item.referenceId}
                                </span>
                                <span className="text-sm font-bold text-white">
                                  {item.projectType ? `${item.service} · ${item.projectType}` : item.service}
                                </span>
                              </div>
                            </div>
                          </div>

                          {item.quotationStatus === 'pending' && (
                            <p className="mt-3 text-xs text-[#B4B4B4]">
                              Under review. Pricing, delivery date, and payment options will appear here once approved.
                            </p>
                          )}

                          {item.quotationStatus === 'none' && (
                            <p className="mt-3 text-xs text-[#B4B4B4]">
                              Request received. Payment details will appear here if a formal quotation is issued.
                            </p>
                          )}

                          {item.quotationStatus === 'rejected' && (
                            <p className="mt-3 text-xs text-[#FCA5A5]">
                              This quotation request has been closed.
                            </p>
                          )}

                          {item.quotationStatus === 'approved' && item.quotedCostInr && item.deliveryDate && (
                            <div className="mt-3 space-y-3">
                              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                <div className="border border-[#C45308]/45 bg-[#120C08] px-3 py-2.5">
                                  <span className="block font-mono-tech text-[10px] uppercase tracking-wider text-[#EFA573]">
                                    Payment Cost
                                  </span>
                                  <span className="mt-0.5 inline-flex items-center gap-0.5 text-base font-bold text-white">
                                    <IndianRupee className="h-4 w-4 text-[#EFA573]" aria-hidden="true" />
                                    {item.quotedCostInr.toLocaleString('en-IN')}
                                  </span>
                                </div>
                                <div className="border border-white/15 bg-[#0D0D10] px-3 py-2.5">
                                  <span className="block font-mono-tech text-[10px] uppercase tracking-wider text-[#B4B4B4]">
                                    Delivery Date
                                  </span>
                                  <span className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-bold text-white">
                                    <Calendar className="h-3.5 w-3.5 text-[#EFA573]" aria-hidden="true" />
                                    {item.deliveryDate}
                                  </span>
                                </div>
                              </div>

                              <div>
                                <div>
                                  <span className="block text-[11px] font-medium text-[#B4B4B4]">
                                    Payment Method <span className="text-[#EFA573]">*</span>
                                  </span>
                                </div>
                                <div className="mt-1.5 grid grid-cols-1 gap-2 min-[380px]:grid-cols-3">
                                  {PAYMENT_METHODS.map((method) => {
                                    const activeMethod =
                                      selectedMethod || (razorpayConfig.razorpayConfigured ? 'UPI' : '');
                                    const isSelected = activeMethod === method;
                                    return (
                                      <button
                                        key={method}
                                        type="button"
                                        onClick={() => {
                                          setPaymentMethodByRef((prev) => ({
                                            ...prev,
                                            [item.referenceId]: method,
                                          }));
                                          setPayErrorByRef((prev) => ({
                                            ...prev,
                                            [item.referenceId]: '',
                                          }));
                                        }}
                                        className={`flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 border px-2 py-1.5 text-xs font-semibold transition-colors ${
                                          isSelected
                                            ? 'border-[#E15F09] bg-[#C45308] text-white'
                                            : 'border-white/20 bg-[#141416] text-white hover:border-[#EFA573]/60'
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
                              </div>

                              {razorpayConfig.razorpayConfigured ? (
                                (selectedMethod || 'UPI') === 'UPI' ? (
                                  <div className="border border-white/15 bg-[#121216] p-3">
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
                                        disabled={qrLoadingRef === item.referenceId || isPayingThis}
                                        onClick={() => void handleGenerateQuotationQr(item)}
                                        className="inline-flex cursor-pointer items-center gap-1.5 border border-[#E15F09] bg-[#C45308]/20 px-2.5 py-1.5 text-[11px] font-semibold text-[#EFA573] transition-colors hover:bg-[#C45308] hover:text-white disabled:opacity-60"
                                      >
                                        {qrLoadingRef === item.referenceId ? (
                                          <>
                                            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                                            Generating QR...
                                          </>
                                        ) : qrByRef[item.referenceId] ? (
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

                                    {qrByRef[item.referenceId] && (
                                      <div className="mt-3 flex flex-col items-center gap-3 border-t border-white/10 pt-3 sm:flex-row sm:items-start">
                                        <div className="shrink-0 border border-white/20 bg-white p-1.5">
                                          <img
                                            src={qrByRef[item.referenceId]!.imageUrl}
                                            alt={`Payment QR Code for ${item.referenceId}`}
                                            decoding="async"
                                            className="h-36 w-36 object-contain"
                                          />
                                        </div>
                                        <div className="flex-1 space-y-2 text-center sm:text-left">
                                          <div className="font-mono-tech text-[11px] text-[#EFA573]">
                                            Scan QR to Pay ₹{item.quotedCostInr.toLocaleString('en-IN')}
                                          </div>
                                          <p className="text-[11px] text-[#B4B4B4]">
                                            Verify status right after completing payment.
                                          </p>
                                          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                                            <button
                                              type="button"
                                              disabled={qrVerifyingRef === item.referenceId}
                                              onClick={() =>
                                                void handleVerifyQuotationQr(
                                                  item,
                                                  qrByRef[item.referenceId]!.qrId,
                                                )
                                              }
                                              className="inline-flex cursor-pointer items-center gap-1.5 border border-emerald-500/50 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition-colors hover:bg-emerald-500/25 disabled:opacity-60"
                                            >
                                              {qrVerifyingRef === item.referenceId ? (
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
                                            {qrByRef[item.referenceId]!.shortUrl && (
                                              <a
                                                href={qrByRef[item.referenceId]!.shortUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-1 border border-white/20 bg-[#18181D] px-2.5 py-1.5 text-[11px] font-medium text-[#D4D4D4] transition-colors hover:border-[#E15F09] hover:text-white"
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
                                ) : selectedMethod === 'Card' ? (
                                  <div className="flex items-center gap-2.5 border border-white/15 bg-[#121216] px-3 py-2.5 text-xs">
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
                                  <div className="flex items-center gap-2.5 border border-white/15 bg-[#121216] px-3 py-2.5 text-xs">
                                    <Landmark
                                      className="h-4 w-4 shrink-0 text-[#EFA573]"
                                      aria-hidden="true"
                                    />
                                    <div>
                                      <span className="font-semibold text-white">
                                        NetBanking
                                      </span>
                                      <p className="mt-0.5 text-[11px] text-[#B4B4B4]">
                                        All major Indian banks supported
                                      </p>
                                    </div>
                                  </div>
                                )
                              ) : (
                                selectedMethod === 'UPI' && (
                                  <div>
                                    <label
                                      htmlFor={`upi-${item.referenceId}`}
                                      className="block text-[11px] font-medium text-[#B4B4B4]"
                                    >
                                      UPI ID <span className="text-[#EFA573]">*</span>
                                    </label>
                                    <input
                                      id={`upi-${item.referenceId}`}
                                      type="text"
                                      value={enteredUpi}
                                      onChange={(e) => {
                                        setUpiIdByRef((prev) => ({
                                          ...prev,
                                          [item.referenceId]: e.target.value,
                                        }));
                                        setPayErrorByRef((prev) => ({
                                          ...prev,
                                          [item.referenceId]: '',
                                        }));
                                      }}
                                      placeholder="yourname@upi"
                                      className="mt-1 h-[36px] w-full border border-white/20 bg-[#070709] px-3 text-xs text-white placeholder:text-white/35 focus:border-[#E15F09] focus:outline-none"
                                    />
                                  </div>
                                )
                              )}

                              {payError && (
                                <p className="text-xs font-medium text-[#FCA5A5]">{payError}</p>
                              )}

                              <button
                                type="button"
                                disabled={isPayingThis}
                                onClick={() => void handlePayQuotation(item)}
                                className="inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 border border-[#EFA573]/30 bg-gradient-to-r from-[#C45308] via-[#D35908] to-[#C45308] px-4 py-2 text-xs font-bold tracking-wide text-white transition-all hover:from-[#E15F09] hover:to-[#E15F09] disabled:opacity-60"
                              >
                                {isPayingThis ? (
                                  <>
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                    {razorpayConfig.razorpayConfigured
                                      ? 'Verifying Payment...'
                                      : 'Processing Payment...'}
                                  </>
                                ) : (
                                  <>
                                    <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                                    {`Pay ₹${item.quotedCostInr.toLocaleString('en-IN')} & Confirm`}
                                  </>
                                )}
                              </button>
                            </div>
                          )}

                          {item.quotationStatus === 'paid' && (
                            <div className="mt-3 space-y-3 border-t border-white/10 pt-3">
                              <div className="flex flex-wrap items-center justify-between gap-2 border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs">
                                <div className="flex items-center gap-2 text-emerald-200">
                                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
                                  <span>
                                    Paid ₹{(item.feeInr ?? item.quotedCostInr ?? 0).toLocaleString('en-IN')}
                                    {item.paymentMethod ? ` (${item.paymentMethod})` : ''}
                                    {item.deliveryDate ? ` · Delivery: ${item.deliveryDate}` : ''}
                                  </span>
                                </div>
                                <span className="font-mono-tech text-[11px] font-bold text-white">
                                  REF: {item.referenceId}
                                </span>
                              </div>

                              <p className="text-[11px] text-[#B4B4B4]">
                                {emailNote ||
                                  `Confirmation sent to ${item.email}. Use Reference ID ${item.referenceId} to track your order.`}
                              </p>

                              {onTrackOrder && (
                                <button
                                  type="button"
                                  onClick={() => onTrackOrder(item.referenceId)}
                                  className="inline-flex cursor-pointer items-center gap-1.5 border border-[#E15F09] bg-[#C45308]/20 px-3.5 py-2 text-xs font-semibold text-[#EFA573] transition-colors hover:bg-[#C45308] hover:text-white"
                                >
                                  <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Track Order ({item.referenceId})</span>
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="login-name"
                    className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#D4D4D4]"
                  >
                    <User className="h-3.5 w-3.5 text-[#EFA573]" aria-hidden="true" />
                    <span>
                      Name <span className="text-[#EFA573]">*</span>
                    </span>
                  </label>
                  <input
                    ref={nameInputRef}
                    id="login-name"
                    name="name"
                    type="text"
                    required
                    aria-required="true"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: '' }));
                    }}
                    placeholder="Your full name"
                    aria-invalid={Boolean(fieldErrors.name)}
                    className={`mt-1.5 h-[42px] w-full border bg-[#070709] px-3.5 text-sm text-white placeholder:text-white/35 transition-colors focus:border-[#E15F09] focus:bg-[#0A0A0C] focus:outline-none focus:ring-1 focus:ring-[#E15F09]/30 ${
                      fieldErrors.name
                        ? 'border-[#FCA5A5]'
                        : name.trim()
                          ? 'border-[#C45308]/60 hover:border-[#E15F09]'
                          : 'border-white/15 hover:border-white/35'
                    }`}
                  />
                  {fieldErrors.name && (
                    <p className="mt-1 text-xs font-medium text-[#FCA5A5]">{fieldErrors.name}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="login-phone"
                    className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#D4D4D4]"
                  >
                    <Phone className="h-3.5 w-3.5 text-[#EFA573]" aria-hidden="true" />
                    <span>
                      Phone Number <span className="text-[#EFA573]">*</span>
                    </span>
                  </label>
                  <input
                    id="login-phone"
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
                    placeholder="9876543210"
                    aria-invalid={Boolean(fieldErrors.phone)}
                    className={`mt-1.5 h-[42px] w-full border bg-[#070709] px-3.5 text-sm text-white placeholder:text-white/35 transition-colors focus:border-[#E15F09] focus:bg-[#0A0A0C] focus:outline-none focus:ring-1 focus:ring-[#E15F09]/30 ${
                      fieldErrors.phone
                        ? 'border-[#FCA5A5]'
                        : phone.trim()
                          ? 'border-[#C45308]/60 hover:border-[#E15F09]'
                          : 'border-white/15 hover:border-white/35'
                    }`}
                  />
                  {fieldErrors.phone && (
                    <p className="mt-1 text-xs font-medium text-[#FCA5A5]">{fieldErrors.phone}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="login-email"
                    className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#D4D4D4]"
                  >
                    <Mail className="h-3.5 w-3.5 text-[#EFA573]" aria-hidden="true" />
                    <span>
                      Email <span className="text-[#EFA573]">*</span>
                    </span>
                  </label>
                  <input
                    id="login-email"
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
                    placeholder="name@example.com"
                    aria-invalid={Boolean(fieldErrors.email)}
                    className={`mt-1.5 h-[42px] w-full border bg-[#070709] px-3.5 text-sm text-white placeholder:text-white/35 transition-colors focus:border-[#E15F09] focus:bg-[#0A0A0C] focus:outline-none focus:ring-1 focus:ring-[#E15F09]/30 ${
                      fieldErrors.email
                        ? 'border-[#FCA5A5]'
                        : email.trim()
                          ? 'border-[#C45308]/60 hover:border-[#E15F09]'
                          : 'border-white/15 hover:border-white/35'
                    }`}
                  />
                  {fieldErrors.email && (
                    <p className="mt-1 text-xs font-medium text-[#FCA5A5]">{fieldErrors.email}</p>
                  )}
                </div>

                {formError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 border border-[#FCA5A5]/45 bg-[#FCA5A5]/10 p-3 text-xs text-[#FEE2E2]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FCA5A5]" aria-hidden="true" />
                    <p>{formError}</p>
                  </div>
                )}

                <motion.button
                  type="submit"
                  disabled={submitting}
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.985 }}
                  transition={{ duration: 0.15 }}
                  className="inline-flex min-h-[44px] w-full cursor-pointer touch-manipulation items-center justify-center gap-2 border border-[#EFA573]/30 bg-gradient-to-r from-[#C45308] via-[#D35908] to-[#C45308] px-5 py-2.5 text-sm font-bold tracking-wide text-white shadow-[0_10px_26px_rgba(196,83,8,0.3)] transition-all duration-150 hover:from-[#E15F09] hover:via-[#E86A17] hover:to-[#E15F09] disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Logging in...
                    </>
                  ) : (
                    'Login'
                  )}
                </motion.button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
