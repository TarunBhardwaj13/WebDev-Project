import React, { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { Send, MessageCircle, ImagePlus, Loader2, UserRound, ArrowLeft, X } from "lucide-react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

const API_ORIGIN = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/api\/?$/, "");

export default function Chat() {
  const { user } = useAuth();
  const [connections, setConnections] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [imageData, setImageData] = useState("");
  const [imageName, setImageName] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef(null);
  const fileRef = useRef(null);
  const token = localStorage.getItem("learn_unique_token");

  useEffect(() => {
    api.get("/connections").then(res => setConnections(res.data.connections || []))
      .catch(e => setError(e.response?.data?.message || "Could not load accepted connections."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selected) { setMessages([]); return; }
    let active = true;
    api.get(`/messages/${selected._id}`).then(res => { if (active) setMessages(res.data.messages || []); })
      .catch(e => { if (active) setError(e.response?.data?.message || "Could not load this conversation."); });
    return () => { active = false; };
  }, [selected]);

  useEffect(() => {
    if (!token || !user?._id) return;
    const socket = io(API_ORIGIN, { auth: { token }, transports: ["websocket", "polling"] });
    socket.on("new-message", message => {
      const other = String(message.sender) === String(user._id) ? message.receiver : message.sender;
      if (selected && String(other) === String(selected._id)) setMessages(current => current.some(m => m._id === message._id) ? current : [...current, message]);
    });
    return () => socket.disconnect();
  }, [token, user?._id, selected?._id]);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const chooseImage = event => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) { setError("Please choose an image file."); return; }
    if (file.size > 4 * 1024 * 1024) { setError("Image must be 4 MB or smaller."); return; }
    const reader = new FileReader();
    reader.onload = () => { setImageData(String(reader.result)); setImageName(file.name); setError(""); };
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const send = async event => {
    event.preventDefault();
    if (!selected || (!text.trim() && !imageData)) return;
    setSending(true); setError("");
    try {
      const res = await api.post("/messages", { receiverId: selected._id, text: text.trim(), imageData, imageName });
      setMessages(current => [...current, res.data.message]);
      setText(""); setImageData(""); setImageName("");
    } catch (e) { setError(e.response?.data?.message || "Message could not be sent."); }
    finally { setSending(false); }
  };

  return <div className="mx-auto min-h-[calc(100vh-130px)] max-w-7xl px-3 py-5 sm:px-6 sm:py-8">
    <div className="surface-card flex h-[calc(100vh-160px)] min-h-[520px] overflow-hidden rounded-3xl">
      <aside className={`${selected ? "hidden sm:flex" : "flex"} w-full shrink-0 flex-col border-r border-slate-500/15 sm:w-80`}>
        <div className="border-b border-slate-500/15 p-5"><h1 className="flex items-center gap-2 text-xl font-black"><MessageCircle className="text-emerald-500"/> Messages</h1><p className="muted mt-1 text-xs">{connections.length} accepted connections</p></div>
        <div className="flex-1 overflow-y-auto">{loading?<div className="muted flex justify-center p-8"><Loader2 className="animate-spin"/></div>:connections.length?connections.map(c=><button key={c.user._id} onClick={()=>{setSelected(c.user);setError("");}} className={`flex w-full items-center gap-3 border-b border-slate-500/10 p-4 text-left hover:bg-emerald-500/5 ${selected?._id===c.user._id?"bg-emerald-500/10":""}`}><div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-emerald-500/15 text-emerald-600"><UserRound/></div><div className="min-w-0"><p className="truncate font-semibold">{c.user.name}</p><p className="muted text-xs capitalize">{c.user.role}</p></div></button>):<div className="muted p-6 text-center text-sm">No accepted connections yet. Find a student or teacher and send a request.</div>}</div>
      </aside>
      <section className={`${selected ? "flex" : "hidden sm:flex"} min-w-0 flex-1 flex-col`}>
        <header className="flex items-center gap-3 border-b border-slate-500/15 p-4 sm:p-5">{selected&&<button className="sm:hidden" onClick={()=>setSelected(null)}><ArrowLeft/></button>}<div className="grid h-10 w-10 place-items-center rounded-full bg-emerald-500/15 text-emerald-600"><UserRound/></div><div><h2 className="font-bold">{selected?.name||"Select a conversation"}</h2><p className="muted text-xs">{selected?"Private connected conversation":"Your learning conversations"}</p></div></header>
        {error&&<div className="mx-4 mt-3 rounded-lg bg-rose-500/10 p-2 text-sm text-rose-500">{error}</div>}
        <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-6">{!selected?<div className="muted grid h-full place-items-center text-center"><div><MessageCircle className="mx-auto mb-3" size={38}/><p className="font-semibold">Choose a connection</p><p className="mt-1 text-sm">Select a person to start chatting.</p></div></div>:messages.map(m=>{const mine=String(m.sender?._id||m.sender)===String(user?._id);return <div key={m._id} className={`flex ${mine?"justify-end":"justify-start"}`}><div className={`max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[70%] ${mine?"bg-emerald-500 text-slate-950":"bg-slate-500/10"}`}>{m.imageData&&<img src={m.imageData} alt={m.imageName||"Shared question"} className="mb-2 max-h-72 rounded-lg object-contain"/>}{m.text&&<p className="whitespace-pre-wrap break-words text-sm">{m.text}</p>}<p className={`mt-1 text-right text-[10px] ${mine?"text-slate-800/70":"muted"}`}>{new Date(m.createdAt).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</p></div></div>;})}<div ref={endRef}/></div>
        {selected&&<form onSubmit={send} className="border-t border-slate-500/15 p-3 sm:p-4">{imageData&&<div className="mb-2 flex items-center gap-3 text-xs text-emerald-600"><img src={imageData} className="h-12 w-12 rounded-lg object-cover" alt="Preview"/><span className="flex-1 truncate">{imageName}</span><button type="button" onClick={()=>{setImageData("");setImageName("");}}><X size={16}/></button></div>}<div className="flex items-center gap-2"><input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={chooseImage}/><button type="button" onClick={()=>fileRef.current?.click()} className="rounded-xl p-3 text-emerald-600 hover:bg-emerald-500/10" title="Attach question photo"><ImagePlus/></button><input value={text} onChange={e=>setText(e.target.value)} placeholder="Write a message or ask a question..." className="min-w-0 flex-1 rounded-xl border border-slate-500/20 bg-transparent px-4 py-3 text-sm outline-none focus:border-emerald-500"/><button disabled={sending||(!text.trim()&&!imageData)} className="primary-btn rounded-xl p-3 disabled:opacity-50">{sending?<Loader2 className="animate-spin"/>:<Send/>}</button></div><p className="muted mt-2 text-[10px]">Question photos: PNG, JPG, WEBP or GIF · maximum 4 MB</p></form>}
      </section>
    </div>
  </div>;
}
