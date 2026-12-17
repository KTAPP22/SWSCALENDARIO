import { useEffect, useState } from 'react'
import { Trophy, ExternalLink, Pencil } from 'lucide-react'
import { supabase } from './supabase'

const SOURCE = 'https://www.sodiwseries.com/es-es/rankings/global/2026/spain-c6/endurance-cup-2'
const formatNumber = new Intl.NumberFormat('es-ES',{maximumFractionDigits:2})
const formatDate = new Intl.DateTimeFormat('es-ES',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Madrid'})
const isValid = r => Number.isInteger(r?.position)&&r.position>0&&typeof r?.points==='number'&&Number.isFinite(r.points)&&r.points>=0&&r.updated_at&&Number.isFinite(Date.parse(r.updated_at))
const normalizeManual = r => r ? {...r,points:r.points===null?null:Number(r.points)} : null
const newest = (a,b) => !a||!a.updated_at||Date.parse(b?.updated_at)>=Date.parse(a.updated_at)?b:a
export default function SWSRanking(){
  const [official,setOfficial]=useState(null)
  const [manual,setManual]=useState(null)
  const [loading,setLoading]=useState(true)
  const [failed,setFailed]=useState(false)
  const [manualFailed,setManualFailed]=useState(false)
  const [editing,setEditing]=useState(false)
  const [position,setPosition]=useState('')
  const [points,setPoints]=useState('')
  const [saving,setSaving]=useState(false)
  const [error,setError]=useState('')
  const [message,setMessage]=useState('')
  useEffect(()=>{
    let active=true
    async function refreshOfficial(){
      try{
        const res=await fetch(import.meta.env.BASE_URL+'sws-ranking.json',{cache:'no-store'})
        if(!res.ok)throw Error('ranking unavailable')
        const next=await res.json()
        if(next.team!=='LSK RACING TEAM'||next.season!==2026||next.source!==SOURCE)throw Error('wrong ranking')
        if(active){setOfficial(next);setFailed(false)}
      }catch{if(active)setFailed(true)}
    }
    async function refreshManual(){
      try{
        const {data,error}=await supabase.from('sws_ranking_manual').select('position,points,updated_at').eq('id',1).single()
        if(error)throw error
        if(active){setManual(prev=>newest(prev,normalizeManual(data)));setManualFailed(false)}
      }catch{if(active)setManualFailed(true)}
    }
    async function refresh(){
      await Promise.all([refreshOfficial(),refreshManual()])
      if(active)setLoading(false)
    }
    refresh()
    const channel=supabase.channel('sws-ranking-manual-live').on('postgres_changes',{event:'UPDATE',schema:'public',table:'sws_ranking_manual',filter:'id=eq.1'},refreshManual).subscribe()
    const timer=setInterval(refresh,60*1000)
    window.addEventListener('focus',refresh)
    return()=>{active=false;clearInterval(timer);window.removeEventListener('focus',refresh);supabase.removeChannel(channel)}
  },[])
  const manualValid=isValid(manual), officialValid=isValid(official)
  const isManual=manualValid&&(!officialValid||Date.parse(manual.updated_at)>=Date.parse(official.updated_at))
  const ranking=isManual?manual:official
  const valid=isValid(ranking)
  const stale=valid&&!isManual&&(Date.now()-Date.parse(ranking.updated_at)>36*60*60*1000||failed)
  function startEdit(){
    setPosition(valid?String(ranking.position):'')
    setPoints(valid?String(ranking.points):'')
    setError('');setMessage('');setEditing(true)
  }
  async function save(e){
    e.preventDefault();setError('');setMessage('')
    const pos=Number(position),pts=Number(points)
    if(position.trim()===''||points.trim()===''||!Number.isInteger(pos)||pos<1||pos>10000000||!Number.isFinite(pts)||pts<0||pts>9999999999.99||Math.abs(pts*100-Math.round(pts*100))>0.001){
      setError('Introduce una posición válida y puntos positivos o cero, con hasta dos decimales.');return
    }
    setSaving(true)
    try{
      const {data,error}=await supabase.from('sws_ranking_manual').update({position:pos,points:pts}).eq('id',1).select('position,points,updated_at').single()
      if(error)throw error
      setManual(prev=>newest(prev,normalizeManual(data)));setManualFailed(false);setEditing(false);setMessage('Clasificación guardada.')
    }catch{setError('No se pudo guardar. Comprueba tu conexión e inténtalo de nuevo.')}
    finally{setSaving(false)}
  }
  return <section className="sws-ranking" aria-label="Clasificación SWS de LSK Racing Team">
    <img className="ranking-wordmark sws-logo" src={`${import.meta.env.BASE_URL}sws-wordmark.webp`} alt="SWS · Sodi International Finals" width="1233" height="600"/><div className="ranking-heading"><Trophy size={18}/><span>CLASIFICACIÓN SWS</span><button type="button" className="ranking-edit" aria-label="Editar clasificación" title="Editar clasificación" onClick={startEdit} disabled={loading||editing||saving}><Pencil size={14}/></button></div>
    <p className="ranking-team">LSK RACING TEAM</p>
    <p className="ranking-category">España · Endurance Cup 2026</p>
    <div className="ranking-stats">
      <div><small>POSICIÓN</small><strong>{valid?'#'+formatNumber.format(ranking.position):'—'}</strong></div>
      <div><small>PUNTOS</small><strong>{valid?formatNumber.format(ranking.points):'—'}</strong></div>
    </div>
    <p className="ranking-status" aria-live="polite">{loading?'Consultando clasificación…':valid?(isManual?'Registro manual · ':stale?'Último dato oficial · ':'Dato oficial · ')+formatDate.format(new Date(ranking.updated_at)):'Datos oficiales aún no verificados'}</p>
    {manualFailed&&<p className="ranking-status" role="status">No se pudo consultar el registro manual.</p>}
    {editing&&<form className="ranking-form" onSubmit={save}>
      <label>Posición nacional<input type="number" inputMode="numeric" min="1" max="10000000" step="1" required value={position} onChange={e=>setPosition(e.target.value)}/></label>
      <label>Puntos<input type="number" inputMode="decimal" min="0" max="9999999999.99" step="0.01" required value={points} onChange={e=>setPoints(e.target.value)}/></label>
      {error&&<p className="ranking-status ranking-error" role="alert">{error}</p>}
      <div className="ranking-form-actions"><button type="button" className="secondary" disabled={saving} onClick={()=>{setEditing(false);setError('')}}>Cancelar</button><button type="submit" className="primary" disabled={saving}>{saving?'Guardando…':'Guardar'}</button></div>
    </form>}
    {message&&<p className="ranking-status" role="status">{message}</p>}
    <a className="ranking-source" href={SOURCE} target="_blank" rel="noopener noreferrer">Clasificación oficial <ExternalLink size={12}/></a>
  </section>
}
