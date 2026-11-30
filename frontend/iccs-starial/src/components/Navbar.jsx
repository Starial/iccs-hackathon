import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme, getTheme } from "../context/ThemeContext";
import {
  FaShoppingCart, FaStore, FaSignOutAlt,
  FaTachometerAlt, FaBars, FaTimes, FaRocket,
  FaSun, FaMoon,
} from "react-icons/fa";

const Navbar = () => {
  const { user, role, logout, loginGoogle } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const T = getTheme(isDark);
  const navigate = useNavigate();
  const location = useLocation();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  /* ── scrolled nav bg ── */
  const navBg = isScrolled
    ? isDark ? `${T.bg2}ee` : `${T.bg2}f5`
    : T.bg2;

  return (
    <>
      {/* ── global font inject (once) ── */}
      <style>{`
        body { background: ${T.bg}; transition: background .25s; }
        * { transition: background-color .2s, border-color .2s, color .2s; }
      `}</style>

      <nav style={{
        background: navBg,
        borderBottom: `1px solid ${T.b}`,
        backdropFilter: isScrolled ? 'blur(12px)' : 'none',
        boxShadow: isScrolled
          ? isDark ? `0 4px 24px rgba(0,0,0,0.4)` : `0 4px 24px rgba(0,0,0,0.08)`
          : 'none',
        transition: 'all 0.3s ease',
        position: 'fixed', top: 0, left: 0, width: '100%', zIndex: 50,
      }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 64 }}>

          {/* ── LOGO ── */}
          <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              background: `linear-gradient(135deg, ${T.c}, ${T.p})`,
              borderRadius: 8, padding: '6px 8px',
              boxShadow: `0 0 12px ${T.c}44`,
            }}>
              <FaRocket size={14} color="#fff" />
            </div>
            <div>
              <span style={{ color: T.t, fontSize: 18, fontWeight: 800, letterSpacing: '-0.5px', lineHeight: 1 }}>
                Starial<span style={{ color: T.c }}>.</span>
              </span>
              <div style={{ color: T.t3, fontSize: 8, fontFamily: 'monospace', letterSpacing: '1.5px' }}>
                {role === 'ADMIN' ? 'ADMIN PANEL' : role === 'SELLER' ? 'SELLER PANEL' : 'MARKETPLACE'}
              </div>
            </div>
          </Link>

          {/* ── DESKTOP NAV LINKS ── */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }} className="hidden md:flex">
            <NavLink to="/" label="Home" active={location.pathname === '/'} T={T} />

            {role === 'SELLER' && (
              <NavLink to="/seller/dashboard" label="Dashboard" icon={<FaTachometerAlt />}
                active={location.pathname.includes('/seller')} T={T} />
            )}
            {role === 'ADMIN' && (
              <NavLink to="/admin/dashboard" label="Admin Panel" icon={<FaTachometerAlt />}
                active={location.pathname.includes('/admin')} T={T} />
            )}
            {(!role || role === 'CUSTOMER') && (
              <Link to="/become-seller" style={{ textDecoration: 'none' }}>
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '6px 14px', borderRadius: 8,
                  border: `1px solid ${T.c}55`, color: T.c,
                  fontSize: 12, fontWeight: 700, background: `${T.c}12`,
                }}
                  onMouseEnter={e => { e.currentTarget.style.background = `${T.c}22`; e.currentTarget.style.borderColor = T.c; }}
                  onMouseLeave={e => { e.currentTarget.style.background = `${T.c}12`; e.currentTarget.style.borderColor = `${T.c}55`; }}
                >
                  <FaStore size={11} /> Sell on Starial
                </div>
              </Link>
            )}
          </div>

          {/* ── RIGHT ACTIONS ── */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }} className="hidden md:flex">

            {/* Cart */}
            {role !== 'ADMIN' && role !== 'SELLER' && (
              <IconBtn onClick={() => navigate('/cart')} title="Cart" T={T}>
                <FaShoppingCart size={15} />
              </IconBtn>
            )}

            {/* ── THEME TOGGLE ── */}
            <ThemeToggle isDark={isDark} toggle={toggleTheme} T={T} />

            {/* User / Login */}
            {user ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingLeft: 12, borderLeft: `1px solid ${T.b}` }}>
                <div className="hidden lg:block" style={{ textAlign: 'right' }}>
                  <p style={{ color: T.t, fontSize: 12, fontWeight: 700, lineHeight: 1.2, margin: 0 }}>
                    {user.username || user.email?.split('@')[0]}
                  </p>
                  <p style={{ color: T.c, fontSize: 9, fontFamily: 'monospace', letterSpacing: '0.5px', margin: 0 }}>
                    {role || 'CUSTOMER'}
                  </p>
                </div>

                <button onClick={logout} style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '7px 14px', borderRadius: 8,
                  border: `1px solid ${T.r}44`, color: T.r,
                  background: `${T.r}10`, fontSize: 11, fontWeight: 700,
                  cursor: 'pointer',
                }}
                  onMouseEnter={e => { e.currentTarget.style.background = `${T.r}22`; }}
                  onMouseLeave={e => { e.currentTarget.style.background = `${T.r}10`; }}
                >
                  <FaSignOutAlt size={13} /> Log out
                </button>

                <div style={{
                  width: 34, height: 34, borderRadius: '50%',
                  border: `2px solid ${T.c}55`, overflow: 'hidden', flexShrink: 0,
                }}>
                  {user.profilePhotoUrl
                    ? <img src={user.profilePhotoUrl} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : <div style={{ width: '100%', height: '100%', background: `linear-gradient(135deg,${T.c},${T.p})`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 13 }}>
                        {(user.username || user.email || 'U')[0].toUpperCase()}
                      </div>
                  }
                </div>
              </div>
            ) : (
              <button onClick={loginGoogle} style={{
                background: T.c, color: '#000',
                padding: '8px 20px', borderRadius: 8,
                fontWeight: 800, fontSize: 13, cursor: 'pointer',
                boxShadow: `0 0 16px ${T.c}44`, border: 'none',
              }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = `0 0 24px ${T.c}66`; }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = `0 0 16px ${T.c}44`; }}
              >
                Login
              </button>
            )}
          </div>

          {/* ── MOBILE: hamburger only ── */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }} className="md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              style={{ color: T.t2, background: 'none', border: 'none', cursor: 'pointer', display: 'flex', padding: 4 }}
            >
              {mobileMenuOpen ? <FaTimes size={20} /> : <FaBars size={20} />}
            </button>
          </div>
        </div>

        {/* ── MOBILE MENU ── */}
        {mobileMenuOpen && (
          <div style={{
            background: T.bg2, borderTop: `1px solid ${T.b}`,
            padding: '16px 24px', display: 'flex', flexDirection: 'column', gap: 4,
          }}>
            <MobileLink to="/" label="Home" T={T} onClick={() => setMobileMenuOpen(false)} />
            {role === 'SELLER' && <MobileLink to="/seller/dashboard" label="Seller Dashboard" T={T} onClick={() => setMobileMenuOpen(false)} accent={T.c} />}
            {role === 'ADMIN' && <MobileLink to="/admin/dashboard" label="Admin Panel" T={T} onClick={() => setMobileMenuOpen(false)} accent={T.c} />}
            {(!role || role === 'CUSTOMER') && (
              <MobileLink to="/become-seller" label="Sell on Starial" T={T} onClick={() => setMobileMenuOpen(false)} accent={T.c} icon={<FaStore />} />
            )}
            {role !== 'SELLER' && role !== 'ADMIN' && (
              <MobileLink to="/cart" label="My Cart" T={T} onClick={() => setMobileMenuOpen(false)} />
            )}
            <div style={{ height: 1, background: T.b, margin: '8px 0' }} />
            {/* Theme toggle in mobile menu */}
            <button
              onClick={toggleTheme}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                color: T.t2, background: T.s, border: `1px solid ${T.b}`,
                borderRadius: 8, padding: '10px 14px', fontWeight: 700, fontSize: 13,
                cursor: 'pointer', textAlign: 'left',
              }}
            >
              {isDark ? <FaSun size={13} /> : <FaMoon size={13} />}
              {isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            </button>
            <div style={{ height: 1, background: T.b, margin: '4px 0' }} />
            {user ? (
              <button onClick={() => { logout(); setMobileMenuOpen(false); }} style={{
                color: T.r, background: `${T.r}10`, border: `1px solid ${T.r}44`,
                borderRadius: 8, padding: '10px 14px', fontWeight: 700, fontSize: 13,
                cursor: 'pointer', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 8,
              }}>
                <FaSignOutAlt /> Logout
              </button>
            ) : (
              <button onClick={() => { loginGoogle(); setMobileMenuOpen(false); }} style={{
                background: T.c, color: '#000', border: 'none', borderRadius: 8,
                padding: '10px 14px', fontWeight: 800, fontSize: 13, cursor: 'pointer',
              }}>
                Login with Google
              </button>
            )}
          </div>
        )}
      </nav>
    </>
  );
};

