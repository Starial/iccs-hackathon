import { useState } from "react";
import { useTheme, getTheme } from "../../context/ThemeContext";
import { FaEdit, FaTrash, FaBan, FaPlus, FaSearch } from "react-icons/fa";

const Brands = () => {
  const { isDark } = useTheme();
  const T = getTheme(isDark);

  const [brands] = useState([
    { id: 1, name: "Novelty Dresses",     image: "https://placehold.co/50x50?text=ND", status: "Active" },
    { id: 2, name: "Hawa Mahal",          image: null,                                  status: "Active" },
    { id: 3, name: "Arihant Publications",image: "https://placehold.co/50x50?text=AP", status: "Active" },
    { id: 4, name: "Oswaal",              image: "https://placehold.co/50x50?text=OB", status: "Active" },
    { id: 5, name: "Classmate",           image: "https://placehold.co/50x50?text=CM", status: "Active" },
  ]);
  const [search, setSearch] = useState('');

  const filtered = brands.filter(b => b.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div style={{ background: T.bg, color: T.t, minHeight: '100vh', fontFamily: "'Space Grotesk', sans-serif", padding: 20 }}>
      {/* Header */}
      <div style={{ borderBottom: `1px solid ${T.b}`, paddingBottom: 14, marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ color: T.t, letterSpacing: '-.5px', fontSize: 22, fontWeight: 700, margin: 0 }}>Manage Brands</h1>
          <p style={{ color: T.t3, fontFamily: 'monospace', fontSize: 10, marginTop: 2 }}>brand registry · catalog</p>
        </div>
        <button style={{ background: T.c, color: '#000', fontSize: 13, fontWeight: 700, padding: '8px 16px', borderRadius: 12, border: 'none', display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontFamily: 'inherit' }}>
          <FaPlus /> Add Brand
        </button>
      </div>

      {/* Table Card */}
      <div style={{ background: T.s, border: `1px solid ${T.b}`, borderRadius: 12, overflow: 'hidden' }}>
        {/* Search */}
        <div style={{ background: T.bg3, borderBottom: `1px solid ${T.b}`, padding: '10px 14px' }}>
          <div style={{ background: T.bg2, border: `1px solid ${T.b2}`, display: 'flex', alignItems: 'center', gap: 8, borderRadius: 8, padding: '6px 12px', maxWidth: 280 }}>
            <FaSearch style={{ color: T.t3, fontSize: 11 }} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search brands…"
              style={{ background: 'transparent', color: T.t, border: 'none', outline: 'none', fontSize: 13, flex: 1, fontFamily: 'inherit' }}
            />
          </div>
        </div>

        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: T.bg3, borderBottom: `1px solid ${T.b}` }}>
              {['ID', 'Name', 'Image', 'Status', 'Action'].map(h => (
                <th key={h} style={{ color: T.t3, padding: '8px 14px', textAlign: 'left', fontSize: 9, fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map(brand => (
              <tr
                key={brand.id}
                style={{ borderBottom: `1px solid ${T.b}`, transition: 'background .1s' }}
                onMouseEnter={e => e.currentTarget.style.background = T.bg3}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <td style={{ padding: '10px 14px', color: T.t3, fontFamily: 'monospace', fontSize: 10 }}>{brand.id}</td>
                <td style={{ padding: '10px 14px', fontWeight: 600, color: T.t }}>{brand.name}</td>
                <td style={{ padding: '10px 14px' }}>
                  {brand.image ? (
                    <img src={brand.image} alt={brand.name} style={{ height: 36, width: 36, objectFit: 'contain', borderRadius: 6, border: `1px solid ${T.b2}`, background: T.bg3, padding: 2 }} />
                  ) : (
                    <div style={{ height: 36, width: 36, background: T.bg3, border: `1px solid ${T.b2}`, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 6, fontSize: 7, color: T.t3, fontWeight: 700 }}>
                      NO IMG
                    </div>
                  )}
                </td>
                <td style={{ padding: '10px 14px' }}>
                  <span style={{ background: '#00E87A22', color: '#00E87A', fontSize: 9, fontWeight: 700, fontFamily: 'monospace', padding: '2px 8px', borderRadius: 4 }}>
                    {brand.status}
                  </span>
                </td>
                <td style={{ padding: '10px 14px' }}>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button style={{ background: '#00E87A22', border: '1px solid #00E87A', color: '#00E87A', padding: '5px 8px', borderRadius: 6, cursor: 'pointer' }}><FaEdit size={11} /></button>
                    <button style={{ background: '#FF335522', border: `1px solid #FF3355`, color: '#FF3355', padding: '5px 8px', borderRadius: 6, cursor: 'pointer' }}><FaTrash size={11} /></button>
                    <button style={{ background: `${T.a}22`, border: `1px solid ${T.a}`, color: T.a, padding: '5px 8px', borderRadius: 6, cursor: 'pointer' }}><FaBan size={11} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Brands;