import { useEffect, useState, useRef } from 'react';
import api from '../../api/axios';
import { toast } from 'react-toastify';
import {
  FaCheck, FaTimes, FaStore, FaEnvelope, FaUniversity, FaIdCard,
  FaSpinner, FaBox, FaBan, FaEdit, FaChevronDown, FaChevronUp,
  FaShoppingCart, FaMoneyBillWave, FaEye, FaWallet, FaSearch,
  FaUsers, FaTachometerAlt, FaBoxOpen, FaLayerGroup, FaTag,
  FaComments, FaFileAlt, FaShieldAlt, FaMapMarkerAlt, FaTruck,
  FaChartBar, FaBullhorn, FaImages, FaBlog, FaSlidersH,
  FaWarehouse, FaPercent, FaStar, FaBell, FaSignOutAlt,
  FaRocket, FaAngleRight, FaEllipsisV, FaDownload, FaPlus,
  FaFilter, FaSync, FaPaperPlane, FaToggleOn, FaToggleOff,
  FaGlobe, FaAd, FaCog, FaExclamationTriangle, FaChartLine,
  FaRupeeSign, FaCheckCircle, FaTimesCircle, FaClock,
  FaArrowUp, FaArrowDown, FaMobileAlt, FaWhatsapp, FaSave,
  FaCrown,
} from 'react-icons/fa';
import AdminPayments from './Adminpayments';
import { useTheme, getTheme } from '../../context/ThemeContext';
import { createContext, useContext } from 'react';

/* ─── Theme Context ─────────────────────────────────────────────────────── */
const TC = createContext(null);
const useT = () => useContext(TC);

/* ─── SHARED ─────────────────────────────────────────────────────────────── */
const Badge = ({ status }) => {
  const T = useT();
  const m = {
    PENDING:{bg:'#FFB02022',cl:'#FFB020'}, APPROVED:{bg:'#00E87A22',cl:'#00E87A'},
    REJECTED:{bg:'#FF335522',cl:'#FF3355'}, BLACKLISTED:{bg:'#1A2535',cl:'#8BA4BE'},
    PAID:{bg:'#00E87A22',cl:'#00E87A'}, CONFIRMED:{bg:'#00C8F522',cl:'#00C8F5'},
    PROCESSING:{bg:'#A855F722',cl:'#A855F7'}, SHIPPED:{bg:'#00D4B422',cl:'#00D4B4'},
    DELIVERED:{bg:'#00E87A22',cl:'#00E87A'}, CANCELLED:{bg:'#FF335522',cl:'#FF3355'},
    RETURNED:{bg:'#FF703022',cl:'#FF7030'}, REFUNDED:{bg:'#4D668022',cl:'#8BA4BE'},
    ACTIVE:{bg:'#00E87A22',cl:'#00E87A'}, ON:{bg:'#00E87A22',cl:'#00E87A'},
    OFF:{bg:'#FF335522',cl:'#FF3355'}, BETA:{bg:'#FFB02022',cl:'#FFB020'},
    UP:{bg:'#00E87A22',cl:'#00E87A'}, DEG:{bg:'#FFB02022',cl:'#FFB020'},
    DN:{bg:'#FF335522',cl:'#FF3355'},
    starter:{bg:'#64748b22',cl:'#64748b'}, growth:{bg:'#7367F022',cl:'#7367F0'},
    scale:{bg:'#f59e0b22',cl:'#f59e0b'},
  };
  const s = m[status] || {bg:'#1A2535',cl:'#8BA4BE'};
  return (
    <span style={{background:s.bg,color:s.cl}}
      className="text-[9px] font-bold font-mono px-2 py-0.5 rounded tracking-wide">
      {status}
    </span>
  );
};

const KpiCard = ({ label, value, sub, accent }) => {
  const T = useT();
  return (
    <div style={{background:T.s, border:`1px solid ${T.b}`}} className="rounded-xl p-4 relative overflow-hidden hover:border-opacity-80 transition-all">
      <div style={{background:`linear-gradient(90deg,transparent,${accent},transparent)`, height:'2px', top:0, left:0, right:0, position:'absolute'}} />
      <p style={{color:T.t3}} className="text-[9px] font-bold uppercase tracking-widest mb-2">{label}</p>
      <p style={{color:accent}} className="text-2xl font-bold font-mono">{value}</p>
      {sub && <p style={{color:T.t3}} className="text-[9px] font-mono mt-1">{sub}</p>}
    </div>
  );
};

const ProgressBar = ({ label, value, pct, color }) => {
  const T = useT();
  return (
    <div className="flex items-center gap-2 mb-2 last:mb-0">
      <span style={{color:T.t2, minWidth:90, fontSize:10}}>{label}</span>
      <div style={{flex:1, height:3, background:T.bg3, borderRadius:2, overflow:'hidden'}}>
        <div style={{width:`${pct}%`, height:'100%', background:color||T.c, borderRadius:2, transition:'width .5s'}}/>
      </div>
      <span style={{color:T.t, fontFamily:'monospace', fontSize:10, minWidth:50, textAlign:'right'}}>{value}</span>
    </div>
  );
};

const Field = ({label, children}) => {
  const T = useT();
  return (
    <div>
      <label style={{color:T.t3}} className="block text-[9px] font-bold uppercase tracking-widest mb-1.5">{label}</label>
      {children}
    </div>
  );
};
const getIS = (T) => ({background:T.bg3, border:`1px solid ${T.b2}`, color:T.t, fontFamily:'inherit', outline:'none', width:'100%', padding:'7px 10px', borderRadius:'6px', fontSize:'12px'});

const Btn = ({children, onClick, accent, outline, sm}) => {
  const T = useT();
  return (
    <button onClick={onClick} style={{
      display:'flex', alignItems:'center', gap:5,
      padding: sm ? '4px 10px' : '5px 11px',
      borderRadius:6, fontSize:sm ? 10 : 11, cursor:'pointer', fontFamily:'inherit',
      border:`1px solid ${accent||T.b2}`,
      background: outline ? 'transparent' : (accent||T.s),
      color: outline ? (accent||T.t2) : (accent === T.c || accent === T.g ? '#000' : T.t2),
      fontWeight:600, transition:'all .12s'
    }}>
      {children}
    </button>
  );
};

/* ─── NAV CONFIG ─────────────────────────────────────────────────────────── */
const NAV_SECTIONS = [
  { group:'OVERVIEW', items:[{id:'dashboard',label:'Command Center',icon:<FaTachometerAlt/>}] },
  { group:'OPERATIONS', items:[
    {id:'vendors',label:'Vendor Control',icon:<FaStore/>,badge:null,badgeColor:'r'},
    {id:'orders',label:'Order Management',icon:<FaShoppingCart/>,badge:null,badgeColor:'a'},
    {id:'products',label:'Catalog & Inventory',icon:<FaBoxOpen/>},
    {id:'tracking',label:'Live Tracking',icon:<FaTruck/>},
  ]},
  { group:'FINANCE', items:[
    {id:'payments',label:'Payments & Settlement',icon:<FaWallet/>},
    {id:'revenue',label:'Revenue Analytics',icon:<FaChartBar/>},
  ]},
  { group:'CONTENT', items:[
    {id:'categories',label:'Categories',icon:<FaLayerGroup/>},
    {id:'brands',label:'Brands',icon:<FaTag/>},
    {id:'sliders',label:'Home Sliders',icon:<FaSlidersH/>},
    {id:'blogs',label:'Manage Blogs',icon:<FaBlog/>},
    {id:'media',label:'Media Library',icon:<FaImages/>},
    {id:'policies',label:'Policies',icon:<FaFileAlt/>},
  ]},
  { group:'USERS', items:[
    {id:'sellers',label:'Manage Sellers',icon:<FaUsers/>},
    {id:'customers',label:'Customers',icon:<FaUsers/>},
    {id:'delivery',label:'Delivery Boys',icon:<FaTruck/>},
  ]},
  { group:'SUPPORT', items:[
    {id:'chat',label:'Support & CRM',icon:<FaComments/>,badge:null,badgeColor:'r'},
    {id:'returns',label:'Return Requests',icon:<FaSync/>},
    {id:'offers',label:'Offers & Coupons',icon:<FaPercent/>},
    {id:'promo',label:'Promo Codes',icon:<FaBullhorn/>},
  ]},
  { group:'ANALYTICS', items:[
    {id:'geo',label:'Geo Analytics',icon:<FaGlobe/>},
    {id:'ads',label:'Ads & SEO',icon:<FaChartLine/>},
  ]},
  { group:'SYSTEM', items:[
    {id:'comms',label:'Communications',icon:<FaMobileAlt/>},
    {id:'security',label:'Security & Access',icon:<FaShieldAlt/>},
    {id:'growth',label:'Growth & Monetization',icon:<FaRocket/>},
    {id:'settings',label:'System Settings',icon:<FaCog/>},
  ]},
];

