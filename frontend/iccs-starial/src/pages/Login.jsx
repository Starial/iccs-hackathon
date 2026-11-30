import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme, getTheme } from '../context/ThemeContext';
import { toast } from 'react-toastify';
import api from '../api/axios';
import {
  FaGoogle, FaRocket, FaShieldAlt, FaBoxOpen, FaStore,
  FaEnvelope, FaPhone, FaLock, FaEye, FaEyeSlash, FaSpinner,
} from 'react-icons/fa';

const FEATURES = (T) => [
  { icon: <FaStore />, color: T.c, title: 'Multi-vendor marketplace', desc: 'Buy & sell from verified vendors' },
  { icon: <FaBoxOpen />, color: T.g, title: 'Track your orders', desc: 'Real-time status updates' },
  { icon: <FaShieldAlt />, color: T.p, title: 'Secure transactions', desc: 'End-to-end encrypted payments' },
];

const TABS = [
  { id: 'google', label: 'Google' },
  { id: 'email',  label: 'Email' },
  { id: 'phone',  label: 'Phone' },
];

const InputField = ({ icon, type, placeholder, value, onChange, T, rightSlot }) => (
  <div style={{
    display: 'flex', alignItems: 'center', gap: 10,
    background: T.bg2, border: `1px solid ${T.b2}`,
    borderRadius: 10, padding: '11px 14px',
  }}>
    <span style={{ color: T.t3, fontSize: 13, flexShrink: 0 }}>{icon}</span>
    <input
      type={type}
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      style={{
        flex: 1, background: 'transparent', border: 'none', outline: 'none',
        color: T.t, fontSize: 13, fontFamily: 'inherit',
      }}
    />
    {rightSlot}
  </div>
);

