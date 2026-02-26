import { useState, useEffect } from "react";
import { supabase } from "./supabase.js";

const CASAS_LIST  = ["Inkabet","Betano","Betsson","Betsafe","Bet365","Coolbet","TeApuesto","ApuestaTotal","Doradobet","Olimpobet","Retabet","Stake","Rushbet"];
const BANCOS_LIST = ["BCP","Interbank","BBVA","Scotiabank","Yape","Plin","Falabella"];

const TIPO_CFG = {
  deposito:     { icon:"↑", color:"#10b981", bg:"rgba(16,185,129,.1)" },
  ingreso:      { icon:"↑", color:"#10b981", bg:"rgba(16,185,129,.1)" },
  retiro:       { icon:"↓", color:"#ef4444", bg:"rgba(239,68,68,.1)"  },
  transferencia:{ icon:"⇄", color:"#42a5f5", bg:"rgba(66,165,245,.1)" },
};

function fmt(n){ return Math.abs(n).toLocaleString("es-PE",{minimumFractionDigits:2}); }

// ── Modal ──────────────────────────────────────────────────────
function Modal({title,onClose,children}){
  return (
    <div onClick={e=>e.target===e.currentTarget&&onClose()}
      style={{position:"fixed",inset:0,background:"rgba(0,0,0,.82)",backdropFilter:"blur(10px)",
        display:"flex",alignItems:"center",justifyContent:"center",zIndex:400,padding:16}}>
      <div style={{background:"#0b1120",border:"1px solid rgba(255,255,255,.1)",borderRadius:24,
        padding:28,width:"100%",maxWidth:500,maxHeight:"92vh",overflowY:"auto"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:22}}>
          <div style={{fontSize:17,fontWeight:800}}>{title}</div>
          <button onClick={onClose} style={{background:"rgba(255,255,255,.08)",border:"none",
            color:"white",width:34,height:34,borderRadius:9,cursor:"pointer",fontSize:15}}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ── LOGIN ──────────────────────────────────────────────────────
function Login({onLogin}){
  const [nombre,  setNombre]  = useState("");
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState("");

  const entrar = async () => {
    if(!nombre.trim()) return;
    setLoading(true); setError("");
    try {
      // buscar o crear usuario
      let { data: existing } = await supabase
        .from("usuarios").select("*").eq("nombre", nombre.trim().toLowerCase()).single();

      if(!existing){
        const { data: nuevo, error: err } = await supabase
          .from("usuarios").insert({nombre: nombre.trim().toLowerCase()}).select().single();
        if(err) throw err;
        existing = nuevo;
      }
      localStorage.setItem("iw_usuario", JSON.stringify(existing));
      onLogin(existing);
    } catch(e){
      setError("Error al conectar. Intenta de nuevo.");
      console.error(e);
    } finally { setLoading(false); }
  };

  return (
    <div style={{minHeight:"100vh",background:"#070d1a",display:"flex",alignItems:"center",
      justifyContent:"center",padding:20,fontFamily:"'Sora',system-ui,sans-serif",color:"white"}}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&family=JetBrains+Mono:wght@400;700&display=swap');*{box-sizing:border-box;margin:0;padding:0}`}</style>
      <div style={{width:"100%",maxWidth:380,textAlign:"center"}}>
        <div style={{fontSize:52,marginBottom:16}}>💼</div>
        <div style={{fontSize:28,fontWeight:800,letterSpacing:-.5,marginBottom:8}}>InvertiWallet</div>
        <div style={{fontSize:14,color:"rgba(255,255,255,.4)",marginBottom:40}}>
          Gestiona el capital de tus identidades
        </div>
        <div style={{background:"rgba(255,255,255,.03)",border:"1px solid rgba(255,255,255,.08)",
          borderRadius:20,padding:28,textAlign:"left"}}>
          <div style={{fontSize:12,color:"rgba(255,255,255,.4)",marginBottom:8}}>Tu nombre o apodo</div>
          <input
            style={{background:"rgba(255,255,255,.06)",border:"1px solid rgba(255,255,255,.1)",
              borderRadius:10,color:"white",fontFamily:"inherit",fontSize:15,
              padding:"12px 16px",width:"100%",outline:"none",marginBottom:16}}
            placeholder="ej. manolo, carlos, probettor..."
            value={nombre}
            onChange={e=>setNombre(e.target.value)}
            onKeyDown={e=>e.key==="Enter"&&entrar()}
            autoFocus
          />
          {error && <div style={{fontSize:12,color:"#ef4444",marginBottom:12}}>{error}</div>}
          <button onClick={entrar} disabled={loading||!nombre.trim()}
            style={{width:"100%",padding:"13px 0",background:"linear-gradient(135deg,#6366f1,#8b5cf6)",
              color:"white",border:"none",borderRadius:12,fontSize:15,fontWeight:700,
              cursor:"pointer",opacity:nombre.trim()?1:.5,fontFamily:"inherit"}}>
            {loading?"Entrando...":"Entrar →"}
          </button>
          <div style={{fontSize:11,color:"rgba(255,255,255,.25)",marginTop:14,textAlign:"center"}}>
            Si ya entraste antes con este nombre, recuperas tus datos
          </div>
        </div>
      </div>
    </div>
  );
}

// ── APP ────────────────────────────────────────────────────────
export default function InvertiWallet(){
  const [usuario,     setUsuario]     = useState(null);
  const [identidades, setIdentidades] = useState([]);
  const [pid,         setPid]         = useState(null);
  const [modal,       setModal]       = useState(null);
  const [form,        setForm]        = useState({});
  const [loading,     setLoading]     = useState(false);

  useEffect(()=>{
    const saved = localStorage.getItem("iw_usuario");
    if(saved){
      const u = JSON.parse(saved);
      setUsuario(u);
      cargar(u.id);
    }
  },[]);

  const cargar = async (uid) => {
    const { data: ids } = await supabase
      .from("identidades").select("*, cuentas(*), movimientos(*)")
      .eq("usuario_id", uid)
      .order("created_at", { ascending: true });

    // ordenar movimientos desc dentro de cada identidad
    const result = (ids||[]).map(p=>({
      ...p,
      movimientos: (p.movimientos||[]).sort((a,b)=>new Date(b.created_at)-new Date(a.created_at))
    }));
    setIdentidades(result);
  };

  const onLogin = (u) => { setUsuario(u); cargar(u.id); };
  const salir   = () => { localStorage.removeItem("iw_usuario"); setUsuario(null); setIdentidades([]); setPid(null); };

  if(!usuario) return <Login onLogin={onLogin}/>;

  const perfil      = identidades.find(p=>p.id===pid);
  const balTotal    = p => (p.cuentas||[]).reduce((a,c)=>a+c.balance,0);
  const globalTotal = identidades.reduce((a,p)=>a+balTotal(p),0);
  const setF        = (k,v)=>setForm(f=>({...f,[k]:v}));
  const closeModal  = ()=>{setModal(null);setForm({});};

  const cuentasDestino = form.tDestinoId
    ? (identidades.find(p=>p.id===parseInt(form.tDestinoId))?.cuentas||[])
    : [];

  // ── Crear identidad ──
  const crearIdentidad = async () => {
    if(!form.iNombre||!usuario) return;
    setLoading(true);
    const { error } = await supabase.from("identidades").insert({
      usuario_id: usuario.id,
      nombre: form.iNombre.trim(),
      avatar: (form.iAvatar||form.iNombre.slice(0,2)).toUpperCase(),
      color: form.iColor||"#6366f1",
    });
    if(!error){ await cargar(usuario.id); closeModal(); }
    setLoading(false);
  };

  // ── Agregar cuenta ──
  const agregarCuenta = async () => {
    if(!form.cNombre||!form.cTipo||!pid) return;
    setLoading(true);
    const { error } = await supabase.from("cuentas").insert({
      identidad_id: pid,
      tipo: form.cTipo,
      nombre: form.cNombre,
      logo: form.cTipo==="banco"?"🏦":"🎯",
      color: form.cTipo==="banco"?"#0ea5e9":"#f59e0b",
      balance: parseFloat(form.cBalance)||0,
    });
    if(!error){ await cargar(usuario.id); closeModal(); }
    setLoading(false);
  };

  // ── Registrar movimiento (depósito o retiro) ──
 // ── Registrar movimiento ──
const guardarMov = async () => {
  const {tipoMov,origen,destino,monto,detalle} = form;
  const esGanPerda = tipoMov==="ganancia"||tipoMov==="perdida";
  if(!tipoMov||!origen||!monto||!pid) return;
  if(!esGanPerda&&!destino) return;
  setLoading(true);
  const m        = parseFloat(monto);
  const tid      = `T${Date.now()}`;
  const esRetiro = tipoMov==="retiro";
  const delta    = tipoMov==="ganancia" ? m : -m;

  if(esGanPerda){
    await supabase.from("movimientos").insert([{
      identidad_id: pid,
      tipo: tipoMov,
      cuenta_nombre: origen,
      monto: delta,
      description: detalle||(tipoMov==="ganancia"?`Ganancia en ${origen}`:`Pérdida en ${origen}`),
      transfer_id: "",
      ext_nombre: ""
    }]);
    const cuenta = perfil.cuentas.find(c=>c.nombre===origen);
    if(cuenta) await supabase.from("cuentas").update({balance: cuenta.balance + delta}).eq("id", cuenta.id);
  } else {
    await supabase.from("movimientos").insert([
      { identidad_id:pid, tipo:tipoMov, cuenta_nombre:origen, monto:-m,
        description: detalle||(esRetiro?`Retiro a ${destino}`:`Depósito a ${destino}`),
        transfer_id:tid, ext_nombre:"" },
      { identidad_id:pid, tipo:"ingreso", cuenta_nombre:destino, monto:m,
        description: detalle||`Ingreso desde ${origen}`,
        transfer_id:tid, ext_nombre:"" },
    ]);
    const cuentaOrigen  = perfil.cuentas.find(c=>c.nombre===origen);
    const cuentaDestino = perfil.cuentas.find(c=>c.nombre===destino);
    if(cuentaOrigen)  await supabase.from("cuentas").update({balance: cuentaOrigen.balance - m}).eq("id", cuentaOrigen.id);
    if(cuentaDestino) await supabase.from("cuentas").update({balance: cuentaDestino.balance + m}).eq("id", cuentaDestino.id);
  }

  await cargar(usuario.id);
  closeModal();
  setLoading(false);
};

  // ── Transferencia entre identidades ──
  const guardarTransf = async () => {
    const {tOrigen,tDestinoId,tDestino,tMonto,tDetalle} = form;
    if(!tOrigen||!tDestinoId||!tDestino||!tMonto||!pid) return;
    setLoading(true);
    const m   = parseFloat(tMonto);
    const tid = `TR${Date.now()}`;
    const destP = identidades.find(p=>p.id===parseInt(tDestinoId));
    if(!destP){ setLoading(false); return; }

    await supabase.from("movimientos").insert([
      { identidad_id:pid, tipo:"transferencia", cuenta_nombre:tOrigen, monto:-m,
        description: tDetalle||`→ ${destP.nombre} / ${tDestino}`,
        transfer_id:tid, ext_nombre:destP.nombre },
      { identidad_id:parseInt(tDestinoId), tipo:"transferencia", cuenta_nombre:tDestino, monto:m,
        description: tDetalle||`← ${perfil.nombre} / ${tOrigen}`,
        transfer_id:tid, ext_nombre:perfil.nombre },
    ]);

    const cOrigen  = perfil.cuentas.find(c=>c.nombre===tOrigen);
    const cDestino = destP.cuentas.find(c=>c.nombre===tDestino);
    if(cOrigen)  await supabase.from("cuentas").update({balance: cOrigen.balance - m}).eq("id", cOrigen.id);
    if(cDestino) await supabase.from("cuentas").update({balance: cDestino.balance + m}).eq("id", cDestino.id);

    await cargar(usuario.id);
    closeModal();
    setLoading(false);
  };

  const inp = {background:"rgba(255,255,255,.06)",border:"1px solid rgba(255,255,255,.1)",
    borderRadius:10,color:"white",fontFamily:"inherit",fontSize:14,padding:"10px 14px",
    width:"100%",outline:"none",boxSizing:"border-box"};
  const lbl = {fontSize:11,color:"rgba(255,255,255,.4)",marginBottom:6,display:"block"};

  return (
    <div style={{minHeight:"100vh",background:"#070d1a",
      fontFamily:"'Sora',system-ui,sans-serif",color:"white",padding:"20px 16px"}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;700&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        ::-webkit-scrollbar{width:3px}::-webkit-scrollbar-thumb{background:rgba(255,255,255,.08);border-radius:2px}
        .card{background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);border-radius:20px}
        .card-h{transition:all .18s;cursor:pointer}
        .card-h:hover{border-color:rgba(255,255,255,.18)!important;transform:translateY(-2px);background:rgba(255,255,255,.05)!important}
        .btn{border:none;cursor:pointer;font-family:inherit;font-weight:700;border-radius:12px;transition:all .18s}
        .btn:hover{transform:translateY(-1px);filter:brightness(1.12)}
        select option{background:#0f1929}
        @keyframes fi{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
        .fi{animation:fi .3s ease-out}
      `}</style>

      {/* ══ HOME ══════════════════════════════════════════════ */}
      {!pid && (
        <div className="fi">
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:28}}>
            <div>
              <div style={{fontSize:10,color:"rgba(255,255,255,.28)",letterSpacing:3,textTransform:"uppercase"}}>
                InvertiWallet · {usuario.nombre}
              </div>
              <div style={{fontSize:26,fontWeight:800,letterSpacing:-.5,marginTop:3}}>💼 Identidades</div>
            </div>
            <div style={{display:"flex",gap:8}}>
              <button className="btn" onClick={()=>setModal("addidentidad")}
                style={{background:"linear-gradient(135deg,#6366f1,#8b5cf6)",color:"white",padding:"10px 16px",fontSize:13}}>
                + Nueva
              </button>
              <button className="btn" onClick={salir}
                style={{background:"rgba(255,255,255,.07)",color:"rgba(255,255,255,.5)",padding:"10px 14px",fontSize:12}}>
                Salir
              </button>
            </div>
          </div>

          <div className="card" style={{padding:22,marginBottom:22,
            background:"linear-gradient(135deg,rgba(99,102,241,.1),rgba(139,92,246,.05))",
            border:"1px solid rgba(99,102,241,.18)"}}>
            <div style={{fontSize:10,color:"rgba(255,255,255,.38)",letterSpacing:1.5,textTransform:"uppercase",marginBottom:8}}>
              Capital total consolidado
            </div>
            <div style={{fontSize:42,fontWeight:800,fontFamily:"'JetBrains Mono',monospace",letterSpacing:-1}}>
              S/ {fmt(globalTotal)}
            </div>
            <div style={{display:"flex",gap:20,marginTop:10}}>
              <span style={{fontSize:12,color:"rgba(255,255,255,.35)"}}>{identidades.length} identidades</span>
              <span style={{fontSize:12,color:"rgba(255,255,255,.35)"}}>
                {identidades.reduce((a,p)=>a+(p.cuentas||[]).filter(c=>c.tipo==="casa").length,0)} casas
              </span>
              <span style={{fontSize:12,color:"rgba(255,255,255,.35)"}}>
                {identidades.reduce((a,p)=>a+(p.cuentas||[]).filter(c=>c.tipo==="banco").length,0)} bancos
              </span>
            </div>
          </div>

          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            {identidades.map(p=>(
              <div key={p.id} className="card card-h" onClick={()=>setPid(p.id)}
                style={{padding:"18px 20px",display:"flex",alignItems:"center",
                  justifyContent:"space-between",borderLeft:`4px solid ${p.color}`}}>
                <div style={{display:"flex",alignItems:"center",gap:14}}>
                  <div style={{width:50,height:50,borderRadius:15,
                    background:`linear-gradient(135deg,${p.color}30,${p.color}10)`,
                    border:`1px solid ${p.color}40`,
                    display:"flex",alignItems:"center",justifyContent:"center",
                    fontSize:15,fontWeight:800,color:p.color}}>
                    {p.avatar}
                  </div>
                  <div>
                    <div style={{fontSize:17,fontWeight:700,marginBottom:4}}>{p.nombre}</div>
                    <div style={{display:"flex",gap:14}}>
                      <span style={{fontSize:11,color:"rgba(255,255,255,.35)"}}>
                        🎯 {(p.cuentas||[]).filter(c=>c.tipo==="casa").length} casas
                      </span>
                      <span style={{fontSize:11,color:"rgba(255,255,255,.35)"}}>
                        🏦 {(p.cuentas||[]).filter(c=>c.tipo==="banco").length} bancos
                      </span>
                      <span style={{fontSize:11,color:"rgba(255,255,255,.35)"}}>
                        {(p.movimientos||[]).length} movs
                      </span>
                    </div>
                  </div>
                </div>
                <div style={{fontSize:22,fontWeight:800,fontFamily:"'JetBrains Mono',monospace"}}>
                  S/ {balTotal(p).toLocaleString()}
                </div>
              </div>
            ))}
            {identidades.length===0&&(
              <div className="card" style={{padding:48,textAlign:"center",color:"rgba(255,255,255,.25)"}}>
                <div style={{fontSize:32,marginBottom:12}}>💼</div>
                <div style={{fontSize:14}}>No tienes identidades aún</div>
                <div style={{fontSize:12,marginTop:8}}>Crea tu primera identidad para empezar</div>
              </div>
            )}
            <div className="card card-h" onClick={()=>setModal("addidentidad")}
              style={{padding:"18px 20px",display:"flex",alignItems:"center",gap:14,
                border:"1px dashed rgba(255,255,255,.1)"}}>
              <div style={{width:50,height:50,borderRadius:15,background:"rgba(255,255,255,.03)",
                display:"flex",alignItems:"center",justifyContent:"center",
                fontSize:22,color:"rgba(255,255,255,.2)"}}>+</div>
              <div style={{fontSize:14,color:"rgba(255,255,255,.25)"}}>Agregar identidad</div>
            </div>
          </div>
        </div>
      )}

      {/* ══ PERFIL ════════════════════════════════════════════ */}
      {pid && perfil && (
        <div className="fi">
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:22}}>
            <div style={{display:"flex",alignItems:"center",gap:12}}>
              <button className="btn" onClick={()=>setPid(null)}
                style={{background:"rgba(255,255,255,.07)",color:"white",padding:"8px 14px",fontSize:13}}>
                ← Volver
              </button>
              <div>
                <div style={{fontSize:10,color:"rgba(255,255,255,.3)",letterSpacing:2,textTransform:"uppercase"}}>Identidad</div>
                <div style={{fontSize:19,fontWeight:800}}>{perfil.nombre}</div>
              </div>
            </div>
            <div style={{display:"flex",gap:8,flexWrap:"wrap",justifyContent:"flex-end"}}>
              <button className="btn" onClick={()=>setModal("transf")}
                style={{background:"rgba(16,185,129,.12)",color:"#10b981",
                  border:"1px solid rgba(16,185,129,.25)",padding:"9px 14px",fontSize:12}}>
                ⇄ Transferir
              </button>
              <button className="btn" onClick={()=>setModal("mov")}
                style={{background:"linear-gradient(135deg,#6366f1,#8b5cf6)",color:"white",padding:"9px 16px",fontSize:12}}>
                + Movimiento
              </button>
            </div>
          </div>

          <div className="card" style={{padding:22,marginBottom:18,
            background:`linear-gradient(135deg,${perfil.color}10,${perfil.color}04)`,
            border:`1px solid ${perfil.color}25`}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
              <div>
                <div style={{fontSize:10,color:"rgba(255,255,255,.38)",textTransform:"uppercase",letterSpacing:1.5,marginBottom:8}}>Balance total</div>
                <div style={{fontSize:38,fontWeight:800,fontFamily:"'JetBrains Mono',monospace",color:perfil.color,letterSpacing:-1}}>
                  S/ {fmt(balTotal(perfil))}
                </div>
                <div style={{display:"flex",gap:22,marginTop:12}}>
                  <div>
                    <div style={{fontSize:10,color:"rgba(255,255,255,.35)"}}>En casas</div>
                    <div style={{fontSize:15,fontWeight:700,color:"#f59e0b",fontFamily:"'JetBrains Mono',monospace"}}>
                      S/{(perfil.cuentas||[]).filter(c=>c.tipo==="casa").reduce((a,c)=>a+c.balance,0).toLocaleString()}
                    </div>
                  </div>
                  <div>
                    <div style={{fontSize:10,color:"rgba(255,255,255,.35)"}}>En bancos</div>
                    <div style={{fontSize:15,fontWeight:700,color:"#3b82f6",fontFamily:"'JetBrains Mono',monospace"}}>
                      S/{(perfil.cuentas||[]).filter(c=>c.tipo==="banco").reduce((a,c)=>a+c.balance,0).toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>
              <div style={{fontSize:42,opacity:.5}}>{perfil.avatar}</div>
            </div>
          </div>

          {/* Casas */}
          <div style={{fontSize:10,color:"rgba(255,255,255,.3)",letterSpacing:2,textTransform:"uppercase",marginBottom:10}}>Casas de Apuesta</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(148px,1fr))",gap:10,marginBottom:18}}>
            {(perfil.cuentas||[]).filter(c=>c.tipo==="casa").map(c=>(
              <div key={c.id} className="card" style={{padding:16,borderLeft:`3px solid ${c.color}`}}>
                <div style={{fontSize:26,marginBottom:8}}>{c.logo}</div>
                <div style={{fontSize:13,fontWeight:600,marginBottom:5}}>{c.nombre}</div>
                <div style={{fontSize:19,fontWeight:800,fontFamily:"'JetBrains Mono',monospace",color:c.color}}>
                  S/{c.balance.toLocaleString()}
                </div>
              </div>
            ))}
            <div className="card card-h" onClick={()=>{setF("cTipo","casa");setModal("addcuenta");}}
              style={{padding:16,display:"flex",flexDirection:"column",alignItems:"center",
                justifyContent:"center",gap:6,border:"1px dashed rgba(255,255,255,.1)",minHeight:96}}>
              <div style={{fontSize:22,color:"rgba(255,255,255,.2)"}}>+</div>
              <div style={{fontSize:11,color:"rgba(255,255,255,.2)"}}>Agregar casa</div>
            </div>
          </div>

          {/* Bancos */}
          <div style={{fontSize:10,color:"rgba(255,255,255,.3)",letterSpacing:2,textTransform:"uppercase",marginBottom:10}}>Cuentas Bancarias</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(148px,1fr))",gap:10,marginBottom:18}}>
            {(perfil.cuentas||[]).filter(c=>c.tipo==="banco").map(c=>(
              <div key={c.id} className="card" style={{padding:16,borderLeft:`3px solid ${c.color}`}}>
                <div style={{fontSize:26,marginBottom:8}}>{c.logo}</div>
                <div style={{fontSize:13,fontWeight:600,marginBottom:5}}>{c.nombre}</div>
                <div style={{fontSize:19,fontWeight:800,fontFamily:"'JetBrains Mono',monospace",color:c.color}}>
                  S/{c.balance.toLocaleString()}
                </div>
              </div>
            ))}
            <div className="card card-h" onClick={()=>{setF("cTipo","banco");setModal("addcuenta");}}
              style={{padding:16,display:"flex",flexDirection:"column",alignItems:"center",
                justifyContent:"center",gap:6,border:"1px dashed rgba(255,255,255,.1)",minHeight:96}}>
              <div style={{fontSize:22,color:"rgba(255,255,255,.2)"}}>+</div>
              <div style={{fontSize:11,color:"rgba(255,255,255,.2)"}}>Agregar banco</div>
            </div>
          </div>

          {/* Historial */}
          <div style={{fontSize:10,color:"rgba(255,255,255,.3)",letterSpacing:2,textTransform:"uppercase",marginBottom:10}}>Historial</div>
          <div className="card" style={{padding:"4px 0"}}>
            {(perfil.movimientos||[]).length===0?(
              <div style={{padding:48,textAlign:"center",color:"rgba(255,255,255,.2)",fontSize:14}}>Sin movimientos aún</div>
            ):(perfil.movimientos||[]).map((m,i)=>{
              const cfg = TIPO_CFG[m.tipo]||TIPO_CFG.deposito;
              return (
                <div key={m.id} style={{display:"flex",alignItems:"center",justifyContent:"space-between",
                  padding:"13px 18px",
                  borderBottom:i<perfil.movimientos.length-1?"1px solid rgba(255,255,255,.05)":"none"}}>
                  <div style={{display:"flex",alignItems:"center",gap:13}}>
                    <div style={{width:40,height:40,borderRadius:11,background:cfg.bg,
                      display:"flex",alignItems:"center",justifyContent:"center",
                      fontSize:17,color:cfg.color,fontWeight:700}}>{cfg.icon}</div>
                    <div>
                      <div style={{fontSize:13,fontWeight:600,marginBottom:3}}>{m.description}</div>
                      <div style={{display:"flex",gap:10,alignItems:"center"}}>
                        <span style={{fontSize:11,color:"rgba(255,255,255,.32)"}}>
                          {m.cuenta_nombre} · {new Date(m.created_at).toLocaleDateString("es-PE")}
                        </span>
                        {m.transfer_id&&(
                          <span style={{fontSize:10,color:"#42a5f5",background:"rgba(66,165,245,.1)",
                            padding:"1px 7px",borderRadius:5}}>⇄ vinculado</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div style={{fontFamily:"'JetBrains Mono',monospace",fontWeight:800,fontSize:15,
                    color:m.monto>=0?"#10b981":"#ef4444"}}>
                    {m.monto>=0?"+":"−"}S/{fmt(m.monto)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ══ MODAL MOVIMIENTO ══════════════════════════════════ */}
      {modal==="mov"&&perfil&&(
        <Modal title="+ Registrar Movimiento" onClose={closeModal}>
          <div style={{marginBottom:16}}>
            <label style={lbl}>Tipo</label>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
              {[
                ["deposito","↑ Depósito","banco → casa","rgba(16,185,129,.2)","#6ee7b7","rgba(16,185,129,.4)"],
                ["retiro",  "↓ Retiro",  "casa → banco","rgba(239,68,68,.2)", "#fca5a5","rgba(239,68,68,.4)"],
                ["ganancia","★ Ganancia","en casa",      "rgba(245,158,11,.2)","#fcd34d","rgba(245,158,11,.4)"],
                ["perdida", "✕ Pérdida", "en casa",      "rgba(239,68,68,.15)","#f87171","rgba(239,68,68,.3)"],
              ].map(([k,l,sub,bg,color,border])=>(
                <button key={k} className="btn" onClick={()=>setF("tipoMov",k)}
                  style={{padding:"10px 0",fontSize:13,
                    background:form.tipoMov===k?bg:"rgba(255,255,255,.05)",
                    color:form.tipoMov===k?color:"rgba(255,255,255,.45)",
                    border:form.tipoMov===k?`1px solid ${border}`:"1px solid rgba(255,255,255,.08)"}}>
                  <div>{l}</div><div style={{fontSize:10,opacity:.7,marginTop:2}}>{sub}</div>
                </button>
              ))}
            </div>
          </div>
          <div style={{marginBottom:14}}>
            <label style={lbl}>
              {form.tipoMov==="retiro"?"Casa origen":
               form.tipoMov==="ganancia"||form.tipoMov==="perdida"?"Casa":
               "Banco origen"}
            </label>
            <select style={inp} value={form.origen||""} onChange={e=>setF("origen",e.target.value)}>
              <option value="">Seleccionar</option>
              {(perfil.cuentas||[])
                .filter(c=>form.tipoMov==="deposito"?c.tipo==="banco":c.tipo==="casa")
                .map(c=>(
                  <option key={c.id} value={c.nombre}>{c.nombre} — S/{c.balance}</option>
                ))}
            </select>
          </div>
          {(form.tipoMov==="deposito"||form.tipoMov==="retiro")&&(
          <div style={{marginBottom:14}}>
            <label style={{...lbl,color:"#42a5f5"}}>⇄ {form.tipoMov==="retiro"?"Banco destino":"Casa destino"}</label>
            <select style={inp} value={form.destino||""} onChange={e=>setF("destino",e.target.value)}>
              <option value="">Seleccionar</option>
              {(perfil.cuentas||[]).filter(c=>form.tipoMov==="retiro"?c.tipo==="banco":c.tipo==="casa").map(c=>(
                <option key={c.id} value={c.nombre}>{c.nombre} — S/{c.balance}</option>
              ))}
            </select>
          </div>
          )}
          <div style={{marginBottom:14}}>
            <label style={lbl}>Monto (S/)</label>
            <input style={inp} type="number" placeholder="0.00" value={form.monto||""} onChange={e=>setF("monto",e.target.value)}/>
          </div>
          <div style={{marginBottom:16}}>
            <label style={lbl}>Detalle (opcional)</label>
            <input style={inp} placeholder="ej. Recarga para apuestas" value={form.detalle||""} onChange={e=>setF("detalle",e.target.value)}/>
          </div>
          {form.origen&&form.monto&&(
            <div style={{padding:"10px 14px",background:"rgba(99,102,241,.08)",border:"1px solid rgba(99,102,241,.2)",
              borderRadius:10,marginBottom:16,fontSize:12,color:"#a5b4fc"}}>
              {form.tipoMov==="ganancia"&&<span>{form.origen} <b style={{color:"#10b981"}}>+S/{form.monto}</b> ganancia</span>}
              {form.tipoMov==="perdida"&&<span>{form.origen} <b style={{color:"#ef4444"}}>−S/{form.monto}</b> pérdida</span>}
              {(form.tipoMov==="deposito"||form.tipoMov==="retiro")&&form.destino&&
                <span>{form.origen} <b>−S/{form.monto}</b> → {form.destino} <b>+S/{form.monto}</b></span>}
            </div>
          )}
          <div style={{display:"flex",gap:10}}>
            <button className="btn" onClick={closeModal}
              style={{flex:1,padding:12,background:"rgba(255,255,255,.07)",color:"rgba(255,255,255,.55)",fontSize:14}}>Cancelar</button>
            <button className="btn" onClick={guardarMov} disabled={loading}
              style={{flex:2,padding:12,background:"linear-gradient(135deg,#6366f1,#8b5cf6)",color:"white",fontSize:14}}>
              {loading?"Guardando...":"Registrar"}
            </button>
          </div>
        </Modal>
      )}

      {/* ══ MODAL TRANSFERENCIA ═══════════════════════════════ */}
      {modal==="transf"&&perfil&&(
        <Modal title="⇄ Transferir entre identidades" onClose={closeModal}>
          <div style={{padding:"11px 14px",background:"rgba(16,185,129,.07)",
            border:"1px solid rgba(16,185,129,.2)",borderRadius:11,marginBottom:18,
            fontSize:12,color:"#6ee7b7",lineHeight:1.7}}>
            Mueve fondos de <b>{perfil.nombre}</b> a otra identidad.<br/>
            Ambas cuentas se actualizan en un solo registro.
          </div>
          <div style={{marginBottom:14}}>
            <label style={lbl}>Cuenta origen — {perfil.nombre}</label>
            <select style={inp} value={form.tOrigen||""} onChange={e=>setF("tOrigen",e.target.value)}>
              <option value="">Seleccionar</option>
              {(perfil.cuentas||[]).map(c=><option key={c.id} value={c.nombre}>{c.nombre} — S/{c.balance}</option>)}
            </select>
          </div>
          <div style={{textAlign:"center",fontSize:20,color:"#10b981",marginBottom:14}}>⇄</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:14}}>
            <div>
              <label style={lbl}>Identidad destino</label>
              <select style={inp} value={form.tDestinoId||""} onChange={e=>{setF("tDestinoId",e.target.value);setF("tDestino","");}}>
                <option value="">Seleccionar</option>
                {identidades.filter(p=>p.id!==pid).map(p=><option key={p.id} value={p.id}>{p.nombre}</option>)}
              </select>
            </div>
            <div>
              <label style={lbl}>Cuenta destino</label>
              <select style={inp} value={form.tDestino||""} onChange={e=>setF("tDestino",e.target.value)} disabled={!form.tDestinoId}>
                <option value="">Seleccionar</option>
                {cuentasDestino.map(c=><option key={c.id} value={c.nombre}>{c.nombre} — S/{c.balance}</option>)}
              </select>
            </div>
          </div>
          <div style={{marginBottom:14}}>
            <label style={lbl}>Monto (S/)</label>
            <input style={inp} type="number" placeholder="0.00" value={form.tMonto||""} onChange={e=>setF("tMonto",e.target.value)}/>
          </div>
          <div style={{marginBottom:14}}>
            <label style={lbl}>Detalle (opcional)</label>
            <input style={inp} placeholder="ej. Capital para la semana" value={form.tDetalle||""} onChange={e=>setF("tDetalle",e.target.value)}/>
          </div>
          {form.tOrigen&&form.tDestino&&form.tMonto&&(
            <div style={{padding:"10px 14px",background:"rgba(16,185,129,.07)",border:"1px solid rgba(16,185,129,.2)",
              borderRadius:10,marginBottom:14,fontSize:12,color:"#6ee7b7"}}>
              <b>{perfil.nombre}</b>/{form.tOrigen} <b style={{color:"#ef4444"}}>−S/{form.tMonto}</b>
              {" → "}
              <b>{identidades.find(p=>p.id===parseInt(form.tDestinoId))?.nombre}</b>/{form.tDestino}{" "}
              <b style={{color:"#10b981"}}>+S/{form.tMonto}</b>
            </div>
          )}
          <div style={{display:"flex",gap:10}}>
            <button className="btn" onClick={closeModal}
              style={{flex:1,padding:12,background:"rgba(255,255,255,.07)",color:"rgba(255,255,255,.55)",fontSize:14}}>Cancelar</button>
            <button className="btn" onClick={guardarTransf} disabled={loading}
              style={{flex:2,padding:12,background:"linear-gradient(135deg,#10b981,#059669)",color:"white",fontSize:14}}>
              {loading?"Transfiriendo...":"⇄ Transferir"}
            </button>
          </div>
        </Modal>
      )}

      {/* ══ MODAL AGREGAR CUENTA ══════════════════════════════ */}
      {modal==="addcuenta"&&perfil&&(
        <Modal title={`+ Agregar ${form.cTipo==="casa"?"Casa":"Banco"}`} onClose={closeModal}>
          <div style={{marginBottom:14}}>
            <label style={lbl}>Tipo</label>
            <div style={{display:"flex",gap:8}}>
              {[["casa","🎯 Casa"],["banco","🏦 Banco"]].map(([k,l])=>(
                <button key={k} className="btn" onClick={()=>setF("cTipo",k)}
                  style={{flex:1,padding:"9px 0",fontSize:13,
                    background:form.cTipo===k?"rgba(99,102,241,.2)":"rgba(255,255,255,.05)",
                    color:form.cTipo===k?"#a5b4fc":"rgba(255,255,255,.4)",
                    border:form.cTipo===k?"1px solid rgba(99,102,241,.35)":"1px solid rgba(255,255,255,.08)"}}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div style={{marginBottom:14}}>
            <label style={lbl}>Nombre</label>
            <select style={inp} value={form.cNombre||""} onChange={e=>setF("cNombre",e.target.value)}>
              <option value="">Seleccionar</option>
              {(form.cTipo==="banco"?BANCOS_LIST:CASAS_LIST).map(n=><option key={n}>{n}</option>)}
            </select>
          </div>
          <div style={{marginBottom:18}}>
            <label style={lbl}>Balance inicial (S/)</label>
            <input style={inp} type="number" placeholder="0.00" value={form.cBalance||""} onChange={e=>setF("cBalance",e.target.value)}/>
          </div>
          <div style={{display:"flex",gap:10}}>
            <button className="btn" onClick={closeModal}
              style={{flex:1,padding:12,background:"rgba(255,255,255,.07)",color:"rgba(255,255,255,.55)",fontSize:14}}>Cancelar</button>
            <button className="btn" onClick={agregarCuenta} disabled={loading}
              style={{flex:2,padding:12,background:"linear-gradient(135deg,#6366f1,#8b5cf6)",color:"white",fontSize:14}}>
              {loading?"Agregando...":"Agregar"}
            </button>
          </div>
        </Modal>
      )}

      {/* ══ MODAL NUEVA IDENTIDAD ═════════════════════════════ */}
      {modal==="addidentidad"&&(
        <Modal title="👤 Nueva Identidad" onClose={closeModal}>
          <div style={{marginBottom:14}}>
            <label style={lbl}>Nombre</label>
            <input style={inp} placeholder="ej. Luis, Manolo, Anastacio..." value={form.iNombre||""} onChange={e=>setF("iNombre",e.target.value)}/>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:18}}>
            <div>
              <label style={lbl}>Iniciales (2 letras)</label>
              <input style={inp} placeholder="LU" maxLength={2} value={form.iAvatar||""} onChange={e=>setF("iAvatar",e.target.value.toUpperCase())}/>
            </div>
            <div>
              <label style={lbl}>Color</label>
              <input style={{...inp,height:44,padding:"4px 10px",cursor:"pointer"}} type="color" value={form.iColor||"#6366f1"} onChange={e=>setF("iColor",e.target.value)}/>
            </div>
          </div>
          <div style={{display:"flex",gap:10}}>
            <button className="btn" onClick={closeModal}
              style={{flex:1,padding:12,background:"rgba(255,255,255,.07)",color:"rgba(255,255,255,.55)",fontSize:14}}>Cancelar</button>
            <button className="btn" onClick={crearIdentidad} disabled={loading}
              style={{flex:2,padding:12,background:"linear-gradient(135deg,#6366f1,#8b5cf6)",color:"white",fontSize:14}}>
              {loading?"Creando...":"Crear identidad"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}