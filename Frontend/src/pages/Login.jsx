import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, Lock, Loader2, ArrowRight, GraduationCap } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const handleSubmit = async event => {
    event.preventDefault(); setError(""); setLoading(true);
    try {
      const user = await login(email.trim(), password);
      navigate(user.role === "admin" ? "/admin/dashboard" : ["teacher", "professor"].includes(user.role) ? "/teacher/dashboard" : "/dashboard", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Login failed. Please check your details.");
    } finally { setLoading(false); }
  };
  return <div className="auth-page grid min-h-[75vh] place-items-center px-4 py-12">
    <div className="surface-card w-full max-w-md rounded-3xl p-7 sm:p-9">
      <div className="mx-auto mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-emerald-500/15 text-emerald-500"><GraduationCap size={28}/></div>
      <h1 className="text-center text-3xl font-black">Welcome back</h1>
      <p className="muted mt-2 text-center text-sm">Sign in to your student, teacher or admin account.</p>
      {error && <div className="mt-5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-500">{error}</div>}
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <label className="block text-sm font-medium">Email address<div className="input-wrap mt-2"><Mail size={17}/><input type="email" required autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></div></label>
        <label className="block text-sm font-medium">Password<div className="input-wrap mt-2"><Lock size={17}/><input type="password" required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Your password"/></div></label>
        <button disabled={loading} className="primary-btn flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 font-bold disabled:opacity-60">{loading?<Loader2 className="animate-spin"/>:<>Sign in <ArrowRight size={17}/></>}</button>
      </form>
      <p className="muted mt-6 text-center text-sm">New to Learn Unique? <Link className="font-bold text-emerald-500" to="/register">Create an account</Link></p>
    </div>
  </div>;
}
