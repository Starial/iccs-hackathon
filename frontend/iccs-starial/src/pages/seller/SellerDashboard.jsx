import { useEffect, useState, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../../api/axios';
import { toast } from 'react-toastify';
import {
  FaPlus, FaCheckCircle, FaClock, FaTimesCircle, FaBoxOpen,
  FaShoppingCart, FaEdit, FaTrash, FaSpinner, FaSearch,
  FaBox, FaTimes, FaExclamationTriangle, FaArrowRight,
  FaWallet, FaTachometerAlt, FaFileAlt, FaAngleRight,
  FaRocket, FaBell, FaDownload, FaSync, FaEllipsisV,
  FaChartLine, FaTag, FaBolt, FaStore, FaSignOutAlt,
  FaHome, FaLayerGroup, FaMoneyBillWave, FaChartBar,
  FaTruck, FaPercent, FaEye, FaRupeeSign, FaArrowUp,
  FaArrowDown, FaFilter, FaMobile, FaCog, FaUserCircle
} from 'react-icons/fa';
import SellerPayments from './Sellerpayments';
import SellerPosSection from './SellerPosSection';
import VendorApplication from './VendorApplication';
import { FaCashRegister } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import { useTheme, getTheme } from '../../context/ThemeContext';
import { createContext, useContext } from 'react';

/* ─── Theme Context (avoids prop drilling across module-level components) ─── */
const TC = createContext(null);
const useT = () => useContext(TC);

/* ─── SHARED COMPONENTS ──────────────────────────────────────────────────── */
const Badge = ({ status }) => {
  const T = useT();
  const m = {
    APPROVED:{bg:'#00E87A22',cl:'#00E87A'}, PENDING:{bg:'#FFB02022',cl:'#FFB020'},
    REJECTED:{bg:'#FF335522',cl:'#FF3355'}, DELIVERED:{bg:'#00E87A22',cl:'#00E87A'},
    CONFIRMED:{bg:'#00C8F522',cl:'#00C8F5'}, PROCESSING:{bg:'#A855F722',cl:'#A855F7'},
    SHIPPED:{bg:'#00D4B422',cl:'#00D4B4'}, CANCELLED:{bg:'#FF335522',cl:'#FF3355'},
    RETURNED:{bg:'#FF703022',cl:'#FF7030'}, REFUNDED:{bg:'#4D668022',cl:'#8BA4BE'},
    PAID:{bg:'#00E87A22',cl:'#00E87A'}, ACTIVE:{bg:'#00E87A22',cl:'#00E87A'},
  };
  const s = m[status] || {bg:'#1A2535',cl:'#8BA4BE'};
  return (
    <span style={{background:s.bg,color:s.cl}}
      className="text-[9px] font-bold font-mono px-2 py-0.5 rounded tracking-wide">
      {status}
    </span>
  );
};

const KpiCard = ({ label, value, sub, accent, delta }) => {
  const T = useT();
  return (
    <div style={{background:T.s, border:`1px solid ${T.b}`, borderRadius:10, padding:14, position:'relative', overflow:'hidden'}}>
      <div style={{background:`linear-gradient(90deg,transparent,${accent},transparent)`, height:'2px', top:0, left:0, right:0, position:'absolute'}} />
      <p style={{color:T.t3, fontSize:9, fontWeight:700, textTransform:'uppercase', letterSpacing:'1.5px', marginBottom:6, fontFamily:'monospace'}}>{label}</p>
      <p style={{color:accent, fontSize:22, fontWeight:700, fontFamily:'monospace', lineHeight:1}}>{value}</p>
      {sub && <p style={{color:T.t3, fontSize:9, fontFamily:'monospace', marginTop:4}}>{sub}</p>}
      {delta !== undefined && (
        <div style={{position:'absolute', top:12, right:12, display:'flex', alignItems:'center', gap:3, fontSize:9, fontWeight:700, color:delta>=0?T.g:T.r}}>
          {delta>=0?<FaArrowUp size={8}/>:<FaArrowDown size={8}/>}{Math.abs(delta)}%
        </div>
      )}
    </div>
  );
};

const Card = ({children, style}) => {
  const T = useT();
  return (
    <div style={{background:T.s, border:`1px solid ${T.b}`, borderRadius:10, overflow:'hidden', ...style}}>{children}</div>
  );
};

const CardHead = ({title, dot, right, sub}) => {
  const T = useT();
  return (
    <div style={{padding:'10px 14px', borderBottom:`1px solid ${T.b}`, display:'flex', alignItems:'center', justifyContent:'space-between', flexShrink:0}}>
      <div>
        <div style={{display:'flex', alignItems:'center', gap:6, fontSize:11, fontWeight:600, color:T.t}}>
          {dot && <div style={{width:5, height:5, borderRadius:'50%', background:dot}}/>}
          {title}
        </div>
        {sub && <div style={{fontSize:9, color:T.t3, fontFamily:'monospace', marginTop:2}}>{sub}</div>}
      </div>
      {right}
    </div>
  );
};

const ProgressBar = ({ label, value, pct, color }) => {
  const T = useT();
  return (
    <div style={{marginBottom:8}}>
      <div style={{display:'flex', justifyContent:'space-between', marginBottom:3}}>
        <span style={{fontSize:10, color:T.t2}}>{label}</span>
        <span style={{fontSize:10, fontFamily:'monospace', color:T.t}}>{value}</span>
      </div>
      <div style={{height:3, background:T.bg3, borderRadius:2, overflow:'hidden'}}>
        <div style={{width:`${pct}%`, height:'100%', background:color||T.c, borderRadius:2, transition:'width .5s'}}/>
      </div>
    </div>
  );
};

// IS (input style) is now computed inside components that use it via useT()

/* ─── NAV CONFIG ─────────────────────────────────────────────────────────── */
const NAV_SECTIONS = [
  { group:'OVERVIEW', items:[{id:'dashboard', label:'Command Center', icon:<FaTachometerAlt/>}] },
  { group:'PRODUCTS', items:[
    {id:'add-product', label:'Add Product', icon:<FaPlus/>, accent:'#00C8F5'},
    {id:'products', label:'My Products', icon:<FaBoxOpen/>},
    {id:'pos', label:'POS Terminal', icon:<FaCashRegister/>, accent:'#00E87A'},
  ]},
  { group:'ORDERS', items:[
    {id:'orders', label:'My Orders', icon:<FaShoppingCart/>, badge:'orders'},
    {id:'tracking', label:'Shipment Tracking', icon:<FaTruck/>},
  ]},
  { group:'FINANCE', items:[
    {id:'payments', label:'Payments & Earnings', icon:<FaWallet/>},
    {id:'analytics', label:'Sales Analytics', icon:<FaChartBar/>},
  ]},
  { group:'PROFILE', items:[
    {id:'vendor-app', label:'Vendor Application', icon:<FaFileAlt/>},
    {id:'settings', label:'Settings', icon:<FaCog/>},
  ]},
];

/* ─── SIDEBAR ────────────────────────────────────────────────────────────── */
const Sidebar = ({ activeSection, onNavigate, pendingOrders, user, logout }) => {
  const T = useT();
  const [collapsed, setCollapsed] = useState(false);
  return (
    <aside style={{
      background:T.bg2, borderRight:`1px solid ${T.b}`,
      width: collapsed ? 52 : 220, minWidth: collapsed ? 52 : 220,
      display:'flex', flexDirection:'column',
      transition:'width .2s ease, min-width .2s ease',
      overflow:'hidden', zIndex:30, flexShrink:0,
    }}>
      {/* Logo */}
      <div style={{borderBottom:`1px solid ${T.b}`, padding:'14px 12px', display:'flex', alignItems:'center', gap:10, flexShrink:0}}>
        <div style={{width:28, height:28, borderRadius:7, background:`linear-gradient(135deg,${T.c},${T.p})`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0}}>
          <FaRocket size={12} color="#000"/>
        </div>
        {!collapsed && (
          <div>
            <div style={{color:T.t, fontWeight:700, fontSize:13, letterSpacing:'-.3px', lineHeight:1}}>Starial</div>
            <div style={{color:T.t3, fontSize:8, fontFamily:'monospace', letterSpacing:'1px'}}>SELLER PANEL</div>
          </div>
        )}
        <button onClick={() => setCollapsed(v=>!v)}
          style={{marginLeft:'auto', color:T.t3, background:'none', border:'none', cursor:'pointer', display:'flex', alignItems:'center', padding:0}}>
          <FaAngleRight size={12} style={{transform: collapsed?'rotate(0deg)':'rotate(180deg)', transition:'transform .2s'}}/>
        </button>
      </div>

      {/* Nav items */}
      <div style={{flex:1, overflowY:'auto', overflowX:'hidden', padding:'6px 0'}}>
        {NAV_SECTIONS.map(section => (
          <div key={section.group}>
            {!collapsed && <div style={{color:T.t3, fontSize:9, fontWeight:600, letterSpacing:'1.8px', textTransform:'uppercase', padding:'10px 12px 3px'}}>{section.group}</div>}
            {collapsed && <div style={{height:6}}/>}
            {section.items.map(item => {
              const isActive = activeSection === item.id;
              const badge = item.badge === 'orders' ? pendingOrders : null;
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
                    width:'100%', textAlign:'left', transition:'all .12s', position:'relative',
                  }}
                  onMouseEnter={e=>{if(!isActive){e.currentTarget.style.color=T.t2;e.currentTarget.style.background=T.s;}}}
                  onMouseLeave={e=>{if(!isActive){e.currentTarget.style.color=T.t3;e.currentTarget.style.background='none';}}}>
                  <span style={{fontSize:12, flexShrink:0, color:isActive?T.c:undefined}}>{item.icon}</span>
                  {!collapsed && <span style={{flex:1, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis'}}>{item.label}</span>}
                  {!collapsed && badge > 0 && (
                    <span style={{background:T.a, color:'#000', fontSize:8, fontWeight:700, padding:'1px 5px', borderRadius:8, fontFamily:'monospace', flexShrink:0}}>{badge}</span>
                  )}
                  {collapsed && badge > 0 && (
                    <span style={{position:'absolute', top:4, right:4, width:12, height:12, borderRadius:'50%', background:T.a, border:`1.5px solid ${T.bg2}`, fontSize:7, display:'flex', alignItems:'center', justifyContent:'center', color:'#000', fontWeight:700}}>
                      {badge>9?'9+':badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* User card */}
      <div style={{borderTop:`1px solid ${T.b}`, padding:10, flexShrink:0}}>
        {!collapsed ? (
          <div style={{background:T.s, border:`1px solid ${T.b2}`, borderRadius:8, padding:'8px 10px', display:'flex', alignItems:'center', gap:8}}>
            <div style={{width:28, height:28, borderRadius:'50%', background:`linear-gradient(135deg,${T.c},${T.p})`, display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, color:'#000', fontSize:10, flexShrink:0}}>
              {user?.username?.[0]?.toUpperCase() || 'S'}
            </div>
            <div style={{flex:1, minWidth:0}}>
              <div style={{color:T.t, fontSize:11, fontWeight:600, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap'}}>{user?.username || 'Seller'}</div>
              <div style={{color:T.c, fontSize:9, fontFamily:'monospace'}}>ACTIVE</div>
            </div>
            <button onClick={logout} style={{color:T.t3, background:'none', border:'none', cursor:'pointer', padding:2}} title="Logout">
              <FaSignOutAlt size={11}/>
            </button>
            <div style={{width:6, height:6, borderRadius:'50%', background:T.g, boxShadow:`0 0 5px ${T.g}`, flexShrink:0}}/>
          </div>
        ) : (
          <div style={{display:'flex', justifyContent:'center'}}>
            <div style={{width:28, height:28, borderRadius:'50%', background:`linear-gradient(135deg,${T.c},${T.p})`, display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, color:'#000', fontSize:10}}>
              {user?.username?.[0]?.toUpperCase() || 'S'}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};

/* ─── TOP BAR ────────────────────────────────────────────────────────────── */
const TopBar = ({ stats, onNavigate, toggleTheme, isDark }) => {
  const T = useT();
  const [time, setTime] = useState('');
  const [alerts, setAlerts] = useState(3);
  useEffect(() => {
    const tick = () => setTime(new Date().toLocaleTimeString('en-IN', {hour12:false, timeZone:'Asia/Kolkata'}));
    tick(); const id = setInterval(tick, 1000); return () => clearInterval(id);
  }, []);
  return (
    <header style={{background:T.bg2, borderBottom:`1px solid ${T.b}`, display:'flex', alignItems:'center', padding:'0 14px', gap:8, height:48, flexShrink:0, position:'relative'}}>
      <div style={{position:'absolute', bottom:0, left:0, right:0, height:1, background:`linear-gradient(90deg,${T.c},transparent 30%,${T.p},transparent 70%,${T.g},transparent)`, opacity:.35}}/>

      {/* System status */}
      <div style={{display:'flex', alignItems:'center', gap:5, padding:'3px 9px', background:'rgba(0,232,122,.08)', border:`1px solid ${T.g}33`, borderRadius:12, fontSize:9, fontFamily:'monospace', color:T.g, letterSpacing:.5, flexShrink:0}}>
        <span style={{width:5, height:5, borderRadius:'50%', background:T.g, display:'inline-block', animation:'pulse 2s infinite'}}/>
        ALL SYSTEMS NOMINAL
      </div>

      {/* Ticker stats */}
      <div style={{display:'flex', alignItems:'center', flex:1, margin:'0 8px', overflow:'hidden'}}>
        {[
          {v: stats.totalProducts||'—', l:'Products', c:T.t},
          {v: stats.revenue||'—', l:'Revenue', c:T.g},
          {v: stats.orders||'—', l:'Orders', c:T.a},
          {v: stats.approved||'—', l:'Live SKUs', c:T.c},
        ].map((s,i)=>(
          <div key={i} style={{padding:'0 11px', textAlign:'center', borderRight:`1px solid ${T.b}`, flexShrink:0}}>
            <div style={{fontSize:13, fontWeight:700, fontFamily:'monospace', letterSpacing:'-.3px', color:s.c}}>{s.v}</div>
            <div style={{fontSize:8, color:T.t3, letterSpacing:.5, textTransform:'uppercase'}}>{s.l}</div>
          </div>
        ))}
      </div>

      {/* Right actions */}
      <div style={{marginLeft:'auto', display:'flex', alignItems:'center', gap:6, flexShrink:0}}>
        <div style={{fontFamily:'monospace', fontSize:11, color:T.c, padding:'3px 8px', background:'rgba(0,200,245,.05)', border:`1px solid ${T.b2}`, borderRadius:6}}>{time} IST</div>
        <button onClick={toggleTheme} style={{padding:'4px 10px', borderRadius:6, fontSize:11, cursor:'pointer', border:`1px solid ${T.b2}`, background:T.bg3, color:T.t, fontFamily:'inherit'}}>
          {isDark ? '☀ Light' : '🌙 Dark'}
        </button>
        <button style={{display:'flex', alignItems:'center', gap:5, padding:'4px 10px', borderRadius:6, fontSize:11, cursor:'pointer', border:`1px solid ${T.b2}`, background:T.s, color:T.t2, fontFamily:'inherit'}}>
          <FaDownload size={10}/> Export
        </button>
        <button onClick={()=>onNavigate('add-product')} style={{display:'flex', alignItems:'center', gap:5, padding:'4px 10px', borderRadius:6, fontSize:11, cursor:'pointer', border:'none', background:T.c, color:'#000', fontWeight:700, fontFamily:'inherit'}}>
          <FaPlus size={10}/> Add Product
        </button>
        <div style={{position:'relative'}}>
          <button style={{display:'flex', alignItems:'center', justifyContent:'center', width:28, height:28, borderRadius:6, border:`1px solid ${T.b2}`, background:T.s, color:T.t2, cursor:'pointer'}}>
            <FaBell size={11}/>
          </button>
          {alerts > 0 && <div style={{position:'absolute', top:-4, right:-4, width:14, height:14, borderRadius:'50%', background:T.r, border:`2px solid ${T.bg2}`, fontSize:8, display:'flex', alignItems:'center', justifyContent:'center', fontWeight:700, color:'#fff'}}>{alerts}</div>}
        </div>
      </div>
      <style>{`@keyframes pulse{0%,100%{box-shadow:0 0 0 0 rgba(0,232,122,.5)}50%{box-shadow:0 0 0 4px rgba(0,232,122,0)}}`}</style>
    </header>
  );
};

/* ─── PAGE HEADER ────────────────────────────────────────────────────────── */
const PageHead = ({ title, path, children }) => {
  const T = useT();
  return (
    <div style={{display:'flex', alignItems:'center', justifyContent:'space-between', padding:'10px 16px', borderBottom:`1px solid ${T.b}`, background:T.bg2, flexShrink:0}}>
      <div>
        <div style={{fontSize:13, fontWeight:700, color:T.t}}>{title}</div>
        <div style={{fontSize:9, color:T.t3, fontFamily:'monospace', marginTop:1}}>Seller Panel / {path}</div>
      </div>
      <div style={{display:'flex', gap:6}}>{children}</div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   SECTION VIEWS
═══════════════════════════════════════════════════════════════════════════ */

/* ─── COMMAND CENTER ─────────────────────────────────────────────────────── */
const CommandCenter = ({ products, orders, orderStats, ordersLoading, onNavigate }) => {
  const T = useT();
  const total    = products.length;
  const approved = products.filter(p=>p.productStatus==='APPROVED').length;
  const pending  = products.filter(p=>p.productStatus==='PENDING').length;
  const rejected = products.filter(p=>p.productStatus==='REJECTED').length;
  const totalStockValue = products.reduce((s,p)=>(parseFloat(p.price)||0)*(parseInt(p.stock,10)||0)+s,0);
  const totalCostValue  = products.reduce((s,p)=>(parseFloat(p.buyingPrice)||0)*(parseInt(p.stock,10)||0)+s,0);
  const lowStock = products.filter(p=>p.stock>0&&p.stock<10);

  // Live order ticker items
  const tickerItems = orders.slice(0,8).map(o=>({
    id: o.id, email: o.email?.split('@')[0]||'Customer',
    total: o.finalTotal, status: o.status,
  }));

  const platformColors = {DELIVERED:T.g, PENDING:T.a, SHIPPED:T.tl, CANCELLED:T.r, PROCESSING:T.p, CONFIRMED:T.c};

  return (
    <div style={{display:'flex', flexDirection:'column', gap:10}}>

      {/* KPI row */}
      <div style={{display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:9}}>
        <KpiCard label="Total Products"  value={total}          accent={T.c} sub={`${approved} live · ${pending} pending`}/>
        <KpiCard label="Revenue (Delivered)" value={ordersLoading?'…':`₹${orderStats.revenue.toLocaleString('en-IN',{maximumFractionDigits:0})}`} accent={T.g} delta={12}/>
        <KpiCard label="Total Orders"    value={ordersLoading?'…':orderStats.total} accent={T.a} sub={`${orderStats.pending} pending action`}/>
        <KpiCard label="Stock Value"     value={`₹${totalStockValue.toLocaleString('en-IN',{maximumFractionDigits:0})}`} accent={T.p} sub="Sell price × units"/>
      </div>

      {/* Alerts */}
      {pending > 0 && (
        <div style={{background:'#FFB02011', border:`1px solid #FFB02033`, color:T.a, borderRadius:8, padding:'8px 14px', display:'flex', alignItems:'center', gap:8, fontSize:11, fontWeight:600}}>
          <FaClock size={11}/>{pending} product{pending>1?'s':''} pending admin approval · typically reviewed within 24h
        </div>
      )}
      {rejected > 0 && (
        <div style={{background:'#FF335511', border:`1px solid #FF335533`, color:T.r, borderRadius:8, padding:'8px 14px', display:'flex', alignItems:'center', gap:8, fontSize:11, fontWeight:600}}>
          <FaExclamationTriangle size={11}/>
          <span style={{flex:1}}>{rejected} product{rejected>1?'s':''} rejected — fix and resubmit</span>
          <button onClick={()=>onNavigate('products')} style={{border:`1px solid ${T.r}`, color:T.r, padding:'2px 10px', borderRadius:4, fontSize:10, background:'transparent', cursor:'pointer'}}>View Rejected</button>
        </div>
      )}

      {/* Live orders ticker */}
      {tickerItems.length > 0 && (
        <div style={{background:T.s, border:`1px solid ${T.b}`, borderRadius:8, overflow:'hidden', padding:'7px 0', position:'relative'}}>
          <div style={{position:'absolute', top:0, left:0, bottom:0, width:60, background:`linear-gradient(90deg,${T.s},transparent)`, zIndex:1, pointerEvents:'none'}}/>
          <div style={{position:'absolute', top:0, right:0, bottom:0, width:60, background:`linear-gradient(270deg,${T.s},transparent)`, zIndex:1, pointerEvents:'none'}}/>
          <div style={{display:'flex', gap:8, animation:'tka 20s linear infinite', width:'max-content'}}>
            {[...tickerItems,...tickerItems].map((x,i)=>(
              <div key={i} style={{display:'flex', alignItems:'center', gap:6, whiteSpace:'nowrap', fontSize:10, fontFamily:'monospace', padding:'2px 10px', background:T.bg3, border:`1px solid ${T.b}`, borderRadius:3, flexShrink:0}}>
                <span style={{fontWeight:700, color:T.c}}>#{x.id}</span>
                <span style={{color:T.t2}}>{x.email}</span>
                <span style={{color:T.t3}}>→</span>
                <span style={{color:platformColors[x.status]||T.t2, fontWeight:700}}>₹{parseFloat(x.total||0).toLocaleString('en-IN')}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main grid */}
      <div style={{display:'grid', gridTemplateColumns:'2fr 1fr', gap:10}}>

        {/* Recent orders table */}
        <Card>
          <CardHead title="Recent Orders" dot={T.a}
            right={
              <button onClick={()=>onNavigate('orders')} style={{display:'flex',alignItems:'center',gap:5,color:T.c,background:'none',border:'none',cursor:'pointer',fontSize:10,fontWeight:700,fontFamily:'monospace'}}>
                View All <FaArrowRight size={9}/>
              </button>
            }
          />
          {ordersLoading ? (
            <div style={{padding:32, display:'flex', justifyContent:'center'}}><FaSpinner style={{color:T.c, animation:'spin 1s linear infinite', fontSize:20}}/></div>
          ) : orders.length===0 ? (
            <div style={{padding:40, textAlign:'center', color:T.t3, fontSize:12}}>No orders yet</div>
          ) : (
            <div style={{overflowX:'auto'}}>
              <table style={{width:'100%', borderCollapse:'collapse'}}>
                <thead>
                  <tr style={{background:T.bg3, borderBottom:`1px solid ${T.b}`}}>
                    {['Order','Customer','Items','Total','Status','Date'].map(h=>(
                      <th key={h} style={{color:T.t3,padding:'7px 12px',textAlign:'left',fontSize:9,fontWeight:700,letterSpacing:'1px',textTransform:'uppercase'}}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {orders.slice(0,6).map(order=>(
                    <tr key={order.id} style={{borderBottom:`1px solid ${T.b}`, transition:'background .1s'}}
                      onMouseEnter={e=>e.currentTarget.style.background=T.bg3}
                      onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                      <td style={{padding:'7px 12px',color:T.c,fontFamily:'monospace',fontSize:11,fontWeight:700}}>#{order.id}</td>
                      <td style={{padding:'7px 12px',fontSize:11,color:T.t2}} className="truncate max-w-[120px]">{order.email?.split('@')[0]||'—'}</td>
                      <td style={{padding:'7px 12px',fontSize:11,color:T.t3}}>{order.items?.length||0} item{(order.items?.length||0)!==1?'s':''}</td>
                      <td style={{padding:'7px 12px',fontSize:11,fontWeight:700,color:T.t,fontFamily:'monospace'}}>₹{parseFloat(order.finalTotal||0).toLocaleString('en-IN')}</td>
                      <td style={{padding:'7px 12px'}}><Badge status={order.status}/></td>
                      <td style={{padding:'7px 12px',fontSize:10,color:T.t3,fontFamily:'monospace'}}>{order.dateAdded?new Date(order.dateAdded).toLocaleDateString('en-IN'):'—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Right column */}
        <div style={{display:'flex', flexDirection:'column', gap:10}}>

          {/* Revenue breakdown */}
          <Card>
            <CardHead title="Financials" dot={T.g}/>
            <div style={{padding:'12px 14px', display:'flex', flexDirection:'column', gap:8}}>
              {[
                {l:'Stock Value (Sell)', v:`₹${totalStockValue.toLocaleString('en-IN',{maximumFractionDigits:0})}`, pct:100, c:T.c},
                {l:'Cost Value (Buy)',   v:`₹${totalCostValue.toLocaleString('en-IN',{maximumFractionDigits:0})}`, pct:Math.round(totalStockValue?totalCostValue/totalStockValue*100:0), c:T.a},
                {l:'Gross Profit',      v:`₹${(totalStockValue-totalCostValue).toLocaleString('en-IN',{maximumFractionDigits:0})}`, pct:Math.round(totalStockValue?(totalStockValue-totalCostValue)/totalStockValue*100:0), c:T.g},
              ].map(m=><ProgressBar key={m.l} label={m.l} value={m.v} pct={m.pct} color={m.c}/>)}

              <div style={{height:1, background:T.b, margin:'4px 0'}}/>
              <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:6}}>
                <div style={{background:'#00E87A22', border:`1px solid ${T.g}33`, borderRadius:6, padding:'8px 10px', textAlign:'center'}}>
                  <div style={{fontSize:15, fontWeight:700, fontFamily:'monospace', color:T.g}}>{ordersLoading?'…':orderStats.delivered}</div>
                  <div style={{fontSize:8, color:T.g, letterSpacing:.5}}>DELIVERED</div>
                </div>
                <div style={{background:'#FFB02022', border:`1px solid ${T.a}33`, borderRadius:6, padding:'8px 10px', textAlign:'center'}}>
                  <div style={{fontSize:15, fontWeight:700, fontFamily:'monospace', color:T.a}}>{ordersLoading?'…':orderStats.pending}</div>
                  <div style={{fontSize:8, color:T.a, letterSpacing:.5}}>PENDING</div>
                </div>
              </div>
            </div>
          </Card>

          {/* Low stock alerts */}
          <Card style={{border:lowStock.length>0?`1px solid ${T.r}33`:undefined}}>
            <CardHead title="Low Stock Alerts" dot={lowStock.length>0?T.r:T.t3}
              right={<span style={{fontSize:9, fontFamily:'monospace', color:lowStock.length>0?T.r:T.t3}}>{lowStock.length} items</span>}
            />
            <div style={{padding:'8px 14px'}}>
              {lowStock.length===0 ? (
                <div style={{color:T.t3, fontSize:11, textAlign:'center', padding:'12px 0'}}>All stock levels healthy ✓</div>
              ) : (
                lowStock.slice(0,5).map((p,i)=>(
                  <div key={p.id} style={{display:'flex', alignItems:'center', gap:8, padding:'5px 0', borderBottom:i<Math.min(lowStock.length,5)-1?`1px solid ${T.b}`:'none'}}>
                    <div style={{width:5, height:5, borderRadius:'50%', background:p.stock<=3?T.r:T.a, flexShrink:0}}/>
                    <span style={{flex:1, fontSize:11, color:T.t, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap'}}>{p.name}</span>
                    <span style={{fontFamily:'monospace', fontSize:10, color:p.stock<=3?T.r:T.a, fontWeight:700}}>{p.stock} left</span>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Product status breakdown */}
      <div style={{display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:9}}>
        <KpiCard label="Approved Products" value={approved} accent={T.g} sub="Live on marketplace"/>
        <KpiCard label="Pending Review"    value={pending}  accent={T.a} sub="Awaiting admin"/>
        <KpiCard label="Rejected"          value={rejected} accent={T.r} sub="Needs correction"/>
        <KpiCard label="Gross Profit (Est)"value={`₹${(totalStockValue-totalCostValue).toLocaleString('en-IN',{maximumFractionDigits:0})}`} accent={T.tl} sub="Stock value − cost"/>
      </div>
    </div>
  );
};

/* ─── PRODUCTS SECTION ───────────────────────────────────────────────────── */
const ProductsSection = ({ products, onDelete, deletingId, navigate }) => {
  const T = useT();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('ALL');

  const margin = p => {
    if(!p.price||!p.buyingPrice) return null;
    return((parseFloat(p.price)-parseFloat(p.buyingPrice))/parseFloat(p.price)*100).toFixed(1);
  };

  const displayed = products.filter(p=>{
    const ms = !search||p.name?.toLowerCase().includes(search.toLowerCase())||p.sku?.toLowerCase().includes(search.toLowerCase());
    const mf = filter==='ALL'||p.productStatus===filter;
    return ms&&mf;
  });

  return (
    <div style={{display:'flex', flexDirection:'column', gap:10}}>
      <div style={{display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:9}}>
        <KpiCard label="Total" value={products.length} accent={T.c}/>
        <KpiCard label="Approved" value={products.filter(p=>p.productStatus==='APPROVED').length} accent={T.g}/>
        <KpiCard label="Pending" value={products.filter(p=>p.productStatus==='PENDING').length} accent={T.a}/>
        <KpiCard label="Rejected" value={products.filter(p=>p.productStatus==='REJECTED').length} accent={T.r}/>
      </div>

      <Card>
        <div style={{background:T.bg3, borderBottom:`1px solid ${T.b}`, padding:'10px 14px', display:'flex', alignItems:'center', gap:8, flexWrap:'wrap'}}>
          <div style={{display:'flex', alignItems:'center', gap:6, background:T.bg2, border:`1px solid ${T.b}`, borderRadius:6, padding:'5px 9px'}}>
            <FaSearch style={{color:T.t3, fontSize:10}}/>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by name or SKU…"
              style={{border:'none', background:'none', color:T.t, fontSize:11, outline:'none', width:160, fontFamily:'inherit'}}/>
          </div>
          <div style={{display:'flex', gap:4}}>
            {['ALL','APPROVED','PENDING','REJECTED'].map(s=>(
              <button key={s} onClick={()=>setFilter(s)}
                style={{padding:'4px 10px', borderRadius:4, fontSize:9, fontWeight:700, fontFamily:'monospace', cursor:'pointer', border:`1px solid ${filter===s?T.c:T.b}`, background:filter===s?`${T.c}22`:'transparent', color:filter===s?T.c:T.t3}}>
                {s}
              </button>
            ))}
          </div>
          <button onClick={()=>navigate('/seller/add-product')}
            style={{marginLeft:'auto', display:'flex', alignItems:'center', gap:5, padding:'5px 11px', borderRadius:6, border:'none', background:T.c, color:'#000', fontWeight:700, fontSize:11, cursor:'pointer', fontFamily:'inherit'}}>
            <FaPlus size={10}/> Add Product
          </button>
        </div>
        {displayed.length===0 ? (
          <div style={{padding:60, textAlign:'center', color:T.t3}}>
            <FaBoxOpen style={{fontSize:40, opacity:.3, display:'block', margin:'0 auto 12px'}}/>
            <p style={{fontSize:13, fontWeight:600}}>No products found</p>
          </div>
        ) : (
          <div style={{overflowX:'auto'}}>
            <table style={{width:'100%', borderCollapse:'collapse'}}>
              <thead>
                <tr style={{background:T.bg3, borderBottom:`1px solid ${T.b}`}}>
                  {['Product','Sell Price','Buy Price','Margin','Stock','Status','Actions'].map(h=>(
                    <th key={h} style={{color:T.t3, padding:'7px 12px', textAlign:['Sell Price','Buy Price','Margin','Stock'].includes(h)?'right':'left', fontSize:9, fontWeight:700, letterSpacing:'1px', textTransform:'uppercase'}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {displayed.map(p=>{
                  const m=margin(p);
                  return(
                    <tr key={p.id} style={{borderBottom:`1px solid ${T.b}`, transition:'background .1s'}}
                      onMouseEnter={e=>e.currentTarget.style.background=T.bg3}
                      onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                      <td style={{padding:'8px 12px'}}>
                        <div style={{display:'flex', alignItems:'center', gap:10}}>
                          {p.image
                            ? <img src={p.image} alt="" style={{width:34, height:34, objectFit:'cover', borderRadius:6, border:`1px solid ${T.b}`, flexShrink:0}}/>
                            : <div style={{width:34, height:34, borderRadius:6, background:T.bg3, border:`1px solid ${T.b}`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0}}><FaBox style={{color:T.t3, fontSize:12}}/></div>
                          }
                          <div style={{minWidth:0}}>
                            <p style={{color:T.t, fontSize:11, fontWeight:600, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', maxWidth:160}}>{p.name}</p>
                            <p style={{color:T.t3, fontSize:9, fontFamily:'monospace'}}>SKU: {p.sku||'—'}</p>
                          </div>
                        </div>
                      </td>
                      <td style={{padding:'8px 12px', textAlign:'right', fontWeight:700, color:T.t, fontFamily:'monospace', fontSize:11}}>₹{p.price??'—'}</td>
                      <td style={{padding:'8px 12px', textAlign:'right', fontFamily:'monospace', fontSize:11, color:T.a}}>{p.buyingPrice?`₹${p.buyingPrice}`:'—'}</td>
                      <td style={{padding:'8px 12px', textAlign:'right'}}>
                        {m!==null ? <span style={{color:parseFloat(m)>=20?T.g:parseFloat(m)>=10?T.a:T.r, fontFamily:'monospace', fontSize:11, fontWeight:700}}>{m}%</span> : <span style={{color:T.t3, fontSize:11}}>—</span>}
                      </td>
                      <td style={{padding:'8px 12px', textAlign:'right', fontFamily:'monospace', fontSize:11, color:(p.stock??0)===0?T.r:(p.stock??0)<10?T.a:T.g, fontWeight:600}}>{p.stock??'—'}</td>
                      <td style={{padding:'8px 12px'}}><Badge status={p.productStatus}/></td>
                      <td style={{padding:'8px 12px'}}>
                        <div style={{display:'flex', alignItems:'center', gap:6}}>
                          <button onClick={()=>navigate(`/seller/edit-product/${p.id}`)} style={{color:T.t3, background:'none', border:'none', cursor:'pointer', padding:4}} onMouseEnter={e=>e.currentTarget.style.color=T.c} onMouseLeave={e=>e.currentTarget.style.color=T.t3}><FaEdit size={13}/></button>
                          <button onClick={()=>onDelete(p)} disabled={deletingId===p.id} style={{color:T.t3, background:'none', border:'none', cursor:'pointer', padding:4}} onMouseEnter={e=>e.currentTarget.style.color=T.r} onMouseLeave={e=>e.currentTarget.style.color=T.t3}>
                            {deletingId===p.id ? <FaSpinner style={{animation:'spin 1s linear infinite', color:T.r}} size={13}/> : <FaTrash size={13}/>}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};

/* ─── ANALYTICS SECTION ──────────────────────────────────────────────────── */
const AnalyticsSection = ({ products, orders, orderStats }) => {
  const T = useT();
  const totalStockValue = products.reduce((s,p)=>(parseFloat(p.price)||0)*(parseInt(p.stock,10)||0)+s,0);
  const totalCostValue  = products.reduce((s,p)=>(parseFloat(p.buyingPrice)||0)*(parseInt(p.stock,10)||0)+s,0);
  const statusCounts = orders.reduce((acc,o)=>({...acc,[o.status]:(acc[o.status]||0)+1}),{});

  return (
    <div style={{display:'flex', flexDirection:'column', gap:10}}>
      <div style={{display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:9}}>
        <KpiCard label="GMV (All Orders)"    value={`₹${orders.reduce((s,o)=>s+parseFloat(o.finalTotal||0),0).toLocaleString('en-IN',{maximumFractionDigits:0})}`} accent={T.g}/>
        <KpiCard label="Delivered Revenue"   value={`₹${orderStats.revenue.toLocaleString('en-IN',{maximumFractionDigits:0})}`} accent={T.c}/>
        <KpiCard label="Pending Settlement"  value={`₹${orders.filter(o=>['SHIPPED','CONFIRMED','PROCESSING'].includes(o.status)).reduce((s,o)=>s+parseFloat(o.finalTotal||0),0).toLocaleString('en-IN',{maximumFractionDigits:0})}`} accent={T.a}/>
        <KpiCard label="Gross Profit (Est)"  value={`₹${(totalStockValue-totalCostValue).toLocaleString('en-IN',{maximumFractionDigits:0})}`} accent={T.tl}/>
      </div>

      <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:10}}>
        <Card>
          <CardHead title="Order Status Breakdown" dot={T.a}/>
          <div style={{padding:'14px'}}>
            {Object.entries(statusCounts).sort((a,b)=>b[1]-a[1]).map(([status, count])=>{
              const colors = {DELIVERED:T.g,PENDING:T.a,SHIPPED:T.tl,CANCELLED:T.r,PROCESSING:T.p,CONFIRMED:T.c,RETURNED:T.o};
              const c = colors[status]||T.t2;
              const pct = Math.round(orders.length ? count/orders.length*100 : 0);
              return <ProgressBar key={status} label={status} value={`${count} (${pct}%)`} pct={pct} color={c}/>;
            })}
          </div>
        </Card>

        <Card>
          <CardHead title="Product Performance" dot={T.c}/>
          <div style={{padding:'14px'}}>
            <ProgressBar label="Approved (Live)"    value={products.filter(p=>p.productStatus==='APPROVED').length} pct={products.length?Math.round(products.filter(p=>p.productStatus==='APPROVED').length/products.length*100):0} color={T.g}/>
            <ProgressBar label="Pending Review"     value={products.filter(p=>p.productStatus==='PENDING').length}  pct={products.length?Math.round(products.filter(p=>p.productStatus==='PENDING').length/products.length*100):0}  color={T.a}/>
            <ProgressBar label="Rejected"           value={products.filter(p=>p.productStatus==='REJECTED').length} pct={products.length?Math.round(products.filter(p=>p.productStatus==='REJECTED').length/products.length*100):0} color={T.r}/>
            <div style={{height:1, background:T.b, margin:'10px 0'}}/>
            <ProgressBar label="Sell Value"         value={`₹${totalStockValue.toLocaleString('en-IN',{maximumFractionDigits:0})}`} pct={100} color={T.c}/>
            <ProgressBar label="Cost Value"         value={`₹${totalCostValue.toLocaleString('en-IN',{maximumFractionDigits:0})}`}  pct={totalStockValue?Math.round(totalCostValue/totalStockValue*100):0}  color={T.a}/>
            <ProgressBar label="Profit Margin"      value={totalStockValue?`${Math.round((totalStockValue-totalCostValue)/totalStockValue*100)}%`:'—'} pct={totalStockValue?Math.round((totalStockValue-totalCostValue)/totalStockValue*100):0} color={T.g}/>
          </div>
        </Card>
      </div>

      <Card>
        <CardHead title="Top Products by Stock Value" dot={T.p}/>
        <table style={{width:'100%', borderCollapse:'collapse'}}>
          <thead>
            <tr style={{background:T.bg3, borderBottom:`1px solid ${T.b}`}}>
              {['Product','Price','Stock','Stock Value','Margin','Status'].map(h=>(
                <th key={h} style={{color:T.t3, padding:'7px 12px', textAlign:'left', fontSize:9, fontWeight:700, letterSpacing:'1px', textTransform:'uppercase'}}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...products].sort((a,b)=>((parseFloat(b.price)||0)*(parseInt(b.stock,10)||0))-((parseFloat(a.price)||0)*(parseInt(a.stock,10)||0))).slice(0,8).map(p=>{
              const sv = (parseFloat(p.price)||0)*(parseInt(p.stock,10)||0);
              const m = p.price&&p.buyingPrice?((parseFloat(p.price)-parseFloat(p.buyingPrice))/parseFloat(p.price)*100).toFixed(1):null;
              return (
                <tr key={p.id} style={{borderBottom:`1px solid ${T.b}`, transition:'background .1s'}}
                  onMouseEnter={e=>e.currentTarget.style.background=T.bg3}
                  onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                  <td style={{padding:'8px 12px', fontSize:11, color:T.t, fontWeight:600}}>{p.name}</td>
                  <td style={{padding:'8px 12px', fontFamily:'monospace', fontSize:11, color:T.t}}>₹{p.price}</td>
                  <td style={{padding:'8px 12px', fontFamily:'monospace', fontSize:11, color:(p.stock||0)<10?T.a:T.g}}>{p.stock||0}</td>
                  <td style={{padding:'8px 12px', fontFamily:'monospace', fontSize:11, color:T.c, fontWeight:700}}>₹{sv.toLocaleString('en-IN',{maximumFractionDigits:0})}</td>
                  <td style={{padding:'8px 12px', fontFamily:'monospace', fontSize:11, color:m!==null?(parseFloat(m)>=20?T.g:parseFloat(m)>=10?T.a:T.r):T.t3}}>{m!==null?`${m}%`:'—'}</td>
                  <td style={{padding:'8px 12px'}}><Badge status={p.productStatus}/></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
};


/* ─── ORDERS SECTION ────────────────────────────────────────────────────── */
const OrdersSection = ({ orders, ordersLoading, orderStats }) => {
  const T = useT();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const statuses = ['ALL','PENDING','CONFIRMED','PROCESSING','SHIPPED','DELIVERED','CANCELLED','RETURNED'];

  const filtered = orders.filter(o => {
    const ms = !search || o.id?.toString().includes(search) || o.email?.toLowerCase().includes(search.toLowerCase());
    const mf = statusFilter === 'ALL' || o.status === statusFilter;
    return ms && mf;
  });

  return (
    <div style={{display:'flex', flexDirection:'column', gap:10}}>
      <div style={{display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:9}}>
        <KpiCard label="Total Orders"     value={ordersLoading?'…':orderStats.total}     accent={T.c}/>
        <KpiCard label="Pending"          value={ordersLoading?'…':orderStats.pending}   accent={T.a}/>
        <KpiCard label="Delivered"        value={ordersLoading?'…':orderStats.delivered} accent={T.g}/>
        <KpiCard label="Revenue"          value={ordersLoading?'…':`₹${orderStats.revenue.toLocaleString('en-IN',{maximumFractionDigits:0})}`} accent={T.p}/>
      </div>

      <Card>
        <div style={{background:T.bg3, borderBottom:`1px solid ${T.b}`, padding:'10px 14px', display:'flex', alignItems:'center', gap:8, flexWrap:'wrap'}}>
          <div style={{display:'flex', alignItems:'center', gap:6, background:T.bg2, border:`1px solid ${T.b}`, borderRadius:6, padding:'5px 9px', flex:1, maxWidth:240}}>
            <FaSearch style={{color:T.t3, fontSize:10}}/>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search order ID or email…"
              style={{border:'none', background:'none', color:T.t, fontSize:11, outline:'none', width:'100%', fontFamily:'inherit'}}/>
          </div>
          <div style={{display:'flex', gap:4, flexWrap:'wrap'}}>
            {statuses.map(s=>(
              <button key={s} onClick={()=>setStatusFilter(s)}
                style={{padding:'3px 8px', borderRadius:4, fontSize:9, fontWeight:700, fontFamily:'monospace', cursor:'pointer',
                  border:`1px solid ${statusFilter===s?T.c:T.b}`,
                  background:statusFilter===s?`${T.c}22`:'transparent',
                  color:statusFilter===s?T.c:T.t3}}>
                {s}
              </button>
            ))}
          </div>
        </div>

        {ordersLoading ? (
          <div style={{padding:40, display:'flex', justifyContent:'center'}}>
            <FaSpinner style={{color:T.c, animation:'spin 1s linear infinite', fontSize:22}}/>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{padding:48, textAlign:'center', color:T.t3}}>
            <FaShoppingCart style={{fontSize:36, opacity:.2, display:'block', margin:'0 auto 10px'}}/>
            <p style={{fontSize:13}}>No orders found</p>
          </div>
        ) : (
          <div style={{overflowX:'auto'}}>
            <table style={{width:'100%', borderCollapse:'collapse'}}>
              <thead>
                <tr style={{background:T.bg3, borderBottom:`1px solid ${T.b}`}}>
                  {['Order ID','Customer','Items','Total','Status','Date'].map(h=>(
                    <th key={h} style={{color:T.t3, padding:'8px 12px', textAlign:'left', fontSize:9, fontWeight:700, letterSpacing:'1px', textTransform:'uppercase'}}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(order=>(
                  <tr key={order.id}
                    style={{borderBottom:`1px solid ${T.b}`, transition:'background .1s'}}
                    onMouseEnter={e=>e.currentTarget.style.background=T.bg3}
                    onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                    <td style={{padding:'10px 12px', color:T.c, fontFamily:'monospace', fontSize:11, fontWeight:700}}>#{order.id}</td>
                    <td style={{padding:'10px 12px', fontSize:11, color:T.t2}}>{order.email?.split('@')[0]||'—'}</td>
                    <td style={{padding:'10px 12px', fontSize:11, color:T.t3}}>{order.items?.length||0} item{(order.items?.length||0)!==1?'s':''}</td>
                    <td style={{padding:'10px 12px', fontSize:11, fontWeight:700, color:T.t, fontFamily:'monospace'}}>₹{parseFloat(order.finalTotal||0).toLocaleString('en-IN')}</td>
                    <td style={{padding:'10px 12px'}}><Badge status={order.status}/></td>
                    <td style={{padding:'10px 12px', fontSize:10, color:T.t3, fontFamily:'monospace'}}>
                      {order.dateAdded ? new Date(order.dateAdded).toLocaleDateString('en-IN') : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};

/* ─── TRACKING SECTION ───────────────────────────────────────────────────── */
const TrackingSection = ({ orders }) => {
  const T = useT();
  const active = orders.filter(o=>['CONFIRMED','PROCESSING','SHIPPED'].includes(o.status));
  return (
    <div style={{display:'flex', flexDirection:'column', gap:10}}>
      <div style={{display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:9}}>
        <KpiCard label="In Transit" value={orders.filter(o=>o.status==='SHIPPED').length} accent={T.tl}/>
        <KpiCard label="Processing" value={orders.filter(o=>o.status==='PROCESSING').length} accent={T.p}/>
        <KpiCard label="Confirmed"  value={orders.filter(o=>o.status==='CONFIRMED').length} accent={T.c}/>
        <KpiCard label="Delivered"  value={orders.filter(o=>o.status==='DELIVERED').length} accent={T.g}/>
      </div>
      <Card>
        <CardHead title="Active Shipments" dot={T.tl} right={<span style={{fontSize:9,color:T.t3,fontFamily:'monospace'}}>{active.length} active</span>}/>
        {active.length===0 ? (
          <div style={{padding:40, textAlign:'center', color:T.t3, fontSize:12}}>No active shipments</div>
        ) : (
          <table style={{width:'100%', borderCollapse:'collapse'}}>
            <thead>
              <tr style={{background:T.bg3, borderBottom:`1px solid ${T.b}`}}>
                {['Order ID','Customer','Total','Status','Date'].map(h=>(
                  <th key={h} style={{color:T.t3, padding:'7px 12px', textAlign:'left', fontSize:9, fontWeight:700, letterSpacing:'1px', textTransform:'uppercase'}}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {active.map(order=>(
                <tr key={order.id} style={{borderBottom:`1px solid ${T.b}`, transition:'background .1s'}}
                  onMouseEnter={e=>e.currentTarget.style.background=T.bg3}
                  onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                  <td style={{padding:'8px 12px',color:T.c,fontFamily:'monospace',fontSize:11,fontWeight:700}}>#{order.id}</td>
                  <td style={{padding:'8px 12px',fontSize:11,color:T.t2}}>{order.email?.split('@')[0]||'—'}</td>
                  <td style={{padding:'8px 12px',fontFamily:'monospace',fontSize:11,fontWeight:700,color:T.t}}>₹{parseFloat(order.finalTotal||0).toLocaleString('en-IN')}</td>
                  <td style={{padding:'8px 12px'}}><Badge status={order.status}/></td>
                  <td style={{padding:'8px 12px',fontSize:10,color:T.t3,fontFamily:'monospace'}}>{order.dateAdded?new Date(order.dateAdded).toLocaleDateString('en-IN'):'—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════
   MAIN SELLER DASHBOARD
═══════════════════════════════════════════════════════════════════════════ */
const SellerDashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const T = getTheme(isDark);

  // Read ?section= from URL to set initial active section
  const getSectionFromUrl = () => {
    const section = new URLSearchParams(location.search).get('section');
    const valid = ['dashboard','products','payments','analytics','orders','tracking','pos','vendor-app','settings'];
    return (section && valid.includes(section)) ? section : 'dashboard';
  };

  const [activeSection, setActiveSection] = useState(getSectionFromUrl);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [orderStats, setOrderStats] = useState({total:0,pending:0,delivered:0,revenue:0});


  const fetchOrders = async () => {
    try {
      const {data} = await api.get('/seller/orders');
      const sorted = data.sort((a,b)=>new Date(b.dateAdded)-new Date(a.dateAdded));
      setRecentOrders(sorted);
      setOrderStats({
        total:data.length,
        pending:data.filter(o=>o.status==='PENDING').length,
        delivered:data.filter(o=>o.status==='DELIVERED').length,
        revenue:data.filter(o=>o.status==='DELIVERED').reduce((s,o)=>s+(parseFloat(o.finalTotal)||0),0),
      });
    } catch {} finally { setOrdersLoading(false); }
  };

  const fetchProducts = async () => {
    try { const {data} = await api.get('/seller/products'); setProducts(data); }
    catch { toast.error('Could not load products'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchProducts(); fetchOrders(); }, []);

  // Keep activeSection in sync when URL ?section= changes (e.g. App.jsx sidebar clicks)
  useEffect(() => {
    const section = new URLSearchParams(location.search).get('section');
    const valid = ['dashboard','products','payments','analytics','orders','tracking','pos','vendor-app','settings'];
    if (section && valid.includes(section)) {
      setActiveSection(section);
    } else if (!section && location.pathname === '/seller/dashboard') {
      setActiveSection('dashboard');
    }
  }, [location.search]);

  const approved = products.filter(p=>p.productStatus==='APPROVED').length;
  const totalStockValue = products.reduce((s,p)=>(parseFloat(p.price)||0)*(parseInt(p.stock,10)||0)+s,0);

  const topStats = {
    totalProducts: products.length,
    approved,
    revenue: `₹${orderStats.revenue.toLocaleString('en-IN',{maximumFractionDigits:0})}`,
    orders: orderStats.total,
  };

  const deleteProduct = async (product) => {
    setDeletingId(product.id);
    try {
      await api.delete(`/seller/products/${product.id}`);
      toast.success('Product deleted');
      setProducts(prev=>prev.filter(p=>p.id!==product.id));
    } catch(err) {
      toast.error(err.response?.data?.error||'Delete failed');
    } finally { setDeletingId(null); setConfirmDelete(null); }
  };

  const handleNavigate = (section) => {
    setActiveSection(section);
    if (section === 'add-product') {
      navigate('/seller/add-product');
    } else {
      // Push ?section= to URL so App.jsx sidebar highlights correctly
      navigate(`/seller/dashboard${section !== 'dashboard' ? `?section=${section}` : ''}`, { replace: true });
    }
  };

  const sectionTitles = {
    dashboard:'Command Center', products:'My Products', payments:'Payments & Earnings',
    analytics:'Sales Analytics', tracking:'Shipment Tracking', settings:'Settings',
    'vendor-app': 'Vendor Application',
  };

  if (loading) return (
    <div style={{background:T.bg, height:'100vh', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:"'Space Grotesk',sans-serif"}}>
      <div style={{display:'flex', flexDirection:'column', alignItems:'center', gap:12}}>
        <div style={{width:44, height:44, borderRadius:'50%', border:`3px solid ${T.b}`, borderTopColor:T.c, animation:'spin 1s linear infinite'}}/>
        <p style={{color:T.t3, fontSize:12, fontFamily:'monospace'}}>Loading…</p>
      </div>
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  const renderSection = () => {
    switch(activeSection) {
      case 'dashboard':
        return <CommandCenter products={products} orders={recentOrders} orderStats={orderStats} ordersLoading={ordersLoading} onNavigate={handleNavigate}/>;
      case 'products':
        return <ProductsSection products={products} onDelete={setConfirmDelete} deletingId={deletingId} navigate={navigate}/>;
      case 'payments':
        return <SellerPayments embedded/>;
      case 'analytics':
        return <AnalyticsSection products={products} orders={recentOrders} orderStats={orderStats}/>;
      case 'orders':
        return <OrdersSection orders={recentOrders} ordersLoading={ordersLoading} orderStats={orderStats}/>;
      case 'tracking':
        return <TrackingSection orders={recentOrders}/>;
      case 'pos':
        return <SellerPosSection />;
      case 'vendor-app':
        return <VendorApplication embedded />;
      default:
        return (
          <div style={{display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', height:300, color:T.t3}}>
            <FaCog style={{fontSize:40, opacity:.2, marginBottom:12}}/>
            <p style={{fontSize:14, fontWeight:600, color:T.t2}}>{sectionTitles[activeSection]||activeSection}</p>
            <p style={{fontSize:11, fontFamily:'monospace', marginTop:4}}>Coming soon</p>
          </div>
        );
    }
  };

  return (
    <TC.Provider value={T}>
    <div style={{display:'flex', height:'100vh', overflow:'hidden', background:T.bg, fontFamily:"'Space Grotesk',sans-serif", color:T.t, WebkitFontSmoothing:'antialiased'}}>
      <style>{`
        @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
        @keyframes pulse{0%,100%{box-shadow:0 0 0 0 rgba(0,232,122,.5)}50%{box-shadow:0 0 0 4px rgba(0,232,122,0)}}
        @keyframes tka{0%{transform:translateX(0)}100%{transform:translateX(-50%)}}
        *{box-sizing:border-box;}
        ::-webkit-scrollbar{width:3px;height:3px}
        ::-webkit-scrollbar-thumb{background:${T.b};border-radius:2px}
        select option{background:${T.s};color:${T.t}}
      `}</style>

      {/* LEFT SIDEBAR */}
      <Sidebar
        activeSection={activeSection}
        onNavigate={handleNavigate}
        pendingOrders={orderStats.pending}
        user={user}
        logout={logout}
      />

      {/* MAIN CONTENT */}
      <div style={{flex:1, display:'flex', flexDirection:'column', overflow:'hidden'}}>

        {/* TOP BAR */}
          <TopBar stats={topStats} onNavigate={handleNavigate} toggleTheme={toggleTheme} isDark={isDark}/>

        {/* PAGE HEADER */}
        <PageHead title={sectionTitles[activeSection]||activeSection} path={sectionTitles[activeSection]||activeSection}>
          <button style={{display:'flex', alignItems:'center', gap:5, padding:'4px 10px', borderRadius:6, fontSize:11, cursor:'pointer', border:`1px solid ${T.b2}`, background:T.s, color:T.t2, fontFamily:'inherit'}}>
            <FaSync size={10}/> Refresh
          </button>
        </PageHead>

        {/* SCROLLABLE CONTENT */}
        <div style={{flex:1, overflowY:'auto', padding:14, display:'flex', flexDirection:'column', gap:10}}>
          {renderSection()}
        </div>
      </div>

      {/* DELETE MODAL */}
      {confirmDelete && (
        <div style={{position:'fixed', inset:0, zIndex:50, display:'flex', alignItems:'center', justifyContent:'center', padding:16, background:'rgba(0,0,0,0.75)', backdropFilter:'blur(4px)'}}>
          <div style={{background:T.s, border:`1px solid ${T.b2}`, borderRadius:14, padding:24, width:'100%', maxWidth:360}}>
            <div style={{display:'flex', alignItems:'flex-start', gap:12, marginBottom:20}}>
              <div style={{background:`${T.r}22`, border:`1px solid ${T.r}`, color:T.r, padding:'8px', borderRadius:'50%', flexShrink:0}}>
                <FaTrash size={14}/>
              </div>
              <div>
                <h3 style={{color:T.t, fontWeight:700, fontSize:14, margin:'0 0 6px'}}>Delete Product?</h3>
                <p style={{color:T.t2, fontSize:12, margin:0}}>
                  "<strong>{confirmDelete.name}</strong>" will be permanently removed from the marketplace.
                </p>
              </div>
            </div>
            <div style={{display:'flex', gap:10}}>
              <button onClick={()=>setConfirmDelete(null)} style={{flex:1, padding:'10px', borderRadius:8, border:`1px solid ${T.b2}`, background:T.bg3, color:T.t2, fontWeight:700, fontSize:12, cursor:'pointer', fontFamily:'inherit'}}>Cancel</button>
              <button onClick={()=>deleteProduct(confirmDelete)} disabled={deletingId===confirmDelete.id}
                style={{flex:1, padding:'10px', borderRadius:8, border:'none', background:T.r, color:'#fff', fontWeight:700, fontSize:12, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:8, fontFamily:'inherit', opacity:deletingId===confirmDelete.id?.6:1}}>
                {deletingId===confirmDelete.id?<FaSpinner style={{animation:'spin 1s linear infinite'}}/>:<FaTrash size={12}/>}Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  </TC.Provider>
  );
};

export default SellerDashboard;