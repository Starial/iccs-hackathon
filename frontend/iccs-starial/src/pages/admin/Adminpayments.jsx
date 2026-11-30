import { useEffect, useState, useCallback } from 'react';
import api from '../../api/axios';
import { toast } from 'react-toastify';
import { useTheme, getTheme } from '../../context/ThemeContext';
import { FaRupeeSign, FaCheckCircle, FaClock, FaTimes, FaSpinner, FaSync, FaCheck, FaWallet, FaMoneyBillWave } from 'react-icons/fa';

const DUMMY_REQUESTS = [
  { id:'D-001', sellerId:'S-1042', userId:'uid-aa1', paymentType:'UPI', paymentAddress:'rahul@upi', amountRequested:12500, amountApproved:12500, status:'PAID', dateCreated:'2026-03-01T09:10:00', processedAt:'2026-03-02T11:00:00', transactionId:'UTR202603021100', adminNote:'Processed', remarks:'Monthly payout' },
  { id:'D-002', sellerId:'S-2031', userId:'uid-bb2', paymentType:'BANK', paymentAddress:'1234567890 / HDFC0001', amountRequested:8200, amountApproved:8200, status:'PAID', dateCreated:'2026-03-05T14:20:00', processedAt:'2026-03-06T10:00:00', transactionId:'UTR202603061000', adminNote:'Verified', remarks:'' },
  { id:'D-003', sellerId:'S-3015', userId:'uid-cc3', paymentType:'PAYTM', paymentAddress:'9876543210', amountRequested:4750, amountApproved:4750, status:'APPROVED', dateCreated:'2026-03-10T08:00:00', processedAt:'2026-03-10T15:00:00', transactionId:'', adminNote:'Ready to pay', remarks:'Urgent' },
  { id:'D-004', sellerId:'S-1098', userId:'uid-dd4', paymentType:'UPI', paymentAddress:'priya@okaxis', amountRequested:31000, amountApproved:null, status:'PENDING', dateCreated:'2026-03-20T11:30:00', processedAt:null, transactionId:'', adminNote:'', remarks:'Q1 settlement' },
  { id:'D-005', sellerId:'S-2207', userId:'uid-ee5', paymentType:'BANK', paymentAddress:'9988776655 / SBI001', amountRequested:5500, amountApproved:null, status:'REJECTED', dateCreated:'2026-03-15T16:45:00', processedAt:'2026-03-16T09:00:00', transactionId:'', adminNote:'Invalid bank details', remarks:'' },
  { id:'D-006', sellerId:'S-3340', userId:'uid-ff6', paymentType:'PAYPAL', paymentAddress:'seller@paypal.com', amountRequested:9800, amountApproved:null, status:'PENDING', dateCreated:'2026-03-25T10:00:00', processedAt:null, transactionId:'', adminNote:'', remarks:'Cross-border' },
];

const fmt = v => `₹${parseFloat(v||0).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})}`;

const Badge = ({status}) => {
  const m = {PENDING:{bg:'#FFB02022',cl:'#FFB020'},APPROVED:{bg:'#00C8F522',cl:'#00C8F5'},PAID:{bg:'#00E87A22',cl:'#00E87A'},REJECTED:{bg:'#FF335522',cl:'#FF3355'}};
  const s = m[status]||{bg:'#1A2535',cl:'#8BA4BE'};
  return <span style={{background:s.bg,color:s.cl}} className="text-[9px] font-bold font-mono px-2 py-0.5 rounded tracking-wide">{status}</span>;
};

const StatCard = ({icon,label,value,accent,T}) => (
  <div style={{background:T.s,border:`1px solid ${T.b}`,borderTopColor:accent}} className="rounded-xl p-4 relative overflow-hidden">
    <div style={{background:`linear-gradient(90deg,transparent,${accent},transparent)`,height:'2px',top:0,left:0,right:0,position:'absolute'}}/>
    <div style={{background:`${accent}18`,color:accent}} className="inline-flex p-2 rounded-lg mb-2">{icon}</div>
    <p style={{color:T.t3}} className="text-[9px] font-bold uppercase tracking-widest mb-1">{label}</p>
    <p style={{color:accent}} className="text-xl font-bold font-mono">{value}</p>
  </div>
);

/* ─── PROCESS MODAL ──────────────────────────────────────────────────────── */
const ProcessModal = ({request, onClose, onDone, T}) => {
  const [action, setAction] = useState(request.status==='APPROVED'?'PAID':'APPROVE');
  const [amountApproved, setAmount] = useState(request.amountRequested||'');
  const [adminNote, setNote] = useState('');
  const [transactionId, setTxn] = useState('');
  const [saving, setSaving] = useState(false);

  const handleProcess = async() => {
    setSaving(true);
    try {
      await api.put(`/admin/payments/${request.id}/process`,{action,amountApproved:parseFloat(amountApproved)||undefined,adminNote:adminNote||undefined,transactionId:transactionId||undefined});
      toast.success(`Request ${action.toLowerCase()}d ✓`);
      onDone(); onClose();
    } catch(err) { toast.error(err.response?.data?.error||'Action failed'); }
    finally { setSaving(false); }
  };

  const IS = {background:T.bg3,border:`1px solid ${T.b2}`,color:T.t,fontFamily:'inherit',outline:'none',width:'100%',padding:'7px 10px',borderRadius:'6px',fontSize:'12px'};

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div style={{background:T.s,border:`1px solid ${T.b2}`,width:'100%',maxWidth:'520px'}} className="rounded-2xl overflow-hidden">
        <div style={{background:action==='REJECT'?'#FF335522':action==='PAID'?'#00E87A22':T.bg3,borderBottom:`1px solid ${T.b}`}} className="px-6 py-4 flex justify-between items-center">
          <h2 style={{color:action==='REJECT'?T.r:action==='PAID'?T.g:T.c}} className="font-bold text-sm">
            {action==='REJECT'?'✕ Reject':action==='PAID'?'✓ Mark Paid':'✓ Approve'} — #{request.id}
          </h2>
          <button onClick={onClose} style={{color:T.t3}} className="hover:text-white"><FaTimes/></button>
        </div>
        <div className="p-6 space-y-4">
          <div style={{background:T.bg3,border:`1px solid ${T.b}`}} className="rounded-xl p-4 space-y-2 text-sm">
            {[['Seller ID',request.sellerId||'—'],['Method',request.paymentType],['Address',request.paymentAddress],['Requested',fmt(request.amountRequested)]].map(([l,v])=>(
              <div key={l} className="flex justify-between">
                <span style={{color:T.t3}}>{l}</span>
                <span style={{color:T.t,fontFamily:'monospace',fontWeight:l==='Requested'?700:400}}>{v}</span>
              </div>
            ))}
            {request.remarks&&<div style={{background:'#FFB02011',border:'1px solid #FFB02033',color:T.a}} className="rounded p-2 text-xs mt-1">📝 {request.remarks}</div>}
          </div>
          {request.status==='PENDING'&&(
            <div>
              <label style={{color:T.t3}} className="text-[9px] font-bold uppercase tracking-widest block mb-2">Action</label>
              <div className="flex gap-2">
                {['APPROVE','REJECT'].map(a=>(
                  <button key={a} type="button" onClick={()=>setAction(a)}
                    style={action===a?{borderColor:a==='REJECT'?T.r:T.c,background:a==='REJECT'?'#FF335522':T.bg3,color:a==='REJECT'?T.r:T.c}:{borderColor:T.b2,color:T.t2,background:'transparent'}}
                    className="flex-1 py-2 rounded-xl font-bold text-sm border-2 transition">
                    {a==='APPROVE'?'✓ Approve':'✕ Reject'}
                  </button>
                ))}
              </div>
            </div>
          )}
          {action==='APPROVE'&&(
            <div>
              <label style={{color:T.t3}} className="text-[9px] font-bold uppercase tracking-widest block mb-1.5">Amount to Approve (₹)</label>
              <input type="number" step="0.01" style={IS} value={amountApproved} onChange={e=>setAmount(e.target.value)}/>
            </div>
          )}
          {action==='PAID'&&(
            <div>
              <label style={{color:T.t3}} className="text-[9px] font-bold uppercase tracking-widest block mb-1.5">Transaction ID / UTR <span style={{color:T.r}}>*</span></label>
              <input style={IS} placeholder="e.g. UTR12345678901234" value={transactionId} onChange={e=>setTxn(e.target.value)}/>
            </div>
          )}
          <div>
            <label style={{color:T.t3}} className="text-[9px] font-bold uppercase tracking-widest block mb-1.5">Admin Note</label>
            <textarea style={{...IS,minHeight:'56px',resize:'none'}} placeholder="Optional note…" value={adminNote} onChange={e=>setNote(e.target.value)}/>
          </div>
          <div className="flex gap-3 pt-1">
            <button onClick={onClose} style={{background:T.s,border:`1px solid ${T.b2}`,color:T.t2}} className="flex-1 font-bold py-2.5 rounded-xl text-sm">Cancel</button>
            <button onClick={handleProcess} disabled={saving}
              style={{flex:2,background:action==='REJECT'?T.r:action==='PAID'?T.g:T.c,color:'#000'}}
              className="font-bold py-2.5 rounded-xl text-sm flex items-center justify-center gap-2 disabled:opacity-50">
              {saving?<FaSpinner className="animate-spin"/>:<FaCheck/>}
              {action==='APPROVE'?'Approve':'REJECT'===action?'Reject':'Mark as Paid'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════════════════════════════ */
const AdminPayments = ({ embedded }) => {
  const { isDark } = useTheme();
  const T = getTheme(isDark);

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [realRequests, setRealRequests] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showDummy, setShowDummy] = useState(true);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [reqRes, statsRes] = await Promise.all([
        api.get('/admin/payments', { params: statusFilter !== 'ALL' ? { status: statusFilter } : {} }),
        api.get('/admin/payments/stats'),
      ]);
      setRealRequests(reqRes.data);
      setStats(statsRes.data);
    } catch { toast.error('Failed to load payment data'); }
    finally { setLoading(false); }
  }, [statusFilter]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const fmtNum = v => v!=null ? Number(v).toLocaleString('en-IN') : '—';

  const allRequests = showDummy
    ? [...DUMMY_REQUESTS.filter(d => statusFilter === 'ALL' || d.status === statusFilter), ...realRequests]
    : realRequests;

  const wrapStyle = embedded ? {} : { background: T.bg, minHeight: '100vh', fontFamily: "'Space Grotesk',sans-serif" };

  return (
    <div style={wrapStyle} className="p-5">
      <div className="max-w-7xl mx-auto space-y-5">

        {/* Header */}
        <div style={{borderBottom:`1px solid ${T.b}`,paddingBottom:'14px'}} className="flex justify-between items-center">
          <div>
            <h1 style={{color:T.t,letterSpacing:'-.5px'}} className="text-xl font-bold">Payment Management</h1>
            <p style={{color:T.t3,fontFamily:'monospace'}} className="text-[9px] mt-0.5">vendor withdrawal requests · settlements</p>
          </div>
          <div className="flex gap-2 items-center">
            <button onClick={()=>setShowDummy(v=>!v)}
              style={{background:showDummy?`${T.a}22`:T.s,border:`1px solid ${showDummy?T.a:T.b2}`,color:showDummy?T.a:T.t2}}
              className="text-[10px] font-bold px-3 py-1.5 rounded-lg font-mono">
              {showDummy?'◉ Demo':'◎ Demo'}
            </button>
            <button onClick={fetchAll}
              style={{background:T.s,border:`1px solid ${T.b2}`,color:T.t2}}
              className="flex items-center gap-2 text-[10px] font-bold px-3 py-1.5 rounded-lg">
              <FaSync className="text-[9px]"/>Refresh
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          <StatCard icon={<FaClock size={16}/>} accent={T.a} label="Pending" value={fmtNum(stats.pendingCount)} T={T}/>
          <StatCard icon={<FaCheckCircle size={16}/>} accent={T.c} label="Approved" value={fmtNum(stats.approvedCount)} T={T}/>
          <StatCard icon={<FaWallet size={16}/>} accent={T.g} label="Paid" value={fmtNum(stats.paidCount)} T={T}/>
          <StatCard icon={<FaTimes size={16}/>} accent={T.r} label="Rejected" value={fmtNum(stats.rejectedCount)} T={T}/>
          <StatCard icon={<FaMoneyBillWave size={16}/>} accent={T.g} label="Total Paid Out" value={fmt(stats.totalPaid)} T={T}/>
          <StatCard icon={<FaRupeeSign size={16}/>} accent={T.a} label="Pending Amt" value={fmt(stats.totalPending)} T={T}/>
        </div>

        {/* Table */}
        <div style={{background:T.s,border:`1px solid ${T.b}`}} className="rounded-xl overflow-hidden">
          {/* Toolbar */}
          <div style={{background:T.bg3,borderBottom:`1px solid ${T.b}`}} className="p-3 flex flex-wrap gap-3 items-center justify-between">
            <div className="flex items-center gap-2 flex-wrap">
              {['ALL','PENDING','APPROVED','PAID','REJECTED'].map(s=>(
                <button key={s} onClick={()=>setStatusFilter(s)}
                  style={statusFilter===s?{background:T.c,color:'#000',borderColor:T.c}:{background:T.bg2,color:T.t2,borderColor:T.b}}
                  className="px-3 py-1 rounded text-[9px] font-bold font-mono border transition-all">{s}</button>
              ))}
            </div>
            <span style={{color:T.t3,fontFamily:'monospace'}} className="text-[9px]">{allRequests.length} records</span>
          </div>

          {loading ? (
            <div className="flex justify-center items-center py-16"><FaSpinner style={{color:T.c}} className="animate-spin text-3xl"/></div>
          ) : allRequests.length === 0 ? (
            <div style={{color:T.t3}} className="py-14 text-center text-sm">No payment requests</div>
          ) : (
            <div className="overflow-x-auto">
              <table style={{width:'100%',borderCollapse:'collapse'}}>
                <thead>
                  <tr style={{background:T.bg3,borderBottom:`1px solid ${T.b}`}}>
                    {['#','Seller','Method','Address','Requested','Approved','Status','Date','Txn / Note','Action'].map(h=>(
                      <th key={h} style={{color:T.t3,padding:'8px 12px',textAlign:'left',fontSize:'9px',fontWeight:700,letterSpacing:'1px',textTransform:'uppercase'}}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {allRequests.map((r,idx)=>{
                    const isDummy = typeof r.id === 'string' && r.id.startsWith('D-');
                    return (
                      <tr key={r.id||idx} style={{borderBottom:`1px solid ${T.b}`,opacity:isDummy?0.75:1,transition:'background .1s'}}
                        onMouseEnter={e=>{ if(!isDummy) e.currentTarget.style.background=T.bg3; }}
                        onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                        <td style={{padding:'8px 12px',color:T.c,fontFamily:'monospace',fontSize:'11px',fontWeight:700}}>#{r.id}</td>
                        <td style={{padding:'8px 12px'}}>
                          <p style={{color:T.p,fontSize:'11px',fontWeight:600}}>Seller #{r.sellerId||'—'}</p>
                          <p style={{color:T.t3,fontFamily:'monospace',fontSize:'9px'}} className="truncate max-w-[80px]">{r.userId}</p>
                        </td>
                        <td style={{padding:'8px 12px'}}>
                          <span style={{background:T.bg3,border:`1px solid ${T.b2}`,color:T.t2}} className="text-[9px] font-bold px-2 py-0.5 rounded font-mono">{r.paymentType}</span>
                        </td>
                        <td style={{padding:'8px 12px',fontSize:'10px',fontFamily:'monospace',color:T.t2}} className="max-w-[130px] truncate">{r.paymentAddress}</td>
                        <td style={{padding:'8px 12px',fontWeight:700,color:T.t,fontFamily:'monospace',fontSize:'11px'}}>{fmt(r.amountRequested)}</td>
                        <td style={{padding:'8px 12px',fontWeight:700,color:T.g,fontFamily:'monospace',fontSize:'11px'}}>{r.amountApproved?fmt(r.amountApproved):'—'}</td>
                        <td style={{padding:'8px 12px'}}><Badge status={r.status}/></td>
                        <td style={{padding:'8px 12px',fontSize:'10px',color:T.t3,fontFamily:'monospace'}}>
                          <p>{r.dateCreated?new Date(r.dateCreated).toLocaleDateString('en-IN'):'—'}</p>
                          {r.processedAt&&<p style={{color:T.t3,fontSize:'9px'}}>Done:{new Date(r.processedAt).toLocaleDateString('en-IN')}</p>}
                        </td>
                        <td style={{padding:'8px 12px',fontSize:'10px',maxWidth:'120px'}}>
                          {r.transactionId&&<p style={{color:T.g,fontFamily:'monospace'}} className="truncate">{r.transactionId}</p>}
                          {r.adminNote&&<p style={{color:T.t3}} className="truncate">{r.adminNote}</p>}
                          {r.remarks&&!r.adminNote&&<p style={{color:T.a}} className="truncate">📝{r.remarks}</p>}
                        </td>
                        <td style={{padding:'8px 12px',textAlign:'center'}}>
                          {!isDummy && (r.status==='PENDING'||r.status==='APPROVED') ? (
                            <button onClick={()=>setSelectedRequest(r)}
                              style={{background:r.status==='APPROVED'?`${T.g}22`:T.bg3,border:`1px solid ${r.status==='APPROVED'?T.g:T.b2}`,color:r.status==='APPROVED'?T.g:T.t2,padding:'3px 10px',borderRadius:'4px',fontSize:'10px',cursor:'pointer'}}>
                              {r.status==='APPROVED'?'Mark Paid':'Process'}
                            </button>
                          ) : (
                            <span style={{color:T.t3,fontSize:'9px',fontFamily:'monospace'}}>{isDummy?'DEMO':'Done'}</span>
                          )}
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

      {selectedRequest&&(
        <ProcessModal request={selectedRequest} onClose={()=>setSelectedRequest(null)} onDone={fetchAll} T={T}/>
      )}
    </div>
  );
};

export default AdminPayments;