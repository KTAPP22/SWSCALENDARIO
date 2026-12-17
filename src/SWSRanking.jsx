import { useEffect, useState } from 'react'
import { Trophy, ExternalLink } from 'lucide-react'

const SOURCE = 'https://www.sodiwseries.com/es-es/rankings/global/2026/spain-c6/endurance-cup-2'
const formatNumber = new Intl.NumberFormat('es-ES')
const formatDate = new Intl.DateTimeFormat('es-ES',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Madrid'})
export default function SWSRanking(){
  const [ranking,setRanking]=useState(null)
  const [loading,setLoading]=useState(true)
  const [failed,setFailed]=useState(false)
  useEffect(()=>{
    let active=true
    async function refresh(){
      try{
        const res=await fetch(import.meta.env.BASE_URL+'sws-ranking.json',{cache:'no-store'})
        if(!res.ok)throw Error('ranking unavailable')
        const next=await res.json()
        if(next.team!=='LSK RACING TEAM'||next.season!==2026||next.source!==SOURCE)throw Error('wrong ranking')
        if(active){setRanking(next);setFailed(false)}
      }catch{if(active)setFailed(true)}
      finally{if(active)setLoading(false)}
    }
    refresh()
    const timer=setInterval(refresh,5*60*1000)
    window.addEventListener('focus',refresh)
    return()=>{active=false;clearInterval(timer);window.removeEventListener('focus',refresh)}
  },[])
  const valid=Number.isInteger(ranking?.position)&&ranking.position>0&&typeof ranking?.points==='number'&&Number.isFinite(ranking.points)&&ranking.points>=0&&ranking.updated_at&&Number.isFinite(Date.parse(ranking.updated_at))
  const stale=valid&&(Date.now()-Date.parse(ranking.updated_at)>36*60*60*1000||failed)
  return <section className="sws-ranking" aria-label="Clasificación SWS de LSK Racing Team">
    <div className="ranking-heading"><Trophy size={18}/><span>CLASIFICACIÓN SWS</span></div>
    <p className="ranking-team">LSK RACING TEAM</p>
    <p className="ranking-category">España · Endurance Cup 2026</p>
    <div className="ranking-stats">
      <div><small>POSICIÓN</small><strong>{valid?'#'+formatNumber.format(ranking.position):'—'}</strong></div>
      <div><small>PUNTOS</small><strong>{valid?formatNumber.format(ranking.points):'—'}</strong></div>
    </div>
    <p className="ranking-status" aria-live="polite">{loading?'Consultando clasificación…':valid?(stale?'Último dato disponible · ':'Actualizado · ')+formatDate.format(new Date(ranking.updated_at)):'Datos oficiales aún no verificados'}</p>
    <a className="ranking-source" href={SOURCE} target="_blank" rel="noopener noreferrer">Clasificación oficial <ExternalLink size={12}/></a>
  </section>
}