const Login = () => {
  const { loginGoogle, loginDirect } = useAuth();
  const { isDark } = useTheme();
  const T = getTheme(isDark);
  const navigate = useNavigate();

  const [tab, setTab] = useState('google');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  const redirectAfterLogin = (role) => {
    if (role === 'SELLER') navigate('/seller/dashboard');
    else if (role === 'ADMIN') navigate('/admin/dashboard');
    else navigate('/');
  };

  const handleEmailLogin = async () => {
    if (!email || !password) { toast.error('Enter email and password'); return; }
    setLoading(true);
    try {
      const { data } = await api.post('/customer/login', { email, password });
      loginDirect(data.token, data.customer);
      toast.success('Login successful!');
      redirectAfterLogin(data.customer.role);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handlePhoneLogin = async () => {
    if (!phone || !password) { toast.error('Enter phone and password'); return; }
    setLoading(true);
    try {
      const { data } = await api.post('/customer/login/phone', { mobile: phone, password });
      loginDirect(data.token, data.customer);
      toast.success('Login successful!');
      redirectAfterLogin(data.customer.role);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const eyeBtn = (
    <button
      onClick={() => setShowPass(v => !v)}
      style={{ background: 'none', border: 'none', cursor: 'pointer', color: T.t3, display: 'flex', alignItems: 'center', padding: 0 }}
    >
      {showPass ? <FaEyeSlash size={13} /> : <FaEye size={13} />}
    </button>
  );

  return (
    <div style={{
      minHeight: '85vh', background: T.bg,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 24, fontFamily: "'Space Grotesk', sans-serif",
    }}>
      {/* Ambient glows */}
      <div style={{ position: 'fixed', top: '10%', right: '10%', width: 400, height: 400, borderRadius: '50%', background: T.c, opacity: 0.04, filter: 'blur(100px)', pointerEvents: 'none' }} />
      <div style={{ position: 'fixed', bottom: '10%', left: '10%', width: 300, height: 300, borderRadius: '50%', background: T.p, opacity: 0.04, filter: 'blur(80px)', pointerEvents: 'none' }} />

      <div style={{ width: '100%', maxWidth: 420, position: 'relative', zIndex: 1 }}>
        <div style={{
          background: T.s, border: `1px solid ${T.b}`,
          borderRadius: 20, overflow: 'hidden',
          boxShadow: `0 24px 64px rgba(0,0,0,0.6), 0 0 0 1px ${T.b}`,
        }}>
          {/* Top accent line */}
          <div style={{ height: 3, background: `linear-gradient(90deg, ${T.c}, ${T.p}, ${T.g})` }} />

          <div style={{ padding: '32px 28px' }}>
            {/* Logo */}
            <div style={{ textAlign: 'center', marginBottom: 22 }}>
              <div style={{
                display: 'inline-flex', padding: '12px 14px', borderRadius: 14,
                background: `linear-gradient(135deg, ${T.c}22, ${T.p}22)`,
                border: `1px solid ${T.c}33`, marginBottom: 12,
              }}>
                <FaRocket size={24} color={T.c} />
              </div>
              <h1 style={{ color: T.t, fontSize: 24, fontWeight: 800, letterSpacing: '-0.5px', margin: '0 0 4px' }}>
                Welcome to Starial
              </h1>
              <p style={{ color: T.t3, fontSize: 12, margin: 0 }}>
                Sign in to manage your store, track orders, or shop smart.
              </p>
            </div>

            {/* Features */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 22 }}>
              {FEATURES(T).map(({ icon, color, title, desc }) => (
                <div key={title} style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '8px 12px', borderRadius: 10,
                  background: T.bg3, border: `1px solid ${T.b}`,
                }}>
                  <div style={{
                    width: 30, height: 30, borderRadius: 7,
                    background: `${color}18`, border: `1px solid ${color}33`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color, flexShrink: 0, fontSize: 12,
                  }}>
                    {icon}
                  </div>
                  <div>
                    <p style={{ color: T.t, fontSize: 11, fontWeight: 600, margin: 0 }}>{title}</p>
                    <p style={{ color: T.t3, fontSize: 10, margin: 0 }}>{desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Tabs */}
            <div style={{
              display: 'flex', gap: 4, background: T.bg3,
              border: `1px solid ${T.b}`, borderRadius: 10, padding: 4, marginBottom: 18,
            }}>
              {TABS.map(t => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  style={{
                    flex: 1, padding: '7px 0', borderRadius: 7,
                    border: 'none', cursor: 'pointer', fontFamily: 'inherit',
                    fontSize: 12, fontWeight: 700, transition: 'all .15s',
                    background: tab === t.id ? T.c : 'transparent',
                    color: tab === t.id ? '#000' : T.t3,
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Google Tab */}
            {tab === 'google' && (
              <button
                onClick={loginGoogle}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                  background: T.bg2, border: `1px solid ${T.b2}`,
                  color: T.t, padding: '13px 20px', borderRadius: 12,
                  fontWeight: 700, fontSize: 14, cursor: 'pointer',
                  transition: 'all 0.2s', fontFamily: 'inherit',
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = T.c; e.currentTarget.style.boxShadow = `0 0 20px ${T.c}22`; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = T.b2; e.currentTarget.style.boxShadow = 'none'; }}
              >
                <FaGoogle style={{ color: '#EA4335', fontSize: 17 }} />
                <span>Continue with Google</span>
              </button>
            )}

            {/* Email Tab */}
            {tab === 'email' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <InputField
                  icon={<FaEnvelope />}
                  type="email"
                  placeholder="Email address"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  T={T}
                />
                <InputField
                  icon={<FaLock />}
                  type={showPass ? 'text' : 'password'}
                  placeholder="Password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  T={T}
                  rightSlot={eyeBtn}
                />
                <button
                  onClick={handleEmailLogin}
                  disabled={loading}
                  style={{
                    width: '100%', padding: '13px', borderRadius: 12,
                    background: `linear-gradient(135deg, ${T.c}, ${T.p})`,
                    border: 'none', color: '#000', fontWeight: 700, fontSize: 14,
                    cursor: loading ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                    fontFamily: 'inherit', opacity: loading ? 0.7 : 1,
                    marginTop: 4,
                  }}
                >
                  {loading ? <FaSpinner style={{ animation: 'spin 1s linear infinite' }} /> : null}
                  {loading ? 'Signing in…' : 'Sign in with Email'}
                </button>
              </div>
            )}

            {/* Phone Tab */}
            {tab === 'phone' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <InputField
                  icon={<FaPhone />}
                  type="tel"
                  placeholder="Mobile number (e.g. 9876543210)"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  T={T}
                />
                <InputField
                  icon={<FaLock />}
                  type={showPass ? 'text' : 'password'}
                  placeholder="Password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  T={T}
                  rightSlot={eyeBtn}
                />
                <button
                  onClick={handlePhoneLogin}
                  disabled={loading}
                  style={{
                    width: '100%', padding: '13px', borderRadius: 12,
                    background: `linear-gradient(135deg, ${T.g}, ${T.c})`,
                    border: 'none', color: '#000', fontWeight: 700, fontSize: 14,
                    cursor: loading ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                    fontFamily: 'inherit', opacity: loading ? 0.7 : 1,
                    marginTop: 4,
                  }}
                >
                  {loading ? <FaSpinner style={{ animation: 'spin 1s linear infinite' }} /> : null}
                  {loading ? 'Signing in…' : 'Sign in with Phone'}
                </button>
              </div>
            )}

            <p style={{ textAlign: 'center', color: T.t3, fontSize: 10, marginTop: 18, lineHeight: 1.6 }}>
              By continuing, you agree to our{' '}
              <a href="#" style={{ color: T.c, textDecoration: 'none' }}>Terms of Service</a>
              {' '}and{' '}
              <a href="#" style={{ color: T.c, textDecoration: 'none' }}>Privacy Policy</a>.
            </p>
          </div>
        </div>

        <div style={{ textAlign: 'center', marginTop: 16 }}>
          <p style={{ color: T.t3, fontSize: 10, fontFamily: 'monospace', letterSpacing: '1px' }}>
            STARIAL © 2026 · SMART COMMERCE PLATFORM
          </p>
        </div>
      </div>

      <style>{`@keyframes spin { from { transform: rotate(0deg) } to { transform: rotate(360deg) } }`}</style>
    </div>
  );
};

export default Login;