import React, {useState, useEffect} from "react";
import Login from "./pages/Login";
import Projects from "./pages/Projects";
import Chat from "./pages/Chat";

export default function App(){
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [view, setView] = useState(token ? 'projects' : 'login');

  useEffect(() => {
    if(token) localStorage.setItem('token', token);
    else localStorage.removeItem('token');
  }, [token]);

  if(!token) return <Login onLogin={(t)=>{ setToken(t); setView('projects'); }} />;
  if(view === 'projects') return <Projects token={token} onOpenChat={() => setView('chat')} onLogout={() => { setToken(null); setView('login'); }} />;
  return <Chat token={token} onBack={() => setView('projects')} />;
}
