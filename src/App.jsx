import React, { useState, useEffect, useRef } from "react";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

// ── STORAGE ──────────────────────────────────────────────────────────────────
const KEY = "asesor_v8";
async function loadDB() { try { const r = await window.storage.get(KEY); return r ? JSON.parse(r.value) : null; } catch { return null; } }
async function saveDB(d) { try { await window.storage.set(KEY, JSON.stringify(d)); } catch { } }

// ── CONSTANTS ─────────────────────────────────────────────────────────────────
const CAT_G = ["Alimentación","Transporte","Vivienda","Salud","Educación","Entretenimiento","Ropa","Servicios","Mascotas","Aseo personal","Aseo hogar","Otros"];
const CAT_I = ["1ra Quincena (días 13-14)","2da Quincena (días 27-29)","Trabajo extra","Venta de producto","Freelance","Inversión","Otros ingresos"];
const CAT_C = {"Alimentación":"#e74c4c","Transporte":"#f39c12","Vivienda":"#3498db","Salud":"#27ae60","Educación":"#9b59b6","Entretenimiento":"#e91e63","Ropa":"#ff5722","Servicios":"#00bcd4","Mascotas":"#8bc34a","Aseo personal":"#ffc107","Aseo hogar":"#795548","Otros":"#607d8b"};
const fmt = n => `$${Number(n||0).toLocaleString("es-PA", {minimumFractionDigits:2, maximumFractionDigits:2})}`;
const fmtD = d => d ? new Date(d+"T12:00:00").toLocaleDateString("es-PA", {day:"2-digit",month:"short",year:"numeric"}) : "—";
const today = () => new Date().toISOString().slice(0,10);
const mKey = d => (d||today()).slice(0,7);
const uid = () => Math.random().toString(36).slice(2,10);
const calcVenc15 = from => { const d = new Date(from+"T12:00:00"); d.setDate(d.getDate()+15); return d.toISOString().slice(0,10); };

const DUR_EST = {
  "Pasta dental":{dias:60,u:"tubos"}, "Cepillo de dientes":{dias:90,u:"unidades"},
  "Jabón":{dias:30,u:"unidades"}, "Shampoo":{dias:45,u:"unidades"},
  "Desodorante":{dias:60,u:"unidades"}, "Papel higiénico":{dias:30,u:"paquetes"},
  "Cloro":{dias:30,u:"litros"}, "Detergente":{dias:45,u:"kg"},
  "Enjuague bucal":{dias:45,u:"unidades"}, "Jabón de platos":{dias:30,u:"unidades"},
  "Suavizante":{dias:45,u:"litros"}, "Comida de perros":{dias:18,u:"kg"},
  "Comida de gatos":{dias:30,u:"kg"}, "Crema corporal":{dias:60,u:"unidades"},
};
const TAMS = {Pequeño:0.6, Mediano:1, Grande:1.5, "Extra grande":2};

const TARJETAS_BASE = [
  {id:"t1",nombre:"T1 – Visa BAC",consumo:0,limite:0,diaCorte:15,diaPago:30,usoDesde:16,usoHasta:30,
   beneficios:{"Alimentación":5,"Transporte":5,"_default":1},
   nota:"Usar del 16 al 30. 5% supermercado/gasolinera. 1% resto."},
  {id:"t2",nombre:"T2 – Visa PriceSmart BAC",consumo:0,limite:0,diaCorte:28,diaPago:12,usoDesde:28,usoHasta:12,
   beneficios:{"PriceSmart membresía":10,"Alimentación (PriceSmart)":5,"Salud (PriceSmart)":6,"Mascotas":5,"Viajes BAC":3,"_default":1},
   nota:"Usar del 28 al 12. PriceSmart y backup si no aceptan Amex."},
  {id:"t3",nombre:"T3 – Amex BAC",consumo:0,limite:0,diaCorte:28,diaPago:12,usoDesde:28,usoHasta:12,
   beneficios:{"Alimentación":6,"Transporte":6,"Salud":6,"_default":1},
   nota:"Usar del 28 al 12. 6% supermercado/gasolinera/farmacia."},
];

const INIT = {transacciones:[],deudas:[],tarjetas:TARJETAS_BASE,gastosFijos:[],ahorros:[],bolsillo:[],inventario:[],biss:[],presupuestos:{},aiChat:[]};

// ── DESIGN TOKENS ─────────────────────────────────────────────────────────────
const T = {
  bg0: "#0d1117", bg1: "#161b22", bg2: "#21262d",
  border: "#30363d", borderLight: "#21262d",
  text: "#e6edf3", textSub: "#8b949e", textDim: "#484f58",
  green: "#3fb950", red: "#f85149", blue: "#58a6ff",
  yellow: "#e3b341", purple: "#a371f7", teal: "#0e7490",
  greenBg: "rgba(63,185,80,.12)", redBg: "rgba(248,81,73,.12)",
  blueBg: "rgba(88,166,255,.12)", yellowBg: "rgba(227,179,65,.12)",
};

// ── SHARED UI ─────────────────────────────────────────────────────────────────
// Simple input — uncontrolled so cursor never jumps
function Inp({placeholder, type="text", defaultValue="", onChange, autoFocus=false, style={}}) {
  return (
    <input
      type={type}
      defaultValue={defaultValue}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      autoFocus={autoFocus}
      style={{width:"100%", background:T.bg0, border:`0.5px solid ${T.border}`,
        borderRadius:8, padding:"10px 12px", color:T.text, fontSize:14,
        outline:"none", boxSizing:"border-box", ...style}}
    />
  );
}

function Sel({value, onChange, options}) {
  return (
    <select value={value} onChange={e => onChange(e.target.value)}
      style={{width:"100%", background:T.bg0, border:`0.5px solid ${T.border}`,
        borderRadius:8, padding:"10px 12px", color:T.text, fontSize:14, outline:"none"}}>
      {options.map(o => <option key={o.v != null ? o.v : o} value={o.v != null ? o.v : o}>{o.l != null ? o.l : o}</option>)}
    </select>
  );
}

function Fld({label, children}) {
  return (
    <div style={{marginBottom:13}}>
      <div style={{fontSize:11, color:T.textSub, marginBottom:6, letterSpacing:.8, textTransform:"uppercase"}}>{label}</div>
      {children}
    </div>
  );
}

function Btn({label, onClick, color=T.green, tc="#fff"}) {
  return (
    <button onClick={onClick}
      style={{width:"100%", background:color, border:"none", color:tc,
        padding:"11px", borderRadius:8, cursor:"pointer", fontSize:14,
        fontWeight:500, marginTop:6}}>
      {label}
    </button>
  );
}

function ToggleBtn({active, onClick, label, activeColor=T.blue, activeBg=T.blueBg}) {
  return (
    <button onClick={onClick}
      style={{flex:1, padding:"9px", borderRadius:8,
        border:`1.5px solid ${active ? activeColor : T.border}`,
        background: active ? activeBg : "transparent",
        color: active ? activeColor : T.textSub,
        cursor:"pointer", fontWeight: active ? 500 : 400, fontSize:13}}>
      {label}
    </button>
  );
}

function Card({children, style={}}) {
  return (
    <div style={{background:T.bg1, border:`0.5px solid ${T.borderLight}`,
      borderRadius:12, padding:"14px 15px", marginBottom:10, ...style}}>
      {children}
    </div>
  );
}

function Tag({text, color=T.blue, bg=T.blueBg}) {
  return <span style={{background:bg, color, borderRadius:10, padding:"2px 8px", fontSize:10, fontWeight:500}}>{text}</span>;
}

// ── MODAL WRAPPER (defined OUTSIDE App so it never remounts) ──────────────────
function ModalWrap({onClose, title, children}) {
  return (
    <div style={{position:"fixed", inset:0, background:"rgba(0,0,0,.8)", zIndex:300,
      display:"flex", alignItems:"flex-end", justifyContent:"center"}}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{background:T.bg1, border:`0.5px solid ${T.border}`,
        borderRadius:"16px 16px 0 0", padding:"18px 16px 36px",
        width:"100%", maxWidth:490, maxHeight:"88vh", overflowY:"auto"}}>
        <div style={{display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:18}}>
          <div style={{fontSize:15, fontWeight:500, color:T.text}}>{title}</div>
          <button onClick={onClose} style={{background:"none", border:"none",
            color:T.textSub, fontSize:20, cursor:"pointer", padding:"0 4px"}}>✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ── MODAL FORMS (each has its own local state — no cursor jump) ───────────────
function FormTx({tarjetas, onSave}) {
  const [tipo, setTipo] = useState("gasto");
  const [monto, setMonto] = useState("");
  const [categoria, setCategoria] = useState(CAT_G[0]);
  const [descripcion, setDescripcion] = useState("");
  const [fecha, setFecha] = useState(today());
  const [tarjeta, setTarjeta] = useState("");
  const [esMio, setEsMio] = useState(true);
  const [persona, setPersona] = useState("");
  const [montoAjeno, setMontoAjeno] = useState("");
  const [destino, setDestino] = useState("gasto");

  const submit = () => {
    const total = parseFloat(monto);
    if (!total || total <= 0) { alert("Ingresa un monto válido"); return; }
    const aj = !esMio ? (parseFloat(montoAjeno)||0) : 0;
    if (!esMio && !persona) { alert("¿Quién te debe?"); return; }
    onSave({tipo, monto:total, montoMio:total-aj, montoAjeno:aj, categoria, descripcion, fecha, tarjeta, esMio, persona, destino});
  };

  return (
    <div>
      <div style={{display:"flex", gap:8, marginBottom:14}}>
        <ToggleBtn active={tipo==="gasto"} onClick={()=>{setTipo("gasto");setCategoria(CAT_G[0]);}} label="💸 Gasto" activeColor="#f85149" activeBg={T.redBg}/>
        <ToggleBtn active={tipo==="ingreso"} onClick={()=>{setTipo("ingreso");setCategoria(CAT_I[0]);}} label="💵 Ingreso" activeColor={T.green} activeBg={T.greenBg}/>
      </div>
      <Fld label="Monto (USD)"><Inp placeholder="0.00" type="number" onChange={setMonto} autoFocus/></Fld>
      <Fld label="Categoría"><Sel value={categoria} onChange={setCategoria} options={tipo==="gasto" ? CAT_G : CAT_I}/></Fld>
      <Fld label="Descripción"><Inp placeholder="Ej: Supermercado Rey" onChange={setDescripcion}/></Fld>
      <Fld label="Fecha"><Inp type="date" defaultValue={fecha} onChange={setFecha}/></Fld>
      {tipo === "gasto" && (
        <Fld label="Tarjeta usada">
          <Sel value={tarjeta} onChange={setTarjeta} options={[{v:"",l:"Efectivo / Sin tarjeta"}, ...tarjetas.map(t=>({v:t.id,l:t.nombre}))]}/>
        </Fld>
      )}
      {tipo === "ingreso" && (
        <Fld label="¿A dónde va este ingreso?">
          <div style={{display:"flex", gap:6, flexWrap:"wrap"}}>
            {[{v:"gasto",l:"🧾 Ingresos"},{v:"ahorro",l:"🏦 A ahorro"},{v:"bolsillo",l:"👜 Al bolsillo"}].map(op => (
              <button key={op.v} onClick={()=>setDestino(op.v)}
                style={{padding:"7px 11px", borderRadius:8,
                  border:`1.5px solid ${destino===op.v ? T.blue : T.border}`,
                  background: destino===op.v ? T.blueBg : "transparent",
                  color: destino===op.v ? T.blue : T.textSub,
                  cursor:"pointer", fontSize:12, fontWeight: destino===op.v ? 500 : 400}}>
                {op.l}
              </button>
            ))}
          </div>
        </Fld>
      )}
      {tipo === "gasto" && (
        <Fld label="¿De quién es este gasto?">
          <div style={{display:"flex", gap:8, marginBottom: esMio ? 0 : 10}}>
            <ToggleBtn active={esMio} onClick={()=>setEsMio(true)} label="👤 Todo mío" activeColor={T.blue} activeBg={T.blueBg}/>
            <ToggleBtn active={!esMio} onClick={()=>setEsMio(false)} label="👥 Compartido" activeColor={T.yellow} activeBg={T.yellowBg}/>
          </div>
          {!esMio && (
            <div style={{marginTop:10, background:T.yellowBg, border:`0.5px solid ${T.yellow}40`, borderRadius:9, padding:12}}>
              <Fld label="¿Quién te debe?"><Inp placeholder="Ej: María, Mamá..." onChange={setPersona}/></Fld>
              <Fld label="¿Cuánto debe esa persona? (USD)"><Inp placeholder="0.00" type="number" onChange={setMontoAjeno}/></Fld>
              {monto && montoAjeno && (
                <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginTop:8}}>
                  <div style={{background:T.bg0, borderRadius:7, padding:"8px", textAlign:"center"}}>
                    <div style={{fontSize:10, color:T.textSub}}>Tu parte</div>
                    <div style={{fontSize:14, fontWeight:500, color:T.blue}}>{fmt(parseFloat(monto||0)-parseFloat(montoAjeno||0))}</div>
                  </div>
                  <div style={{background:T.bg0, borderRadius:7, padding:"8px", textAlign:"center"}}>
                    <div style={{fontSize:10, color:T.textSub}}>Debe {persona||"..."}</div>
                    <div style={{fontSize:14, fontWeight:500, color:T.yellow}}>{fmt(parseFloat(montoAjeno||0))}</div>
                  </div>
                </div>
              )}
            </div>
          )}
        </Fld>
      )}
      <Btn label="Guardar" onClick={submit}/>
    </div>
  );
}


// ── EDIT TRANSACTION FORM ─────────────────────────────────────────────────────
function FormEditTx({tx, tarjetas, onSave}) {
  const [tipo, setTipo] = useState(tx.tipo||"gasto");
  const [monto, setMonto] = useState(String(tx.monto||""));
  const [categoria, setCategoria] = useState(tx.categoria||CAT_G[0]);
  const [descripcion, setDescripcion] = useState(tx.descripcion||"");
  const [fecha, setFecha] = useState(tx.fecha||today());
  const [tarjeta, setTarjeta] = useState(tx.tarjeta||"");
  const [esMio, setEsMio] = useState(tx.esMio!==false);
  const [persona, setPersona] = useState(tx.persona||"");
  const [montoAjeno, setMontoAjeno] = useState(String(tx.montoAjeno||""));

  const submit = () => {
    const total = parseFloat(monto);
    if (!total || total <= 0) { alert("Ingresa un monto válido"); return; }
    const aj = !esMio ? (parseFloat(montoAjeno)||0) : 0;
    if (!esMio && !persona) { alert("¿Quién te debe?"); return; }
    onSave({...tx, tipo, monto:total, montoMio:total-aj, montoAjeno:aj, categoria, descripcion, fecha, tarjeta, esMio, persona});
  };

  return (
    <div>
      <div style={{display:"flex", gap:8, marginBottom:14}}>
        <ToggleBtn active={tipo==="gasto"} onClick={()=>{setTipo("gasto");setCategoria(CAT_G[0]);}} label="💸 Gasto" activeColor="#f85149" activeBg={T.redBg}/>
        <ToggleBtn active={tipo==="ingreso"} onClick={()=>{setTipo("ingreso");setCategoria(CAT_I[0]);}} label="💵 Ingreso" activeColor={T.green} activeBg={T.greenBg}/>
      </div>
      <Fld label="Monto (USD)"><Inp defaultValue={monto} placeholder="0.00" type="number" onChange={setMonto} autoFocus/></Fld>
      <Fld label="Categoría"><Sel value={categoria} onChange={setCategoria} options={tipo==="gasto" ? CAT_G : CAT_I}/></Fld>
      <Fld label="Descripción"><Inp defaultValue={descripcion} placeholder="Ej: Supermercado Rey" onChange={setDescripcion}/></Fld>
      <Fld label="Fecha"><Inp type="date" defaultValue={fecha} onChange={setFecha}/></Fld>
      {tipo==="gasto" && (
        <Fld label="Tarjeta usada">
          <Sel value={tarjeta} onChange={setTarjeta} options={[{v:"",l:"Efectivo / Sin tarjeta"}, ...tarjetas.map(t=>({v:t.id,l:t.nombre}))]}/>
        </Fld>
      )}
      {tipo==="gasto" && (
        <Fld label="¿De quién es este gasto?">
          <div style={{display:"flex", gap:8, marginBottom:esMio?0:10}}>
            <ToggleBtn active={esMio} onClick={()=>setEsMio(true)} label="👤 Todo mío" activeColor={T.blue} activeBg={T.blueBg}/>
            <ToggleBtn active={!esMio} onClick={()=>setEsMio(false)} label="👥 Compartido" activeColor={T.yellow} activeBg={T.yellowBg}/>
          </div>
          {!esMio && (
            <div style={{marginTop:10, background:T.yellowBg, border:`0.5px solid ${T.yellow}40`, borderRadius:9, padding:12}}>
              <Fld label="¿Quién te debe?"><Inp defaultValue={persona} placeholder="Ej: María..." onChange={setPersona}/></Fld>
              <Fld label="¿Cuánto debe? (USD)"><Inp defaultValue={montoAjeno} placeholder="0.00" type="number" onChange={setMontoAjeno}/></Fld>
            </div>
          )}
        </Fld>
      )}
      <Btn label="Guardar cambios" onClick={submit}/>
    </div>
  );
}


