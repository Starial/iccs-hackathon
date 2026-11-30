import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';
import { toast } from 'react-toastify';
import {
  FaStore, FaIdCard, FaCamera, FaPaperPlane, FaClock,
  FaTimesCircle, FaCheckCircle, FaMapMarkerAlt, FaCrosshairs,
  FaChevronRight, FaChevronLeft, FaSearch, FaUniversity,
  FaLink, FaTimes, FaCheck, FaChevronDown, FaUser,
  FaCrown, FaStar, FaRocket, FaLock, FaCreditCard, FaMobileAlt,
  FaEye, FaEyeSlash, FaKey,
} from 'react-icons/fa';

/* ────────────────────────────────────────────────────────────────────────────
   CATEGORY TREE SELECTOR
──────────────────────────────────────────────────────────────────────────── */
const CategoryTreeSelector = ({ categories = [], value, onChange }) => {
  const C = '#7367F0';
  const [open, setOpen]         = useState(false);
  const [search, setSearch]     = useState('');
  const [expanded, setExpanded] = useState({});
  const wrapperRef = useRef(null);
  const searchRef  = useRef(null);

  useEffect(() => {
    const h = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  useEffect(() => { if (open && searchRef.current) searchRef.current.focus(); }, [open]);

  const tree = useMemo(() => {
    const map = {}; const roots = [];
    categories.forEach(c => { map[c.id] = { ...c, children: [] }; });
    categories.forEach(c => {
      if (c.parentId && c.parentId !== 0 && map[c.parentId]) map[c.parentId].children.push(map[c.id]);
      else roots.push(map[c.id]);
    });
    return roots;
  }, [categories]);

  const selectedSet = useMemo(() => {
    if (!value) return new Set();
    return new Set(value.split(',').map(s => s.trim()).filter(Boolean).map(Number));
  }, [value]);

  const matchesSearch = (node, q) => {
    if (!q) return true;
    if (node.name.toLowerCase().includes(q.toLowerCase())) return true;
    return node.children?.some(child => matchesSearch(child, q));
  };

  useEffect(() => {
    if (search) { const ids = {}; categories.forEach(c => { ids[c.id] = true; }); setExpanded(ids); }
  }, [search, categories]);

  const toggleExpand = (id, e) => { e.stopPropagation(); setExpanded(prev => ({ ...prev, [id]: !prev[id] })); };
  const handleSelect = (node) => {
    const next = new Set(selectedSet);
    if (next.has(node.id)) next.delete(node.id); else next.add(node.id);
    onChange([...next].join(','));
  };
  const removeChip = (id) => { const next = new Set(selectedSet); next.delete(id); onChange([...next].join(',')); };
  const getNameById = useCallback((id) => {
    const flat = (nodes) => {
      for (const n of nodes) { if (n.id === id) return n.name; if (n.children) { const r = flat(n.children); if (r) return r; } }
      return null;
    };
    return flat(tree) || `#${id}`;
  }, [tree]);

  const hasNoResults = search && tree.every(n => !matchesSearch(n, search));

  const TreeNode = ({ node, depth = 0 }) => {
    const hasChildren = node.children?.length > 0;
    const isExpanded  = expanded[node.id] ?? (depth === 0);
    const isSelected  = selectedSet.has(node.id);
    if (!matchesSearch(node, search)) return null;
    return (
      <div>
        <div className="vnd-cat-node" data-selected={String(isSelected)}
          style={{ paddingLeft: `${depth * 18 + 10}px` }} onClick={() => handleSelect(node)}>
          {depth > 0 && <span className="vnd-cat-branch">├──</span>}
          <span className={`vnd-cat-expand${!hasChildren ? ' vnd-cat-leaf' : ''}`}
            onClick={hasChildren ? (e) => toggleExpand(node.id, e) : undefined}>
            {hasChildren && (<svg width="9" height="9" viewBox="0 0 10 10" fill="currentColor">
              {isExpanded ? <polygon points="0,2 10,2 5,8" /> : <polygon points="2,0 8,5 2,10" />}
            </svg>)}
          </span>
          <span className={`vnd-cat-checkbox${isSelected ? ' vnd-cat-checked' : ''}`}>
            {isSelected && (<svg width="9" height="9" viewBox="0 0 10 10" fill="none" stroke="#fff" strokeWidth="2.2"><polyline points="1.5,5 4,7.5 8.5,2.5" /></svg>)}
          </span>
          <span className="vnd-cat-folder">
            {hasChildren ? (
              <svg width="15" height="13" viewBox="0 0 16 14" fill={isExpanded ? C : '#94a3b8'}>
                <path d="M0 2.5C0 1.12 1.12 0 2.5 0H5.5L7 2H13.5C14.88 2 16 3.12 16 4.5V11.5C16 12.88 14.88 14 13.5 14H2.5C1.12 14 0 12.88 0 11.5V2.5Z" />
              </svg>
            ) : (
              <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="#94a3b8" strokeWidth="1.2">
                <rect x="1" y="1" width="12" height="12" rx="1.5" /><line x1="1" y1="4" x2="13" y2="4" />
              </svg>
            )}
          </span>
          <span className="vnd-cat-name">{node.name}</span>
        </div>
        {hasChildren && isExpanded && (
          <div>{node.children.map(child => <TreeNode key={child.id} node={child} depth={depth + 1} />)}</div>
        )}
      </div>
    );
  };

  return (
    <>
      <style>{`
        .vnd-cat-wrapper{position:relative;font-size:13px;width:100%}
        .vnd-cat-trigger{width:100%;min-height:42px;padding:6px 10px 6px 12px;border:1.5px solid #e2e8f0;border-radius:10px;background:#f8fafc;cursor:pointer;display:flex;align-items:center;flex-wrap:wrap;gap:5px;transition:border-color .15s,box-shadow .15s;box-sizing:border-box}
        .vnd-cat-trigger:hover{border-color:${C}}.vnd-cat-trigger.is-open{border-color:${C};box-shadow:0 0 0 3px ${C}18;background:#fff}
        .vnd-cat-placeholder{color:#94a3b8;font-size:13px;flex:1}.vnd-cat-caret{margin-left:auto;color:#94a3b8;flex-shrink:0;display:flex;align-items:center}
        .vnd-cat-chip{display:inline-flex;align-items:center;gap:4px;background:${C}12;border:1px solid ${C}30;color:${C};border-radius:20px;padding:2px 8px 2px 9px;font-size:11px;font-weight:600}
        .vnd-cat-chip-x{cursor:pointer;opacity:.6;display:flex;align-items:center;transition:opacity .1s}.vnd-cat-chip-x:hover{opacity:1}
        .vnd-cat-dropdown{position:absolute;top:calc(100% + 5px);left:0;right:0;z-index:9999;background:#fff;border:1.5px solid #e2e8f0;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.12);overflow:hidden}
        .vnd-cat-search-wrap{padding:9px 12px;border-bottom:1px solid #f1f5f9;display:flex;align-items:center;gap:7px}
        .vnd-cat-search{flex:1;border:none;outline:none;font-size:12.5px;color:#334155;background:transparent;font-family:inherit}
        .vnd-cat-search::placeholder{color:#94a3b8}
        .vnd-cat-scroll{overflow-y:auto;max-height:300px;padding:6px 0}
        .vnd-cat-scroll::-webkit-scrollbar{width:4px}.vnd-cat-scroll::-webkit-scrollbar-thumb{background:#e2e8f0;border-radius:10px}
        .vnd-cat-node{display:flex;align-items:center;gap:6px;padding:6px 12px;cursor:pointer;border-radius:6px;margin:1px 6px;transition:background .1s;color:#475569;user-select:none;font-size:12.5px}
        .vnd-cat-node:hover{background:#f1f5f9;color:#1e293b}.vnd-cat-node[data-selected="true"]{background:${C}0e;color:${C};font-weight:600}
        .vnd-cat-branch{font-family:monospace;color:#cbd5e1;font-size:10px;margin-right:2px;flex-shrink:0}
        .vnd-cat-expand{width:14px;height:14px;flex-shrink:0;display:flex;align-items:center;justify-content:center;color:#94a3b8;border-radius:3px;transition:background .1s}
        .vnd-cat-expand:hover{background:#e2e8f0;color:#475569}.vnd-cat-leaf{pointer-events:none}
        .vnd-cat-checkbox{width:15px;height:15px;flex-shrink:0;border:1.5px solid #cbd5e1;border-radius:4px;display:flex;align-items:center;justify-content:center;background:#fff;transition:all .12s}
        .vnd-cat-checkbox.vnd-cat-checked{background:${C};border-color:${C}}
        .vnd-cat-folder{display:flex;align-items:center;flex-shrink:0}.vnd-cat-name{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .vnd-cat-footer{border-top:1px solid #f1f5f9;padding:8px 13px;display:flex;justify-content:space-between;align-items:center}
        .vnd-cat-count{font-size:11px;color:#94a3b8}
        .vnd-cat-done{padding:5px 18px;border-radius:7px;background:${C};color:#fff;border:none;cursor:pointer;font-weight:700;font-size:11.5px;font-family:inherit;transition:background .15s}
        .vnd-cat-done:hover{background:#685dd8}
        .vnd-cat-empty,.vnd-cat-loading{padding:20px;text-align:center;color:#94a3b8;font-size:12px}
      `}</style>
      <div className="vnd-cat-wrapper" ref={wrapperRef}>
        <div className={`vnd-cat-trigger${open ? ' is-open' : ''}`} onClick={() => setOpen(v => !v)}>
          {selectedSet.size === 0 ? (
            <span className="vnd-cat-placeholder">-- Select Category --</span>
          ) : (
            [...selectedSet].map(id => (
              <span key={id} className="vnd-cat-chip">
                {getNameById(id)}
                <span className="vnd-cat-chip-x" onClick={e => { e.stopPropagation(); removeChip(id); }}>
                  <FaTimes size={7} />
                </span>
              </span>
            ))
          )}
          <span className="vnd-cat-caret">
            <FaChevronDown size={10} style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform .2s' }} />
          </span>
        </div>
        {open && (
          <div className="vnd-cat-dropdown">
            <div className="vnd-cat-search-wrap">
              <FaSearch style={{ color: '#94a3b8', fontSize: 11, flexShrink: 0 }} />
              <input ref={searchRef} className="vnd-cat-search" placeholder="Search categories..."
                value={search} onChange={e => setSearch(e.target.value)} onClick={e => e.stopPropagation()} />
              {search && <FaTimes size={9} style={{ color: '#94a3b8', cursor: 'pointer' }} onClick={() => setSearch('')} />}
            </div>
            <div className="vnd-cat-scroll">
              {categories.length === 0 ? <div className="vnd-cat-loading">Loading categories…</div>
                : hasNoResults ? <div className="vnd-cat-empty">No results for "{search}"</div>
                : tree.length === 0 ? <div className="vnd-cat-empty">No categories found</div>
                : tree.map(node => <TreeNode key={node.id} node={node} depth={0} />)}
            </div>
            <div className="vnd-cat-footer">
              <span className="vnd-cat-count">{selectedSet.size} {selectedSet.size === 1 ? 'category' : 'categories'} selected</span>
              <button type="button" className="vnd-cat-done" onClick={() => setOpen(false)}>Done</button>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

/* ────────────────────────────────────────────────────────────────────────────
   MAP PICKER
──────────────────────────────────────────────────────────────────────────── */
const MapPicker = ({ lat, lng, onChange }) => {
  const containerRef = useRef(null);
  const mapRef       = useRef(null);
  const markerRef    = useRef(null);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    if (!document.getElementById('leaflet-css')) {
      const l = document.createElement('link');
      l.id = 'leaflet-css'; l.rel = 'stylesheet';
      l.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      document.head.appendChild(l);
    }
    if (window.L) { initMap(); return; }
    const s = document.createElement('script');
    s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    s.async = true; s.onload = initMap;
    document.body.appendChild(s);
    return () => { if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; } };
  }, []); // eslint-disable-line

  const makeIcon = () => window.L.divIcon({
    html: `<div style="color:#7367F0;filter:drop-shadow(0 2px 6px rgba(0,0,0,.35))"><svg width="36" height="36" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg></div>`,
    className: '', iconSize: [36, 36], iconAnchor: [18, 36],
  });

  const placeMarker = useCallback((rLat, rLng) => {
    if (!mapRef.current) return;
    if (markerRef.current) markerRef.current.setLatLng([rLat, rLng]);
    else {
      markerRef.current = window.L.marker([rLat, rLng], { icon: makeIcon(), draggable: true }).addTo(mapRef.current);
      markerRef.current.on('dragend', e => { const p = e.target.getLatLng(); onChange(+p.lat.toFixed(6), +p.lng.toFixed(6)); });
    }
    onChange(rLat, rLng);
  }, [onChange]); // eslint-disable-line

  const initMap = useCallback(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = window.L.map(containerRef.current).setView([lat || 22.9734, lng || 78.6569], lat ? 13 : 5);
    mapRef.current = map;
    window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap' }).addTo(map);
    if (lat && lng) placeMarker(lat, lng);
    map.on('click', e => placeMarker(+e.latlng.lat.toFixed(6), +e.latlng.lng.toFixed(6)));
  }, [lat, lng, placeMarker]);

  return (
    <div className="relative rounded-xl overflow-hidden border-2 border-gray-200" style={{ height: 300 }}>
      <div ref={containerRef} style={{ height: '100%', width: '100%' }} />
      <button type="button" onClick={() => {
        if (!navigator.geolocation) return;
        setLocating(true);
        navigator.geolocation.getCurrentPosition(
          ({ coords }) => { mapRef.current?.setView([coords.latitude, coords.longitude], 14); placeMarker(+coords.latitude.toFixed(6), +coords.longitude.toFixed(6)); setLocating(false); },
          () => { toast.warn('Location access denied'); setLocating(false); }
        );
      }} disabled={locating} style={{ zIndex: 1000 }}
        className="absolute top-3 right-3 flex items-center gap-1.5 bg-white border border-gray-200 text-[#7367F0] text-xs font-bold px-3 py-1.5 rounded-lg shadow-md hover:bg-[#7367F0] hover:text-white transition-colors">
        <FaCrosshairs /> {locating ? 'Locating…' : 'Use My Location'}
      </button>
    </div>
  );
};

/* ────────────────────────────────────────────────────────────────────────────
   PRICING PLANS DATA
──────────────────────────────────────────────────────────────────────────── */
const PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    price: 499,
    period: '/mo',
    icon: FaStar,
    color: '#64748b',
    bgGradient: 'from-slate-50 to-gray-100',
    borderColor: 'border-gray-200',
    features: ['1–2 Channels', 'Basic Catalog', 'Order Sync (Limited)', 'Email Support'],
    cta: 'Choose Starter',
    popular: false,
  },
  {
    id: 'growth',
    name: 'Growth',
    price: 999,
    period: '/mo',
    icon: FaRocket,
    color: '#7367F0',
    bgGradient: 'from-[#7367F0] to-[#9c95f5]',
    borderColor: 'border-[#7367F0]',
    features: ['Up to 5 Channels', 'Unified Orders + Returns', 'Real-time Inventory Sync', 'AI Catalog Credits'],
    cta: 'Choose Growth',
    popular: true,
  },
  {
    id: 'scale',
    name: 'Scale',
    price: 1499,
    period: '/mo',
    icon: FaCrown,
    color: '#f59e0b',
    bgGradient: 'from-amber-50 to-orange-50',
    borderColor: 'border-amber-300',
    features: ['Unlimited Channels', 'Multi-warehouse', 'Role-based Access', 'Dedicated Manager'],
    cta: 'Contact Sales',
    popular: false,
  },
];

