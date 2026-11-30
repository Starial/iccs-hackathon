import { useEffect, useState } from "react";
import api from "../../api/axios";
import { toast } from "react-toastify";
import { useTheme, getTheme } from "../../context/ThemeContext";
import { FaTrash, FaPlus, FaSearch, FaLayerGroup, FaSpinner } from "react-icons/fa";

const Categories = () => {
  const { isDark } = useTheme();
  const T = getTheme(isDark);

  const IS = {
    background: T.bg3, border: `1px solid ${T.b2}`, color: T.t,
    fontFamily: 'inherit', outline: 'none', width: '100%',
    padding: '8px 11px', borderRadius: 8, fontSize: 12,
  };

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [newCat, setNewCat] = useState({ name: "", parentId: "" });

  useEffect(() => { fetchCategories(); }, []);

  const fetchCategories = async () => {
    try {
      const { data } = await api.get('/categories');
      setCategories(data);
    } catch {
      console.error("Failed to load categories");
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/categories', { name: newCat.name, parent: newCat.parentId ? { id: newCat.parentId } : null });
      toast.success("Category Created!");
      setShowModal(false);
      setNewCat({ name: "", parentId: "" });
      fetchCategories();
    } catch {
      toast.error("Failed to create category");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this category?")) return;
    try {
      await api.delete(`/categories/${id}`);
      setCategories(prev => prev.filter(c => c.id !== id));
      toast.success("Category Deleted");
    } catch {
      toast.error("Delete failed");
    }
  };

  const filtered = categories.filter(c => c.name?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div style={{ background: T.bg, color: T.t, minHeight: '100vh', fontFamily: "'Space Grotesk', sans-serif", padding: 20 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: `1px solid ${T.b}`, paddingBottom: 14, marginBottom: 20 }}>
        <div>
          <h1 style={{ color: T.t, letterSpacing: '-.5px', fontSize: 22, fontWeight: 700, margin: 0 }}>Manage Categories</h1>
          <p style={{ color: T.t3, fontFamily: 'monospace', fontSize: 10, marginTop: 2 }}>product taxonomy · hierarchy</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          style={{ background: T.c, color: '#000', padding: '8px 16px', borderRadius: 12, fontWeight: 700, border: 'none', display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}
        >
          <FaPlus /> Add Category
        </button>
      </div>

      {/* Table Card */}
      <div style={{ background: T.s, border: `1px solid ${T.b}`, borderRadius: 12, overflow: 'hidden' }}>
        {/* Search */}
        <div style={{ background: T.bg3, borderBottom: `1px solid ${T.b}`, padding: '10px 14px' }}>
          <div style={{ background: T.bg2, border: `1px solid ${T.b2}`, display: 'flex', alignItems: 'center', gap: 8, borderRadius: 8, padding: '6px 12px', maxWidth: 320 }}>
            <FaSearch style={{ color: T.t3, fontSize: 11 }} />
            <input
              placeholder="Search categories…"
              style={{ background: 'transparent', color: T.t, border: 'none', outline: 'none', fontSize: 13, flex: 1, fontFamily: 'inherit' }}
              value={search}
              onChange={e => setSearch(e.target.value)}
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
                {['ID', 'Name', 'Parent', 'Actions'].map((h, i) => (
                  <th key={h} style={{ color: T.t3, padding: '8px 14px', textAlign: i === 3 ? 'right' : 'left', fontSize: 9, fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(cat => (
                <tr
                  key={cat.id}
                  style={{ borderBottom: `1px solid ${T.b}`, transition: 'background .1s' }}
                  onMouseEnter={e => e.currentTarget.style.background = T.bg3}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <td style={{ padding: '10px 14px', color: T.t3, fontFamily: 'monospace', fontSize: 10 }}>#{cat.id}</td>
                  <td style={{ padding: '10px 14px', color: T.t, fontWeight: 600 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <FaLayerGroup style={{ color: T.c, opacity: 0.5 }} />
                      {cat.name}
                    </div>
                  </td>
                  <td style={{ padding: '10px 14px' }}>
                    {cat.parent ? (
                      <span style={{ background: T.bg3, border: `1px solid ${T.b2}`, color: T.t2, padding: '2px 8px', borderRadius: 4, fontSize: 10, fontFamily: 'monospace' }}>
                        {cat.parent.name}
                      </span>
                    ) : (
                      <span style={{ color: T.t3, fontSize: 10, fontFamily: 'monospace' }}>Root</span>
                    )}
                  </td>
                  <td style={{ padding: '10px 14px', textAlign: 'right' }}>
                    <button
                      onClick={() => handleDelete(cat.id)}
                      style={{ background: '#FF335522', border: `1px solid #FF3355`, color: '#FF3355', padding: '5px 8px', borderRadius: 6, cursor: 'pointer' }}
                    >
                      <FaTrash size={11} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 16, backdropFilter: 'blur(4px)' }}>
          <div style={{ background: T.s, border: `1px solid ${T.b2}`, width: '100%', maxWidth: 440, borderRadius: 16, overflow: 'hidden' }}>
            <div style={{ background: T.bg3, borderBottom: `1px solid ${T.b}`, padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ color: T.c, fontWeight: 700, fontSize: 14, margin: 0 }}>Add Category</h2>
              <button onClick={() => setShowModal(false)} style={{ color: T.t3, background: 'none', border: 'none', cursor: 'pointer', fontSize: 16 }}>✕</button>
            </div>
            <form onSubmit={handleCreate} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ color: T.t3, display: 'block', fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: 6 }}>Name</label>
                <input style={IS} value={newCat.name} onChange={e => setNewCat({ ...newCat, name: e.target.value })} required autoFocus />
              </div>
              <div>
                <label style={{ color: T.t3, display: 'block', fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1.5px', marginBottom: 6 }}>Parent</label>
                <select style={{ ...IS, cursor: 'pointer' }} value={newCat.parentId} onChange={e => setNewCat({ ...newCat, parentId: e.target.value })}>
                  <option value="">None (Root)</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div style={{ display: 'flex', gap: 8, paddingTop: 4 }}>
                <button type="button" onClick={() => setShowModal(false)} style={{ flex: 1, background: T.s, border: `1px solid ${T.b2}`, color: T.t2, fontWeight: 700, padding: '10px 0', borderRadius: 12, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
                <button type="submit" style={{ flex: 1, background: T.c, color: '#000', fontWeight: 700, padding: '10px 0', borderRadius: 12, fontSize: 13, border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}>Create</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Categories;