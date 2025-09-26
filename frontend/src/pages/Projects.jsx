import React, {useState, useEffect} from "react";
import { listProjects, createProject } from "../api";

export default function Projects({ token, onOpenChat, onLogout }){
  const [projects, setProjects] = useState([]);
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");

  const load = async () => {
    try {
      const res = await listProjects(token);
      setProjects(res.data || []);
    } catch (e) {
      console.error(e);
      setProjects([]);
    }
  };

  useEffect(()=>{ load(); }, []);

  const add = async () => {
    if(!name) return alert('name required');
    await createProject(token, { name, description: desc });
    setName(''); setDesc('');
    await load();
  };

  return (
    <div style={{padding:20}}>
      <h2>Projects</h2>
      <div>
        <input placeholder="Project name" value={name} onChange={e=>setName(e.target.value)} />
        <input placeholder="Description" value={desc} onChange={e=>setDesc(e.target.value)} />
        <button onClick={add}>Create</button>
        <button onClick={onLogout} style={{marginLeft:10}}>Logout</button>
      </div>
      <ul>
        {projects.map(p => (
          <li key={p.id}>
            <b>{p.name}</b> — {p.description}
            <button onClick={()=>{ localStorage.setItem('projectId', p.id); onOpenChat(); }} style={{marginLeft:8}}>Open Chat</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
