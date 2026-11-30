import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider, useTheme, getTheme } from './context/ThemeContext';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useState, useEffect } from 'react';
import {
  FaPlus, FaBoxOpen, FaShoppingCart, FaWallet, FaTachometerAlt,
  FaFileAlt, FaAngleRight, FaRocket, FaChartBar, FaTruck,
  FaCog, FaSignOutAlt, FaSun, FaMoon,
} from 'react-icons/fa';
import { FaCashRegister } from 'react-icons/fa';

// --- Layouts ---
import Navbar from './components/Navbar';

// --- Public Pages ---
import Home from './pages/Home';
import Login from './pages/Login';
import ProductDetails from './pages/ProductDetails';
import LoginCallback from './pages/LoginCallback';

// --- Seller Pages ---
import ProductForm from './pages/seller/ProductForm';
import SellerDashboard from './pages/seller/SellerDashboard';
import VendorApplication from './pages/seller/VendorApplication';
import ProductsList from './pages/seller/ProductsList';
import SellerPayments from './pages/seller/Sellerpayments';

// --- Admin Pages ---
import AdminDashboard from './pages/admin/AdminDashboard';
import OrderDashboard from './pages/admin/OrderDashboard';
import Sellers from './pages/admin/Sellers';
import Categories from './pages/admin/Categories';
import Brands from './pages/admin/Brands';
import AdminPayments from './pages/admin/Adminpayments';

// ── Stub components for pages not yet created ─────────────────────────────────
const makeStub = (name) => () => {
  const { isDark } = useTheme();
  const T = getTheme(isDark);
  return (
    <div style={{ padding: 40, textAlign: 'center', color: T.t3, fontFamily: 'monospace' }}>
      <div style={{ fontSize: 32, marginBottom: 12 }}>🚧</div>
      <div style={{ fontSize: 16, fontWeight: 700, color: T.t }}>{name}</div>
      <div style={{ fontSize: 12, marginTop: 6 }}>Coming soon</div>
    </div>
  );
};
// const LoginCallback  = makeStub('Login Callback');
const Chat           = makeStub('Chat');
const Policies       = makeStub('Policies');
const ReturnRequests = makeStub('Return Requests');
const DeliveryBoys   = makeStub('Delivery Boys');
const Customers      = makeStub('Customers');
const Offers         = makeStub('Offers');
const Media          = makeStub('Media');
const Blogs          = makeStub('Blogs');
const Sliders        = makeStub('Sliders');
const Stock          = makeStub('Stock');
const Location       = makeStub('Location');
const Support        = makeStub('Support');
const PromoCodes     = makeStub('Promo Codes');
const Featured       = makeStub('Featured');

/* ─── Brand accent constants ─────────────────────────────────────────────── */
const ACCENT_C = '#00C8F5';
const ACCENT_G = '#00E87A';
const ACCENT_P = '#A855F7';
const ACCENT_R = '#FF3355';

/* ─── Seller nav config ──────────────────────────────────────────────────── */
const NAV_SECTIONS = [
  { group: 'OVERVIEW', items: [
    { id: 'dashboard',   label: 'Command Center',     icon: <FaTachometerAlt />, path: '/seller/dashboard' },
  ]},
  { group: 'PRODUCTS', items: [
    { id: 'add-product', label: 'Add Product',         icon: <FaPlus />,         accent: ACCENT_C, path: '/seller/add-product' },
    { id: 'products',    label: 'My Products',         icon: <FaBoxOpen />,      path: '/seller/products' },
    { id: 'pos',         label: 'POS Terminal',        icon: <FaCashRegister />, accent: ACCENT_G, path: '/seller/dashboard?section=pos' },
  ]},
  { group: 'ORDERS', items: [
    { id: 'orders',      label: 'My Orders',           icon: <FaShoppingCart />, path: '/seller/orders' },
    { id: 'tracking',    label: 'Shipment Tracking',   icon: <FaTruck />,        path: '/seller/dashboard?section=tracking' },
  ]},
  { group: 'FINANCE', items: [
    { id: 'payments',    label: 'Payments & Earnings', icon: <FaWallet />,       path: '/seller/payments' },
    { id: 'analytics',   label: 'Sales Analytics',     icon: <FaChartBar />,     path: '/seller/dashboard?section=analytics' },
  ]},
  { group: 'PROFILE', items: [
    { id: 'vendor-app',  label: 'Vendor Application',  icon: <FaFileAlt />,      path: '/become-seller' },
    { id: 'settings',    label: 'Settings',            icon: <FaCog />,          path: '/seller/dashboard?section=settings' },
  ]},
];


