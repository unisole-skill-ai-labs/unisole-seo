import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { logout, isAuthenticated, getToken } from '../utils/auth';
import { openLmsWithSso, resolveLmsTarget } from '../utils/sso';
import { useGetMeQuery, useGetOrdersQuery, useGetMyDuesQuery } from '../store/apiSlice';
import { initiatePayDueOrder } from '../utils/pathwayPayment';
import { User, Phone, Mail, Shield, LogOut, ArrowRight, BookOpen, Clock, CheckCircle2, ChevronRight, GraduationCap, AlertCircle } from 'lucide-react';

function formatDate(iso: string) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function ProfilePage() {
  const navigate = useNavigate();
  const isAuth = isAuthenticated();
  const storedUser = useSelector((s: any) => s.auth.user);
  const [userName, setUserName] = useState(storedUser?.name || 'User');
  const [userEmail, setUserEmail] = useState(storedUser?.email || '');
  const [userPhone, setUserPhone] = useState(storedUser?.phone || '');
  const [userCollege, setUserCollege] = useState(storedUser?.collegeName || storedUser?.college || '');
  const [userBranch, setUserBranch] = useState(storedUser?.branch || '');
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [ssoLoadingId, setSsoLoadingId] = useState<string | number | null>(null);
  const [toastMessage, setToastMessage] = useState<{ message: string; type: 'error' | 'info'; fallbackLink?: string } | null>(null);
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const { data: meData, refetch: refetchMe } = useGetMeQuery(undefined, { skip: !isAuth });
  const { data: ordersData, refetch: refetchOrders } = useGetOrdersQuery(undefined, { skip: !isAuth });
  const { data: duesData, refetch: refetchDues } = useGetMyDuesQuery(undefined, { skip: !isAuth });
  const dues = duesData?.dues ?? [];

  // Authentication Protection
  useEffect(() => {
    if (!isAuthenticated()) {
      navigate('/login', { replace: true, state: { from: '/profile' } });
    } else {
      refetchMe();
      refetchOrders();
      refetchDues();
    }
  }, [navigate, refetchMe, refetchOrders, refetchDues]);

  useEffect(() => {
    if (meData) {
      setUserName(meData.name || (meData.phone ? `+91 ${meData.phone}` : 'Active Member'));
      setUserEmail(meData.email || '');
      setUserPhone(meData.phone || '');
      setUserCollege(meData.collegeName || meData.college || '');
      setUserBranch(meData.branch || '');
    }

    if (ordersData) {
      const orderList = Array.isArray(ordersData)
        ? ordersData
        : (ordersData.items || ordersData.orders || ordersData.data || []);
      const paidOrders = orderList.filter((order: any) => {
        const status = (order.status || '').toUpperCase();
        return status === 'PAID' || status === 'SUCCESS' || status === 'COMPLETED';
      });
      setOrders(paidOrders);
    }

    if (isAuth) {
      setLoading(false);
    }
  }, [isAuth, meData, ordersData]);

  if (!isAuth) {
    return null;
  }

  const displayName = userName && userName !== 'User' ? userName : (userPhone ? `+91 ${userPhone}` : 'Active Member');
  const avatarLetter = (displayName.replace('+91', '').trim().charAt(0) || 'U').toUpperCase();

  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 flex flex-col justify-between selection:bg-zinc-900 selection:text-white dark:selection:bg-white dark:selection:text-zinc-950">
      <Navbar />
      
      <main className="flex-grow pt-24 sm:pt-32 pb-20 px-4 sm:px-6 max-w-4xl mx-auto w-full space-y-6">
        
        {/* Profile Header Card */}
        <div className="minimal-card p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left">
            
            {/* Avatar Pill */}
            <div className="w-16 h-16 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-950 flex items-center justify-center font-bold text-xl shadow-xs flex-shrink-0">
              {avatarLetter}
            </div>

            <div className="space-y-1.5 flex-grow">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h1 className="text-lg sm:text-xl font-bold text-zinc-900 dark:text-white leading-tight">
                  {displayName}
                </h1>
                <span className="mono-tag text-zinc-600 dark:text-zinc-400">
                  Verified Member
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-zinc-500 dark:text-zinc-400">
                {userPhone && (
                  <span className="flex items-center gap-1.5 font-mono">
                    <Phone className="w-3.5 h-3.5 text-zinc-400" />
                    <span>+91 {userPhone}</span>
                  </span>
                )}
                {userEmail && (
                  <span className="flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-zinc-400" />
                    <span>{userEmail}</span>
                  </span>
                )}
                {userCollege && (
                  <span className="flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5 text-indigo-500" />
                    <span>{userCollege}</span>
                  </span>
                )}
                {userBranch && (
                  <span className="flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-emerald-500" />
                    <span>{userBranch}</span>
                  </span>
                )}
              </div>
            </div>

            {/* Logout CTA */}
            <button
              onClick={() => { logout(); window.location.href = '/login'; }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-600 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-400 dark:hover:bg-rose-900/40 border border-rose-200/60 dark:border-rose-900/40 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log Out</span>
            </button>
          </div>
        </div>

        {/* Fees Due Section */}
        {dues.length > 0 && (
          <div className="minimal-card p-6 sm:p-8 space-y-4 border-amber-200 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20">
            <div className="flex items-center justify-between border-b border-amber-200/70 dark:border-amber-900/40 pb-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-white">Fees Due</h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">Complete your pending fee payment below.</p>
                </div>
              </div>
            </div>
            <ul className="space-y-3">
              {dues.map((due) => (
                <li
                  key={due.orderId}
                  className="p-4 rounded-2xl bg-white dark:bg-zinc-950 border border-amber-200/80 dark:border-amber-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="text-sm font-extrabold text-zinc-900 dark:text-white">
                      {due.itemTitle || due.orderNumber || 'Internship Program Fee'}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
                      {due.dueDate && (
                        <span>Due Date: <strong className="text-amber-700 dark:text-amber-300">{formatDate(due.dueDate)}</strong></span>
                      )}
                      {due.orderNumber && <span>Order: {due.orderNumber}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                    <span className="text-sm font-black font-mono text-zinc-900 dark:text-white">
                      ₹{Math.round(due.totalPaise / 100).toLocaleString('en-IN')}
                    </span>
                    <button
                      type="button"
                      disabled={payingOrderId === due.orderId}
                      onClick={async () => {
                        setPayingOrderId(due.orderId);
                        setToastMessage(null);
                        await initiatePayDueOrder({
                          orderId: due.orderId,
                          title: due.itemTitle || 'Internship Program Fee',
                          onSuccess: async () => {
                            setPayingOrderId(null);
                            await Promise.all([refetchDues(), refetchOrders()]);
                          },
                          onError: (errMsg) => {
                            setPayingOrderId(null);
                            setToastMessage({ message: errMsg, type: 'error' });
                          },
                          onDismiss: () => setPayingOrderId(null),
                        });
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200 disabled:opacity-50 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
                    >
                      {payingOrderId === due.orderId ? 'Opening...' : 'Pay Now'}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Orders & Pathways Section */}
        <div className="minimal-card p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3.5">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-zinc-900 dark:text-white">Enrolled Pathways & Orders</h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Your academic curriculum subscriptions and lab access.</p>
            </div>
            <Link to="/programs" className="text-xs font-semibold text-zinc-900 dark:text-white hover:underline inline-flex items-center gap-1">
              <span>Explore Programs</span>
              <ChevronRight className="w-3 h-3 text-zinc-400" />
            </Link>
          </div>

          {orders.length > 0 ? (
            <ul className="space-y-3">
              {orders.map((order, idx) => {
                const primaryItem = order.items && order.items.length > 0 ? order.items[0] : null;
                const title = primaryItem?.itemTitle || order.title || order.orderNumber || `Pathway Enrollment #${idx + 1}`;
                const amount = order.totalPaise != null ? (order.totalPaise / 100) : (order.amount != null ? order.amount : null);
                const isPaid = order.status === 'PAID' || order.status === 'SUCCESS' || order.status === 'COMPLETED';

                return (
                  <li
                    key={order.id || idx}
                    className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200/80 dark:border-zinc-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all hover:border-indigo-500/40"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-extrabold text-zinc-900 dark:text-white block">
                          {title}
                        </span>
                        {isPaid && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                            <CheckCircle2 className="w-3 h-3" />
                            Active Enrolled
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-zinc-400">
                        {order.orderNumber && (
                          <span>Order: <strong className="text-zinc-600 dark:text-zinc-300">{order.orderNumber}</strong></span>
                        )}
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-zinc-400" />
                          {formatDate(order.created_at || order.createdAt)}
                        </span>
                        {primaryItem?.itemType && (
                          <span className="uppercase text-indigo-600 dark:text-indigo-400 font-bold">
                            • {primaryItem.itemType}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                      {amount != null && (
                        <span className="text-sm font-black font-mono text-zinc-900 dark:text-white">
                          ₹{amount.toLocaleString('en-IN')}
                        </span>
                      )}
                      {isPaid && (
                        <button
                          type="button"
                          disabled={ssoLoadingId === (order.id || idx)}
                          onClick={async () => {
                            const rawPathwayId =
                              primaryItem?.itemId ||
                              primaryItem?.item_id ||
                              primaryItem?.pathwayId ||
                              primaryItem?.pathway_id ||
                              order.pathwayId ||
                              order.pathway_id ||
                              order.itemId ||
                              order.item_id ||
                              order.metadata?.pathwayId ||
                              order.metadata?.pathway_id ||
                              'cs-agentic';
                            const pathwayId = rawPathwayId === 'course1' ? 'cs-agentic' : rawPathwayId;
                            setSsoLoadingId(order.id || idx);
                            setToastMessage(null);
                            const target = resolveLmsTarget(pathwayId, primaryItem, order);
                            const nextPath = target === 'v2' ? '/student' : `/learn/${pathwayId}`;
                            const result = await openLmsWithSso(nextPath, target);
                            if (!result.success) {
                              setToastMessage({
                                message: result.error || 'Failed to start learning session. Redirecting to login...',
                                type: 'error',
                                fallbackLink: result.fallbackUrl,
                              });
                              setTimeout(() => {
                                window.location.assign(result.fallbackUrl);
                              }, 2000);
                            }
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer"
                        >
                          {ssoLoadingId === (order.id || idx) ? (
                            <>
                              <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                              <span>Opening LMS...</span>
                            </>
                          ) : (
                            <>
                              <GraduationCap className="w-3.5 h-3.5" />
                              <span>Go to learning</span>
                              <ArrowRight className="w-3 h-3 ml-0.5" />
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="text-center py-10 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl p-6 space-y-2.5">
              <BookOpen className="w-6 h-6 text-zinc-400 mx-auto" />
              <h3 className="text-xs sm:text-sm font-bold text-zinc-800 dark:text-white">No active course enrollments yet</h3>
              <p className="text-xs text-zinc-500 max-w-sm mx-auto">
                Explore our 4 curriculum streams to enroll in verified AI training and capstone projects.
              </p>
              <Link to="/programs" className="inline-block pt-1">
                <button className="px-3.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 text-white text-xs font-semibold transition-all">
                  Browse Catalog
                </button>
              </Link>
            </div>
          )}
        </div>

      </main>

      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 max-w-md p-4 rounded-xl bg-zinc-900 text-white dark:bg-white dark:text-zinc-900 shadow-2xl border border-zinc-700 dark:border-zinc-200 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className="flex items-start gap-3">
            <div className="p-1 rounded-md bg-rose-500/20 text-rose-400">
              <Shield className="w-4 h-4" />
            </div>
            <div className="space-y-1">
              <p className="text-xs font-semibold">{toastMessage.message}</p>
              {toastMessage.fallbackLink && (
                <a
                  href={toastMessage.fallbackLink}
                  className="text-[11px] underline text-indigo-400 dark:text-indigo-600 block font-medium"
                >
                  Click here to log in directly →
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}

