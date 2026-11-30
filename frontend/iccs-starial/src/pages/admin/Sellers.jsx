import { useEffect, useState } from "react";
import api from "../../api/axios";
import { useTheme, getTheme } from "../../context/ThemeContext";
import { FaStore, FaCheckCircle, FaSearch, FaEnvelope, FaSpinner } from "react-icons/fa";

const Sellers = () => {
  const { isDark } = useTheme();
  const T = getTheme(isDark);

  const [sellers, setSellers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const fetchSellers = async () => {
      try {
        const { data } = await api.get('/users');
        setSellers(data.filter(u => u.role === 'SELLER'));
      } catch {
        console.error("Failed to load sellers");
      } finally {
        setLoading(false);
      }
    };
    fetchSellers();
  }, []);

  const filtered = sellers.filter(s =>
    !search ||
    s.username?.toLowerCase().includes(search.toLowerCase()) ||
    s.email?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ background: T.bg, color: T.t, minHeight: '100vh', fontFamily: "'Space Grotesk', sans-serif", padding: 20 }}>
      {/* Header */}
      <div style={{ borderBottom: `1px solid ${T.b}`, paddingBottom: 14, marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ color: T.t, letterSpacing: '-.5px', fontSize: 22, fontWeight: 700, margin: 0 }}>Manage Sellers</h1>
          <p style={{ color: T.t3, fontFamily: 'monospace', fontSize: 10, marginTop: 2 }}>verified sellers · vendor network</p>
        </div>
        <div style={{ background: T.s, border: `1px solid ${T.b2}`, color: T.c, padding: '6px 14px', borderRadius: 8, fontSize: 11, fontFamily: 'monospace', fontWeight: 700 }}>
          ◉ {sellers.length} active
        </div>
      </div>

      {/* Table Card */}
      <div style={{ background: T.s, border: `1px solid ${T.b}`, borderRadius: 12, overflow: 'hidden' }}>
        {/* Search bar */}
        <div style={{ background: T.bg3, borderBottom: `1px solid ${T.b}`, padding: '10px 14px' }}>
          <div style={{ background: T.bg2, border: `1px solid ${T.b2}`, display: 'flex', alignItems: 'center', gap: 8, borderRadius: 8, padding: '6px 12px', maxWidth: 280 }}>
            <FaSearch style={{ color: T.t3, fontSize: 11 }} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search sellers…"
              style={{ background: 'transparent', color: T.t, border: 'none', outline: 'none', fontSize: 13, flex: 1, fontFamily: 'inherit' }}
            />
          </div>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '56px 0' }}>
            <FaSpinner style={{ color: T.c, fontSize: 22, animation: 'spin 1s linear infinite' }} />
            <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
          </div>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: T.bg3, borderBottom: `1px solid ${T.b}` }}>
                {['ID', 'Seller Details', 'Location', 'Status'].map(h => (
                  <th key={h} style={{ color: T.t3, padding: '8px 14px', textAlign: 'left', fontSize: 9, fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(seller => (
                <tr
                  key={seller.id}
                  style={{ borderBottom: `1px solid ${T.b}`, transition: 'background .1s' }}
                  onMouseEnter={e => e.currentTarget.style.background = T.bg3}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <td style={{ padding: '10px 14px', color: T.t3, fontFamily: 'monospace', fontSize: 10 }}>
                    {seller.id.substring?.(0, 8)}…
                  </td>
                  <td style={{ padding: '10px 14px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ width: 32, height: 32, borderRadius: '50%', background: T.bg3, border: `1px solid ${T.b2}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: T.c, fontSize: 13 }}>
                        {seller.username?.[0]?.toUpperCase()}
                      </div>
                      <div>
                        <p style={{ color: T.t, fontWeight: 600, fontSize: 12, margin: 0 }}>{seller.username}</p>
                        <p style={{ color: T.t3, fontSize: 10, fontFamily: 'monospace', margin: '2px 0 0', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <FaEnvelope size={9} />{seller.email}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: '10px 14px' }}>
                    {seller.latitude ? (
                      <span style={{ background: T.bg3, border: `1px solid ${T.b2}`, color: T.t2, padding: '2px 8px', borderRadius: 4, fontSize: 10, fontFamily: 'monospace' }}>
                        Lat:{seller.latitude.toFixed(2)}
                      </span>
                    ) : (
                      <span style={{ color: T.t3, fontSize: 10 }}>—</span>
                    )}
                  </td>
                  <td style={{ padding: '10px 14px' }}>
                    <span style={{ background: '#00E87A22', color: '#00E87A', fontSize: 9, fontWeight: 700, fontFamily: 'monospace', padding: '2px 8px', borderRadius: 4, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <FaCheckCircle size={9} /> Active
                    </span>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && !loading && (
                <tr>
                  <td colSpan="4" style={{ padding: 24, textAlign: 'center', color: T.t3, fontSize: 13 }}>
                    No active sellers found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default Sellers;