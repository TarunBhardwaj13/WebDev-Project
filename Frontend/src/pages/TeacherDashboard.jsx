import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Users, MessageCircle, UserRound, ArrowRight, Loader2, GraduationCap } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api from "../api/axios";

export default function TeacherDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ students: 0, pending: 0, connections: 0 });
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    Promise.all([api.get("/connections"), api.get("/connections/requests")]).then(([connectionsRes, requestsRes]) => {
      const connections = connectionsRes.data.connections || [];
      const requests = requestsRes.data.received || [];
      setStats({ students: connections.filter(c => c.user?.role === "student").length, pending: requests.filter(r => r.status === "pending").length, connections: connections.length });
      setRecent(requests.filter(r => r.status === "pending").slice(0, 4));
    }).catch(console.error).finally(()=>setLoading(false));
  }, []);
  return <section className="mx-auto max-w-7xl px-4 py-9 sm:px-6">
    <div className="mb-8 rounded-3xl bg-gradient-to-br from-indigo-600 to-violet-700 p-7 text-white shadow-xl sm:p-10"><div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold"><GraduationCap size={15}/> TEACHER SPACE</div><h1 className="text-3xl font-black sm:text-4xl">Welcome, {user?.name?.split(" ")[0]||"Teacher"}.</h1><p className="mt-2 max-w-xl text-sm text-white/80">Guide learners, answer questions and build meaningful learning connections.</p><div className="mt-6 flex flex-wrap gap-3"><Link to="/matches" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-indigo-700">Discover learners <ArrowRight size={16}/></Link><Link to="/chat" className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-3 text-sm font-bold text-white">Open messages <MessageCircle size={16}/></Link></div></div>
    <div className="mb-7 grid gap-4 sm:grid-cols-3">{[{label:"Student connections",value:stats.students,Icon:Users},{label:"Pending requests",value:stats.pending,Icon:BookOpen},{label:"Total connections",value:stats.connections,Icon:UserRound}].map(item=><div key={item.label} className="surface-card rounded-2xl p-5"><item.Icon className="mb-4 text-emerald-500"/><p className="muted text-sm">{item.label}</p><p className="mt-1 text-3xl font-black">{loading?<Loader2 className="animate-spin"/>:item.value}</p></div>)}</div>
    <div className="surface-card rounded-2xl p-5 sm:p-7"><div className="mb-5 flex items-center justify-between"><div><h2 className="text-xl font-bold">Incoming student requests</h2><p className="muted mt-1 text-sm">Accept requests to start a private conversation.</p></div><Link to="/requests" className="text-sm font-bold text-emerald-500">View all</Link></div>{recent.length?recent.map(r=><div key={r._id} className="flex items-center justify-between border-t border-slate-500/15 py-4"><div><p className="font-semibold">{r.sender?.name}</p><p className="muted text-xs">{r.sender?.college||"Student"}</p></div><Link to="/requests" className="rounded-lg bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-600">Review request</Link></div>):<p className="muted py-6 text-center text-sm">No pending requests at the moment.</p>}</div>
  </section>;
}
