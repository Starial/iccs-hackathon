import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { useTheme, getTheme } from '../context/ThemeContext';
import {
  FaShoppingCart, FaStar, FaArrowLeft, FaShieldAlt,
  FaCheckCircle, FaTimesCircle, FaBolt, FaBox, FaTag, FaSpinner
} from 'react-icons/fa';

/* ── Resolve images from any backend field ── */
const resolveProductImages = (product) => {
  if (Array.isArray(product.images) && product.images.length > 0)
    return product.images.map(i => typeof i === 'string' ? i : i?.url || i?.src || null).filter(Boolean);
  if (product.mainImageUrl) return [product.mainImageUrl];
  if (product.imageUrl)     return [product.imageUrl];
  if (product.image)        return [product.image];
  if (product.thumbnail)    return [product.thumbnail];
  return [];
};

const Badge = ({ status, T }) => {
  const m = {
    APPROVED: { bg: '#00E87A22', cl: '#00E87A' }, PENDING: { bg: '#FFB02022', cl: '#FFB020' },
    REJECTED: { bg: '#FF335522', cl: '#FF3355' },
  };
  const s = m[status] || { bg: T ? T.b : '#1A2535', cl: T ? T.t3 : '#8BA4BE' };
  return (
    <span style={{ background: s.bg, color: s.cl }}
      className="text-[9px] font-bold font-mono px-2 py-0.5 rounded tracking-wide">
      {status}
    </span>
  );
};