/* ────────────────────────────────────────────────────────────────────────────
   PLAN SELECTION STEP
──────────────────────────────────────────────────────────────────────────── */
const PlanSelection = ({ selectedPlan, onSelect }) => (
  <div className="p-8">
    <div className="flex items-center gap-2 mb-2">
      <div className="bg-[#7367F0]/10 text-[#7367F0] p-2 rounded-lg"><FaCrown /></div>
      <div>
        <h2 className="text-base font-bold text-[#2f2b3d]">Choose Your Plan</h2>
        <p className="text-xs text-gray-400">Select the plan that fits your growth</p>
      </div>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
      {PLANS.map(plan => {
        const Icon = plan.icon;
        const isSelected = selectedPlan === plan.id;
        const isDark = plan.popular;
        return (
          <div key={plan.id} onClick={() => onSelect(plan.id)}
            className={`relative rounded-2xl border-2 cursor-pointer transition-all duration-200 overflow-hidden
              ${isSelected ? 'ring-2 ring-offset-2 ring-[#7367F0] scale-[1.02]' : 'hover:scale-[1.01]'}
              ${isDark ? 'bg-[#1e1b4b] border-[#7367F0]' : `bg-gradient-to-br ${plan.bgGradient} ${plan.borderColor}`}`}>
            {plan.popular && (
              <div className="absolute top-3 right-3 bg-[#7367F0] text-white text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                Most Popular
              </div>
            )}
            <div className="p-5">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${isDark ? 'bg-white/10' : 'bg-white shadow-sm'}`}>
                <Icon className={isDark ? 'text-white' : ''} style={{ color: isDark ? '#fff' : plan.color, fontSize: 16 }} />
              </div>
              <h3 className={`text-lg font-bold mb-1 ${isDark ? 'text-white' : 'text-[#2f2b3d]'}`}>{plan.name}</h3>
              <div className="flex items-baseline gap-0.5 mb-4">
                <span className={`text-3xl font-black ${isDark ? 'text-white' : 'text-[#2f2b3d]'}`}>₹{plan.price.toLocaleString()}</span>
                <span className={`text-sm ${isDark ? 'text-white/60' : 'text-gray-400'}`}>{plan.period}</span>
              </div>
              <ul className="space-y-1.5 mb-5">
                {plan.features.map(f => (
                  <li key={f} className={`flex items-center gap-2 text-xs ${isDark ? 'text-white/80' : 'text-gray-600'}`}>
                    <FaCheck className={isDark ? 'text-[#7367F0] flex-shrink-0' : 'flex-shrink-0'} style={{ color: isDark ? '#a5b4fc' : plan.color }} size={9} />
                    {f}
                  </li>
                ))}
              </ul>
              <div className={`w-full py-2.5 rounded-xl text-sm font-bold text-center transition-all
                ${isSelected
                  ? 'bg-green-500 text-white'
                  : isDark
                    ? 'bg-white text-[#7367F0] hover:bg-[#7367F0] hover:text-white'
                    : 'bg-[#7367F0] text-white hover:bg-[#685dd8]'}`}>
                {isSelected ? <span className="flex items-center justify-center gap-1.5"><FaCheck size={10} /> Selected</span> : plan.cta}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  </div>
);

/* ────────────────────────────────────────────────────────────────────────────
   DUMMY PAYMENT STEP
──────────────────────────────────────────────────────────────────────────── */
const DummyPayment = ({ plan, onSuccess, onBack }) => {
  const [method, setMethod]   = useState('upi');
  const [upiId, setUpiId]     = useState('');
  const [cardNo, setCardNo]   = useState('');
  const [expiry, setExpiry]   = useState('');
  const [cvv, setCvv]         = useState('');
  const [paying, setPaying]   = useState(false);
  const [paid, setPaid]       = useState(false);

  const planData = PLANS.find(p => p.id === plan) || PLANS[1];

  const handlePay = async () => {
    setPaying(true);
    await new Promise(r => setTimeout(r, 2200));
    setPaying(false);
    setPaid(true);
    await new Promise(r => setTimeout(r, 1200));
    onSuccess(plan);
  };

  if (paid) return (
    <div className="p-8 flex flex-col items-center justify-center min-h-[320px]">
      <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mb-4 animate-bounce">
        <FaCheck className="text-green-500 text-4xl" />
      </div>
      <h3 className="text-xl font-bold text-[#2f2b3d]">Payment Successful!</h3>
      <p className="text-gray-500 text-sm mt-1">Submitting your application…</p>
    </div>
  );

  if (paying) return (
    <div className="p-8 flex flex-col items-center justify-center min-h-[320px]">
      <div className="w-16 h-16 border-4 border-[#7367F0] border-t-transparent rounded-full animate-spin mb-5" />
      <p className="text-[#2f2b3d] font-bold text-lg">Processing Payment…</p>
      <p className="text-gray-400 text-sm mt-1">Please don't close this window</p>
    </div>
  );

  return (
    <div className="p-8">
      <div className="flex items-center gap-2 mb-6">
        <div className="bg-[#7367F0]/10 text-[#7367F0] p-2 rounded-lg"><FaLock /></div>
        <div>
          <h2 className="text-base font-bold text-[#2f2b3d]">Secure Payment</h2>
          <p className="text-xs text-gray-400">Complete your subscription</p>
        </div>
        <div className="ml-auto bg-[#7367F0]/8 border border-[#7367F0]/20 rounded-xl px-3 py-1.5 text-right">
          <p className="text-[10px] text-gray-400">Total Due</p>
          <p className="text-lg font-black text-[#7367F0]">₹{planData.price.toLocaleString()}<span className="text-xs font-normal text-gray-400">/mo</span></p>
        </div>
      </div>

      <div className="bg-gradient-to-r from-[#7367F0]/8 to-[#9c95f5]/8 border border-[#7367F0]/15 rounded-xl p-3 mb-5 flex items-center gap-3">
        <div className="w-9 h-9 bg-[#7367F0] rounded-lg flex items-center justify-center flex-shrink-0">
          <FaRocket className="text-white text-sm" />
        </div>
        <div>
          <p className="text-sm font-bold text-[#2f2b3d]">{planData.name} Plan</p>
          <p className="text-[11px] text-gray-500">{planData.features.slice(0, 2).join(' · ')}</p>
        </div>
        <span className="ml-auto text-[10px] bg-green-100 text-green-700 px-2 py-1 rounded-full font-bold">DEMO</span>
      </div>

      <div className="flex border border-gray-200 rounded-xl overflow-hidden mb-5">
        {[
          { id: 'upi', label: 'UPI', icon: FaMobileAlt },
          { id: 'card', label: 'Card', icon: FaCreditCard },
        ].map(m => (
          <button key={m.id} type="button" onClick={() => setMethod(m.id)}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-semibold transition-all
              ${method === m.id ? 'bg-[#7367F0] text-white' : 'bg-white text-gray-500 hover:bg-gray-50'}`}>
            <m.icon size={13} /> {m.label}
          </button>
        ))}
      </div>

      {method === 'upi' && (
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">UPI ID</label>
          <input
            className="w-full border border-gray-200 bg-gray-50 px-3.5 py-2.5 rounded-lg text-sm text-gray-800 outline-none focus:border-[#7367F0] focus:bg-white focus:ring-2 focus:ring-[#7367F0]/10 transition-all"
            placeholder="yourname@upi"
            value={upiId} onChange={e => setUpiId(e.target.value)}
          />
          <p className="text-[10px] text-amber-600 mt-1.5 font-medium">⚡ Demo mode — any UPI ID works</p>
        </div>
      )}

      {method === 'card' && (
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Card Number</label>
            <input className="w-full border border-gray-200 bg-gray-50 px-3.5 py-2.5 rounded-lg text-sm text-gray-800 outline-none focus:border-[#7367F0] focus:bg-white transition-all"
              placeholder="4242 4242 4242 4242" maxLength={19}
              value={cardNo} onChange={e => setCardNo(e.target.value.replace(/\D/g,'').replace(/(.{4})/g,'$1 ').trim())} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">Expiry</label>
              <input className="w-full border border-gray-200 bg-gray-50 px-3.5 py-2.5 rounded-lg text-sm text-gray-800 outline-none focus:border-[#7367F0] focus:bg-white transition-all"
                placeholder="MM/YY" maxLength={5} value={expiry} onChange={e => setExpiry(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">CVV</label>
              <input className="w-full border border-gray-200 bg-gray-50 px-3.5 py-2.5 rounded-lg text-sm text-gray-800 outline-none focus:border-[#7367F0] focus:bg-white transition-all"
                placeholder="123" maxLength={4} type="password" value={cvv} onChange={e => setCvv(e.target.value)} />
            </div>
          </div>
          <p className="text-[10px] text-amber-600 font-medium">⚡ Demo mode — any card details work</p>
        </div>
      )}

      <div className="flex gap-3 mt-6">
        <button type="button" onClick={onBack}
          className="flex items-center gap-1.5 px-4 py-3 border border-gray-200 text-gray-600 rounded-xl font-semibold hover:bg-gray-50 transition-colors text-sm">
          <FaChevronLeft size={10} /> Back
        </button>
        <button type="button" onClick={handlePay}
          className="flex-1 flex items-center justify-center gap-2 bg-[#7367F0] text-white py-3 rounded-xl font-bold hover:bg-[#685dd8] transition-all shadow-lg shadow-[#7367F0]/25 text-sm">
          <FaLock size={11} /> Pay ₹{planData.price.toLocaleString()} (Demo)
        </button>
      </div>

      <p className="text-center text-[10px] text-gray-400 mt-3 flex items-center justify-center gap-1">
        <FaLock size={8} /> This is a demo payment — no real charge will be made
      </p>
    </div>
  );
};

/* ────────────────────────────────────────────────────────────────────────────
   SHARED UI
──────────────────────────────────────────────────────────────────────────── */
const STEPS = ['Personal', 'Store & Tax', 'Bank & Delivery', 'Location', 'Documents', 'Plan', 'Payment'];

const StepBar = ({ current }) => (
  <div className="flex items-center justify-center gap-0 mb-8 overflow-x-auto pb-1">
    {STEPS.map((label, i) => {
      const n = i + 1; const done = n < current; const active = n === current;
      return (
        <div key={i} className="flex items-center flex-shrink-0">
          <div className="flex flex-col items-center">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-300
              ${done ? 'bg-green-500 text-white' : active ? 'bg-[#7367F0] text-white shadow-lg shadow-[#7367F0]/30' : 'bg-gray-100 text-gray-400'}`}>
              {done ? <FaCheckCircle className="w-3.5 h-3.5" /> : n}
            </div>
            <span className={`text-[9px] mt-1 font-semibold whitespace-nowrap ${active ? 'text-[#7367F0]' : 'text-gray-400'}`}>
              {label}
            </span>
          </div>
          {i < STEPS.length - 1 && (
            <div className={`w-6 h-0.5 mb-4 mx-0.5 transition-all duration-500 ${done ? 'bg-green-400' : 'bg-gray-200'}`} />
          )}
        </div>
      );
    })}
  </div>
);

const Field = ({ label, required, children }) => (
  <div>
    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">
      {label}{required && <span className="text-red-400 ml-0.5">*</span>}
    </label>
    {children}
  </div>
);

const inputCls = 'w-full border border-gray-200 bg-gray-50 px-3.5 py-2.5 rounded-lg text-sm text-gray-800 outline-none focus:border-[#7367F0] focus:bg-white focus:ring-2 focus:ring-[#7367F0]/10 transition-all';

const DocUpload = ({ label, name, preview, onChange, required = true }) => (
  <div>
    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-2">
      {label}{required && <span className="text-red-400 ml-0.5">*</span>}
    </label>
    <label className={`relative flex flex-col items-center justify-center h-44 border-2 border-dashed rounded-xl cursor-pointer transition-all
      ${preview ? 'border-[#7367F0] bg-[#7367F0]/5' : 'border-gray-200 hover:border-[#7367F0] hover:bg-gray-50'}`}>
      <input type="file" name={name} accept="image/*" onChange={onChange} className="absolute inset-0 opacity-0 cursor-pointer" />
      {preview ? (
        <>
          <img src={preview} alt={label} className="h-full w-full object-contain p-3 rounded-xl" />
          <span className="absolute top-2 right-2 bg-green-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px]">✓</span>
        </>
      ) : (
        <div className="text-center text-gray-400 pointer-events-none">
          <FaCamera className="mx-auto text-3xl mb-2 text-[#7367F0] opacity-40" />
          <p className="text-sm font-semibold">Upload {label}</p>
          <p className="text-xs mt-0.5">JPG / PNG · Max 5 MB</p>
        </div>
      )}
    </label>
  </div>
);

/* ════════════════════════════════════════════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════════════════════════════════════════ */
const VendorApplication = () => {
  const { user, role } = useAuth();
  const navigate = useNavigate();
  const [status, setStatus]               = useState('LOADING');
  const [rejectedRetry, setRejectedRetry] = useState(false);
  const [step, setStep]                   = useState(1);
  const [submitting, setSubmit]           = useState(false);
  const [categories, setCategories]       = useState([]);
  const [selectedPlan, setSelectedPlan]   = useState('growth');

  // Detect if user logged in via Google (no password set yet)
  // We detect this by checking if user.hasPassword is false, or by absence of a password field.
  // Your AuthContext should expose this; we also allow manual toggle.
  const isGoogleUser = user?.provider === 'GOOGLE' || !user?.hasPassword;

  const [showPassword, setShowPassword] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);

  const [form, setForm] = useState({
    name: '', mobile: '', address: '', password: '',
    storeName: '', markName: '', slug: '',
    storeDescription: '', storeUrl: '',
    taxName: '', taxNumber: '',
    categoryIds: '', serviceableZipcodes: '', serviceableCities: '',
    bankName: '', bankCode: '', accountName: '', accountNumber: '', panNumber: '',
    latitude: null, longitude: null,
    seoPageTitle: '', seoMetaKeywords: '', seoMetaDescription: '', seoOgImage: '',
  });

  const [files, setFiles]       = useState({ storeLogo: null, authorizedSignature: null, nationalIdentityCard: null, addressProof: null });
  const [previews, setPreviews] = useState({ storeLogo: null, authorizedSignature: null, nationalIdentityCard: null, addressProof: null });

  /* Load categories */
  useEffect(() => {
    const flatten = (nodes, acc = []) => {
      nodes.forEach(n => {
        acc.push({ id: n.id, name: n.name, slug: n.slug, parentId: n.parentId ?? null });
        if (n.children?.length) flatten(n.children, acc);
      });
      return acc;
    };
    api.get('/categories/tree')
      .then(({ data }) => {
        const list = data?.data || [];
        const firstHasChildren = list.length && Array.isArray(list[0].children);
        setCategories(firstHasChildren ? flatten(list) : list);
      })
      .catch(() => api.get('/categories/all').then(({ data }) => setCategories(data?.data || [])).catch(() => setCategories([])));
  }, []);

  /* Vendor status check */
  useEffect(() => {
    if (!user) return;
    if (role === 'SELLER') { navigate('/seller/dashboard'); return; }
    api.get('/vendor/status')
      .then(({ data }) => setStatus(data.vendorStatus || 'NONE'))
      .catch(() => setStatus('NONE'));
  }, [user, role, navigate]);

  const handleChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const handleStoreName = e => {
    const val  = e.target.value;
    const slug = val.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    setForm(p => ({ ...p, storeName: val, markName: p.markName || val, slug: p.slug || slug }));
  };

  const handleFile = e => {
    const file = e.target.files[0]; const key = e.target.name;
    if (!file) return;
    setFiles(p => ({ ...p, [key]: file }));
    setPreviews(p => ({ ...p, [key]: URL.createObjectURL(file) }));
  };

  const handleLocationChange = useCallback(
    (lat, lng) => setForm(p => ({ ...p, latitude: lat, longitude: lng })),
    []
  );

  // Step 1 is valid when name + mobile are filled.
  // If user is a Google user and wants to set a password, it must be >= 6 chars (or empty to skip).
  const step1Valid = !!(form.name && form.mobile) &&
    (!isGoogleUser || !form.password || form.password.length >= 6);

  const stepValid = {
    1: step1Valid,
    2: !!(form.storeName && form.taxName && form.taxNumber),
    3: !!(form.bankCode && form.accountName && form.accountNumber && form.panNumber && form.serviceableCities),
    4: true,
    5: !!files.authorizedSignature,
    6: !!selectedPlan,
    7: true,
  };

  const next = () => { if (!stepValid[step]) { toast.warn('Please fill all required fields.'); return; } setStep(s => s + 1); };
  const back = () => setStep(s => s - 1);

  // Called after dummy payment succeeds
  const handlePaymentSuccess = async (plan) => {
    setSubmit(true);
    try {
      // Step A: if Google user set a password, save it first
      if (isGoogleUser && form.password && form.password.length >= 6) {
        setPasswordSaving(true);
        try {
          await api.post('/vendor/set-password', { password: form.password });
        } catch (err) {
          toast.warn('Could not save password — continuing with application.');
        } finally { setPasswordSaving(false); }
      }

      // Step B: submit vendor application
      const fd = new FormData();
      fd.append('vendorData', JSON.stringify({
        name: form.name, mobile: form.mobile, address: form.address,
        storeName: form.storeName, markName: form.markName || form.storeName,
        slug: form.slug, storeDescription: form.storeDescription, storeUrl: form.storeUrl,
        taxName: form.taxName, taxNumber: form.taxNumber,
        categoryIds: form.categoryIds, serviceableZipcodes: form.serviceableZipcodes,
        serviceableCities: form.serviceableCities,
        bankName: form.bankName || '', bankCode: form.bankCode, accountName: form.accountName,
        accountNumber: form.accountNumber, panNumber: form.panNumber,
        seoPageTitle: form.seoPageTitle, seoMetaKeywords: form.seoMetaKeywords,
        seoMetaDescription: form.seoMetaDescription, seoOgImage: form.seoOgImage,
        latitude: form.latitude, longitude: form.longitude,
        selectedPlan: plan,
      }));
      if (files.storeLogo)           fd.append('storeLogo', files.storeLogo);
      if (files.authorizedSignature) fd.append('authorizedSignature', files.authorizedSignature);
      if (files.nationalIdentityCard) fd.append('nationalIdentityCard', files.nationalIdentityCard);
      if (files.addressProof)        fd.append('addressProof', files.addressProof);

      await api.post('/vendor/apply', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Application submitted successfully!');
      setStatus('PENDING'); window.scrollTo(0, 0);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Submission failed. Please try again.');
      setStep(7);
    } finally { setSubmit(false); }
  };

  /* ── Status screens ── */
  if (status === 'LOADING') return (
    <div className="min-h-screen flex justify-center items-center bg-[#f8f7fa]">
      <div className="flex flex-col items-center gap-3">
        <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#7367F0] border-t-transparent" />
        <p className="text-gray-400 text-sm">Checking application status…</p>
      </div>
    </div>
  );

  if (status === 'PENDING') return (
    <div className="min-h-screen bg-[#f8f7fa] flex items-center justify-center p-4">
      <div className="bg-white p-10 rounded-2xl shadow-lg text-center max-w-md w-full border-t-4 border-yellow-400">
        <div className="bg-yellow-100 p-4 rounded-full w-24 h-24 mx-auto flex items-center justify-center mb-5">
          <FaClock className="text-yellow-500 text-5xl" />
        </div>
        <h2 className="text-2xl font-bold text-[#2f2b3d]">Application Under Review</h2>
        <p className="text-gray-500 mt-2 mb-2 text-sm leading-relaxed">
          Your seller application is being reviewed. This typically takes <strong>24–48 hours</strong>.
        </p>
        <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-3 text-sm text-yellow-700 mb-6">
          📬 We'll notify you at <strong>{user?.email}</strong>
        </div>
        <button onClick={() => navigate('/')} className="w-full bg-[#7367F0] text-white py-3 rounded-xl font-bold hover:bg-[#685dd8] transition-colors">
          Back to Home
        </button>
      </div>
    </div>
  );

  if (status === 'REJECTED') return (
    <div className="min-h-screen bg-[#f8f7fa] flex items-center justify-center p-4">
      <div className="bg-white p-10 rounded-2xl shadow-lg text-center max-w-md w-full border-t-4 border-red-500">
        <FaTimesCircle className="text-red-400 text-6xl mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-[#2f2b3d]">Application Rejected</h2>
        <p className="text-gray-500 text-sm mt-2 mb-6">Please review your details and re-apply.</p>
        <button onClick={() => { setRejectedRetry(true); setStatus('NONE'); setStep(1); }}
          className="w-full bg-[#7367F0] text-white py-3 rounded-xl font-bold hover:bg-[#685dd8] transition-colors">
          Edit &amp; Re-Apply
        </button>
      </div>
    </div>
  );

  if (status === 'BLACKLISTED') return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <div className="bg-gray-800 p-10 rounded-2xl text-center max-w-md w-full border border-gray-700">
        <FaTimesCircle className="text-gray-500 text-6xl mx-auto mb-4" />
        <h2 className="text-xl font-bold text-white">Account Restricted</h2>
        <p className="text-gray-400 text-sm mt-2">Please contact support.</p>
      </div>
    </div>
  );

  if (status === 'APPROVED') return (
    <div className="min-h-screen bg-[#f8f7fa] flex items-center justify-center p-4">
      <div className="bg-white p-10 rounded-2xl shadow-lg text-center max-w-md w-full border-t-4 border-green-500">
        <div className="bg-green-100 p-4 rounded-full w-24 h-24 mx-auto flex items-center justify-center mb-5">
          <FaCheckCircle className="text-green-500 text-5xl" />
        </div>
        <h2 className="text-2xl font-bold text-[#2f2b3d]">Application Approved!</h2>
        <p className="text-gray-500 mt-2 mb-2 text-sm leading-relaxed">
          Your seller account has been approved. You can now access your seller dashboard.
        </p>
        <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-sm text-green-700 mb-6">
          🎉 Welcome to the Starial seller network, <strong>{user?.username || user?.email}</strong>!
        </div>
        <button onClick={() => navigate('/seller/dashboard')} className="w-full bg-[#7367F0] text-white py-3 rounded-xl font-bold hover:bg-[#685dd8] transition-colors">
          Go to Seller Dashboard
        </button>
      </div>
    </div>
  );

  /* ── Main form ── */
  return (
    <div className="min-h-screen bg-[#f8f7fa] py-10 px-4 font-sans">
      <div className="max-w-2xl mx-auto">

        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 bg-[#7367F0]/10 text-[#7367F0] px-4 py-1.5 rounded-full text-sm font-bold mb-3">
            <FaStore /> Seller Registration
          </div>
          <h1 className="text-3xl font-bold text-[#2f2b3d]">Become a Seller</h1>
          <p className="text-gray-500 mt-1 text-sm">Join our marketplace and reach thousands of customers</p>
        </div>

        <StepBar current={step} />

        {rejectedRetry && (
          <div className="mb-4 flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-800">
            <span className="text-lg leading-none">⚠️</span>
            <div>
              <p className="font-bold">Re-Applying After Rejection</p>
              <p className="text-xs mt-0.5 text-amber-700">Please review and update your details before re-submitting.</p>
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">

          {/* ── STEP 1: Personal Details ── */}
          {step === 1 && (
            <div className="p-8">
              <div className="flex items-center gap-2 mb-6">
                <div className="bg-[#7367F0]/10 text-[#7367F0] p-2 rounded-lg"><FaUser /></div>
                <div>
                  <h2 className="text-base font-bold text-[#2f2b3d]">Personal Details</h2>
                  <p className="text-xs text-gray-400">Your personal identity information</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <Field label="Full Name" required>
                  <input className={inputCls} name="name" value={form.name} onChange={handleChange} placeholder="Your full name" />
                </Field>
                <Field label="Mobile Number" required>
                  <input className={inputCls} name="mobile" value={form.mobile} type="tel"
                    onChange={handleChange} placeholder="10-digit mobile number" maxLength={15} />
                </Field>
                <Field label="Email">
                  <input className={inputCls + ' bg-gray-100 cursor-not-allowed'} value={user?.email || ''} readOnly
                    title="Email is set from your login account" />
                  <p className="text-[10px] text-gray-400 mt-1">Linked from your login account — cannot be changed here</p>
                </Field>

                {/* PASSWORD FIELD — shown for Google-login users */}
                {isGoogleUser && (
                  <Field label="Set a Password" >
                    <div className="relative">
                      <FaKey className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
                      <input
                        className={inputCls + ' pl-8 pr-10'}
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        value={form.password}
                        onChange={handleChange}
                        placeholder="Min 6 characters (optional)"
                      />
                      <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        onClick={() => setShowPassword(v => !v)}>
                        {showPassword ? <FaEyeSlash size={13} /> : <FaEye size={13} />}
                      </button>
                    </div>
                    <p className="text-[10px] text-[#7367F0] mt-1 font-medium">
                      ℹ️ You signed in with Google. Set a password to also log in via email on the seller app.
                    </p>
                    {form.password && form.password.length < 6 && (
                      <p className="text-[10px] text-red-400 mt-0.5">Password must be at least 6 characters</p>
                    )}
                  </Field>
                )}

                <div className="md:col-span-2">
                  <Field label="Address">
                    <textarea className={inputCls + ' resize-none'} name="address" rows={2}
                      value={form.address} onChange={handleChange} placeholder="Your shop / business address" />
                  </Field>
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 2: Store & Tax Details ── */}
          {step === 2 && (
            <div className="p-8">
              <div className="flex items-center gap-2 mb-6">
                <div className="bg-[#7367F0]/10 text-[#7367F0] p-2 rounded-lg"><FaStore /></div>
                <div>
                  <h2 className="text-base font-bold text-[#2f2b3d]">Store &amp; Tax Details</h2>
                  <p className="text-xs text-gray-400">Public store identity and GST information</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <Field label="Store / Display Name" required>
                  <input className={inputCls} name="storeName" value={form.storeName} onChange={handleStoreName} placeholder="e.g. Krishna Electronics" />
                  <p className="text-[10px] text-gray-400 mt-1">Your public store name shown to customers</p>
                </Field>
                <Field label="Brand / Mark Name">
                  <input className={inputCls} name="markName" value={form.markName} onChange={handleChange} placeholder="e.g. KE Brands" />
                </Field>
                <Field label="Store Slug (URL)">
                  <input className={inputCls} name="slug" value={form.slug} onChange={handleChange} placeholder="e.g. krishna-electronics" />
                  <p className="text-[10px] text-gray-400 mt-1">starial.com/store/<strong>{form.slug || '…'}</strong></p>
                </Field>
                <Field label="Store URL">
                  <div className="relative">
                    <FaLink className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
                    <input className={inputCls + ' pl-8'} name="storeUrl" value={form.storeUrl} onChange={handleChange} placeholder="https://yourstore.com (optional)" />
                  </div>
                </Field>
                <div className="md:col-span-2">
                  <Field label="Store Description">
                    <textarea className={inputCls + ' resize-none'} name="storeDescription" rows={3}
                      value={form.storeDescription} onChange={handleChange} placeholder="Brief description of what you sell…" />
                  </Field>
                </div>
                <div className="md:col-span-2">
                  <DocUpload label="Store Logo" name="storeLogo" preview={previews.storeLogo} onChange={handleFile} required={false} />
                  <p className="text-[10px] text-gray-400 mt-1">Recommended 180×180 px</p>
                </div>
                <div className="md:col-span-2 pt-2">
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3 border-t border-gray-100 pt-4">Store Tax Details</p>
                </div>
                <Field label="Tax Name" required>
                  <select className={inputCls} name="taxName" value={form.taxName} onChange={handleChange}>
                    <option value="">Select tax type</option>
                    <option value="GST">GST</option>
                    <option value="VAT">VAT</option>
                    <option value="None">None / Exempt</option>
                  </select>
                </Field>
                <Field label="Tax Number (GSTIN)" required>
                  <input className={inputCls} name="taxNumber" value={form.taxNumber} onChange={handleChange} placeholder="27AAPFU0939F1ZV" />
                </Field>
                <div className="md:col-span-2 border border-gray-100 rounded-xl p-4 bg-gray-50">
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3 flex items-center gap-1.5">
                    <FaSearch className="text-[10px]" /> SEO Settings (Optional)
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label="SEO Page Title">
                      <input className={inputCls} name="seoPageTitle" value={form.seoPageTitle} onChange={handleChange} placeholder="Krishna Electronics – Best Deals" />
                    </Field>
                    <Field label="Meta Keywords">
                      <input className={inputCls} name="seoMetaKeywords" value={form.seoMetaKeywords} onChange={handleChange} placeholder="electronics, mobiles, Jabalpur" />
                    </Field>
                    <Field label="OG Image URL">
                      <input className={inputCls} name="seoOgImage" value={form.seoOgImage} onChange={handleChange} placeholder="https://… (social sharing image)" />
                    </Field>
                    <div className="md:col-span-2">
                      <Field label="Meta Description">
                        <textarea className={inputCls + ' resize-none'} name="seoMetaDescription" rows={2}
                          value={form.seoMetaDescription} onChange={handleChange} placeholder="Shop the best electronics at unbeatable prices…" />
                      </Field>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 3: Bank & Delivery ── */}
          {step === 3 && (
            <div className="p-8">
              <div className="flex items-center gap-2 mb-6">
                <div className="bg-[#7367F0]/10 text-[#7367F0] p-2 rounded-lg"><FaUniversity /></div>
                <div>
                  <h2 className="text-base font-bold text-[#2f2b3d]">Bank &amp; Delivery Details</h2>
                  <p className="text-xs text-gray-400">Payment settlements, PAN, and delivery coverage</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <Field label="Bank IFSC Code" required>
                  <input className={inputCls} name="bankCode" value={form.bankCode} onChange={handleChange} placeholder="SBIN0001234" />
                </Field>
                <Field label="Account Holder Name" required>
                  <input className={inputCls} name="accountName" value={form.accountName} onChange={handleChange} placeholder="Name as on bank account" />
                </Field>
                <div className="md:col-span-2">
                  <Field label="Bank Account Number" required>
                    <input className={inputCls} name="accountNumber" value={form.accountNumber} onChange={handleChange} placeholder="For payment settlements" />
                  </Field>
                </div>
                <Field label="PAN Number" required>
                  <input className={inputCls} name="panNumber" value={form.panNumber} onChange={handleChange} placeholder="ABCDE1234F" />
                </Field>
                <div className="md:col-span-2 pt-2">
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3 border-t border-gray-100 pt-4">Delivery Coverage</p>
                </div>
                <Field label="Serviceable Zipcodes">
                  <input className={inputCls} name="serviceableZipcodes" value={form.serviceableZipcodes} onChange={handleChange} placeholder="482001, 482002, 482003" />
                  <p className="text-[10px] text-gray-400 mt-1">Comma-separated PIN codes you deliver to</p>
                </Field>
                <Field label="Serviceable Cities" required>
                  <input className={inputCls} name="serviceableCities" value={form.serviceableCities} onChange={handleChange} placeholder="Jabalpur, Katni, Narsinghpur" />
                  <p className="text-[10px] text-gray-400 mt-1">Comma-separated cities you deliver to</p>
                </Field>
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1.5">
                    Category <span className="normal-case text-gray-400 font-normal">(select all that apply)</span>
                  </label>
                  <CategoryTreeSelector categories={categories} value={form.categoryIds} onChange={ids => setForm(p => ({ ...p, categoryIds: ids }))} />
                  <p className="text-[10px] mt-1.5">
                    {form.categoryIds
                      ? <span className="text-[#7367F0] font-semibold">Selected IDs: {form.categoryIds}</span>
                      : <span className="text-gray-400">Categories your store sells in</span>}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 4: Location (optional) ── */}
          {step === 4 && (
            <div className="p-8">
              <div className="flex items-center gap-2 mb-3">
                <div className="bg-[#7367F0]/10 text-[#7367F0] p-2 rounded-lg"><FaMapMarkerAlt /></div>
                <div>
                  <h2 className="text-base font-bold text-[#2f2b3d]">Shop Location <span className="text-gray-400 font-normal text-xs">(optional)</span></h2>
                  <p className="text-xs text-gray-400">Pinned on map — used to auto-detect delivery areas</p>
                </div>
              </div>
              <div className="bg-blue-50 border border-blue-100 rounded-lg px-3 py-2 text-xs text-blue-600 font-medium mb-4 flex items-center gap-2">
                <FaMapMarkerAlt /> Click on the map or drag the marker. Use "Use My Location" to auto-detect.
              </div>
              <MapPicker lat={form.latitude} lng={form.longitude} onChange={handleLocationChange} />
              <p className="mt-3 text-center text-xs text-gray-400 font-medium">
                {form.latitude && form.longitude
                  ? `📍 ${form.latitude}, ${form.longitude}`
                  : 'Pin your shop location on the map (optional — skip to continue)'}
              </p>
            </div>
          )}

          {/* ── STEP 5: Documents ── */}
          {step === 5 && (
            <div className="p-8">
              <div className="flex items-center gap-2 mb-6">
                <div className="bg-[#7367F0]/10 text-[#7367F0] p-2 rounded-lg"><FaIdCard /></div>
                <div>
                  <h2 className="text-base font-bold text-[#2f2b3d]">Verification Documents</h2>
                  <p className="text-xs text-gray-400">Upload clear, legible photos of your documents</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                <DocUpload label="Authorized Signature" name="authorizedSignature" preview={previews.authorizedSignature} onChange={handleFile} required />
                <DocUpload label="Identity Card (Aadhar)" name="nationalIdentityCard" preview={previews.nationalIdentityCard} onChange={handleFile} required={false} />
                <DocUpload label="Address Proof" name="addressProof" preview={previews.addressProof} onChange={handleFile} required={false} />
              </div>

              {/* Summary */}
              <div className="bg-gray-50 rounded-xl border border-gray-100 p-4">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wide mb-3">Application Summary</p>
                <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs">
                  {[
                    ['Name', form.name], ['Mobile', form.mobile],
                    ['Store Name', form.storeName], ['Brand', form.markName],
                    ['Slug', form.slug], ['Tax No.', form.taxNumber],
                    ['Categories', form.categoryIds || '—'],
                    ['Cities', form.serviceableCities],
                    ['Bank IFSC', form.bankCode],
                    ['Account', form.accountNumber ? '••••' + form.accountNumber.slice(-4) : '—'],
                    ['PAN', form.panNumber],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <span className="text-gray-400">{k}: </span>
                      <span className="text-gray-700 font-semibold">{v || '—'}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 6: Plan Selection ── */}
          {step === 6 && (
            <PlanSelection selectedPlan={selectedPlan} onSelect={setSelectedPlan} />
          )}

          {/* ── STEP 7: Payment ── */}
          {step === 7 && (
            <DummyPayment
              plan={selectedPlan}
              onSuccess={handlePaymentSuccess}
              onBack={() => setStep(6)}
            />
          )}

          {/* Navigation (hidden on step 7 since DummyPayment has its own buttons) */}
          {step < 7 && (
            <div className="px-8 pb-8 flex gap-3">
              {step > 1 && (
                <button type="button" onClick={back}
                  className="flex-1 flex items-center justify-center gap-2 border border-gray-200 text-gray-600 py-3 rounded-xl font-semibold hover:bg-gray-50 transition-colors">
                  <FaChevronLeft className="text-xs" /> Back
                </button>
              )}
              <button type="button" onClick={next}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold transition-all
                  ${stepValid[step]
                    ? 'bg-[#7367F0] text-white hover:bg-[#685dd8] shadow-md shadow-[#7367F0]/25'
                    : 'bg-gray-100 text-gray-400 cursor-not-allowed'}`}>
                {step === 6 ? <><FaCreditCard className="text-xs" /> Proceed to Payment</> : <>Continue <FaChevronRight className="text-xs" /></>}
              </button>
            </div>
          )}
        </div>

        <p className="text-center text-xs text-gray-400 mt-4">
          By submitting you agree to our{' '}
          <span className="text-[#7367F0] cursor-pointer hover:underline">Seller Terms &amp; Conditions</span>
        </p>
      </div>
    </div>
  );
};

export default VendorApplication;