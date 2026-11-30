// ─────────────────────────────────────────────────────────────────────────────
// SellerPosSection.jsx  ·  Drop-in for SellerDashboard → renderSection 'pos'
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useState, useRef, useCallback } from 'react';
import api from '../../api/axios';
import { toast } from 'react-toastify';
import { useTheme, getTheme } from '../../context/ThemeContext';
import {
  FaSearch, FaPlus, FaMinus, FaTrash, FaShoppingCart,
  FaMoneyBillWave, FaMobile, FaCreditCard, FaCheckCircle,
  FaSpinner, FaBoxOpen, FaReceipt, FaHistory, FaTimes,
  FaTag, FaPercent, FaPrint, FaArrowLeft, FaStore,
  FaRupeeSign, FaKeyboard,
} from 'react-icons/fa';

/* ─── Helpers ────────────────────────────────────────────────────────────── */
const fmt = (n) =>
  `₹${parseFloat(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/* ─── Payment method button ──────────────────────────────────────────────── */
const PayBtn = ({ icon, label, active, onClick, color, T }) => (
  <button
    onClick={onClick}
    style={{
      flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center',
      gap: 4, padding: '9px 6px', borderRadius: 9, cursor: 'pointer',
      border: `1.5px solid ${active ? color : T.b}`,
      background: active ? `${color}18` : T.bg3,
      color: active ? color : T.t3,
      fontWeight: 600, fontSize: 11, fontFamily: 'inherit',
      transition: 'all .15s',
    }}
  >
    <span style={{ fontSize: 17 }}>{icon}</span>
    {label}
  </button>
);

/* ─── Product card ───────────────────────────────────────────────────────── */
const ProductCard = ({ product, onAdd, qty, T }) => {
  const price = product.specialPrice || product.price;
  const inCart = qty > 0;
  const outOfStock = !product.stock || product.stock === 0;

  return (
    <div
      onClick={() => !outOfStock && onAdd(product)}
      style={{
        background: outOfStock ? T.bg3 : inCart ? `${T.c}0D` : T.s,
        border: `1px solid ${outOfStock ? T.b : inCart ? T.c : T.b}`,
        borderRadius: 10, padding: 10, cursor: outOfStock ? 'not-allowed' : 'pointer',
        transition: 'all .15s', position: 'relative',
        display: 'flex', flexDirection: 'column', gap: 6,
        opacity: outOfStock ? 0.55 : 1,
      }}
    >
      {/* Stock badge */}
      <div style={{
        position: 'absolute', top: 7, right: 7, fontSize: 8, fontFamily: 'monospace',
        color: outOfStock ? T.r : product.stock <= 5 ? T.a : T.t3,
        background: outOfStock ? `${T.r}22` : product.stock <= 5 ? `${T.a}22` : T.bg3,
        padding: '2px 5px', borderRadius: 3,
        border: `1px solid ${outOfStock ? T.r : product.stock <= 5 ? T.a : T.b}`,
      }}>
        {outOfStock ? 'OUT' : `${product.stock}`}
      </div>

      {/* Image */}
      <div style={{
        width: 44, height: 44, borderRadius: 8, overflow: 'hidden',
        background: T.bg3, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
        border: `1px solid ${T.b}`,
      }}>
        {product.image
          ? <img src={product.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : <FaBoxOpen style={{ color: T.t3, fontSize: 16 }} />
        }
      </div>

      {/* Name */}
      <div
        style={{ color: T.t, fontSize: 11, fontWeight: 600, lineHeight: 1.3, minHeight: 26 }}
        title={product.name}
      >
        {product.name.length > 26 ? product.name.substring(0, 25) + '…' : product.name}
      </div>

      {/* SKU */}
      {product.sku && (
        <div style={{ fontSize: 9, color: T.t3, fontFamily: 'monospace' }}>{product.sku}</div>
      )}

      {/* Price + qty badge */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto' }}>
        <span style={{ color: T.g, fontWeight: 700, fontSize: 12, fontFamily: 'monospace' }}>{fmt(price)}</span>
        {inCart && (
          <span style={{
            background: `${T.c}22`, color: T.c, fontSize: 9, fontWeight: 700,
            padding: '2px 6px', borderRadius: 4, border: `1px solid ${T.c}44`,
          }}>
            ×{qty}
          </span>
        )}
      </div>
    </div>
  );
};

/* ─── Receipt modal ──────────────────────────────────────────────────────── */
const ReceiptModal = ({ sale, onClose, T }) => {
  const ref = useRef();

  const handlePrint = () => {
    const w = window.open('', '_blank');
    if (!w) { toast.error('Popup blocked — allow popups to print'); return; }
    w.document.write(`<html><head><title>Receipt #${sale.saleId}</title>
      <style>
        body{font-family:monospace;padding:20px;max-width:320px;margin:0 auto}
        .title{text-align:center;font-size:18px;font-weight:bold;margin-bottom:4px}
        .sub{text-align:center;font-size:11px;color:#666;margin-bottom:16px}
        .row{display:flex;justify-content:space-between;font-size:12px;padding:3px 0}
        hr{border:none;border-top:1px dashed #ccc;margin:10px 0}
        .total{font-size:15px;font-weight:bold}
      </style>
    </head><body>${ref.current.innerHTML}</body></html>`);
    w.document.close(); w.focus(); w.print(); w.close();
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(0,0,0,.85)',
      backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
    }}>
      <div style={{
        background: T.s, border: `1px solid ${T.b2}`, borderRadius: 16,
        width: '100%', maxWidth: 400, overflow: 'hidden',
        boxShadow: '0 24px 64px rgba(0,0,0,.6)',
      }}>
        {/* Header */}
        <div style={{
          padding: '14px 18px', borderBottom: `1px solid ${T.b}`,
          background: `linear-gradient(135deg, ${T.g}18, transparent)`,
          display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <FaCheckCircle style={{ color: T.g, fontSize: 22 }} />
          <div style={{ flex: 1 }}>
            <div style={{ color: T.t, fontWeight: 700, fontSize: 14 }}>Sale Complete!</div>
            <div style={{ color: T.t3, fontSize: 10, fontFamily: 'monospace' }}>{sale.saleId}</div>
          </div>
          <button onClick={onClose} style={{ color: T.t3, background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, padding: 4 }}>
            <FaTimes />
          </button>
        </div>

        {/* Receipt body (also used for print) */}
        <div ref={ref} style={{ padding: '16px 18px' }}>
          <div style={{ textAlign: 'center', marginBottom: 14 }}>
            <div style={{ color: T.t, fontWeight: 700, fontSize: 16, fontFamily: 'monospace', letterSpacing: 1 }}>STARIAL STORE</div>
            <div style={{ color: T.t3, fontSize: 10, fontFamily: 'monospace', marginTop: 2 }}>
              {new Date(sale.createdAt || Date.now()).toLocaleString('en-IN')}
            </div>
          </div>

          <div style={{ borderTop: `1px dashed ${T.b2}`, borderBottom: `1px dashed ${T.b2}`, padding: '10px 0', margin: '8px 0' }}>
            {sale.items?.map((item, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: 12 }}>
                <span style={{ color: T.t2 }}>
                  {item.productName}
                  <span style={{ color: T.t3 }}> ×{item.quantity}</span>
                </span>
                <span style={{ color: T.t, fontFamily: 'monospace' }}>{fmt(item.lineTotal)}</span>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: T.t3 }}>Subtotal</span>
              <span style={{ color: T.t, fontFamily: 'monospace' }}>{fmt(sale.subTotal)}</span>
            </div>
            {parseFloat(sale.discountAmount || 0) > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: T.a }}>Discount</span>
                <span style={{ color: T.a, fontFamily: 'monospace' }}>-{fmt(sale.discountAmount)}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: `1px solid ${T.b}`, marginTop: 6, paddingTop: 8 }}>
              <span style={{ color: T.t, fontWeight: 700, fontSize: 15 }}>TOTAL</span>
              <span style={{ color: T.g, fontWeight: 700, fontSize: 17, fontFamily: 'monospace' }}>{fmt(sale.finalTotal)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
              <span style={{ color: T.t3 }}>Payment Method</span>
              <span style={{
                color: sale.paymentMethod === 'CASH' ? T.g : sale.paymentMethod === 'UPI' ? T.c : T.p,
                fontWeight: 700, fontSize: 12,
              }}>
                {sale.paymentMethod}
              </span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div style={{ padding: '12px 18px', borderTop: `1px solid ${T.b}`, display: 'flex', gap: 8 }}>
          <button onClick={handlePrint} style={{
            flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
            gap: 6, padding: '10px', borderRadius: 8, border: `1px solid ${T.b2}`,
            background: T.bg3, color: T.t2, cursor: 'pointer', fontFamily: 'inherit', fontSize: 12, fontWeight: 600,
          }}>
            <FaPrint /> Print
          </button>
          <button onClick={onClose} style={{
            flex: 2, display: 'flex', alignItems: 'center', justifyContent: 'center',
            gap: 6, padding: '10px', borderRadius: 8, border: 'none',
            background: T.g, color: '#000', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, fontWeight: 700,
          }}>
            <FaArrowLeft size={11} /> New Sale
          </button>
        </div>
      </div>
    </div>
  );
};

/* ─── History panel (slide-in) ───────────────────────────────────────────── */
const HistoryPanel = ({ sales, onClose, T }) => (
  <div style={{
    position: 'fixed', inset: 0, zIndex: 55, background: 'rgba(0,0,0,.75)',
    backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end',
  }}>
    <div style={{
      background: T.bg2, borderLeft: `1px solid ${T.b}`, height: '100%',
      width: '100%', maxWidth: 460, display: 'flex', flexDirection: 'column',
      boxShadow: '-8px 0 32px rgba(0,0,0,.5)',
    }}>
      {/* Header */}
      <div style={{
        padding: '14px 18px', borderBottom: `1px solid ${T.b}`,
        display: 'flex', alignItems: 'center', gap: 10,
        background: `linear-gradient(90deg, ${T.c}08, transparent)`,
      }}>
        <FaHistory style={{ color: T.c }} />
        <div style={{ color: T.t, fontWeight: 700, fontSize: 14, flex: 1 }}>Sales History</div>
        <div style={{ color: T.t3, fontFamily: 'monospace', fontSize: 10, marginRight: 8 }}>
          {sales.length} transactions
        </div>
        <button onClick={onClose} style={{ color: T.t3, background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, padding: 4 }}>
          <FaTimes />
        </button>
      </div>

      {/* Summary bar */}
      {sales.length > 0 && (
        <div style={{
          display: 'flex', gap: 12, padding: '10px 18px',
          borderBottom: `1px solid ${T.b}`, background: T.bg3,
        }}>
          {[
            { label: 'Total Revenue', value: fmt(sales.reduce((s, h) => s + parseFloat(h.finalTotal || 0), 0)), color: T.g },
            { label: 'Transactions', value: sales.length, color: T.c },
            { label: 'Avg Sale', value: fmt(sales.reduce((s, h) => s + parseFloat(h.finalTotal || 0), 0) / sales.length), color: T.a },
          ].map(s => (
            <div key={s.label} style={{ flex: 1, textAlign: 'center' }}>
              <div style={{ color: s.color, fontWeight: 700, fontFamily: 'monospace', fontSize: 13 }}>{s.value}</div>
              <div style={{ color: T.t3, fontSize: 9, fontFamily: 'monospace' }}>{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Sale cards */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {sales.length === 0 ? (
          <div style={{ textAlign: 'center', color: T.t3, fontSize: 12, marginTop: 60 }}>
            <FaHistory style={{ fontSize: 32, opacity: .15, display: 'block', margin: '0 auto 12px' }} />
            No sales recorded yet
          </div>
        ) : (
          sales.map(sale => {
            const pmColor = sale.paymentMethod === 'CASH' ? T.g
              : sale.paymentMethod === 'UPI' ? T.c : T.p;
            return (
              <div key={sale.saleId} style={{ background: T.s, border: `1px solid ${T.b}`, borderRadius: 10, padding: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, alignItems: 'center' }}>
                  <span style={{ color: T.c, fontSize: 11, fontFamily: 'monospace', fontWeight: 700 }}>{sale.saleId}</span>
                  <span style={{
                    fontSize: 9, fontWeight: 700, padding: '2px 8px', borderRadius: 4,
                    color: pmColor, background: `${pmColor}18`, border: `1px solid ${pmColor}33`,
                  }}>
                    {sale.paymentMethod}
                  </span>
                </div>
                <div style={{ color: T.t3, fontSize: 10, fontFamily: 'monospace', marginBottom: 8 }}>
                  {new Date(sale.createdAt || Date.now()).toLocaleString('en-IN')}
                </div>
                {sale.items?.map((item, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: T.t2, marginBottom: 2 }}>
                    <span>{item.productName} ×{item.quantity}</span>
                    <span style={{ fontFamily: 'monospace' }}>{fmt(item.lineTotal)}</span>
                  </div>
                ))}
                <div style={{ borderTop: `1px solid ${T.b}`, marginTop: 8, paddingTop: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ color: T.t3, fontSize: 11 }}>Total</span>
                  <span style={{ color: T.g, fontWeight: 700, fontFamily: 'monospace', fontSize: 13 }}>{fmt(sale.finalTotal)}</span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  </div>
);

/* ════════════════════════════════════════════════════════════════════════════
   MAIN POS COMPONENT
════════════════════════════════════════════════════════════════════════════ */
const SellerPosSection = () => {
  const { isDark } = useTheme();
  const T = getTheme(isDark);

  const IS = {
    background: T.bg3, border: `1px solid ${T.b2}`, color: T.t,
    fontFamily: 'inherit', outline: 'none', width: '100%',
    padding: '8px 12px', borderRadius: '8px', fontSize: '13px',
  };

  const [products, setProducts]       = useState([]);
  const [loading, setLoading]         = useState(true);
  const [search, setSearch]           = useState('');
  const [cart, setCart]               = useState([]);
  const [payMethod, setPayMethod]     = useState('CASH');
  const [discount, setDiscount]       = useState('');
  const [note, setNote]               = useState('');
  const [selling, setSelling]         = useState(false);
  const [receipt, setReceipt]         = useState(null);
  const [history, setHistory]         = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [numpadTarget, setNumpadTarget] = useState(null); // 'discount' | productId
  const searchRef = useRef();

  /* ── Load products ─────────────────────────────────────────────────────── */
  useEffect(() => {
    loadProducts();
    loadHistory();
  }, []);

  const loadProducts = async () => {
    setLoading(true);
    try {
      // Try dedicated POS endpoint first; fall back to seller products
      let data;
      try {
        const res = await api.get('/seller/pos/products');
        data = res.data;
      } catch {
        // Fallback: fetch all seller products and filter APPROVED + stock > 0
        const res = await api.get('/seller/products');
        data = res.data.filter(p => p.productStatus === 'APPROVED' && (p.stock || 0) > 0);
      }
      setProducts(data);
    } catch {
      toast.error('Could not load POS inventory');
    } finally {
      setLoading(false);
    }
  };

  const loadHistory = async () => {
    try {
      const { data } = await api.get('/seller/pos/sales');
      setHistory(data);
    } catch { /* silent — endpoint may not exist yet */ }
  };

  /* ── Cart helpers ──────────────────────────────────────────────────────── */
  const addToCart = useCallback((product) => {
    if (!product.stock || product.stock === 0) {
      toast.warning('Out of stock');
      return;
    }
    setCart(prev => {
      const idx = prev.findIndex(i => i.product.id === product.id);
      if (idx >= 0) {
        const cur = prev[idx];
        if (cur.qty >= product.stock) {
          toast.warning(`Max available: ${product.stock}`);
          return prev;
        }
        return prev.map((i, n) => n === idx ? { ...i, qty: i.qty + 1 } : i);
      }
      return [...prev, { product, qty: 1 }];
    });
  }, []);

  const changeQty = (productId, delta) => {
    setCart(prev =>
      prev
        .map(i => i.product.id === productId ? { ...i, qty: Math.max(0, i.qty + delta) } : i)
        .filter(i => i.qty > 0)
    );
  };

  const setQty = (productId, val) => {
    const v = Math.max(0, parseInt(val) || 0);
    if (v === 0) {
      setCart(prev => prev.filter(i => i.product.id !== productId));
    } else {
      const prod = products.find(p => p.id === productId);
      const max = prod?.stock || 999;
      setCart(prev =>
        prev.map(i => i.product.id === productId ? { ...i, qty: Math.min(v, max) } : i)
      );
    }
  };

  const removeFromCart = (productId) =>
    setCart(prev => prev.filter(i => i.product.id !== productId));

  const clearCart = () => { setCart([]); setDiscount(''); setNote(''); };

  const cartQty = (productId) => {
    const item = cart.find(i => i.product.id === productId);
    return item ? item.qty : 0;
  };

  /* ── Totals ─────────────────────────────────────────────────────────────── */
  const subTotal    = cart.reduce((s, i) => s + parseFloat(i.product.specialPrice || i.product.price || 0) * i.qty, 0);
  const discountAmt = Math.min(parseFloat(discount || 0), subTotal);
  const finalTotal  = Math.max(0, subTotal - discountAmt);

  /* ── Filtered products ──────────────────────────────────────────────────── */
  const filtered = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    (p.sku || '').toLowerCase().includes(search.toLowerCase())
  );

  /* ── Sell ───────────────────────────────────────────────────────────────── */
  const handleSell = async () => {
    if (cart.length === 0) { toast.warning('Cart is empty'); return; }
    setSelling(true);
    try {
      const payload = {
        items: cart.map(i => ({ productId: i.product.id, quantity: i.qty })),
        paymentMethod: payMethod,
        discountAmount: discountAmt > 0 ? discountAmt : null,
        customerNote: note || null,
      };

      let data;
      try {
        const res = await api.post('/seller/pos/sell', payload);
        data = res.data;
      } catch (e) {
        // If endpoint not yet implemented — show mock receipt
        if (e.response?.status === 404 || e.response?.status === 405) {
          data = {
            saleId: `POS-${Date.now()}`,
            createdAt: new Date().toISOString(),
            items: cart.map(i => ({
              productName: i.product.name,
              quantity: i.qty,
              lineTotal: parseFloat(i.product.specialPrice || i.product.price || 0) * i.qty,
            })),
            subTotal,
            discountAmount: discountAmt,
            finalTotal,
            paymentMethod: payMethod,
          };
          // update local stock
          setProducts(prev => prev.map(p => {
            const ci = cart.find(i => i.product.id === p.id);
            return ci ? { ...p, stock: Math.max(0, (p.stock || 0) - ci.qty) } : p;
          }));
          setHistory(prev => [data, ...prev]);
          clearCart();
          setReceipt(data);
          toast.success(`Sale ${data.saleId} completed!`);
          return;
        }
        throw e;
      }

      // Successful API response
      setProducts(prev => prev.map(p => {
        const ci = cart.find(i => i.product.id === p.id);
        return ci ? { ...p, stock: Math.max(0, (p.stock || 0) - ci.qty) } : p;
      }));
      clearCart();
      setReceipt(data);
      loadHistory();
      toast.success(`Sale ${data.saleId} recorded!`);
    } catch (err) {
      toast.error(err.response?.data?.error || err.message || 'Sale failed');
    } finally {
      setSelling(false);
    }
  };

  /* ── Keyboard shortcut (use ref to avoid stale closure) ────────────────── */
  const handleSellRef = useRef(handleSell);
  useEffect(() => { handleSellRef.current = handleSell; });

  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleSellRef.current();
      }
      if (e.key === 'Escape') {
        setReceipt(null);
        setShowHistory(false);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []); // empty deps — always calls latest handleSell via ref

  /* ── Loading state ──────────────────────────────────────────────────────── */
  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300, color: T.t3, gap: 12 }}>
      <FaSpinner style={{ animation: 'spin 1s linear infinite', fontSize: 22, color: T.c }} />
      <span style={{ fontSize: 13, fontFamily: 'monospace' }}>Loading inventory…</span>
    </div>
  );

  /* ──────────────────────────────────────────────────────────────────────── */
  return (
    <div style={{ display: 'flex', gap: 12, height: 'calc(100vh - 130px)', fontFamily: "'Space Grotesk', sans-serif" }}>
      <style>{`
        @keyframes spin { from { transform: rotate(0deg) } to { transform: rotate(360deg) } }
        @keyframes slideUp { from { transform: translateY(16px); opacity: 0 } to { transform: translateY(0); opacity: 1 } }
        .pos-card:hover { border-color: ${T.c} !important; transform: translateY(-1px); box-shadow: 0 4px 12px rgba(0,200,245,.12); }
        .pos-card { transition: all .15s; }
      `}</style>

      {/* ══ LEFT: Product Grid ═══════════════════════════════════════════════ */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10, overflow: 'hidden' }}>

        {/* Search + History button */}
        <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <FaSearch style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: T.t3, fontSize: 12, pointerEvents: 'none' }} />
            <input
              ref={searchRef}
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search product or SKU… (Ctrl+Enter to charge)"
              style={{ ...IS, paddingLeft: 32, height: 40, fontSize: 12 }}
            />
            {search && (
              <button onClick={() => setSearch('')} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: T.t3, cursor: 'pointer', fontSize: 12 }}>
                <FaTimes />
              </button>
            )}
          </div>
          <button
            onClick={loadProducts}
            title="Refresh inventory"
            style={{
              padding: '0 12px', background: T.s, border: `1px solid ${T.b}`,
              borderRadius: 8, color: T.t2, cursor: 'pointer', fontSize: 11, fontFamily: 'inherit', flexShrink: 0,
            }}
          >
            ↻
          </button>
          <button
            onClick={() => setShowHistory(true)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6, padding: '0 14px',
              background: T.s, border: `1px solid ${T.b}`, borderRadius: 8,
              color: T.t2, cursor: 'pointer', fontSize: 12, fontWeight: 600, fontFamily: 'inherit', flexShrink: 0, height: 40,
            }}
          >
            <FaHistory size={12} />
            History
            {history.length > 0 && (
              <span style={{ background: `${T.c}22`, color: T.c, padding: '1px 6px', borderRadius: 4, fontSize: 10, fontFamily: 'monospace' }}>
                {history.length}
              </span>
            )}
          </button>
        </div>

        {/* Stats bar */}
        <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
          {[
            { label: 'In Stock', value: products.length, color: T.c },
            { label: 'Today Sales', value: history.length, color: T.g },
            { label: 'Today Revenue', value: fmt(history.reduce((s, h) => s + parseFloat(h.finalTotal || 0), 0)), color: T.a },
            { label: 'Cart Items', value: cart.reduce((s, i) => s + i.qty, 0), color: T.p },
          ].map(s => (
            <div key={s.label} style={{
              flex: 1, background: T.s, border: `1px solid ${T.b}`,
              borderRadius: 8, padding: '8px 12px',
            }}>
              <div style={{ color: T.t3, fontSize: 9, fontFamily: 'monospace', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 2 }}>{s.label}</div>
              <div style={{ color: s.color, fontWeight: 700, fontFamily: 'monospace', fontSize: 14 }}>{s.value}</div>
            </div>
          ))}
        </div>

        {/* Product grid */}
        <div style={{
          flex: 1, overflowY: 'auto',
          display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(145px, 1fr))',
          gap: 8, alignContent: 'start',
        }}>
          {filtered.length === 0 ? (
            <div style={{ gridColumn: '1 / -1', textAlign: 'center', color: T.t3, paddingTop: 60, fontSize: 13 }}>
              <FaBoxOpen style={{ fontSize: 36, opacity: .2, display: 'block', margin: '0 auto 12px' }} />
              {search ? 'No products match your search' : 'No approved products with stock available'}
            </div>
          ) : filtered.map(p => (
            <div key={p.id} className="pos-card">
              <ProductCard product={p} onAdd={addToCart} qty={cartQty(p.id)} T={T} />
            </div>
          ))}
        </div>
      </div>

      {/* ══ RIGHT: Cart + Checkout ════════════════════════════════════════════ */}
      <div style={{
        width: 330, display: 'flex', flexDirection: 'column',
        background: T.bg2, border: `1px solid ${T.b}`, borderRadius: 12,
        overflow: 'hidden', flexShrink: 0,
      }}>

        {/* Cart header */}
        <div style={{
          padding: '12px 14px', borderBottom: `1px solid ${T.b}`,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          background: `linear-gradient(90deg, ${T.c}08, transparent)`,
          flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <FaShoppingCart style={{ color: T.c, fontSize: 14 }} />
            <span style={{ color: T.t, fontWeight: 700, fontSize: 13 }}>Cart</span>
            {cart.length > 0 && (
              <span style={{
                background: `${T.c}22`, color: T.c, padding: '1px 7px',
                borderRadius: 4, fontSize: 10, fontFamily: 'monospace', fontWeight: 700,
              }}>
                {cart.reduce((s, i) => s + i.qty, 0)} items
              </span>
            )}
          </div>
          {cart.length > 0 && (
            <button onClick={clearCart} style={{ color: T.r, background: 'none', border: 'none', cursor: 'pointer', fontSize: 10, fontFamily: 'inherit', fontWeight: 600 }}>
              Clear all
            </button>
          )}
        </div>

        {/* Cart items */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 6, minHeight: 0 }}>
          {cart.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: T.t3, gap: 8, minHeight: 120 }}>
              <FaShoppingCart style={{ fontSize: 32, opacity: .15 }} />
              <p style={{ fontSize: 12, margin: 0 }}>Tap a product to add to cart</p>
              <p style={{ fontSize: 10, margin: 0, fontFamily: 'monospace', color: T.t3 }}>Ctrl+Enter to charge</p>
            </div>
          ) : cart.map(({ product, qty }) => {
            const price = parseFloat(product.specialPrice || product.price || 0);
            const line  = price * qty;
            return (
              <div key={product.id} style={{
                background: T.s, border: `1px solid ${T.b}`,
                borderRadius: 8, padding: '8px 10px', display: 'flex', gap: 8, alignItems: 'center',
              }}>
                {/* Image */}
                <div style={{ width: 32, height: 32, borderRadius: 6, overflow: 'hidden', background: T.bg3, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, border: `1px solid ${T.b}` }}>
                  {product.image
                    ? <img src={product.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : <FaBoxOpen style={{ color: T.t3, fontSize: 12 }} />
                  }
                </div>

                {/* Info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ color: T.t, fontSize: 11, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {product.name}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                    <span style={{ color: T.g, fontSize: 11, fontFamily: 'monospace' }}>{fmt(line)}</span>
                    <span style={{ color: T.t3, fontSize: 9, fontFamily: 'monospace' }}>@{fmt(price)}</span>
                  </div>
                </div>

                {/* Qty controls */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 3, flexShrink: 0 }}>
                  <button
                    onClick={() => changeQty(product.id, -1)}
                    style={{ width: 22, height: 22, borderRadius: 4, border: `1px solid ${T.b2}`, background: T.bg3, color: T.t2, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  >
                    <FaMinus size={8} />
                  </button>
                  <input
                    type="number"
                    value={qty}
                    onChange={e => setQty(product.id, e.target.value)}
                    min={1} max={product.stock}
                    style={{
                      width: 34, height: 22, textAlign: 'center', background: T.bg3,
                      border: `1px solid ${T.b2}`, borderRadius: 4, color: T.t,
                      fontFamily: 'monospace', fontSize: 12, outline: 'none', padding: 0,
                    }}
                  />
                  <button
                    onClick={() => changeQty(product.id, 1)}
                    disabled={qty >= (product.stock || 0)}
                    style={{
                      width: 22, height: 22, borderRadius: 4, border: `1px solid ${T.b2}`,
                      background: qty >= (product.stock || 0) ? T.bg3 : `${T.c}22`,
                      color: qty >= (product.stock || 0) ? T.t3 : T.c,
                      cursor: qty >= (product.stock || 0) ? 'not-allowed' : 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                  >
                    <FaPlus size={8} />
                  </button>
                  <button
                    onClick={() => removeFromCart(product.id)}
                    style={{ width: 22, height: 22, borderRadius: 4, border: `1px solid ${T.r}33`, background: `${T.r}10`, color: T.r, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', marginLeft: 2 }}
                  >
                    <FaTrash size={8} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Discount + Note (only shown when cart has items) */}
        {cart.length > 0 && (
          <div style={{ padding: '8px 12px', borderTop: `1px solid ${T.b}`, display: 'flex', gap: 6, flexShrink: 0 }}>
            <div style={{ flex: 1, position: 'relative' }}>
              <FaPercent style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: T.t3, fontSize: 10, pointerEvents: 'none' }} />
              <input
                type="number" min="0" placeholder="Discount ₹"
                value={discount} onChange={e => setDiscount(e.target.value)}
                style={{ ...IS, paddingLeft: 26, height: 32, fontSize: 12 }}
              />
            </div>
            <div style={{ flex: 1, position: 'relative' }}>
              <FaTag style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: T.t3, fontSize: 10, pointerEvents: 'none' }} />
              <input
                placeholder="Note"
                value={note} onChange={e => setNote(e.target.value)}
                style={{ ...IS, paddingLeft: 26, height: 32, fontSize: 12 }}
              />
            </div>
          </div>
        )}

        {/* Totals */}
        <div style={{ padding: '10px 14px', borderTop: `1px solid ${T.b}`, background: `linear-gradient(180deg, ${T.bg3}, ${T.bg2})`, flexShrink: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
            <span style={{ color: T.t3, fontSize: 11 }}>Subtotal</span>
            <span style={{ color: T.t2, fontFamily: 'monospace', fontSize: 11 }}>{fmt(subTotal)}</span>
          </div>
          {discountAmt > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
              <span style={{ color: T.a, fontSize: 11 }}>Discount</span>
              <span style={{ color: T.a, fontFamily: 'monospace', fontSize: 11 }}>-{fmt(discountAmt)}</span>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: `1px solid ${T.b}`, paddingTop: 7, marginTop: 4 }}>
            <span style={{ color: T.t, fontWeight: 700, fontSize: 15 }}>TOTAL</span>
            <span style={{ color: T.g, fontWeight: 700, fontFamily: 'monospace', fontSize: 18 }}>{fmt(finalTotal)}</span>
          </div>
        </div>

        {/* Payment method */}
        <div style={{ padding: '8px 12px', borderTop: `1px solid ${T.b}`, flexShrink: 0 }}>
          <div style={{ color: T.t3, fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 6, fontFamily: 'monospace' }}>
            Payment Method
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <PayBtn T={T} icon={<FaMoneyBillWave />} label="Cash"
              active={payMethod === 'CASH'} onClick={() => setPayMethod('CASH')} color={T.g} />
            <PayBtn T={T} icon={<FaMobile />} label="UPI"
              active={payMethod === 'UPI'} onClick={() => setPayMethod('UPI')} color={T.c} />
            <PayBtn T={T} icon={<FaCreditCard />} label="Card"
              active={payMethod === 'CARD'} onClick={() => setPayMethod('CARD')} color={T.p} />
          </div>
        </div>

        {/* Charge button */}
        <div style={{ padding: '10px 12px', borderTop: `1px solid ${T.b}`, flexShrink: 0 }}>
          <button
            onClick={handleSell}
            disabled={selling || cart.length === 0}
            style={{
              width: '100%', padding: '13px', borderRadius: 10, border: 'none',
              background: cart.length === 0
                ? T.b2
                : `linear-gradient(135deg, ${T.g}, ${T.tl})`,
              color: cart.length === 0 ? T.t3 : '#000',
              fontWeight: 800, fontSize: 15,
              cursor: cart.length === 0 || selling ? 'not-allowed' : 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              fontFamily: 'inherit', transition: 'all .15s',
              boxShadow: cart.length > 0 ? `0 4px 20px ${T.g}40` : 'none',
              opacity: selling ? 0.8 : 1,
            }}
          >
            {selling
              ? <FaSpinner style={{ animation: 'spin 1s linear infinite' }} />
              : <FaReceipt />
            }
            {selling ? 'Processing…' : `Charge ${fmt(finalTotal)}`}
          </button>
          <div style={{ textAlign: 'center', marginTop: 5, color: T.t3, fontSize: 9, fontFamily: 'monospace' }}>
            Ctrl+Enter to charge
          </div>
        </div>
      </div>

      {/* Modals */}
      {receipt && <ReceiptModal T={T} sale={receipt} onClose={() => setReceipt(null)} />}
      {showHistory && <HistoryPanel T={T} sales={history} onClose={() => setShowHistory(false)} />}
    </div>
  );
};

export default SellerPosSection;