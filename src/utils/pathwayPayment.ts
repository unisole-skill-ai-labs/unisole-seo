import { API_BASE_URL } from '../config/api';
import { setAuthSession, getToken } from './auth';

const RAZORPAY_KEY_ID =
  import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_TZACmk4obIcqzg';

declare global {
  interface Window {
    Razorpay?: any;
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export interface StudentEnrollData {
  name: string;
  phone: string;
  email?: string;
  collegeId?: string;
  collegeName?: string;
  branch?: string;
  yearOfStudy?: string;
  occupation?: string;
}

export interface PathwayItem {
  id: string;
  title: string;
  price?: number;
  mrp?: number;
  duration?: string;
  level?: string;
}

export interface InitiatePaymentParams {
  pathway: PathwayItem;
  student: StudentEnrollData;
  couponCode?: string;
  onSuccess: (result: any) => void;
  onError: (error: string) => void;
  onDismiss?: () => void;
}

/**
 * Initiates the Pathway Enrollment Payment via Razorpay and verifies on Unisole Engine.
 */
const PENDING_PAYMENT_KEY = 'unisole:pending_payment';

export async function reconcilePendingPayment(): Promise<{
  settled: boolean;
  order?: any;
  pending?: any;
}> {
  try {
    const raw = sessionStorage.getItem(PENDING_PAYMENT_KEY);
    if (!raw) return { settled: false };
    const pending = JSON.parse(raw);
    if (!pending?.orderId) {
      sessionStorage.removeItem(PENDING_PAYMENT_KEY);
      return { settled: false };
    }
    const token = getToken();
    if (!token) return { settled: false };

    const res = await fetch(`${API_BASE_URL}/api/orders/${pending.orderId}/reconcile`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
    if (!res.ok) return { settled: false };
    const data = await res.json();
    if (data?.reconciled || data?.alreadyPaid) {
      sessionStorage.removeItem(PENDING_PAYMENT_KEY);
      return { settled: true, order: data.order, pending };
    }
    return { settled: false };
  } catch {
    return { settled: false };
  }
}

export async function initiatePathwayPayment({
  pathway,
  student,
  couponCode,
  onSuccess,
  onError,
  onDismiss,
}: InitiatePaymentParams): Promise<void> {
  try {
    const isLoaded = await loadRazorpayScript();
    if (!isLoaded) {
      throw new Error('Failed to load secure Razorpay gateway. Please check your network connection.');
    }

    const token = getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    // 1. Create Checkout Order on Engine API
    const orderRes = await fetch(`${API_BASE_URL}/api/orders/checkout`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        customerName: student.name.trim(),
        customerPhone: student.phone.trim(),
        customerEmail: student.email?.trim() || undefined,
        couponCode: couponCode?.trim() || undefined,
        items: [
          {
            itemType: 'PATHWAY',
            itemId: pathway.id,
            itemTitle: pathway.title,
            quantity: 1,
          },
        ],
        metadata: {
          collegeId: student.collegeId || undefined,
          collegeName: student.collegeName?.trim() || undefined,
          branch: student.branch?.trim() || undefined,
          yearOfStudy: student.yearOfStudy?.trim() || undefined,
          occupation: student.occupation?.trim() || 'STUDENT',
          source: 'SEO_PROGRAMS_PORTAL',
        },
      }),
    });

    const orderData = await orderRes.json();
    if (!orderRes.ok || !orderData.success) {
      throw new Error(orderData.message || 'Failed to initialize payment checkout with server');
    }

    const checkout = orderData.checkout;
    if (!checkout || !checkout.razorpayOrderId) {
      throw new Error('Invalid checkout session received from gateway');
    }

    // 2. Configure and Open Razorpay Checkout Modal
    try {
      sessionStorage.setItem(
        PENDING_PAYMENT_KEY,
        JSON.stringify({
          orderId: checkout.orderId,
          orderNumber: checkout.orderNumber || orderData.order?.orderNumber,
          pathwayId: pathway.id,
          amount: checkout.amountPaise / 100,
          createdAt: Date.now(),
        })
      );
    } catch {
      // Ignore storage errors in private mode
    }

    const rawContact = String(checkout.customerPhone || student.phone || '');
    const normalizedContact = rawContact.replace(/\D/g, '').slice(-10);
    const resolvedEmail = String(checkout.customerEmail || student.email || '').trim();
    const prefill: Record<string, string> = {
      name: checkout.customerName || student.name,
      ...(normalizedContact.length === 10 ? { contact: normalizedContact } : {}),
      ...(resolvedEmail && resolvedEmail !== 'student@unisole.org' ? { email: resolvedEmail } : {}),
    };

    const options = {
      key: checkout.keyId || RAZORPAY_KEY_ID,
      amount: checkout.amountPaise,
      currency: checkout.currency || 'INR',
      name: 'Unisole Skill AI Labs',
      description: `Enrollment: ${pathway.title}`,
      order_id: checkout.razorpayOrderId,
      image: 'https://res.cloudinary.com/da3sqradg/image/upload/v1783159721/ajay_mokta_millionare_cr33xx.png',
      prefill,
      notes: {
        pathwayId: pathway.id,
        pathwayTitle: pathway.title,
        orderNumber: checkout.orderNumber,
      },
      theme: {
        color: '#4f46e5', // Indigo-600
      },
      handler: async function (response: any) {
        try {
          if (!response.razorpay_payment_id) {
            throw new Error('Payment was not completed by provider');
          }

          // 3. Verify Payment Signature & Fulfill Enrollment Atomically
          const verifyRes = await fetch(`${API_BASE_URL}/api/payments/verify`, {
            method: 'POST',
            headers,
            body: JSON.stringify({
              providerOrderId: response.razorpay_order_id || checkout.razorpayOrderId,
              providerPaymentId: response.razorpay_payment_id,
              providerSignature: response.razorpay_signature,
              orderId: checkout.orderId,
              phone: student.phone,
            }),
          });

          const verifyData = await verifyRes.json();
          if (!verifyRes.ok || !verifyData.success) {
            throw new Error(verifyData.message || 'Payment signature verification failed');
          }

          // Update local session if user object returned
          if (verifyData.user) {
            setAuthSession({ token: verifyData.token || token, user: verifyData.user });
          }

          try {
            sessionStorage.removeItem(PENDING_PAYMENT_KEY);
          } catch {}

          onSuccess({
            paymentId: response.razorpay_payment_id,
            orderNumber: checkout.orderNumber || orderData.order?.orderNumber,
            amount: (checkout.amountPaise / 100),
            pathway,
            order: verifyData.order || orderData.order,
          });
        } catch (verifyErr: any) {
          console.error('[Pathway Payment] Verification error:', verifyErr);
          onError(verifyErr.message || 'Verification failed. If amount was deducted, our team will confirm within 1 hour.');
        }
      },
      modal: {
        ondismiss: async function () {
          const check = await reconcilePendingPayment();
          if (check.settled) {
            onSuccess({
              paymentId: check.order?.razorpayPaymentId || 'reconciled',
              orderNumber: checkout.orderNumber || orderData.order?.orderNumber,
              amount: checkout.amountPaise / 100,
              pathway,
              order: check.order || orderData.order,
            });
            return;
          }
          if (onDismiss) onDismiss();
        },
      },
    };

    const rzp = new window.Razorpay(options);
    rzp.on('payment.failed', function (resp: any) {
      console.error('[Razorpay] Payment failed event:', resp.error);
      onError(resp.error?.description || 'Payment was declined or cancelled');
    });

    rzp.open();
  } catch (err: any) {
    console.error('[Pathway Payment] Initialization error:', err);
    onError(err.message || 'Failed to initialize payment gateway');
  }
}