const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { isDark } = useTheme();
  const T = getTheme(isDark);

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const [imgErrors, setImgErrors] = useState({});

  useEffect(() => {
    window.scrollTo(0, 0);
    const fetchProduct = async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/products/${id}`);
        setProduct(data);
      } catch (err) {
        toast.error("Could not load product details");
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id]);

  const handleAddToCart = async () => {
    if (!user) { toast.error("Please login to shop"); return; }
    if (!product) return;
    setAddingToCart(true);
    setTimeout(() => {
      toast.success("Added to Cart!");
      setAddingToCart(false);
    }, 500);
  };

  if (loading) return (
    <div style={{ background: T.bg, minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background 0.25s' }}>
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        <div style={{ width: 44, height: 44, borderRadius: '50%', border: `3px solid ${T.b}`, borderTopColor: T.c, animation: "spin 0.9s linear infinite" }} />
        <p style={{ color: T.t3, fontSize: 12, fontFamily: 'monospace' }}>Loading product…</p>
      </div>
    </div>
  );

  if (!product) return (
    <div style={{ background: T.bg, minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
      <FaBox style={{ color: T.t3, fontSize: 48, opacity: 0.3 }} />
      <h2 style={{ color: T.t, fontSize: 22, fontWeight: 700 }}>Product Not Found</h2>
      <button onClick={() => navigate('/')} style={{ color: T.c, background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>← Go Home</button>
    </div>
  );

  const isOutOfStock = product.stock <= 0;
  const images = resolveProductImages(product);
  const hasImages = images.length > 0;
  const mrp = parseFloat(product.price) || 0;
  const special = product.specialPrice && parseFloat(product.specialPrice) > 0 && parseFloat(product.specialPrice) < mrp
    ? parseFloat(product.specialPrice) : null;
  const displayPrice = special || mrp;
  const discount = special ? Math.round((1 - special / mrp) * 100) : null;
  const fallbackImg = isDark
    ? 'https://placehold.co/600x600/0A0F17/4D6680?text=No+Image'
    : 'https://placehold.co/600x600/f0f2f5/9aa3b0?text=No+Image';

  return (
    <div style={{ background: T.bg, minHeight: '100vh', color: T.t, fontFamily: "'Space Grotesk', sans-serif", transition: 'background 0.25s, color 0.25s' }}>
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}} select option{background:${T.s};color:${T.t}}`}</style>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '32px 24px' }}>

        {/* Breadcrumb */}
        <button onClick={() => navigate(-1)} style={{
          display: 'flex', alignItems: 'center', gap: 8,
          color: T.t3, background: 'none', border: 'none',
          cursor: 'pointer', fontSize: 12, fontWeight: 600,
          marginBottom: 24, padding: 0, transition: 'color 0.2s',
        }}
          onMouseEnter={e => e.currentTarget.style.color = T.c}
          onMouseLeave={e => e.currentTarget.style.color = T.t3}
        >
          <FaArrowLeft size={11} /> Back to Products
        </button>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12,1fr)', gap: 24 }}>

          {/* ── LEFT: IMAGE ── */}
          <div style={{ gridColumn: 'span 5' }}>
            <div style={{
              position: 'relative', background: T.s,
              border: `1px solid ${T.b}`, borderRadius: 16,
              overflow: 'hidden', aspectRatio: '1/1',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              padding: 24,
            }}>
              {/* Glow effect */}
              <div style={{
                position: 'absolute', inset: 0, background: `radial-gradient(circle at 50% 50%, ${T.c}08, transparent 70%)`,
                pointerEvents: 'none',
              }} />

              <img
                src={hasImages && !imgErrors[activeImage] ? images[activeImage] : fallbackImg}
                onError={() => setImgErrors(prev => ({ ...prev, [activeImage]: true }))}
                alt={product.name}
                style={{ width: '100%', height: '100%', objectFit: 'contain', mixBlendMode: 'luminosity', transition: 'transform 0.5s' }}
                onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.04)'}
                onMouseLeave={e => e.currentTarget.style.transform = 'none'}
              />

              {isOutOfStock && (
                <div style={{
                  position: 'absolute', inset: 0, background: 'rgba(6,8,12,0.75)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  backdropFilter: 'blur(4px)',
                }}>
                  <span style={{
                    background: T.r, color: '#fff', padding: '10px 24px',
                    borderRadius: 8, fontWeight: 800, fontSize: 15,
                    boxShadow: `0 0 24px ${T.r}66`,
                  }}>OUT OF STOCK</span>
                </div>
              )}

              {discount && (
                <div style={{
                  position: 'absolute', top: 14, right: 14,
                  background: T.g, color: '#000',
                  padding: '4px 10px', borderRadius: 6,
                  fontSize: 10, fontWeight: 800, fontFamily: 'monospace',
                }}>
                  -{discount}%
                </div>
              )}
            </div>

            {/* Thumbnails if multiple */}
            {images.length > 1 && (
              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                {images.map((img, i) => (
                  <button key={i} onClick={() => setActiveImage(i)} style={{
                    width: 56, height: 56, borderRadius: 8, overflow: 'hidden',
                    border: `2px solid ${activeImage === i ? T.c : T.b}`,
                    background: T.s, padding: 4, cursor: 'pointer',
                    transition: 'border-color 0.2s',
                  }}>
                    <img src={imgErrors[i] ? fallbackImg : img} alt="" onError={() => setImgErrors(prev => ({ ...prev, [i]: true }))} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── CENTER: INFO ── */}
          <div style={{ gridColumn: 'span 4', display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Category + Status */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{
                background: `${T.c}18`, color: T.c, border: `1px solid ${T.c}33`,
                padding: '3px 10px', borderRadius: 5, fontSize: 9,
                fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase', fontFamily: 'monospace',
              }}>
                {product.category?.name || product.category || 'General'}
              </span>
              {product.productStatus && <Badge status={product.productStatus} T={T} />}
            </div>

            {/* Title */}
            <h1 style={{ color: T.t, fontSize: 26, fontWeight: 800, letterSpacing: '-0.5px', lineHeight: 1.2, margin: 0 }}>
              {product.name}
            </h1>

            {/* Brand */}
            {product.brandName && (
              <p style={{ color: T.t3, fontSize: 12, margin: 0 }}>
                Brand: <span style={{ color: T.c, fontWeight: 600 }}>{product.brandName}</span>
              </p>
            )}

            {/* Rating */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ display: 'flex', color: T.a, gap: 2, fontSize: 13 }}>
                {[...Array(4)].map((_, i) => <FaStar key={i} />)}
                <FaStar style={{ color: T.b2 }} />
              </div>
              <span style={{ color: T.t3, fontSize: 11 }}>(4.0) · 128 reviews</span>
            </div>

            <div style={{ height: 1, background: T.b }} />

            {/* Price */}
            <div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
                <span style={{ color: T.t, fontSize: 34, fontWeight: 800, fontFamily: 'monospace' }}>
                  ₹{displayPrice.toLocaleString('en-IN')}
                </span>
                {special && (
                  <span style={{ color: T.t3, fontSize: 14, textDecoration: 'line-through', fontFamily: 'monospace' }}>
                    ₹{mrp.toLocaleString('en-IN')}
                  </span>
                )}
                {discount && (
                  <span style={{ color: T.g, fontSize: 13, fontWeight: 700 }}>
                    {discount}% off
                  </span>
                )}
              </div>
              <p style={{ color: T.t3, fontSize: 10, fontFamily: 'monospace', marginTop: 4 }}>
                Inclusive of all taxes
              </p>
            </div>

            <div style={{ height: 1, background: T.b }} />

            {/* Description */}
            <div>
              <h3 style={{ color: T.t, fontSize: 13, fontWeight: 700, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                About this item
              </h3>
              <p style={{ color: T.t2, fontSize: 13, lineHeight: 1.7, whiteSpace: 'pre-line' }}>
                {product.description}
              </p>
            </div>

            {/* Specs */}
            {(product.material || product.color || product.warrantyPeriod) && (
              <div style={{
                background: T.s, border: `1px solid ${T.b}`,
                borderRadius: 10, padding: 14,
              }}>
                <h4 style={{ color: T.t3, fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: 12 }}>
                  Specifications
                </h4>
                {[
                  ['Material', product.material],
                  ['Color', product.color],
                  ['Warranty', product.warrantyPeriod],
                  ['SKU', product.sku],
                ].filter(([, v]) => v).map(([k, v]) => (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span style={{ color: T.t3, fontSize: 11 }}>{k}</span>
                    <span style={{ color: T.t, fontSize: 11, fontWeight: 600 }}>{v}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ── RIGHT: BUY BOX ── */}
          <div style={{ gridColumn: 'span 3' }}>
            <div style={{
              background: T.s, border: `1px solid ${T.b}`,
              borderRadius: 14, padding: 20,
              position: 'sticky', top: 88,
              boxShadow: isDark ? '0 8px 32px rgba(0,0,0,0.4)' : '0 4px 20px rgba(0,0,0,0.08)',
            }}>
              {/* Price in buy box */}
              <div style={{ marginBottom: 14 }}>
                <p style={{ color: T.t3, fontSize: 9, fontFamily: 'monospace', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 4 }}>
                  Total Price
                </p>
                <span style={{ color: T.c, fontSize: 26, fontWeight: 800, fontFamily: 'monospace' }}>
                  ₹{(displayPrice * qty).toLocaleString('en-IN')}
                </span>
              </div>

              {/* Stock status */}
              <div style={{
                background: isOutOfStock ? `${T.r}12` : `${T.g}12`,
                border: `1px solid ${isOutOfStock ? `${T.r}33` : `${T.g}33`}`,
                borderRadius: 8, padding: '8px 12px',
                display: 'flex', alignItems: 'center', gap: 8,
                fontSize: 11, fontWeight: 700, marginBottom: 14,
                color: isOutOfStock ? T.r : T.g,
              }}>
                {isOutOfStock ? <FaTimesCircle /> : <FaCheckCircle />}
                {isOutOfStock ? 'Out of Stock' : `In Stock · ${product.stock} left`}
              </div>

              {/* Quantity */}
              {!isOutOfStock && (
                <div style={{ marginBottom: 14 }}>
                  <label style={{ color: T.t3, fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', display: 'block', marginBottom: 6, fontFamily: 'monospace' }}>
                    Quantity
                  </label>
                  <select
                    value={qty}
                    onChange={(e) => setQty(Number(e.target.value))}
                    style={{
                      width: '100%', background: T.bg3, border: `1px solid ${T.b2}`,
                      color: T.t, borderRadius: 8, padding: '8px 10px',
                      fontSize: 13, outline: 'none', fontFamily: 'inherit', cursor: 'pointer',
                    }}
                  >
                    {[...Array(Math.min(product.stock || 1, 10))].map((_, i) => (
                      <option key={i + 1} value={i + 1}>{i + 1}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Buttons */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <button
                  disabled={isOutOfStock || addingToCart}
                  onClick={handleAddToCart}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                    width: '100%', padding: '12px', borderRadius: 10,
                    background: isOutOfStock ? T.s : T.bg2,
                    border: `1px solid ${isOutOfStock ? T.b : T.c}`,
                    color: isOutOfStock ? T.t3 : T.c,
                    fontWeight: 700, fontSize: 13, cursor: isOutOfStock ? 'not-allowed' : 'pointer',
                    transition: 'all 0.2s', fontFamily: 'inherit',
                  }}
                  onMouseEnter={e => { if (!isOutOfStock) { e.currentTarget.style.background = `${T.c}15`; } }}
                  onMouseLeave={e => { if (!isOutOfStock) { e.currentTarget.style.background = T.bg2; } }}
                >
                  <FaShoppingCart size={14} />
                  {addingToCart ? 'Adding…' : 'Add to Cart'}
                </button>

                <button
                  disabled={isOutOfStock}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                    width: '100%', padding: '12px', borderRadius: 10,
                    background: isOutOfStock ? T.s : T.c,
                    border: `1px solid ${isOutOfStock ? T.b : T.c}`,
                    color: isOutOfStock ? T.t3 : '#000',
                    fontWeight: 800, fontSize: 13, cursor: isOutOfStock ? 'not-allowed' : 'pointer',
                    boxShadow: isOutOfStock ? 'none' : `0 0 16px ${T.c}44`,
                    transition: 'all 0.2s', fontFamily: 'inherit',
                  }}
                  onMouseEnter={e => { if (!isOutOfStock) { e.currentTarget.style.boxShadow = `0 0 24px ${T.c}66`; e.currentTarget.style.transform = 'translateY(-1px)'; } }}
                  onMouseLeave={e => { if (!isOutOfStock) { e.currentTarget.style.boxShadow = `0 0 16px ${T.c}44`; e.currentTarget.style.transform = 'none'; } }}
                >
                  <FaBolt size={13} /> Buy Now
                </button>
              </div>

              {/* Trust badges */}
              <div style={{ marginTop: 16, paddingTop: 14, borderTop: `1px solid ${T.b}` }}>
                {[
                  { icon: <FaShieldAlt />, text: 'Secure transaction' },
                  { icon: <FaTag />, text: 'Best price guaranteed' },
                ].map(({ icon, text }) => (
                  <div key={text} style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    color: T.t3, fontSize: 10, marginBottom: 8,
                  }}>
                    <span style={{ color: T.g }}>{icon}</span> {text}
                  </div>
                ))}
              </div>

              {/* Sold by */}
              {product.seller && (
                <div style={{
                  marginTop: 12, padding: '10px 12px',
                  background: T.bg3, borderRadius: 8, border: `1px solid ${T.b}`,
                }}>
                  <p style={{ color: T.t3, fontSize: 9, fontFamily: 'monospace', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 4 }}>
                    Sold by
                  </p>
                  <p style={{ color: T.c, fontSize: 12, fontWeight: 700 }}>
                    {product.seller.name || 'Starial Store'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetails;