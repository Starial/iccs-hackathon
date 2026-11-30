import { useEffect, useState } from 'react';
import api from '../../api/axios';
import { toast } from 'react-toastify';
import { useTheme, getTheme } from '../../context/ThemeContext';
import {
  FaRupeeSign, FaCheckCircle, FaClock, FaTimes, FaPlus,
  FaSpinner, FaWallet, FaShoppingCart, FaTruck, FaTrash,
  FaUniversity, FaMobile, FaPaypal
} from 'react-icons/fa';

const DUMMY_REQUESTS = [
  { id:'D-001', paymentType:'UPI', paymentAddress:'you@upi', amountRequested:5200, amountApproved:5200, status:'PAID', dateCreated:'2026-02-10T09:00:00', processedAt:'2026-02-11T11:00:00', transactionId:'UTR202602111100', adminNote:'Processed', remarks:'' },
  { id:'D-002', paymentType:'BANK', paymentAddress:'1234567890 / HDFC001', amountRequested:3100, amountApproved:3100, status:'PAID', dateCreated:'2026-02-18T14:00:00', processedAt:'2026-02-19T10:00:00', transactionId:'UTR202602191000', adminNote:'Done', remarks:'' },
  { id:'D-003', paymentType:'UPI', paymentAddress:'you@okaxis', amountRequested:8750, amountApproved:8750, status:'APPROVED', dateCreated:'2026-03-01T10:30:00', processedAt:'2026-03-01T16:00:00', transactionId:'', adminNote:'Ready to pay', remarks:'Q1 payout' },
  { id:'D-004', paymentType:'BANK', paymentAddress:'9876543210 / SBI001', amountRequested:15000, amountApproved:null, status:'PENDING', dateCreated:'2026-03-20T09:00:00', processedAt:null, transactionId:'', adminNote:'', remarks:'March settlement' },
  { id:'D-005', paymentType:'PAYTM', paymentAddress:'9988776655', amountRequested:2500, amountApproved:null, status:'REJECTED', dateCreated:'2026-03-10T12:00:00', processedAt:'2026-03-11T09:00:00', transactionId:'', adminNote:'Invalid address', remarks:'' },
  { id:'D-006', paymentType:'UPI', paymentAddress:'demo@upi', amountRequested:6300, amountApproved:null, status:'PENDING', dateCreated:'2026-03-25T11:00:00', processedAt:null, transactionId:'', adminNote:'', remarks:'Festival bonus' },
];

const DUMMY_ORDERS = [
  { id:'DO-101', email:'customer1@example.com', platform:'starial', finalTotal:1299, status:'DELIVERED', dateAdded:'2026-03-01T10:00:00' },
  { id:'DO-102', email:'customer2@example.com', platform:'amazon', finalTotal:849, status:'DELIVERED', dateAdded:'2026-03-05T14:00:00' },
  { id:'DO-103', email:'customer3@example.com', platform:'flipkart', finalTotal:3499, status:'PENDING', dateAdded:'2026-03-20T09:30:00' },
  { id:'DO-104', email:'customer4@example.com', platform:'starial', finalTotal:2150, status:'SHIPPED', dateAdded:'2026-03-22T16:00:00' },
  { id:'DO-105', email:'customer5@example.com', platform:'meesho', finalTotal:599, status:'CANCELLED', dateAdded:'2026-03-23T11:00:00' },
  { id:'DO-106', email:'customer6@example.com', platform:'starial', finalTotal:4200, status:'DELIVERED', dateAdded:'2026-03-25T10:00:00' },
];

const PAYMENT_TYPES = [
  { value: 'BANK',   label: 'Bank Transfer', icon: <FaUniversity /> },
  { value: 'UPI',    label: 'UPI ID',        icon: <FaMobile /> },
  { value: 'PAYTM',  label: 'Paytm',         icon: <FaMobile /> },
  { value: 'PAYPAL', label: 'PayPal',         icon: <FaPaypal /> },
];

