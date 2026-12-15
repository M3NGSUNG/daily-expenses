'use client'
import {useEffect,useState} from 'react'
import {createClient} from '@supabase/supabase-js'
import {Home,PlusCircle,List,Settings} from 'lucide-react'
import {BarChart,Bar,XAxis,Tooltip,ResponsiveContainer} from 'recharts'
import {T} from './i18n'

const db=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL||'https://missing.supabase.co',process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY||'missing')
const RATE=4000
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
  <h1 className="text-2xl font-bold">Daily Expenses</h1>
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

 const item=r=><li key={r.id} className="card">
  <details><summary className="flex justify-between gap-2"><span>{r.title}<small className="block opacity-60">{day(r)}, {t.cats[r.category]}</small></span><b className="whitespace-nowrap">{fmt(+r.amount,r.currency)}</b></summary>
  <p className="text-sm">{local(new Date(r.spent_at)).replace('T',' ')}, {t.methods[['Cash','ABA','ACLEDA','Wing','Other'].indexOf(r.method)]}<br/>{r.notes}</p>
  <button className="p-3 text-teal-600" onClick={()=>{setEdit(r);setTab('add')}}>{t.edit}</button><button className="p-3 text-red-500" onClick={()=>remove(r)}>{t.del}</button></details></li>

 const found=rows.filter(r=>(r.title+' '+r.notes).toLowerCase().includes(q.toLowerCase())&&(cat===''||r.category===+cat)&&(!cur||r.currency===cur)&&(!date||day(r)===date))
 if(asc)found.reverse()

 return <main className="mx-auto max-w-2xl space-y-3 px-4 pt-[calc(env(safe-area-inset-top)+1rem)] pb-[calc(env(safe-area-inset-bottom)+6rem)]">
  <p role="status" className="text-center text-teal-600" onClick={()=>setMsg('')}>{busy?t.loading:msg}</p>
  {tab==='home'&&<>
   <div className="grid grid-cols-2 gap-3">
    {[[t.today,rows.filter(r=>day(r)===today)],[t.week,rows.filter(r=>day(r)>=monday&&day(r)<=today)],[t.month,month],[t.total,rows]].map(([l,list]:any)=><div className="card" key={l}>{l}{both(list)}</div>)}
    <div className="card">{t.count}<b className="block text-xl">{rows.length}</b></div>
    <div className="card">{t.left}<b className="block text-xl">{budget?fmt((budget-sum(month,'USD'))*(show==='USD'?1:RATE)):'—'}</b></div>
   </div>
   {used>=.8&&<p role="alert" className="card !bg-amber-200 text-slate-900">{used>1?t.over:t.warn}</p>}
   <button className="btn w-full" onClick={()=>{setEdit(null);setTab('add')}}>+ {t.add}</button>
   <div className="card"><select className="field" value={range} onChange={e=>setRange(e.target.value)}><option value="days">{t.days}</option><option value="months">{t.months}</option></select>
    <div className="h-44"><ResponsiveContainer><BarChart data={chart}><XAxis dataKey="name" fontSize={11}/><Tooltip formatter={(v:any)=>fmt(v)}/><Bar dataKey="value" name={t.amount} fill="#0d9488" radius={4}/></BarChart></ResponsiveContainer></div></div>
   <div className="card"><h2 className="font-bold">{t.bycat} ({t.month})</h2>{t.cats.map((c,i)=>{const v=sum(month.filter(r=>r.category===i));return v>0&&<div key={c}><div className="flex justify-between"><span>{c}</span><span>{fmt(v)}</span></div><progress className="w-full accent-teal-600" max={sum(month)} value={v}/></div>})}</div>
   <h2 className="font-bold">{t.recent}</h2><ul className="space-y-2">{rows.slice(0,5).map(item)}</ul>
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
  <nav className="fixed inset-x-0 bottom-0 flex border-t border-slate-300 bg-white pb-[env(safe-area-inset-bottom)] dark:border-slate-700 dark:bg-slate-800">
   {[['home',Home],['add',PlusCircle],['history',List],['settings',Settings]].map(([k,I]:any)=><button key={k} aria-current={tab===k} className={'flex flex-1 flex-col items-center py-2 text-xs '+(tab===k?'text-teal-600':'')} onClick={()=>{setEdit(null);setMsg('');setTab(k)}}><I/>{t[k]}</button>)}</nav>
 </main>
}
