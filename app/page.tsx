'use client'
import {useEffect,useRef,useState} from 'react'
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

 const scroller=useRef<HTMLDivElement>(null)
 useEffect(()=>{const el=scroller.current;if(el)el.scrollLeft=el.scrollWidth},[range,rows,tab])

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

 const km=lang==='km'
 const L=km?{cats:'គ្រប់គ្រងប្រភេទ',neu:'ប្រភេទថ្មី',name:'ឈ្មោះ',icon:'រូបតំណាង',color:'ពណ៌',budget:'ថវិកាប្រចាំខែ (USD)',spent:'បានចំណាយ',of:'ថវិកា',set:'កំណត់ថវិកា',create:'បង្កើត',sure:'លុបប្រភេទនេះមែនទេ?'}
  :{cats:'Categories',neu:'New category',name:'Name',icon:'Icon',color:'Color',budget:'Monthly budget (USD)',spent:'Spent',of:'Budget',set:'Set budget',create:'Create',sure:'Delete this category?'}
 const cats:any[]=p.cats||T.en.cats.map((_,i)=>({id:i,n:'',i:ICON[i],c:TINT[i],b:0}))
 const live=cats.filter(c=>!c.off)
 const byId=id=>cats.find(c=>c.id===id)||{id,n:'?',i:'✨',c:'#64748b',b:0}
 const name=c=>c.n||t.cats[c.id]||c.n
 async function saveCat(e,old){e.preventDefault();const form=e.currentTarget,f=new FormData(form),n=String(f.get('n')).trim()
  if(!n)return
  const c={id:old?old.id:Math.max(-1,...cats.map(x=>x.id))+1,n:old&&!old.n&&n===name(old)?'':n,i:String(f.get('i')).trim()||'✨',c:String(f.get('c')),b:Math.max(0,+f.get('b'))}
  await pref({cats:old?cats.map(x=>x.id===old.id?c:x):[...cats,c]});setMsg(t.saved);if(!old)form.reset()}
 const catForm=c=><form key={c?c.id:'new'+cats.length} onSubmit={e=>saveCat(e,c)} className="card space-y-2">
  <div className="flex gap-2"><input className="field !w-16 text-center" name="i" aria-label={L.icon} maxLength={4} defaultValue={c?c.i:'✨'}/><input className="field" name="n" placeholder={L.name} maxLength={30} required defaultValue={c?name(c):''}/><input className="h-12 w-12 shrink-0" type="color" name="c" aria-label={L.color} defaultValue={c?c.c:'#8b5cf6'}/></div>
  <label className="block text-sm">{L.budget}<input className="field" type="number" name="b" min="0" step="0.01" defaultValue={c?.b||''}/></label>
  <div className="flex gap-2"><button className="btn flex-1">{c?t.save:L.create}</button>{c&&live.length>1&&<button type="button" className="p-3 text-red-500" onClick={()=>confirm(L.sure)&&pref({cats:cats.map(x=>x.id===c.id?{...x,off:true}:x)})}>{t.del}</button>}</div></form>
 const conv=(r,c)=>r.currency===c?+r.amount:c==='KHR'?r.amount*RATE:r.amount/RATE
 const sum=(l,c=show)=>l.reduce((s,r)=>s+conv(r,c),0)
 const fmt=(v,c=show)=>c==='USD'?'$'+v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}):Math.round(v).toLocaleString('en-US')+' ៛'
 const both=l=><><b className="block text-xl">{fmt(sum(l))}</b><span className="text-sm opacity-70">{fmt(sum(l,show==='USD'?'KHR':'USD'),show==='USD'?'KHR':'USD')}</span></>
 const day=r=>local(new Date(r.spent_at)).slice(0,10)
 const now=new Date(),today=local().slice(0,10)
 const monday=local(new Date(now.getFullYear(),now.getMonth(),now.getDate()-(now.getDay()+6)%7)).slice(0,10)
 const month=rows.filter(r=>day(r).startsWith(today.slice(0,7)))
 const budget=+p.budget||0,used=budget?sum(month,'USD')/budget:0
 const first=rows.reduce((m,r)=>day(r)<m?day(r):m,today)
 const [fy,fm,fd]=first.split('-').map(Number),[my,mm,md]=monday.split('-').map(Number)
 const weekCount=Math.max(8,Math.ceil((Date.UTC(my,mm-1,md)-Date.UTC(fy,fm-1,fd))/6048e5)+1)
 const monthCount=Math.max(6,(now.getFullYear()-fy)*12+now.getMonth()+1-fm+1)
 const n=range==='days'?7:range==='weeks'?weekCount:monthCount
 const chart=Array.from({length:n},(_,i)=>{
  const back=n-1-i
  const d=range==='months'?new Date(now.getFullYear(),now.getMonth()-back,1):range==='weeks'?new Date(my,mm-1,md-back*7):new Date(now.getFullYear(),now.getMonth(),now.getDate()-back)
  const from=local(d).slice(0,10),to=range==='weeks'?local(new Date(d.getFullYear(),d.getMonth(),d.getDate()+6)).slice(0,10):from
  const list=rows.filter(r=>range==='months'?day(r).startsWith(from.slice(0,7)):day(r)>=from&&day(r)<=to)
  const name=range==='months'?from.slice(0,7):from.slice(5)
  return {name,label:range==='weeks'?from.slice(5)+' – '+to.slice(5):name,value:+sum(list).toFixed(2),count:list.length}})

 const titles=Array.from(new Set(rows.map(r=>r.title))).slice(0,60)
 function fillTitle(form:any,title:string,preset:boolean){
  const el=form.elements as any;el.title.value=title
  const last=rows.find(r=>r.title.toLowerCase()===title.toLowerCase())
  if(last){el.currency.value=last.currency;if(live.some(c=>c.id===last.category))el.category.value=last.category;if(!el.amount.value)el.amount.value=last.amount}
  else if(preset&&live.some(c=>c.id===0))el.category.value=0
  if(preset)el.amount.focus()}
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
  const text='\ufeff'+[['Date','Title','Category','Method','Amount','Currency','USD','KHR','Notes'],...rows.map(r=>[local(new Date(r.spent_at)),r.title,name(byId(r.category)),r.method,r.amount,r.currency,conv(r,'USD'),conv(r,'KHR'),r.notes])].map(l=>l.map(esc).join(',')).join('\n')
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/csv'}));a.download='expenses.csv';a.click()}

 const badge=i=><span className="grid size-11 shrink-0 place-items-center rounded-2xl text-xl" style={{background:byId(i).c+'26'}}>{byId(i).i}</span>
 const item=r=><li key={r.id} className="card !p-3">
  <details><summary className="flex list-none items-center gap-3">{badge(r.category)}<span className="min-w-0 flex-1 truncate">{r.title}<small className="block opacity-60">{day(r)}, {name(byId(r.category))}</small></span><b className="whitespace-nowrap">{fmt(+r.amount,r.currency)}</b></summary>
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
   <div className="card grid grid-cols-2 gap-2"><div>{L.spent} ({t.month})<b className="block text-xl">{fmt(sum(month))}</b></div>
    <div>{L.of}{budget?<b className="block text-xl">{fmt(budget*(show==='USD'?1:RATE))}</b>:<button className="block font-bold text-violet-500" onClick={()=>setTab('settings')}>{L.set}</button>}</div></div>
   {used>=.8&&<p role="alert" className="rounded-2xl bg-amber-200 p-3 text-slate-900">⚠️ {used>1?t.over:t.warn}</p>}
   <div className="grid grid-cols-2 gap-3">
    {[['☀️',t.today,rows.filter(r=>day(r)===today)],['📅',t.week,rows.filter(r=>day(r)>=monday&&day(r)<=today)],['💰',t.total,rows]].map(([icon,l,list]:any)=><div className="card" key={l}>{icon} {l}{both(list)}</div>)}
    <div className="card">🧾 {t.count}<b className="block text-3xl">{rows.length}</b></div>
   </div>
   <div className="card">
    <div className="mb-2 flex gap-1 rounded-2xl bg-violet-500/10 p-1">{['days','weeks','months'].map(k=><button key={k} aria-pressed={range===k} onClick={()=>setRange(k)} className={'flex-1 rounded-xl py-1 text-sm '+(range===k?'bg-violet-600 text-white':'')}>{k==='weeks'?(lang==='km'?'សប្តាហ៍':'Weeks'):k==='months'?(lang==='km'?'ខែ':'Months'):t[k]}</button>)}</div>
    <div ref={scroller} className="overflow-x-auto"><div className="h-44" style={{minWidth:chart.length*48}}><ResponsiveContainer><BarChart data={chart}><XAxis dataKey="name" fontSize={11} axisLine={false} tickLine={false}/><Tooltip formatter={(v:any)=>fmt(v)} cursor={false} contentStyle={{color:'#17163a',borderRadius:12}}/><Bar dataKey="value" name={t.amount} fill="#8b5cf6" radius={8}/></BarChart></ResponsiveContainer></div></div>
    <ul className="mt-2 max-h-56 overflow-y-auto text-sm">{chart.slice().reverse().map(c=><li key={c.label} className="flex justify-between gap-2 border-t border-slate-500/15 py-2"><span>{c.label}<span className="opacity-50"> ({c.count})</span></span><b>{fmt(c.value)}</b></li>)}</ul></div>
   <div className="card space-y-3"><h2 className="font-bold">{t.bycat} ({t.month})</h2>
    {!cats.some(c=>c.b>0&&!c.off)&&!month.length&&<p className="opacity-60">{t.empty}</p>}
    {cats.map(c=>{const list=month.filter(r=>r.category===c.id),usd=sum(list,'USD'),b=c.off?0:+c.b||0
     if(!list.length&&!b)return null
     const pct=b?usd/b*100:usd/sum(month,'USD')*100
     return <div key={c.id} className="flex items-center gap-3">{badge(c.id)}<div className="min-w-0 flex-1">
      <div className="flex justify-between gap-2"><span className="truncate">{name(c)}</span><b className="whitespace-nowrap">{fmt(sum(list))}</b></div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-500/15"><div className="h-full rounded-full" style={{width:Math.min(pct,100)+'%',background:b&&pct>100?'#ef4444':b&&pct>=80?'#f59e0b':c.c}}/></div>
      {b>0&&<small className={pct>100?'text-red-500':'opacity-60'}>{L.of}: {fmt(b*(show==='USD'?1:RATE))}, {Math.round(pct)}%{pct>100?' ⚠️':''}</small>}</div></div>})}
    <button className="w-full text-violet-500" onClick={()=>setTab('settings')}>{L.cats}</button></div>
   <h2 className="font-bold">{t.recent}</h2><ul className="space-y-2">{rows.length?rows.slice(0,5).map(item):<li className="card">{t.empty}</li>}</ul>
  </>}
  {tab==='add'&&<form key={edit?.id||'new'} onSubmit={save} className="space-y-3">
   <div className="flex flex-wrap gap-2">{(lang==='km'?['អាហារពេលព្រឹក','អាហារពេលថ្ងៃ','អាហារពេលល្ងាច','កាហ្វេ']:['Breakfast','Lunch','Dinner','Coffee']).map(x=><button type="button" key={x} className="rounded-full bg-violet-500/15 px-3 py-1 text-sm" onClick={e=>fillTitle(e.currentTarget.form,x,true)}>{x}</button>)}</div>
   <input className="field" name="title" list="titles" autoComplete="off" placeholder={t.title} maxLength={100} required defaultValue={edit?.title} onInput={e=>!edit&&fillTitle(e.currentTarget.form,e.currentTarget.value,false)}/>
   <datalist id="titles">{titles.map(x=><option key={x} value={x}/>)}</datalist>
   <div className="flex gap-2"><input className="field" name="amount" type="number" inputMode="decimal" step="0.01" min="0.01" placeholder={t.amount} required defaultValue={edit?.amount}/>
    <select className="field !w-28" name="currency" defaultValue={edit?.currency||show}><option>USD</option><option>KHR</option></select></div>
   <select className="field" name="category" defaultValue={edit?.category??live[0]?.id}>{cats.filter(c=>!c.off||c.id===edit?.category).map(c=><option key={c.id} value={c.id}>{c.i} {name(c)}</option>)}</select>
   <select className="field" name="method" defaultValue={edit?.method||'Cash'}>{['Cash','ABA','ACLEDA','Wing','Other'].map((m,i)=><option key={m} value={m}>{t.methods[i]}</option>)}</select>
   <input className="field" name="at" type="datetime-local" required defaultValue={local(edit?new Date(edit.spent_at):new Date())}/>
   <textarea className="field" name="notes" placeholder={t.notes} defaultValue={edit?.notes}/>
   <button className="btn w-full" disabled={busy}>{t.save}</button></form>}
  {tab==='history'&&<>
   <input className="field" placeholder={t.search} value={q} onChange={e=>setQ(e.target.value)}/>
   <div className="grid grid-cols-2 gap-2">
    <input className="field" type="date" value={date} onChange={e=>setDate(e.target.value)}/>
    <select className="field" value={cat} onChange={e=>setCat(e.target.value)}><option value="">{t.all}</option>{cats.map(c=><option key={c.id} value={c.id}>{c.i} {name(c)}</option>)}</select>
    <select className="field" value={cur} onChange={e=>setCur(e.target.value)}><option value="">USD + KHR</option><option>USD</option><option>KHR</option></select>
    <button className="field" onClick={()=>setAsc(!asc)}>{asc?t.oldest:t.newest}</button></div>
   <div className="card">{both(found)}</div>
   <ul className="space-y-2">{found.length?found.map(item):<li>{t.empty}</li>}</ul></>}
  {tab==='settings'&&<div className="space-y-3">
   <select className="field" value={lang} onChange={e=>pref({lang:e.target.value})}><option value="en">🇺🇸 English</option><option value="km">🇰🇭 ខ្មែរ</option></select>
   <label className="block">{t.display}<select className="field" value={show} onChange={e=>pref({cur:e.target.value})}><option>USD</option><option>KHR</option></select></label>
   <label className="block">{t.budget} (USD)<input className="field" type="number" min="0" key={budget} defaultValue={budget||''} onBlur={e=>pref({budget:Math.max(0,+e.target.value)})}/></label>
   <p>$1 = 4,000 ៛</p>
   <h2 className="font-bold">{L.cats}</h2>
   {live.map(c=><details key={c.id} className="card"><summary className="flex list-none items-center gap-3">{badge(c.id)}<span className="flex-1">{name(c)}</span>✏️</summary><div className="pt-3">{catForm(c)}</div></details>)}
   <h3 className="font-bold">+ {L.neu}</h3>{catForm(null)}
   <label className="card flex justify-between">{t.dark}<input type="checkbox" checked={!!p.dark} onChange={e=>pref({dark:e.target.checked})}/></label>
   <button className="btn w-full" onClick={csv}>{t.csv}</button>
   <button className="w-full p-3 text-red-500" onClick={()=>db.auth.signOut()}>{t.out}</button></div>}
  <nav className="fixed inset-x-0 bottom-0 flex items-end bg-white/90 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_#0000001a] backdrop-blur dark:bg-[#1b1a38]/90">
   {[['home',Home],['history',List],['add',PlusCircle],['settings',Settings]].map(([k,I]:any)=><button key={k} aria-current={tab===k} className={'flex flex-1 flex-col items-center py-2 text-xs '+(tab===k?'font-bold text-violet-500':'opacity-70')} onClick={()=>{setEdit(null);setMsg('');setTab(k)}}>{k==='add'?<span className="-mt-7 grid size-14 place-items-center rounded-full bg-linear-to-br from-violet-600 to-fuchsia-500 text-white shadow-lg"><I size={30}/></span>:<I/>}{t[k]}</button>)}
  </nav>
 </main>
}
