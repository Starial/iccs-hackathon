import React, { useState } from 'react';
import { FaPlus, FaSearch, FaDownload, FaEllipsisV } from "react-icons/fa";

const T = {bg:'#06080C',bg2:'#0A0F17',bg3:'#0E1520',s:'#141C28',b:'#1C2B3F',b2:'#243547',t:'#DDE6F0',t2:'#8BA4BE',t3:'#4D6680',c:'#00C8F5',g:'#00E87A',r:'#FF3355',a:'#FFB020'};

const StatusBadge = ({status}) => {
  const m={Active:{bg:'#00E87A22',cl:'#00E87A'},Pending:{bg:'#FFB02022',cl:'#FFB020'},Rejected:{bg:'#FF335522',cl:'#FF3355'},Delivered:{bg:'#00E87A22',cl:'#00E87A'}};
  const s=m[status]||{bg:'#1A2535',cl:'#8BA4BE'};
  return <span style={{background:s.bg,color:s.cl}} className="text-[9px] font-bold font-mono px-2 py-0.5 rounded tracking-wide">{status}</span>;
};

const GenericPage = ({ title, columns = ["ID","Name","Date","Status","Total"], data = [] }) => {
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('All');

  const dummyData = data.length ? data : [
    { id:101, name:"Sample Item A", date:"2026-01-20", status:"Active",   total:"₹1,200" },
    { id:102, name:"Sample Item B", date:"2026-01-21", status:"Pending",  total:"₹450" },
    { id:103, name:"Sample Item C", date:"2026-01-22", status:"Active",   total:"₹9,500" },
    { id:104, name:"Sample Item D", date:"2026-01-23", status:"Rejected", total:"₹0" },
    { id:105, name:"Sample Item E", date:"2026-01-24", status:"Active",   total:"₹340" },
  ];

  const filtered = dummyData.filter(r => {
    const ms = !search || JSON.stringify(r).toLowerCase().includes(search.toLowerCase());
    const mt = tab==='All' || r.status===tab;
    return ms && mt;
  });

  return (
    <div style={{background:T.bg,color:T.t,minHeight:'100vh',fontFamily:"'Space Grotesk',sans-serif"}} className="p-5">
      <div style={{borderBottom:`1px solid ${T.b}`,paddingBottom:'14px',marginBottom:'16px'}} className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <div>
          <h1 style={{color:T.t,letterSpacing:'-.5px'}} className="text-2xl font-bold">{title}</h1>
          <p style={{color:T.t3,fontFamily:'monospace'}} className="text-[10px] mt-0.5">manage {title.toLowerCase()}</p>
        </div>
        <div className="flex gap-2">
          <button style={{background:T.s,border:`1px solid ${T.b2}`,color:T.t2}} className="text-sm font-bold px-4 py-2 rounded-lg flex items-center gap-2"><FaDownload/>Export</button>
          <button style={{background:T.c,color:'#000'}} className="text-sm font-bold px-4 py-2 rounded-lg flex items-center gap-2"><FaPlus/>Add New</button>
        </div>
      </div>

      <div style={{background:T.s,border:`1px solid ${T.b}`}} className="rounded-xl overflow-hidden">
        <div style={{background:T.bg3,borderBottom:`1px solid ${T.b}`,padding:'10px 14px'}} className="flex flex-col sm:flex-row justify-between items-center gap-3">
          <div className="flex gap-1.5">
            {['All','Active','Pending'].map(t=>(
              <button key={t} onClick={()=>setTab(t)}
                style={tab===t?{background:T.c,color:'#000',border:`1px solid ${T.c}`}:{background:T.bg2,color:T.t2,border:`1px solid ${T.b}`}}
                className="px-3 py-1 rounded text-[10px] font-bold font-mono transition-all">{t}</button>
            ))}
          </div>
          <div style={{background:T.bg2,border:`1px solid ${T.b2}`}} className="flex items-center gap-2 rounded-lg px-3 py-1.5 w-full sm:w-64">
            <FaSearch style={{color:T.t3}} className="text-xs"/>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search…" style={{background:'transparent',color:T.t,border:'none',outline:'none'}} className="text-xs flex-1"/>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table style={{width:'100%',borderCollapse:'collapse'}}>
            <thead>
              <tr style={{background:T.bg3,borderBottom:`1px solid ${T.b}`}}>
                {[...columns,'Actions'].map(c=>(
                  <th key={c} style={{color:T.t3,padding:'8px 14px',textAlign:'left',fontSize:'9px',fontWeight:700,letterSpacing:'1px',textTransform:'uppercase'}}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((row,idx)=>(
                <tr key={idx} style={{borderBottom:`1px solid ${T.b}`}} className="hover:bg-[#0E1520] transition-colors">
                  <td style={{padding:'10px 14px',fontFamily:'monospace',color:T.t3,fontSize:'10px'}}>#{row.id}</td>
                  <td style={{padding:'10px 14px',fontWeight:600,color:T.t,fontSize:'12px'}}>{row.name}</td>
                  <td style={{padding:'10px 14px',color:T.t2,fontSize:'11px'}}>{row.date||row.email||row.category||'—'}</td>
                  <td style={{padding:'10px 14px'}}><StatusBadge status={row.status}/></td>
                  {(row.total||row.phone||row.role)&&<td style={{padding:'10px 14px',color:T.t2,fontFamily:'monospace',fontSize:'11px'}}>{row.total||row.phone||row.role}</td>}
                  <td style={{padding:'10px 14px'}}>
                    <button style={{color:T.t3,background:'none',border:'none',cursor:'pointer'}} className="hover:text-cyan-400 transition-colors"><FaEllipsisV/></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{borderTop:`1px solid ${T.b}`,padding:'10px 14px'}} className="flex justify-between items-center">
          <span style={{color:T.t3,fontFamily:'monospace'}} className="text-[10px]">Showing {filtered.length} results</span>
          <div className="flex gap-2">
            <button style={{background:T.bg3,border:`1px solid ${T.b2}`,color:T.t2,padding:'4px 12px',borderRadius:'6px',fontSize:'11px',cursor:'pointer'}}>Prev</button>
            <button style={{background:T.bg3,border:`1px solid ${T.b2}`,color:T.t2,padding:'4px 12px',borderRadius:'6px',fontSize:'11px',cursor:'pointer'}}>Next</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GenericPage;