function FormDeuda({onSave}) {
  const [nombre, setNombre] = useState("");
  const [tipo, setTipo] = useState("banco");
  const [saldo, setSaldo] = useState("");
  const [tasa, setTasa] = useState("");
  const [cuota, setCuota] = useState("");
  const [cuotas, setCuotas] = useState("");
  const [fechaAcuerdo, setFechaAcuerdo] = useState("");
  const [comision, setComision] = useState("");

  const submit = () => {
    if (!nombre || !saldo) { alert("Nombre y saldo son requeridos"); return; }
    onSave({nombre, tipo, saldo:parseFloat(saldo)||0, tasa:parseFloat(tasa)||0,
      cuotaMensual:parseFloat(cuota)||0, cuotasRestantes:parseInt(cuotas)||0,
      fechaAcuerdo, comision15:parseFloat(comision)||0, pagos:[]});
  };

  return (
    <div>
      <Fld label="Nombre / Institución"><Inp placeholder="Ej: Banco General, Pedro..." onChange={setNombre} autoFocus/></Fld>
      <Fld label="Tipo de deuda">
        <Sel value={tipo} onChange={setTipo} options={[
          {v:"banco",l:"🏦 Banco (hipoteca, préstamo, auto)"},
          {v:"tarjetaD",l:"💳 Tarjeta de crédito"},
          {v:"informal15",l:"⚠️ Préstamo informal (comisión cada 15 días)"},
          {v:"plazo",l:"📅 Sin interés con fecha acordada"},
          {v:"personal",l:"🤝 Deuda personal"},
        ]}/>
      </Fld>
      <Fld label="Saldo pendiente (USD)"><Inp placeholder="0.00" type="number" onChange={setSaldo}/></Fld>
      {(tipo==="banco"||tipo==="tarjetaD") && <>
        <Fld label="Tasa de interés anual (%)"><Inp placeholder="0.00" type="number" onChange={setTasa}/></Fld>
        <Fld label="Cuota mensual (USD)"><Inp placeholder="0.00" type="number" onChange={setCuota}/></Fld>
        <Fld label="Cuotas restantes"><Inp placeholder="12" type="number" onChange={setCuotas}/></Fld>
      </>}
      {tipo==="informal15" && <>
        <div style={{background:T.redBg, border:`0.5px solid ${T.red}40`, borderRadius:8, padding:"9px 11px", marginBottom:12, fontSize:12, color:T.red}}>
          ⚠️ Este préstamo acumula capital + comisión cada 15 días si no pagas a tiempo.
        </div>
        <Fld label="Comisión por cada 15 días (USD)"><Inp placeholder="Ej: 5.00" type="number" onChange={setComision}/></Fld>
      </>}
      {tipo==="plazo" && <Fld label="Fecha acordada de pago"><Inp type="date" defaultValue="" onChange={setFechaAcuerdo}/></Fld>}
      <Btn label="Guardar Deuda" onClick={submit} color="#da3633"/>
    </div>
  );
}

function FormFijo({onSave}) {
  const [nombre, setNombre] = useState("");
  const [monto, setMonto] = useState("");
  const [frecuencia, setFrecuencia] = useState("mensual");
  const [dia, setDia] = useState("");
  const [categoria, setCategoria] = useState("Servicios");

  const submit = () => {
    if (!nombre || !monto) { alert("Completa nombre y monto"); return; }
    onSave({nombre, monto:parseFloat(monto)||0, frecuencia, dia, categoria});
  };

  return (
    <div>
      <div style={{background:T.blueBg, border:`0.5px solid ${T.blue}40`, borderRadius:8, padding:"9px 11px", marginBottom:14, fontSize:12, color:T.blue}}>
        Celular, internet, luz, seguro, agua, cable, membresías...
      </div>
      <Fld label="Nombre"><Inp placeholder="Ej: Cable Onda Internet" onChange={setNombre} autoFocus/></Fld>
      <Fld label="Monto (USD)"><Inp placeholder="0.00" type="number" onChange={setMonto}/></Fld>
      <Fld label="Frecuencia de pago">
        <Sel value={frecuencia} onChange={setFrecuencia} options={[{v:"mensual",l:"Mensual"},{v:"quincenal",l:"Quincenal (cada 15 días)"},{v:"semanal",l:"Semanal"}]}/>
      </Fld>
      <Fld label="Categoría">
        <Sel value={categoria} onChange={setCategoria} options={["Servicios","Vivienda","Salud","Transporte","Educación","Seguros","Otros"]}/>
      </Fld>
      <Fld label="Día de pago del mes (opcional)"><Inp placeholder="Ej: 5" type="number" onChange={setDia}/></Fld>
      <Btn label="Agregar Gasto Fijo" onClick={submit} color={T.yellow} tc="#000"/>
    </div>
  );
}

function FormAhorro({onSave}) {
  const [nombre, setNombre] = useState("");
  const [monto, setMonto] = useState("");
  const [acumulado, setAcumulado] = useState("");
  const [modo, setModo] = useState("ingreso");
  const [frecuencia, setFrecuencia] = useState("quincenal");
  const [quincena, setQuincena] = useState("ambas");
  const [meta, setMeta] = useState("");
  const [descripcion, setDescripcion] = useState("");

  const submit = () => {
    if (!nombre) { alert("Ingresa un nombre"); return; }
    onSave({nombre, monto:parseFloat(monto)||0, acumulado:parseFloat(acumulado)||0, modo, frecuencia, quincena, meta, descripcion});
  };

  return (
    <div>
      <Fld label="Nombre / Propósito"><Inp placeholder="Ej: Fondo de emergencia" onChange={setNombre} autoFocus/></Fld>

      <Fld label="Monto ya acumulado / saldo inicial (USD)">
        <Inp placeholder="0.00 — lo que ya tienes ahorrado" type="number" onChange={setAcumulado}/>
        <div style={{fontSize:11,color:T.textSub,marginTop:3}}>Si estás empezando desde cero, déjalo en 0.</div>
      </Fld>

      <Fld label="¿Cómo quieres aportar?">
        <div style={{display:"flex",gap:8,marginBottom:8}}>
          <ToggleBtn active={modo==="ingreso"} onClick={()=>setModo("ingreso")} label="💵 Del ingreso automático" activeColor={T.green} activeBg={T.greenBg}/>
          <ToggleBtn active={modo==="manual"} onClick={()=>setModo("manual")} label="✋ Manual (yo decido)" activeColor={T.blue} activeBg={T.blueBg}/>
        </div>
        <div style={{fontSize:11,color:T.textSub}}>
          {modo==="ingreso"?"Se descuenta automáticamente al registrar cada ingreso según la frecuencia elegida.":"Tú agregas el dinero manualmente cuando quieras desde la sección Ahorros."}
        </div>
      </Fld>

      {modo==="ingreso" && <>
        <Fld label="Monto a apartar por período (USD)"><Inp placeholder="0.00" type="number" onChange={setMonto}/></Fld>
        <Fld label="Frecuencia">
          <Sel value={frecuencia} onChange={setFrecuencia} options={[{v:"quincenal",l:"Quincenal (cada 15 días)"},{v:"mensual",l:"Mensual"}]}/>
        </Fld>
        {frecuencia==="quincenal" && <Fld label="¿De cuál quincena sale?">
          <Sel value={quincena} onChange={setQuincena} options={[{v:"ambas",l:"De ambas quincenas"},{v:"primera",l:"Solo 1ra quincena (días 13-14)"},{v:"segunda",l:"Solo 2da quincena (días 27-29)"}]}/>
        </Fld>}
      </>}

      <Fld label="Meta total (USD, opcional)"><Inp placeholder="Ej: 1000.00" type="number" onChange={setMeta}/></Fld>
      <Fld label="Descripción"><Inp placeholder="Para qué es este ahorro" onChange={setDescripcion}/></Fld>
      <Btn label="Guardar Ahorro" onClick={submit} color={T.purple}/>
    </div>
  );
}

function FormBolsillo({onSave}) {
  const [nombre, setNombre] = useState("");
  const [saldo, setSaldo] = useState("");
  const [aporteMensual, setAporteMensual] = useState("");
  const [frecuencia, setFrecuencia] = useState("ninguna");

  const submit = () => {
    if (!nombre) { alert("Ingresa un nombre"); return; }
    onSave({nombre, saldo:parseFloat(saldo)||0, aporteMensual:parseFloat(aporteMensual)||0, frecuencia});
  };

  return (
    <div>
      <div style={{background:T.bg2, border:`0.5px solid ${T.border}`, borderRadius:8, padding:"9px 11px", marginBottom:14, fontSize:12, color:T.textSub}}>
        Dinero disponible que no es ahorro formal. Puede recibir aportes de tu salario cada quincena.
      </div>
      <Fld label="Nombre"><Inp placeholder="Ej: Dinero extra, Emergencias..." onChange={setNombre} autoFocus/></Fld>
      <Fld label="Saldo inicial (USD)"><Inp placeholder="0.00" type="number" onChange={setSaldo}/></Fld>
      <Fld label="Aporte fijo al bolsillo (USD, opcional)"><Inp placeholder="0.00" type="number" onChange={setAporteMensual}/></Fld>
      <Fld label="Frecuencia del aporte">
        <Sel value={frecuencia} onChange={setFrecuencia} options={[{v:"ninguna",l:"Sin aporte automático"},{v:"quincenal",l:"Quincenal (cada 15 días)"},{v:"mensual",l:"Mensual"}]}/>
      </Fld>
      <Btn label="Crear Bolsillo" onClick={submit} color={T.teal}/>
    </div>
  );
}


function FormInventario({editItem, onSave}) {
  const getInitDias = item => {
    if (!item) return "";
    const cantTotal = item.tipo==="paquete" ? (item.cantPaq||1)*(item.cantComp||1) : (item.cantComp||1);
    const factor = TAMS[item.tamano||"Mediano"]||1;
    return String(Math.round(item.diasTot / (cantTotal * factor)));
  };

  const [nombre, setNombre] = useState(editItem?.nombre||"");
  const [tamano, setTamano] = useState(editItem?.tamano||"Mediano");
  const [tipo, setTipo] = useState(editItem?.tipo||"individual");
  const [cantPaq, setCantPaq] = useState(String(editItem?.cantPaq||1));
  const [cantComp, setCantComp] = useState(String(editItem?.cantComp||1));
  const [unidad, setUnidad] = useState(editItem?.unidad||"unidades");
  const [dias, setDias] = useState(getInitDias(editItem));
  const [cantReal, setCantReal] = useState(String(editItem?.cantReal||""));
  const [unidadReal, setUnidadReal] = useState(editItem?.unidadReal||"kg");
  const [costo, setCosto] = useState(String(editItem?.costoTotal||""));
  const [fechaCompra, setFechaCompra] = useState(editItem?.fechaCompra||today());
  const [fechaInicio, setFechaInicio] = useState(editItem?.fechaInicio||"");

  const est = DUR_EST[nombre];
  const factor = TAMS[tamano]||1;
  const diasBase = parseInt(dias)||(est ? est.dias : 30);
  const cantTotal = tipo==="paquete" ? (parseFloat(cantPaq||1)*parseFloat(cantComp||1)) : parseFloat(cantComp||1);
  const diasTot = Math.round(diasBase * factor * cantTotal);
  const prox = new Date((fechaInicio||fechaCompra||today())+"T12:00:00");
  prox.setDate(prox.getDate()+diasTot);

  const handleNombre = v => {
    setNombre(v);
    const e = DUR_EST[v];
    if (e) { setDias(String(e.dias)); setUnidad(e.u); }
  };

  const submit = () => {
    if (!nombre || !costo) { alert("Nombre y costo son requeridos"); return; }
    const costoMes = (parseFloat(costo)||0) / (diasTot/30);
    onSave({nombre, tamano, tipo, cantReal:parseFloat(cantReal)||0, unidadReal, cantPaq:parseFloat(cantPaq)||1, cantComp:parseFloat(cantComp)||1,
      unidad, diasTot, costoTotal:parseFloat(costo)||0, costoMensual:parseFloat(costoMes.toFixed(2)),
      fechaCompra, fechaInicio, proximaCompra:prox.toISOString().slice(0,10)});
  };

  return (
    <div>
      <Fld label="Nombre del artículo">
        <Inp defaultValue={nombre} placeholder="Pasta dental, Cloro, Shampoo..." onChange={handleNombre} autoFocus={!editItem}/>
        {est && <div style={{fontSize:11, color:T.green, marginTop:4}}>✓ Duración base: {est.dias} días/unidad (ajustable por tamaño)</div>}
      </Fld>
      <Fld label="Tamaño">
        <Sel value={tamano} onChange={setTamano} options={["Pequeño","Mediano","Grande","Extra grande"]}/>
        <div style={{fontSize:11, color:T.textSub, marginTop:3}}>Pequeño≈60% · Mediano=base · Grande≈+50% · Extra grande≈×2</div>
      </Fld>
      <Fld label="¿Individual o en paquete?">
        <div style={{display:"flex", gap:8}}>
          <ToggleBtn active={tipo==="individual"} onClick={()=>setTipo("individual")} label="📦 Individual"/>
          <ToggleBtn active={tipo==="paquete"} onClick={()=>setTipo("paquete")} label="🛍️ Paquete"/>
        </div>
      </Fld>
      {tipo==="paquete" && <Fld label="Unidades por paquete"><Inp defaultValue={cantPaq} placeholder="Ej: 12" type="number" onChange={setCantPaq}/></Fld>}
      <Fld label={tipo==="paquete" ? "Cuántos paquetes compraste" : "Cuántas unidades compraste"}>
        <Inp defaultValue={cantComp} placeholder="1" type="number" onChange={setCantComp}/>
      </Fld>
      <Fld label="Unidad"><Sel value={unidad} onChange={setUnidad} options={["unidades","kg","litros","rollos","paquetes","cajas","tubos","botellas"]}/></Fld>
      <Fld label="Cantidad real del producto (peso, volumen, etc.)">
        <div style={{display:"flex", gap:8}}>
          <div style={{flex:2}}><Inp defaultValue="" placeholder="Ej: 13, 1.5, 400..." type="number" onChange={setCantReal}/></div>
          <div style={{flex:1}}>
            <Sel value={unidadReal} onChange={setUnidadReal} options={["kg","g","litros","ml","unidades","rollos","tubos"]}/>
          </div>
        </div>
        <div style={{fontSize:11, color:T.textSub, marginTop:3}}>Ej: comida de perros = 13 kg, enjuague bucal = 1 litro</div>
      </Fld>
      <Fld label="Duración base por unidad/paquete (días)">
        <Inp defaultValue={dias} placeholder={est ? String(est.dias) : "30"} type="number" onChange={setDias}/>
      </Fld>
      <Fld label="Costo total pagado (USD)"><Inp defaultValue={costo} placeholder="0.00" type="number" onChange={setCosto}/></Fld>
      <Fld label="Fecha de compra"><Inp type="date" defaultValue={fechaCompra} onChange={setFechaCompra}/></Fld>
      <Fld label="Fecha que empezaste a usar (si es diferente)"><Inp type="date" defaultValue={fechaInicio} onChange={setFechaInicio}/></Fld>
      {diasTot > 0 && (
        <div style={{background:"rgba(63,185,80,.08)", border:`0.5px solid ${T.green}40`, borderRadius:8, padding:"9px 11px", marginBottom:12}}>
          <div style={{fontSize:12, color:T.green, fontWeight:500, marginBottom:3}}>📊 Cálculo estimado:</div>
          <div style={{fontSize:12, color:T.textSub}}>{cantTotal} {unidad} · Tamaño {tamano} (×{factor}) · Total {diasTot} días</div>
          <div style={{fontSize:12, color:T.textSub}}>Próxima compra: {fmtD(prox.toISOString().slice(0,10))}</div>
          {costo && <div style={{fontSize:12, color:T.textSub}}>Costo mensual est.: {fmt((parseFloat(costo)||0)/(diasTot/30))}</div>}
        </div>
      )}
      <Btn label={editItem ? "Actualizar Artículo" : "Guardar Artículo"} onClick={submit} color="#8250df"/>
    </div>
  );
}

