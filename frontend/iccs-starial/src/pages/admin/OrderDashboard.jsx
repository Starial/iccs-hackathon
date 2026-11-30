import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';
import Navbar from '../../components/Navbar';
import { toast } from 'react-toastify';
import {
  FaBox, FaCheckCircle, FaClock, FaTruck, FaTimesCircle,
  FaUndo, FaMoneyBillWave, FaSearch, FaFilter, FaEye,
  FaSpinner, FaTimes, FaSync
} from 'react-icons/fa';

/* ─── THEME ─────────────────────────────────────────────────────────────── */
const T = {
  bg:'#06080C', bg2:'#0A0F17', bg3:'#0E1520', s:'#141C28', s2:'#1A2535',
  b:'#1C2B3F', b2:'#243547', t:'#DDE6F0', t2:'#8BA4BE', t3:'#4D6680',
  c:'#00C8F5', g:'#00E87A', r:'#FF3355', a:'#FFB020', p:'#A855F7',
  tl:'#00D4B4', o:'#FF7030',
};

// ─── CONSTANTS & CONFIG ───────────────────────────────────────────────────────
const STATUSES = ['PENDING','CONFIRMED','PROCESSING','SHIPPED','DELIVERED','CANCELLED','RETURNED','REFUNDED'];

const STATUS_CFG = {
  PENDING:    { c: T.a,  icon: <FaClock /> },
  CONFIRMED:  { c: T.c,  icon: <FaCheckCircle /> },
  PROCESSING: { c: T.p,  icon: <FaBox /> },
  SHIPPED:    { c: T.tl, icon: <FaTruck /> },
  DELIVERED:  { c: T.g,  icon: <FaCheckCircle /> },
  CANCELLED:  { c: T.r,  icon: <FaTimesCircle /> },
  RETURNED:   { c: T.o,  icon: <FaUndo /> },
  REFUNDED:   { c: T.t3, icon: <FaMoneyBillWave /> },
};

const PLATFORM_CFG = {
  starial:  { c: '#7367F0', label: 'Starial', icon: 'S' },
  amazon:   { c: '#FF9900', label: 'Amazon', icon: 'a' },
  flipkart: { c: '#2874F0', label: 'Flipkart', icon: 'f' },
  meesho:   { c: '#F43397', label: 'Meesho', icon: 'm' },
};

// ─── SHARED UI COMPONENTS ─────────────────────────────────────────────────────
const StatusBadge = ({ status }) => {
  const cfg = STATUS_CFG[status] || { c: T.t3, icon: null };
  return (
    <span style={{ color: cfg.c, background: `${cfg.c}15`, border: `1px solid ${cfg.c}40`, padding: '3px 8px', borderRadius: 12, fontSize: 9, fontWeight: 700, fontFamily: 'monospace', display: 'inline-flex', alignItems: 'center', gap: 4, letterSpacing: '0.5px' }}>
      {cfg.icon} {status}
    </span>
  );
};

const PlatformBadge = ({ platform }) => {
  const cfg = PLATFORM_CFG[platform] || { c: T.t3, label: platform, icon: '?' };
  return (
    <span style={{ color: cfg.c, background: `${cfg.c}15`, border: `1px solid ${cfg.c}40`, padding: '3px 8px', borderRadius: 6, fontSize: 9, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4, letterSpacing: '0.5px' }}>
      <span style={{ fontFamily: 'monospace', fontWeight: 900 }}>{cfg.icon}</span> {cfg.label}
    </span>
  );
};

const StatCard = ({ icon, label, value, color, sub }) => (
  <div style={{ background: T.s, border: `1px solid ${T.b}`, borderRadius: 10, padding: 14, position: 'relative', overflow: 'hidden' }}>
    <div style={{ background: `linear-gradient(90deg,transparent,${color},transparent)`, height: '2px', top: 0, left: 0, right: 0, position: 'absolute' }} />
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
      <div style={{ padding: 8, borderRadius: 8, background: `${color}15`, color: color, fontSize: 16 }}>
        {icon}
      </div>
      <div>
        <p style={{ color: T.t3, fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: 6, fontFamily: 'monospace' }}>{label}</p>
        <p style={{ color: T.t, fontSize: 22, fontWeight: 700, fontFamily: 'monospace', lineHeight: 1 }}>{value ?? '—'}</p>
        {sub && <p style={{ color: T.t3, fontSize: 9, fontFamily: 'monospace', marginTop: 4 }}>{sub}</p>}
      </div>
    </div>
  </div>
);

// ─── ORDER DETAIL MODAL ───────────────────────────────────────────────────────
const OrderModal = ({ order, onClose, onStatusUpdate, isAdmin }) => {
  const [newStatus, setNewStatus]           = useState(order.status);
  const [newPaymentStatus, setNewPayStatus] = useState(order.paymentStatus || 'PENDING');
  const [saving, setSaving]                 = useState(false);

  const handleUpdate = async () => {
    setSaving(true);
    try {
      const endpoint = isAdmin
        ? `/admin/orders/${order.id}/status`
        : `/seller/orders/${order.id}/status`;
      await api.put(endpoint, { status: newStatus, paymentStatus: newPaymentStatus });
      toast.success('Order updated ✓');
      onStatusUpdate(order.id, newStatus, newPaymentStatus);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  const fmt = (v) => v ? `₹${parseFloat(v).toLocaleString('en-IN')}` : '—';

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(4px)' }}>
      <div style={{ background: T.s, border: `1px solid ${T.b2}`, borderRadius: 14, width: '100%', maxWidth: 700, maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 10px 40px rgba(0,0,0,0.5)' }}>
        
        {/* Header */}
        <div style={{ padding: '16px 20px', background: T.bg2, borderBottom: `1px solid ${T.b}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: T.t, display: 'flex', alignItems: 'center', gap: 8 }}>
              Order #{order.id}
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: 10, color: T.t3, fontFamily: 'monospace' }}>
              {order.dateAdded ? new Date(order.dateAdded).toLocaleString('en-IN') : '—'}
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <PlatformBadge platform={order.platform} />
            <StatusBadge status={order.status} />
            <button onClick={onClose} style={{ background: 'none', border: 'none', color: T.t3, cursor: 'pointer', fontSize: 16 }}><FaTimes /></button>
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: 20, overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 16 }}>
          
          {/* Info Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            <div style={{ background: T.bg3, border: `1px solid ${T.b}`, borderRadius: 10, padding: 16 }}>
              <p style={{ fontSize: 10, fontWeight: 700, color: T.t3, textTransform: 'uppercase', marginBottom: 12, letterSpacing: '1px' }}>Customer Details</p>
              <div style={{ fontSize: 12, color: T.t2, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div><span style={{ color: T.t3 }}>Email:</span> <span style={{ color: T.t }}>{order.email || '—'}</span></div>
                <div><span style={{ color: T.t3 }}>Mobile:</span> <span style={{ color: T.t }}>{order.mobile || '—'}</span></div>
                <div><span style={{ color: T.t3 }}>User ID:</span> <span style={{ color: T.t, fontFamily: 'monospace' }}>{order.userId || '—'}</span></div>
              </div>
            </div>
            <div style={{ background: T.bg3, border: `1px solid ${T.b}`, borderRadius: 10, padding: 16 }}>
              <p style={{ fontSize: 10, fontWeight: 700, color: T.t3, textTransform: 'uppercase', marginBottom: 12, letterSpacing: '1px' }}>Delivery Info</p>
              <div style={{ fontSize: 12, color: T.t2, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ color: T.t, lineHeight: 1.4 }}>{order.address || '—'}</div>
                {order.deliveryTime && <div><span style={{ color: T.t3 }}>Slot:</span> {order.deliveryTime}</div>}
                {order.deliveryDate && <div><span style={{ color: T.t3 }}>Date:</span> {order.deliveryDate}</div>}
                {order.otp && <div><span style={{ color: T.t3 }}>OTP:</span> <strong style={{ color: T.c, fontFamily: 'monospace' }}>{order.otp}</strong></div>}
              </div>
            </div>
          </div>

          {/* Order Items */}
          {order.items?.length > 0 && (
            <div>
              <p style={{ fontSize: 10, fontWeight: 700, color: T.t3, textTransform: 'uppercase', marginBottom: 8, letterSpacing: '1px' }}>Items ({order.items.length})</p>
              <div style={{ border: `1px solid ${T.b}`, borderRadius: 10, overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                  <thead style={{ background: T.bg3, borderBottom: `1px solid ${T.b}` }}>
                    <tr>
                      <th style={{ padding: '8px 12px', textAlign: 'left', color: T.t3, fontSize: 10, fontWeight: 700, textTransform: 'uppercase' }}>Product</th>
                      <th style={{ padding: '8px 12px', textAlign: 'right', color: T.t3, fontSize: 10, fontWeight: 700, textTransform: 'uppercase' }}>Price</th>
                      <th style={{ padding: '8px 12px', textAlign: 'right', color: T.t3, fontSize: 10, fontWeight: 700, textTransform: 'uppercase' }}>Qty</th>
                      <th style={{ padding: '8px 12px', textAlign: 'right', color: T.t3, fontSize: 10, fontWeight: 700, textTransform: 'uppercase' }}>Subtotal</th>
                      <th style={{ padding: '8px 12px', textAlign: 'center', color: T.t3, fontSize: 10, fontWeight: 700, textTransform: 'uppercase' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {order.items.map((item, i) => (
                      <tr key={i} style={{ borderBottom: i < order.items.length - 1 ? `1px solid ${T.b}` : 'none', background: T.s }}>
                        <td style={{ padding: '8px 12px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            {item.productImage && <img src={item.productImage} alt="" style={{ width: 32, height: 32, borderRadius: 6, objectFit: 'cover', border: `1px solid ${T.b2}` }} />}
                            <div>
                              <div style={{ color: T.t, fontWeight: 600 }}>{item.productName}</div>
                              <div style={{ color: T.t3, fontSize: 10, fontFamily: 'monospace' }}>{item.sku || '—'}</div>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: '8px 12px', textAlign: 'right', color: T.t2, fontFamily: 'monospace' }}>{fmt(item.unitPrice)}</td>
                        <td style={{ padding: '8px 12px', textAlign: 'right', color: T.t }}>{item.quantity}</td>
                        <td style={{ padding: '8px 12px', textAlign: 'right', color: T.t, fontWeight: 700, fontFamily: 'monospace' }}>{fmt(item.subtotal)}</td>
                        <td style={{ padding: '8px 12px', textAlign: 'center' }}><StatusBadge status={item.itemStatus} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Pricing & Tags */}
          <div style={{ background: T.bg3, border: `1px solid ${T.b}`, borderRadius: 10, padding: 16 }}>
            <p style={{ fontSize: 10, fontWeight: 700, color: T.t3, textTransform: 'uppercase', marginBottom: 12, letterSpacing: '1px' }}>Pricing & Tags</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
              {[
                ['Subtotal',        order.total],
                ['Delivery charge', order.deliveryCharge],
                ['Promo discount',  order.promoDiscount ? `-${order.promoDiscount}` : null],
                ['Coupon discount', order.discount      ? `-${order.discount}`      : null],
                ['Wallet applied',  order.walletBalance ? `-${order.walletBalance}` : null],
              ].filter(([, v]) => v).map(([label, value]) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', color: T.t2 }}>
                  <span>{label}</span>
                  <span style={{ fontFamily: 'monospace' }}>₹{parseFloat(String(value).replace('-', '')).toLocaleString('en-IN')}</span>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: `1px solid ${T.b}`, paddingTop: 8, marginTop: 4, fontWeight: 700, fontSize: 14, color: T.t }}>
                <span>Total Paid</span>
                <span style={{ color: T.c, fontFamily: 'monospace' }}>{fmt(order.finalTotal)}</span>
              </div>
            </div>

            <div style={{ marginTop: 16, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <span style={{ background: T.bg2, border: `1px solid ${T.b2}`, color: T.t, padding: '4px 8px', borderRadius: 6, fontSize: 10, fontWeight: 600 }}>💳 {order.paymentMethod || 'COD'}</span>
              <span style={{ padding: '4px 8px', borderRadius: 6, fontSize: 10, fontWeight: 700, fontFamily: 'monospace', ...(() => {
                if (order.paymentStatus === 'PAID') return { background: `${T.g}22`, color: T.g, border: `1px solid ${T.g}40` };
                if (order.paymentStatus === 'FAILED') return { background: `${T.r}22`, color: T.r, border: `1px solid ${T.r}40` };
                return { background: `${T.a}22`, color: T.a, border: `1px solid ${T.a}40` };
              })()}}>{order.paymentStatus || 'PENDING'}</span>
              
              {order.promoCode && <span style={{ background: `${T.p}22`, color: T.p, border: `1px solid ${T.p}40`, padding: '4px 8px', borderRadius: 6, fontSize: 10 }}>🏷 {order.promoCode}</span>}
              {order.couponCode && <span style={{ background: `${T.c}22`, color: T.c, border: `1px solid ${T.c}40`, padding: '4px 8px', borderRadius: 6, fontSize: 10 }}>🎟 {order.couponCode}</span>}
              {order.isPosOrder === 1 && <span style={{ background: T.t, color: '#000', padding: '4px 8px', borderRadius: 6, fontSize: 10, fontWeight: 700 }}>POS</span>}
              {order.isShiprocketOrder === 1 && <span style={{ background: `${T.o}22`, color: T.o, border: `1px solid ${T.o}40`, padding: '4px 8px', borderRadius: 6, fontSize: 10 }}>🚀 Shiprocket</span>}
            </div>
          </div>

          {order.notes && (
             <div style={{ background: `${T.a}15`, border: `1px dashed ${T.a}50`, borderRadius: 10, padding: 12, fontSize: 12, color: T.a }}>
               <strong>Note:</strong> {order.notes}
             </div>
          )}

          {/* Status Updates */}
          <div style={{ background: T.bg2, border: `1px solid ${T.b}`, borderRadius: 10, padding: 16 }}>
             <p style={{ fontSize: 10, fontWeight: 700, color: T.t3, textTransform: 'uppercase', marginBottom: 12, letterSpacing: '1px' }}>Update Status</p>
             <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11, color: T.t2, marginBottom: 6 }}>Order Status</label>
                  <select className="od-select" value={newStatus} onChange={e => setNewStatus(e.target.value)}>
                    {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                {isAdmin && (
                  <div>
                    <label style={{ display: 'block', fontSize: 11, color: T.t2, marginBottom: 6 }}>Payment Status</label>
                    <select className="od-select" value={newPaymentStatus} onChange={e => setNewPayStatus(e.target.value)}>
                      {['PENDING','PAID','FAILED','REFUNDED'].map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                )}
             </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ padding: '16px 20px', background: T.bg2, borderTop: `1px solid ${T.b}`, display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
          <button onClick={onClose} style={{ background: 'transparent', border: `1px solid ${T.b2}`, color: T.t2, padding: '8px 16px', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
            Cancel
          </button>
          <button onClick={handleUpdate} disabled={saving} style={{ background: T.c, border: 'none', color: '#000', padding: '8px 20px', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'inherit' }}>
            {saving ? <FaSpinner className="fa-spin" /> : <FaCheckCircle />} Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════
const OrderDashboard = ({ isAdmin = true }) => {
  const navigate = useNavigate();
  const { user }  = useAuth();
  const [orders, setOrders]           = useState([]);
  const [stats, setStats]             = useState({});
  const [loading, setLoading]         = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [search, setSearch]           = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [platformFilter, setPlatformFilter] = useState('ALL');
  const [selectedOrder, setSelectedOrder] = useState(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const endpoint = isAdmin ? '/admin/orders' : '/seller/orders';
      const params = {};
      if (statusFilter !== 'ALL')   params.status   = statusFilter;
      if (platformFilter !== 'ALL') params.platform  = platformFilter;
      const { data } = await api.get(endpoint, { params });
      setOrders(data);
    } catch { toast.error('Failed to load orders'); }
    finally  { setLoading(false); }
  }, [isAdmin, statusFilter, platformFilter]);

  const fetchStats = useCallback(async () => {
    if (!isAdmin) return;
    setStatsLoading(true);
    try {
      const { data } = await api.get('/admin/orders/stats');
      setStats(data);
    } catch { console.warn('Stats failed'); }
    finally  { setStatsLoading(false); }
  }, [isAdmin]);

  useEffect(() => {
    fetchOrders();
    fetchStats();
  }, [fetchOrders, fetchStats]);

  const handleSearch = async () => {
    if (!search.trim()) { fetchOrders(); return; }
    setLoading(true);
    try {
      const { data } = await api.get('/admin/orders/search', { params: { q: search } });
      setOrders(data);
    } catch { toast.error('Search failed'); }
    finally  { setLoading(false); }
  };

  const handleStatusUpdate = (orderId, newStatus, newPayStatus) => {
    setOrders(prev => prev.map(o =>
      o.id === orderId
        ? { ...o, status: newStatus, paymentStatus: newPayStatus || o.paymentStatus }
        : o
    ));
  };

  const displayed = orders.filter(o => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (o.email?.toLowerCase().includes(q))
        || (o.mobile?.includes(q))
        || (String(o.id).includes(q))
        || (o.couponCode?.toLowerCase().includes(q));
  });

  const fmt    = (v) => v ? `₹${parseFloat(v).toLocaleString('en-IN')}` : '—';
  const fmtNum = (v) => v != null ? Number(v).toLocaleString('en-IN') : '—';

  const authRoleOk = isAdmin
    ? (user?.role === 'ADMIN')
    : (user?.role === 'SELLER' || user?.role === 'ADMIN');

  if (!user) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: T.bg, color: T.t, fontFamily: "'Space Grotesk', sans-serif" }}>
        <div style={{ textAlign: 'center' }}>
          <p style={{ color: T.t3, marginBottom: 16 }}>Please log in to view orders.</p>
          <button onClick={() => navigate('/login')} style={{ background: T.c, color: '#000', border: 'none', padding: '10px 20px', borderRadius: 8, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>Login</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ background: T.bg, minHeight: '100vh', fontFamily: "'Space Grotesk', sans-serif", color: T.t }}>
      <style>{`
        .od-input { background: ${T.bg2}; border: 1px solid ${T.b2}; color: ${T.t}; border-radius: 8px; padding: 8px 14px 8px 36px; font-size: 12px; outline: none; transition: all 0.2s; font-family: inherit; width: 240px; }
        .od-input:focus { border-color: ${T.c}; box-shadow: 0 0 0 3px ${T.c}15; }
        .od-input::placeholder { color: ${T.t3}; }
        .od-select { background: ${T.bg2}; border: 1px solid ${T.b2}; color: ${T.t}; border-radius: 8px; padding: 8px 12px; font-size: 12px; outline: none; transition: all 0.2s; font-family: inherit; }
        .od-select:focus { border-color: ${T.c}; box-shadow: 0 0 0 3px ${T.c}15; }
        .od-tr { border-bottom: 1px solid ${T.b}; transition: background 0.1s; }
        .od-tr:hover { background: ${T.bg3}; }
        .od-th { color: ${T.t3}; padding: 12px 16px; text-align: left; font-size: 10px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; border-bottom: 1px solid ${T.b}; background: ${T.bg3}; }
        .od-td { padding: 12px 16px; font-size: 12px; }
        ::-webkit-scrollbar { width: 4px; height: 4px; }
        ::-webkit-scrollbar-thumb { background: ${T.b2}; border-radius: 4px; }
      `}</style>
      
      <Navbar />
      
      <div style={{ paddingTop: 80, paddingBottom: 40, paddingLeft: 20, paddingRight: 20, maxWidth: 1400, margin: '0 auto' }}>
        
        {/* Header */}
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: T.t }}>
              {isAdmin ? 'Order Management' : 'My Orders'}
            </h1>
            <p style={{ margin: '4px 0 0', fontSize: 12, color: T.t3, fontFamily: 'monospace' }}>{orders.length} orders loaded</p>
          </div>
          <button onClick={() => { fetchOrders(); fetchStats(); }}
            style={{ display: 'flex', alignItems: 'center', gap: 8, background: T.bg3, border: `1px solid ${T.b2}`, color: T.t, padding: '8px 16px', borderRadius: 8, cursor: 'pointer', fontSize: 12, fontWeight: 600, fontFamily: 'inherit' }}>
            <FaSync /> Refresh
          </button>
        </div>

        {/* Stats Row */}
        {isAdmin && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
            <StatCard icon={<FaBox />}         label="Total Orders"   value={fmtNum(stats.totalOrders)}     color={T.c} />
            <StatCard icon={<FaClock />}       label="Pending"        value={fmtNum(stats.pendingOrders)}   color={T.a} sub="Needs action" />
            <StatCard icon={<FaTruck />}       label="Shipped"        value={fmtNum(stats.shippedOrders)}   color={T.tl} />
            <StatCard icon={<FaCheckCircle />} label="Delivered"      value={fmtNum(stats.deliveredOrders)} color={T.g} />
            <StatCard icon={<FaMoneyBillWave />} label="Revenue (MTD)" value={fmt(stats.revenueMonthly)}  color={T.p} />
          </div>
        )}

        {/* Main Table Card */}
        <div style={{ background: T.s, border: `1px solid ${T.b}`, borderRadius: 12, overflow: 'hidden' }}>
          
          {/* Toolbar */}
          <div style={{ padding: 16, borderBottom: `1px solid ${T.b}`, display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center', justifyContent: 'space-between', background: T.bg2 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ position: 'relative' }}>
                <FaSearch style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: T.t3, fontSize: 12 }} />
                <input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSearch()}
                  placeholder="Search email, ID, or coupon..." className="od-input" />
              </div>
              <button onClick={handleSearch} style={{ background: T.c, color: '#000', border: 'none', padding: '8px 16px', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
                Search
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <FaFilter style={{ color: T.t3, fontSize: 12 }} />
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="od-select">
                <option value="ALL">All Statuses</option>
                {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <select value={platformFilter} onChange={e => setPlatformFilter(e.target.value)} className="od-select">
                <option value="ALL">All Platforms</option>
                {Object.entries(PLATFORM_CFG).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Table Area */}
          {loading ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0', color: T.c, fontSize: 24 }}>
              <FaSpinner className="fa-spin" />
            </div>
          ) : displayed.length === 0 ? (
            <div style={{ padding: '60px 0', textAlign: 'center', color: T.t3 }}>
              <FaBox style={{ fontSize: 40, opacity: 0.3, marginBottom: 16 }} />
              <p style={{ fontSize: 14, fontWeight: 600 }}>No orders found</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th className="od-th">Order</th>
                    <th className="od-th">Customer</th>
                    <th className="od-th">Items</th>
                    <th className="od-th" style={{ textAlign: 'right' }}>Total</th>
                    <th className="od-th" style={{ textAlign: 'center' }}>Payment</th>
                    <th className="od-th" style={{ textAlign: 'center' }}>Platform</th>
                    <th className="od-th" style={{ textAlign: 'center' }}>Status</th>
                    <th className="od-th">Date</th>
                    <th className="od-th" style={{ textAlign: 'center' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {displayed.map(order => (
                    <tr key={order.id} className="od-tr">
                      <td className="od-td">
                        <div style={{ color: T.c, fontFamily: 'monospace', fontWeight: 700, fontSize: 13 }}>#{order.id}</div>
                        <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                          {order.isPosOrder === 1 && <span style={{ background: T.t, color: '#000', padding: '2px 4px', borderRadius: 4, fontSize: 9, fontWeight: 700 }}>POS</span>}
                          {order.isShiprocketOrder === 1 && <span style={{ background: `${T.o}22`, color: T.o, padding: '2px 4px', borderRadius: 4, fontSize: 9, fontWeight: 700 }}>SR</span>}
                        </div>
                      </td>
                      <td className="od-td">
                        <div style={{ color: T.t, fontWeight: 600, maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{order.email || '—'}</div>
                        <div style={{ color: T.t3, fontSize: 10, marginTop: 2 }}>{order.mobile || '—'}</div>
                      </td>
                      <td className="od-td">
                        <div style={{ color: T.t2 }}>{order.items?.length || 0} item{(order.items?.length || 0) !== 1 ? 's' : ''}</div>
                        {order.items?.[0] && (
                          <div style={{ color: T.t3, fontSize: 10, maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 2 }}>
                            {order.items[0].productName} {order.items.length > 1 ? `+${order.items.length - 1}` : ''}
                          </div>
                        )}
                      </td>
                      <td className="od-td" style={{ textAlign: 'right' }}>
                        <div style={{ color: T.t, fontWeight: 700, fontFamily: 'monospace', fontSize: 13 }}>{fmt(order.finalTotal)}</div>
                        <div style={{ color: T.t3, fontSize: 10, marginTop: 2 }}>{order.paymentMethod || 'COD'}</div>
                      </td>
                      <td className="od-td" style={{ textAlign: 'center' }}>
                        <span style={{ padding: '3px 8px', borderRadius: 6, fontSize: 9, fontWeight: 700, fontFamily: 'monospace', ...(() => {
                          if (order.paymentStatus === 'PAID') return { background: `${T.g}22`, color: T.g, border: `1px solid ${T.g}40` };
                          if (order.paymentStatus === 'FAILED') return { background: `${T.r}22`, color: T.r, border: `1px solid ${T.r}40` };
                          return { background: `${T.a}22`, color: T.a, border: `1px solid ${T.a}40` };
                        })()}}>{order.paymentStatus || 'PENDING'}</span>
                      </td>
                      <td className="od-td" style={{ textAlign: 'center' }}>
                        <PlatformBadge platform={order.platform} />
                      </td>
                      <td className="od-td" style={{ textAlign: 'center' }}>
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="od-td">
                        <div style={{ color: T.t2 }}>{order.dateAdded ? new Date(order.dateAdded).toLocaleDateString('en-IN') : '—'}</div>
                        <div style={{ color: T.t3, fontSize: 10, marginTop: 2, fontFamily: 'monospace' }}>
                          {order.dateAdded ? new Date(order.dateAdded).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : ''}
                        </div>
                      </td>
                      <td className="od-td" style={{ textAlign: 'center' }}>
                        <button onClick={() => setSelectedOrder(order)} style={{ background: 'transparent', border: 'none', color: T.c, padding: 6, cursor: 'pointer', borderRadius: 6 }} onMouseEnter={e=>e.currentTarget.style.background=`${T.c}15`} onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                          <FaEye size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {selectedOrder && (
        <OrderModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onStatusUpdate={handleStatusUpdate}
          isAdmin={isAdmin}
        />
      )}
    </div>
  );
};

export default OrderDashboard;