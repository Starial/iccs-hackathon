import { useMemo, useState, useEffect } from 'react';
import { useTheme, getTheme } from '../../context/ThemeContext';

/* ─── STAR RATING ──────────────────────────────────────────────────────────── */
const StarRating = ({ rating = 4.5, count = 0, T }) => {
  const stars = [1, 2, 3, 4, 5];
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
      <div style={{ display: 'flex', gap: 2 }}>
        {stars.map(s => {
          const filled = s <= Math.floor(rating);
          const half   = !filled && s === Math.ceil(rating) && rating % 1 !== 0;
          return (
            <svg key={s} width="14" height="14" viewBox="0 0 24 24">
              {half ? (
                <defs>
                  <linearGradient id={`hg-${s}`}>
                    <stop offset="50%" stopColor={T.a} />
                    <stop offset="50%" stopColor={T.t3} />
                  </linearGradient>
                </defs>
              ) : null}
              <polygon
                points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"
                fill={half ? `url(#hg-${s})` : filled ? T.a : T.t3}
              />
            </svg>
          );
        })}
      </div>
      {count > 0 && (
        <span style={{ fontSize: 11, color: T.t3, fontFamily: 'monospace' }}>({count.toLocaleString()})</span>
      )}
    </div>
  );
};

/* ─── SPEC BADGE ───────────────────────────────────────────────────────────── */
const SpecBadge = ({ label, value, T }) => {
  if (!value) return null;
  return (
    <div style={{
      background: T.bg3,
      border: `1px solid ${T.b2}`,
      borderRadius: 8,
      padding: '8px 10px',
      minWidth: 80,
      flex: '0 0 auto',
    }}>
      <div style={{ fontSize: 9, color: T.t3, textTransform: 'uppercase', letterSpacing: '0.4px', fontWeight: 600, marginBottom: 3 }}>{label}</div>
      <div style={{ fontSize: 12, color: T.t2, fontWeight: 600 }}>{value}</div>
    </div>
  );
};

/* ─── TRUST BADGE ──────────────────────────────────────────────────────────── */
const TrustBadge = ({ icon, title, subtitle, T }) => (
  <div style={{
    display: 'flex', alignItems: 'center', gap: 10,
    background: T.bg3, border: `1px solid ${T.b2}`,
    borderRadius: 10, padding: '12px 14px', flex: 1,
  }}>
    <span style={{ fontSize: 20 }}>{icon}</span>
    <div>
      <div style={{ fontSize: 12, color: T.t, fontWeight: 600 }}>{title}</div>
      <div style={{ fontSize: 10, color: T.t2 }}>{subtitle}</div>
    </div>
  </div>
);

