import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import { toast } from 'react-toastify';
import { useTheme, getTheme } from '../../context/ThemeContext';
import {
  FaPlus, FaBoxOpen, FaSearch, FaEdit, FaTrash, FaSpinner,
  FaBox, FaFilter, FaSync, FaArrowUp, FaArrowDown,
  FaExclamationTriangle, FaTimes, FaCheckCircle, FaClock,
  FaTimesCircle, FaEye, FaChartBar,
} from 'react-icons/fa';

/* ─── Theme tokens ─────────────────────────────────────────────────────── */
const ACCENT_C = '#00C8F5';
const ACCENT_G = '#00E87A';
const ACCENT_R = '#FF3355';
const ACCENT_A = '#FFB020';
const ACCENT_P = '#A855F7';
const ACCENT_TL = '#00D4B4';

/* ─── Status badge ──────────────────────────────────────────────────────── */
const Badge = ({ status }) => {
  const m = {
    APPROVED: { bg: '#00E87A22', cl: '#00E87A', icon: <FaCheckCircle size={8} /> },
    PENDING:  { bg: '#FFB02022', cl: '#FFB020', icon: <FaClock size={8} /> },
    REJECTED: { bg: '#FF335522', cl: '#FF3355', icon: <FaTimesCircle size={8} /> },
  };
  const s = m[status] || { bg: '#1A2535', cl: '#8BA4BE', icon: null };
  return (
    <span style={{
      background: s.bg, color: s.cl,
      fontSize: 9, fontWeight: 700, fontFamily: 'monospace',
      padding: '3px 8px', borderRadius: 4,
      display: 'inline-flex', alignItems: 'center', gap: 4,
      letterSpacing: '0.5px',
    }}>
      {s.icon} {status}
    </span>
  );
};

/* ─── KPI card ──────────────────────────────────────────────────────────── */
const KpiCard = ({ label, value, sub, accent }) => {
  const { isDark } = useTheme();
  const T = getTheme(isDark);
  return (
    <div style={{
      background: T.s, border: `1px solid ${T.b}`, borderRadius: 10,
      padding: 14, position: 'relative', overflow: 'hidden',
    }}>
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 2,
        background: `linear-gradient(90deg, transparent, ${accent}, transparent)`,
      }} />
      <p style={{ color: T.t3, fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: 6, fontFamily: 'monospace', margin: '0 0 6px' }}>{label}</p>
      <p style={{ color: accent, fontSize: 22, fontWeight: 700, fontFamily: 'monospace', lineHeight: 1, margin: 0 }}>{value}</p>
      {sub && <p style={{ color: T.t3, fontSize: 9, fontFamily: 'monospace', marginTop: 4, margin: '4px 0 0' }}>{sub}</p>}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════════════════════════════════════ */