function FormTarjeta({tarjetas, onSave}) {
  const [tarjId, setTarjId] = useState("t1");
  const [monto, setMonto] = useState("");

  const submit = () => { onSave(tarjId, parseFloat(monto)||0); };

  return (
    <div>
      <Fld label="Tarjeta"><Sel value={tarjId} onChange={setTarjId} options={tarjetas.map(t=>({v:t.id,l:t.nombre}))}/></Fld>
      <Fld label="Consumo actual del período (USD)"><Inp placeholder="0.00" type="number" onChange={setMonto} autoFocus/></Fld>
      <div style={{fontSize:12, color:T.textSub, marginBottom:12}}>{tarjetas.find(t=>t.id===tarjId)?.nota}</div>
      <Btn label="Actualizar consumo" onClick={submit}/>
    </div>
  );
}



// ── GENERADOR DE REPORTES HTML ────────────────────────────────────────────────
function generarReporteHTML(tipo, db) {
  const fmt2 = n => "$"+Number(n||0).toLocaleString("es-PA",{minimumFractionDigits:2,maximumFractionDigits:2});
  const fmtD2 = d => d?new Date(d+"T12:00:00").toLocaleDateString("es-PA",{day:"2-digit",month:"short",year:"numeric"}):"—";
  const today2 = new Date().toLocaleDateString("es-PA",{day:"2-digit",month:"long",year:"numeric"});
  const css = `body{font-family:Arial,sans-serif;max-width:900px;margin:0 auto;padding:24px;color:#1a1a2e;background:#f8f9fa}
    h1{color:#1a1a2e;border-bottom:3px solid #1a1a2e;padding-bottom:8px;font-size:22px}
    h2{color:#2d3561;font-size:16px;margin-top:20px;margin-bottom:8px}
    table{width:100%;border-collapse:collapse;margin-bottom:16px;font-size:13px}
    th{background:#1a1a2e;color:#fff;padding:8px 10px;text-align:left}
    td{padding:7px 10px;border-bottom:1px solid #e0e0e0}
    tr:nth-child(even){background:#f0f4ff}
    .kpi{display:inline-block;background:#fff;border:1px solid #ddd;border-radius:8px;padding:10px 16px;margin:6px;min-width:120px;text-align:center}
    .kpi-val{font-size:20px;font-weight:bold;color:#1a1a2e}
    .kpi-lbl{font-size:11px;color:#666;text-transform:uppercase;letter-spacing:0.5px}
    .green{color:#16a34a}.red{color:#dc2626}.blue{color:#1d4ed8}.yellow{color:#ca8a04}
    .section{background:#fff;border-radius:8px;padding:16px;margin-bottom:16px;border:1px solid #e5e7eb}
    .footer{font-size:11px;color:#999;text-align:center;margin-top:24px;border-top:1px solid #eee;padding-top:12px}
    @media print{body{background:#fff}.no-print{display:none}}`;

  const header = (titulo) => `<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><title>${titulo}</title><style>${css}</style></head><body>
    <button class="no-print" onclick="window.print()" style="background:#1a1a2e;color:#fff;padding:8px 18px;border:none;border-radius:6px;cursor:pointer;margin-bottom:16px;font-size:13px">🖨️ Imprimir / Guardar PDF</button>
    <h1>${titulo}</h1><p style="color:#666;font-size:12px">Generado el ${today2}</p>`;
  const footer = () => `<div class="footer">Asesor Financiero Personal · Generado el ${today2}</div></body></html>`;

  const today = () => new Date().toISOString().slice(0,7);
  const txM = db.transacciones.filter(t=>t.fecha&&t.fecha.slice(0,7)===today());
  const totI = txM.filter(t=>t.tipo==="ingreso").reduce((s,t)=>s+t.monto,0);
  const totG = txM.filter(t=>t.tipo==="gasto").reduce((s,t)=>s+(t.montoMio!=null?t.montoMio:t.monto),0);
  const totGF = db.gastosFijos.reduce((s,g)=>s+(g.frecuencia==="quincenal"?g.monto*2:g.frecuencia==="semanal"?g.monto*4:g.monto),0);
  const totAh = db.ahorros.filter(a=>a.modo!=="manual").reduce((s,a)=>s+(a.frecuencia==="quincenal"?a.monto*2:a.monto),0);

  if (tipo==="movimientos") {
    const rows = db.transacciones.slice(0,100).map(t=>`<tr>
      <td>${fmtD2(t.fecha)}</td><td>${t.tipo==="ingreso"?"💵 Ingreso":"💸 Gasto"}</td>
      <td>${t.categoria}</td><td>${t.descripcion||"—"}</td>
      <td class="${t.tipo==="ingreso"?"green":"red"}">${t.tipo==="ingreso"?"+":"-"}${fmt2(t.monto)}</td>
      <td>${t.tarjeta?db.tarjetas.find(x=>x.id===t.tarjeta)?.nombre||"":"Efectivo"}</td>
      <td>${!t.esMio?`👥 ${t.persona} debe ${fmt2(t.montoAjeno)}`:"—"}</td>
    </tr>`).join("");
    const pCobrar = db.transacciones.filter(t=>!t.esMio&&t.montoAjeno>0).reduce((s,t)=>s+t.montoAjeno,0);
    return header("Estado de Cuenta — Movimientos")+`
      <div style="display:flex;flex-wrap:wrap;margin-bottom:16px">
        <div class="kpi"><div class="kpi-val green">${fmt2(totI)}</div><div class="kpi-lbl">Ingresos mes</div></div>
        <div class="kpi"><div class="kpi-val red">${fmt2(totG)}</div><div class="kpi-lbl">Gastos mes</div></div>
        <div class="kpi"><div class="kpi-val blue">${fmt2(totI-totG)}</div><div class="kpi-lbl">Balance</div></div>
        ${pCobrar>0?`<div class="kpi"><div class="kpi-val yellow">${fmt2(pCobrar)}</div><div class="kpi-lbl">Por cobrar</div></div>`:""}
      </div>
      <table><thead><tr><th>Fecha</th><th>Tipo</th><th>Categoría</th><th>Descripción</th><th>Monto</th><th>Tarjeta</th><th>Compartido</th></tr></thead><tbody>${rows}</tbody></table>`+footer();
  }

  if (tipo==="fijos") {
    const rows = db.gastosFijos.map(g=>`<tr><td>${g.nombre}</td><td>${g.categoria}</td><td>${g.frecuencia}</td><td>${g.dia?"Día "+g.dia:"—"}</td><td class="red">${fmt2(g.monto)}</td><td>${g.ultimoPago?fmtD2(g.ultimoPago.fecha)+" ("+g.ultimoPago.fuente+")":"Sin registro"}</td></tr>`).join("");
    return header("Estado de Cuenta — Gastos Fijos")+`
      <div style="display:flex;flex-wrap:wrap;margin-bottom:16px">
        <div class="kpi"><div class="kpi-val">${db.gastosFijos.length}</div><div class="kpi-lbl">Gastos fijos</div></div>
        <div class="kpi"><div class="kpi-val red">${fmt2(totGF)}</div><div class="kpi-lbl">Total mensual</div></div>
        <div class="kpi"><div class="kpi-val red">${fmt2(totGF*12)}</div><div class="kpi-lbl">Total anual</div></div>
      </div>
      <table><thead><tr><th>Nombre</th><th>Categoría</th><th>Frecuencia</th><th>Día pago</th><th>Monto</th><th>Último pago</th></tr></thead><tbody>${rows}</tbody></table>`+footer();
  }

  if (tipo==="ahorros") {
    const rows = db.ahorros.map(a=>`<tr><td>${a.nombre}</td><td>${a.descripcion||"—"}</td><td>${a.modo==="manual"?"Manual":`${fmt2(a.monto)}/${a.frecuencia}`}</td><td class="green">${fmt2(a.acumulado||0)}</td><td>${a.meta?fmt2(parseFloat(a.meta)):"Sin meta"}</td><td>${a.meta?((a.acumulado||0)/parseFloat(a.meta)*100).toFixed(0)+"%":"—"}</td></tr>`).join("");
    return header("Estado de Cuenta — Ahorros")+`
      <div style="display:flex;flex-wrap:wrap;margin-bottom:16px">
        <div class="kpi"><div class="kpi-val">${db.ahorros.length}</div><div class="kpi-lbl">Fondos</div></div>
        <div class="kpi"><div class="kpi-val green">${fmt2(db.ahorros.reduce((s,a)=>s+(a.acumulado||0),0))}</div><div class="kpi-lbl">Total acumulado</div></div>
        <div class="kpi"><div class="kpi-val blue">${fmt2(totAh)}</div><div class="kpi-lbl">Aporte mensual</div></div>
      </div>
      <table><thead><tr><th>Nombre</th><th>Descripción</th><th>Aporte</th><th>Acumulado</th><th>Meta</th><th>Progreso</th></tr></thead><tbody>${rows}</tbody></table>`+footer();
  }

  if (tipo==="bolsillo") {
    const rows = db.bolsillo.map(b=>`<tr><td>${b.nombre}</td><td class="green">${fmt2(b.saldo)}</td><td>${b.aporteMensual>0?fmt2(b.aporteMensual)+" / "+b.frecuencia:"Manual"}</td></tr>`).join("");
    return header("Estado de Cuenta — Bolsillo")+`
      <div style="display:flex;flex-wrap:wrap;margin-bottom:16px">
        <div class="kpi"><div class="kpi-val green">${fmt2(db.bolsillo.reduce((s,b)=>s+b.saldo,0))}</div><div class="kpi-lbl">Total bolsillo</div></div>
      </div>
      <table><thead><tr><th>Nombre</th><th>Saldo</th><th>Aporte</th></tr></thead><tbody>${rows}</tbody></table>`+footer();
  }

  if (tipo==="deudas") {
    const rows = db.deudas.map(d=>{
      const meses=d.cuotaMensual>0?Math.ceil(d.saldo/d.cuotaMensual):d.cuotasRestantes;
      const interes=d.saldo*(d.tasa/100)*(meses/12);
      const pagosRows=(d.pagos||[]).map(p=>`<tr style="background:#f0fff4"><td colspan="2" style="padding-left:20px">└ ${fmtD2(p.fecha)}</td><td>—</td><td>—</td><td class="green">-${fmt2(p.monto)}</td><td>—</td></tr>`).join("");
      return `<tr><td>${d.nombre}</td><td>${d.tipo}</td><td class="red">${fmt2(d.saldo)}</td><td>${fmt2(d.cuotaMensual)}/mes</td><td>${d.tasa}%</td><td>${d.tipo==="informal15"?fmtD2(d.proximoVenc):d.fechaAcuerdo?fmtD2(d.fechaAcuerdo):meses+" cuotas"}</td></tr>${pagosRows}`;
    }).join("");
    return header("Estado de Cuenta — Deudas")+`
      <div style="display:flex;flex-wrap:wrap;margin-bottom:16px">
        <div class="kpi"><div class="kpi-val red">${fmt2(db.deudas.reduce((s,d)=>s+d.saldo,0))}</div><div class="kpi-lbl">Saldo total</div></div>
        <div class="kpi"><div class="kpi-val">${fmt2(db.deudas.reduce((s,d)=>s+d.cuotaMensual,0))}/mes</div><div class="kpi-lbl">Cuotas mensuales</div></div>
      </div>
      <table><thead><tr><th>Nombre</th><th>Tipo</th><th>Saldo</th><th>Cuota</th><th>Tasa</th><th>Vence / Cuotas</th></tr></thead><tbody>${rows}</tbody></table>`+footer();
  }

  if (tipo==="tarjetas") {
    const rows = db.tarjetas.map(t=>`<tr><td>${t.nombre}</td><td>${t.diaCorte}</td><td>${t.diaPago}</td><td class="red">${fmt2(t.consumo)}</td><td>${t.limite>0?fmt2(t.limite):"Sin límite"}</td><td>${t.limite>0?((t.consumo/t.limite)*100).toFixed(0)+"%":"—"}</td></tr>`).join("");
    return header("Estado de Cuenta — Tarjetas de Crédito")+`
      <table><thead><tr><th>Tarjeta</th><th>Día corte</th><th>Día pago</th><th>Consumo</th><th>Límite</th><th>Uso</th></tr></thead><tbody>${rows}</tbody></table>`+footer();
  }

  if (tipo==="biss") {
    const bissRows = db.biss.map(b=>{
      const totalInt=(b.abonos||[]).reduce((s,a)=>s+(a.intGanado||0),0);
      const totalCap=(b.abonos||[]).reduce((s,a)=>s+(a.abonoCapital||0),0);
      const abonosRows=(b.abonos||[]).map(a=>`<tr style="background:#f0fff4"><td colspan="3" style="padding-left:20px">└ ${fmtD2(a.fecha)} · ${a.tipo}</td><td class="green">${fmt2(a.monto)}</td><td class="green">${fmt2(a.intGanado||0)}</td><td>${fmt2(a.abonoCapital||0)}</td></tr>`).join("");
      return `<tr><td><strong>${b.nombre}</strong><br><small>${b.cedula||""} ${b.telefono?"|"+b.telefono:""}</small></td><td>${fmt2(b.capital)}</td><td class="red">${fmt2(b.saldoPendiente)}</td><td>${b.tasa}% ${b.tasaTipo}</td><td class="green">${fmt2(totalInt)}</td><td>${fmt2(totalCap)}</td></tr>${abonosRows}`;
    }).join("");
    const totGanancia=db.biss.reduce((s,b)=>(b.abonos||[]).reduce((ss,a)=>ss+(a.intGanado||0),s),0);
    return header("Estado de Cuenta — BISS (Préstamos)")+`
      <div style="display:flex;flex-wrap:wrap;margin-bottom:16px">
        <div class="kpi"><div class="kpi-val">${db.biss.filter(b=>b.estado!=="pagado").length}</div><div class="kpi-lbl">Activos</div></div>
        <div class="kpi"><div class="kpi-val blue">${fmt2(db.biss.reduce((s,b)=>s+b.saldoPendiente,0))}</div><div class="kpi-lbl">Capital en calle</div></div>
        <div class="kpi"><div class="kpi-val green">${fmt2(totGanancia)}</div><div class="kpi-lbl">Ganancia total</div></div>
      </div>
      <table><thead><tr><th>Prestatario</th><th>Capital</th><th>Saldo</th><th>Tasa</th><th>Interés ganado</th><th>Capital recuperado</th></tr></thead><tbody>${bissRows}</tbody></table>`+footer();
  }

  // General
  return header("Reporte General — Finanzas Personales")+`
    <h2>Resumen del mes</h2>
    <div style="display:flex;flex-wrap:wrap;margin-bottom:16px">
      <div class="kpi"><div class="kpi-val green">${fmt2(totI)}</div><div class="kpi-lbl">Ingresos</div></div>
      <div class="kpi"><div class="kpi-val red">${fmt2(totG+totGF)}</div><div class="kpi-lbl">Total gastos</div></div>
      <div class="kpi"><div class="kpi-val blue">${fmt2(totI-totG-totGF-totAh)}</div><div class="kpi-lbl">Balance real</div></div>
      <div class="kpi"><div class="kpi-val">${fmt2(totAh)}</div><div class="kpi-lbl">Ahorro mes</div></div>
      <div class="kpi"><div class="kpi-val red">${fmt2(db.deudas.reduce((s,d)=>s+d.saldo,0))}</div><div class="kpi-lbl">Total deudas</div></div>
      <div class="kpi"><div class="kpi-val">${fmt2(db.bolsillo.reduce((s,b)=>s+b.saldo,0))}</div><div class="kpi-lbl">Bolsillo</div></div>
      <div class="kpi"><div class="kpi-val green">${fmt2(db.biss.filter(b=>b.estado!=="pagado").reduce((s,b)=>s+b.saldoPendiente,0))}</div><div class="kpi-lbl">BISS en calle</div></div>
    </div>
    <h2>Últimas 10 transacciones</h2>
    <table><thead><tr><th>Fecha</th><th>Tipo</th><th>Categoría</th><th>Descripción</th><th>Monto</th></tr></thead><tbody>
    ${db.transacciones.slice(0,10).map(t=>`<tr><td>${fmtD2(t.fecha)}</td><td>${t.tipo}</td><td>${t.categoria}</td><td>${t.descripcion||"—"}</td><td class="${t.tipo==="ingreso"?"green":"red"}">${fmt2(t.monto)}</td></tr>`).join("")}
    </tbody></table>
    <h2>Gastos fijos (${fmt2(totGF)}/mes)</h2>
    <table><thead><tr><th>Nombre</th><th>Monto</th><th>Frecuencia</th></tr></thead><tbody>
    ${db.gastosFijos.map(g=>`<tr><td>${g.nombre}</td><td class="red">${fmt2(g.monto)}</td><td>${g.frecuencia}</td></tr>`).join("")}
    </tbody></table>
    <h2>Deudas activas</h2>
    <table><thead><tr><th>Nombre</th><th>Saldo</th><th>Cuota/mes</th></tr></thead><tbody>
    ${db.deudas.map(d=>`<tr><td>${d.nombre}</td><td class="red">${fmt2(d.saldo)}</td><td>${fmt2(d.cuotaMensual)}</td></tr>`).join("")}
    </tbody></table>`+footer();
}

