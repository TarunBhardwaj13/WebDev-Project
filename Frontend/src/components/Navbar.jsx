import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Menu, X, LogOut, UserRound, LayoutDashboard, Sun, Moon, MessageCircle, Users, Inbox } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const dashboard = user?.role === "admin" ? "/admin/dashboard" : ["teacher", "professor"].includes(user?.role) ? "/teacher/dashboard" : "/dashboard";
  const close = () => setOpen(false);
  const signOut = () => { logout(); close(); navigate("/login", { replace: true }); };
  const links = user ? [
    { to: dashboard, label: "Dashboard", Icon: LayoutDashboard },
    { to: "/matches", label: "Discover", Icon: Users },
    { to: "/requests", label: "Requests", Icon: Inbox },
    { to: "/chat", label: "Messages", Icon: MessageCircle },
  ] : [];
  return <header className="sticky top-0 z-50 border-b border-slate-500/15 bg-slate-900/90 text-white backdrop-blur-xl dark-header">
    <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
      <Link to={user ? dashboard : "/"} onClick={close} className="text-2xl font-black tracking-tight"><span className="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent">Learn Unique</span></Link>
      <div className="hidden items-center gap-5 md:flex">
        {user ? links.map(({to,label,Icon})=><Link key={to} to={to} className="nav-link inline-flex items-center gap-1.5 text-sm font-medium"><Icon size={16}/>{label}</Link>) : <><Link to="/" className="nav-link text-sm">Home</Link><Link to="/login" className="nav-link text-sm">Login</Link><Link to="/register" className="rounded-xl bg-emerald-500 px-4 py-2 text-sm font-bold text-slate-950">Get started</Link></>}
        {user && <><Link to="/profile" className="nav-link inline-flex items-center gap-1.5 text-sm"><UserRound size={16}/>{user.name?.split(" ")[0]}</Link><button onClick={signOut} className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/10 hover:text-rose-500" title="Logout"><LogOut size={17}/></button></>}
        <button onClick={toggleTheme} className="theme-toggle rounded-xl border border-slate-500/20 p-2" title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`} aria-label="Toggle theme">{theme === "dark" ? <Sun size={17}/> : <Moon size={17}/>}</button>
      </div>
      <div className="flex items-center gap-2 md:hidden"><button onClick={toggleTheme} className="theme-toggle rounded-lg border border-slate-500/20 p-2" aria-label="Toggle theme">{theme === "dark"?<Sun size={17}/>:<Moon size={17}/>}</button><button onClick={()=>setOpen(v=>!v)} className="rounded-lg p-2" aria-label="Toggle menu">{open?<X/>:<Menu/>}</button></div>
    </nav>
    {open && <div className="mobile-nav border-t border-slate-500/15 px-4 py-3 md:hidden">{user ? <>{links.map(({to,label,Icon})=><Link key={to} to={to} onClick={close} className="mobile-link flex items-center gap-3 rounded-lg px-3 py-3 text-sm"><Icon size={17}/>{label}</Link>)}<Link to="/profile" onClick={close} className="mobile-link block rounded-lg px-3 py-3 text-sm">My profile</Link><button onClick={signOut} className="w-full rounded-lg px-3 py-3 text-left text-sm text-rose-500">Logout</button></> : <><Link to="/" onClick={close} className="mobile-link block rounded-lg px-3 py-3 text-sm">Home</Link><Link to="/login" onClick={close} className="mobile-link block rounded-lg px-3 py-3 text-sm">Login</Link><Link to="/register" onClick={close} className="mobile-link block rounded-lg px-3 py-3 text-sm">Register</Link></>}</div>}
  </header>;
}
