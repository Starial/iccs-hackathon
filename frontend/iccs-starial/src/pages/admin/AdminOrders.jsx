import { useState, useEffect, useCallback } from "react";
import { useTheme, getTheme } from "../../context/ThemeContext";
import { FaClock, FaCheck, FaTimes, FaSearch, FaBoxOpen, FaTruck, FaShippingFast, FaUndo } from "react-icons/fa";

const API = "/api";

const AdminOrders = () => {
  const { isDark } = useTheme();
  const T = getTheme(isDark);

  const [orders, setOrders]     = useState([]);
  const [stats, setStats]       = useState({});
  const [search, setSearch]     = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  // ── Fetch stats ──────────────────────────────────────────────────────────
  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch(`${API}/admin/orders/stats`, { credentials: "include" });
      if (res.ok) setStats(await res.json());
    } catch (_) {}
  }, []);

  // ── Fetch orders (optionally filtered by status) ─────────────────────────
  const fetchOrders = useCallback(async (status = "") => {
    setLoading(true);
    setError(null);
    try {
      const url = status
        ? `${API}/admin/orders?status=${encodeURIComponent(status)}`
        : `${API}/admin/orders`;
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setOrders(Array.isArray(data) ? data : []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
    fetchOrders(statusFilter);
  }, [fetchStats, fetchOrders, statusFilter]);

  // ── Search (live search via API) ─────────────────────────────────────────
  useEffect(() => {
    if (!search.trim()) return;
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`${API}/admin/orders/search?q=${encodeURIComponent(search)}`, {
          credentials: "include",
        });
        if (res.ok) {
          const data = await res.json();
          setOrders(Array.isArray(data) ? data : []);
        }
      } catch (_) {}
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  // Reset to full list when search cleared
  useEffect(() => {
    if (search.trim() === "") fetchOrders(statusFilter);
  }, [search, statusFilter, fetchOrders]);

  // ── Update order status ───────────────────────────────────────────────────
  const updateStatus = async (orderId, newStatus) => {
    setUpdatingId(orderId);
    try {
      const res = await fetch(`${API}/admin/orders/${orderId}/status`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setOrders(prev =>
          prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o)
        );
        fetchStats();
      }
    } catch (_) {}
    setUpdatingId(null);
  };

  // ── Helpers ───────────────────────────────────────────────────────────────
  const statusStyle = (s) => {
    const map = {
      DELIVERED:  { bg: `${T.g}22`,  color: T.g },
      CONFIRMED:  { bg: `${T.g}18`,  color: T.g },
      PENDING:    { bg: `${T.a}22`,  color: T.a },
      PROCESSING: { bg: `${T.c}22`,  color: T.c },
      SHIPPED:    { bg: `${T.c}22`,  color: T.c },
      CANCELLED:  { bg: `${T.r}22`,  color: T.r },
      RETURNED:   { bg: `${T.r}18`,  color: T.r },
      REFUNDED:   { bg: `${T.r}14`,  color: T.r },
    };
    return map[s] || { bg: `${T.t3}22`, color: T.t3 };
  };

  const fmtDate = (d) => {
    if (!d) return "—";
    const dt = new Date(d);
    return isNaN(dt) ? d : dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  };

  const STATS_CARDS = [
    { label: "Today's Orders", value: stats.todayOrders  ?? "—", color: T.c,  icon: <FaBoxOpen /> },
    { label: "Pending",        value: stats.pendingOrders ?? "—", color: T.a,  icon: <FaClock /> },
    { label: "Delivered",      value: stats.deliveredOrders ?? "—", color: T.g, icon: <FaCheck /> },
    { label: "Cancelled",      value: stats.cancelledOrders ?? "—", color: T.r, icon: <FaTimes /> },
  ];

  const STATUS_OPTIONS = [
    "", "PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "RETURNED", "REFUNDED",
  ];

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div style={{ background: T.bg, color: T.t, minHeight: "100vh", fontFamily: "'Space Grotesk', sans-serif", padding: 24 }}>
      <h1 style={{ fontSize: 22, fontWeight: 700, color: T.t, marginBottom: 20, letterSpacing: "-.5px" }}>
        Manage Orders
      </h1>

      {/* Stats Row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 16, marginBottom: 24 }}>
        {STATS_CARDS.map(stat => (
          <div key={stat.label} style={{ background: T.s, border: `1px solid ${T.b}`, borderRadius: 12, padding: 16, display: "flex", justifyContent: "space-between", alignItems: "center", position: "relative", overflow: "hidden" }}>
            <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, background: `linear-gradient(90deg, transparent, ${stat.color}, transparent)` }} />
            <div>
              <h3 style={{ fontSize: 24, fontWeight: 700, color: stat.color, margin: 0, fontFamily: "monospace" }}>{stat.value}</h3>
              <p style={{ fontSize: 11, color: T.t3, margin: "4px 0 0" }}>{stat.label}</p>
            </div>
            <div style={{ fontSize: 32, color: stat.color, opacity: 0.2 }}>{stat.icon}</div>
          </div>
        ))}
      </div>

      {/* Orders Table Card */}
      <div style={{ background: T.s, border: `1px solid ${T.b}`, borderRadius: 12, overflow: "hidden" }}>
        {/* Toolbar */}
        <div style={{ padding: "12px 16px", borderBottom: `1px solid ${T.b}`, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <h3 style={{ fontWeight: 700, color: T.t, margin: 0, fontSize: 14 }}>All Orders</h3>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {/* Status filter */}
            <select
              value={statusFilter}
              onChange={e => { setStatusFilter(e.target.value); setSearch(""); }}
              style={{ background: T.bg3, border: `1px solid ${T.b2}`, color: T.t, borderRadius: 8, padding: "6px 10px", fontSize: 12, outline: "none", fontFamily: "inherit", cursor: "pointer" }}
            >
              {STATUS_OPTIONS.map(s => (
                <option key={s} value={s}>{s || "All Statuses"}</option>
              ))}
            </select>

            {/* Search */}
            <div style={{ position: "relative" }}>
              <input
                placeholder="Search orders..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ background: T.bg3, border: `1px solid ${T.b2}`, color: T.t, borderRadius: 8, padding: "6px 12px 6px 30px", fontSize: 12, outline: "none", fontFamily: "inherit" }}
              />
              <FaSearch style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: T.t3, fontSize: 11 }} />
            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div style={{ padding: "12px 16px", color: T.r, fontSize: 13 }}>
            Failed to load orders: {error}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div style={{ padding: "32px 16px", textAlign: "center", color: T.t3, fontSize: 13 }}>
            Loading orders…
          </div>
        )}

        {/* Table */}
        {!loading && !error && (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: T.bg3, borderBottom: `1px solid ${T.b}` }}>
                  {["Order ID", "Customer", "Items", "Total", "Payment", "Date", "Status", "Action"].map((h, i) => (
                    <th key={h} style={{ padding: "10px 16px", color: T.t3, fontSize: 9, fontWeight: 700, textTransform: "uppercase", letterSpacing: "1px", textAlign: i >= 6 ? "right" : "left", whiteSpace: "nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ padding: "32px 16px", textAlign: "center", color: T.t3, fontSize: 13 }}>
                      No orders found
                    </td>
                  </tr>
                ) : orders.map(order => {
                  const st = statusStyle(order.status);
                  const itemSummary = order.items
                    ? order.items.map(i => i.productName || i.name || "Item").join(", ")
                    : "—";
                  return (
                    <tr
                      key={order.id}
                      style={{ borderBottom: `1px solid ${T.b}`, transition: "background .1s" }}
                      onMouseEnter={e => e.currentTarget.style.background = T.bg3}
                      onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                    >
                      <td style={{ padding: "12px 16px", fontWeight: 700, color: T.c, fontFamily: "monospace", fontSize: 12, whiteSpace: "nowrap" }}>#{order.id}</td>
                      <td style={{ padding: "12px 16px", fontWeight: 600, color: T.t, fontSize: 13, whiteSpace: "nowrap" }}>
                        {order.email || order.userId || "—"}
                      </td>
                      <td style={{ padding: "12px 16px", color: T.t2, fontSize: 12, maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {itemSummary}
                      </td>
                      <td style={{ padding: "12px 16px", fontWeight: 700, color: T.t, fontSize: 13, whiteSpace: "nowrap" }}>
                        ₹{order.finalTotal ?? order.total ?? "—"}
                      </td>
                      <td style={{ padding: "12px 16px", fontSize: 11, color: T.t2, whiteSpace: "nowrap" }}>
                        {order.paymentMethod || "—"}
                      </td>
                      <td style={{ padding: "12px 16px", fontSize: 11, color: T.t3, whiteSpace: "nowrap" }}>
                        {fmtDate(order.dateAdded)}
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "right" }}>
                        <span style={{ background: st.bg, color: st.color, fontSize: 9, fontWeight: 700, fontFamily: "monospace", padding: "3px 8px", borderRadius: 4 }}>
                          {order.status}
                        </span>
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "right" }}>
                        <select
                          disabled={updatingId === order.id}
                          value={order.status}
                          onChange={e => updateStatus(order.id, e.target.value)}
                          style={{ background: T.bg3, border: `1px solid ${T.b2}`, color: T.t, borderRadius: 6, padding: "4px 8px", fontSize: 11, outline: "none", fontFamily: "inherit", cursor: "pointer", opacity: updatingId === order.id ? 0.5 : 1 }}
                        >
                          {["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED", "RETURNED", "REFUNDED"].map(s => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminOrders;