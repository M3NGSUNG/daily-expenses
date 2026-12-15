'use client'
import {useEffect,useState} from 'react'
import {createClient} from '@supabase/supabase-js'
import {Home,PlusCircle,List,Settings} from 'lucide-react'
import {BarChart,Bar,XAxis,Tooltip,ResponsiveContainer} from 'recharts'
import {T} from './i18n'

const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL||'https://missing.supabase.co',process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY||'missing')
const RATE=4000
const ICON=['🍜','🛵','🛍️','💡','🎬','💊','📚','🛒','✈️','✨']
const TINT=['#f97316','#0ea5e9','#ec4899','#eab308','#8b5cf6','#ef4444','#6366f1','#22c55e','#14b8a6','#64748b']
const local=(d=new Date())=>new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16)

export default function App(){
 const [user,setUser]=useState<any>(undefined),[rows,setRows]=useState<any[]>([]),[tab,setTab]=useState('home'),[edit,setEdit]=useState<any>(null)
 const [msg,setMsg]=useState(''),[busy,setBusy]=useState(false),[q,setQ]=useState(''),[cat,setCat]=useState(''),[cur,setCur]=useState(''),[date,setDate]=useState(''),[asc,setAsc]=useState(false),[range,setRange]=useState('days')
 const p=user?.user_metadata||{},lang=p.lang||'en',show=p.cur||'USD',t=T[lang]

 useEffect(()=>{db.auth.getSession().then(r=>setUser(r.data.session?.user||null))
  const {data}=db.auth.onAuthStateChange((_,s)=>setUser(s?.user||null));return ()=>data.subscription.unsubscribe()},[])
 async function load(){setBusy(true);let all=[]
  for(let i=0;;i+=1000){const {data,error}=await db.from('expenses').select('*').order('spent_at',{ascending:false}).order('id').range(i,i+999)
   if(error){setMsg(error.message);break}all=all.concat(data);if(data.length<1000)break}
  setRows(all);setBusy(false)}
 useEffect(()=>{if(user?.id)load();else setRows([])},[user?.id])
 useEffect(()=>{document.documentElement.classList.toggle('dark',!!p.dark);document.documentElement.lang=lang},[p.dark,lang])
 const pref=async(o)=>{const {error}=await db.auth.updateUser({data:o});if(error)setMsg(error.message)}

 if(user===undefined)return <p className="p-8 text-center">Loading…</p>
 if(!user)return <form className="mx-auto max-w-sm space-y-3 p-6 pt-20" onSubmit={async e=>{e.preventDefault()
   const f=new FormData(e.currentTarget),c={email:String(f.get('email')),password:String(f.get('password'))}
   const up=(e.nativeEvent as any).submitter?.value==='up'
   const {data,error}=up?await db.auth.signUp(c):await db.auth.signInWithPassword(c)
   setMsg(error?error.message:up&&!data.session?T.en.check:'')}}>
  <div className="hero text-center"><p className="text-5xl">💸</p><h1 className="text-2xl font-bold">Daily Expenses</h1><p>$ USD &amp; ៛ KHR</p></div>
  <input className="field" name="email" type="email" placeholder="Email" required/>
  <input className="field" name="password" type="password" placeholder="Password" minLength={8} required/>
  <button className="btn w-full" value="in">Sign in</button>
  <button className="w-full p-3" value="up">Create account</button>
  <p role="status">{msg}</p></form>

 const conv=(r,c)=>r.currency===c?+r.amount:c==='KHR'?r.amount*RATE:r.amount/RATE
 const sum=(l,c=show)=>l.reduce((s,r)=>s+conv(r,c),0)
 const fmt=(v,c=show)=>c==='USD'?'$'+v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}):Math.round(v).toLocaleString('en-US')+' ៛'
 const both=l=><><b className="block text-xl">{fmt(sum(l))}</b><span className="text-sm opacity-70">{fmt(sum(l,show==='USD'?'KHR':'USD'),show==='USD'?'KHR':'USD')}</span></>
 const day=r=>local(new Date(r.spent_at)).slice(0,10)
 const now=new Date(),today=local().slice(0,10)
 const monday=local(new Date(now.getFullYear(),now.getMonth(),now.getDate()-(now.getDay()+6)%7)).slice(0,10)
 const month=rows.filter(r=>day(r).startsWith(today.slice(0,7)))
 const budget=+p.budget||0,used=budget?sum(month,'USD')/budget:0
 const chart=Array.from({length:range==='days'?7:6},(_,i)=>{
  const back=(range==='days'?6:5)-i
  const d=range==='days'?new Date(now.getFullYear(),now.getMonth(),now.getDate()-back):new Date(now.getFullYear(),now.getMonth()-back,1)
  const key=local(d).slice(0,range==='days'?10:7)
  return {name:key.slice(5),value:+sum(rows.filter(r=>day(r).startsWith(key))).toFixed(2)}})

 async function save(e){e.preventDefault();const form=e.currentTarget,f=Object.fromEntries(new FormData(form)) as any
  const row={title:f.title.trim(),amount:+f.amount,currency:f.currency,category:+f.category,method:f.method,notes:f.notes.trim(),spent_at:new Date(f.at).toISOString()}
  if(!row.title||!(row.amount>0))return setMsg(t.amount+' / '+t.title+' ?')
  setBusy(true)
  const {error}=edit?await db.from('expenses').update(row).eq('id',edit.id):await db.from('expenses').insert(row)
  setBusy(false);if(error)return setMsg(error.message)
  setMsg(t.saved);setEdit(null);form.reset();await load();setTab('home')}
 async function remove(r){if(!confirm(t.sure))return
  const {error}=await db.from('expenses').delete().eq('id',r.id);if(error)return setMsg(error.message);load()}
 function csv(){const esc=v=>'"'+String(v).replace(/^[=+\-@]/,"'$&").replace(/"/g,'""')+'"'
  const text='\ufeff'+[['Date','Title','Category','Method','Amount','Currency','USD','KHR','Notes'],...rows.map(r=>[local(new Date(r.spent_at)),r.title,t.cats[r.category],r.method,r.amount,r.currency,conv(r,'USD'),conv(r,'KHR'),r.notes])].map(l=>l.map(esc).join(',')).join('\n')
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/csv'}));a.download='expenses.csv';a.click()}

 const badge=i=><span className="grid size-11 shrink-0 place-items-center rounded-2xl text-xl" style={{background:TINT[i]+'26'}}>{ICON[i]}</span>
 const item=r=><li key={r.id} className="card !p-3">
  <details><summary className="flex list-none items-center gap-3">{badge(r.category)}<span className="min-w-0 flex-1 truncate">{r.title}<small className="block opacity-60">{day(r)}, {t.cats[r.category]}</small></span><b className="whitespace-nowrap">{fmt(+r.amount,r.currency)}</b></summary>
  <p className="pt-2 text-sm">{local(new Date(r.spent_at)).replace('T',' ')}, {t.methods[['Cash','ABA','ACLEDA','Wing','Other'].indexOf(r.method)]}<br/>{r.notes}</p>
  <button className="p-3 text-violet-500" onClick={()=>{setEdit(r);setTab('add')}}>{t.edit}</button><button className="p-3 text-red-500" onClick={()=>remove(r)}>{t.del}</button></details></li>

 const found=rows.filter(r=>(r.title+' '+r.notes).toLowerCase().includes(q.toLowerCase())&&(cat===''||r.category===+cat)&&(!cur||r.currency===cur)&&(!date||day(r)===date))
 if(asc)found.reverse()

 return <main className="mx-auto max-w-2xl space-y-3 px-4 pt-[calc(env(safe-area-inset-top)+1rem)] pb-[calc(env(safe-area-inset-bottom)+6rem)]">
  <p role="status" className="text-center text-violet-500" onClick={()=>setMsg('')}>{busy?t.loading:msg}</p>
  {tab==='home'&&<>
   <section className="hero">
    <p className="opacity-80">{t.month}</p>
    <p className="text-4xl font-bold break-words">{fmt(sum(month))}</p>
    <p className="opacity-80">{fmt(sum(month,show==='USD'?'KHR':'USD'),show==='USD'?'KHR':'USD')}</p>
    {budget>0&&<div className="mt-4"><div className="h-3 overflow-hidden rounded-full bg-white/25"><div className={'h-full rounded-full '+(used>1?'bg-red-400':'bg-amber-300')} style={{width:Math.min(used,1)*100+'%'}}/></div>
     <p className="mt-1 flex justify-between gap-2 text-sm"><span>{t.left}</span><b>{fmt((budget-sum(month,'USD'))*(show==='USD'?1:RATE))}</b></p></div>}
   </section>
   {used>=.8&&<p role="alert" className="rounded-2xl bg-amber-200 p-3 text-slate-900">⚠️ {used>1?t.over:t.warn}</p>}
   <div className="grid grid-cols-2 gap-3">
    {[['☀️',t.today,rows.filter(r=>day(r)===today)],['📅',t.week,rows.filter(r=>day(r)>=monday&&day(r)<=today)],['💰',t.total,rows]].map(([icon,l,list]:any)=><div className="card" key={l}>{icon} {l}{both(list)}</div>)}
    <div className="card">🧾 {t.count}<b className="block text-3xl">{rows.length}</b></div>
   </div>
   <div className="card">
    <div className="mb-2 flex gap-1 rounded-2xl bg-violet-500/10 p-1">{['days','months'].map(k=><button key={k} aria-pressed={range===k} onClick={()=>setRange(k)} className={'flex-1 rounded-xl py-1 text-sm '+(range===k?'bg-violet-600 text-white':'')}>{t[k]}</button>)}</div>
    <div className="h-44"><ResponsiveContainer><BarChart data={chart}><XAxis dataKey="name" fontSize={11} axisLine={false} tickLine={false}/><Tooltip formatter={(v:any)=>fmt(v)} cursor={false} contentStyle={{color:'#17163a',borderRadius:12}}/><Bar dataKey="value" name={t.amount} fill="#8b5cf6" radius={8}/></BarChart></ResponsiveContainer></div></div>
   <div className="card space-y-3"><h2 className="font-bold">{t.bycat} ({t.month})</h2>{!month.length&&<p className="opacity-60">{t.empty}</p>}{t.cats.map((c,i)=>{const v=sum(month.filter(r=>r.category===i));return v>0&&<div key={c} className="flex items-center gap-3">{badge(i)}<div className="flex-1"><div className="flex justify-between gap-2"><span>{c}</span><b>{fmt(v)}</b></div><div className="h-2 rounded-full" style={{width:v/sum(month)*100+'%',background:TINT[i]}}/></div></div>})}</div>
   <h2 className="font-bold">{t.recent}</h2><ul className="space-y-2">{rows.length?rows.slice(0,5).map(item):<li className="card">{t.empty}</li>}</ul>
  </>}
  {tab==='add'&&<form key={edit?.id||'new'} onSubmit={save} className="space-y-3">
   <input className="field" name="title" placeholder={t.title} maxLength={100} required defaultValue={edit?.title}/>
   <div className="flex gap-2"><input className="field" name="amount" type="number" inputMode="decimal" step="0.01" min="0.01" placeholder={t.amount} required defaultValue={edit?.amount}/>
    <select className="field !w-28" name="currency" defaultValue={edit?.currency||show}><option>USD</option><option>KHR</option></select></div>
   <select className="field" name="category" defaultValue={edit?.category??0}>{t.cats.map((c,i)=><option key={c} value={i}>{c}</option>)}</select>
   <select className="field" name="method" defaultValue={edit?.method||'Cash'}>{['Cash','ABA','ACLEDA','Wing','Other'].map((m,i)=><option key={m} value={m}>{t.methods[i]}</option>)}</select>
   <input className="field" name="at" type="datetime-local" required defaultValue={local(edit?new Date(edit.spent_at):new Date())}/>
   <textarea className="field" name="notes" placeholder={t.notes} defaultValue={edit?.notes}/>
   <button className="btn w-full" disabled={busy}>{t.save}</button></form>}
  {tab==='history'&&<>
   <input className="field" placeholder={t.search} value={q} onChange={e=>setQ(e.target.value)}/>
   <div className="grid grid-cols-2 gap-2">
    <input className="field" type="date" value={date} onChange={e=>setDate(e.target.value)}/>
    <select className="field" value={cat} onChange={e=>setCat(e.target.value)}><option value="">{t.all}</option>{t.cats.map((c,i)=><option key={c} value={i}>{c}</option>)}</select>
    <select className="field" value={cur} onChange={e=>setCur(e.target.value)}><option value="">USD + KHR</option><option>USD</option><option>KHR</option></select>
    <button className="field" onClick={()=>setAsc(!asc)}>{asc?t.oldest:t.newest}</button></div>
   <div className="card">{both(found)}</div>
   <ul className="space-y-2">{found.length?found.map(item):<li>{t.empty}</li>}</ul></>}
  {tab==='settings'&&<div className="space-y-3">
   <select className="field" value={lang} onChange={e=>pref({lang:e.target.value})}><option value="en">🇺🇸 English</option><option value="km">🇰🇭 ខ្មែរ</option></select>
   <label className="block">{t.display}<select className="field" value={show} onChange={e=>pref({cur:e.target.value})}><option>USD</option><option>KHR</option></select></label>
   <label className="block">{t.budget} (USD)<input className="field" type="number" min="0" key={budget} defaultValue={budget||''} onBlur={e=>pref({budget:Math.max(0,+e.target.value)})}/></label>
   <p>$1 = 4,000 ៛</p>
   <label className="card flex justify-between">{t.dark}<input type="checkbox" checked={!!p.dark} onChange={e=>pref({dark:e.target.checked})}/></label>
   <button className="btn w-full" onClick={csv}>{t.csv}</button>
   <button className="w-full p-3 text-red-500" onClick={()=>db.auth.signOut()}>{t.out}</button></div>}
  <nav className="fixed inset-x-0 bottom-0 flex items-end bg-white/90 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_#0000001a] backdrop-blur dark:bg-[#1b1a38]/90">
   {[['home',Home],['history',List],['add',PlusCircle],['settings',Settings]].map(([k,I]:any)=><button key={k} aria-current={tab===k} className={'flex flex-1 flex-col items-center py-2 text-xs '+(tab===k?'font-bold text-violet-500':'opacity-70')} onClick={()=>{setEdit(null);setMsg('');setTab(k)}}>{k==='add'?<span className="-mt-7 grid size-14 place-items-center rounded-full bg-linear-to-br from-violet-600 to-fuchsia-500 text-white shadow-lg"><I size={30}/></span>:<I/>}{t[k]}</button>)}
  </nav>
 </main>
}