export async function initiatePayDueOrder({
  orderId,
  title,
  onSuccess,
  onError,
  onDismiss,
}: {
  orderId: string;
  title: string;
  onSuccess: (result: any) => void;
  onError: (error: string) => void;
  onDismiss?: () => void;
}): Promise<void> {
  try {
    const isLoaded = await loadRazorpayScript();
    if (!isLoaded) {
      throw new Error('Failed to load secure Razorpay gateway. Please check your network connection.');
    }

    const token = getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE_URL}/api/orders/${orderId}/pay-due`, {
      method: 'POST',
      headers,
    });
    const data = await res.json();
    if (!res.ok || !data.success || !data.checkout) {
      throw new Error(data.error || data.message || 'Could not initialize fee payment');
    }

    const checkout = data.checkout;
    const options = {
      key: checkout.keyId || RAZORPAY_KEY_ID,
      amount: checkout.amountPaise,
      currency: checkout.currency || 'INR',
      name: 'Unisole',
      description: `Fee Payment: ${title}`,
      order_id: checkout.razorpayOrderId,
      prefill: {
        name: checkout.customerName || 'Student',
        contact: checkout.customerPhone || '',
        email: checkout.customerEmail || undefined,
      },
      theme: {
        color: '#4f46e5',
      },
      handler: async function (response: any) {
        try {
          if (!response.razorpay_payment_id) {
            throw new Error('Payment was not completed by provider');
          }
          const verifyRes = await fetch(`${API_BASE_URL}/api/payments/verify`, {
            method: 'POST',
            headers,
            body: JSON.stringify({
              providerOrderId: response.razorpay_order_id || checkout.razorpayOrderId,
              providerPaymentId: response.razorpay_payment_id,
              providerSignature: response.razorpay_signature,
              orderId: checkout.orderId,
              phone: checkout.customerPhone,
            }),
          });
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok || !verifyData.success) {
            throw new Error(verifyData.message || 'Payment signature verification failed');
          }
          onSuccess(verifyData);
        } catch (verifyErr: any) {
          onError(verifyErr.message || 'Verification failed. If amount was deducted, our team will confirm within 1 hour.');
        }
      },
      modal: {
        ondismiss: async function () {
          const check = await reconcilePendingPayment();
          if (check.settled) {
            onSuccess({
              paymentId: check.order?.razorpayPaymentId || 'reconciled',
              orderNumber: checkout.orderNumber,
              amount: checkout.amountPaise / 100,
              order: check.order || data.order,
            });
            return;
          }
          if (onDismiss) onDismiss();
        },
      },
    };

    const rzp = new window.Razorpay(options);
    rzp.on('payment.failed', function (resp: any) {
      onError(resp.error?.description || 'Payment was declined or cancelled');
    });
    rzp.open();
  } catch (err: any) {
    onError(err.message || 'Failed to initialize payment gateway');
  }
}