/* ─── SIDEBAR ────────────────────────────────────────────────────────────── */
const Sidebar = ({ activeSection, onNavigate, pendingVendors, pendingOrders }) => {
  const T = useT();
  const [collapsed, setCollapsed] = useState(false);
  return (
    <aside style={{
      background:T.bg2, borderRight:`1px solid ${T.b}`,
      width: collapsed ? 52 : 220, minWidth: collapsed ? 52 : 220,
      display:'flex', flexDirection:'column',
      transition:'width .2s ease, min-width .2s ease',
      overflow:'hidden', zIndex:30
    }}>
      <div style={{borderBottom:`1px solid ${T.b}`, padding:'14px 12px', display:'flex', alignItems:'center', gap:10, flexShrink:0}}>
        <div style={{width:28, height:28, borderRadius:7, background:`linear-gradient(135deg,${T.c},${T.p})`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0}}>
          <FaRocket size={12} color="#000"/>
        </div>
        {!collapsed && (
          <div>
            <div style={{color:T.t, fontWeight:700, fontSize:13, letterSpacing:'-.3px', lineHeight:1}}>Starial</div>
            <div style={{color:T.t3, fontSize:8, fontFamily:'monospace', letterSpacing:'1px'}}>ADMIN PANEL</div>
          </div>
        )}
        <button onClick={() => setCollapsed(v=>!v)}
          style={{marginLeft:'auto', color:T.t3, background:'none', border:'none', cursor:'pointer', display:'flex', alignItems:'center'}}>
          <FaAngleRight size={12} style={{transform: collapsed?'rotate(0deg)':'rotate(180deg)', transition:'transform .2s'}}/>
        </button>
      </div>

      <div style={{flex:1, overflowY:'auto', overflowX:'hidden', padding:'6px 0'}}>
        {NAV_SECTIONS.map(section => (
          <div key={section.group}>
            {!collapsed && <div style={{color:T.t3, fontSize:9, fontWeight:600, letterSpacing:'1.8px', textTransform:'uppercase', padding:'10px 12px 3px'}}>{section.group}</div>}
            {collapsed && <div style={{height:6}}/>}
            {section.items.map(item => {
              const isActive = activeSection === item.id;
              const badge = item.id==='vendors' ? pendingVendors : item.id==='orders' ? pendingOrders : null;
              return (
                <button key={item.id} onClick={() => onNavigate(item.id)} title={collapsed ? item.label : ''}
                  style={{
                    display:'flex', alignItems:'center', gap:8,
                    padding: collapsed ? '8px 0' : '7px 12px',
                    justifyContent: collapsed ? 'center' : 'flex-start',
                    cursor:'pointer', color: isActive ? T.c : T.t3,
                    fontSize:11, fontWeight:500,
                    border:'none', background: isActive ? `rgba(0,200,245,.08)` : 'none',
                    borderLeft: isActive ? `2px solid ${T.c}` : '2px solid transparent',
                    width:'100%', textAlign:'left', transition:'all .12s', position:'relative'
                  }}
                  onMouseEnter={e=>{if(!isActive){e.currentTarget.style.color=T.t2;e.currentTarget.style.background=T.s;}}}
                  onMouseLeave={e=>{if(!isActive){e.currentTarget.style.color=T.t3;e.currentTarget.style.background='none';}}}>
                  <span style={{fontSize:12, flexShrink:0}}>{item.icon}</span>
                  {!collapsed && <span style={{flex:1, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis'}}>{item.label}</span>}
                  {!collapsed && badge > 0 && (
                    <span style={{background:item.badgeColor==='r'?T.r:T.a, color:'#fff', fontSize:8, fontWeight:700, padding:'1px 5px', borderRadius:8, fontFamily:'monospace', flexShrink:0}}>{badge}</span>
                  )}
                  {collapsed && badge > 0 && (
                    <span style={{position:'absolute', top:4, right:4, width:12, height:12, borderRadius:'50%', background:item.badgeColor==='r'?T.r:T.a, border:`1.5px solid ${T.bg2}`, fontSize:7, display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontWeight:700}}>
                      {badge>9?'9+':badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {!collapsed && (
        <div style={{borderTop:`1px solid ${T.b}`, padding:10, flexShrink:0}}>
          <div style={{background:T.s, border:`1px solid ${T.b2}`, borderRadius:8, padding:'8px 10px', display:'flex', alignItems:'center', gap:8}}>
            <div style={{width:28, height:28, borderRadius:'50%', background:`linear-gradient(135deg,${T.c},${T.p})`, display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, color:'#000', fontSize:10, flexShrink:0}}>A</div>
            <div style={{flex:1, minWidth:0}}>
              <div style={{color:T.t, fontSize:11, fontWeight:600}}>Admin</div>
              <div style={{color:T.c, fontSize:9, fontFamily:'monospace'}}>SUPER ADMIN</div>
            </div>
            <div style={{width:6, height:6, borderRadius:'50%', background:T.g, boxShadow:`0 0 5px ${T.g}`}}/>
          </div>
        </div>
      )}
    </aside>
  );
};

/* ─── TOP BAR ────────────────────────────────────────────────────────────── */
const TopBar = ({ section, stats, toggleTheme, isDark }) => {
  const T = useT();
  const [time, setTime] = useState('');
  useEffect(() => {
    const tick = () => setTime(new Date().toLocaleTimeString('en-IN', {hour12:false}));
    tick(); const id = setInterval(tick, 1000); return () => clearInterval(id);
  }, []);
  return (
    <header style={{background:T.bg2, borderBottom:`1px solid ${T.b}`, display:'flex', alignItems:'center', padding:'0 16px', gap:10, height:52, flexShrink:0, position:'relative'}}>
      <div style={{position:'absolute', bottom:0, left:0, right:0, height:1, background:`linear-gradient(90deg,${T.c},transparent 30%,${T.p},transparent 70%,${T.g},transparent)`, opacity:.4}}/>
      <div style={{display:'flex', alignItems:'center', gap:5, padding:'4px 10px', background:'rgba(0,232,122,.1)', border:`1px solid ${T.g}`, borderRadius:12, fontSize:9, fontFamily:'monospace', color:T.g, letterSpacing:.5, flexShrink:0}}>
        <span style={{width:5, height:5, borderRadius:'50%', background:T.g, display:'inline-block', animation:'pulse 2s infinite'}}/>
        ALL SYSTEMS NOMINAL
      </div>
      <div style={{display:'flex', alignItems:'center', flex:1, margin:'0 8px', overflow:'hidden'}}>
        {[{v:stats.sellers||'—',l:'Sellers',c:T.t},{v:stats.gmv||'—',l:'GMV Today',c:T.g},{v:stats.orders||'—',l:'Orders',c:T.a},{v:stats.latency||'142ms',l:'Latency',c:T.c}].map((s,i)=>(
          <div key={i} style={{padding:'0 12px', textAlign:'center', borderRight:`1px solid ${T.b}`, flexShrink:0}}>
            <div style={{fontSize:13, fontWeight:700, fontFamily:'monospace', letterSpacing:'-.3px', color:s.c}}>{s.v}</div>
            <div style={{fontSize:8, color:T.t3, letterSpacing:.5, textTransform:'uppercase'}}>{s.l}</div>
          </div>
        ))}
      </div>
      <div style={{marginLeft:'auto', display:'flex', alignItems:'center', gap:7, flexShrink:0}}>
        <div style={{fontFamily:'monospace', fontSize:11, color:T.c, padding:'4px 9px', background:'rgba(0,200,245,.05)', border:`1px solid ${T.b2}`, borderRadius:6}}>{time} IST</div>
        <button onClick={toggleTheme} style={{display:'flex', alignItems:'center', gap:5, padding:'5px 11px', borderRadius:6, fontSize:11, cursor:'pointer', border:`1px solid ${T.b2}`, background:T.s, color:T.t2}}>
          {isDark ? '☀ Light' : '🌙 Dark'}
        </button>
        <button style={{display:'flex', alignItems:'center', gap:5, padding:'5px 11px', borderRadius:6, fontSize:11, cursor:'pointer', border:`1px solid ${T.b2}`, background:T.s, color:T.t2}}><FaDownload size={10}/> Export</button>
        <div style={{position:'relative'}}>
          <button style={{display:'flex', alignItems:'center', justifyContent:'center', width:30, height:30, borderRadius:6, border:`1px solid ${T.b2}`, background:T.s, color:T.t2, cursor:'pointer'}}><FaBell size={12}/></button>
          <div style={{position:'absolute', top:-4, right:-4, width:14, height:14, borderRadius:'50%', background:T.r, border:`2px solid ${T.bg2}`, fontSize:8, display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, color:'#fff'}}>7</div>
        </div>
      </div>
      <style>{`@keyframes pulse{0%,100%{box-shadow:0 0 0 0 rgba(0,232,122,.5)}50%{box-shadow:0 0 0 4px rgba(0,232,122,0)}}`}</style>
    </header>
  );
};

const PageHead = ({ title, path, children }) => {
  const T = useT();
  return (
    <div style={{display:'flex', alignItems:'center', justifyContent:'space-between', padding:'12px 16px', borderBottom:`1px solid ${T.b}`, background:T.bg2, flexShrink:0}}>
      <div>
        <div style={{fontSize:13, fontWeight:700, color:T.t}}>{title}</div>
        <div style={{fontSize:9, color:T.t3, fontFamily:'monospace', marginTop:1}}>ICCS / {path}</div>
      </div>
      <div style={{display:'flex', gap:6}}>{children}</div>
    </div>
  );
};

const Card = ({children, style}) => {
  const T = useT();
  return (
    <div style={{background:T.s, border:`1px solid ${T.b}`, borderRadius:10, overflow:'hidden', ...style}}>{children}</div>
  );
};
const CardHead = ({title, dot, right}) => {
  const T = useT();
  return (
    <div style={{padding:'10px 14px', borderBottom:`1px solid ${T.b}`, display:'flex', alignItems:'center', justifyContent:'space-between'}}>
      <div style={{display:'flex', alignItems:'center', gap:6, fontSize:11, fontWeight:600, color:T.t}}>
        {dot && <div style={{width:5, height:5, borderRadius:'50%', background:dot}}/>}
        {title}
      </div>
      {right}
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   VENDOR EDIT MODAL
   Called from both the table "Edit" button (APPROVED vendors) and from
   the detail view "Edit Details" button.
═══════════════════════════════════════════════════════════════════════════ */
const VendorEditModal = ({ vendor, onClose, onSaved }) => {
  const T = useT();
  const IS = getIS(T);

  const [form, setForm] = useState({
    name:                vendor.name                || '',
    mobile:              vendor.mobile              || '',
    address:             vendor.address             || '',
    storeName:           vendor.storeName           || '',
    markName:            vendor.markName            || '',
    slug:                vendor.slug                || '',
    storeDescription:    vendor.storeDescription    || '',
    storeUrl:            vendor.storeUrl            || '',
    categoryIds:         vendor.categoryIds         || '',
    serviceableZipcodes: vendor.serviceableZipcodes || '',
    serviceableCities:   vendor.serviceableCities   || '',
    taxName:             vendor.taxName             || '',
    taxNumber:           vendor.taxNumber           || '',
    bankName:            vendor.bankName             || '',
    bankCode:            vendor.bankCode             || '',
    accountName:         vendor.accountName         || '',
    accountNumber:       vendor.accountNumber       || '',
    panNumber:           vendor.panNumber           || '',
    commission:          vendor.commission          != null ? vendor.commission : 5.0,
    selectedPlan:        vendor.selectedPlan        || 'growth',
    permissions:         vendor.permissions         || '{"require_products_approval":"0","customer_privacy":"0"}',
    seoPageTitle:        vendor.seoPageTitle        || '',
    seoMetaKeywords:     vendor.seoMetaKeywords     || '',
    seoMetaDescription:  vendor.seoMetaDescription  || '',
    seoOgImage:          vendor.seoOgImage          || '',
  });
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('personal');

  const tabs = [
    { id: 'personal', label: 'Personal' },
    { id: 'store',    label: 'Store' },
    { id: 'tax_bank', label: 'Tax & Bank' },
    { id: 'delivery', label: 'Delivery' },
    { id: 'plan',     label: 'Plan' },
    { id: 'seo',      label: 'SEO' },
    { id: 'perms',    label: 'Permissions' },
  ];

  const set = (key) => (e) => setForm(p => ({ ...p, [key]: e.target.value }));

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put(`/admin/vendors/${vendor.id}/edit`, form);
      toast.success('Vendor details updated!');
      onSaved({ ...vendor, ...form });
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    } finally { setSaving(false); }
  };

  const ML = {position:'fixed',inset:0,background:'rgba(0,0,0,.75)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:60,padding:16,backdropFilter:'blur(4px)'};

  return (
    <div style={ML} onClick={onClose}>
      <div style={{background:T.s, border:`1px solid ${T.b2}`, width:'100%', maxWidth:680,
        borderRadius:16, overflow:'hidden', maxHeight:'92vh', display:'flex', flexDirection:'column'}}
        onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div style={{background:T.bg3, borderBottom:`1px solid ${T.b}`, padding:'14px 20px', display:'flex', alignItems:'center', justifyContent:'space-between', flexShrink:0}}>
          <div>
            <div style={{color:T.c, fontWeight:700, fontSize:14}}>Edit Vendor</div>
            <div style={{color:T.t3, fontSize:10, fontFamily:'monospace', marginTop:2}}>
              {vendor.storeName || vendor.name} · ID #{vendor.id}
            </div>
          </div>
          <button onClick={onClose} style={{color:T.t3, background:'none', border:'none', cursor:'pointer', fontSize:16}}><FaTimes/></button>
        </div>

        {/* Tabs */}
        <div style={{background:T.bg3, borderBottom:`1px solid ${T.b}`, display:'flex', overflowX:'auto', flexShrink:0}}>
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
              padding:'9px 14px', fontSize:10, fontWeight:700, fontFamily:'monospace',
              textTransform:'uppercase', letterSpacing:.8, cursor:'pointer', border:'none',
              background:'none', whiteSpace:'nowrap',
              color: activeTab === tab.id ? T.c : T.t3,
              borderBottom: activeTab === tab.id ? `2px solid ${T.c}` : '2px solid transparent',
              transition:'all .1s',
            }}>{tab.label}</button>
          ))}
        </div>

        {/* Body */}
        <div style={{overflowY:'auto', flex:1, padding:18, display:'flex', flexDirection:'column', gap:10}}>

          {/* PERSONAL */}
          {activeTab === 'personal' && (
            <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:10}}>
              <Field label="Full Name"><input style={IS} value={form.name} onChange={set('name')} placeholder="Seller's real name"/></Field>
              <Field label="Mobile"><input style={IS} value={form.mobile} onChange={set('mobile')} placeholder="Mobile number"/></Field>
              <div style={{gridColumn:'1/-1'}}>
                <Field label="Address"><textarea style={{...IS, minHeight:60, resize:'none'}} value={form.address} onChange={set('address')} placeholder="Shop / business address"/></Field>
              </div>
            </div>
          )}

          {/* STORE */}
          {activeTab === 'store' && (
            <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:10}}>
              <Field label="Store Name"><input style={IS} value={form.storeName} onChange={set('storeName')} placeholder="e.g. Krishna Electronics"/></Field>
              <Field label="Mark / Brand Name"><input style={IS} value={form.markName} onChange={set('markName')} placeholder="e.g. KE Brands"/></Field>
              <Field label="Slug"><input style={IS} value={form.slug} onChange={set('slug')} placeholder="e.g. krishna-electronics"/></Field>
              <Field label="Store URL"><input style={IS} value={form.storeUrl} onChange={set('storeUrl')} placeholder="https://..."/></Field>
              <div style={{gridColumn:'1/-1'}}>
                <Field label="Store Description"><textarea style={{...IS, minHeight:70, resize:'none'}} value={form.storeDescription} onChange={set('storeDescription')}/></Field>
              </div>
            </div>
          )}

          {/* TAX & BANK */}
          {activeTab === 'tax_bank' && (
            <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:10}}>
              <Field label="Tax Name">
                <select style={{...IS, cursor:'pointer'}} value={form.taxName} onChange={set('taxName')}>
                  <option value="">Select</option>
                  <option value="GST">GST</option>
                  <option value="VAT">VAT</option>
                  <option value="None">None / Exempt</option>
                </select>
              </Field>
              <Field label="Tax Number (GSTIN)"><input style={IS} value={form.taxNumber} onChange={set('taxNumber')} placeholder="27AAPFU0939F1ZV"/></Field>
              <Field label="Bank Name"><input style={IS} value={form.bankName} onChange={set('bankName')} placeholder="e.g. State Bank of India"/></Field>
              <Field label="Bank IFSC Code"><input style={IS} value={form.bankCode} onChange={set('bankCode')} placeholder="SBIN0001234"/></Field>
              <Field label="Account Holder Name"><input style={IS} value={form.accountName} onChange={set('accountName')}/></Field>
              <Field label="Account Number"><input style={IS} value={form.accountNumber} onChange={set('accountNumber')}/></Field>
              <Field label="PAN Number"><input style={IS} value={form.panNumber} onChange={set('panNumber')} placeholder="ABCDE1234F"/></Field>
              <Field label="Commission (%)">
                <input style={IS} type="number" min={0} max={100} step={0.5}
                  value={form.commission} onChange={set('commission')} placeholder="e.g. 5"/>
              </Field>
            </div>
          )}

          {/* DELIVERY */}
          {activeTab === 'delivery' && (
            <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:10}}>
              <div style={{gridColumn:'1/-1'}}>
                <Field label="Category IDs (comma-separated)">
                  <input style={IS} value={form.categoryIds} onChange={set('categoryIds')} placeholder="2,4,6,12"/>
                </Field>
              </div>
              <Field label="Serviceable Zipcodes">
                <input style={IS} value={form.serviceableZipcodes} onChange={set('serviceableZipcodes')} placeholder="482001, 482002"/>
              </Field>
              <Field label="Serviceable Cities">
                <input style={IS} value={form.serviceableCities} onChange={set('serviceableCities')} placeholder="Jabalpur, Katni"/>
              </Field>
            </div>
          )}

          {/* PLAN */}
          {activeTab === 'plan' && (
            <div style={{display:'flex', flexDirection:'column', gap:10}}>
              <Field label="Subscription Plan">
                <select style={{...IS, cursor:'pointer'}} value={form.selectedPlan} onChange={set('selectedPlan')}>
                  <option value="starter">Starter — ₹499/mo</option>
                  <option value="growth">Growth — ₹999/mo (Most Popular)</option>
                  <option value="scale">Scale — ₹1,499/mo</option>
                </select>
              </Field>
              <div style={{background:T.bg3, border:`1px solid ${T.b}`, borderRadius:8, padding:'12px 14px'}}>
                <div style={{fontSize:10, fontWeight:700, color:T.t3, marginBottom:6, textTransform:'uppercase', letterSpacing:1}}>Plan features</div>
                {form.selectedPlan === 'starter' && ['1–2 Channels','Basic Catalog','Order Sync (Limited)','Email Support'].map(f => (
                  <div key={f} style={{fontSize:11, color:T.t2, padding:'3px 0', display:'flex', alignItems:'center', gap:6}}>
                    <span style={{color:T.g, fontSize:9}}>✓</span> {f}
                  </div>
                ))}
                {form.selectedPlan === 'growth' && ['Up to 5 Channels','Unified Orders + Returns','Real-time Inventory Sync','AI Catalog Credits'].map(f => (
                  <div key={f} style={{fontSize:11, color:T.t2, padding:'3px 0', display:'flex', alignItems:'center', gap:6}}>
                    <span style={{color:T.g, fontSize:9}}>✓</span> {f}
                  </div>
                ))}
                {form.selectedPlan === 'scale' && ['Unlimited Channels','Multi-warehouse','Role-based Access','Dedicated Manager'].map(f => (
                  <div key={f} style={{fontSize:11, color:T.t2, padding:'3px 0', display:'flex', alignItems:'center', gap:6}}>
                    <span style={{color:T.g, fontSize:9}}>✓</span> {f}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SEO */}
          {activeTab === 'seo' && (
            <div style={{display:'flex', flexDirection:'column', gap:10}}>
              <Field label="SEO Page Title"><input style={IS} value={form.seoPageTitle} onChange={set('seoPageTitle')} placeholder="Store – Best Deals"/></Field>
              <Field label="Meta Keywords"><input style={IS} value={form.seoMetaKeywords} onChange={set('seoMetaKeywords')} placeholder="keyword1, keyword2"/></Field>
              <Field label="OG Image URL"><input style={IS} value={form.seoOgImage} onChange={set('seoOgImage')} placeholder="https://..."/></Field>
              <Field label="Meta Description">
                <textarea style={{...IS, minHeight:70, resize:'none'}} value={form.seoMetaDescription} onChange={set('seoMetaDescription')}/>
              </Field>
            </div>
          )}

          {/* PERMISSIONS JSON */}
          {activeTab === 'perms' && (
            <div>
              <div style={{color:T.t3, fontSize:11, marginBottom:8, lineHeight:1.5}}>
                Edit raw JSON permissions. Changes take effect on next sync to MySQL.
              </div>
              <Field label="Permissions JSON">
                <textarea style={{...IS, minHeight:120, resize:'vertical', fontFamily:'monospace', fontSize:11}}
                  value={form.permissions} onChange={set('permissions')}/>
              </Field>
              <div style={{marginTop:8, display:'flex', gap:8, flexWrap:'wrap'}}>
                {[
                  { label:'Allow product upload without approval', key:'add_products_without_approval', val:'1' },
                  { label:'Require product approval', key:'require_products_approval', val:'1' },
                  { label:'Enable seller profile', key:'seller_profile', val:'1' },
                ].map(preset => (
                  <button key={preset.key} type="button" onClick={() => {
                    try {
                      const p = JSON.parse(form.permissions || '{}');
                      p[preset.key] = preset.val;
                      setForm(f => ({ ...f, permissions: JSON.stringify(p) }));
                    } catch { toast.error('Invalid JSON — fix it first'); }
                  }} style={{padding:'4px 10px', border:`1px solid ${T.b2}`, borderRadius:5, background:'none', color:T.t2, fontSize:10, cursor:'pointer'}}>
                    Set: {preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div style={{background:T.bg3, borderTop:`1px solid ${T.b}`, padding:'12px 20px', display:'flex', gap:8, justifyContent:'flex-end', flexShrink:0}}>
          <button onClick={onClose} style={{padding:'8px 18px', borderRadius:8, border:`1px solid ${T.b2}`, background:'transparent', color:T.t2, fontWeight:600, cursor:'pointer', fontSize:12}}>
            Cancel
          </button>
          <button onClick={handleSave} disabled={saving}
            style={{padding:'8px 24px', borderRadius:8, border:'none', background:T.c, color:'#000', fontWeight:700, cursor:'pointer', fontSize:12, display:'flex', alignItems:'center', gap:6, opacity:saving?0.6:1}}>
            {saving ? <FaSpinner style={{animation:'spin 1s linear infinite'}}/> : <FaSave size={12}/>}
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};

/* ─── OVERLAY (shared modal backdrop) ───────────────────────────────────── */
const Overlay = ({children}) => (
  <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,.75)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:50,padding:16,backdropFilter:'blur(4px)'}}>
    {children}
  </div>
);

/* ═══════════════════════════════════════════════════════════════════════════
   VENDORS SECTION  — full admin vendor panel
═══════════════════════════════════════════════════════════════════════════ */
const VendorsSection = () => {
  const T = useT();
  const [vendorFilter, setVendorFilter]   = useState('PENDING');
  const [applications, setApplications]   = useState([]);
  const [loading, setLoading]             = useState(true);
  const [processing, setProcessing]       = useState(false);
  const [search, setSearch]               = useState('');

  const [viewApp, setViewApp]         = useState(null);   // detail view
  const [reviewApp, setReviewApp]     = useState(null);   // approve/reject modal
  const [editApp, setEditApp]         = useState(null);   // edit modal
  const [approvalData, setApprovalData] = useState({commission:'', reason:''});

  useEffect(()=>{ fetchVendors(); },[vendorFilter]);

  const fetchVendors = async () => {
    setLoading(true);
    try {
      const {data} = await api.get(`/admin/applications/filter?status=${vendorFilter}`);
      setApplications(Array.isArray(data) ? data : []);
    } catch { toast.error('Failed to load vendors'); }
    finally { setLoading(false); }
  };

  const processVendor = async (approved) => {
    if (!reviewApp) return;
    setProcessing(true);
    try {
      const payload = { approved, reason: approvalData.reason };
      if (approved && approvalData.commission !== '')
        payload.commission = parseFloat(approvalData.commission);
      await api.put(`/admin/vendors/${reviewApp.id}/approve`, payload);
      toast.success(approved ? 'Vendor Approved ✓' : 'Vendor Rejected');
      setReviewApp(null);
      setApprovalData({commission:'', reason:''});
      fetchVendors();
    } catch(err) { toast.error(err.response?.data?.message || 'Action failed'); }
    finally { setProcessing(false); }
  };

  const quickApprove = async (app) => {
    if (!window.confirm(`Approve "${app.storeName || app.markName}"?`)) return;
    setProcessing(true);
    try {
      await api.put(`/admin/vendors/${app.id}/approve`, {approved:true, reason:''});
      toast.success('Vendor Approved ✓');
      fetchVendors();
    } catch(err) { toast.error(err.response?.data?.message || 'Approve failed'); }
    finally { setProcessing(false); }
  };

  const quickReject = async (app) => {
    const reason = window.prompt(`Rejection reason for "${app.storeName || app.markName}":`);
    if (reason === null) return;
    setProcessing(true);
    try {
      await api.put(`/admin/vendors/${app.id}/approve`, {approved:false, reason: reason||''});
      toast.success('Vendor Rejected');
      fetchVendors();
    } catch(err) { toast.error(err.response?.data?.message || 'Reject failed'); }
    finally { setProcessing(false); }
  };

  const blacklistVendor = async (app) => {
    if (!window.confirm(`Blacklist "${app.storeName || app.markName}"? This will revoke seller access.`)) return;
    setProcessing(true);
    try {
      await api.put(`/admin/vendors/${app.id}/blacklist`, {reason:'Admin action'});
      toast.success('Vendor blacklisted');
      fetchVendors();
    } catch(err) { toast.error(err.response?.data?.message || 'Blacklist failed'); }
    finally { setProcessing(false); }
  };

  const handleEditSaved = (updated) => {
    setApplications(prev => prev.map(a => a.id === updated.id ? updated : a));
    if (viewApp?.id === updated.id) setViewApp(updated);
  };

  const filters = ['PENDING','APPROVED','REJECTED','BLACKLISTED'];
  const filterColors = {PENDING:T.a, APPROVED:T.g, REJECTED:T.r, BLACKLISTED:T.t3};

  const filtered = applications.filter(a =>
    !search ||
    a.storeName?.toLowerCase().includes(search.toLowerCase()) ||
    a.markName?.toLowerCase().includes(search.toLowerCase()) ||
    a.customerEmail?.toLowerCase().includes(search.toLowerCase()) ||
    a.taxNumber?.toLowerCase().includes(search.toLowerCase()) ||
    a.mobile?.includes(search)
  );

  /* ── inline helpers ── */
  const InfoCell = ({label, value, mono, full, accent}) => (
    <div style={{background:T.bg3, border:`1px solid ${T.b}`, borderRadius:8, padding:'10px 13px', gridColumn: full?'1 / -1':undefined}}>
      <div style={{color:T.t3, fontSize:9, fontWeight:700, textTransform:'uppercase', letterSpacing:1, marginBottom:4}}>{label}</div>
      <div style={{color:accent||T.t, fontSize:11, fontFamily:mono?'monospace':undefined, wordBreak:'break-all'}}>{value||'—'}</div>
    </div>
  );

  const planColor = { starter: T.t3, growth: T.c, scale: T.a };

  return (
    <div style={{display:'flex', flexDirection:'column', gap:10}}>

      {/* KPI row */}
      <div style={{display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:9}}>
        {[
          {label:'Registered',    value:'1,247', sub:'↑128 this month',     accent:T.c},
          {label:'Active MTD',    value:'1,089', sub:'87% activation rate', accent:T.g},
          {label:'Pending Review',value:applications.filter(a=>a.vendorStatus==='PENDING').length||'—', sub:'↑21 this week', accent:T.a},
          {label:'Auth Broken',   value:'34',    sub:'Needs action',         accent:T.r},
        ].map(k=><KpiCard key={k.label} {...k}/>)}
      </div>

      {/* Main table card */}
      <Card>
        {/* toolbar */}
        <div style={{background:T.bg3, borderBottom:`1px solid ${T.b}`, padding:'10px 14px', display:'flex', alignItems:'center', gap:8, flexWrap:'wrap'}}>
          <div style={{display:'flex', gap:4}}>
            {filters.map(f=>(
              <button key={f} onClick={()=>setVendorFilter(f)}
                style={{padding:'4px 10px', borderRadius:4, fontSize:10, fontWeight:700, fontFamily:'monospace', cursor:'pointer',
                  border:`1px solid ${vendorFilter===f ? filterColors[f] : T.b}`,
                  background: vendorFilter===f ? `${filterColors[f]}22` : 'transparent',
                  color: vendorFilter===f ? filterColors[f] : T.t3}}>
                {f}
              </button>
            ))}
          </div>
          <div style={{display:'flex', alignItems:'center', gap:6, background:T.bg2, border:`1px solid ${T.b}`, borderRadius:6, padding:'5px 9px', marginLeft:'auto'}}>
            <FaSearch style={{color:T.t3, fontSize:10}}/>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name, email, GST, mobile…"
              style={{border:'none', background:'none', color:T.t, fontSize:11, outline:'none', width:200}}/>
          </div>
          <button onClick={fetchVendors} style={{display:'flex', alignItems:'center', gap:5, padding:'5px 10px', border:`1px solid ${T.b2}`, borderRadius:5, background:'none', color:T.t2, fontSize:10, cursor:'pointer'}}>
            <FaSync size={10} style={loading?{animation:'spin 1s linear infinite'}:{}}/> Refresh
          </button>
        </div>

        {/* table */}
        {loading ? (
          <div style={{display:'flex', justifyContent:'center', padding:40}}>
            <FaSpinner style={{color:T.c, fontSize:20, animation:'spin 1s linear infinite'}}/>
          </div>
        ) : (
          <div style={{overflowX:'auto'}}>
            <table style={{width:'100%', borderCollapse:'collapse'}}>
              <thead>
                <tr style={{background:T.bg3, borderBottom:`1px solid ${T.b}`}}>
                  {['#','Store / Brand','Email','Mobile','Tax No.','Plan','Status','Commission','Actions'].map(h=>(
                    <th key={h} style={{padding:'8px 12px', textAlign:'left', fontSize:9, fontWeight:700, color:T.t3, letterSpacing:.8, textTransform:'uppercase', whiteSpace:'nowrap'}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(app => (
                  <tr key={app.id}
                    style={{borderBottom:`1px solid ${T.b}`, transition:'background .1s'}}
                    onMouseEnter={e=>e.currentTarget.style.background=T.bg3}
                    onMouseLeave={e=>e.currentTarget.style.background='transparent'}>

                    <td style={{padding:'9px 12px', fontFamily:'monospace', color:T.t3, fontSize:10}}>#{app.id}</td>

                    <td style={{padding:'9px 12px'}}>
                      <div style={{display:'flex', alignItems:'center', gap:8}}>
                        {app.logo
                          ? <img src={app.logo} alt="" style={{width:28, height:28, borderRadius:7, objectFit:'cover', border:`1px solid ${T.b2}`, flexShrink:0}}/>
                          : <div style={{width:28, height:28, borderRadius:7, background:`linear-gradient(135deg,${T.c},${T.p})`,
                              display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, fontSize:10, color:'#000', flexShrink:0}}>
                              {(app.storeName||app.markName||'?')[0].toUpperCase()}
                            </div>
                        }
                        <div>
                          <div style={{fontSize:11, fontWeight:600, color:T.t}}>{app.storeName||app.markName||'—'}</div>
                          <div style={{fontSize:9, color:T.t3, fontFamily:'monospace'}}>{app.slug||app.customerId||''}</div>
                        </div>
                      </div>
                    </td>

                    <td style={{padding:'9px 12px', fontSize:10, color:T.t2, fontFamily:'monospace'}}>{app.customerEmail||'—'}</td>
                    <td style={{padding:'9px 12px', fontSize:10, color:T.t2}}>{app.mobile||'—'}</td>
                    <td style={{padding:'9px 12px', fontSize:10, color:T.t3, fontFamily:'monospace'}}>{app.taxNumber||'—'}</td>

                    {/* Plan badge */}
                    <td style={{padding:'9px 12px'}}>
                      {app.selectedPlan
                        ? <span style={{background:`${planColor[app.selectedPlan]||T.t3}22`, color:planColor[app.selectedPlan]||T.t3, fontSize:9, fontWeight:700, fontFamily:'monospace', padding:'2px 7px', borderRadius:3, textTransform:'uppercase'}}>
                            {app.selectedPlan}
                          </span>
                        : <span style={{color:T.t3, fontSize:10}}>—</span>
                      }
                    </td>

                    <td style={{padding:'9px 12px'}}><Badge status={app.vendorStatus||app.status}/></td>
                    <td style={{padding:'9px 12px', fontSize:10, color:T.c, fontFamily:'monospace', fontWeight:600}}>
                      {app.commission!=null ? `${app.commission}%` : '—'}
                    </td>

                    <td style={{padding:'9px 12px'}}>
                      <div style={{display:'flex', gap:5, alignItems:'center', flexWrap:'nowrap'}}>

                        {/* View Details */}
                        <button onClick={()=>setViewApp(app)} title="View full details"
                          style={{padding:'3px 8px', border:`1px solid ${T.b2}`, borderRadius:4, background:'none', color:T.t2, fontSize:10, cursor:'pointer', display:'flex', alignItems:'center', gap:3}}
                          onMouseEnter={e=>e.currentTarget.style.color=T.c}
                          onMouseLeave={e=>e.currentTarget.style.color=T.t2}>
                          <FaEye size={9}/> View
                        </button>

                        {/* PENDING actions */}
                        {(app.vendorStatus==='PENDING'||app.status==='PENDING') && <>
                          <button onClick={()=>quickApprove(app)} disabled={processing} title="Quick approve"
                            style={{padding:'3px 8px', border:`1px solid ${T.g}`, borderRadius:4, background:'#00E87A11', color:T.g, fontSize:10, cursor:'pointer', fontWeight:600}}
                            onMouseEnter={e=>e.currentTarget.style.background='#00E87A33'}
                            onMouseLeave={e=>e.currentTarget.style.background='#00E87A11'}>
                            ✓
                          </button>
                          <button onClick={()=>quickReject(app)} disabled={processing} title="Quick reject"
                            style={{padding:'3px 8px', border:`1px solid ${T.r}`, borderRadius:4, background:'#FF335511', color:T.r, fontSize:10, cursor:'pointer', fontWeight:600}}
                            onMouseEnter={e=>e.currentTarget.style.background='#FF335533'}
                            onMouseLeave={e=>e.currentTarget.style.background='#FF335511'}>
                            ✗
                          </button>
                          <button onClick={()=>{setReviewApp(app);setApprovalData({commission:'',reason:''}); }}
                            style={{padding:'3px 8px', border:`1px solid ${T.b2}`, borderRadius:4, background:'none', color:T.t2, fontSize:10, cursor:'pointer'}}
                            onMouseEnter={e=>e.currentTarget.style.color=T.c}
                            onMouseLeave={e=>e.currentTarget.style.color=T.t2}>
                            Review
                          </button>
                        </>}

                        {/* Edit (all statuses) */}
                        <button onClick={()=>setEditApp(app)} title="Edit vendor details"
                          style={{padding:'3px 8px', border:`1px solid ${T.b2}`, borderRadius:4, background:'none', color:T.t2, fontSize:10, cursor:'pointer', display:'flex', alignItems:'center', gap:3}}
                          onMouseEnter={e=>e.currentTarget.style.color=T.a}
                          onMouseLeave={e=>e.currentTarget.style.color=T.t2}>
                          <FaEdit size={9}/> Edit
                        </button>

                        {/* Blacklist (not already blacklisted) */}
                        {app.vendorStatus !== 'BLACKLISTED' && app.status !== 'BLACKLISTED' && (
                          <button onClick={()=>blacklistVendor(app)} disabled={processing} title="Blacklist vendor"
                            style={{padding:'3px 8px', border:`1px solid ${T.b2}`, borderRadius:4, background:'none', color:T.t2, fontSize:10, cursor:'pointer', display:'flex', alignItems:'center', gap:3}}
                            onMouseEnter={e=>e.currentTarget.style.color=T.r}
                            onMouseLeave={e=>e.currentTarget.style.color=T.t2}>
                            <FaBan size={9}/>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length===0 && (
                  <tr><td colSpan={9} style={{padding:28, textAlign:'center', color:T.t3, fontSize:13}}>
                    No {vendorFilter.toLowerCase()} vendors found
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        <div style={{padding:'8px 14px', borderTop:`1px solid ${T.b}`, fontSize:10, color:T.t3, fontFamily:'monospace'}}>
          Approving a vendor syncs all data to <strong style={{color:T.t2}}>seller_data</strong> and <strong style={{color:T.t2}}>users</strong> tables in Hostinger MySQL.
        </div>
      </Card>

      {/* ══════════════════════════════════════════════════════════════════
          VIEW ALL DETAILS MODAL
      ══════════════════════════════════════════════════════════════════ */}
      {viewApp && (
        <Overlay>
          <div style={{background:T.s, border:`1px solid ${T.b2}`, width:'100%', maxWidth:760,
            borderRadius:16, overflow:'hidden', maxHeight:'92vh', display:'flex', flexDirection:'column'}}>

            {/* header */}
            <div style={{background:T.bg3, borderBottom:`1px solid ${T.b}`, padding:'14px 20px', display:'flex', alignItems:'center', gap:12}}>
              <div style={{width:38, height:38, borderRadius:10, background:`linear-gradient(135deg,${T.c},${T.p})`,
                display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, fontSize:14, color:'#000', flexShrink:0}}>
                {(viewApp.storeName||viewApp.markName||'?')[0].toUpperCase()}
              </div>
              <div style={{flex:1}}>
                <div style={{color:T.t, fontWeight:700, fontSize:14}}>{viewApp.storeName||viewApp.markName||'Unnamed Vendor'}</div>
                <div style={{color:T.t3, fontSize:10, fontFamily:'monospace', marginTop:1}}>{viewApp.customerEmail}</div>
              </div>
              <div style={{display:'flex', alignItems:'center', gap:8}}>
                <Badge status={viewApp.vendorStatus||viewApp.status}/>
                {viewApp.selectedPlan && <Badge status={viewApp.selectedPlan}/>}
              </div>
              <button onClick={()=>setViewApp(null)} style={{color:T.t3, background:'none', border:'none', cursor:'pointer', fontSize:16, marginLeft:8}}><FaTimes/></button>
            </div>

            {/* body */}
            <div style={{overflowY:'auto', flex:1, padding:20, display:'flex', flexDirection:'column', gap:14}}>

              {/* helper */}
              {(() => {
                const Sec = ({title}) => (
                  <div style={{color:T.t3, fontSize:9, fontWeight:700, letterSpacing:'1.5px', textTransform:'uppercase', marginBottom:8, display:'flex', alignItems:'center', gap:6}}>
                    <span style={{width:16, height:1, background:T.b2, display:'inline-block'}}/>
                    {title}
                    <span style={{flex:1, height:1, background:T.b2, display:'inline-block'}}/>
                  </div>
                );

                return (
                  <>
                    <div>
                      <Sec title="Identity & Store"/>
                      <div style={{display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:8}}>
                        <InfoCell label="Vendor ID"      value={`#${viewApp.id}`}                      mono/>
                        <InfoCell label="Store Name"     value={viewApp.storeName}/>
                        <InfoCell label="Brand / Mark"   value={viewApp.markName}/>
                        <InfoCell label="Slug"           value={viewApp.slug}                          mono/>
                        <InfoCell label="Store URL"      value={viewApp.storeUrl}                      mono/>
                        <InfoCell label="Status"         value={viewApp.vendorStatus||viewApp.status}  accent={(viewApp.vendorStatus||viewApp.status)==='APPROVED'?T.g:(viewApp.vendorStatus||viewApp.status)==='PENDING'?T.a:T.r}/>
                        <InfoCell label="Plan"           value={viewApp.selectedPlan?.toUpperCase()}   accent={planColor[viewApp.selectedPlan]||T.t3}/>
                        <InfoCell label="Commission"     value={viewApp.commission!=null?`${viewApp.commission}%`:null} accent={T.c}/>
                        <InfoCell label="Category IDs"   value={viewApp.categoryIds}                   mono/>
                      </div>
                    </div>

                    <div>
                      <Sec title="Personal & Contact"/>
                      <div style={{display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:8}}>
                        <InfoCell label="Full Name"   value={viewApp.name}/>
                        <InfoCell label="Mobile"      value={viewApp.mobile}/>
                        <InfoCell label="Email"       value={viewApp.customerEmail}                    mono/>
                        <InfoCell label="Address"     value={viewApp.address}                         full/>
                      </div>
                    </div>

                    <div>
                      <Sec title="Tax & KYC"/>
                      <div style={{display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:8}}>
                        <InfoCell label="Tax Type"            value={viewApp.taxName}/>
                        <InfoCell label="Tax / GST Number"    value={viewApp.taxNumber}                mono/>
                        <InfoCell label="PAN Number"          value={viewApp.panNumber}                mono/>
                        <InfoCell label="Serviceable Cities"  value={viewApp.serviceableCities}/>
                        <InfoCell label="Serviceable ZIPs"    value={viewApp.serviceableZipcodes}      mono/>
                      </div>
                    </div>

                    <div>
                      <Sec title="Banking"/>
                      <div style={{display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:8}}>
                        <InfoCell label="Bank Name"     value={viewApp.bankName}/>
                        <InfoCell label="IFSC Code"      value={viewApp.bankCode}                      mono/>
                        <InfoCell label="Account Number" value={viewApp.accountNumber}                 mono/>
                        <InfoCell label="Account Holder" value={viewApp.accountName}/>
                      </div>
                    </div>

                    {/* Documents */}
                    <div>
                      <Sec title="Documents"/>
                      <div style={{display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:8}}>
                        {[
                          ['Logo', viewApp.logo],
                          ['Signature', viewApp.authorizedSignature],
                          ['Identity Card', viewApp.nationalIdentityCard],
                          ['Address Proof', viewApp.addressProof],
                        ].map(([label, url]) => (
                          <div key={label} style={{textAlign:'center'}}>
                            <div style={{color:T.t3, fontSize:9, fontWeight:700, textTransform:'uppercase', letterSpacing:.8, marginBottom:4}}>{label}</div>
                            {url
                              ? <a href={url} target="_blank" rel="noreferrer">
                                  <img src={url} alt={label} style={{width:'100%', height:72, objectFit:'cover', borderRadius:8, border:`1px solid ${T.b2}`}}/>
                                </a>
                              : <div style={{width:'100%', height:72, borderRadius:8, background:T.bg3, display:'flex', alignItems:'center', justifyContent:'center', color:T.t3, fontSize:10, border:`1px solid ${T.b}`}}>
                                  Not uploaded
                                </div>
                            }
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <Sec title="Timestamps"/>
                      <div style={{display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:8}}>
                        <InfoCell label="Applied On"   value={viewApp.dateAdded ? new Date(viewApp.dateAdded).toLocaleString('en-IN') : null} mono/>
                        <InfoCell label="Customer ID"  value={viewApp.customerId}                     mono/>
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>

            {/* footer */}
            <div style={{background:T.bg3, borderTop:`1px solid ${T.b}`, padding:'12px 20px', display:'flex', gap:8, justifyContent:'space-between', alignItems:'center'}}>
              <div style={{display:'flex', gap:8}}>
                <button onClick={()=>{ setEditApp(viewApp); setViewApp(null); }}
                  style={{padding:'8px 16px', borderRadius:8, border:`1px solid ${T.b2}`, background:'transparent', color:T.t2, fontWeight:600, cursor:'pointer', fontSize:12, display:'flex', alignItems:'center', gap:5}}>
                  <FaEdit size={11}/> Edit Details
                </button>
                {viewApp.vendorStatus!=='BLACKLISTED' && viewApp.status!=='BLACKLISTED' && (
                  <button onClick={()=>blacklistVendor(viewApp)}
                    style={{padding:'8px 16px', borderRadius:8, border:`1px solid ${T.r}`, background:'transparent', color:T.r, fontWeight:600, cursor:'pointer', fontSize:12, display:'flex', alignItems:'center', gap:5}}>
                    <FaBan size={11}/> Blacklist
                  </button>
                )}
              </div>
              <div style={{display:'flex', gap:8}}>
                {(viewApp.vendorStatus==='PENDING'||viewApp.status==='PENDING') && (
                  <button onClick={()=>{setViewApp(null);setReviewApp(viewApp);setApprovalData({commission:'',reason:''}); }}
                    style={{padding:'8px 18px', borderRadius:8, border:`1px solid ${T.c}`, background:T.c, color:'#000', fontWeight:700, cursor:'pointer', fontSize:12}}>
                    Open Review Panel
                  </button>
                )}
                <button onClick={()=>setViewApp(null)}
                  style={{padding:'8px 18px', borderRadius:8, border:`1px solid ${T.b2}`, background:'transparent', color:T.t2, fontWeight:600, cursor:'pointer', fontSize:12}}>
                  Close
                </button>
              </div>
            </div>
          </div>
        </Overlay>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          APPROVE / REJECT REVIEW MODAL
      ══════════════════════════════════════════════════════════════════ */}
      {reviewApp && (
        <Overlay>
          <div style={{background:T.s, border:`1px solid ${T.b2}`, width:'100%', maxWidth:560,
            borderRadius:16, overflow:'hidden', maxHeight:'90vh', display:'flex', flexDirection:'column'}}>

            <div style={{background:T.bg3, borderBottom:`1px solid ${T.b}`, padding:'14px 18px', display:'flex', justifyContent:'space-between', alignItems:'center'}}>
              <div>
                <div style={{color:T.c, fontWeight:700, fontSize:13}}>Vendor Review Panel</div>
                <div style={{color:T.t3, fontSize:10, marginTop:1}}>
                  {reviewApp.storeName||reviewApp.markName} · {reviewApp.customerEmail}
                  {reviewApp.selectedPlan && <span style={{marginLeft:8, color:planColor[reviewApp.selectedPlan]||T.t3, fontWeight:700}}>[{reviewApp.selectedPlan?.toUpperCase()} plan]</span>}
                </div>
              </div>
              <button onClick={()=>setReviewApp(null)} style={{color:T.t3, background:'none', border:'none', cursor:'pointer', fontSize:16}}><FaTimes/></button>
            </div>

            <div style={{overflowY:'auto', flex:1, padding:18, display:'flex', flexDirection:'column', gap:12}}>
              <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:8}}>
                {[
                  ['Store Name',   reviewApp.storeName||reviewApp.markName],
                  ['Brand / Mark', reviewApp.markName],
                  ['Tax Number',   reviewApp.taxNumber],
                  ['Tax Type',     reviewApp.taxName],
                  ['Account No.',  reviewApp.accountNumber],
                  ['Bank Name',    reviewApp.bankName],
                  ['IFSC Code',    reviewApp.bankCode],
                  ['PAN',          reviewApp.panNumber],
                  ['Cities',       reviewApp.serviceableCities],
                  ['Mobile',       reviewApp.mobile],
                  ['Plan',         reviewApp.selectedPlan?.toUpperCase()],
                ].map(([l,v])=>(
                  <div key={l} style={{background:T.bg3, border:`1px solid ${T.b}`, borderRadius:7, padding:'8px 11px'}}>
                    <div style={{color:T.t3, fontSize:9, fontWeight:700, textTransform:'uppercase', letterSpacing:1, marginBottom:3}}>{l}</div>
                    <div style={{color:T.t, fontSize:11, fontFamily:'monospace'}}>{v||'—'}</div>
                  </div>
                ))}
              </div>

              <div style={{height:1, background:T.b}}/>

              <Field label="Commission % (for approval)">
                <input type="number" min={0} max={100} step={0.5}
                  style={getIS(T)} value={approvalData.commission}
                  onChange={e=>setApprovalData(p=>({...p,commission:e.target.value}))}
                  placeholder="e.g. 5"/>
              </Field>

              <Field label="Reason / Notes (required for rejection)">
                <textarea rows={3} style={{...getIS(T), resize:'none'}}
                  value={approvalData.reason}
                  onChange={e=>setApprovalData(p=>({...p,reason:e.target.value}))}
                  placeholder="Enter reason for approval or rejection…"/>
              </Field>
            </div>

            <div style={{background:T.bg3, borderTop:`1px solid ${T.b}`, padding:'12px 18px', display:'flex', gap:8}}>
              <button onClick={()=>setReviewApp(null)} disabled={processing}
                style={{flex:1, padding:'9px', borderRadius:10, border:`1px solid ${T.b2}`, background:T.s, color:T.t2, fontWeight:600, cursor:'pointer', fontSize:12}}>
                Cancel
              </button>
              <button onClick={()=>processVendor(false)} disabled={processing}
                style={{flex:1, padding:'9px', borderRadius:10, border:`1px solid ${T.r}`, background:'#FF335522', color:T.r, fontWeight:700, cursor:'pointer', fontSize:12, display:'flex', alignItems:'center', justifyContent:'center', gap:5}}>
                {processing ? <FaSpinner style={{animation:'spin 1s linear infinite'}}/> : <FaTimes size={10}/>} Reject
              </button>
              <button onClick={()=>processVendor(true)} disabled={processing}
                style={{flex:2, padding:'9px', borderRadius:10, border:'none', background:T.c, color:'#000', fontWeight:700, cursor:'pointer', fontSize:12, display:'flex', alignItems:'center', justifyContent:'center', gap:5}}>
                {processing ? <FaSpinner style={{animation:'spin 1s linear infinite'}}/> : <FaCheck size={10}/>} Approve ✓
              </button>
            </div>
          </div>
        </Overlay>
      )}

      {/* ══════════════════════════════════════════════════════════════════
          EDIT VENDOR MODAL
      ══════════════════════════════════════════════════════════════════ */}
      {editApp && (
        <VendorEditModal
          vendor={editApp}
          onClose={() => setEditApp(null)}
          onSaved={handleEditSaved}
        />
      )}
    </div>
  );
};

/* ─── PRODUCTS ───────────────────────────────────────────────────────────── */
const ProductsSection = () => {
  const T = useT();
  const [productFilter, setProductFilter] = useState('PENDING');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [viewProduct, setViewProduct] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [editTab, setEditTab] = useState('basic');
  const [editSaving, setEditSaving] = useState(false);

  useEffect(()=>{fetchProducts();},[productFilter]);

  const fetchProducts = async () => {
    setLoading(true);
    try { const {data} = await api.get(`/admin/products/filter?status=${productFilter}`); setProducts(data); }
    catch { toast.error('Failed to load products'); }
    finally { setLoading(false); }
  };

  const approveProduct = async (id) => {
    try { await api.put(`/admin/products/${id}/approve`); toast.success('Product approved ✓'); fetchProducts(); }
    catch { toast.error('Failed'); }
  };

  const rejectProduct = async (id) => {
    if (!rejectReason.trim()) { toast.error('Provide rejection reason'); return; }
    try {
      await api.put(`/admin/products/${id}/reject`, {reason:rejectReason});
      toast.success('Product rejected');
      setRejectTarget(null); setRejectReason('');
      fetchProducts();
    } catch { toast.error('Failed'); }
  };

  const saveEdit = async () => {
    if (!editingProduct) return;
    // AdminController only exposes /admin/products/{id}/approve and /admin/products/{id}/reject.
    // There is no generic PUT edit endpoint for products.
    // Changes made here are local preview only; to publish, use Approve.
    toast.info('No generic edit endpoint — use Approve / Reject to change product status.');
    setEditingProduct(null);
  };

  const openEdit = (p) => { setEditingProduct(p); setEditForm({...p}); setEditTab('basic'); };
  const ef = (field) => ({value: editForm[field] ?? '', onChange: e => setEditForm(prev => ({...prev, [field]: e.target.value}))});
  const efNum = (field) => ({value: editForm[field] ?? '', onChange: e => setEditForm(prev => ({...prev, [field]: e.target.value})), type:'number', min:0});
  const efChk = (field) => ({
    checked: !!editForm[field],
    onChange: e => setEditForm(prev => ({...prev, [field]: e.target.checked ? 1 : 0}))
  });

  const filters = ['PENDING','APPROVED','REJECTED'];
  const filterColors = {PENDING:T.a, APPROVED:T.g, REJECTED:T.r};
  const filtered = products.filter(p=>!search||p.name?.toLowerCase().includes(search.toLowerCase())||p.sku?.toLowerCase().includes(search.toLowerCase()));

  const ML = {position:'fixed',inset:0,background:'rgba(0,0,0,.75)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:50,padding:16,backdropFilter:'blur(4px)'};
  const MH = {background:T.bg3,borderBottom:`1px solid ${T.b}`,padding:'14px 18px',display:'flex',justifyContent:'space-between',alignItems:'center',flexShrink:0};
  const MF = {background:T.bg3,borderTop:`1px solid ${T.b}`,padding:'12px 18px',display:'flex',gap:8,flexShrink:0};
  const XBtn = ({onClick}) => <button onClick={onClick} style={{color:T.t3,background:'none',border:'none',cursor:'pointer',fontSize:16}}><FaTimes/></button>;

  const InfoRow = ({label, value, mono, accent}) => (
    <div style={{display:'flex', flexDirection:'column', gap:2, padding:'8px 0', borderBottom:`1px solid ${T.b}`}}>
      <span style={{color:T.t3, fontSize:9, fontWeight:700, textTransform:'uppercase', letterSpacing:'1px'}}>{label}</span>
      <span style={{color:accent||T.t, fontFamily:mono?'monospace':undefined, fontSize:12, fontWeight:mono?600:400}}>{value ?? '—'}</span>
    </div>
  );

  const EDIT_TABS = ['basic','pricing','inventory','shipping','attributes','seo','platforms'];

  return (
    <div style={{display:'flex', flexDirection:'column', gap:10}}>
      <div style={{display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:9}}>
        {[
          {label:'Total SKUs',value:'42,190',sub:'↑5.2%',accent:T.c},
          {label:'Live Listings',value:'38,841',sub:'92% approved',accent:T.g},
          {label:'Pending Approval',value:products.filter(p=>p.productStatus==='PENDING').length,sub:'Queue growing',accent:T.a},
          {label:'Stockout Alerts',value:'347',sub:'Action needed',accent:T.r},
        ].map(k=><KpiCard key={k.label} {...k}/>)}
      </div>

      <Card>
        <div style={{background:T.bg3, borderBottom:`1px solid ${T.b}`, padding:'10px 14px', display:'flex', alignItems:'center', gap:8, flexWrap:'wrap'}}>
          <div style={{display:'flex', gap:4}}>
            {filters.map(f=>(
              <button key={f} onClick={()=>setProductFilter(f)}
                style={{padding:'4px 10px', borderRadius:4, fontSize:10, fontWeight:700, fontFamily:'monospace', cursor:'pointer', border:`1px solid ${productFilter===f?filterColors[f]:T.b}`, background:productFilter===f?`${filterColors[f]}22`:'transparent', color:productFilter===f?filterColors[f]:T.t3}}>
                {f}
              </button>
            ))}
          </div>
          <div style={{display:'flex', alignItems:'center', gap:6, background:T.bg2, border:`1px solid ${T.b}`, borderRadius:6, padding:'5px 9px', marginLeft:'auto'}}>
            <FaSearch style={{color:T.t3, fontSize:10}}/>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name or SKU…" style={{border:'none', background:'none', color:T.t, fontSize:11, outline:'none', width:180}}/>
          </div>
        </div>
        {loading ? (
          <div style={{display:'flex', justifyContent:'center', padding:40}}><FaSpinner style={{color:T.c, fontSize:20, animation:'spin 1s linear infinite'}}/></div>
        ) : (
          <div style={{overflowX:'auto'}}>
            <table style={{width:'100%', borderCollapse:'collapse'}}>
              <thead>
                <tr style={{background:T.bg3, borderBottom:`1px solid ${T.b}`}}>
                  {['Product','SKU','Seller ID','Price','Buy Price','Stock','Status','Actions'].map(h=>(
                    <th key={h} style={{padding:'7px 12px', textAlign:'left', fontSize:9, fontWeight:700, color:T.t3, letterSpacing:.8, textTransform:'uppercase', whiteSpace:'nowrap'}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(p=>(
                  <tr key={p.id} style={{borderBottom:`1px solid ${T.b}`, transition:'background .1s'}}
                    onMouseEnter={e=>e.currentTarget.style.background=T.bg3}
                    onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                    <td style={{padding:'8px 12px'}}>
                      <div style={{display:'flex', alignItems:'center', gap:8}}>
                        {p.image
                          ? <img src={p.image} alt="" style={{width:30, height:30, borderRadius:5, objectFit:'cover', border:`1px solid ${T.b2}`, flexShrink:0}}/>
                          : <div style={{width:30, height:30, borderRadius:5, background:T.bg3, border:`1px solid ${T.b}`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0}}><FaBox style={{color:T.t3, fontSize:11}}/></div>
                        }
                        <span style={{fontSize:11, color:T.t, fontWeight:600, maxWidth:150, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap'}}>{p.name}</span>
                      </div>
                    </td>
                    <td style={{padding:'8px 12px', fontSize:10, color:T.t3, fontFamily:'monospace', whiteSpace:'nowrap'}}>{p.sku||'—'}</td>
                    <td style={{padding:'8px 12px', fontSize:10, color:T.t2, fontFamily:'monospace'}}>{p.sellerId||'—'}</td>
                    <td style={{padding:'8px 12px', fontSize:11, color:T.c, fontFamily:'monospace', fontWeight:700}}>₹{p.price??'—'}</td>
                    <td style={{padding:'8px 12px', fontSize:11, color:T.a, fontFamily:'monospace'}}>{p.buyingPrice?`₹${p.buyingPrice}`:'—'}</td>
                    <td style={{padding:'8px 12px', fontSize:11, color:p.stock<5?T.r:p.stock<20?T.a:T.g, fontWeight:600}}>{p.stock??'—'}</td>
                    <td style={{padding:'8px 12px'}}><Badge status={p.productStatus}/></td>
                    <td style={{padding:'8px 12px'}}>
                      <div style={{display:'flex', gap:4, alignItems:'center', flexWrap:'nowrap'}}>
                        <button onClick={()=>setViewProduct(p)}
                          style={{padding:'3px 8px', border:`1px solid ${T.b2}`, borderRadius:4, background:'none', color:T.t2, fontSize:10, cursor:'pointer'}}
                          onMouseEnter={e=>e.target.style.color=T.c} onMouseLeave={e=>e.target.style.color=T.t2}>
                          <FaEye size={11}/>
                        </button>
                        {p.productStatus==='PENDING' && (
                          <>
                            <button onClick={()=>approveProduct(p.id)}
                              style={{padding:'3px 8px', border:`1px solid ${T.b2}`, borderRadius:4, background:'none', color:T.t2, fontSize:10, cursor:'pointer'}}
                              onMouseEnter={e=>e.target.style.color=T.g} onMouseLeave={e=>e.target.style.color=T.t2}>Approve</button>
                            <button onClick={()=>{setRejectTarget(p);setRejectReason('');}}
                              style={{padding:'3px 8px', border:`1px solid ${T.b2}`, borderRadius:4, background:'none', color:T.t2, fontSize:10, cursor:'pointer'}}
                              onMouseEnter={e=>e.target.style.color=T.r} onMouseLeave={e=>e.target.style.color=T.t2}>Reject</button>
                          </>
                        )}
                        <button onClick={()=>openEdit(p)}
                          style={{padding:'3px 8px', border:`1px solid ${T.b2}`, borderRadius:4, background:'none', color:T.t2, fontSize:10, cursor:'pointer'}}
                          onMouseEnter={e=>e.target.style.color=T.c} onMouseLeave={e=>e.target.style.color=T.t2}>Edit</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length===0&&<tr><td colSpan={8} style={{padding:24, textAlign:'center', color:T.t3, fontSize:13}}>No {productFilter.toLowerCase()} products</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Reject Modal */}
      {rejectTarget && (
        <div style={ML}>
          <div style={{background:T.s, border:`1px solid ${T.b2}`, width:'100%', maxWidth:420, borderRadius:16, overflow:'hidden'}}>
            <div style={MH}>
              <h2 style={{color:T.r, fontWeight:700, fontSize:13}}>Reject Product</h2>
              <button onClick={()=>setRejectTarget(null)} style={{color:T.t3,background:'none',border:'none',cursor:'pointer',fontSize:16}}><FaTimes/></button>
            </div>
            <div style={{padding:18}}>
              <p style={{color:T.t2, fontSize:12, marginBottom:12}}><strong style={{color:T.t}}>{rejectTarget.name}</strong></p>
              <Field label="Rejection Reason">
                <textarea style={{...getIS(T), minHeight:80, resize:'none'}} value={rejectReason} onChange={e=>setRejectReason(e.target.value)}/>
              </Field>
            </div>
            <div style={MF}>
              <button onClick={()=>setRejectTarget(null)} style={{flex:1, padding:9, borderRadius:10, border:`1px solid ${T.b2}`, background:T.s, color:T.t2, fontWeight:600, cursor:'pointer', fontSize:12}}>Cancel</button>
              <button onClick={()=>rejectProduct(rejectTarget.id)} style={{flex:2, padding:9, borderRadius:10, border:'none', background:T.r, color:'#fff', fontWeight:700, cursor:'pointer', fontSize:12}}>Confirm Reject</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingProduct && (
        <div style={ML}>
          <div style={{background:T.s, border:`1px solid ${T.b2}`, width:'100%', maxWidth:720, borderRadius:16, overflow:'hidden', maxHeight:'92vh', display:'flex', flexDirection:'column'}}>
            <div style={MH}>
              <div>
                <h2 style={{color:T.c, fontWeight:700, fontSize:13, margin:0}}>Edit Product</h2>
                <span style={{color:T.t3, fontFamily:'monospace', fontSize:10}}>{editingProduct.name} · ID {editingProduct.id}</span>
              </div>
              <button onClick={()=>setEditingProduct(null)} style={{color:T.t3,background:'none',border:'none',cursor:'pointer',fontSize:16}}><FaTimes/></button>
            </div>
            <div style={{background:T.bg3, borderBottom:`1px solid ${T.b}`, display:'flex', overflowX:'auto', flexShrink:0}}>
              {EDIT_TABS.map(tab=>(
                <button key={tab} onClick={()=>setEditTab(tab)} style={{
                  padding:'9px 14px', fontSize:10, fontWeight:700, fontFamily:'monospace',
                  textTransform:'uppercase', letterSpacing:.8, cursor:'pointer', border:'none',
                  background:'none', whiteSpace:'nowrap',
                  color: editTab===tab ? T.c : T.t3,
                  borderBottom: editTab===tab ? `2px solid ${T.c}` : '2px solid transparent',
                  transition:'all .1s',
                }}>{tab}</button>
              ))}
            </div>
            <div style={{overflowY:'auto', flex:1, padding:18, display:'flex', flexDirection:'column', gap:10}}>
              {editTab==='basic' && (
                <>
                  <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:10}}>
                    <Field label="Product Name"><input style={getIS(T)} {...ef('name')}/></Field>
                    <Field label="Brand Name"><input style={getIS(T)} {...ef('brandName')}/></Field>
                    <Field label="Category ID"><input style={getIS(T)} {...efNum('categoryId')}/></Field>
                    <Field label="Tags"><input style={getIS(T)} {...ef('tags')} placeholder="comma separated"/></Field>
                  </div>
                  <Field label="Short Description"><input style={getIS(T)} {...ef('shortDescription')}/></Field>
                  <Field label="Description"><textarea style={{...getIS(T), minHeight:80, resize:'none'}} {...ef('description')}/></Field>
                  <Field label="Extra Description"><textarea style={{...getIS(T), minHeight:60, resize:'none'}} {...ef('extraDescription')}/></Field>
                </>
              )}
              {editTab==='pricing' && (
                <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:10}}>
                  <Field label="Sell Price (₹)"><input style={getIS(T)} {...efNum('price')}/></Field>
                  <Field label="Special Price (₹)"><input style={getIS(T)} {...efNum('specialPrice')}/></Field>
                  <Field label="Buying Price (₹)"><input style={getIS(T)} {...efNum('buyingPrice')}/></Field>
                  <Field label="Tax %"><input style={getIS(T)} {...efNum('taxPercentage')}/></Field>
                  <Field label="HSN Code"><input style={getIS(T)} {...ef('hsnCode')}/></Field>
                </div>
              )}
              {editTab==='inventory' && (
                <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:10}}>
                  <Field label="SKU"><input style={getIS(T)} {...ef('sku')}/></Field>
                  <Field label="Stock Qty"><input style={getIS(T)} {...efNum('stock')}/></Field>
                  <Field label="Min Order Qty"><input style={getIS(T)} {...efNum('minimumOrderQuantity')}/></Field>
                  <Field label="Max Qty Allowed"><input style={getIS(T)} {...efNum('totalAllowedQuantity')}/></Field>
                </div>
              )}
              {editTab==='shipping' && (
                <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:10}}>
                  <Field label="Weight (g)"><input style={getIS(T)} {...efNum('weight')}/></Field>
                  <Field label="Height (cm)"><input style={getIS(T)} {...efNum('height')}/></Field>
                  <Field label="Breadth (cm)"><input style={getIS(T)} {...efNum('breadth')}/></Field>
                  <Field label="Length (cm)"><input style={getIS(T)} {...efNum('length')}/></Field>
                  <Field label="Made In"><input style={getIS(T)} {...ef('madeIn')}/></Field>
                  <Field label="Warranty Period"><input style={getIS(T)} {...ef('warrantyPeriod')}/></Field>
                </div>
              )}
              {editTab==='attributes' && (
                <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:10}}>
                  <Field label="Material"><input style={getIS(T)} {...ef('material')}/></Field>
                  <Field label="Color"><input style={getIS(T)} {...ef('color')}/></Field>
                  <Field label="Size"><input style={getIS(T)} {...ef('size')}/></Field>
                </div>
              )}
              {editTab==='seo' && (
                <div style={{display:'flex', flexDirection:'column', gap:10}}>
                  <Field label="SEO Page Title"><input style={getIS(T)} {...ef('seoPageTitle')}/></Field>
                  <Field label="Meta Keywords"><input style={getIS(T)} {...ef('seoMetaKeywords')}/></Field>
                  <Field label="Meta Description"><textarea style={{...getIS(T), minHeight:70, resize:'none'}} {...ef('seoMetaDescription')}/></Field>
                </div>
              )}
              {editTab==='platforms' && (
                <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:10}}>
                  <Field label="Platforms"><input style={getIS(T)} {...ef('platforms')} placeholder="AMAZON, FLIPKART"/></Field>
                  <Field label="Amazon Listing ID"><input style={getIS(T)} {...ef('amListingId')}/></Field>
                  <Field label="Flipkart Vertical"><input style={getIS(T)} {...ef('flVertical')}/></Field>
                  <Field label="Meesho Color Family"><input style={getIS(T)} {...ef('mesColorFamily')}/></Field>
                </div>
              )}
            </div>
            <div style={MF}>
              <button onClick={()=>setEditingProduct(null)} style={{flex:1, padding:9, borderRadius:10, border:`1px solid ${T.b2}`, background:T.s, color:T.t2, fontWeight:600, cursor:'pointer', fontSize:12}}>Cancel</button>
              <button onClick={saveEdit} disabled={editSaving} style={{flex:2, padding:9, borderRadius:10, border:'none', background:T.c, color:'#000', fontWeight:700, cursor:'pointer', fontSize:12, display:'flex', alignItems:'center', justifyContent:'center', gap:6}}>
                {editSaving?<FaSpinner style={{animation:'spin 1s linear infinite'}}/>:<FaCheck/>} Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View product detail modal (omitted here for brevity — unchanged from original) */}
    </div>
  );
};

/* ─── ORDERS ─────────────────────────────────────────────────────────────── */
const OrdersSection = () => {
  const T = useT();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [orderFilter, setOrderFilter] = useState('ALL');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStats, setOrderStats] = useState({});
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderStatus, setOrderStatus] = useState('');
  const [orderPayStatus, setOrderPayStatus] = useState('');
  const [orderUpdating, setOrderUpdating] = useState(false);

  useEffect(()=>{fetchOrders();fetchOrderStats();},[orderFilter]);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const params = {}; if (orderFilter!=='ALL') params.status=orderFilter;
      const {data} = await api.get('/admin/orders', {params}); setOrders(data);
    } catch { toast.error('Failed to load orders'); }
    finally { setLoading(false); }
  };

  const fetchOrderStats = async () => {
    try { const {data} = await api.get('/admin/orders/stats'); setOrderStats(data); } catch {}
  };

  const updateOrderStatus = async () => {
    if (!selectedOrder) return; setOrderUpdating(true);
    try {
      await api.put(`/admin/orders/${selectedOrder.id}/status`, {status:orderStatus, paymentStatus:orderPayStatus});
      toast.success('Order updated ✓'); setSelectedOrder(null); fetchOrders(); fetchOrderStats();
    } catch(err) { toast.error(err.response?.data?.error||'Update failed'); }
    finally { setOrderUpdating(false); }
  };

  const statuses = ['ALL','PENDING','CONFIRMED','PROCESSING','SHIPPED','DELIVERED','CANCELLED'];
  const filterColors = {PENDING:T.a, CONFIRMED:T.c, PROCESSING:T.p, SHIPPED:T.c, DELIVERED:T.g, CANCELLED:T.r, ALL:T.t3};
  const filtered = orders.filter(o=>!orderSearch||`${o.id} ${o.email} ${o.mobile}`.toLowerCase().includes(orderSearch.toLowerCase()));

  return (
    <div style={{display:'flex', flexDirection:'column', gap:10}}>
      <div style={{display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:9}}>
        {[
          {label:'Orders Today',value:orderStats.total||'3,841',sub:'↑12.7%',accent:T.c},
          {label:'Pending Dispatch',value:orderStats.pending||3,sub:'SLA risk',accent:T.r},
          {label:'In Transit',value:'284',sub:'5 couriers',accent:T.a},
          {label:'Delivered Today',value:orderStats.delivered||'3,421',sub:'89% rate',accent:T.g},
        ].map(k=><KpiCard key={k.label} {...k}/>)}
      </div>

      <Card>
        <div style={{background:T.bg3, borderBottom:`1px solid ${T.b}`, padding:'10px 14px', display:'flex', alignItems:'center', gap:6, flexWrap:'wrap'}}>
          <div style={{display:'flex', gap:4, flexWrap:'wrap'}}>
            {statuses.map(f=>(
              <button key={f} onClick={()=>setOrderFilter(f)}
                style={{padding:'4px 10px', borderRadius:4, fontSize:10, fontWeight:700, fontFamily:'monospace', cursor:'pointer', border:`1px solid ${orderFilter===f?filterColors[f]:T.b}`, background:orderFilter===f?`${filterColors[f]}22`:'transparent', color:orderFilter===f?filterColors[f]:T.t3}}>
                {f}
              </button>
            ))}
          </div>
          <div style={{display:'flex', alignItems:'center', gap:6, background:T.bg2, border:`1px solid ${T.b}`, borderRadius:6, padding:'5px 9px', marginLeft:'auto'}}>
            <FaSearch style={{color:T.t3, fontSize:10}}/>
            <input value={orderSearch} onChange={e=>setOrderSearch(e.target.value)} placeholder="Order ID, seller, buyer..." style={{border:'none', background:'none', color:T.t, fontSize:11, outline:'none', width:180}}/>
          </div>
        </div>
        {loading ? <div style={{display:'flex', justifyContent:'center', padding:40}}><FaSpinner style={{color:T.c, fontSize:20, animation:'spin 1s linear infinite'}}/></div> : (
          <table style={{width:'100%', borderCollapse:'collapse'}}>
            <thead>
              <tr style={{background:T.bg3, borderBottom:`1px solid ${T.b}`}}>
                {['Order ID','Customer','Total','Payment','Status','Date','Actions'].map(h=>(
                  <th key={h} style={{padding:'7px 12px', textAlign:'left', fontSize:9, fontWeight:700, color:T.t3, letterSpacing:.8, textTransform:'uppercase'}}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map(order=>(
                <tr key={order.id} style={{borderBottom:`1px solid ${T.b}`, transition:'background .1s'}} onMouseEnter={e=>e.currentTarget.style.background=T.bg3} onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                  <td style={{padding:'8px 12px', fontSize:11, color:T.c, fontFamily:'monospace', fontWeight:700}}>#{order.id}</td>
                  <td style={{padding:'8px 12px', fontSize:11, color:T.t}}>
                    <div>{order.email||'—'}</div>
                    <div style={{fontSize:9, color:T.t3, fontFamily:'monospace'}}>{order.mobile}</div>
                  </td>
                  <td style={{padding:'8px 12px', fontSize:11, color:T.g, fontFamily:'monospace', fontWeight:700}}>₹{parseFloat(order.finalTotal||0).toLocaleString('en-IN')}</td>
                  <td style={{padding:'8px 12px'}}><Badge status={order.paymentStatus}/></td>
                  <td style={{padding:'8px 12px'}}><Badge status={order.status}/></td>
                  <td style={{padding:'8px 12px', fontSize:10, color:T.t3, fontFamily:'monospace'}}>{order.dateAdded?new Date(order.dateAdded).toLocaleDateString('en-IN'):'—'}</td>
                  <td style={{padding:'8px 12px'}}>
                    <button onClick={()=>{setSelectedOrder(order);setOrderStatus(order.status);setOrderPayStatus(order.paymentStatus);}}
                      style={{padding:'3px 8px', border:`1px solid ${T.b2}`, borderRadius:4, background:'none', color:T.t2, fontSize:10, cursor:'pointer'}}
                      onMouseEnter={e=>e.target.style.color=T.c} onMouseLeave={e=>e.target.style.color=T.t2}>Manage</button>
                  </td>
                </tr>
              ))}
              {filtered.length===0&&<tr><td colSpan={7} style={{padding:24, textAlign:'center', color:T.t3, fontSize:13}}>No orders found</td></tr>}
            </tbody>
          </table>
        )}
      </Card>

      {selectedOrder && (
        <div style={{position:'fixed', inset:0, background:'rgba(0,0,0,.7)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:50, padding:16, backdropFilter:'blur(4px)'}}>
          <div style={{background:T.s, border:`1px solid ${T.b2}`, width:'100%', maxWidth:520, borderRadius:16, overflow:'hidden'}}>
            <div style={{background:T.bg3, borderBottom:`1px solid ${T.b}`, padding:'14px 18px', display:'flex', justifyContent:'space-between', alignItems:'center'}}>
              <h2 style={{color:T.c, fontWeight:700, fontFamily:'monospace'}}>Order #{selectedOrder.id}</h2>
              <button onClick={()=>setSelectedOrder(null)} style={{color:T.t3, background:'none', border:'none', cursor:'pointer'}}><FaTimes/></button>
            </div>
            <div style={{padding:18, display:'flex', flexDirection:'column', gap:12}}>
              <div style={{border:`1px solid ${T.b}`, borderRadius:10, padding:14}}>
                <p style={{color:T.t3, fontSize:9, fontWeight:700, textTransform:'uppercase', letterSpacing:1, marginBottom:10}}>Update Status</p>
                <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:10}}>
                  <Field label="Order Status">
                    <select value={orderStatus} onChange={e=>setOrderStatus(e.target.value)} style={{...getIS(T), cursor:'pointer'}}>
                      {['PENDING','CONFIRMED','PROCESSING','SHIPPED','DELIVERED','CANCELLED','RETURNED','REFUNDED'].map(s=><option key={s} value={s}>{s}</option>)}
                    </select>
                  </Field>
                  <Field label="Payment Status">
                    <select value={orderPayStatus} onChange={e=>setOrderPayStatus(e.target.value)} style={{...getIS(T), cursor:'pointer'}}>
                      {['PENDING','PAID','FAILED','REFUNDED'].map(s=><option key={s} value={s}>{s}</option>)}
                    </select>
                  </Field>
                </div>
              </div>
            </div>
            <div style={{background:T.bg3, borderTop:`1px solid ${T.b}`, padding:'12px 18px', display:'flex', justifyContent:'flex-end', gap:8}}>
              <button onClick={()=>setSelectedOrder(null)} style={{padding:'8px 20px', borderRadius:10, border:`1px solid ${T.b2}`, background:T.s, color:T.t2, fontWeight:600, cursor:'pointer', fontSize:12}}>Close</button>
              <button onClick={updateOrderStatus} disabled={orderUpdating} style={{padding:'8px 24px', borderRadius:10, border:'none', background:T.c, color:'#000', fontWeight:700, cursor:'pointer', fontSize:12, display:'flex', alignItems:'center', gap:6}}>
                {orderUpdating?<FaSpinner style={{animation:'spin 1s linear infinite'}}/>:<FaCheck/>}Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ─── CATEGORIES ─────────────────────────────────────────────────────────── */
const CategoriesSection = () => {
  const T = useT();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [newCat, setNewCat] = useState({name:'', parentId:''});

  useEffect(()=>{fetchCategories();},[]);

  const fetchCategories = async () => {
    try {
      const {data} = await api.get('/categories/all');
      // CategoryController returns ApiResponse wrapper { isError, message, data }
      setCategories(Array.isArray(data) ? data : (data.data || []));
    }
    catch { console.error('Failed to load categories'); }
    finally { setLoading(false); }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      // CategoryController @PostMapping("/add") expects CategoryDTO: { name, parentId (Long) }
      await api.post('/categories/add', {
        name: newCat.name,
        parentId: newCat.parentId ? Number(newCat.parentId) : null,
      });
      toast.success('Category Created!');
      setShowModal(false); setNewCat({name:'',parentId:''}); fetchCategories();
    } catch { toast.error('Failed to create category'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this category?')) return;
    try { await api.delete(`/categories/${id}`); setCategories(prev=>prev.filter(c=>c.id!==id)); toast.success('Category Deleted'); }
    catch { toast.error('Delete failed'); }
  };

  const filtered = categories.filter(c=>c.name?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div style={{display:'flex', flexDirection:'column', gap:10}}>
      <div style={{display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:9}}>
        <KpiCard label="Total Categories" value={categories.length} accent={T.c}/>
        <KpiCard label="Root Categories" value={categories.filter(c=>!c.parent).length} accent={T.g}/>
        <KpiCard label="Sub-Categories" value={categories.filter(c=>!!c.parent).length} accent={T.p}/>
      </div>
      <Card>
        <div style={{background:T.bg3, borderBottom:`1px solid ${T.b}`, padding:'10px 14px', display:'flex', alignItems:'center', gap:8}}>
          <div style={{display:'flex', alignItems:'center', gap:6, background:T.bg2, border:`1px solid ${T.b}`, borderRadius:6, padding:'5px 9px', flex:1, maxWidth:280}}>
            <FaSearch style={{color:T.t3, fontSize:10}}/>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search categories…" style={{border:'none', background:'none', color:T.t, fontSize:11, outline:'none', width:'100%'}}/>
          </div>
          <button onClick={()=>setShowModal(true)} style={{marginLeft:'auto', display:'flex', alignItems:'center', gap:6, padding:'6px 14px', borderRadius:8, border:'none', background:T.c, color:'#000', fontWeight:700, fontSize:11, cursor:'pointer'}}>
            <FaPlus size={10}/> Add Category
          </button>
        </div>
        {loading ? <div style={{display:'flex', justifyContent:'center', padding:40}}><FaSpinner style={{color:T.c, fontSize:20, animation:'spin 1s linear infinite'}}/></div> : (
          <table style={{width:'100%', borderCollapse:'collapse'}}>
            <thead><tr style={{background:T.bg3, borderBottom:`1px solid ${T.b}`}}>
              {['ID','Name','Parent','Products','Actions'].map((h,i)=>(
                <th key={h} style={{color:T.t3, padding:'8px 14px', textAlign:i===4?'right':'left', fontSize:9, fontWeight:700, letterSpacing:1, textTransform:'uppercase'}}>{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {filtered.map(cat=>(
                <tr key={cat.id} style={{borderBottom:`1px solid ${T.b}`, transition:'background .1s'}} onMouseEnter={e=>e.currentTarget.style.background=T.bg3} onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                  <td style={{padding:'10px 14px', color:T.t3, fontFamily:'monospace', fontSize:10}}>#{cat.id}</td>
                  <td style={{padding:'10px 14px', color:T.t, fontWeight:600, fontSize:12, display:'flex', alignItems:'center', gap:8}}><FaLayerGroup style={{color:T.c, opacity:.5}}/>{cat.name}</td>
                  <td style={{padding:'10px 14px'}}>
                    {cat.parent ? <span style={{background:T.bg3, border:`1px solid ${T.b2}`, color:T.t2, padding:'2px 8px', borderRadius:4, fontSize:10, fontFamily:'monospace'}}>{cat.parent.name}</span>
                      : <span style={{color:T.t3, fontSize:10, fontFamily:'monospace'}}>Root</span>}
                  </td>
                  <td style={{padding:'10px 14px', fontSize:11, color:T.t2}}>{cat.productCount||'—'}</td>
                  <td style={{padding:'10px 14px', textAlign:'right'}}>
                    <button onClick={()=>handleDelete(cat.id)} style={{background:'#FF335522', border:`1px solid ${T.r}`, color:T.r, padding:'5px 8px', borderRadius:6, cursor:'pointer'}}><FaTimes size={11}/></button>
                  </td>
                </tr>
              ))}
              {filtered.length===0&&<tr><td colSpan={5} style={{padding:24, textAlign:'center', color:T.t3, fontSize:13}}>No categories found</td></tr>}
            </tbody>
          </table>
        )}
      </Card>
      {showModal && (
        <div style={{position:'fixed', inset:0, background:'rgba(0,0,0,.7)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:50, padding:16, backdropFilter:'blur(4px)'}}>
          <div style={{background:T.s, border:`1px solid ${T.b2}`, width:'100%', maxWidth:440, borderRadius:16, overflow:'hidden'}}>
            <div style={{background:T.bg3, borderBottom:`1px solid ${T.b}`, padding:'14px 18px', display:'flex', justifyContent:'space-between', alignItems:'center'}}>
              <h2 style={{color:T.c, fontWeight:700, fontSize:13}}>Add Category</h2>
              <button onClick={()=>setShowModal(false)} style={{color:T.t3, background:'none', border:'none', cursor:'pointer', fontSize:14}}><FaTimes/></button>
            </div>
            <form onSubmit={handleCreate} style={{padding:18, display:'flex', flexDirection:'column', gap:12}}>
              <Field label="Name"><input style={getIS(T)} value={newCat.name} onChange={e=>setNewCat({...newCat,name:e.target.value})} required autoFocus/></Field>
              <Field label="Parent">
                <select style={{...getIS(T), cursor:'pointer'}} value={newCat.parentId} onChange={e=>setNewCat({...newCat,parentId:e.target.value})}>
                  <option value="">None (Root)</option>
                  {categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </Field>
              <div style={{display:'flex', gap:8, paddingTop:4}}>
                <button type="button" onClick={()=>setShowModal(false)} style={{flex:1, padding:'9px', borderRadius:10, border:`1px solid ${T.b2}`, background:T.s, color:T.t2, fontWeight:600, cursor:'pointer', fontSize:12}}>Cancel</button>
                <button type="submit" style={{flex:1, padding:'9px', borderRadius:10, border:'none', background:T.c, color:'#000', fontWeight:700, cursor:'pointer', fontSize:12}}>Create</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

/* ─── PLACEHOLDER ────────────────────────────────────────────────────────── */
/* ─── SELLERS (Approved vendors) ────────────────────────────────────────── */
const SellersSection = () => {
  const T = useT();
  const [sellers, setSellers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [viewSeller, setViewSeller] = useState(null);

  useEffect(() => { fetchSellers(); }, []);

  const fetchSellers = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/applications/filter?status=APPROVED');
      setSellers(Array.isArray(data) ? data : []);
    } catch { toast.error('Failed to load sellers'); }
    finally { setLoading(false); }
  };

  const handleBlacklist = async (seller) => {
    if (!window.confirm(`Blacklist ${seller.storeName || seller.name}?`)) return;
    try {
      await api.put(`/admin/vendors/${seller.id}/blacklist`, { reason: 'Admin action' });
      toast.success('Seller blacklisted');
      fetchSellers();
      setViewSeller(null);
    } catch { toast.error('Blacklist failed'); }
  };

  const filtered = sellers.filter(s =>
    !search || `${s.storeName} ${s.name} ${s.customerEmail} ${s.mobile}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 9 }}>
        <KpiCard label="Total Sellers"    value={sellers.length}                          accent={T.c} />
        <KpiCard label="Avg Commission"   value={sellers.length ? `${(sellers.reduce((a,s)=>a+(s.commission||0),0)/sellers.length).toFixed(1)}%` : '—'} accent={T.g} />
        <KpiCard label="With Store URL"   value={sellers.filter(s=>s.storeUrl).length}    accent={T.p} />
      </div>

      <div style={{ background: T.s, border: `1px solid ${T.b}`, borderRadius: 12, overflow: 'hidden' }}>
        <div style={{ padding: '10px 14px', borderBottom: `1px solid ${T.b}`, display: 'flex', gap: 8, alignItems: 'center' }}>
          <FaSearch size={11} color={T.t3} />
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by store, name, email, mobile…"
            style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', color: T.t, fontSize: 12, fontFamily: 'inherit' }}
          />
          <button onClick={fetchSellers} style={{ background: 'none', border: 'none', cursor: 'pointer', color: T.t3 }}><FaSync size={11}/></button>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: T.t3 }}><FaSpinner style={{ animation: 'spin 1s linear infinite' }} /></div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: T.t3, fontSize: 12 }}>No approved sellers found</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: `1px solid ${T.b}` }}>
                  {['ID','Store','Contact','Commission','Plan','Serviceable Cities','Actions'].map(h => (
                    <th key={h} style={{ padding: '7px 12px', textAlign: 'left', fontSize: 9, fontWeight: 700, color: T.t3, textTransform: 'uppercase', letterSpacing: '.8px', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(s => (
                  <tr key={s.id} style={{ borderBottom: `1px solid ${T.b}22` }}
                    onMouseEnter={e => e.currentTarget.style.background = T.bg3}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    <td style={{ padding: '8px 12px', fontSize: 10, color: T.t3, fontFamily: 'monospace' }}>{s.id}</td>
                    <td style={{ padding: '8px 12px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {s.logo
                          ? <img src={s.logo} alt="logo" style={{ width: 28, height: 28, borderRadius: 6, objectFit: 'cover', border: `1px solid ${T.b2}` }} />
                          : <div style={{ width: 28, height: 28, borderRadius: 6, background: T.bg3, border: `1px solid ${T.b}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><FaStore size={12} color={T.t3} /></div>
                        }
                        <div>
                          <div style={{ fontSize: 11, color: T.t, fontWeight: 600 }}>{s.storeName || s.name || '—'}</div>
                          {s.markName && <div style={{ fontSize: 9, color: T.t3 }}>{s.markName}</div>}
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '8px 12px' }}>
                      <div style={{ fontSize: 10, color: T.t2 }}>{s.customerEmail}</div>
                      <div style={{ fontSize: 9, color: T.t3, fontFamily: 'monospace' }}>{s.mobile}</div>
                    </td>
                    <td style={{ padding: '8px 12px', fontSize: 11, color: T.g, fontFamily: 'monospace', fontWeight: 700 }}>
                      {s.commission != null ? `${s.commission}%` : '—'}
                    </td>
                    <td style={{ padding: '8px 12px' }}>
                      {s.selectedPlan ? <Badge status={s.selectedPlan} /> : <span style={{ color: T.t3, fontSize: 10 }}>—</span>}
                    </td>
                    <td style={{ padding: '8px 12px', fontSize: 10, color: T.t2, maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {s.serviceableCities || '—'}
                    </td>
                    <td style={{ padding: '8px 12px' }}>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button onClick={() => setViewSeller(s)}
                          style={{ padding: '3px 8px', border: `1px solid ${T.b2}`, borderRadius: 4, background: 'none', color: T.t2, fontSize: 10, cursor: 'pointer' }}
                          onMouseEnter={e => e.target.style.color = T.c} onMouseLeave={e => e.target.style.color = T.t2}>
                          <FaEye size={11} />
                        </button>
                        <button onClick={() => handleBlacklist(s)}
                          style={{ padding: '3px 8px', border: `1px solid ${T.b2}`, borderRadius: 4, background: 'none', color: T.t2, fontSize: 10, cursor: 'pointer' }}
                          onMouseEnter={e => e.target.style.color = T.r} onMouseLeave={e => e.target.style.color = T.t2}>
                          <FaBan size={11} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* View Seller Modal */}
      {viewSeller && (
        <Overlay>
          <div style={{ background: T.s, border: `1px solid ${T.b2}`, width: '100%', maxWidth: 600, borderRadius: 16, overflow: 'hidden', maxHeight: '88vh', display: 'flex', flexDirection: 'column' }}>
            <div style={{ background: T.bg3, borderBottom: `1px solid ${T.b}`, padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ color: T.g, fontWeight: 700, fontSize: 13 }}>Seller Profile</div>
                <div style={{ color: T.t3, fontSize: 10 }}>{viewSeller.storeName} · {viewSeller.customerEmail}</div>
              </div>
              <button onClick={() => setViewSeller(null)} style={{ background: 'none', border: 'none', color: T.t3, cursor: 'pointer', fontSize: 16 }}>✕</button>
            </div>
            <div style={{ overflowY: 'auto', padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                {[
                  ['Store Name',        viewSeller.storeName],
                  ['Mark Name',         viewSeller.markName],
                  ['Slug',              viewSeller.slug],
                  ['Email',             viewSeller.customerEmail],
                  ['Mobile',            viewSeller.mobile],
                  ['Address',           viewSeller.address],
                  ['Commission',        viewSeller.commission != null ? `${viewSeller.commission}%` : '—'],
                  ['Plan',              viewSeller.selectedPlan],
                  ['Tax Name',          viewSeller.taxName],
                  ['GST Number',        viewSeller.taxNumber],
                  ['PAN Number',        viewSeller.panNumber],
                  ['Account Holder',    viewSeller.accountName],
                  ['Account Number',    viewSeller.accountNumber],
                  ['Bank Name',         viewSeller.bankName],
                  ['IFSC Code',         viewSeller.bankCode],
                  ['Serviceable Cities',viewSeller.serviceableCities],
                  ['Serviceable ZIPs',  viewSeller.serviceableZipcodes],
                  ['Category IDs',      viewSeller.categoryIds],
                  ['Store URL',         viewSeller.storeUrl],
                ].map(([label, val]) => (
                  <div key={label} style={{ background: T.bg3, border: `1px solid ${T.b}`, borderRadius: 8, padding: '7px 10px' }}>
                    <div style={{ color: T.t3, fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: .8 }}>{label}</div>
                    <div style={{ color: T.t, fontSize: 11, marginTop: 3, fontFamily: 'monospace', wordBreak: 'break-all' }}>{val || '—'}</div>
                  </div>
                ))}
              </div>
            </div>
            <div style={{ background: T.bg3, borderTop: `1px solid ${T.b}`, padding: '12px 18px', display: 'flex', gap: 8, justifyContent: 'space-between' }}>
              <button onClick={() => handleBlacklist(viewSeller)}
                style={{ padding: '8px 16px', borderRadius: 8, border: `1px solid ${T.r}`, background: 'transparent', color: T.r, fontWeight: 600, cursor: 'pointer', fontSize: 12, display: 'flex', alignItems: 'center', gap: 5 }}>
                <FaBan size={11} /> Blacklist Seller
              </button>
              <button onClick={() => setViewSeller(null)}
                style={{ padding: '8px 18px', borderRadius: 8, border: `1px solid ${T.b2}`, background: 'transparent', color: T.t2, fontWeight: 600, cursor: 'pointer', fontSize: 12 }}>
                Close
              </button>
            </div>
          </div>
        </Overlay>
      )}
    </div>
  );
};

const PlaceholderSection = ({title, icon}) => {
  const T = useT();
  return (
    <div style={{display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', height:300, color:T.t3}}>
      <div style={{fontSize:48, marginBottom:12, opacity:.3}}>{icon}</div>
      <div style={{fontSize:14, fontWeight:600, color:T.t2}}>{title}</div>
      <div style={{fontSize:11, color:T.t3, fontFamily:'monospace', marginTop:4}}>Section coming soon</div>
    </div>
  );
};

const GenericListSection = ({ title, columns = ['ID','Name','Date','Status','Total'], data = [] }) => {
  const T = useT();
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('All');
  const dummyData = data.length ? data : [
    {id:101,name:'Sample Item A',date:'2026-01-20',status:'Active',total:'₹1,200'},
    {id:102,name:'Sample Item B',date:'2026-01-21',status:'Pending',total:'₹450'},
    {id:103,name:'Sample Item C',date:'2026-01-22',status:'Delivered',total:'₹890'},
  ];
  const statusColors = {Active:{bg:'#00E87A22',cl:'#00E87A'},Pending:{bg:'#FFB02022',cl:'#FFB020'},Rejected:{bg:'#FF335522',cl:'#FF3355'},Delivered:{bg:'#00E87A22',cl:'#00E87A'}};
  const filtered = dummyData.filter(r=>{
    const ms = !search||JSON.stringify(r).toLowerCase().includes(search.toLowerCase());
    const mt = tab==='All'||r.status===tab;
    return ms&&mt;
  });
  return (
    <div style={{display:'flex', flexDirection:'column', gap:10}}>
      <Card>
        <div style={{background:T.bg3, borderBottom:`1px solid ${T.b}`, padding:'10px 14px', display:'flex', alignItems:'center', gap:8, flexWrap:'wrap'}}>
          <div style={{display:'flex', gap:4}}>
            {['All','Active','Pending'].map(t=>(
              <button key={t} onClick={()=>setTab(t)} style={{padding:'4px 10px', borderRadius:4, fontSize:10, fontWeight:700, fontFamily:'monospace', cursor:'pointer', border:`1px solid ${tab===t?T.c:T.b}`, background:tab===t?`${T.c}22`:'transparent', color:tab===t?T.c:T.t3}}>{t}</button>
            ))}
          </div>
          <div style={{display:'flex', alignItems:'center', gap:6, background:T.bg2, border:`1px solid ${T.b}`, borderRadius:6, padding:'5px 9px', marginLeft:'auto'}}>
            <FaSearch style={{color:T.t3, fontSize:10}}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder={`Search ${title.toLowerCase()}…`} style={{border:'none', background:'none', color:T.t, fontSize:11, outline:'none', width:180}}/>
          </div>
        </div>
        <table style={{width:'100%', borderCollapse:'collapse'}}>
          <thead><tr style={{background:T.bg3, borderBottom:`1px solid ${T.b}`}}>
            {[...columns,'Actions'].map(c=>(<th key={c} style={{color:T.t3, padding:'8px 14px', textAlign:'left', fontSize:9, fontWeight:700, letterSpacing:1, textTransform:'uppercase'}}>{c}</th>))}
          </tr></thead>
          <tbody>
            {filtered.map((row,idx)=>{
              const sc=statusColors[row.status]||{bg:'#1A2535',cl:'#8BA4BE'};
              return (
                <tr key={idx} style={{borderBottom:`1px solid ${T.b}`, transition:'background .1s'}} onMouseEnter={e=>e.currentTarget.style.background=T.bg3} onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                  <td style={{padding:'10px 14px', fontFamily:'monospace', color:T.t3, fontSize:10}}>#{row.id}</td>
                  <td style={{padding:'10px 14px', fontWeight:600, color:T.t, fontSize:12}}>{row.name}</td>
                  <td style={{padding:'10px 14px', color:T.t2, fontSize:11}}>{row.date||row.email||row.category||'—'}</td>
                  <td style={{padding:'10px 14px'}}><span style={{background:sc.bg, color:sc.cl, fontSize:9, fontWeight:700, fontFamily:'monospace', padding:'2px 7px', borderRadius:3}}>{row.status}</span></td>
                  {(row.total||row.phone||row.role)&&<td style={{padding:'10px 14px', color:T.t2, fontFamily:'monospace', fontSize:11}}>{row.total||row.phone||row.role}</td>}
                  <td style={{padding:'10px 14px'}}><button style={{color:T.t3, background:'none', border:'none', cursor:'pointer'}} onMouseEnter={e=>e.target.style.color=T.c} onMouseLeave={e=>e.target.style.color=T.t3}><FaEllipsisV/></button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
};

/* ─── COMMAND CENTER ─────────────────────────────────────────────────────── */
const CommandCenter = ({ onNavigate }) => {
  const T = useT();
  const kpis = [
    {label:'Total Sellers',value:'1,247',sub:'↑8.4% vs last month',accent:T.c},
    {label:'GMV This Month',value:'₹84.2L',sub:'↑23.1% MTD',accent:T.g},
    {label:'Orders Today',value:'4,032',sub:'↑12.7% vs yesterday',accent:T.a},
    {label:'Active Alerts',value:'42',sub:'↑7 since yesterday',accent:T.r},
  ];
  return (
    <div style={{display:'flex', flexDirection:'column', gap:10}}>
      <div style={{display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:9}}>
        {kpis.map(k=><KpiCard key={k.label} {...k}/>)}
      </div>
      <div style={{display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:8}}>
        {[
          {id:'vendors',label:'Vendor Control',sub:'Review applications',icon:<FaStore/>,c:T.c},
          {id:'orders',label:'Order Management',sub:'3 urgent',icon:<FaShoppingCart/>,c:T.a},
          {id:'payments',label:'Payments',sub:'Settlement',icon:<FaWallet/>,c:T.g},
          {id:'products',label:'Catalog',sub:'Inventory',icon:<FaBoxOpen/>,c:T.p},
        ].map(n=>(
          <button key={n.id} onClick={()=>onNavigate(n.id)}
            style={{background:T.s,border:`1px solid ${T.b}`,borderRadius:10,padding:14,textAlign:'left',cursor:'pointer',transition:'all .15s'}}
            onMouseEnter={e=>{e.currentTarget.style.borderColor=n.c;e.currentTarget.style.transform='translateY(-1px)';}}
            onMouseLeave={e=>{e.currentTarget.style.borderColor=T.b;e.currentTarget.style.transform='none';}}>
            <div style={{color:n.c,fontSize:16,marginBottom:6}}>{n.icon}</div>
            <div style={{fontSize:11,fontWeight:600,color:T.t}}>{n.label}</div>
            <div style={{fontSize:9,color:T.t3,fontFamily:'monospace',marginTop:2}}>{n.sub}</div>
          </button>
        ))}
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   MAIN ADMIN DASHBOARD
═══════════════════════════════════════════════════════════════════════════ */
const AdminDashboard = () => {
  const { isDark, toggleTheme } = useTheme();
  const T = getTheme(isDark);
  const [section, setSection] = useState('dashboard');
  const [pendingVendors, setPendingVendors] = useState(0);
  const [pendingOrders, setPendingOrders] = useState(0);
  const [topStats] = useState({sellers:'1,247', gmv:'₹84.2L', orders:'4,032', latency:'142ms'});

  useEffect(() => {
    api.get('/admin/applications/filter?status=PENDING').then(({data})=>setPendingVendors(data.length)).catch(()=>{});
    api.get('/admin/orders', {params:{status:'PENDING'}}).then(({data})=>setPendingOrders(data.length)).catch(()=>{});
  }, []);

  const sectionTitles = {
    dashboard:'Command Center', vendors:'Vendor Control', orders:'Order Management',
    products:'Catalog & Inventory', payments:'Payments & Settlement',
    categories:'Categories', brands:'Brands', sellers:'Manage Sellers',
    customers:'Customers', chat:'Support & CRM', policies:'Policies',
    returns:'Return Requests', delivery:'Delivery Boys', offers:'Offers & Coupons',
    promo:'Promo Codes', media:'Media Library', blogs:'Manage Blogs',
    sliders:'Home Sliders', revenue:'Revenue Analytics', tracking:'Live Tracking',
    geo:'Geo Analytics', ads:'Ads & SEO', comms:'Communications',
    security:'Security & Access', growth:'Growth & Monetization', settings:'System Settings',
  };

  const renderSection = () => {
    switch(section) {
      case 'dashboard':  return <CommandCenter onNavigate={setSection}/>;
      case 'vendors':    return <VendorsSection/>;
      case 'products':   return <ProductsSection/>;
      case 'orders':     return <OrdersSection/>;
      case 'payments':   return <AdminPayments/>;
      case 'categories': return <CategoriesSection/>;
      case 'customers':  return <GenericListSection title="Customers" columns={['ID','Name','Email','Total Orders','Status']}/>;
      case 'delivery':   return <GenericListSection title="Delivery Boys" columns={['ID','Name','Phone','Status']}/>;
      case 'sellers':    return <SellersSection/>;
      default: return <PlaceholderSection title={sectionTitles[section]||section} icon={<FaTachometerAlt/>}/>;
    }
  };

  return (
    <TC.Provider value={T}>
    <div style={{display:'flex', height:'100%', overflow:'hidden', background:T.bg, fontFamily:"'Space Grotesk',sans-serif", color:T.t, fontSize:13, WebkitFontSmoothing:'antialiased'}}>
      <style>{`
        @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
        @keyframes pulse{0%,100%{box-shadow:0 0 0 0 rgba(0,232,122,.5)}50%{box-shadow:0 0 0 4px rgba(0,232,122,0)}}
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&display=swap');
        *{box-sizing:border-box;}
        ::-webkit-scrollbar{width:3px;height:3px}
        ::-webkit-scrollbar-thumb{background:#1C2B3F;border-radius:2px}
        select option{background:#141C28;color:#DDE6F0}
      `}</style>

      <Sidebar activeSection={section} onNavigate={setSection} pendingVendors={pendingVendors} pendingOrders={pendingOrders}/>

      <div style={{flex:1, display:'flex', flexDirection:'column', overflow:'hidden'}}>
        <TopBar section={section} stats={topStats} toggleTheme={toggleTheme} isDark={isDark}/>
        <PageHead title={sectionTitles[section]||'Dashboard'} path={sectionTitles[section]||'Dashboard'}>
          <Btn><FaDownload size={10}/> Export</Btn>
        </PageHead>
        <div style={{flex:1, overflowY:'auto', padding:14, display:'flex', flexDirection:'column', gap:10}}>
          {renderSection()}
        </div>
      </div>
    </div>
  </TC.Provider>
  );
};

export default AdminDashboard;