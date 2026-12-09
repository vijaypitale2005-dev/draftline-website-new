export type RazorpayCheckoutMethod = 'upi' | 'card' | 'netbanking';

export interface RazorpayPaymentConfig {
  razorpayConfigured: boolean;
  mode: 'test' | 'live' | null;
}

export interface RazorpayQrSession {
  qrId: string;
  qrType: 'razorpay_qr' | 'payment_link';
  imageUrl: string;
  shortUrl?: string;
  amountPaise: number;
  feeInr: number;
}

export interface RazorpayCheckoutSuccess {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}

interface RazorpayHandlerResponse {
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
}

interface RazorpayFailedEvent {
  error?: {
    description?: string;
    reason?: string;
  };
}

interface RazorpayInstance {
  open: () => void;
  on: (event: 'payment.failed', callback: (response: RazorpayFailedEvent) => void) => void;
}

interface RazorpayConstructor {
  new (options: Record<string, unknown>): RazorpayInstance;
}

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor;
  }
}

const RAZORPAY_SCRIPT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';
let checkoutScriptPromise: Promise<void> | null = null;

export function toRazorpayMethod(paymentMethod: string): RazorpayCheckoutMethod {
  if (paymentMethod === 'Card') return 'card';
  if (paymentMethod === 'NetBanking') return 'netbanking';
  return 'upi';
}

export async function fetchRazorpayPaymentConfig(): Promise<RazorpayPaymentConfig> {
  try {
    const response = await fetch('/api/payments/config', { cache: 'no-store' });
    if (!response.ok) {
      return { razorpayConfigured: false, mode: null };
    }
    const data = (await response.json()) as {
      ok?: boolean;
      razorpayConfigured?: boolean;
      mode?: 'test' | 'live' | null;
    };
    if (!data.ok) {
      return { razorpayConfigured: false, mode: null };
    }
    return {
      razorpayConfigured: Boolean(data.razorpayConfigured),
      mode: data.mode === 'test' || data.mode === 'live' ? data.mode : null,
    };
  } catch {
    return { razorpayConfigured: false, mode: null };
  }
}

export function loadRazorpayCheckoutScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Razorpay Checkout requires a browser environment.'));
  }
  if (window.Razorpay) {
    return Promise.resolve();
  }
  if (checkoutScriptPromise) {
    return checkoutScriptPromise;
  }

  checkoutScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${RAZORPAY_SCRIPT_SRC}"]`,
    );
    if (existing) {
      existing.remove();
    }

    const script = document.createElement('script');
    script.src = RAZORPAY_SCRIPT_SRC;
    script.async = true;

    const timeoutId = window.setTimeout(() => {
      checkoutScriptPromise = null;
      script.remove();
      reject(new Error('Razorpay Checkout timed out while loading. Please try again.'));
    }, 12000);

    script.onload = () => {
      window.clearTimeout(timeoutId);
      if (window.Razorpay) {
        resolve();
      } else {
        checkoutScriptPromise = null;
        script.remove();
        reject(new Error('Razorpay Checkout loaded without initializing. Please retry.'));
      }
    };
    script.onerror = () => {
      window.clearTimeout(timeoutId);
      checkoutScriptPromise = null;
      script.remove();
      reject(new Error('Unable to load Razorpay Checkout. Check your internet connection.'));
    };
    document.head.appendChild(script);
  });

  return checkoutScriptPromise;
}

export async function openRazorpayCheckout(params: {
  keyId: string;
  orderId: string;
  amount: number;
  currency?: string;
  description: string;
  preferredMethod?: RazorpayCheckoutMethod;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  notes?: Record<string, string>;
}): Promise<RazorpayCheckoutSuccess> {
  await loadRazorpayCheckoutScript();
  const RazorpayCheckout = window.Razorpay;
  if (!RazorpayCheckout) {
    throw new Error('Razorpay Checkout failed to initialize.');
  }

  const sequence =
    params.preferredMethod === 'card'
      ? ['block.cards', 'block.qr_upi', 'block.netbanking']
      : params.preferredMethod === 'netbanking'
        ? ['block.netbanking', 'block.cards', 'block.qr_upi']
        : ['block.qr_upi', 'block.cards', 'block.netbanking'];

  return new Promise<RazorpayCheckoutSuccess>((resolve, reject) => {
    let settled = false;

    const rzp = new RazorpayCheckout({
      key: params.keyId,
      amount: params.amount,
      currency: params.currency || 'INR',
      name: 'Draftline Studios',
      description: params.description,
      order_id: params.orderId,
      prefill: {
        ...params.prefill,
        ...(params.preferredMethod ? { method: params.preferredMethod } : {}),
      },
      ...(params.preferredMethod
        ? {
            config: {
              display: {
                blocks: {
                  qr_upi: {
                    name: 'Scan QR or Pay via UPI',
                    instruments: [{ method: 'qr' }, { method: 'upi' }],
                  },
                  cards: {
                    name: 'Credit & Debit Cards',
                    instruments: [{ method: 'card' }],
                  },
                  netbanking: {
                    name: 'NetBanking (All Major Banks)',
                    instruments: [{ method: 'netbanking' }],
                  },
                },
                sequence,
                preferences: {
                  show_default_blocks: false,
                },
              },
            },
          }
        : {}),
      notes: params.notes,
      theme: {
        color: '#C45308',
      },
      modal: {
        ondismiss: () => {
          if (settled) return;
          settled = true;
          reject(new Error('RAZORPAY_DISMISSED'));
        },
      },
      handler: (response: RazorpayHandlerResponse) => {
        if (settled) return;
        const orderId = typeof response.razorpay_order_id === 'string' ? response.razorpay_order_id : '';
        const paymentId =
          typeof response.razorpay_payment_id === 'string' ? response.razorpay_payment_id : '';
        const signature =
          typeof response.razorpay_signature === 'string' ? response.razorpay_signature : '';

        if (!orderId || !paymentId || !signature) {
          settled = true;
          reject(new Error('Incomplete payment confirmation returned by Razorpay.'));
          return;
        }
        settled = true;
        resolve({
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentId,
          razorpaySignature: signature,
        });
      },
    });

    rzp.on('payment.failed', (failure: RazorpayFailedEvent) => {
      if (settled) return;
      settled = true;
      const reason =
        failure?.error?.description ||
        failure?.error?.reason ||
        'Payment failed in Razorpay Checkout.';
      reject(new Error(reason));
    });

    try {
      rzp.open();
    } catch (openErr) {
      if (settled) return;
      settled = true;
      reject(
        openErr instanceof Error
          ? openErr
          : new Error('Unable to open Razorpay Checkout window.'),
      );
    }
  });
}
