import { useCallback, useEffect, useRef, useState } from 'react'
import { Trophy, Flag, Clock3, Users, CalendarDays, Plus, Pencil, Trash2, Menu, X } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import { supabase } from './supabase'

const blank = { circuit:'', race_date:'', hours:'', pilots:'', position:'' }
const number = new Intl.NumberFormat('es-ES', { maximumFractionDigits:2 })
const fields = 'id,circuit,race_date,hours,pilots,position,created_by,created_at'

export default function Palmares({ userId, onOpenMenu }) {
  const [results,setResults] = useState([])
  const [loading,setLoading] = useState(true)
  const [error,setError] = useState('')
  const [form,setForm] = useState(blank)
  const [editing,setEditing] = useState(null)
  const [open,setOpen] = useState(false)
  const [busy,setBusy] = useState(false)
  const [formError,setFormError] = useState('')
  const revision = useRef(0)
  const load = useCallback(async () => {
    const current = ++revision.current
    const { data,error } = await supabase.from('race_results').select(fields)
      .order('race_date',{ascending:false,nullsFirst:false}).order('created_at',{ascending:false})
    if(current!==revision.current) return
    if(error) setError('No se pudo cargar el palmarés. '+error.message)
    else { setResults(data||[]); setError('') }
    setLoading(false)
  },[])
  useEffect(()=>{
    load()
    const channel=supabase.channel('palmares-'+userId)
      .on('postgres_changes',{event:'*',schema:'public',table:'race_results'},load)
      .subscribe(status=>{if(status==='SUBSCRIBED')load()})
    return ()=>{revision.current++;supabase.removeChannel(channel)}
  },[userId,load])
  function openForm(result=null){
    setEditing(result)
    setForm(result?{circuit:result.circuit,race_date:result.race_date||'',hours:String(result.hours),pilots:result.pilots,position:String(result.position)}:blank)
    setFormError('');setOpen(true)
  }
  function change(e){setForm(prev=>({...prev,[e.target.name]:e.target.value}))}
  async function save(e){
    e.preventDefault();setFormError('')
    const record={circuit:form.circuit.trim(),race_date:form.race_date||null,hours:Number(form.hours),pilots:form.pilots.trim(),position:Number(form.position)}
    if(!record.circuit||!record.pilots||!Number.isInteger(record.position)||record.position<1||record.position>100000||!Number.isFinite(record.hours)||record.hours<=0||record.hours>168){
      setFormError('Revisa el circuito, los pilotos, la posición y las horas.');return
    }
    setBusy(true)
    try{
      const request=editing?supabase.from('race_results').update(record).eq('id',editing.id):supabase.from('race_results').insert(record)
      const {error}=await request.select('id').single()
      if(error) {setFormError('No se pudo guardar el resultado. '+error.message);return}
      setOpen(false);await load()
    }catch{setFormError('No se pudo conectar. Inténtalo de nuevo.')}
    finally{setBusy(false)}
  }
  async function remove(result){
    if(busy||!window.confirm('¿Eliminar el resultado de '+result.circuit+'?'))return
    setBusy(true)
    try{
      const {error}=await supabase.from('race_results').delete().eq('id',result.id).select('id').single()
      if(error) setError('No se pudo eliminar el resultado. '+error.message)
      else await load()
    }catch{setError('No se pudo conectar. Inténtalo de nuevo.')}
    finally{setBusy(false)}
  }
  return <>
    <header className="topbar topbar-branded">
      <button className="icon-btn menu-toggle" aria-label="Abrir menú" onClick={onOpenMenu}><Menu/></button>
      <div className="topbar-title"><p className="eyebrow topbar-team">LSK RACING TEAM</p><div className="mobile-brand-logos"><img className="lsk-logo" src={`${import.meta.env.BASE_URL}lsk-wordmark.webp`} alt="LSK Racing Team" width="1447" height="581"/></div><h1>Palmarés</h1></div>
      <img className="sws-logo topbar-sws-logo" src={`${import.meta.env.BASE_URL}sws-wordmark.webp`} alt="SWS · Sodi International Finals" width="1233" height="600"/>
      <button className="primary add-top" aria-label="Registrar resultado" onClick={()=>openForm()} disabled={busy}><Plus size={18}/> Registrar resultado</button>
    </header>
    <section className="content">
      <div className="palmares-stats">
        <article><Flag size={19}/><span>Carreras disputadas</span><strong>{loading?'—':results.length}</strong></article>
        <article><Trophy size={19}/><span>Victorias</span><strong>{loading?'—':results.filter(r=>r.position===1).length}</strong></article>
        <article><Trophy size={19}/><span>Podios</span><strong>{loading?'—':results.filter(r=>r.position<=3).length}</strong></article>
      </div>
      <section className="list-panel">
        <div className="panel-heading"><h3>Resultados de carreras</h3></div>
        {error&&<div className="error-banner" role="alert">{error}<button onClick={load}>Reintentar</button></div>}
        {loading?<p className="muted" role="status">Cargando resultados…</p>:results.length===0&&!error?<div className="empty"><div className="empty-icon"><Trophy/></div><b>El palmarés está vacío</b><span>Registra el primer resultado del equipo.</span><button className="secondary" onClick={()=>openForm()}>Registrar resultado</button></div>:<div className="palmares-grid">
          {results.map(r=><article className="palmares-result" key={r.id}>
            <div className={'palmares-position'+(r.position<=3?' podium p'+r.position:'')}><Trophy size={18}/><strong>P{r.position}</strong><span>POSICIÓN</span></div>
            <div className="palmares-info"><h4>{r.circuit}</h4>
              <div className="palmares-meta">{r.race_date&&<span><CalendarDays size={15}/>{format(parseISO(r.race_date),'dd MMM yyyy',{locale:es})}</span>}<span><Clock3 size={15}/>{number.format(Number(r.hours))} h</span></div>
              <div className="palmares-pilots"><Users size={16}/><div><span>Pilotos</span><p>{r.pilots}</p></div></div>
            </div>
            {r.created_by===userId&&<div className="event-actions"><button className="icon-btn" aria-label={'Editar '+r.circuit} onClick={()=>openForm(r)} disabled={busy}><Pencil size={15}/></button><button className="icon-btn danger" aria-label={'Eliminar '+r.circuit} onClick={()=>remove(r)} disabled={busy}><Trash2 size={15}/></button></div>}
          </article>)}
        </div>}
      </section>
      <footer>LSK RACING TEAM <span>·</span> ORGANIZACIÓN COMPARTIDA</footer>
    </section>
    {open&&<div className="modal-backdrop" onMouseDown={e=>{if(!busy&&e.target===e.currentTarget)setOpen(false)}}><form className="race-modal" onSubmit={save} role="dialog" aria-modal="true" aria-labelledby="palmares-form-title">
      <div className="modal-head"><h2 id="palmares-form-title">{editing?'Editar resultado':'Registrar resultado'}</h2><button className="icon-btn" type="button" aria-label="Cerrar" onClick={()=>setOpen(false)} disabled={busy}><X/></button></div>
      <div className="form-grid">
        <label className="wide">Circuito<input name="circuit" value={form.circuit} onChange={change} maxLength="200" required autoFocus placeholder="Nombre del circuito"/></label>
        <label>Posición final<input type="number" name="position" min="1" max="100000" step="1" required value={form.position} onChange={change} placeholder="1"/></label>
        <label>Horas de carrera<input type="number" name="hours" min="0.01" max="168" step="0.01" required value={form.hours} onChange={change} placeholder="6"/></label>
        <label className="wide">Fecha (opcional)<input type="date" name="race_date" value={form.race_date} onChange={change}/></label>
        <label className="wide">Pilotos participantes<textarea name="pilots" rows="4" maxLength="2000" required value={form.pilots} onChange={change} placeholder="Escribe los nombres de los pilotos que participaron"/></label>
      </div>
      {formError&&<p className="notice" role="alert">{formError}</p>}
      <div className="modal-foot"><button type="button" className="secondary" onClick={()=>setOpen(false)} disabled={busy}>Cancelar</button><button className="primary" disabled={busy}>{busy?'Guardando…':editing?'Guardar cambios':'Registrar resultado'}</button></div>
    </form></div>}
  </>
}