const fmt = v => `₹${parseFloat(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Badge uses fixed status colors (independent of light/dark)
const Badge = ({ status }) => {
  const m = {
    PENDING:   { bg: '#FFB02022', cl: '#FFB020' },
    APPROVED:  { bg: '#00C8F522', cl: '#00C8F5' },
    PAID:      { bg: '#00E87A22', cl: '#00E87A' },
    REJECTED:  { bg: '#FF335522', cl: '#FF3355' },
    DELIVERED: { bg: '#00E87A22', cl: '#00E87A' },
    SHIPPED:   { bg: '#00D4B422', cl: '#00D4B4' },
    CANCELLED: { bg: '#FF335522', cl: '#FF3355' },
  };
  const s = m[status] || { bg: '#1A2535', cl: '#8BA4BE' };
  return (
    <span style={{ background: s.bg, color: s.cl, fontSize: 9, fontWeight: 700, fontFamily: 'monospace', padding: '2px 8px', borderRadius: 4, letterSpacing: '0.5px' }}>
      {status}
    </span>
  );
};

const StatCard = ({ icon, label, value, sub, accent, T }) => (
  <div style={{ background: T.s, border: `1px solid ${T.b}`, borderRadius: 12, padding: 16, position: 'relative', overflow: 'hidden', display: 'flex', alignItems: 'center', gap: 12 }}>
    <div style={{ background: `linear-gradient(90deg, transparent, ${accent}, transparent)`, height: 2, position: 'absolute', top: 0, left: 0, right: 0 }} />
    <div style={{ background: `${accent}18`, color: accent, padding: 10, borderRadius: 10, flexShrink: 0 }}>{icon}</div>
    <div>
      <p style={{ color: T.t3, fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1.5px', margin: '0 0 2px', fontFamily: 'monospace' }}>{label}</p>
      <p style={{ color: accent, fontSize: 20, fontWeight: 700, fontFamily: 'monospace', margin: 0 }}>{value}</p>
      {sub && <p style={{ color: T.t3, fontSize: 9, fontFamily: 'monospace', margin: '2px 0 0' }}>{sub}</p>}
    </div>
  </div>
);

const SellerPayments = ({ embedded }) => {
  const { isDark } = useTheme();
  const T = getTheme(isDark);

  const IS = {
    background: T.bg3, border: `1px solid ${T.b2}`, color: T.t,
    fontFamily: 'inherit', outline: 'none', width: '100%',
    padding: '8px 11px', borderRadius: 8, fontSize: 12,
  };

  const [summary, setSummary]           = useState({});
  const [realRequests, setRealRequests] = useState([]);
  const [realOrders, setRealOrders]     = useState([]);
  const [loading, setLoading]           = useState(true);
  const [showForm, setShowForm]         = useState(false);
  const [submitting, setSubmitting]     = useState(false);
  const [deletingId, setDeletingId]     = useState(null);
  const [activeTab, setActiveTab]       = useState('overview');
  const [showDummy, setShowDummy]       = useState(true);
  const [form, setForm] = useState({ paymentType: 'BANK', paymentAddress: '', amountRequested: '', remarks: '' });

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [sumRes, reqRes, ordRes] = await Promise.all([
        api.get('/seller/payments/summary'),
        api.get('/seller/payments/requests'),
        api.get('/seller/payments/orders'),
      ]);
      setSummary(sumRes.data);
      setRealRequests(reqRes.data);
      setRealOrders(ordRes.data);
    } catch {
      toast.error('Failed to load payment data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.paymentAddress.trim()) { toast.error('Payment address is required'); return; }
    if (!form.amountRequested || parseFloat(form.amountRequested) <= 0) { toast.error('Enter a valid amount'); return; }
    const available = parseFloat(summary.availableBalance || 0);
    if (parseFloat(form.amountRequested) > available) { toast.error(`Exceeds available balance (${fmt(available)})`); return; }
    setSubmitting(true);
    try {
      await api.post('/seller/payments/request', { ...form, amountRequested: parseFloat(form.amountRequested) });
      toast.success('Withdrawal request submitted!');
      setShowForm(false);
      setForm({ paymentType: 'BANK', paymentAddress: '', amountRequested: '', remarks: '' });
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Request failed');
    } finally {
      setSubmitting(false);
    }
  };

  const cancelRequest = async (id) => {
    if (!window.confirm('Cancel this withdrawal request?')) return;
    setDeletingId(id);
    try {
      await api.delete(`/seller/payments/requests/${id}`);
      toast.success('Request cancelled');
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Cancel failed');
    } finally {
      setDeletingId(null);
    }
  };

  const hasPending   = realRequests.some(r => r.status === 'PENDING');
  const allRequests  = showDummy ? [...DUMMY_REQUESTS, ...realRequests] : realRequests;
  const allOrders    = showDummy ? [...DUMMY_ORDERS,   ...realOrders]   : realOrders;

  if (loading) return (
    <div style={{ background: T.bg, height: 240, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <FaSpinner style={{ color: T.c, fontSize: 28, animation: 'spin 1s linear infinite' }} />
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  const wrapStyle = embedded ? {} : { background: T.bg, minHeight: '100vh', fontFamily: "'Space Grotesk', sans-serif", color: T.t };
  const ITABS = [{ key: 'overview', label: 'Overview' }, { key: 'history', label: 'History' }, { key: 'orders', label: 'Orders' }];

  return (
    <div style={wrapStyle}>
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 20 }}>

        {/* Header */}
        <div style={{ borderBottom: `1px solid ${T.b}`, paddingBottom: 14, display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div>
            <h1 style={{ color: T.t, letterSpacing: '-.5px', fontSize: 20, fontWeight: 700, margin: 0 }}>Payments & Earnings</h1>
            <p style={{ color: T.t3, fontFamily: 'monospace', fontSize: 9, margin: '2px 0 0' }}>revenue · withdrawals · settlements</p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {/* <button
              onClick={() => setShowDummy(v => !v)}
              style={{ background: showDummy ? `${T.a}22` : T.s, border: `1px solid ${showDummy ? T.a : T.b2}`, color: showDummy ? T.a : T.t2, fontSize: 10, fontWeight: 700, padding: '6px 12px', borderRadius: 8, cursor: 'pointer', fontFamily: 'monospace' }}
            >
              {showDummy ? '◉ Demo' : '◎ Demo'}
            </button> */}
            <button
              onClick={() => setShowForm(true)}
              disabled={hasPending}
              title={hasPending ? 'Pending request in progress' : ''}
              style={hasPending
                ? { background: T.s, border: `1px solid ${T.b}`, color: T.t3, cursor: 'not-allowed', padding: '8px 16px', borderRadius: 12, fontWeight: 700, fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }
                : { background: T.c, color: '#000', border: 'none', padding: '8px 16px', borderRadius: 12, fontWeight: 700, fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'inherit' }}
            >
              <FaPlus /> Request Withdrawal
            </button>
          </div>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
          <StatCard T={T} icon={<FaRupeeSign size={18} />} accent={T.g}  label="Total Revenue"     value={fmt(summary.totalRevenue)}      sub={`${summary.deliveredOrders || 0} delivered`} />
          <StatCard T={T} icon={<FaWallet size={18} />}    accent={T.c}  label="Available Balance"  value={fmt(summary.availableBalance)}  sub="Ready to withdraw" />
          <StatCard T={T} icon={<FaClock size={18} />}     accent={T.a}  label="Pending"            value={fmt(summary.pendingAmount)}     sub="Awaiting approval" />
          <StatCard T={T} icon={<FaCheckCircle size={18}/>}accent={T.tl} label="Total Paid"         value={fmt(summary.totalPaid)}         sub="All time" />
        </div>

        {/* Tabs */}
        <div style={{ background: T.bg2, border: `1px solid ${T.b}`, borderRadius: 12, padding: 4, display: 'flex', gap: 4, width: 'fit-content' }}>
          {ITABS.map(t => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key)}
              style={{
                background: activeTab === t.key ? T.c : 'transparent',
                color: activeTab === t.key ? '#000' : T.t3,
                padding: '8px 16px', borderRadius: 8, fontSize: 11, fontWeight: 700,
                border: 'none', cursor: 'pointer', fontFamily: 'inherit', transition: 'all .15s',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* OVERVIEW */}
        {activeTab === 'overview' && (
          <div style={{ background: T.s, border: `1px solid ${T.b}`, borderRadius: 12, overflow: 'hidden' }}>
            <div style={{ background: T.bg3, borderBottom: `1px solid ${T.b}`, padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ color: T.t, fontWeight: 700, fontSize: 13, margin: 0 }}>Withdrawal Requests</h2>
              <span style={{ color: T.t3, fontFamily: 'monospace', fontSize: 9 }}>{allRequests.length} records</span>
            </div>
            {allRequests.length === 0 ? (
              <div style={{ color: T.t3, padding: '56px 0', textAlign: 'center', fontSize: 13 }}>No requests yet</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: T.bg3, borderBottom: `1px solid ${T.b}` }}>
                      {['#', 'Method', 'Address', 'Requested', 'Status', 'Date', 'Action'].map(h => (
                        <th key={h} style={{ color: T.t3, padding: '7px 12px', textAlign: 'left', fontSize: 9, fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {allRequests.map((r, idx) => {
                      const isDummy = typeof r.id === 'string' && r.id.startsWith('D-');
                      return (
                        <tr key={r.id || idx} style={{ borderBottom: `1px solid ${T.b}`, opacity: isDummy ? 0.75 : 1, transition: 'background .1s' }}
                          onMouseEnter={e => e.currentTarget.style.background = T.bg3}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                          <td style={{ padding: '8px 12px', color: T.c, fontFamily: 'monospace', fontSize: 11, fontWeight: 700 }}>#{r.id}</td>
                          <td style={{ padding: '8px 12px' }}>
                            <span style={{ background: T.bg3, border: `1px solid ${T.b2}`, color: T.t2, padding: '2px 8px', borderRadius: 4, fontSize: 9, fontFamily: 'monospace' }}>{r.paymentType}</span>
                          </td>
                          <td style={{ padding: '8px 12px', fontSize: 10, fontFamily: 'monospace', color: T.t2, maxWidth: 130, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.paymentAddress}</td>
                          <td style={{ padding: '8px 12px', fontWeight: 700, color: T.t, fontFamily: 'monospace', fontSize: 11 }}>{fmt(r.amountRequested)}</td>
                          <td style={{ padding: '8px 12px' }}><Badge status={r.status} /></td>
                          <td style={{ padding: '8px 12px', fontSize: 10, color: T.t3, fontFamily: 'monospace' }}>
                            {r.dateCreated ? new Date(r.dateCreated).toLocaleDateString('en-IN') : '—'}
                          </td>
                          <td style={{ padding: '8px 12px' }}>
                            {!isDummy && r.status === 'PENDING' ? (
                              <button
                                onClick={() => cancelRequest(r.id)}
                                disabled={deletingId === r.id}
                                style={{ background: '#FF335522', border: `1px solid #FF3355`, color: '#FF3355', padding: '3px 10px', borderRadius: 4, fontSize: 10, cursor: 'pointer', fontFamily: 'inherit' }}
                              >
                                {deletingId === r.id ? <FaSpinner style={{ animation: 'spin 1s linear infinite' }} /> : 'Cancel'}
                              </button>
                            ) : (
                              <span style={{ color: T.t3, fontSize: 9, fontFamily: 'monospace' }}>{isDummy ? 'DEMO' : '—'}</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* HISTORY */}
        {activeTab === 'history' && (
          <div style={{ background: T.s, border: `1px solid ${T.b}`, borderRadius: 12, overflow: 'hidden' }}>
            <div style={{ background: T.bg3, borderBottom: `1px solid ${T.b}`, padding: '10px 14px' }}>
              <h2 style={{ color: T.t, fontWeight: 700, fontSize: 13, margin: 0 }}>Payment History</h2>
            </div>
            {allRequests.length === 0 ? (
              <div style={{ color: T.t3, padding: '56px 0', textAlign: 'center', fontSize: 13 }}>No history yet</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: T.bg3, borderBottom: `1px solid ${T.b}` }}>
                      {['#', 'Method', 'Requested', 'Approved', 'Status', 'UTR/TXN', 'Date'].map(h => (
                        <th key={h} style={{ color: T.t3, padding: '7px 12px', textAlign: 'left', fontSize: 9, fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {allRequests.map((r, idx) => {
                      const isDummy = typeof r.id === 'string' && r.id.startsWith('D-');
                      return (
                        <tr key={r.id || idx} style={{ borderBottom: `1px solid ${T.b}`, opacity: isDummy ? 0.75 : 1, transition: 'background .1s' }}
                          onMouseEnter={e => e.currentTarget.style.background = T.bg3}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                          <td style={{ padding: '8px 12px', color: T.c, fontFamily: 'monospace', fontSize: 11, fontWeight: 700 }}>#{r.id}</td>
                          <td style={{ padding: '8px 12px' }}>
                            <span style={{ background: T.bg3, border: `1px solid ${T.b2}`, color: T.t2, padding: '2px 8px', borderRadius: 4, fontSize: 9, fontFamily: 'monospace' }}>{r.paymentType}</span>
                          </td>
                          <td style={{ padding: '8px 12px', fontWeight: 700, color: T.t, fontFamily: 'monospace', fontSize: 11 }}>{fmt(r.amountRequested)}</td>
                          <td style={{ padding: '8px 12px', fontWeight: 700, color: T.g, fontFamily: 'monospace', fontSize: 11 }}>{r.amountApproved ? fmt(r.amountApproved) : '—'}</td>
                          <td style={{ padding: '8px 12px' }}><Badge status={r.status} /></td>
                          <td style={{ padding: '8px 12px', fontSize: 10, color: T.g, fontFamily: 'monospace' }}>{r.transactionId || '—'}</td>
                          <td style={{ padding: '8px 12px', fontSize: 10, color: T.t3, fontFamily: 'monospace' }}>
                            {r.processedAt ? new Date(r.processedAt).toLocaleDateString('en-IN') : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ORDERS */}
        {activeTab === 'orders' && (
          <div style={{ background: T.s, border: `1px solid ${T.b}`, borderRadius: 12, overflow: 'hidden' }}>
            <div style={{ background: T.bg3, borderBottom: `1px solid ${T.b}`, padding: '10px 14px' }}>
              <h2 style={{ color: T.t, fontWeight: 700, fontSize: 13, margin: 0 }}>Order Earnings</h2>
            </div>
            {allOrders.length === 0 ? (
              <div style={{ color: T.t3, padding: '56px 0', textAlign: 'center', fontSize: 13 }}>No orders yet</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: T.bg3, borderBottom: `1px solid ${T.b}` }}>
                      {['Order', 'Customer', 'Platform', 'Amount', 'Status', 'Date'].map(h => (
                        <th key={h} style={{ color: T.t3, padding: '7px 12px', textAlign: 'left', fontSize: 9, fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {allOrders.map((o, idx) => {
                      const isDummy = typeof o.id === 'string' && o.id.startsWith('DO-');
                      const pColor = { starial: T.c, amazon: T.a, flipkart: '#2874F0', meesho: T.p }[o.platform] || T.t2;
                      return (
                        <tr key={o.id || idx} style={{ borderBottom: `1px solid ${T.b}`, opacity: isDummy ? 0.75 : 1, transition: 'background .1s' }}
                          onMouseEnter={e => e.currentTarget.style.background = T.bg3}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                          <td style={{ padding: '8px 12px', color: T.c, fontFamily: 'monospace', fontSize: 11, fontWeight: 700 }}>#{o.id}</td>
                          <td style={{ padding: '8px 12px', fontSize: 11, color: T.t2, maxWidth: 130, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{o.email || '—'}</td>
                          <td style={{ padding: '8px 12px' }}>
                            <span style={{ background: `${pColor}18`, color: pColor, padding: '2px 8px', borderRadius: 4, fontSize: 9, fontFamily: 'monospace', fontWeight: 700 }}>
                              {(o.platform || 'starial').charAt(0).toUpperCase() + (o.platform || 'starial').slice(1)}
                            </span>
                          </td>
                          <td style={{ padding: '8px 12px', fontWeight: 700, color: o.status === 'DELIVERED' ? T.g : T.t, fontFamily: 'monospace', fontSize: 11 }}>{fmt(o.finalTotal)}</td>
                          <td style={{ padding: '8px 12px' }}><Badge status={o.status} /></td>
                          <td style={{ padding: '8px 12px', fontSize: 10, color: T.t3, fontFamily: 'monospace' }}>
                            {o.dateAdded ? new Date(o.dateAdded).toLocaleDateString('en-IN') : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Withdrawal Modal */}
      {showForm && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}>
          <div style={{ background: T.s, border: `1px solid ${T.b2}`, width: '100%', maxWidth: 440, borderRadius: 20, overflow: 'hidden' }}>
            <div style={{ background: T.bg3, borderBottom: `1px solid ${T.b}`, padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ color: T.c, fontWeight: 700, fontSize: 14, margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}><FaWallet /> Request Withdrawal</h2>
              <button onClick={() => setShowForm(false)} style={{ color: T.t3, background: 'none', border: 'none', cursor: 'pointer', fontSize: 18 }}>✕</button>
            </div>
            <form onSubmit={handleSubmit} style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ background: T.bg3, border: `1px solid ${T.b2}`, borderRadius: 12, padding: '12px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ color: T.t2, fontSize: 13 }}>Available Balance</span>
                <span style={{ color: T.c, fontFamily: 'monospace', fontSize: 18, fontWeight: 700 }}>{fmt(summary.availableBalance)}</span>
              </div>

              <div>
                <label style={{ color: T.t3, fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1.5px', display: 'block', marginBottom: 8 }}>Payment Method</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {PAYMENT_TYPES.map(pt => (
                    <button key={pt.value} type="button" onClick={() => setForm(p => ({ ...p, paymentType: pt.value }))}
                      style={form.paymentType === pt.value
                        ? { border: `2px solid ${T.c}`, background: `${T.c}11`, color: T.c, display: 'flex', alignItems: 'center', gap: 8, padding: '10px', borderRadius: 12, fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }
                        : { border: `1px solid ${T.b2}`, color: T.t2, background: T.s, display: 'flex', alignItems: 'center', gap: 8, padding: '10px', borderRadius: 12, fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                      {pt.icon}{pt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ color: T.t3, fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1.5px', display: 'block', marginBottom: 6 }}>
                  {form.paymentType === 'BANK' ? 'Account Number / IFSC' : form.paymentType === 'UPI' ? 'UPI ID' : form.paymentType === 'PAYTM' ? 'Paytm Number' : 'PayPal Email'}
                </label>
                <input style={IS} placeholder={form.paymentType === 'UPI' ? 'example@upi' : ''} value={form.paymentAddress} onChange={e => setForm(p => ({ ...p, paymentAddress: e.target.value }))} />
              </div>

              <div>
                <label style={{ color: T.t3, fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1.5px', display: 'block', marginBottom: 6 }}>Amount to Withdraw (₹)</label>
                <div style={{ position: 'relative' }}>
                  <span style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: T.t3, fontWeight: 700 }}>₹</span>
                  <input type="number" step="0.01" min="1" style={{ ...IS, paddingLeft: 26 }} placeholder="0.00" value={form.amountRequested} onChange={e => setForm(p => ({ ...p, amountRequested: e.target.value }))} />
                </div>
                <button type="button" onClick={() => setForm(p => ({ ...p, amountRequested: summary.availableBalance?.toString() || '' }))}
                  style={{ color: T.c, background: 'none', border: 'none', fontSize: 10, fontWeight: 700, cursor: 'pointer', fontFamily: 'monospace', marginTop: 4 }}>
                  Withdraw max ({fmt(summary.availableBalance)})
                </button>
              </div>

              <div>
                <label style={{ color: T.t3, fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1.5px', display: 'block', marginBottom: 6 }}>Remarks (Optional)</label>
                <textarea rows={2} style={{ ...IS, resize: 'none' }} placeholder="Any notes for admin…" value={form.remarks} onChange={e => setForm(p => ({ ...p, remarks: e.target.value }))} />
              </div>

              <div style={{ display: 'flex', gap: 12, paddingTop: 4 }}>
                <button type="button" onClick={() => setShowForm(false)} style={{ flex: 1, background: T.s, border: `1px solid ${T.b2}`, color: T.t2, fontWeight: 700, padding: '10px 0', borderRadius: 12, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
                <button type="submit" disabled={submitting} style={{ flex: 2, background: T.c, color: '#000', fontWeight: 700, padding: '10px 0', borderRadius: 12, fontSize: 13, border: 'none', cursor: submitting ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontFamily: 'inherit', opacity: submitting ? 0.6 : 1 }}>
                  {submitting ? <FaSpinner style={{ animation: 'spin 1s linear infinite' }} /> : <FaWallet />} Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
};

export default SellerPayments;