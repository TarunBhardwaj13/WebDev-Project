import React, { useEffect, useState } from "react";
import { Search, Users, GraduationCap, BriefcaseBusiness, MapPin, Send, Check, Clock3, Loader2, MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

export default function Matches() {
  const { user } = useAuth();
  const [people, setPeople] = useState([]);
  const [role, setRole] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [sendingId, setSendingId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadPeople = async () => {
    setLoading(true); setError("");
    try {
      const response = await api.get("/connections/discover", { params: { role, search } });
      setPeople(response.data.users || []);
    } catch (e) { setError(e.response?.data?.message || "Could not load people right now."); }
    finally { setLoading(false); }
  };
  useEffect(() => { const timer = setTimeout(loadPeople, 250); return () => clearTimeout(timer); }, [role, search]);

  const sendRequest = async person => {
    setSendingId(person._id); setNotice(""); setError("");
    try {
      await api.post("/connections/request", { receiverId: person._id });
      setPeople(current => current.map(item => item._id === person._id ? { ...item, connection: { status: "pending", isSender: true } } : item));
      setNotice(`Connection request sent to ${person.name}.`);
    } catch (e) { setError(e.response?.data?.message || "Could not send request."); }
    finally { setSendingId(""); }
  };

  return <section className="page-wrap mx-auto max-w-7xl px-4 py-9 sm:px-6">
    <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div><p className="mb-2 text-xs font-bold uppercase tracking-[.2em] text-emerald-500">Grow together</p><h1 className="text-3xl font-black sm:text-4xl">Discover your learning circle</h1><p className="muted mt-2 max-w-2xl">Connect with students for peer learning or reach out to teachers when you need expert guidance.</p></div>
      <Link to="/requests" className="secondary-btn inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold">View requests <MessageCircle size={16}/></Link>
    </div>
    <div className="surface-card mb-6 grid gap-3 rounded-2xl p-4 md:grid-cols-[1fr_auto]">
      <div className="input-wrap"><Search size={18}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by name, college or department..."/></div>
      <div className="flex flex-wrap gap-2">{[{value:"all",label:"Everyone"},{value:"student",label:"Students"},{value:"teacher",label:"Teachers"}].map(item=><button key={item.value} onClick={()=>setRole(item.value)} className={`rounded-xl px-4 py-2 text-sm font-semibold ${role===item.value?"bg-emerald-500 text-slate-950":"bg-slate-500/10 hover:bg-slate-500/20"}`}>{item.label}</button>)}</div>
    </div>
    {notice && <div className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-600">{notice}</div>}
    {error && <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-500">{error}</div>}
    {loading ? <div className="muted flex justify-center py-20"><Loader2 className="animate-spin"/></div> : people.length ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {people.map(person => {
        const connection = person.connection;
        const isTeacher = ["teacher", "professor"].includes(person.role);
        return <article key={person._id} className="surface-card flex flex-col rounded-2xl p-5 transition hover:-translate-y-1 hover:shadow-xl">
          <div className="flex items-start gap-3"><div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-500/15 text-lg font-black text-emerald-600">{person.name?.charAt(0)?.toUpperCase()}</div><div className="min-w-0 flex-1"><h2 className="truncate text-lg font-bold">{person.name}</h2><p className="muted flex items-center gap-1 text-xs"><span className="rounded-full bg-sky-500/10 px-2 py-1 capitalize text-sky-600">{isTeacher ? "Teacher" : "Student"}</span>{person.title && <span>{person.title}</span>}</p></div></div>
          <p className="muted mt-4 line-clamp-3 min-h-12 text-sm">{person.bio || (isTeacher ? "Available to guide students and answer subject questions." : "Looking to learn, collaborate and share knowledge.")}</p>
          <div className="muted mt-3 space-y-1 text-xs">{person.college && <p className="flex items-center gap-2"><GraduationCap size={14}/>{person.college}</p>}{(person.department || person.location) && <p className="flex items-center gap-2"><MapPin size={14}/>{person.department || person.location}</p>}</div>
          {Array.isArray(person.skillsToTeach) && person.skillsToTeach.length>0 && <div className="mt-4 flex flex-wrap gap-1.5">{person.skillsToTeach.slice(0,3).map(skill=><span key={skill.name} className="rounded-lg bg-emerald-500/10 px-2 py-1 text-[11px] text-emerald-600">{skill.name}</span>)}</div>}
          <div className="mt-auto pt-5">{connection?.status === "accepted" ? <Link to="/chat" className="primary-btn flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold"><Check size={16}/> Connected · Open chat</Link> : connection?.status === "pending" ? <button disabled className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500/10 px-4 py-2.5 text-sm font-semibold text-amber-600"><Clock3 size={16}/>{connection.isSender ? "Request sent" : "Request received"}</button> : <button onClick={()=>sendRequest(person)} disabled={sendingId===person._id} className="primary-btn flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold disabled:opacity-60">{sendingId===person._id?<Loader2 className="animate-spin" size={16}/>:<Send size={16}/>} Send connection request</button>}</div>
        </article>;
      })}
    </div> : <div className="surface-card rounded-2xl py-16 text-center"><Users className="muted mx-auto mb-3" size={34}/><h3 className="font-bold">No people found</h3><p className="muted mt-1 text-sm">Try another name or switch the role filter.</p></div>}
  </section>;
}