const ProductsList = () => {
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const T = getTheme(isDark);

  const [products, setProducts]     = useState([]);
  const [loading, setLoading]       = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [search, setSearch]         = useState('');
  const [filter, setFilter]         = useState('ALL');
  const [sortBy, setSortBy]         = useState('name');
  const [sortDir, setSortDir]       = useState('asc');

  /* ── fetch ──────────────────────────────────────────────────────────── */
  const fetchProducts = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/seller/products');
      setProducts(data);
    } catch {
      toast.error('Could not load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchProducts(); }, []);

  /* ── delete ─────────────────────────────────────────────────────────── */
  const deleteProduct = async (product) => {
    setDeletingId(product.id);
    try {
      await api.delete(`/seller/products/${product.id}`);
      toast.success('Product deleted');
      setProducts(prev => prev.filter(p => p.id !== product.id));
    } catch (err) {
      toast.error(err.response?.data?.error || 'Delete failed');
    } finally {
      setDeletingId(null);
      setConfirmDelete(null);
    }
  };

  /* ── margin helper ──────────────────────────────────────────────────── */
  const margin = (p) => {
    if (!p.price || !p.buyingPrice) return null;
    return ((parseFloat(p.price) - parseFloat(p.buyingPrice)) / parseFloat(p.price) * 100).toFixed(1);
  };

  /* ── sort toggle ────────────────────────────────────────────────────── */
  const toggleSort = (col) => {
    if (sortBy === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortBy(col); setSortDir('asc'); }
  };

  /* ── filtered + sorted ──────────────────────────────────────────────── */
  const displayed = products
    .filter(p => {
      const ms = !search ||
        p.name?.toLowerCase().includes(search.toLowerCase()) ||
        p.sku?.toLowerCase().includes(search.toLowerCase());
      const mf = filter === 'ALL' || p.productStatus === filter;
      return ms && mf;
    })
    .sort((a, b) => {
      let av, bv;
      if (sortBy === 'name')  { av = a.name || ''; bv = b.name || ''; }
      else if (sortBy === 'price') { av = parseFloat(a.price) || 0; bv = parseFloat(b.price) || 0; }
      else if (sortBy === 'stock') { av = a.stock || 0; bv = b.stock || 0; }
      else { av = a.name || ''; bv = b.name || ''; }
      if (typeof av === 'string') return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
      return sortDir === 'asc' ? av - bv : bv - av;
    });

  /* ── stats ──────────────────────────────────────────────────────────── */
  const approved = products.filter(p => p.productStatus === 'APPROVED').length;
  const pending  = products.filter(p => p.productStatus === 'PENDING').length;
  const rejected = products.filter(p => p.productStatus === 'REJECTED').length;
  const lowStock = products.filter(p => p.stock > 0 && p.stock < 10).length;

  const SortIcon = ({ col }) => (
    sortBy === col
      ? (sortDir === 'asc' ? <FaArrowUp size={8} style={{ color: ACCENT_C }} /> : <FaArrowDown size={8} style={{ color: ACCENT_C }} />)
      : null
  );

  /* ────────────────────────────────────────────────────────────────────── */
  return (
    <div style={{
      background: T.bg, minHeight: '100%',
      fontFamily: "'Space Grotesk', sans-serif", color: T.t,
    }}>
      <style>{`
        @keyframes spin { from { transform: rotate(0deg) } to { transform: rotate(360deg) } }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 3px; height: 3px; }
        ::-webkit-scrollbar-thumb { background: ${T.b}; border-radius: 2px; }
        select option { background: ${T.s}; color: ${T.t}; }
      `}</style>

      {/* ── Page header ─────────────────────────────────────────────────── */}
      <div style={{
        background: T.bg2, borderBottom: `1px solid ${T.b}`,
        padding: '14px 20px', display: 'flex', alignItems: 'center',
        justifyContent: 'space-between', flexShrink: 0,
      }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: T.t, display: 'flex', alignItems: 'center', gap: 8 }}>
            <FaBoxOpen color={ACCENT_C} /> My Products
          </h1>
          <p style={{ margin: '3px 0 0', fontSize: 9, color: T.t3, fontFamily: 'monospace' }}>
            Seller Panel / Products &nbsp;·&nbsp; {products.length} total listings
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={fetchProducts}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '7px 12px', borderRadius: 7,
              border: `1px solid ${T.b2}`, background: T.s,
              color: T.t2, fontSize: 11, cursor: 'pointer', fontFamily: 'inherit',
            }}
          >
            <FaSync size={10} /> Refresh
          </button>
          <button
            onClick={() => navigate('/seller/add-product')}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '7px 14px', borderRadius: 7,
              border: 'none', background: ACCENT_C,
              color: '#000', fontSize: 11, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
            }}
          >
            <FaPlus size={10} /> Add Product
          </button>
        </div>
      </div>

      <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>

        {/* ── KPI row ───────────────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
          <KpiCard label="Total Products" value={products.length} accent={ACCENT_C} sub={`${displayed.length} shown`} />
          <KpiCard label="Approved / Live" value={approved} accent={ACCENT_G} sub="Visible on marketplace" />
          <KpiCard label="Pending Review"  value={pending}  accent={ACCENT_A} sub="Awaiting admin check" />
          <KpiCard label="Low Stock"       value={lowStock}  accent={ACCENT_R} sub="Less than 10 units" />
        </div>

        {/* ── Alerts ────────────────────────────────────────────────────── */}
        {rejected > 0 && (
          <div style={{
            background: '#FF335511', border: `1px solid #FF335533`, color: ACCENT_R,
            borderRadius: 8, padding: '9px 14px',
            display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, fontWeight: 600,
          }}>
            <FaExclamationTriangle size={11} />
            {rejected} product{rejected > 1 ? 's' : ''} rejected — fix descriptions/images and resubmit.
          </div>
        )}

        {/* ── Table card ────────────────────────────────────────────────── */}
        <div style={{
          background: T.s, border: `1px solid ${T.b}`,
          borderRadius: 10, overflow: 'hidden',
        }}>

          {/* Toolbar */}
          <div style={{
            background: T.bg3, borderBottom: `1px solid ${T.b}`,
            padding: '10px 14px', display: 'flex', alignItems: 'center',
            gap: 8, flexWrap: 'wrap',
          }}>
            {/* Search */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: T.bg2, border: `1px solid ${T.b}`,
              borderRadius: 7, padding: '6px 10px', flex: 1, maxWidth: 280,
            }}>
              <FaSearch style={{ color: T.t3, fontSize: 10, flexShrink: 0 }} />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search by name or SKU…"
                style={{
                  border: 'none', background: 'none', color: T.t,
                  fontSize: 11, outline: 'none', width: '100%', fontFamily: 'inherit',
                }}
              />
              {search && (
                <button onClick={() => setSearch('')} style={{ color: T.t3, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
                  <FaTimes size={10} />
                </button>
              )}
            </div>

            {/* Status filters */}
            <div style={{ display: 'flex', gap: 4 }}>
              {['ALL', 'APPROVED', 'PENDING', 'REJECTED'].map(s => (
                <button key={s} onClick={() => setFilter(s)} style={{
                  padding: '5px 10px', borderRadius: 5, fontSize: 9,
                  fontWeight: 700, fontFamily: 'monospace', cursor: 'pointer',
                  border: `1px solid ${filter === s ? ACCENT_C : T.b}`,
                  background: filter === s ? `${ACCENT_C}22` : 'transparent',
                  color: filter === s ? ACCENT_C : T.t3,
                  transition: 'all .15s',
                }}>
                  {s}
                </button>
              ))}
            </div>

            {/* Sort */}
            <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 4, color: T.t3, fontSize: 10 }}>
              <FaFilter size={9} />
              <span>Sort:</span>
              {[['name', 'Name'], ['price', 'Price'], ['stock', 'Stock']].map(([col, label]) => (
                <button key={col} onClick={() => toggleSort(col)} style={{
                  padding: '3px 8px', borderRadius: 4, fontSize: 9,
                  fontWeight: sortBy === col ? 700 : 500,
                  border: `1px solid ${sortBy === col ? ACCENT_C : T.b}`,
                  background: sortBy === col ? `${ACCENT_C}15` : 'transparent',
                  color: sortBy === col ? ACCENT_C : T.t3, cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: 3, fontFamily: 'monospace',
                }}>
                  {label} <SortIcon col={col} />
                </button>
              ))}
            </div>

            <div style={{ color: T.t3, fontSize: 9, fontFamily: 'monospace' }}>
              {displayed.length} / {products.length}
            </div>
          </div>

          {/* Table or Empty */}
          {loading ? (
            <div style={{ padding: 60, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12 }}>
              <FaSpinner style={{ color: ACCENT_C, animation: 'spin 1s linear infinite', fontSize: 20 }} />
              <span style={{ color: T.t3, fontSize: 12, fontFamily: 'monospace' }}>Loading products…</span>
            </div>
          ) : displayed.length === 0 ? (
            <div style={{ padding: 60, textAlign: 'center', color: T.t3 }}>
              <FaBoxOpen style={{ fontSize: 44, opacity: .2, display: 'block', margin: '0 auto 14px' }} />
              <p style={{ fontSize: 13, fontWeight: 600, color: T.t2, margin: '0 0 6px' }}>
                {search ? 'No products match your search' : 'No products yet'}
              </p>
              <p style={{ fontSize: 11, margin: '0 0 20px' }}>
                {search ? 'Try a different name or SKU' : 'Start by adding your first product'}
              </p>
              {!search && (
                <button
                  onClick={() => navigate('/seller/add-product')}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    padding: '9px 18px', borderRadius: 8,
                    border: 'none', background: ACCENT_C,
                    color: '#000', fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
                  }}
                >
                  <FaPlus size={11} /> Add First Product
                </button>
              )}
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: T.bg3, borderBottom: `1px solid ${T.b}` }}>
                    {[
                      { label: 'Product', col: 'name', align: 'left' },
                      { label: 'Sell Price', col: 'price', align: 'right' },
                      { label: 'Buy Price', col: null, align: 'right' },
                      { label: 'Margin', col: null, align: 'right' },
                      { label: 'Stock', col: 'stock', align: 'right' },
                      { label: 'Status', col: null, align: 'left' },
                      { label: 'Actions', col: null, align: 'center' },
                    ].map(({ label, col, align }) => (
                      <th
                        key={label}
                        onClick={col ? () => toggleSort(col) : undefined}
                        style={{
                          color: col && sortBy === col ? ACCENT_C : T.t3,
                          padding: '8px 12px', textAlign: align,
                          fontSize: 9, fontWeight: 700, letterSpacing: '1px',
                          textTransform: 'uppercase', cursor: col ? 'pointer' : 'default',
                          whiteSpace: 'nowrap', userSelect: 'none',
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          {label} {col && <SortIcon col={col} />}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {displayed.map(p => {
                    const m = margin(p);
                    const marginColor = m === null ? T.t3
                      : parseFloat(m) >= 20 ? ACCENT_G
                      : parseFloat(m) >= 10 ? ACCENT_A
                      : ACCENT_R;
                    const stockColor = (p.stock ?? 0) === 0 ? ACCENT_R
                      : (p.stock ?? 0) < 10 ? ACCENT_A
                      : ACCENT_G;

                    return (
                      <tr
                        key={p.id}
                        style={{ borderBottom: `1px solid ${T.b}`, transition: 'background .1s' }}
                        onMouseEnter={e => e.currentTarget.style.background = T.bg3}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        {/* Product */}
                        <td style={{ padding: '10px 12px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            {p.image
                              ? <img src={p.image} alt="" style={{ width: 38, height: 38, objectFit: 'cover', borderRadius: 7, border: `1px solid ${T.b}`, flexShrink: 0 }} />
                              : <div style={{ width: 38, height: 38, borderRadius: 7, background: T.bg3, border: `1px solid ${T.b}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                  <FaBox style={{ color: T.t3, fontSize: 13 }} />
                                </div>
                            }
                            <div style={{ minWidth: 0 }}>
                              <p style={{ color: T.t, fontSize: 12, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 200, margin: '0 0 2px' }}>
                                {p.name}
                              </p>
                              <p style={{ color: T.t3, fontSize: 9, fontFamily: 'monospace', margin: 0 }}>
                                {p.sku ? `SKU: ${p.sku}` : `ID: ${p.id}`}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Sell Price */}
                        <td style={{ padding: '10px 12px', textAlign: 'right', fontWeight: 700, color: T.t, fontFamily: 'monospace', fontSize: 12 }}>
                          {p.price != null ? `₹${parseFloat(p.price).toLocaleString('en-IN')}` : '—'}
                        </td>

                        {/* Buy Price */}
                        <td style={{ padding: '10px 12px', textAlign: 'right', fontFamily: 'monospace', fontSize: 11, color: ACCENT_A }}>
                          {p.buyingPrice ? `₹${parseFloat(p.buyingPrice).toLocaleString('en-IN')}` : '—'}
                        </td>

                        {/* Margin */}
                        <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                          {m !== null
                            ? <span style={{ color: marginColor, fontFamily: 'monospace', fontSize: 11, fontWeight: 700 }}>{m}%</span>
                            : <span style={{ color: T.t3, fontSize: 11 }}>—</span>
                          }
                        </td>

                        {/* Stock */}
                        <td style={{ padding: '10px 12px', textAlign: 'right', fontFamily: 'monospace', fontSize: 12, color: stockColor, fontWeight: 700 }}>
                          {p.stock ?? '—'}
                        </td>

                        {/* Status */}
                        <td style={{ padding: '10px 12px' }}>
                          <Badge status={p.productStatus} />
                        </td>

                        {/* Actions */}
                        <td style={{ padding: '10px 12px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                            <button
                              onClick={() => navigate(`/seller/edit-product/${p.id}`)}
                              title="Edit"
                              style={{
                                width: 28, height: 28, borderRadius: 6,
                                border: `1px solid ${T.b2}`, background: T.bg3,
                                color: T.t3, cursor: 'pointer',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                transition: 'all .15s',
                              }}
                              onMouseEnter={e => { e.currentTarget.style.borderColor = ACCENT_C; e.currentTarget.style.color = ACCENT_C; }}
                              onMouseLeave={e => { e.currentTarget.style.borderColor = T.b2; e.currentTarget.style.color = T.t3; }}
                            >
                              <FaEdit size={11} />
                            </button>
                            <button
                              onClick={() => setConfirmDelete(p)}
                              disabled={deletingId === p.id}
                              title="Delete"
                              style={{
                                width: 28, height: 28, borderRadius: 6,
                                border: `1px solid ${T.b2}`, background: T.bg3,
                                color: T.t3, cursor: deletingId === p.id ? 'not-allowed' : 'pointer',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                transition: 'all .15s',
                              }}
                              onMouseEnter={e => { if (deletingId !== p.id) { e.currentTarget.style.borderColor = ACCENT_R; e.currentTarget.style.color = ACCENT_R; e.currentTarget.style.background = `${ACCENT_R}15`; } }}
                              onMouseLeave={e => { e.currentTarget.style.borderColor = T.b2; e.currentTarget.style.color = T.t3; e.currentTarget.style.background = T.bg3; }}
                            >
                              {deletingId === p.id
                                ? <FaSpinner size={11} style={{ animation: 'spin 1s linear infinite', color: ACCENT_R }} />
                                : <FaTrash size={11} />
                              }
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Footer */}
          {!loading && displayed.length > 0 && (
            <div style={{
              background: T.bg3, borderTop: `1px solid ${T.b}`,
              padding: '8px 14px', display: 'flex', alignItems: 'center',
              justifyContent: 'space-between',
            }}>
              <span style={{ color: T.t3, fontSize: 10, fontFamily: 'monospace' }}>
                Showing {displayed.length} of {products.length} products
              </span>
              <div style={{ display: 'flex', gap: 12 }}>
                {[
                  { label: 'Approved', count: approved, color: ACCENT_G },
                  { label: 'Pending',  count: pending,  color: ACCENT_A },
                  { label: 'Rejected', count: rejected, color: ACCENT_R },
                ].map(({ label, count, color }) => (
                  <span key={label} style={{ fontSize: 10, fontFamily: 'monospace', color }}>
                    {count} {label}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Delete modal ─────────────────────────────────────────────────── */}
      {confirmDelete && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 50,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: 16, background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(6px)',
        }}>
          <div style={{
            background: T.s, border: `1px solid ${T.b2}`,
            borderRadius: 14, padding: 24, width: '100%', maxWidth: 360,
            boxShadow: '0 24px 64px rgba(0,0,0,0.6)',
          }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 20 }}>
              <div style={{
                background: `${ACCENT_R}22`, border: `1px solid ${ACCENT_R}55`,
                color: ACCENT_R, padding: 10, borderRadius: '50%', flexShrink: 0,
              }}>
                <FaTrash size={14} />
              </div>
              <div>
                <h3 style={{ color: T.t, fontWeight: 700, fontSize: 15, margin: '0 0 6px' }}>Delete Product?</h3>
                <p style={{ color: T.t2, fontSize: 12, margin: 0, lineHeight: 1.5 }}>
                  "<strong style={{ color: T.t }}>{confirmDelete.name}</strong>" will be permanently removed from the marketplace. This cannot be undone.
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={() => setConfirmDelete(null)}
                style={{
                  flex: 1, padding: 11, borderRadius: 8,
                  border: `1px solid ${T.b2}`, background: T.bg3,
                  color: T.t2, fontWeight: 700, fontSize: 12, cursor: 'pointer', fontFamily: 'inherit',
                }}
              >
                Cancel
              </button>
              <button
                onClick={() => deleteProduct(confirmDelete)}
                disabled={deletingId === confirmDelete.id}
                style={{
                  flex: 1, padding: 11, borderRadius: 8,
                  border: 'none', background: ACCENT_R, color: '#fff',
                  fontWeight: 700, fontSize: 12, cursor: deletingId === confirmDelete.id ? 'not-allowed' : 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                  fontFamily: 'inherit',
                  opacity: deletingId === confirmDelete.id ? 0.7 : 1,
                }}
              >
                {deletingId === confirmDelete.id
                  ? <FaSpinner style={{ animation: 'spin 1s linear infinite' }} />
                  : <FaTrash size={12} />
                }
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductsList;