import React from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ThemeProvider } from "./context/ThemeContext";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Profile from "./pages/Profile";
import Matches from "./pages/Matches";
import Requests from "./pages/Requests";
import Chat from "./pages/Chat";
import Sessions from "./pages/Sessions";
import MeetingRoom from "./pages/MeetingRoom";
import Leaderboard from "./pages/Leaderboard";
import AdminDashboard from "./pages/admin/AdminDashboard";
import TeacherDashboard from "./pages/TeacherDashboard";

const roleHome = role => role === "admin" ? "/admin/dashboard" : ["teacher", "professor"].includes(role) ? "/teacher/dashboard" : "/dashboard";
function LoadingScreen() { return <div className="min-h-screen grid place-items-center font-semibold">Loading Learn Unique...</div>; }
function RoleRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen/>;
  if (!user) return <Navigate to="/login" replace/>;
  if (!roles.includes(user.role)) return <Navigate to={roleHome(user.role)} replace/>;
  return children;
}
function PublicOnly({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingScreen/>;
  return user ? <Navigate to={roleHome(user.role)} replace/> : children;
}
function Layout() {
  const { pathname } = useLocation();
  const adminArea = pathname.startsWith("/admin");
  const meetingArea = pathname.startsWith("/meeting/");
  return <div className="app-shell flex min-h-screen flex-col">
    {!adminArea && !meetingArea && <Navbar/>}
    <main className="flex-1">
      <Routes>
        <Route path="/" element={<Home/>}/>
        <Route path="/login" element={<PublicOnly><Login/></PublicOnly>}/>
        <Route path="/register" element={<PublicOnly><Register/></PublicOnly>}/>
        <Route path="/dashboard" element={<RoleRoute roles={["student"]}><Dashboard/></RoleRoute>}/>
        <Route path="/teacher/dashboard" element={<RoleRoute roles={["teacher", "professor"]}><TeacherDashboard/></RoleRoute>}/>
        <Route path="/matches" element={<RoleRoute roles={["student", "teacher", "professor"]}><Matches/></RoleRoute>}/>
        <Route path="/requests" element={<RoleRoute roles={["student", "teacher", "professor"]}><Requests/></RoleRoute>}/>
        <Route path="/chat" element={<RoleRoute roles={["student", "teacher", "professor"]}><Chat/></RoleRoute>}/>
        <Route path="/profile" element={<RoleRoute roles={["student", "teacher", "professor"]}><Profile/></RoleRoute>}/>
        <Route path="/sessions" element={<RoleRoute roles={["student", "teacher", "professor"]}><Sessions/></RoleRoute>}/>
        <Route path="/leaderboard" element={<RoleRoute roles={["student", "teacher", "professor"]}><Leaderboard/></RoleRoute>}/>
        <Route path="/meeting/:roomId" element={<RoleRoute roles={["student", "teacher", "professor"]}><MeetingRoom/></RoleRoute>}/>
        <Route path="/admin/dashboard" element={<RoleRoute roles={["admin"]}><AdminDashboard/></RoleRoute>}/>
        <Route path="/admin/*" element={<Navigate to="/admin/dashboard" replace/>}/>
        <Route path="*" element={<Navigate to="/" replace/>}/>
      </Routes>
    </main>
    {!adminArea && !meetingArea && <Footer/>}
  </div>;
}
export default function App() {
  return <ThemeProvider><AuthProvider><BrowserRouter><Layout/></BrowserRouter></AuthProvider></ThemeProvider>;
}