// ── BISS FORM ─────────────────────────────────────────────────────────────────
function FormBiss({editItem, fuentes, onSave}) {
  const [nombre, setNombre] = useState(editItem?.nombre||"");
  const [cedula, setCedula] = useState(editItem?.cedula||"");
  const [telefono, setTelefono] = useState(editItem?.telefono||"");
  const [direccion, setDireccion] = useState(editItem?.direccion||"");
  const [referencia, setReferencia] = useState(editItem?.referencia||"");
  const [supervisor, setSupervisor] = useState(editItem?.supervisor||"");
  const [capital, setCapital] = useState(String(editItem?.capital||""));
  const [tasa, setTasa] = useState(String(editItem?.tasa||""));
  const [tasaTipo, setTasaTipo] = useState(editItem?.tasaTipo||"quincenal");
  const [fechaPrestamo, setFechaPrestamo] = useState(editItem?.fechaPrestamo||today());
  const [fuente, setFuente] = useState(editItem?.fuente||"ingreso");
  const [notas, setNotas] = useState(editItem?.notas||"");

  const submit = () => {
    if(!nombre||!capital||!tasa){alert("Nombre, capital y tasa son requeridos");return;}
    const cap=parseFloat(capital)||0;
    const t=parseFloat(tasa)||0;
    const interesPorPeriodo=parseFloat((cap*(t/100)).toFixed(2));
    onSave({nombre,cedula,telefono,direccion,referencia,supervisor,capital:cap,tasa:t,tasaTipo,fechaPrestamo,fuente,notas,interesPorPeriodo,saldoPendiente:cap,abonos:[],estado:"activo"});
  };

  const fuenteOpts=[{v:"ingreso",l:"💵 De mis ingresos"},{v:"ahorro",l:"🏦 De mis ahorros"},{v:"bolsillo",l:"👜 Del bolsillo"},...fuentes.map(f=>({v:"b:"+f.id,l:"🤝 Bolsillo: "+f.nombre}))];

  return <div>
    <div style={{fontSize:12,color:T.textSub,background:T.bg2,borderRadius:8,padding:"9px 11px",marginBottom:14}}>📋 Datos del prestatario</div>
    <Fld label="Nombre completo"><Inp placeholder="Nombre del prestatario" onChange={setNombre} autoFocus/></Fld>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
      <Fld label="Cédula"><Inp placeholder="0-000-0000" onChange={setCedula}/></Fld>
      <Fld label="Teléfono"><Inp placeholder="6000-0000" onChange={setTelefono}/></Fld>
    </div>
    <Fld label="Dirección"><Inp placeholder="Dirección o referencia de ubicación" onChange={setDireccion}/></Fld>
    <Fld label="Referencia (quién lo refirió)"><Inp placeholder="Nombre de quien lo refirió" onChange={setReferencia}/></Fld>
    <Fld label="Supervisor / Responsable"><Inp placeholder="Quién está a cargo de este caso" onChange={setSupervisor}/></Fld>
    <div style={{height:1,background:T.border,marginBottom:13}}/>
    <div style={{fontSize:12,color:T.textSub,background:T.bg2,borderRadius:8,padding:"9px 11px",marginBottom:14}}>💰 Condiciones del préstamo</div>
    <Fld label="Capital prestado (USD)"><Inp placeholder="0.00" type="number" onChange={setCapital}/></Fld>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
      <Fld label="Tasa de interés (%)"><Inp placeholder="Ej: 10" type="number" onChange={setTasa}/></Fld>
      <Fld label="Periodicidad">
        <Sel value={tasaTipo} onChange={setTasaTipo} options={[{v:"quincenal",l:"Quincenal"},{v:"mensual",l:"Mensual"},{v:"unica",l:"Única vez"}]}/>
      </Fld>
    </div>
    <Fld label="Fecha del préstamo"><Inp type="date" defaultValue={fechaPrestamo} onChange={setFechaPrestamo}/></Fld>
    <Fld label="¿De dónde sale el dinero prestado?">
      <Sel value={fuente} onChange={setFuente} options={fuenteOpts}/>
    </Fld>
    <Fld label="Notas adicionales"><Inp placeholder="Condiciones especiales, observaciones..." onChange={setNotas}/></Fld>
    <Btn label={editItem?"Actualizar préstamo":"Registrar préstamo"} onClick={submit} color="#059669"/>
  </div>;
}