/* ══════════════════════════════════════════════════════════════════════════════
   THEME TOGGLE BUTTON — animated sun/moon pill
══════════════════════════════════════════════════════════════════════════════ */
const ThemeToggle = ({ isDark, toggle, T }) => (
  <button
    onClick={toggle}
    title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
    style={{
      display: 'flex', alignItems: 'center', gap: 6,
      padding: '6px 12px', borderRadius: 20,
      border: `1px solid ${isDark ? T.b2 : T.b}`,
      background: isDark ? T.s : T.s,
      color: isDark ? T.a : T.t2,
      fontSize: 11, fontWeight: 700, cursor: 'pointer',
      userSelect: 'none',
    }}
    onMouseEnter={e => {
      e.currentTarget.style.borderColor = T.c;
      e.currentTarget.style.color = T.c;
    }}
    onMouseLeave={e => {
      e.currentTarget.style.borderColor = isDark ? T.b2 : T.b;
      e.currentTarget.style.color = isDark ? T.a : T.t2;
    }}
  >
    {/* Track */}
    <div style={{
      width: 32, height: 17, borderRadius: 9,
      background: isDark ? T.b2 : `${T.c}33`,
      border: `1px solid ${isDark ? T.b : T.c}55`,
      position: 'relative',
      transition: 'background .25s',
    }}>
      {/* Thumb */}
      <div style={{
        position: 'absolute',
        top: 2, left: isDark ? 2 : 15,
        width: 11, height: 11, borderRadius: '50%',
        background: isDark ? T.t3 : T.c,
        transition: 'left .25s, background .25s',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        {isDark
          ? <FaMoon size={6} color="#fff" />
          : <FaSun size={6} color="#fff" />
        }
      </div>
    </div>
    <span style={{ fontSize: 10, letterSpacing: '.3px' }}>
      {isDark ? 'Dark' : 'Light'}
    </span>
  </button>
);

/* ── small helpers ── */
const IconBtn = ({ onClick, children, title, T }) => (
  <button onClick={onClick} title={title} style={{
    color: T.t3, background: T.s, border: `1px solid ${T.b}`,
    padding: '7px 9px', borderRadius: 8, cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  }}
    onMouseEnter={e => { e.currentTarget.style.color = T.c; e.currentTarget.style.borderColor = `${T.c}55`; }}
    onMouseLeave={e => { e.currentTarget.style.color = T.t3; e.currentTarget.style.borderColor = T.b; }}
  >
    {children}
  </button>
);

const NavLink = ({ to, label, active, icon, T }) => (
  <Link to={to} style={{ textDecoration: 'none' }}>
    <div style={{
      display: 'flex', alignItems: 'center', gap: 6,
      padding: '6px 12px', borderRadius: 8,
      color: active ? T.c : T.t3,
      background: active ? `${T.c}12` : 'transparent',
      borderBottom: active ? `1px solid ${T.c}44` : '1px solid transparent',
      fontSize: 12, fontWeight: 600,
    }}
      onMouseEnter={e => { if (!active) { e.currentTarget.style.color = T.t2; e.currentTarget.style.background = T.s; } }}
      onMouseLeave={e => { if (!active) { e.currentTarget.style.color = T.t3; e.currentTarget.style.background = 'transparent'; } }}
    >
      {icon && <span style={{ fontSize: 11 }}>{icon}</span>}
      {label}
    </div>
  </Link>
);

const MobileLink = ({ to, label, onClick, accent, icon, T }) => (
  <Link to={to} onClick={onClick} style={{ textDecoration: 'none' }}>
    <div style={{
      display: 'flex', alignItems: 'center', gap: 8,
      color: accent || T.t2, fontSize: 13, fontWeight: 600,
      padding: '10px 12px', borderRadius: 8,
      background: accent ? `${accent}10` : 'transparent',
    }}>
      {icon && <span style={{ fontSize: 12 }}>{icon}</span>}
      {label}
    </div>
  </Link>
);

export default Navbar;