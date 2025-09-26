import React, { useState } from "react";
import { authRegister, authLogin } from "../api";

export default function Login({ onLogin }){
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [isRegister, setIsRegister] = useState(false);
  const [err, setErr] = useState("");

  const submit = async () => {
    try {
      const fn = isRegister ? authRegister : authLogin;
      const payload = isRegister ? { email, password, name } : { email, password };
      const res = await fn(payload);
      const token = res.data.token;
      onLogin(token);
    } catch (e) {
      console.error(e);
      setErr(e?.response?.data?.error || e.message);
    }
  };

  return (
    <div style={{padding:20}}>
      <h2>{isRegister ? "Register" : "Login"}</h2>
      {isRegister && <input placeholder="Name" value={name} onChange={e=>setName(e.target.value)} />}
      <div><input placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} /></div>
      <div><input placeholder="Password" type="password" value={password} onChange={e=>setPassword(e.target.value)} /></div>
      <button onClick={submit}>{isRegister ? "Create account" : "Login"}</button>
      <button onClick={()=>setIsRegister(!isRegister)} style={{marginLeft:10}}>{isRegister ? "Have account?" : "Create account"}</button>
      {err && <div style={{color:'red'}}>{err}</div>}
    </div>
  );
}