// ── MAIN APP ──────────────────────────────────────────────────────────────────
export default function App({ user, onLogout }) {
  const [db, setDb] = useState(INIT);
  const [tab, setTab] = useState("dashboard");
  const [loaded, setLoaded] = useState(false);
  const [toast, setToast] = useState(null);
  const [modal, setModal] = useState(null);
  const [editDeuId, setEditDeuId] = useState(null);
  const [editTxId, setEditTxId] = useState(null);
  const [editBissId, setEditBissId] = useState(null);
  const [bissAbonoId, setBissAbonoId] = useState(null);
  const [bissAbonoMonto, setBissAbonoMonto] = useState("");
  const [bissAbonoFecha, setBissAbonoFecha] = useState(today());
  const [bissAbonoTipo, setBissAbonoTipo] = useState("interes");
  const [pagoMonto, setPagoMonto] = useState("");
  const [pagoFecha, setPagoFecha] = useState(today());
  const [editInvId, setEditInvId] = useState(null);
  const [aiChat, setAiChat] = useState([]);
  const [aiInput, setAiInput] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const chatRef = useRef();
  const saveTimer = useRef();

  useEffect(() => {
    loadDB().then(d => {
      if (d) { setDb({...INIT,...d}); setAiChat(d.aiChat||[]); }
      setLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (!loaded) return;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => { saveDB({...db, aiChat}); }, 1000);
    return () => clearTimeout(saveTimer.current);
  }, [db, aiChat, loaded]);

  useEffect(() => { chatRef.current?.scrollTo(0, chatRef.current.scrollHeight); }, [aiChat, aiLoading]);

  const upd = fn => setDb(p => { const n = JSON.parse(JSON.stringify(p)); fn(n); return n; });
  const showToast = (msg, type="ok") => { setToast({msg,type}); setTimeout(()=>setToast(null), 3200); };
  const closeModal = () => setModal(null);

  // ── COMPUTED ──
  const tm = today().slice(0,7);
  const txM = db.transacciones.filter(t => mKey(t.fecha)===tm);
  const totI = txM.filter(t=>t.tipo==="ingreso").reduce((s,t)=>s+t.monto, 0);
  const totGV = txM.filter(t=>t.tipo==="gasto").reduce((s,t)=>s+(t.montoMio!=null?t.montoMio:t.monto), 0);
  const totGF = db.gastosFijos.reduce((s,g)=>s+(g.frecuencia==="quincenal"?g.monto*2:g.frecuencia==="semanal"?g.monto*4:g.monto), 0);
  const totAh = db.ahorros.filter(a=>a.modo!=="manual").reduce((s,a)=>s+(a.frecuencia==="quincenal"?a.monto*2:a.monto), 0);
  const totBol = db.bolsillo.reduce((s,b)=>s+b.saldo, 0);
  const totDeu = db.deudas.reduce((s,d)=>s+d.saldo, 0);
  const totTarj = db.tarjetas.reduce((s,t)=>s+t.consumo, 0);
  const porCobrar = db.transacciones.filter(t=>!t.esMio&&t.montoAjeno>0).reduce((s,t)=>s+t.montoAjeno, 0);
  const cobrarMap = db.transacciones.filter(t=>!t.esMio&&t.montoAjeno>0).reduce((m,t)=>({...m,[t.persona]:(m[t.persona]||0)+t.montoAjeno}), {});
  const balance = totI - totGV - totGF - totAh;
  const dineroReal = balance - totTarj;
  const tasaAh = totI > 0 ? ((totAh/totI)*100).toFixed(1) : 0;
  const gCat = CAT_G.map(c=>({name:c, value:txM.filter(t=>t.tipo==="gasto"&&t.categoria===c).reduce((s,t)=>s+(t.montoMio!=null?t.montoMio:t.monto),0), color:CAT_C[c]})).filter(c=>c.value>0);
  const riesgo = (()=>{ let s=0; if(tasaAh<10)s+=2; if(dineroReal<0)s+=3; if(totDeu>totI*6)s+=2; if(db.deudas.some(d=>d.cuotaMensual>totI*0.4))s+=2; if(s<=1)return{l:"Bajo",c:T.green,p:15}; if(s<=3)return{l:"Moderado",c:T.yellow,p:45}; if(s<=5)return{l:"Alto",c:"#e67e22",p:72}; return{l:"Crítico",c:T.red,p:95}; })();
  const alertas = (()=>{
    const a=[];
    if(dineroReal<0) a.push({t:"err",m:`Dinero real negativo: ${fmt(dineroReal)}`});
    db.deudas.forEach(d=>{
      if(d.cuotaMensual>totI*0.35) a.push({t:"warn",m:`Cuota de "${d.nombre}" supera el 35% de tus ingresos`});
      if(d.tipo==="informal15"&&d.proximoVenc){const dias=Math.round((new Date(d.proximoVenc)-new Date())/86400000); if(dias<=5) a.push({t:"err",m:`Deuda "${d.nombre}" vence en ${dias<=0?"HOY":dias+" días"}! (${fmt(d.saldo)})`});}
      if(d.tipo==="plazo"&&d.fechaAcuerdo){const dias=Math.round((new Date(d.fechaAcuerdo)-new Date())/86400000); if(dias<=10) a.push({t:"warn",m:`Deuda "${d.nombre}" vence el ${fmtD(d.fechaAcuerdo)} (${fmt(d.saldo)})`});}
    });
    db.inventario.forEach(i=>{const d=Math.round((new Date(i.proximaCompra)-new Date())/86400000); if(d<=5) a.push({t:"err",m:`"${i.nombre}" se agota en ${d<=0?"HOY":d+" días"}`}); else if(d<=10) a.push({t:"warn",m:`"${i.nombre}" se agota en ${d} días`});});
    return a;
  })();
  const mesesEvo = (()=>{ const m={}; db.transacciones.forEach(t=>{const k=mKey(t.fecha); if(!m[k])m[k]={mes:k,ingresos:0,gastos:0}; if(t.tipo==="ingreso")m[k].ingresos+=t.monto; else m[k].gastos+=(t.montoMio!=null?t.montoMio:t.monto);}); return Object.values(m).sort((a,b)=>a.mes.localeCompare(b.mes)).slice(-6); })();

  // ── SAVE HANDLERS ──
  const saveTx = tx => {
    // Tarjeta: solo registramos qué tarjeta se usó, no sumamos al consumo automáticamente
    // El consumo de tarjeta se actualiza manualmente en la sección Tarjetas
    if (tx.tipo==="ingreso" && tx.destino==="ahorro" && db.ahorros.length>0) {
      upd(d => { const a=d.ahorros[0]; if(a) a.monto=parseFloat((a.monto+tx.monto).toFixed(2)); });
    }
    if (tx.tipo==="ingreso" && tx.destino==="bolsillo" && db.bolsillo.length>0) {
      upd(d => { const b=d.bolsillo[0]; if(b) b.saldo=parseFloat((b.saldo+tx.monto).toFixed(2)); });
    }
    upd(d => { d.transacciones=[{...tx, id:uid()}, ...d.transacciones]; });
    closeModal();
    showToast(!tx.esMio ? `Guardado. ${tx.persona} te debe ${fmt(tx.montoAjeno)} ✓` : "Guardado ✓");
  };

  const saveDeuda = d => {
    upd(db2 => { db2.deudas=[...db2.deudas, {...d, proximoVenc:d.tipo==="informal15"?calcVenc15(today()):null, id:uid()}]; });
    closeModal(); showToast("Deuda registrada ✓");
  };

  const saveFijo = g => {
    upd(d => { d.gastosFijos=[...d.gastosFijos, {...g, id:uid()}]; });
    closeModal(); showToast("Gasto fijo agregado ✓");
  };

  const saveAhorro = a => {
    upd(d => { d.ahorros=[...d.ahorros, {...a, acumulado:a.acumulado||0, id:uid()}]; });
    closeModal(); showToast("Ahorro registrado ✓");
  };

  const saveBolsillo = b => {
    upd(d => { d.bolsillo=[...d.bolsillo, {...b, id:uid()}]; });
    closeModal(); showToast("Bolsillo creado ✓");
  };

  const saveInventario = item => {
    if (editInvId) {
      upd(d => { d.inventario=d.inventario.map(i=>i.id===editInvId?{...item,id:editInvId}:i); });
      setEditInvId(null);
    } else {
      upd(d => { d.inventario=[...d.inventario, {...item, id:uid()}]; });
    }
    closeModal(); showToast("Artículo guardado ✓");
  };

  const saveEditTx = tx => {
    upd(d => { d.transacciones=d.transacciones.map(t=>t.id===tx.id?tx:t); });
    setEditTxId(null); closeModal(); showToast("Transacción actualizada ✓");
  };

  // ── BISS HANDLERS ──
  const saveBiss = item => {
    if(editBissId){
      upd(d=>{d.biss=d.biss.map(b=>b.id===editBissId?{...b,...item,id:editBissId}:b);});
      setEditBissId(null);
    } else {
      upd(d=>{d.biss=[...d.biss,{...item,id:uid()}];});
    }
    closeModal(); showToast("Préstamo registrado ✓");
  };

  const registrarAbonoBiss = bissId => {
    const monto=parseFloat(bissAbonoMonto);
    if(!monto||monto<=0){showToast("Monto inválido","err");return;}
    upd(d=>{
      const b=d.biss.find(x=>x.id===bissId); if(!b)return;
      const intGanado=bissAbonoTipo==="interes"?monto:0;
      const abonoCapital=bissAbonoTipo==="capital"?monto:bissAbonoTipo==="total"?Math.max(0,monto-b.interesPorPeriodo):0;
      b.abonos=[...(b.abonos||[]),{monto,tipo:bissAbonoTipo,fecha:bissAbonoFecha,intGanado,abonoCapital,id:uid()}];
      b.saldoPendiente=Math.max(0,parseFloat((b.saldoPendiente-abonoCapital).toFixed(2)));
      if(b.saldoPendiente<=0)b.estado="pagado";
    });
    setBissAbonoMonto(""); setBissAbonoId(null);
    showToast("Abono registrado ✓");
  };

  const saveTarjeta = (id, val) => {
    upd(d => { const t=d.tarjetas.find(x=>x.id===id); if(t) t.consumo=val; });
    closeModal(); showToast("Consumo actualizado ✓");
  };

  const registrarPago = deuId => {
    const monto = parseFloat(pagoMonto);
    if (!monto||monto<=0) { showToast("Monto inválido","err"); return; }
    upd(d => {
      const deu=d.deudas.find(x=>x.id===deuId); if(!deu) return;
      deu.pagos=[...(deu.pagos||[]),{monto,fecha:pagoFecha,id:uid()}];
      deu.saldo=Math.max(0, parseFloat((deu.saldo-monto).toFixed(2)));
      if(deu.tipo==="informal15"&&deu.saldo>0){
        deu.saldo=parseFloat((deu.saldo+(deu.comision15||0)).toFixed(2));
        deu.proximoVenc=calcVenc15(pagoFecha);
      }
      if(deu.saldo<=0) d.deudas=d.deudas.filter(x=>x.id!==deuId);
    });
    setPagoMonto(""); setEditDeuId(null);
    showToast(`Pago de ${fmt(monto)} registrado ✓`);
  };

  // ── AI ──
  const sendAI = async msg => {
    const txt = msg||aiInput.trim(); if(!txt) return;
    const nc = [...aiChat, {role:"user",content:txt}];
    setAiChat(nc); setAiInput(""); setAiLoading(true);
    const dia = new Date().getDate();
    const ctx = `Eres asesor financiero de Dagus, Panamá, USD/PAB. Día ${dia}, mes ${tm}.
Ingresos: ${fmt(totI)} | Gastos variables: ${fmt(totGV)} | Gastos fijos: ${fmt(totGF)} | Ahorros: ${fmt(totAh)} | Bolsillo: ${fmt(totBol)}
Balance: ${fmt(balance)} | Dinero real: ${fmt(dineroReal)} | Ahorro: ${tasaAh}% | Riesgo: ${riesgo.l}
Deudas: ${fmt(totDeu)}${db.deudas.length?". "+db.deudas.map(d=>`${d.nombre}(${fmt(d.saldo)},${d.tipo})`).join(", "):""}
Por cobrar: ${fmt(porCobrar)} | Gastos fijos/mes: ${fmt(totGF)}
Tarjetas: ${db.tarjetas.map(t=>`${t.nombre}:${fmt(t.consumo)}`).join(" | ")}
Tarjeta recomendada hoy (día ${dia}): ${dia>=16&&dia<=30?"T1(supermercado/gasolinera 5%)":"T3 Amex(6% supermercado/gas/farmacia). PriceSmart→T2."}
Salario Dagus: $1,566.93/mes en 2 quincenas (días 13-14 y 27-29).
IMPORTANTE sobre deudas: Las deudas de banco (auto, hipoteca, préstamo) son compromisos a largo plazo con cuota mensual fija. NO las trates como si hubiera que pagarlas todas de inmediato. El saldo total es solo referencial. Lo que importa es si la cuota mensual cabe en el presupuesto. Si el usuario está al día con sus cuotas, la deuda es manejable.
TARJETAS DE CRÉDITO: El consumo en tarjeta NO se descuenta del balance inmediato - se paga en la fecha de corte. Solo afecta el flujo del mes en que se paga, no cuando se consume.
Responde en español, directo y accionable. Cuando menciones una compra, indica qué tarjeta usar y el % de cashback.`;
    try {
      const r = await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:1000,system:ctx,messages:nc.map(m=>({role:m.role,content:m.content}))})});
      const d = await r.json();
      setAiChat(p=>[...p,{role:"assistant",content:d.content?.find(b=>b.type==="text")?.text||"Error."}]);
    } catch { setAiChat(p=>[...p,{role:"assistant",content:"Error de conexión."}]); }
    setAiLoading(false);
  };

  const TABS = [
    {id:"dashboard",icon:"📊",l:"Dashboard"},{id:"movimientos",icon:"💸",l:"Movimientos"},
    {id:"fijos",icon:"📅",l:"Gastos Fijos"},{id:"ahorros",icon:"🏦",l:"Ahorros"},
    {id:"bolsillo",icon:"👜",l:"Bolsillo"},{id:"deudas",icon:"📋",l:"Deudas"},
    {id:"tarjetas",icon:"💳",l:"Tarjetas"},{id:"inventario",icon:"🧴",l:"Inventario"},
    {id:"biss",icon:"🤝",l:"BISS"},{id:"reportes",icon:"📄",l:"Reportes"},
    {id:"asistente",icon:"🤖",l:"Asesor IA"},
  ];

  const dia = new Date().getDate();
  const es1630 = dia>=16&&dia<=30;

  // ── RENDER ────────────────────────────────────────────────────────────────────
  return (
    <div style={{background:T.bg0, minHeight:"100vh", color:T.text, paddingBottom:60, fontFamily:"system-ui,-apple-system,sans-serif"}}>
      {/* MODALS */}
      {modal==="tx" && <ModalWrap onClose={closeModal} title="💸 Registrar Movimiento"><FormTx tarjetas={db.tarjetas} onSave={saveTx}/></ModalWrap>}
      {modal==="deuda" && <ModalWrap onClose={closeModal} title="📋 Nueva Deuda"><FormDeuda onSave={saveDeuda}/></ModalWrap>}
      {modal==="fijo" && <ModalWrap onClose={closeModal} title="📅 Nuevo Gasto Fijo"><FormFijo onSave={saveFijo}/></ModalWrap>}
      {modal==="ahorro" && <ModalWrap onClose={closeModal} title="🏦 Nuevo Ahorro"><FormAhorro onSave={saveAhorro}/></ModalWrap>}
      {modal==="bolsillo" && <ModalWrap onClose={closeModal} title="👜 Nuevo Bolsillo"><FormBolsillo onSave={saveBolsillo}/></ModalWrap>}
      {modal==="inventario" && <ModalWrap onClose={closeModal} title="🧴 Nuevo Artículo"><FormInventario onSave={saveInventario}/></ModalWrap>}
      {modal==="editInv" && <ModalWrap onClose={closeModal} title="✏️ Editar Artículo"><FormInventario editItem={db.inventario.find(i=>i.id===editInvId)} onSave={saveInventario}/></ModalWrap>}
      {modal==="tarjeta" && <ModalWrap onClose={closeModal} title="💳 Actualizar Consumo"><FormTarjeta tarjetas={db.tarjetas} onSave={saveTarjeta}/></ModalWrap>}
      {modal==="editTx" && editTxId && <ModalWrap onClose={()=>{setEditTxId(null);closeModal();}} title="✏️ Editar Movimiento"><FormEditTx tx={db.transacciones.find(t=>t.id===editTxId)||{}} tarjetas={db.tarjetas} onSave={saveEditTx}/></ModalWrap>}
      {modal==="biss" && <ModalWrap onClose={closeModal} title="🤝 Nuevo Préstamo BISS"><FormBiss fuentes={db.bolsillo} onSave={saveBiss}/></ModalWrap>}
      {modal==="editBiss" && editBissId && <ModalWrap onClose={()=>{setEditBissId(null);closeModal();}} title="✏️ Editar Préstamo"><FormBiss editItem={db.biss.find(b=>b.id===editBissId)} fuentes={db.bolsillo} onSave={saveBiss}/></ModalWrap>}

      {/* TOAST */}
      {toast && <div style={{position:"fixed",top:12,left:12,right:12,zIndex:400,background:toast.type==="err"?"#da3633":toast.type==="warn"?"#9a6700":"#238636",color:"#fff",padding:"10px 14px",borderRadius:10,fontSize:13,textAlign:"center"}}>{toast.msg}</div>}

      {/* HEADER */}
      <div style={{background:T.bg1, borderBottom:`0.5px solid ${T.borderLight}`, padding:"12px 14px 0", position:"sticky", top:0, zIndex:50}}>
        <div style={{maxWidth:640, margin:"0 auto"}}>
          <div style={{display:"flex", alignItems:"center", gap:10, marginBottom:10}}>
            <div style={{width:30, height:30, background:T.blueBg, borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center", fontSize:16, flexShrink:0}}>💰</div>
            <div style={{flex:1}}>
              <div style={{fontSize:14, fontWeight:500}}>Asesor Financiero Personal</div>
              <div style={{fontSize:10, color:T.textSub}}>Riesgo: <span style={{color:riesgo.c, fontWeight:500}}>{riesgo.l}</span>{user ? " · " + (user.user_metadata?.nombre || user.email?.split("@")[0]) : " · Panamá"}</div>
            </div>
            <button onClick={()=>setModal("tx")} style={{background:T.greenBg, border:`0.5px solid ${T.green}50`, color:T.green, padding:"6px 11px", borderRadius:8, cursor:"pointer", fontSize:12, fontWeight:500}}>+ Nuevo</button>
            <button onClick={()=>{setTab("asistente"); sendAI("Dame un análisis completo de mi situación financiera actual con recomendaciones accionables.");}} style={{background:T.blueBg, border:`0.5px solid ${T.blue}50`, color:T.blue, padding:"6px 11px", borderRadius:8, cursor:"pointer", fontSize:12, fontWeight:500}}>✨ IA</button>
            {onLogout && <button onClick={onLogout} title="Cerrar sesión" style={{background:"none", border:`0.5px solid ${T.border}`, color:T.textSub, padding:"6px 9px", borderRadius:8, cursor:"pointer", fontSize:12}}>⎋</button>}
          </div>
          <div style={{display:"flex", gap:1, overflowX:"auto"}}>
            {TABS.map(t => <button key={t.id} onClick={()=>setTab(t.id)} style={{background:tab===t.id?T.blueBg:"transparent", border:"none", color:tab===t.id?T.blue:T.textSub, padding:"6px 9px", borderRadius:"6px 6px 0 0", cursor:"pointer", fontSize:10, fontWeight:tab===t.id?500:400, whiteSpace:"nowrap", flexShrink:0}}>{t.icon} {t.l}</button>)}
          </div>
        </div>
      </div>

      <div style={{maxWidth:640, margin:"0 auto", padding:"14px 12px"}}>
        {alertas.map((a,i) => <div key={i} style={{background:a.t==="err"?T.redBg:T.yellowBg, border:`0.5px solid ${a.t==="err"?T.red:T.yellow}40`, borderRadius:9, padding:"9px 13px", marginBottom:6, fontSize:12, color:a.t==="err"?T.red:T.yellow, display:"flex", gap:6}}>{a.t==="err"?"🚨":"⚠️"} {a.m}</div>)}

        {/* DASHBOARD */}
        {tab==="dashboard" && <>
          <div style={{display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:6}}>
            {[
              {icon:"💵",l:"Ingresos mes",v:fmt(totI),c:T.green},
              {icon:"💸",l:"Gastos mes",v:fmt(totGV+totGF),c:T.red},
              {icon:"💰",l:"Balance",v:fmt(balance),c:balance>=0?T.green:T.red},
              {icon:"🏦",l:"Dinero real",v:fmt(dineroReal),c:dineroReal>=0?T.blue:T.red},
              {icon:"📅",l:"Gastos fijos/mes",v:fmt(totGF),c:T.yellow},
              {icon:"🎯",l:"Ahorro mes",v:fmt(totAh),c:T.purple},
              {icon:"📋",l:"Total deudas",v:fmt(totDeu),c:totDeu===0?T.green:T.red},
              {icon:"👜",l:"Bolsillo",v:fmt(totBol),c:T.teal},
              ...(porCobrar>0?[{icon:"🤝",l:"Por cobrar",v:fmt(porCobrar),c:T.yellow}]:[]),
            ].map(k => <Card key={k.l} style={{padding:"11px 13px"}}>
              <div style={{fontSize:10, color:T.textSub, letterSpacing:.8, textTransform:"uppercase", marginBottom:4}}>{k.icon} {k.l}</div>
              <div style={{fontSize:17, fontWeight:500, color:k.c}}>{k.v}</div>
            </Card>)}
          </div>
          <Card>
            <div style={{fontSize:11, color:T.textSub, marginBottom:8, letterSpacing:.8, textTransform:"uppercase"}}>📈 Nivel de riesgo financiero</div>
            <div style={{display:"flex", alignItems:"center", gap:12}}>
              <div style={{flex:1, background:T.bg2, borderRadius:20, height:6}}>
                <div style={{width:`${riesgo.p}%`, height:"100%", background:riesgo.c, borderRadius:20}}/>
              </div>
              <div style={{fontSize:13, fontWeight:500, color:riesgo.c, minWidth:55}}>{riesgo.l}</div>
            </div>
          </Card>
          <Card style={{border:`0.5px solid ${T.yellow}40`}}>
            <div style={{fontSize:11, color:T.yellow, fontWeight:500, marginBottom:6}}>💳 Tarjetas activas hoy (día {dia} — {es1630?"16-30":"28-12"})</div>
            {es1630
              ? <div style={{fontSize:12, color:T.textSub}}><strong style={{color:T.text}}>T1 Visa BAC</strong> — Supermercado/gasolinera 5%, resto 1%</div>
              : <div>
                  <div style={{fontSize:12, color:T.textSub, marginBottom:2}}><strong style={{color:T.text}}>T3 Amex BAC</strong> — Supermercado, gasolinera, farmacia 6%</div>
                  <div style={{fontSize:12, color:T.textSub}}><strong style={{color:T.text}}>T2 PriceSmart</strong> — Para PriceSmart y backup Amex</div>
                </div>}
          </Card>
          {gCat.length > 0 && <Card>
            <div style={{fontSize:11, color:T.textSub, marginBottom:10, letterSpacing:.8, textTransform:"uppercase"}}>🍕 Gastos por categoría este mes</div>
            <div style={{display:"flex", gap:10, alignItems:"center"}}>
              <ResponsiveContainer width={120} height={120}>
                <PieChart><Pie data={gCat} dataKey="value" cx="50%" cy="50%" outerRadius={55} innerRadius={30}>{gCat.map((c,i)=><Cell key={i} fill={c.color}/>)}</Pie></PieChart>
              </ResponsiveContainer>
              <div style={{flex:1}}>{gCat.slice(0,5).map((c,i)=><div key={i} style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
                <div style={{display:"flex",alignItems:"center",gap:5}}><div style={{width:7,height:7,borderRadius:"50%",background:c.color}}/><span style={{fontSize:11,color:T.textSub}}>{c.name}</span></div>
                <span style={{fontSize:11,fontWeight:500}}>{fmt(c.value)}</span>
              </div>)}</div>
            </div>
          </Card>}
          {mesesEvo.length > 0 && <Card>
            <div style={{fontSize:11, color:T.textSub, marginBottom:10, letterSpacing:.8, textTransform:"uppercase"}}>📅 Evolución mensual</div>
            <ResponsiveContainer width="100%" height={130}>
              <BarChart data={mesesEvo}>
                <XAxis dataKey="mes" tick={{fill:T.textSub,fontSize:9}}/><YAxis tick={{fill:T.textSub,fontSize:9}}/>
                <Tooltip contentStyle={{background:T.bg1,border:`1px solid ${T.border}`,borderRadius:8,color:T.text}} formatter={v=>fmt(v)}/>
                <Bar dataKey="ingresos" fill={T.green} radius={3} name="Ingresos"/>
                <Bar dataKey="gastos" fill={T.red} radius={3} name="Gastos"/>
              </BarChart>
            </ResponsiveContainer>
          </Card>}
        </>}

        {/* MOVIMIENTOS */}
        {tab==="movimientos" && <>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
            <div style={{fontSize:13,color:T.textSub}}>{db.transacciones.length} registros</div>
            <button onClick={()=>setModal("tx")} style={{background:T.greenBg,border:`0.5px solid ${T.green}50`,color:T.green,padding:"6px 12px",borderRadius:8,cursor:"pointer",fontSize:12,fontWeight:500}}>+ Nuevo</button>
          </div>
          {porCobrar > 0 && <Card style={{border:`0.5px solid ${T.yellow}40`}}>
            <div style={{fontSize:12,fontWeight:500,color:T.yellow,marginBottom:8}}>💰 Por cobrar: {fmt(porCobrar)}</div>
            {Object.entries(cobrarMap).map(([p,m])=><div key={p} style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
              <div style={{fontSize:13}}>👤 {p}</div>
              <div style={{display:"flex",gap:8,alignItems:"center"}}>
                <div style={{fontSize:13,fontWeight:500,color:T.yellow}}>{fmt(m)}</div>
                <button onClick={()=>{upd(d=>{d.transacciones=d.transacciones.map(t=>t.persona===p&&!t.esMio?{...t,esMio:true,montoAjeno:0,montoMio:t.monto}:t);});showToast(`${p} cobrado ✓`);}} style={{background:T.greenBg,border:`0.5px solid ${T.green}40`,color:T.green,padding:"3px 8px",borderRadius:6,cursor:"pointer",fontSize:11}}>✓ Cobrado</button>
              </div>
            </div>)}
          </Card>}
          {db.transacciones.length===0
            ? <div style={{textAlign:"center",padding:40,color:T.textSub}}>Sin movimientos. Presiona + Nuevo.</div>
            : db.transacciones.map(t=>{
                const comp=t.tipo==="gasto"&&!t.esMio&&t.montoAjeno>0;
                const tarjN=t.tarjeta?db.tarjetas.find(x=>x.id===t.tarjeta)?.nombre:"";
                return <div key={t.id} style={{background:T.bg1,border:`0.5px solid ${comp?T.yellow+"40":T.borderLight}`,borderRadius:10,padding:"10px 12px",marginBottom:6}}>
                  <div style={{display:"flex",alignItems:"center",gap:10}}>
                    <div style={{width:30,height:30,borderRadius:"50%",background:t.tipo==="gasto"?T.redBg:T.greenBg,display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,flexShrink:0}}>{comp?"👥":t.tipo==="gasto"?"💸":"💵"}</div>
                    <div style={{flex:1,minWidth:0}}>
                      <div style={{fontSize:13,fontWeight:500,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{t.descripcion||t.categoria}</div>
                      <div style={{fontSize:10,color:T.textSub,marginTop:1}}>{t.categoria} · {fmtD(t.fecha)}{tarjN?" · "+tarjN:""}</div>
                      {comp && <div style={{display:"flex",gap:5,marginTop:3}}>
                        <Tag text={`Tú: ${fmt(t.montoMio)}`} color={T.blue} bg={T.blueBg}/>
                        <Tag text={`${t.persona}: ${fmt(t.montoAjeno)}`} color={T.yellow} bg={T.yellowBg}/>
                      </div>}
                    </div>
                    <div style={{textAlign:"right",flexShrink:0}}>
                      <div style={{fontWeight:500,fontSize:13,color:t.tipo==="gasto"?T.red:T.green}}>{t.tipo==="gasto"?"-":"+"}{fmt(t.monto)}</div>
                      {comp && <div style={{fontSize:10,color:T.textSub}}>tú: {fmt(t.montoMio)}</div>}
                    </div>
                    <button onClick={()=>{setEditTxId(t.id);setModal("editTx");}} style={{background:"none",border:"none",color:T.textSub,cursor:"pointer",fontSize:12,padding:"2px 4px"}}>✏️</button>
                    <button onClick={()=>upd(d=>{d.transacciones=d.transacciones.filter(x=>x.id!==t.id);})} style={{background:"none",border:"none",color:T.textDim,cursor:"pointer",fontSize:14,padding:"2px 4px"}}>✕</button>
                  </div>
                </div>;
              })}
        </>}

        {/* GASTOS FIJOS */}
        {tab==="fijos" && <>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
            <div style={{fontSize:14,fontWeight:500}}>Total/mes: <span style={{color:T.yellow}}>{fmt(totGF)}</span></div>
            <button onClick={()=>setModal("fijo")} style={{background:T.yellowBg,border:`0.5px solid ${T.yellow}50`,color:T.yellow,padding:"6px 12px",borderRadius:8,cursor:"pointer",fontSize:12,fontWeight:500}}>+ Agregar</button>
          </div>
          {db.gastosFijos.length===0 && <div style={{textAlign:"center",padding:40,color:T.textSub}}><div style={{fontSize:32,marginBottom:8}}>📅</div>Agrega celular, internet, luz, seguro...</div>}
          {db.gastosFijos.map(g=>{
            const eq=g.frecuencia==="quincenal"?g.monto*2:g.frecuencia==="semanal"?g.monto*4:g.monto;
            return <Card key={g.id}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div>
                  <div style={{fontSize:14,fontWeight:500}}>{g.nombre}</div>
                  <div style={{display:"flex",gap:6,marginTop:3}}>
                    <Tag text={g.categoria}/><Tag text={g.frecuencia} color={T.yellow} bg={T.yellowBg}/>
                    {g.dia && <Tag text={`Día ${g.dia}`} color={T.textSub} bg={T.bg2}/>}
                  </div>
                </div>
                <div style={{display:"flex",alignItems:"center",gap:10}}>
                  <div style={{textAlign:"right"}}>
                    <div style={{fontSize:14,fontWeight:500,color:T.yellow}}>{fmt(g.monto)}/{g.frecuencia.slice(0,3)}</div>
                    {g.frecuencia!=="mensual" && <div style={{fontSize:10,color:T.textSub}}>≈{fmt(eq)}/mes</div>}
                  </div>
                  <button onClick={()=>upd(d=>{d.gastosFijos=d.gastosFijos.filter(x=>x.id!==g.id);})} style={{background:"none",border:"none",color:T.textDim,cursor:"pointer",fontSize:14}}>✕</button>
                </div>
              </div>
              {/* Última vez pagado */}
              {g.ultimoPago && <div style={{fontSize:10,color:T.textSub,marginTop:4}}>Último pago: {fmtD(g.ultimoPago.fecha)} — de {g.ultimoPago.fuente}</div>}
              <div style={{display:"flex",gap:6,marginTop:8}}>
                <button onClick={()=>{
                  const fuentes=[{v:"ingreso",l:"💵 Ingresos"},{v:"ahorro",l:"🏦 Ahorros"},{v:"bolsillo",l:"👜 Bolsillo"}];
                  const f=window.prompt("¿De dónde sale el pago?\n"+fuentes.map(x=>x.l).join("\n"))||"ingreso";
                  const fKey=f.includes("Ahorros")?"ahorro":f.includes("Bolsillo")?"bolsillo":"ingreso";
                  upd(d=>{const x=d.gastosFijos.find(y=>y.id===g.id);if(x){x.ultimoPago={fecha:today(),fuente:fKey,monto:g.monto}; if(!x.historialPagos)x.historialPagos=[]; x.historialPagos.push({fecha:today(),fuente:fKey,monto:g.monto,id:uid()});}});
                  showToast(`${g.nombre} marcado como pagado ✓`);
                }} style={{flex:1,background:T.greenBg,border:`0.5px solid ${T.green}40`,color:T.green,padding:"6px",borderRadius:7,cursor:"pointer",fontSize:11,fontWeight:500}}>✓ Registrar pago</button>
              </div>
            </Card>;
          })}
          {db.gastosFijos.length > 0 && <Card style={{border:`0.5px solid ${T.yellow}40`}}>
            <div style={{fontSize:12,color:T.yellow,fontWeight:500,marginBottom:6}}>📊 Impacto anual</div>
            <div style={{fontSize:13,color:T.textSub}}>Al año: <strong style={{color:T.yellow}}>{fmt(totGF*12)}</strong></div>
            <div style={{fontSize:13,color:T.textSub,marginTop:4}}>Representa <strong>{totI>0?((totGF/totI)*100).toFixed(0):0}%</strong> de tus ingresos mensuales</div>
          </Card>}
        </>}

        {/* AHORROS */}
        {tab==="ahorros" && <>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
            <div style={{fontSize:14,fontWeight:500}}>Ahorro mensual: <span style={{color:T.purple}}>{fmt(totAh)}</span></div>
            <button onClick={()=>setModal("ahorro")} style={{background:"rgba(163,113,247,.12)",border:"0.5px solid rgba(163,113,247,.4)",color:T.purple,padding:"6px 12px",borderRadius:8,cursor:"pointer",fontSize:12,fontWeight:500}}>+ Agregar</button>
          </div>
          {db.ahorros.length===0 && <div style={{textAlign:"center",padding:40,color:T.textSub}}><div style={{fontSize:32,marginBottom:8}}>🏦</div>Agrega fondo de emergencia, ahorro para vacaciones...</div>}
          {db.ahorros.map(a=>{const mp=a.meta?Math.min((a.monto/parseFloat(a.meta))*100,100):null; return <Card key={a.id}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:6}}>
              <div><div style={{fontSize:14,fontWeight:500}}>{a.nombre}</div>{a.descripcion&&<div style={{fontSize:11,color:T.textSub,marginTop:2}}>{a.descripcion}</div>}</div>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <div style={{fontSize:14,fontWeight:500,color:T.purple}}>{fmt(a.monto)}/{a.frecuencia==="quincenal"?"quinc":"mes"}</div>
                <button onClick={()=>upd(d=>{d.ahorros=d.ahorros.filter(x=>x.id!==a.id);})} style={{background:"none",border:"none",color:T.textDim,cursor:"pointer",fontSize:14}}>✕</button>
              </div>
            </div>
            {/* Acumulado y progreso */}
            {(()=>{
              const acu = a.acumulado||0;
              const metaN = parseFloat(a.meta)||0;
              const pctAcu = metaN>0?Math.min((acu/metaN)*100,100):0;
              return <>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginTop:6,marginBottom:4}}>
                  <span style={{fontSize:12,color:T.textSub}}>Acumulado:</span>
                  <span style={{fontSize:14,fontWeight:500,color:T.purple}}>{fmt(acu)}</span>
                </div>
                {metaN>0&&<>
                  <div style={{display:"flex",justifyContent:"space-between",fontSize:11,color:T.textSub,marginBottom:4}}>
                    <span>Meta: {fmt(metaN)}</span><span>{pctAcu.toFixed(0)}%</span>
                  </div>
                  <div style={{background:T.bg2,borderRadius:20,height:6,marginBottom:8}}>
                    <div style={{width:`${pctAcu}%`,height:"100%",background:T.purple,borderRadius:20}}/>
                  </div>
                </>}
                {/* Botón agregar manual */}
                <div style={{display:"flex",gap:6,marginTop:8}}>
                  <input type="number" placeholder="Agregar $" id={"ah-"+a.id}
                    style={{flex:1,background:T.bg0,border:`0.5px solid ${T.border}`,borderRadius:7,padding:"7px 10px",color:T.text,fontSize:13,outline:"none"}}/>
                  <button onClick={()=>{
                    const el=document.getElementById("ah-"+a.id);
                    const v=parseFloat(el.value)||0;
                    if(!v){return;}
                    upd(d=>{const x=d.ahorros.find(y=>y.id===a.id);if(x)x.acumulado=parseFloat(((x.acumulado||0)+v).toFixed(2));});
                    el.value="";showToast(`+${fmt(v)} en ahorro ✓`);
                  }} style={{background:"rgba(163,113,247,.2)",border:`0.5px solid ${T.purple}50`,color:T.purple,padding:"7px 11px",borderRadius:7,cursor:"pointer",fontSize:12,fontWeight:500}}>+ Agregar</button>
                  <button onClick={()=>{
                    const el=document.getElementById("ah-"+a.id);
                    const v=parseFloat(el.value)||0;
                    if(!v){return;}
                    upd(d=>{const x=d.ahorros.find(y=>y.id===a.id);if(x)x.acumulado=Math.max(0,parseFloat(((x.acumulado||0)-v).toFixed(2)));});
                    el.value="";showToast(`${fmt(v)} retirado del ahorro ✓`);
                  }} style={{background:T.redBg,border:`0.5px solid ${T.red}40`,color:T.red,padding:"7px 11px",borderRadius:7,cursor:"pointer",fontSize:12,fontWeight:500}}>- Retirar</button>
                </div>
              </>;
            })()}
          </Card>;})}
          {db.ahorros.length > 0 && <Card style={{border:"0.5px solid rgba(163,113,247,.3)"}}>
            <div style={{fontSize:12,color:T.purple,fontWeight:500,marginBottom:6}}>💡 Proyección</div>
            <div style={{fontSize:13,color:T.textSub}}>En 6 meses: <strong style={{color:T.purple}}>{fmt(totAh*6)}</strong></div>
            <div style={{fontSize:13,color:T.textSub,marginTop:4}}>En 12 meses: <strong style={{color:T.purple}}>{fmt(totAh*12)}</strong></div>
          </Card>}
        </>}

        {/* BOLSILLO */}
        {tab==="bolsillo" && <>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
            <div style={{fontSize:14,fontWeight:500}}>Total bolsillo: <span style={{color:T.teal}}>{fmt(totBol)}</span></div>
            <button onClick={()=>setModal("bolsillo")} style={{background:"rgba(14,116,144,.12)",border:"0.5px solid rgba(14,116,144,.4)",color:T.teal,padding:"6px 12px",borderRadius:8,cursor:"pointer",fontSize:12,fontWeight:500}}>+ Crear</button>
          </div>
          <div style={{background:T.bg2,border:`0.5px solid ${T.border}`,borderRadius:8,padding:"9px 11px",marginBottom:12,fontSize:12,color:T.textSub}}>
            Dinero disponible que no es ahorro formal. Ideal para ingresos extras de freelance, ventas, etc.
          </div>
          {db.bolsillo.length===0 && <div style={{textAlign:"center",padding:40,color:T.textSub}}><div style={{fontSize:32,marginBottom:8}}>👜</div>Sin bolsillos. Crea uno para guardar dinero extra.</div>}
          {db.bolsillo.map(b=><Card key={b.id}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
              <div style={{fontSize:14,fontWeight:500}}>{b.nombre}</div>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <div style={{textAlign:"right"}}>
                <div style={{fontSize:16,fontWeight:500,color:T.teal}}>{fmt(b.saldo)}</div>
                {b.aporteMensual>0&&<div style={{fontSize:10,color:T.textSub}}>Aporte: {fmt(b.aporteMensual)}/{b.frecuencia==="quincenal"?"quinc":"mes"}</div>}
              </div>
                <button onClick={()=>upd(d=>{d.bolsillo=d.bolsillo.filter(x=>x.id!==b.id);})} style={{background:"none",border:"none",color:T.textDim,cursor:"pointer",fontSize:14}}>✕</button>
              </div>
            </div>
            <div style={{display:"flex",gap:6,marginTop:8}}>
              <input type="number" placeholder="Agregar / Retirar $" id={"bol-"+b.id}
                style={{flex:1,background:T.bg0,border:`0.5px solid ${T.border}`,borderRadius:7,padding:"7px 10px",color:T.text,fontSize:13,outline:"none"}}/>
              <button onClick={()=>{
                const el=document.getElementById("bol-"+b.id);
                const v=parseFloat(el.value)||0;
                if(!v)return;
                upd(d=>{const x=d.bolsillo.find(y=>y.id===b.id);if(x)x.saldo=parseFloat((x.saldo+v).toFixed(2));});
                el.value="";showToast(`+${fmt(v)} al bolsillo ✓`);
              }} style={{background:"rgba(14,116,144,.2)",border:`0.5px solid ${T.teal}50`,color:T.teal,padding:"7px 11px",borderRadius:7,cursor:"pointer",fontSize:12,fontWeight:500}}>+ Agregar</button>
              <button onClick={()=>{
                const el=document.getElementById("bol-"+b.id);
                const v=parseFloat(el.value)||0;
                if(!v)return;
                upd(d=>{const x=d.bolsillo.find(y=>y.id===b.id);if(x)x.saldo=Math.max(0,parseFloat((x.saldo-v).toFixed(2)));});
                el.value="";showToast(`${fmt(v)} retirado del bolsillo ✓`);
              }} style={{background:T.redBg,border:`0.5px solid ${T.red}40`,color:T.red,padding:"7px 11px",borderRadius:7,cursor:"pointer",fontSize:12,fontWeight:500}}>- Retirar</button>
            </div>
          </Card>)}
        </>}

        {/* DEUDAS */}
        {tab==="deudas" && <>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
            <div style={{fontSize:14,fontWeight:500}}>Deudas registradas: <span style={{color:T.textSub}}>{fmt(totDeu)}</span> <span style={{fontSize:11,color:T.textSub}}>saldo total</span></div>
            <button onClick={()=>setModal("deuda")} style={{background:T.redBg,border:`0.5px solid ${T.red}50`,color:T.red,padding:"6px 12px",borderRadius:8,cursor:"pointer",fontSize:12,fontWeight:500}}>+ Deuda</button>
          </div>
          {db.deudas.length===0 && <div style={{textAlign:"center",padding:40,color:T.textSub}}>Sin deudas. ¡Excelente!</div>}
          {db.deudas.map(d=>{
            const meses=d.cuotaMensual>0?Math.ceil(d.saldo/d.cuotaMensual):d.cuotasRestantes;
            const interes=d.saldo*(d.tasa/100)*(meses/12);
            const esInformal=d.tipo==="informal15";
            const esPlazo=d.tipo==="plazo";
            const diasVenc=esInformal&&d.proximoVenc?Math.round((new Date(d.proximoVenc)-new Date())/86400000):esPlazo&&d.fechaAcuerdo?Math.round((new Date(d.fechaAcuerdo)-new Date())/86400000):null;
            return <Card key={d.id} style={{border:`0.5px solid ${diasVenc!==null&&diasVenc<=5?T.red+"60":T.borderLight}`}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:8}}>
                <div>
                  <div style={{display:"flex",gap:6,alignItems:"center",flexWrap:"wrap",marginBottom:3}}>
                    <div style={{fontSize:14,fontWeight:500}}>{d.nombre}</div>
                    <Tag text={esInformal?"⚠️ Informal 15d":esPlazo?"📅 Plazo fijo":d.tipo==="banco"?"🏦 Banco":d.tipo==="tarjetaD"?"💳 Tarjeta":"🤝 Personal"} color={esInformal?T.red:T.textSub} bg={esInformal?T.redBg:T.bg2}/>
                  </div>
                  {esInformal&&d.proximoVenc&&<div style={{fontSize:11,color:diasVenc<=5?T.red:T.yellow}}>Vence: {fmtD(d.proximoVenc)} ({diasVenc<=0?"¡HOY!":diasVenc+"d"}) · Comisión: {fmt(d.comision15)}</div>}
                  {esPlazo&&d.fechaAcuerdo&&<div style={{fontSize:11,color:diasVenc<=10?T.red:T.textSub}}>Fecha acordada: {fmtD(d.fechaAcuerdo)} ({diasVenc<=0?"¡HOY!":diasVenc+"d"})</div>}
                  {(d.tipo==="banco"||d.tipo==="tarjetaD")&&<div style={{fontSize:11,color:T.textSub}}>{d.tasa}% anual · Cuota: <strong style={{color:T.green}}>{fmt(d.cuotaMensual)}/mes</strong> · Saldo restante</div>}
                </div>
                <div style={{textAlign:"right"}}>
                  <div style={{fontSize:16,fontWeight:500,color:T.red}}>{fmt(d.saldo)}</div>
                  {meses>0&&<div style={{fontSize:10,color:T.textSub}}>{meses} cuotas</div>}
                </div>
              </div>
              {(d.tipo==="banco"||d.tipo==="tarjetaD")&&<div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6,marginBottom:8}}>
                <div style={{background:T.bg0,borderRadius:7,padding:"6px",textAlign:"center"}}><div style={{fontSize:10,color:T.textSub}}>Interés est.</div><div style={{fontSize:12,fontWeight:500,color:T.red}}>{fmt(interes)}</div></div>
                <div style={{background:T.bg0,borderRadius:7,padding:"6px",textAlign:"center"}}><div style={{fontSize:10,color:T.textSub}}>Total a pagar</div><div style={{fontSize:12,fontWeight:500}}>{fmt(d.saldo+interes)}</div></div>
              </div>}
              {(d.pagos||[]).length>0&&<div style={{background:T.bg0,borderRadius:7,padding:"7px 9px",marginBottom:8}}>
                <div style={{fontSize:10,color:T.textSub,marginBottom:5,letterSpacing:.7,textTransform:"uppercase"}}>Historial de pagos</div>
                {(d.pagos||[]).slice(-4).reverse().map(p=><div key={p.id} style={{display:"flex",justifyContent:"space-between",fontSize:12,marginBottom:3}}>
                  <span style={{color:T.textSub}}>{fmtD(p.fecha)}</span>
                  <span style={{color:T.green,fontWeight:500}}>-{fmt(p.monto)}</span>
                </div>)}
              </div>}
              {editDeuId===d.id
                ? <div style={{background:T.bg0,borderRadius:8,padding:10,marginBottom:8}}>
                    <div style={{fontSize:12,fontWeight:500,marginBottom:8}}>Registrar pago</div>
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:8}}>
                      <div>
                        <div style={{fontSize:11,color:T.textSub,marginBottom:5}}>Monto (USD)</div>
                        <input type="number" value={pagoMonto} onChange={e=>setPagoMonto(e.target.value)} placeholder="0.00"
                          style={{width:"100%",background:T.bg1,border:`0.5px solid ${T.border}`,borderRadius:7,padding:"8px 10px",color:T.text,fontSize:13,outline:"none",boxSizing:"border-box"}}/>
                      </div>
                      <div>
                        <div style={{fontSize:11,color:T.textSub,marginBottom:5}}>Fecha</div>
                        <input type="date" value={pagoFecha} onChange={e=>setPagoFecha(e.target.value)}
                          style={{width:"100%",background:T.bg1,border:`0.5px solid ${T.border}`,borderRadius:7,padding:"8px 10px",color:T.text,fontSize:13,outline:"none",boxSizing:"border-box"}}/>
                      </div>
                    </div>
                    {esInformal&&<div style={{fontSize:11,color:T.yellow,marginBottom:8}}>⚠️ Si pagas parcial, el saldo + comisión se recalcula por 15 días más.</div>}
                    <div style={{display:"flex",gap:6}}>
                      <button onClick={()=>registrarPago(d.id)} style={{flex:1,background:T.greenBg,border:`0.5px solid ${T.green}40`,color:T.green,padding:"8px",borderRadius:7,cursor:"pointer",fontSize:12,fontWeight:500}}>✓ Confirmar pago</button>
                      <button onClick={()=>setEditDeuId(null)} style={{background:"none",border:`0.5px solid ${T.border}`,color:T.textSub,padding:"8px 12px",borderRadius:7,cursor:"pointer",fontSize:12}}>Cancelar</button>
                    </div>
                  </div>
                : <div style={{display:"flex",gap:6}}>
                    <button onClick={()=>setEditDeuId(d.id)} style={{flex:1,background:T.greenBg,border:`0.5px solid ${T.green}40`,color:T.green,padding:"7px",borderRadius:7,cursor:"pointer",fontSize:12,fontWeight:500}}>💵 Registrar pago</button>
                    <button onClick={()=>upd(d2=>{d2.deudas=d2.deudas.filter(x=>x.id!==d.id);})} style={{background:"none",border:`0.5px solid ${T.border}`,color:T.textSub,padding:"7px 11px",borderRadius:7,cursor:"pointer",fontSize:12}}>✕</button>
                  </div>}
            </Card>;
          })}
          {db.deudas.length > 1 && (()=>{
            const bola=[...db.deudas].sort((a,b)=>a.saldo-b.saldo);
            const aval=[...db.deudas].sort((a,b)=>b.tasa-a.tasa);
            const exc=balance-db.deudas.reduce((s,d)=>s+d.cuotaMensual,0);
            return <Card style={{border:`0.5px solid ${T.blue}40`}}>
              <div style={{fontSize:13,fontWeight:500,color:T.blue,marginBottom:10}}>💡 Estrategia de pago</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:10}}>
                <div style={{background:T.greenBg,borderRadius:8,padding:10}}>
                  <div style={{fontSize:11,color:T.green,fontWeight:500,marginBottom:4}}>❄️ Bola de nieve</div>
                  <div style={{fontSize:11,color:T.textSub,marginBottom:5}}>Paga la menor primero</div>
                  {bola.slice(0,2).map((d,i)=><div key={i} style={{fontSize:11,color:T.textSub}}>→ {d.nombre}: {fmt(d.saldo)}</div>)}
                </div>
                <div style={{background:T.redBg,borderRadius:8,padding:10}}>
                  <div style={{fontSize:11,color:T.red,fontWeight:500,marginBottom:4}}>🏔️ Avalancha</div>
                  <div style={{fontSize:11,color:T.textSub,marginBottom:5}}>Mayor tasa primero</div>
                  {aval.slice(0,2).map((d,i)=><div key={i} style={{fontSize:11,color:T.textSub}}>→ {d.nombre}: {d.tasa}%</div>)}
                </div>
              </div>
              <div style={{fontSize:12,color:exc>0?T.green:T.yellow}}>{exc>0?`✅ Excedente ${fmt(exc)}/mes después de cubrir cuotas`:`⚠️ Las cuotas mensuales (${fmt(db.deudas.reduce((s,d)=>s+d.cuotaMensual,0))}) ajustan justo tu balance. Controla gastos variables.`}</div>
            </Card>;
          })()}
        </>}

        {/* TARJETAS */}
        {tab==="tarjetas" && <>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
            <div style={{fontSize:14,fontWeight:500}}>Consumo total: <span style={{color:T.red}}>{fmt(totTarj)}</span></div>
            <button onClick={()=>setModal("tarjeta")} style={{background:T.blueBg,border:`0.5px solid ${T.blue}50`,color:T.blue,padding:"6px 12px",borderRadius:8,cursor:"pointer",fontSize:12,fontWeight:500}}>Actualizar consumo</button>
          </div>
          <Card style={{border:`0.5px solid ${T.yellow}40`}}>
            <div style={{fontSize:11,color:T.yellow,fontWeight:500,marginBottom:6}}>💡 Período {es1630?"16-30":"28-12"} — Usa hoy:</div>
            {es1630
              ? <div style={{fontSize:12,color:T.textSub}}><strong style={{color:T.text}}>T1 Visa BAC</strong> — Supermercado/gasolinera 5%, resto 1%</div>
              : <div><div style={{fontSize:12,color:T.textSub,marginBottom:2}}><strong style={{color:T.text}}>T3 Amex BAC</strong> — Supermercado, gasolinera, farmacia 6%</div><div style={{fontSize:12,color:T.textSub}}><strong style={{color:T.text}}>T2 PriceSmart</strong> — PriceSmart y backup Amex</div></div>}
          </Card>
          {db.tarjetas.map(t=>{
            const enUso=t.id==="t1"?(dia>=16&&dia<=30):(dia>=28||dia<=12);
            const pct=t.limite>0?Math.min((t.consumo/t.limite)*100,100):0;
            return <Card key={t.id} style={{border:`0.5px solid ${enUso?T.green+"50":T.borderLight}`}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8}}>
                <div>
                  <div style={{display:"flex",gap:6,alignItems:"center",flexWrap:"wrap",marginBottom:3}}>
                    <div style={{fontSize:13,fontWeight:500}}>💳 {t.nombre}</div>
                    {enUso?<Tag text="✓ ACTIVA" color={T.green} bg={T.greenBg}/>:<Tag text="fuera período" color={T.textSub} bg={T.bg2}/>}
                  </div>
                  <div style={{fontSize:10,color:T.textSub}}>Usar del {t.usoDesde} al {t.usoHasta} · Corte día {t.diaCorte} · Pago día {t.diaPago}</div>
                </div>
                <div style={{textAlign:"right"}}>
                  <div style={{fontSize:15,fontWeight:500,color:T.red}}>{fmt(t.consumo)}</div>
                  {t.limite>0&&<div style={{fontSize:10,color:T.textSub}}>/{fmt(t.limite)}</div>}
                </div>
              </div>
              {t.limite>0&&<div style={{background:T.bg2,borderRadius:20,height:5,overflow:"hidden",marginBottom:8}}><div style={{width:`${pct}%`,height:"100%",background:pct>=90?T.red:pct>=70?T.yellow:T.green,borderRadius:20}}/></div>}
              <div style={{background:T.bg0,borderRadius:8,padding:"7px 9px",marginBottom:6}}>
                <div style={{fontSize:10,color:T.textSub,marginBottom:4,letterSpacing:.7}}>CASHBACK</div>
                <div style={{display:"flex",flexWrap:"wrap",gap:4}}>{Object.entries(t.beneficios||{}).filter(([k])=>k!=="_default").map(([cat,p])=><Tag key={cat} text={`${cat} ${p}%`} color={T.blue} bg={T.blueBg}/>)}<Tag text={`Resto ${t.beneficios?._default}%`} color={T.textSub} bg={T.bg2}/></div>
              </div>
              <div style={{fontSize:11,color:T.textSub,lineHeight:1.5,marginBottom:8}}>{t.nota}</div>
              <div style={{background:T.bg0,borderRadius:7,padding:"7px 9px",display:"flex",justifyContent:"space-between"}}>
                <span style={{fontSize:12,color:T.textSub}}>Próximo pago estimado:</span>
                <span style={{fontSize:13,fontWeight:500,color:T.red}}>{fmt(t.consumo)}</span>
              </div>
            </Card>;
          })}
          <Card style={{border:`0.5px solid ${T.blue}40`}}>
            <div style={{fontSize:12,fontWeight:500,color:T.blue,marginBottom:8}}>📋 Tabla maestra</div>
            <div style={{display:"grid",gridTemplateColumns:"2fr 1fr 1fr",gap:4,fontSize:10}}>
              <div style={{color:T.textSub,paddingBottom:5,borderBottom:`0.5px solid ${T.borderLight}`}}>Comercio</div>
              <div style={{color:T.green,textAlign:"center",paddingBottom:5,borderBottom:`0.5px solid ${T.borderLight}`}}>16-30</div>
              <div style={{color:T.blue,textAlign:"center",paddingBottom:5,borderBottom:`0.5px solid ${T.borderLight}`}}>28-12</div>
              {[["Supermercado","T1(5%)","T3(6%)"],["Gasolinera","T1(5%)","T3(6%)"],["Farmacia","T1(1%)","T3(6%)"],["PriceSmart","T2(5-10%)","T2(5-10%)"],["Comida perros","T2","T2"],["Sin Amex","T1","T2"],["Viajes online","—","T2(3%)"]].map(([c,r1,r2])=>[
                <div key={c+"c"} style={{color:T.text,paddingTop:4}}>{c}</div>,
                <div key={c+"1"} style={{color:T.green,textAlign:"center",paddingTop:4}}>{r1}</div>,
                <div key={c+"2"} style={{color:T.blue,textAlign:"center",paddingTop:4}}>{r2}</div>,
              ])}
            </div>
          </Card>
        </>}

        {/* INVENTARIO */}
        {tab==="inventario" && <>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
            <div style={{fontSize:13,color:T.textSub}}>Costo/mes est.: <strong style={{color:T.blue}}>{fmt(db.inventario.reduce((s,i)=>s+i.costoMensual,0))}</strong></div>
            <button onClick={()=>setModal("inventario")} style={{background:"rgba(130,80,223,.12)",border:"0.5px solid rgba(130,80,223,.4)",color:"#a371f7",padding:"6px 12px",borderRadius:8,cursor:"pointer",fontSize:12,fontWeight:500}}>+ Artículo</button>
          </div>
          {db.inventario.length===0 && <div style={{textAlign:"center",padding:40,color:T.textSub}}><div style={{fontSize:32,marginBottom:8}}>🧴</div>Registra pasta dental, cloro, comida de perros...<div style={{fontSize:12,marginTop:6}}>La app te avisa cuando se agotan.</div></div>}
          {db.inventario.map(item=>{
            const dias=Math.round((new Date(item.proximaCompra)-new Date())/86400000);
            const urgente=dias<=5; const pronto=dias<=10;
            const pct=Math.max(0,Math.min(100,100-(dias/item.diasTot)*100));
            const noIniciado=!item.fechaInicio&&item.fechaCompra;
            return <Card key={item.id} style={{border:`0.5px solid ${urgente?T.red+"60":pronto?T.yellow+"40":T.borderLight}`}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:6}}>
                <div>
                  <div style={{fontSize:14,fontWeight:500}}>{item.nombre}</div>
                  <div style={{display:"flex",gap:5,marginTop:3,flexWrap:"wrap"}}>
                    <Tag text={item.tamano||"Mediano"}/>
                    <Tag text={item.tipo==="paquete"?`${item.cantComp}×${item.cantPaq} ${item.unidad}`:`${item.cantComp} ${item.unidad}`} color={T.textSub} bg={T.bg2}/>
                    {item.cantReal>0 && <Tag text={`${item.cantReal} ${item.unidadReal||"kg"}`} color={T.blue} bg={T.blueBg}/>}
                  </div>
                  {item.fechaInicio&&item.fechaInicio!==item.fechaCompra&&<div style={{fontSize:10,color:T.textSub,marginTop:2}}>Compra: {fmtD(item.fechaCompra)} · En uso desde: {fmtD(item.fechaInicio)}</div>}
                  {noIniciado&&<div style={{fontSize:10,color:T.yellow,marginTop:2}}>⏳ Comprado pero sin empezar a usar aún</div>}
                </div>
                <div style={{textAlign:"right"}}>
                  <div style={{fontSize:13,fontWeight:500,color:urgente?T.red:pronto?T.yellow:T.green}}>{dias<=0?"¡AGOTADO!":urgente?`${dias}d ⚠️`:`${dias}d`}</div>
                  <div style={{fontSize:10,color:T.textSub}}>{fmtD(item.proximaCompra)}</div>
                </div>
              </div>
              <div style={{background:T.bg2,borderRadius:20,height:4,overflow:"hidden",marginBottom:8}}><div style={{width:`${pct}%`,height:"100%",background:urgente?T.red:pronto?T.yellow:T.green,borderRadius:20}}/></div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6,marginBottom:8}}>
                <div style={{background:T.bg0,borderRadius:7,padding:"6px 8px"}}><div style={{fontSize:10,color:T.textSub}}>Costo pagado</div><div style={{fontSize:12,fontWeight:500}}>{fmt(item.costoTotal)}</div></div>
                <div style={{background:T.bg0,borderRadius:7,padding:"6px 8px"}}><div style={{fontSize:10,color:T.textSub}}>Costo/mes</div><div style={{fontSize:12,fontWeight:500,color:T.blue}}>{fmt(item.costoMensual)}</div></div>
              </div>
              <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                {noIniciado&&<button onClick={()=>{const inicio=today();const prox=new Date(inicio+"T12:00:00");prox.setDate(prox.getDate()+item.diasTot);upd(d=>{d.inventario=d.inventario.map(i=>i.id===item.id?{...i,fechaInicio:inicio,proximaCompra:prox.toISOString().slice(0,10)}:i);});showToast(`"${item.nombre}" en uso ✓`);}} style={{flex:1,background:T.blueBg,border:`0.5px solid ${T.blue}40`,color:T.blue,padding:"7px",borderRadius:7,cursor:"pointer",fontSize:11,fontWeight:500}}>▶️ Empecé a usar hoy</button>}
                <button onClick={()=>{const p=new Date(today()+"T12:00:00");p.setDate(p.getDate()+item.diasTot);upd(d=>{d.inventario=d.inventario.map(i=>i.id===item.id?{...i,fechaCompra:today(),fechaInicio:today(),proximaCompra:p.toISOString().slice(0,10)}:i);});showToast(`"${item.nombre}" reabastecido ✓`);}} style={{flex:1,background:T.greenBg,border:`0.5px solid ${T.green}40`,color:T.green,padding:"7px",borderRadius:7,cursor:"pointer",fontSize:11,fontWeight:500}}>✓ Reabastecí hoy</button>
                <button onClick={()=>{setEditInvId(item.id);setModal("editInv");}} style={{background:"none",border:`0.5px solid ${T.border}`,color:T.textSub,padding:"7px 10px",borderRadius:7,cursor:"pointer",fontSize:11}}>✏️</button>
                <button onClick={()=>upd(d=>{d.inventario=d.inventario.filter(i=>i.id!==item.id);})} style={{background:"none",border:`0.5px solid ${T.borderLight}`,color:T.textDim,padding:"7px 10px",borderRadius:7,cursor:"pointer",fontSize:11}}>✕</button>
              </div>
            </Card>;
          })}
        </>}

        {/* BISS */}
        {tab==="biss" && <>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
            <div>
              <div style={{fontSize:14,fontWeight:500}}>BISS — Préstamos propios</div>
              <div style={{fontSize:11,color:T.textSub}}>Capital en calle: <strong style={{color:"#059669"}}>{fmt(db.biss.filter(b=>b.estado!=="pagado").reduce((s,b)=>s+b.saldoPendiente,0))}</strong> · Interés esperado: <strong style={{color:T.green}}>{fmt(db.biss.filter(b=>b.estado!=="pagado").reduce((s,b)=>s+b.interesPorPeriodo,0))}/{db.biss[0]?.tasaTipo||"período"}</strong></div>
            </div>
            <button onClick={()=>setModal("biss")} style={{background:"rgba(5,150,105,.15)",border:"0.5px solid rgba(5,150,105,.5)",color:"#059669",padding:"6px 12px",borderRadius:8,cursor:"pointer",fontSize:12,fontWeight:500}}>+ Préstamo</button>
          </div>

          {db.biss.length===0 && <div style={{textAlign:"center",padding:40,color:T.textSub}}><div style={{fontSize:32,marginBottom:8}}>🤝</div><div>Registra los préstamos que diste a otros.</div><div style={{fontSize:12,marginTop:6}}>Controla capital, intereses, abonos y ganancias.</div></div>}

          {db.biss.map(b=>{
            const totalAbonado=(b.abonos||[]).reduce((s,a)=>s+a.monto,0);
            const totalInteres=(b.abonos||[]).reduce((s,a)=>s+(a.intGanado||0),0);
            const totalCapitalRec=(b.abonos||[]).reduce((s,a)=>s+(a.abonoCapital||0),0);
            const esPagado=b.estado==="pagado";
            const diasPrestado=Math.round((new Date()-new Date(b.fechaPrestamo+"T12:00:00"))/86400000);
            const whatsappMsg=`Estimado/a ${b.nombre},%0AEste es su estado de cuenta BISS:%0ACapital: $${b.capital.toFixed(2)}%0ATasa: ${b.tasa}% ${b.tasaTipo}%0AInterés por período: $${b.interesPorPeriodo}%0ASaldo pendiente: $${b.saldoPendiente.toFixed(2)}%0ATotal abonado: $${totalAbonado.toFixed(2)}%0AFecha préstamo: ${fmtD(b.fechaPrestamo)}%0AGracias por su puntualidad.`;
            return <Card key={b.id} style={{border:`0.5px solid ${esPagado?"#05965060":"rgba(5,150,105,.3)"}`}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8}}>
                <div>
                  <div style={{display:"flex",gap:6,alignItems:"center",flexWrap:"wrap",marginBottom:3}}>
                    <div style={{fontSize:14,fontWeight:500}}>{b.nombre}</div>
                    {esPagado?<Tag text="✓ PAGADO" color="#059669" bg="rgba(5,150,105,.15)"/>:<Tag text="Activo" color={T.green} bg={T.greenBg}/>}
                    <Tag text={`${b.tasa}% ${b.tasaTipo}`} color={T.yellow} bg={T.yellowBg}/>
                  </div>
                  {b.cedula&&<div style={{fontSize:10,color:T.textSub}}>Cédula: {b.cedula}{b.telefono?" · Tel: "+b.telefono:""}</div>}
                  {b.referencia&&<div style={{fontSize:10,color:T.textSub}}>Referencia: {b.referencia}</div>}
                  {b.supervisor&&<div style={{fontSize:10,color:T.textSub}}>Supervisor: {b.supervisor}</div>}
                  <div style={{fontSize:10,color:T.textSub}}>Prestado: {fmtD(b.fechaPrestamo)} · {diasPrestado} días · Fuente: {b.fuente}</div>
                </div>
                <div style={{textAlign:"right",flexShrink:0}}>
                  <div style={{fontSize:16,fontWeight:500,color:"#059669"}}>{fmt(b.saldoPendiente)}</div>
                  <div style={{fontSize:10,color:T.textSub}}>saldo pendiente</div>
                  <div style={{fontSize:11,color:T.green,fontWeight:500}}>{fmt(b.interesPorPeriodo)}/{b.tasaTipo}</div>
                </div>
              </div>

              {/* Resumen financiero */}
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:6,marginBottom:8}}>
                {[["Capital",fmt(b.capital),T.textSub],["Capital recup.",fmt(totalCapitalRec),T.blue],["Ganancia",fmt(totalInteres),"#059669"]].map(([l,v,c])=>(
                  <div key={l} style={{background:T.bg0,borderRadius:7,padding:"6px",textAlign:"center"}}>
                    <div style={{fontSize:9,color:T.textSub}}>{l}</div>
                    <div style={{fontSize:12,fontWeight:500,color:c}}>{v}</div>
                  </div>
                ))}
              </div>

              {/* Historial abonos */}
              {(b.abonos||[]).length>0&&<div style={{background:T.bg0,borderRadius:7,padding:"7px 9px",marginBottom:8}}>
                <div style={{fontSize:10,color:T.textSub,marginBottom:5,letterSpacing:.7,textTransform:"uppercase"}}>Historial de abonos</div>
                {(b.abonos||[]).slice(-5).reverse().map(a=><div key={a.id} style={{display:"flex",justifyContent:"space-between",fontSize:11,marginBottom:3}}>
                  <span style={{color:T.textSub}}>{fmtD(a.fecha)} · {a.tipo==="interes"?"Solo interés":a.tipo==="capital"?"Solo capital":"Interés+Capital"}</span>
                  <span style={{color:T.green,fontWeight:500}}>{fmt(a.monto)}</span>
                </div>)}
              </div>}

              {/* Registrar abono */}
              {bissAbonoId===b.id
                ?<div style={{background:T.bg0,borderRadius:8,padding:10,marginBottom:8}}>
                    <div style={{fontSize:12,fontWeight:500,marginBottom:8}}>Registrar abono</div>
                    <Fld label="Tipo de abono">
                      <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                        {[{v:"interes",l:"Solo interés"},{v:"capital",l:"Solo capital"},{v:"total",l:"Interés + Capital"},{v:"libre",l:"Monto libre"}].map(op=>(
                          <button key={op.v} onClick={()=>setBissAbonoTipo(op.v)} style={{padding:"5px 9px",borderRadius:7,border:`1.5px solid ${bissAbonoTipo===op.v?"#059669":T.border}`,background:bissAbonoTipo===op.v?"rgba(5,150,105,.15)":"transparent",color:bissAbonoTipo===op.v?"#059669":T.textSub,cursor:"pointer",fontSize:11}}>{op.l}</button>
                        ))}
                      </div>
                    </Fld>
                    {bissAbonoTipo==="interes"&&<div style={{fontSize:11,color:"#059669",marginBottom:8}}>Monto sugerido: {fmt(b.interesPorPeriodo)}</div>}
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:8}}>
                      <div>
                        <div style={{fontSize:11,color:T.textSub,marginBottom:5}}>Monto (USD)</div>
                        <input type="number" value={bissAbonoMonto} onChange={e=>setBissAbonoMonto(e.target.value)} placeholder={bissAbonoTipo==="interes"?b.interesPorPeriodo.toFixed(2):"0.00"}
                          style={{width:"100%",background:T.bg1,border:`0.5px solid ${T.border}`,borderRadius:7,padding:"8px 10px",color:T.text,fontSize:13,outline:"none",boxSizing:"border-box"}}/>
                      </div>
                      <div>
                        <div style={{fontSize:11,color:T.textSub,marginBottom:5}}>Fecha</div>
                        <input type="date" value={bissAbonoFecha} onChange={e=>setBissAbonoFecha(e.target.value)}
                          style={{width:"100%",background:T.bg1,border:`0.5px solid ${T.border}`,borderRadius:7,padding:"8px 10px",color:T.text,fontSize:13,outline:"none",boxSizing:"border-box"}}/>
                      </div>
                    </div>
                    <div style={{display:"flex",gap:6}}>
                      <button onClick={()=>registrarAbonoBiss(b.id)} style={{flex:1,background:"rgba(5,150,105,.2)",border:"0.5px solid rgba(5,150,105,.4)",color:"#059669",padding:"8px",borderRadius:7,cursor:"pointer",fontSize:12,fontWeight:500}}>✓ Confirmar abono</button>
                      <button onClick={()=>setBissAbonoId(null)} style={{background:"none",border:`0.5px solid ${T.border}`,color:T.textSub,padding:"8px 12px",borderRadius:7,cursor:"pointer",fontSize:12}}>Cancelar</button>
                    </div>
                  </div>
                :<div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                    <button onClick={()=>{setBissAbonoId(b.id);setBissAbonoMonto(b.interesPorPeriodo.toFixed(2));setBissAbonoTipo("interes");}} style={{flex:1,background:"rgba(5,150,105,.15)",border:"0.5px solid rgba(5,150,105,.4)",color:"#059669",padding:"7px",borderRadius:7,cursor:"pointer",fontSize:11,fontWeight:500}}>💵 Registrar abono</button>
                    <button onClick={()=>{setEditBissId(b.id);setModal("editBiss");}} style={{background:"none",border:`0.5px solid ${T.border}`,color:T.textSub,padding:"7px 10px",borderRadius:7,cursor:"pointer",fontSize:11}}>✏️</button>
                    <a href={`https://wa.me/${b.telefono?.replace(/[^0-9]/g,"")}?text=${whatsappMsg}`} target="_blank" rel="noopener noreferrer"
                      style={{background:"rgba(37,211,102,.15)",border:"0.5px solid rgba(37,211,102,.4)",color:"#25d166",padding:"7px 10px",borderRadius:7,cursor:"pointer",fontSize:11,fontWeight:500,textDecoration:"none",display:"flex",alignItems:"center",gap:4}}>
                      📲 WhatsApp
                    </a>
                    <button onClick={()=>upd(d=>{d.biss=d.biss.filter(x=>x.id!==b.id);})} style={{background:"none",border:`0.5px solid ${T.borderLight}`,color:T.textDim,padding:"7px 10px",borderRadius:7,cursor:"pointer",fontSize:11}}>✕</button>
                  </div>}
            </Card>;
          })}
        </>}

        {/* REPORTES */}
        {tab==="reportes" && <>
          <div style={{fontSize:14,fontWeight:500,marginBottom:4}}>📄 Reportes y Estado de Cuenta</div>
          <div style={{fontSize:12,color:T.textSub,marginBottom:14}}>Genera y descarga un reporte detallado de cada sección. También puedes compartirlo por WhatsApp.</div>
          {[
            {id:"movimientos",label:"💸 Movimientos",icon:"💸",desc:"Ingresos, gastos y transacciones del período"},
            {id:"fijos",label:"📅 Gastos Fijos",icon:"📅",desc:"Todos tus compromisos mensuales fijos"},
            {id:"ahorros",label:"🏦 Ahorros",icon:"🏦",desc:"Estado actual de tus ahorros y metas"},
            {id:"bolsillo",label:"👜 Bolsillo",icon:"👜",desc:"Saldo y movimientos de tus bolsillos"},
            {id:"deudas",label:"📋 Deudas",icon:"📋",desc:"Deudas activas, cuotas e historial de pagos"},
            {id:"tarjetas",label:"💳 Tarjetas",icon:"💳",desc:"Consumo y estrategia de tarjetas"},
            {id:"biss",label:"🤝 BISS",icon:"🤝",desc:"Préstamos otorgados, abonos y ganancias"},
            {id:"general",label:"📊 Reporte General",icon:"📊",desc:"Resumen completo de todas las secciones"},
          ].map(rep=><Card key={rep.id}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <div>
                <div style={{fontSize:13,fontWeight:500}}>{rep.label}</div>
                <div style={{fontSize:11,color:T.textSub,marginTop:2}}>{rep.desc}</div>
              </div>
              <div style={{display:"flex",gap:8}}>
                <button onClick={()=>{
                  const html=generarReporteHTML(rep.id,db);
                  const blob=new Blob([html],{type:"text/html"});
                  const url=URL.createObjectURL(blob);
                  const a=document.createElement("a");
                  a.href=url;a.download=`reporte-${rep.id}-${today()}.html`;a.click();
                  URL.revokeObjectURL(url);
                  showToast(`Reporte ${rep.label} descargado ✓`);
                }} style={{background:T.blueBg,border:`0.5px solid ${T.blue}40`,color:T.blue,padding:"7px 13px",borderRadius:8,cursor:"pointer",fontSize:12,fontWeight:500}}>⬇️ Descargar</button>
              </div>
            </div>
          </Card>)}
          <div style={{background:T.bg2,borderRadius:8,padding:"10px 13px",fontSize:12,color:T.textSub,marginTop:4}}>
            💡 Los reportes se descargan como archivos HTML que puedes abrir en cualquier navegador, imprimir como PDF (Ctrl+P), o compartir por correo o WhatsApp.
          </div>
        </>}

        {/* ASESOR IA */}
        {tab==="asistente" && <Card style={{padding:0,overflow:"hidden"}}>
          <div style={{padding:"12px 14px",borderBottom:`0.5px solid ${T.borderLight}`,display:"flex",alignItems:"center",gap:10}}>
            <div style={{width:28,height:28,background:T.blueBg,borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",fontSize:14}}>🤖</div>
            <div><div style={{fontSize:13,fontWeight:500,color:T.blue}}>Asesor Financiero IA</div><div style={{fontSize:10,color:T.textSub}}>Basado en tus datos reales</div></div>
          </div>
          {aiChat.length===0&&<div style={{padding:14}}>
            <div style={{fontSize:10,color:T.textSub,marginBottom:8,letterSpacing:.8,textTransform:"uppercase"}}>Preguntas rápidas</div>
            <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
              {["¿Cómo están mis finanzas?","¿Qué tarjeta uso hoy?","¿Puedo hacer una compra grande?","¿Cuál deuda pago primero?","¿Cuánto debería ahorrar?","Simula si gasto $200 extra"].map(q=><button key={q} onClick={()=>sendAI(q)} style={{background:T.bg0,border:`0.5px solid ${T.border}`,color:T.textSub,padding:"5px 9px",borderRadius:14,fontSize:11,cursor:"pointer"}}>{q}</button>)}
            </div>
          </div>}
          <div ref={chatRef} style={{minHeight:240,maxHeight:360,overflowY:"auto",padding:12}}>
            {aiChat.map((m,i)=><div key={i} style={{marginBottom:10,display:"flex",flexDirection:m.role==="user"?"row-reverse":"row",gap:6}}>
              <div style={{maxWidth:"85%",background:m.role==="user"?T.blueBg:T.bg0,color:T.text,padding:"9px 12px",borderRadius:m.role==="user"?"14px 3px 14px 14px":"3px 14px 14px 14px",fontSize:13,lineHeight:1.65,border:`0.5px solid ${m.role==="user"?T.blue+"40":T.borderLight}`,whiteSpace:"pre-wrap"}}>{m.content}</div>
            </div>)}
            {aiLoading&&<div style={{display:"flex",gap:6}}><div style={{background:T.bg0,border:`0.5px solid ${T.borderLight}`,padding:"9px 12px",borderRadius:"3px 14px 14px 14px",color:T.blue,fontSize:13}}>Analizando... ✦</div></div>}
          </div>
          <div style={{padding:"9px 12px",borderTop:`0.5px solid ${T.borderLight}`,display:"flex",gap:8}}>
            <input value={aiInput} onChange={e=>setAiInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&!e.shiftKey&&sendAI()} placeholder="Pregunta sobre tus finanzas..." style={{flex:1,background:T.bg0,border:`0.5px solid ${T.border}`,borderRadius:9,padding:"9px 11px",color:T.text,fontSize:13,outline:"none"}}/>
            <button onClick={()=>sendAI()} disabled={aiLoading||!aiInput.trim()} style={{background:T.blueBg,border:`0.5px solid ${T.blue}50`,color:T.blue,padding:"9px 13px",borderRadius:9,cursor:"pointer",fontWeight:500,fontSize:14,opacity:aiLoading||!aiInput.trim()?0.4:1}}>➤</button>
          </div>
        </Card>}
      </div>
    </div>
  );
}
