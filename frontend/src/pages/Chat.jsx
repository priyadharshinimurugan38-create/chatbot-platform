import React, {useState, useEffect} from "react";
import { listPrompts, createPrompt, chatProject, uploadFile } from "../api";

export default function Chat({ token, onBack }){
  const projectId = parseInt(localStorage.getItem('projectId') || '1');
  const [prompts, setPrompts] = useState([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [message, setMessage] = useState("");
  const [history, setHistory] = useState([]);
  const [file, setFile] = useState(null);

  const load = async () => {
    try {
      const res = await listPrompts(token, projectId);
      setPrompts(res.data || []);
    } catch (e) {
      console.error(e);
      setPrompts([]);
    }
  };

  useEffect(()=>{ load(); }, []);

  const addPrompt = async () => {
    if(!title || !content) return alert('title & content required');
    await createPrompt(token, projectId, { title, content });
    setTitle(''); setContent('');
    await load();
  };

  const send = async (promptId) => {
    try {
      const payload = promptId ? { promptId } : { prompt: message };
      const res = await chatProject(token, projectId, payload);
      setHistory(h => [...h, { req: payload, res: res.data }]);
    } catch (e) {
      console.error(e);
      alert('chat failed');
    }
  };

  const onUpload = async () => {
    if(!file) return alert('choose file first');
    const fd = new FormData();
    fd.append('file', file);
    const res = await uploadFile(token, projectId, fd);
    alert('Uploaded: ' + JSON.stringify(res.data));
  };

  return (
    <div style={{padding:20}}>
      <button onClick={onBack}>Back</button>
      <h2>Chat (Project ID: {projectId})</h2>

      <section>
        <h3>Prompts</h3>
        <div>
          <input placeholder="Title" value={title} onChange={e=>setTitle(e.target.value)} />
          <input placeholder="Content" value={content} onChange={e=>setContent(e.target.value)} />
          <button onClick={addPrompt}>Add Prompt</button>
        </div>
        <ul>
          {prompts.map(p => (
            <li key={p.id}>
              <b>{p.title}</b>
              <div>{p.content}</div>
              <button onClick={()=>send(p.id)}>Send prompt</button>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3>Ad-hoc message</h3>
        <textarea rows={3} cols={60} value={message} onChange={e=>setMessage(e.target.value)} />
        <div>
          <button onClick={()=>send(null)}>Send</button>
        </div>
      </section>

      <section>
        <h3>File upload</h3>
        <input type="file" onChange={e=>setFile(e.target.files[0])} />
        <button onClick={onUpload}>Upload</button>
      </section>

      <section>
        <h3>History</h3>
        <pre style={{whiteSpace:'pre-wrap'}}>{JSON.stringify(history, null, 2)}</pre>
      </section>
    </div>
  );
}
