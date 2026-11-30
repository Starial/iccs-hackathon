import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useTheme, getTheme } from "../context/ThemeContext";
import {
  FaSearch, FaShoppingCart, FaFilter, FaBoxOpen,
  FaMapMarkerAlt, FaTag, FaBolt, FaRocket, FaTimes,
  FaStar, FaFire,
} from 'react-icons/fa';

/* ── Image field resolver ─────────── */
const resolveImage = (p) =>
  p.mainImageUrl || p.imageUrl || p.image || p.thumbnail || p.thumbnailUrl ||
  (Array.isArray(p.images) && p.images.length > 0 ? p.images[0] : null) || null;

/* ══════════════════════════════════════════════════════════════════════
   PRODUCT CARD
══════════════════════════════════════════════════════════════════════ */
const ProductCard = ({ product: p, badge, onClick }) => {
  const { isDark } = useTheme();
  const T = getTheme(isDark);
  const [hovered, setHovered] = useState(false);
  const [imgError, setImgError] = useState(false);
  const imgSrc = resolveImage(p);

  const price = p.specialPrice && parseFloat(p.specialPrice) > 0 ? parseFloat(p.specialPrice) : parseFloat(p.price) || 0;
  const originalPrice = parseFloat(p.price) || 0;
  const hasDiscount = p.specialPrice && parseFloat(p.specialPrice) > 0 && parseFloat(p.specialPrice) < originalPrice;
  const discountPct = hasDiscount ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: T.s,
        border: `1px solid ${hovered ? T.c + '66' : T.b}`,
        borderRadius: 14,
        overflow: 'hidden',
        cursor: 'pointer',
        transition: 'all 0.22s ease',
        transform: hovered ? 'translateY(-3px)' : 'none',
        boxShadow: hovered ? `0 12px 32px rgba(0,0,0,0.3), 0 0 0 1px ${T.c}22` : 'none',
        fontFamily: "'Space Grotesk', sans-serif",
        position: 'relative',
      }}
    >
      <div style={{
        width: '100%', aspectRatio: '1 / 1', background: T.bg3,
        overflow: 'hidden', position: 'relative', flexShrink: 0,
      }}>
        {imgSrc && !imgError ? (
          <img src={imgSrc} alt={p.name} onError={() => setImgError(true)}
            style={{
              width: '100%', height: '100%', objectFit: 'cover',
              transition: 'transform 0.3s ease',
              transform: hovered ? 'scale(1.05)' : 'scale(1)',
            }}
          />
        ) : (
          <div style={{
            width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: T.t3, flexDirection: 'column', gap: 8, background: isDark ? T.bg3 : '#f4f6f8',
          }}>
            <FaBoxOpen size={36} style={{ opacity: 0.3 }} />
            <span style={{ fontSize: 9, fontFamily: 'monospace', opacity: 0.5 }}>NO IMAGE</span>
          </div>
        )}

        {badge && (
          <div style={{
            position: 'absolute', top: 10, left: 10, background: `${badge.color}22`,
            border: `1px solid ${badge.color}55`, color: badge.color,
            padding: '3px 8px', borderRadius: 20, fontSize: 9, fontWeight: 700, fontFamily: 'monospace',
            display: 'flex', alignItems: 'center', gap: 4, backdropFilter: 'blur(6px)',
          }}>
            {badge.icon} {badge.text}
          </div>
        )}

        {hasDiscount && (
          <div style={{
            position: 'absolute', top: 10, right: 10, background: T.r, color: '#fff',
            padding: '3px 8px', borderRadius: 20, fontSize: 9, fontWeight: 800, fontFamily: 'monospace',
          }}>-{discountPct}%</div>
        )}

        {p.stock === 0 && (
          <div style={{
            position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.55)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <span style={{
              background: T.r, color: '#fff', padding: '6px 14px', borderRadius: 8,
              fontSize: 11, fontWeight: 700, fontFamily: 'monospace',
            }}>OUT OF STOCK</span>
          </div>
        )}
      </div>

      <div style={{ padding: '12px 14px 14px' }}>
        {(p.category?.name || p.category) && (
          <span style={{
            display: 'inline-block', marginBottom: 6, background: `${T.c}14`, color: T.c,
            fontSize: 9, fontWeight: 700, fontFamily: 'monospace',
            padding: '2px 8px', borderRadius: 20, letterSpacing: '0.5px',
          }}>
            {p.category?.name || p.category}
          </span>
        )}

        <h3 style={{
          color: T.t, fontSize: 13, fontWeight: 600, margin: '0 0 8px', lineHeight: 1.4,
          display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
        }}>{p.name}</h3>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ color: T.c, fontWeight: 800, fontSize: 16, fontFamily: 'monospace' }}>
            ₹{price.toLocaleString('en-IN')}
          </span>
          {hasDiscount && (
            <span style={{ color: T.t3, fontSize: 11, fontFamily: 'monospace', textDecoration: 'line-through' }}>
              ₹{originalPrice.toLocaleString('en-IN')}
            </span>
          )}
        </div>

        {p.stock > 0 && p.stock < 10 && (
          <p style={{ color: T.r, fontSize: 10, fontWeight: 600, margin: '6px 0 0', fontFamily: 'monospace' }}>
            Only {p.stock} left!
          </p>
        )}

        <div style={{ marginTop: 10, height: hovered ? 36 : 0, overflow: 'hidden', transition: 'height 0.2s ease' }}>
          <button
            onClick={(e) => { e.stopPropagation(); }}
            style={{
              width: '100%', height: 36, borderRadius: 8,
              background: p.stock === 0 ? T.b : T.c, color: p.stock === 0 ? T.t3 : '#000',
              border: 'none', fontWeight: 700, fontSize: 12, cursor: p.stock === 0 ? 'not-allowed' : 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontFamily: 'inherit',
            }}
          >
            <FaShoppingCart size={12} /> {p.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ══════════════════════════════════════════════════════════════════════
   HOME PAGE
══════════════════════════════════════════════════════════════════════ */
const Home = () => {
  const { user } = useAuth();
  const { isDark } = useTheme();
  const T = getTheme(isDark);
  const navigate = useNavigate();

  // Pagination states
  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  // Search & Filter states
  const [searchInput, setSearchInput] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [searchMode, setSearchMode] = useState("smart");
  const [categories, setCategories] = useState([{ id: 'All', name: 'All' }]);
  const [selectedCategoryId, setSelectedCategoryId] = useState("All");

  useEffect(() => {
    fetchCategories();
  }, []);

  // Fetch when filters change
  useEffect(() => {
    setPage(0);
    fetchProducts(0, true);
  }, [selectedCategoryId, activeSearch]);

  const fetchCategories = async () => {
    try {
      const { data } = await api.get('/categories');
      setCategories([{ id: 'All', name: 'All' }, ...data]);
    } catch (err) {
      console.error("Error fetching categories:", err);
    }
  };

  const fetchProducts = async (pageToFetch = 0, isNewSearch = false) => {
    if (isNewSearch) setLoading(true);
    else setLoadingMore(true);

    try {
      const params = { page: pageToFetch, size: 24 };
      if (activeSearch) params.search = activeSearch;
      if (selectedCategoryId !== 'All') params.categoryId = selectedCategoryId;

      const { data } = await api.get('/products', { params });

      if (isNewSearch) {
        setProducts(data.content || []);
      } else {
        setProducts(prev => [...prev, ...(data.content || [])]);
      }
      setTotalPages(data.totalPages || 1);
      setPage(data.number || 0);
    } catch (err) {
      console.error("Error fetching products:", err);
      if (isNewSearch) setProducts([]);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setActiveSearch(searchInput);
    setSelectedCategoryId("All");
  };

  const resetFilters = () => {
    setSearchInput("");
    setActiveSearch("");
    setSelectedCategoryId("All");
  };

  const getBadge = (product) => {
    if (product.stock < 5 && product.stock > 0)
      return { icon: <FaBolt size={9} />, color: T.r, text: "Fast Selling" };
    if (product.price < 500)
      return { icon: <FaTag size={9} />, color: T.c, text: "Best Price" };
    return null;
  };

  return (
    <div style={{
      background: T.bg, minHeight: '100vh', color: T.t, fontFamily: "'Space Grotesk', sans-serif",
      transition: 'background 0.25s, color 0.25s',
    }}>
      {/* ── HERO ── */}
      <div style={{ background: T.bg2, borderBottom: `1px solid ${T.b}`, position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', top: -80, right: -80, width: 360, height: 360, borderRadius: '50%', background: T.c, opacity: 0.05, filter: 'blur(80px)', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: -60, left: -60, width: 280, height: 280, borderRadius: '50%', background: T.p, opacity: 0.05, filter: 'blur(60px)', pointerEvents: 'none' }} />

        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '72px 24px 56px', position: 'relative', zIndex: 1, textAlign: 'center' }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 6, background: `${T.c}14`, border: `1px solid ${T.c}33`,
            color: T.c, padding: '5px 14px', borderRadius: 50, fontSize: 10, fontWeight: 700, letterSpacing: '1.5px', textTransform: 'uppercase', fontFamily: 'monospace', marginBottom: 20,
          }}>
            <FaRocket size={10} /> Powered by Starial AI
          </div>
          <h1 style={{ fontSize: 'clamp(30px, 5vw, 52px)', fontWeight: 900, color: T.t, letterSpacing: '-1px', lineHeight: 1.1, marginBottom: 12 }}>
            Smart Commerce, <span style={{ color: T.c }}>Delivered Fast.</span>
          </h1>
          <p style={{ color: T.t3, fontSize: 15, maxWidth: 480, margin: '0 auto 32px', lineHeight: 1.6 }}>
            Discover thousands of products from verified sellers — all in one place.
          </p>

          {/* Search bar */}
          <form onSubmit={handleSearch} style={{ display: 'flex', maxWidth: 600, margin: '0 auto', background: T.s, border: `1px solid ${T.b2}`, borderRadius: 12, overflow: 'hidden', boxShadow: `0 0 40px ${T.c}0d` }}>
            <div style={{ position: 'relative', borderRight: `1px solid ${T.b}`, flexShrink: 0 }}>
              <select value={searchMode} onChange={e => setSearchMode(e.target.value)} style={{ height: '100%', background: 'transparent', color: T.t2, padding: '0 32px 0 14px', outline: 'none', fontSize: 12, fontWeight: 600, cursor: 'pointer', border: 'none', fontFamily: 'inherit' }}>
                <option value="smart">Smart Find</option>
                <option value="name">By Name</option>
              </select>
              <FaFilter style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: T.t3, fontSize: 10, pointerEvents: 'none' }} />
            </div>

            <input
              style={{ flex: 1, padding: '14px 18px', background: 'transparent', color: T.t, outline: 'none', fontSize: 13, border: 'none', fontFamily: 'inherit' }}
              placeholder="Search for products, brands, categories…"
              value={searchInput}
              onChange={e => setSearchInput(e.target.value)}
            />

            {searchInput && (
              <button type="button" onClick={resetFilters} style={{ background: 'none', border: 'none', color: T.t3, padding: '0 10px', cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
                <FaTimes size={13} />
              </button>
            )}

            <button type="submit" style={{ background: T.c, color: '#000', border: 'none', padding: '14px 24px', fontWeight: 800, fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'inherit', transition: 'background 0.2s', flexShrink: 0 }} onMouseEnter={e => e.currentTarget.style.background = T.tl} onMouseLeave={e => e.currentTarget.style.background = T.c}>
              <FaSearch size={13} /> <span>Search</span>
            </button>
          </form>

          {user?.latitude && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: T.g, fontSize: 12, marginTop: 16, fontWeight: 600 }}>
              <FaMapMarkerAlt /> Quick Commerce Location Active
            </div>
          )}
        </div>
      </div>

      {/* ── CATEGORY FILTER BAR ── */}
      <div style={{ position: 'sticky', top: 64, zIndex: 30, background: isDark ? `${T.bg}ee` : `${T.bg}f5`, backdropFilter: 'blur(12px)', borderBottom: `1px solid ${T.b}` }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '12px 24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
            <span style={{ color: T.t3, fontSize: 9, fontWeight: 700, letterSpacing: '1.5px', textTransform: 'uppercase', fontFamily: 'monospace', flexShrink: 0 }}>Browse:</span>
            {categories.map(cat => {
              const active = selectedCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategoryId(cat.id)}
                  style={{
                    padding: '6px 16px', borderRadius: 50, fontSize: 11, fontWeight: 600, whiteSpace: 'nowrap', cursor: 'pointer', fontFamily: 'inherit', transition: 'all 0.18s', flexShrink: 0,
                    background: active ? T.c : T.s, color: active ? '#000' : T.t2,
                    border: `1px solid ${active ? T.c : T.b}`, boxShadow: active ? `0 0 12px ${T.c}44` : 'none',
                  }}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── PRODUCT GRID ── */}
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '32px 24px 64px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div>
            <h2 style={{ color: T.t, fontSize: 18, fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              {activeSearch ? <><FaSearch style={{ color: T.c }} /> Results for "{activeSearch}"</> : <><FaFire style={{ color: T.r }} /> Trending Now</>}
            </h2>
          </div>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '80px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
            <div style={{ width: 44, height: 44, borderRadius: '50%', border: `3px solid ${T.b}`, borderTopColor: T.c, animation: 'spin 0.9s linear infinite' }} />
            <p style={{ color: T.c, fontFamily: 'monospace', fontSize: 12, fontWeight: 600, margin: 0 }}>Loading Products…</p>
            <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
          </div>
        ) : products.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '80px 24px', background: T.s, border: `1px dashed ${T.b2}`, borderRadius: 16 }}>
            <div style={{ display: 'inline-flex', padding: 20, borderRadius: '50%', background: `${T.c}10`, color: T.c, marginBottom: 16 }}>
              <FaBoxOpen size={40} />
            </div>
            <h3 style={{ color: T.t, fontSize: 18, fontWeight: 700, marginBottom: 8 }}>No Products Found</h3>
            <p style={{ color: T.t3, fontSize: 13, marginBottom: 20 }}>Try a different search or category</p>
            <button onClick={resetFilters} style={{ background: T.c, color: '#000', border: 'none', padding: '10px 24px', borderRadius: 8, fontWeight: 700, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>
              Reset Filters
            </button>
          </div>
        ) : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 20 }}>
              {products.map(p => (
                <ProductCard key={p.id} product={p} badge={getBadge(p)} onClick={() => navigate(`/product/${p.id}`)} />
              ))}
            </div>

            {/* Load More Button */}
            {page < totalPages - 1 && (
              <div style={{ textAlign: 'center', marginTop: 40 }}>
                <button
                  onClick={() => fetchProducts(page + 1, false)}
                  disabled={loadingMore}
                  style={{
                    background: 'transparent', color: T.t, border: `1px solid ${T.b2}`,
                    padding: '12px 32px', borderRadius: 8, transition: 'all 0.2s',
                    fontWeight: 700, fontSize: 13, cursor: loadingMore ? 'wait' : 'pointer',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = T.s; }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
                >
                  {loadingMore ? 'Loading...' : 'Load More Products'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Home;