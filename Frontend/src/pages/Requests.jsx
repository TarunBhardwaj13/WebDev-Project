import React, { useEffect, useState } from "react";
import { Check, X, Clock3, Send, Inbox, Loader2, MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";
import api from "../api/axios";

export default function Requests() {
  const [tab, setTab] = useState("received");
  const [received, setReceived] = useState([]);
  const [sent, setSent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const load = async () => {
    setLoading(true); setError("");
    try { const res = await api.get("/connections/requests"); setReceived(res.data.received || []); setSent(res.data.sent || []); }
    catch (e) { setError(e.response?.data?.message || "Could not load connection requests."); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);
  const respond = async (id, status) => {
    setBusyId(id); setError("");
    try { await api.patch(`/connections/requests/${id}`, { status }); await load(); }
    catch (e) { setError(e.response?.data?.message || "Could not update this request."); }
    finally { setBusyId(""); }
  };
  const list = tab === "received" ? received : sent;
  return <section className="mx-auto max-w-5xl px-4 py-9 sm:px-6">
    <div className="mb-7"><p className="mb-2 text-xs font-bold uppercase tracking-[.2em] text-emerald-500">Your network</p><h1 className="text-3xl font-black">Connection requests</h1><p className="muted mt-2 text-sm">Accept a request to unlock private chat and question-photo sharing.</p></div>
    <div className="mb-5 flex gap-2 border-b border-slate-500/20">{[{id:"received",label:"Received",count:received.filter(r=>r.status==="pending").length,Icon:Inbox},{id:"sent",label:"Sent",count:sent.length,Icon:Send}].map(item=><button key={item.id} onClick={()=>setTab(item.id)} className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-bold ${tab===item.id?"border-emerald-500 text-emerald-500":"border-transparent muted"}`}><item.Icon size={16}/>{item.label} ({item.count})</button>)}</div>
    {error && <div className="mb-4 rounded-xl bg-rose-500/10 p-3 text-sm text-rose-500">{error}</div>}
    {loading ? <div className="muted flex justify-center py-16"><Loader2 className="animate-spin"/></div> : list.length ? <div className="space-y-3">{list.map(item=>{const person=tab==="received"?item.sender:item.receiver;return <article key={item._id} className="surface-card flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center"><div className="flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-500/15 font-bold text-emerald-600">{person?.name?.charAt(0)||"U"}</div><div><h2 className="font-bold">{person?.name||"Learn Unique member"}</h2><p className="muted text-xs">{person?.college||person?.email||""} · <span className="capitalize">{person?.role||"member"}</span></p><p className="muted mt-1 text-xs">{new Date(item.createdAt).toLocaleString()}</p></div></div><div className="flex flex-wrap items-center gap-2">{item.status==="accepted"?<><span className="rounded-full bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-600">Accepted</span><Link to="/chat" className="primary-btn inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold"><MessageCircle size={14}/> Chat</Link></>:item.status==="rejected"?<span className="rounded-full bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-500">Declined</span>:tab==="sent"?<span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-600"><Clock3 size={13}/> Pending</span>:<><button disabled={busyId===item._id} onClick={()=>respond(item._id,"accepted")} className="primary-btn inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold disabled:opacity-60"><Check size={14}/> Accept</button><button disabled={busyId===item._id} onClick={()=>respond(item._id,"rejected")} className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 px-3 py-2 text-xs font-semibold text-rose-500"><X size={14}/> Decline</button></>}</div></article>;})}</div>:<div className="surface-card rounded-2xl py-16 text-center"><Inbox className="muted mx-auto mb-3" size={32}/><p className="font-bold">Nothing here yet</p><p className="muted mt-1 text-sm">{tab==="received"?"New connection requests will appear here.":"People you invite will appear here."}</p></div>}
  </section>;
}