/* ─── Theme toggle (floating pill, bottom-right) ─────────────────────────── */
const ThemeToggle = () => {
  const { isDark, toggleTheme } = useTheme();
  const [hov, setHov] = useState(false);
  return (
    <button
      onClick={toggleTheme}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      style={{
        position: 'fixed', bottom: 24, right: 24, zIndex: 9999,
        display: 'flex', alignItems: 'center', gap: hov ? 8 : 0,
        padding: hov ? '10px 16px' : '10px 12px',
        borderRadius: 50,
        border: `1px solid ${isDark ? ACCENT_C + '55' : ACCENT_C + '66'}`,
        background: isDark ? 'rgba(10,15,23,0.92)' : 'rgba(255,255,255,0.92)',
        backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
        color: isDark ? ACCENT_C : '#0A6EBD',
        fontWeight: 700, fontSize: 12,
        fontFamily: "'Space Grotesk', sans-serif",
        cursor: 'pointer',
        boxShadow: isDark
          ? `0 4px 20px rgba(0,0,0,0.5), 0 0 0 1px ${ACCENT_C}22`
          : `0 4px 20px rgba(0,0,0,0.12), 0 0 0 1px ${ACCENT_C}33`,
        transition: 'all 0.22s ease',
        whiteSpace: 'nowrap', overflow: 'hidden',
        maxWidth: hov ? 160 : 44,
      }}
    >
      {isDark ? <FaSun size={16} style={{ flexShrink: 0 }} /> : <FaMoon size={16} style={{ flexShrink: 0 }} />}
      <span style={{
        opacity: hov ? 1 : 0,
        maxWidth: hov ? 100 : 0,
        overflow: 'hidden', transition: 'all 0.22s ease',
        display: 'inline-block', whiteSpace: 'nowrap',
      }}>
        {isDark ? 'Light Mode' : 'Dark Mode'}
      </span>
    </button>
  );
};

/* ─── Syncs document.body background with current theme ──────────────────── */
const BodyThemeSync = () => {
  const { isDark } = useTheme();
  const T = getTheme(isDark);
  useEffect(() => {
    document.body.style.background = T.bg;
    document.body.style.color = T.t;
    document.body.style.transition = 'background 0.25s, color 0.25s';
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
  }, [isDark, T.bg, T.t]);
  return null;
};