/* ─── PRICE DISPLAY ─────────────────────────────────────────────────────────── */
const PriceDisplay = ({ price, specialPrice, taxPct, taxInclusive, T }) => {
  const hasSpecial   = specialPrice && parseFloat(specialPrice) > 0;
  const displayPrice = hasSpecial ? parseFloat(specialPrice) : parseFloat(price) || 0;
  const mrp          = parseFloat(price) || 0;

  const discount = hasSpecial && mrp > 0
    ? Math.round(((mrp - parseFloat(specialPrice)) / mrp) * 100)
    : 0;

  return (
    <div style={{ marginBottom: 12 }}>
      {/* MRP label */}
      {hasSpecial && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 11, color: T.t3 }}>MRP</span>
          <span style={{
            fontSize: 13, color: T.t3,
            textDecoration: 'line-through',
          }}>₹{mrp.toFixed(0)}</span>
          {discount > 0 && (
            <span style={{
              background: `${T.g}22`, color: T.g,
              fontSize: 10, fontWeight: 700, padding: '2px 6px',
              borderRadius: 4, border: `1px solid ${T.g}44`,
            }}>{discount}% OFF</span>
          )}
        </div>
      )}

      {/* Main price */}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginTop: 2 }}>
        <span style={{ fontSize: 28, fontWeight: 800, color: T.t, letterSpacing: '-1px' }}>
          ₹{displayPrice > 0 ? displayPrice.toFixed(0) : '—'}
        </span>
      </div>

      {/* Tax note */}
      {parseFloat(taxPct) > 0 && (
        <div style={{ fontSize: 10, color: T.t3, marginTop: 2 }}>
          {taxInclusive ? `Incl. GST ${taxPct}%` : `+ GST ${taxPct}%`}
          {' · '}Inclusive of all taxes
        </div>
      )}
      {!parseFloat(taxPct) && (
        <div style={{ fontSize: 10, color: T.t3, marginTop: 2 }}>Inclusive of all taxes</div>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════════════════════════════ */
const ProductPreviewPanel = ({
  formData,
  mainImagePreview,
  otherImagesPreview = [],
  selectedPlatforms = {},
}) => {
  const { isDark } = useTheme();
  const T = getTheme(isDark);
  const isEmpty = !formData.name && !mainImagePreview;

  const [activeImageIndex, setActiveImageIndex] = useState(0);

  const allImages = useMemo(() => {
    const imgs = [];
    if (mainImagePreview) imgs.push(mainImagePreview);
    otherImagesPreview.forEach(u => imgs.push(u));
    return imgs;
  }, [mainImagePreview, otherImagesPreview]);

  useEffect(() => {
    if (activeImageIndex >= allImages.length) {
      setActiveImageIndex(0);
    }
  }, [allImages.length, activeImageIndex]);

  /* indicator badge */
  const indicatorBadge = formData.indicator === '1' || formData.indicator === 1
    ? { label: 'VEG', color: T.g, dot: '#00C853' }
    : formData.indicator === '2' || formData.indicator === 2
    ? { label: 'NON-VEG', color: T.r, dot: '#FF3355' }
    : null;

  /* platform count */
  const activePlatforms = Object.entries(selectedPlatforms).filter(([, v]) => v).map(([k]) => k);

  /* tags array */
  const tags = formData.tags
    ? formData.tags.split(',').map(t => t.trim()).filter(Boolean).slice(0, 5)
    : [];

  return (
    <div style={{
      position: 'sticky', top: 20,
      background: T.bg2,
      border: `1px solid ${T.b}`,
      borderRadius: 14,
      overflow: 'hidden',
      fontFamily: "'Space Grotesk', system-ui, sans-serif",
      color: T.t,
      minWidth: 300,
      maxWidth: 380,
      width: '100%',
    }}>
      {/* ── PANEL HEADER ── */}
      <div style={{
        padding: '10px 14px',
        background: `${T.c}0D`,
        borderBottom: `1px solid ${T.c}30`,
        display: 'flex', alignItems: 'center', gap: 8,
      }}>
        <span style={{ fontSize: 10, color: T.c, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.8px', fontFamily: 'monospace' }}>
          ◉ LIVE PREVIEW
        </span>
        <span style={{ marginLeft: 'auto', fontSize: 9, color: T.t3, fontFamily: 'monospace' }}>Customer view</span>
      </div>

      {isEmpty ? (
        /* ── EMPTY STATE ── */
        <div style={{ padding: 40, textAlign: 'center' }}>
          <div style={{ fontSize: 40, marginBottom: 12, opacity: 0.4 }}>📦</div>
          <div style={{ fontSize: 13, color: T.t3, fontWeight: 600 }}>Start filling the form</div>
          <div style={{ fontSize: 11, color: T.t3, marginTop: 6, lineHeight: 1.6 }}>
            Your product preview will appear here as you type.
          </div>
        </div>
      ) : (
        <div style={{ background: T.bg }}>

          {/* ── IMAGE CAROUSEL AREA ── */}
          <div style={{
            position: 'relative',
            background: T.bg2,
            borderBottom: `1px solid ${T.b}`,
          }}>
            {/* Action buttons top row */}
            <div style={{
              position: 'absolute', top: 10, left: 10, right: 10,
              display: 'flex', justifyContent: 'space-between', zIndex: 2,
            }}>
              <button style={{ ...getTopBtnStyle(T) }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="15,18 9,12 15,6" />
                </svg>
              </button>
              <div style={{ display: 'flex', gap: 8 }}>
                <button style={{ ...getTopBtnStyle(T) }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                  </svg>
                </button>
                <button style={{ ...getTopBtnStyle(T) }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
                    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" /><line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Main Image */}
            <div style={{ height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
              {allImages.length > 0 ? (
                <img src={allImages[activeImageIndex]} alt="product"
                  style={{ maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }} />
              ) : (
                <div style={{ width: 120, height: 120, background: T.bg3, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40 }}>
                  🖼️
                </div>
              )}
            </div>

            {/* Dot indicators (FIXED DUPLICATE KEY) */}
            {allImages.length > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: 8, padding: '8px 0' }}>
                {allImages.map((_, i) => (
                  <button key={i} type="button" onClick={() => setActiveImageIndex(i)}
                    style={{
                      border: 'none', padding: 0, cursor: 'pointer',
                      width: i === activeImageIndex ? 18 : 6, height: 6, borderRadius: 3,
                      background: i === activeImageIndex ? T.g : T.b2,
                      transition: 'all 0.2s',
                    }}
                  />
                ))}
              </div>
            )}

            {/* Thumbnail strip */}
            {allImages.length > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: 8, padding: '8px', background: T.bg3 }}>
                {allImages.map((src, idx) => (
                  <button key={idx} type="button" onClick={() => setActiveImageIndex(idx)}
                    style={{
                      border: idx === activeImageIndex ? `2px solid ${T.g}` : `1px solid ${T.b2}`,
                      padding: 0, borderRadius: 6, background: T.bg2, cursor: 'pointer',
                    }}
                  >
                    <img src={src} style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 4 }} alt={`Thumbnail ${idx + 1}`} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── SPEC ATTRIBUTES ROW ── */}
          {(formData.size || formData.color || formData.material || formData.made_in) && (
            <div style={{
              display: 'flex', gap: 8, padding: '10px 12px',
              overflowX: 'auto', background: T.bg2,
              borderBottom: `1px solid ${T.b}`,
            }}>
              {formData.size     && <SpecBadge label="Size"     value={formData.size} T={T} />}
              {formData.color    && <SpecBadge label="Color"    value={formData.color} T={T} />}
              {formData.material && <SpecBadge label="Material" value={formData.material} T={T} />}
              {formData.made_in  && <SpecBadge label="Made In"  value={formData.made_in} T={T} />}
              <div style={{ display: 'flex', alignItems: 'center', padding: '0 6px' }}>
                <span style={{ fontSize: 11, color: T.g, fontWeight: 700, whiteSpace: 'nowrap' }}>View more</span>
              </div>
            </div>
          )}

          {/* ── PRODUCT DETAILS CARD ── */}
          <div style={{ background: T.bg2, margin: '8px', borderRadius: 14, padding: '14px', boxShadow: `0 1px 6px ${isDark ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.05)'}` }}>

            {/* Delivery time & rating row */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: T.t2 }}>
                <span>⏱</span>
                <span style={{ fontWeight: 600 }}>16 mins</span>
              </div>
              <div style={{ width: 1, height: 14, background: T.b }} />
              <StarRating rating={4.5} count={0} T={T} />
            </div>

            {/* Product Name */}
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 4 }}>
              {indicatorBadge && (
                <div style={{
                  width: 14, height: 14, border: `2px solid ${indicatorBadge.color}`,
                  borderRadius: 2, flexShrink: 0, marginTop: 2,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <div style={{ width: 6, height: 6, borderRadius: '50%', background: indicatorBadge.dot }} />
                </div>
              )}
              <h2 style={{
                margin: 0, fontSize: 16, fontWeight: 700,
                color: T.t, lineHeight: 1.3,
                fontFamily: "'Space Grotesk', sans-serif",
              }}>
                {formData.name || 'Product Name'}
              </h2>
            </div>

            {/* Brand + quantity/weight hint */}
            <div style={{ fontSize: 12, color: T.t2, marginBottom: 2 }}>
              {formData.brand && <span style={{ fontWeight: 600, color: T.g }}>{formData.brand} · </span>}
              {formData.weight ? `${formData.weight} kg` : formData.minimum_order_quantity > 1 ? `${formData.minimum_order_quantity} pcs` : ''}
            </div>

            {/* Stock chip */}
            {formData.total_stock && parseInt(formData.total_stock) <= 5 && parseInt(formData.total_stock) > 0 && (
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                background: `${T.a}15`, border: `1px solid ${T.a}40`,
                borderRadius: 6, padding: '3px 8px', marginBottom: 8, fontSize: 11, color: T.a, fontWeight: 600,
              }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: T.a, display: 'inline-block' }} />
                {formData.total_stock} left
              </div>
            )}

            {/* Price */}
            <div style={{ margin: '10px 0' }}>
              <PriceDisplay T={T}
                price={formData.price}
                specialPrice={formData.special_price}
                taxPct={formData.tax_percentage}
                taxInclusive={formData.is_prices_inclusive_tax}
              />
            </div>

            {/* Short description */}
            {formData.short_description && (
              <div style={{ fontSize: 12, color: T.t2, lineHeight: 1.5, marginBottom: 10 }}>
                {formData.short_description}
              </div>
            )}

            {/* Tags */}
            {tags.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                {tags.map((tag, i) => (
                  <span key={i} style={{
                    background: T.bg3, color: T.t2, fontSize: 10,
                    borderRadius: 20, padding: '3px 9px', fontWeight: 600,
                  }}>#{tag}</span>
                ))}
              </div>
            )}

            {/* Policy chips */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 4 }}>
              {formData.cod_allowed && (
                <span style={getChipStyle(T, T.g)}>💵 COD Available</span>
              )}
              {formData.is_returnable && (
                <span style={getChipStyle(T, T.c)}>↩ Returnable</span>
              )}
              {formData.is_cancelable && (
                <span style={getChipStyle(T, T.a)}>✕ Cancelable</span>
              )}
              {formData.warranty_period && (
                <span style={getChipStyle(T, T.p)}>🛡 {formData.warranty_period} Warranty</span>
              )}
            </div>
          </div>

          {/* ── BRAND CARD ── */}
          {formData.brand && (
            <div style={{
              background: T.bg2, margin: '0 8px 8px', borderRadius: 14,
              padding: '12px 14px', boxShadow: `0 1px 6px ${isDark ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.05)'}`,
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{
                  width: 40, height: 40, borderRadius: 8, background: T.bg3,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontWeight: 900, fontSize: 15, color: T.g,
                  border: `1px solid ${T.b2}`,
                }}>
                  {(formData.brand || 'B').charAt(0).toUpperCase()}
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13, color: T.t }}>{formData.brand}</div>
                  <div style={{ fontSize: 11, color: T.t2 }}>Explore all products</div>
                </div>
              </div>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={T.t2} strokeWidth="2">
                <polyline points="9,18 15,12 9,6" />
              </svg>
            </div>
          )}

          {/* ── TRUST BADGES ── */}
          <div style={{ display: 'flex', gap: 8, padding: '0 8px 8px' }}>
            {formData.is_returnable ? (
              <TrustBadge icon="🔄" title="Easy Returns" subtitle="Hassle-free returns" T={T} />
            ) : (
              <TrustBadge icon="📦" title="72 hrs Replacement" subtitle="Only replacement allowed" T={T} />
            )}
            {formData.cod_allowed && (
              <TrustBadge icon="💳" title="Cash on Delivery" subtitle="Pay on arrival" T={T} />
            )}
          </div>

          {/* ── PLATFORMS LISTING ── */}
          {activePlatforms.length > 1 && (
            <div style={{
              background: T.bg2, margin: '0 8px 8px', borderRadius: 14,
              padding: '12px 14px', boxShadow: `0 1px 6px ${isDark ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.05)'}`,
            }}>
              <div style={{ fontSize: 11, color: T.t2, marginBottom: 8, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
                Also available on
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {activePlatforms.filter(p => p !== 'starial').map(p => {
                  const info = {
                    amazon:  { label: 'Amazon',  color: '#FF9900' },
                    flipkart:{ label: 'Flipkart', color: '#2874F0' },
                    meesho:  { label: 'Meesho',   color: '#F43397' },
                  }[p] || {};
                  return (
                    <span key={p} style={{
                      background: `${info.color}15`, color: info.color,
                      fontWeight: 700, fontSize: 11, borderRadius: 8,
                      padding: '4px 10px', border: `1px solid ${info.color}40`,
                    }}>
                      {info.label}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── ADD TO CART FOOTER ── */}
          <div style={{
            padding: '12px 14px',
            background: '#FFFFFF',
            borderTop: '1px solid #E8EDF5',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            gap: 12,
          }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#1A1A2E' }}>
                {formData.minimum_order_quantity > 1 ? `${formData.minimum_order_quantity} pcs` : ''}
              </div>
              <div style={{ fontSize: 18, fontWeight: 800, color: '#1A1A2E' }}>
                {formData.price
                  ? `₹${parseFloat(formData.special_price || formData.price).toFixed(0)}`
                  : '₹—'}
              </div>
              <div style={{ fontSize: 10, color: '#888' }}>Inclusive of all taxes</div>
            </div>
            <button style={{
              background: '#1B8A3C', color: '#FFF',
              border: 'none', borderRadius: 10,
              padding: '12px 28px', fontSize: 14, fontWeight: 700,
              cursor: 'default', letterSpacing: '0.3px',
              fontFamily: "'Space Grotesk', sans-serif",
            }}>
              Add to cart
            </button>
          </div>

        </div>
      )}
    </div>
  );
};

/* ─── MINI STYLE HELPERS ───────────────────────────────────────────────────── */
const getTopBtnStyle = (T) => ({
  width: 32, height: 32, borderRadius: '50%',
  background: `${T.bg2}ee`, border: `1px solid ${T.b2}`,
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  cursor: 'pointer', boxShadow: `0 1px 4px rgba(0,0,0,0.15)`,
  color: T.t2,
});

const getChipStyle = (T, colorHint) => ({
  background: `${colorHint}15`, color: colorHint,
  fontSize: 10, borderRadius: 20,
  padding: '3px 8px', fontWeight: 600,
  border: `1px solid ${colorHint}40`,
});

export default ProductPreviewPanel;