/* ─── Seller Sidebar ─────────────────────────────────────────────────────── */
const SellerSidebar = ({ user, logout }) => {
  const { isDark } = useTheme();
  const T = getTheme(isDark);
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const getActiveId = () => {
    const path = location.pathname;
    const section = new URLSearchParams(location.search).get('section');
    if (path === '/seller/add-product') return 'add-product';
    if (path === '/seller/products')    return 'products';
    if (path === '/seller/payments')    return 'payments';
    if (path === '/seller/orders')      return 'orders';
    if (path === '/seller/dashboard') {
      if (section === 'pos')       return 'pos';
      if (section === 'tracking')  return 'tracking';
      if (section === 'analytics') return 'analytics';
      if (section === 'settings')  return 'settings';
      return 'dashboard';
    }
    return '';
  };
  const activeId = getActiveId();

  return (
    <aside style={{
      background: T.bg2, borderRight: `1px solid ${T.b}`,
      width: collapsed ? 52 : 220, minWidth: collapsed ? 52 : 220,
      display: 'flex', flexDirection: 'column',
      transition: 'width .2s ease, min-width .2s ease',
      overflow: 'hidden', zIndex: 30, flexShrink: 0, height: '100%',
    }}>
      {/* Logo */}
      <div style={{ borderBottom: `1px solid ${T.b}`, padding: '14px 12px', display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
        <div style={{ width: 28, height: 28, borderRadius: 7, background: `linear-gradient(135deg,${ACCENT_C},${ACCENT_P})`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <FaRocket size={12} color="#fff" />
        </div>
        {!collapsed && (
          <div>
            <div style={{ color: T.t, fontWeight: 700, fontSize: 13, letterSpacing: '-.3px', lineHeight: 1 }}>Starial</div>
            <div style={{ color: T.t3, fontSize: 8, fontFamily: 'monospace', letterSpacing: '1px' }}>SELLER PANEL</div>
          </div>
        )}
        <button onClick={() => setCollapsed(v => !v)}
          style={{ marginLeft: 'auto', color: T.t3, background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: 0 }}>
          <FaAngleRight size={12} style={{ transform: collapsed ? 'rotate(0deg)' : 'rotate(180deg)', transition: 'transform .2s' }} />
        </button>
      </div>

      {/* Nav items */}
      <div style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', padding: '6px 0' }}>
        {NAV_SECTIONS.map(section => (
          <div key={section.group}>
            {!collapsed && (
              <div style={{ color: T.t3, fontSize: 9, fontWeight: 600, letterSpacing: '1.8px', textTransform: 'uppercase', padding: '10px 12px 3px' }}>
                {section.group}
              </div>
            )}
            {collapsed && <div style={{ height: 6 }} />}
            {section.items.map(item => {
              const isActive = activeId === item.id;
              const accent   = item.accent || ACCENT_C;
              return (
                <button key={item.id}
                  onClick={() => navigate(item.path)}
                  title={collapsed ? item.label : ''}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    padding: collapsed ? '8px 0' : '7px 12px',
                    justifyContent: collapsed ? 'center' : 'flex-start',
                    width: '100%', border: 'none', cursor: 'pointer',
                    background:  isActive ? `${accent}15` : 'transparent',
                    color:       isActive ? accent : T.t3,
                    fontSize: 12, fontWeight: isActive ? 700 : 500,
                    borderLeft: isActive ? `2px solid ${accent}` : '2px solid transparent',
                    transition: 'all .15s', fontFamily: 'inherit',
                  }}
                  onMouseEnter={e => { if (!isActive) { e.currentTarget.style.background = T.s; e.currentTarget.style.color = T.t2; } }}
                  onMouseLeave={e => { if (!isActive) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = T.t3; } }}
                >
                  <span style={{ fontSize: 13, flexShrink: 0 }}>{item.icon}</span>
                  {!collapsed && (
                    <span style={{ flex: 1, textAlign: 'left', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* User footer */}
      {!collapsed && user && (
        <div style={{ borderTop: `1px solid ${T.b}`, padding: '10px 12px', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <div style={{ width: 28, height: 28, borderRadius: '50%', background: `linear-gradient(135deg,${ACCENT_C},${ACCENT_P})`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#000', fontWeight: 700, fontSize: 12, flexShrink: 0 }}>
              {(user.username || user.email || 'S')[0].toUpperCase()}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ color: T.t, fontSize: 11, fontWeight: 700, lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {user.username || user.email?.split('@')[0]}
              </div>
              <div style={{ color: ACCENT_C, fontSize: 9, fontFamily: 'monospace' }}>SELLER</div>
            </div>
          </div>
          <button onClick={logout} style={{
            display: 'flex', alignItems: 'center', gap: 6, width: '100%',
            padding: '6px 10px', borderRadius: 6,
            border: `1px solid ${ACCENT_R}33`, background: `${ACCENT_R}10`, color: ACCENT_R,
            fontSize: 11, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
          }}>
            <FaSignOutAlt size={11} /> Logout
          </button>
        </div>
      )}
      {collapsed && user && (
        <div style={{ borderTop: `1px solid ${T.b}`, padding: '10px 0', display: 'flex', justifyContent: 'center', flexShrink: 0 }}>
          <button onClick={logout} title="Logout"
            style={{ background: 'none', border: 'none', color: ACCENT_R, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 4 }}>
            <FaSignOutAlt size={14} />
          </button>
        </div>
      )}
    </aside>
  );
};

/* ─── Seller Shell ───────────────────────────────────────────────────────── */
const SellerShell = ({ children }) => {
  const { user, logout } = useAuth();
  const { isDark } = useTheme();
  const T = getTheme(isDark);
  return (
    <div style={{
      display: 'flex', height: '100vh', overflow: 'hidden',
      background: T.bg, fontFamily: "'Space Grotesk',sans-serif",
      color: T.t, WebkitFontSmoothing: 'antialiased',
    }}>
      <style>{`
        @keyframes spin { from { transform:rotate(0deg) } to { transform:rotate(360deg) } }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width:3px; height:3px; }
        ::-webkit-scrollbar-thumb { background:${T.b}; border-radius:2px; }
        select option { background:${T.s}; color:${T.t}; }
      `}</style>
      <SellerSidebar user={user} logout={logout} />
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
        {children}
      </div>
    </div>
  );
};

/* ─── Orders wrapper (SellerShell + OrderDashboard) ─────────────────────── */
const SellerOrdersPage = () => (
  <SellerShell>
    <OrderDashboard isAdmin={false} />
  </SellerShell>
);

/* ─── Route Guard ────────────────────────────────────────────────────────── */
const ProtectedRoute = ({ children, roles }) => {
  const { user, role, loading } = useAuth();
  const { isDark } = useTheme();
  const T = getTheme(isDark);
  if (loading) return (
    <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: T.bg }}>
      <div style={{ width: 44, height: 44, borderRadius: '50%', border: `3px solid ${T.b}`, borderTopColor: ACCENT_C, animation: 'spin 1s linear infinite' }} />
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
  if (!user)                          return <Navigate to="/login" replace />;
  if (roles && !roles.includes(role)) return <Navigate to="/" replace />;
  return children;
};

/* ─── Layout (public pages) ──────────────────────────────────────────────── */
const Layout = ({ children }) => {
  const { isDark } = useTheme();
  const T = getTheme(isDark);
  return (
    <div style={{ background: T.bg, minHeight: '100vh', transition: 'background 0.25s' }}>
      <Navbar />
      <div style={{ paddingTop: 64 }}>{children}</div>
    </div>
  );
};

/* ─── 404 ────────────────────────────────────────────────────────────────── */
const NotFound = () => {
  const { isDark } = useTheme();
  const T = getTheme(isDark);
  return (
    <div style={{ height: '80vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
      <h1 style={{ fontSize: 72, fontWeight: 900, color: ACCENT_C, fontFamily: 'monospace', margin: 0 }}>404</h1>
      <p style={{ color: T.t3, marginTop: 8, fontSize: 16 }}>Page not found</p>
      <a href="/" style={{ marginTop: 20, background: ACCENT_C, color: '#000', padding: '10px 24px', borderRadius: 8, fontWeight: 700, textDecoration: 'none' }}>Go Home</a>
    </div>
  );
};

/* ─── AppRoutes ──────────────────────────────────────────────────────────── */
function AppRoutes() {
  const { isDark } = useTheme();
  return (
    <>
      <BodyThemeSync />
      <Routes>
        {/* PUBLIC */}
        <Route path="/"               element={<Layout><Home /></Layout>} />
        <Route path="/login"          element={<Layout><Login /></Layout>} />
        <Route path="/product/:id"    element={<Layout><ProductDetails /></Layout>} />
        <Route path="/oauth2/redirect" element={<LoginCallback />} />

        {/* CUSTOMER */}
        <Route path="/become-seller" element={
          <ProtectedRoute roles={['CUSTOMER', 'SELLER']}>
            <Layout><VendorApplication /></Layout>
          </ProtectedRoute>
        } />

        {/* SELLER */}
        <Route path="/seller/dashboard" element={
          <ProtectedRoute roles={['SELLER']}><SellerDashboard /></ProtectedRoute>
        } />
        <Route path="/seller/add-product" element={
          <ProtectedRoute roles={['SELLER']}>
            <SellerShell><ProductForm /></SellerShell>
          </ProtectedRoute>
        } />
        <Route path="/seller/products" element={
          <ProtectedRoute roles={['SELLER']}>
            <SellerShell><ProductsList /></SellerShell>
          </ProtectedRoute>
        } />
        <Route path="/seller/payments" element={
          <ProtectedRoute roles={['SELLER']}>
            <SellerShell><SellerPayments /></SellerShell>
          </ProtectedRoute>
        } />
        {/* ✅ FIXED: /seller/orders now has SellerShell so sidebar renders */}
        <Route path="/seller/orders" element={
          <ProtectedRoute roles={['SELLER']}>
            <SellerOrdersPage />
          </ProtectedRoute>
        } />

        {/* ADMIN */}
        <Route path="/admin/dashboard" element={
          <ProtectedRoute roles={['ADMIN']}><AdminDashboard /></ProtectedRoute>
        } />
        <Route path="/admin/orders" element={
          <ProtectedRoute roles={['ADMIN']}><OrderDashboard isAdmin={true} /></ProtectedRoute>
        } />
        <Route path="/admin/payments"  element={<ProtectedRoute roles={['ADMIN']}><Layout><AdminPayments /></Layout></ProtectedRoute>} />
        <Route path="/sellers"         element={<ProtectedRoute roles={['ADMIN']}><Layout><Sellers /></Layout></ProtectedRoute>} />
        <Route path="/categories"      element={<ProtectedRoute roles={['ADMIN']}><Layout><Categories /></Layout></ProtectedRoute>} />
        <Route path="/brands"          element={<ProtectedRoute roles={['ADMIN']}><Layout><Brands /></Layout></ProtectedRoute>} />
        <Route path="/chat"            element={<ProtectedRoute roles={['ADMIN']}><Layout><Chat /></Layout></ProtectedRoute>} />
        <Route path="/policies"        element={<ProtectedRoute roles={['ADMIN']}><Layout><Policies /></Layout></ProtectedRoute>} />
        <Route path="/returns"         element={<ProtectedRoute roles={['ADMIN']}><Layout><ReturnRequests /></Layout></ProtectedRoute>} />
        <Route path="/delivery-boys"   element={<ProtectedRoute roles={['ADMIN']}><Layout><DeliveryBoys /></Layout></ProtectedRoute>} />
        <Route path="/customers"       element={<ProtectedRoute roles={['ADMIN']}><Layout><Customers /></Layout></ProtectedRoute>} />
        <Route path="/offers"          element={<ProtectedRoute roles={['ADMIN']}><Layout><Offers /></Layout></ProtectedRoute>} />
        <Route path="/media"           element={<ProtectedRoute roles={['ADMIN']}><Layout><Media /></Layout></ProtectedRoute>} />
        <Route path="/blogs"           element={<ProtectedRoute roles={['ADMIN']}><Layout><Blogs /></Layout></ProtectedRoute>} />
        <Route path="/sliders"         element={<ProtectedRoute roles={['ADMIN']}><Layout><Sliders /></Layout></ProtectedRoute>} />
        <Route path="/stock"           element={<ProtectedRoute roles={['ADMIN']}><Layout><Stock /></Layout></ProtectedRoute>} />
        <Route path="/location"        element={<ProtectedRoute roles={['ADMIN']}><Layout><Location /></Layout></ProtectedRoute>} />
        <Route path="/support"         element={<ProtectedRoute roles={['ADMIN']}><Layout><Support /></Layout></ProtectedRoute>} />
        <Route path="/promo"           element={<ProtectedRoute roles={['ADMIN']}><Layout><PromoCodes /></Layout></ProtectedRoute>} />
        <Route path="/featured"        element={<ProtectedRoute roles={['ADMIN']}><Layout><Featured /></Layout></ProtectedRoute>} />

        {/* MISC */}
        <Route path="/cart" element={<Layout><div style={{ padding: 80, textAlign: 'center', fontSize: 20, fontWeight: 700 }}>Cart Page (Coming Soon)</div></Layout>} />
        <Route path="*" element={<Layout><NotFound /></Layout>} />
      </Routes>

      <ToastContainer position="bottom-right" theme={isDark ? 'dark' : 'light'} />
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;