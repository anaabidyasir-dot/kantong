'use strict';
const KEY='kantong.v1',EXP=['Makan','Transport','Kos & listrik','Kuliah','Hiburan','Lainnya'],INC=['Kiriman orang tua','Kerja sampingan','Beasiswa','Lainnya'];
const COL=['#e4572e','#2a7de1','#0f8b6d','#d99a0b','#c2467a','#6b7a8f'],DAY=['Min','Sen','Sel','Rab','Kam','Jum','Sab'];
const col=(c,ty)=>ty==='in'?'#12805f':COL[EXP.includes(c)?EXP.indexOf(c):Array.from(c).reduce((n,x)=>n+x.charCodeAt(0),0)%COL.length];
const blank=()=>({tx:[],bud:Object.create(null),hiddenBudgets:[],categories:{out:[...EXP],in:[...INC]},goals:[],debts:[],tasks:[],next:''});
const num=v=>{v=Number(v);return Number.isFinite(v)&&v>=0?Math.min(Math.floor(v),1e12):0};
const str=(v,n=80)=>String(v==null?'':v).slice(0,n);
const catName=v=>str(v,50).trim();
const sameCat=(a,b)=>a.toLocaleLowerCase('id-ID')===b.toLocaleLowerCase('id-ID');
const uniqueCats=values=>[...new Set(values.map(catName).filter(Boolean))];
const dt=v=>{if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return '';const d=new Date(v+'T00:00:00');return Number.isNaN(d.getTime())||d.getFullYear()!==Number(v.slice(0,4))||d.getMonth()+1!==Number(v.slice(5,7))||d.getDate()!==Number(v.slice(8,10))?'':v};
const tm=v=>typeof v==='string'&&/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(v)?v:'';
function monthWeekRange(month,week){
 if(typeof month!=='string'||!/^([0-9]{4})-(0[1-9]|1[0-2])$/.test(month)||!Number.isInteger(week)||week<1||week>4)return null;
 const [year,monthNumber]=month.split('-').map(Number);
 const monthEnd=new Date(Date.UTC(year,monthNumber,0)).getUTCDate();
 const firstDay=(week-1)*7+1;
 const lastDay=week===4?monthEnd:Math.min(week*7,monthEnd);
 if(firstDay>monthEnd)return null;
 const iso=day=>month+'-'+String(day).padStart(2,'0');
 return {start:iso(firstDay),end:iso(lastDay),firstDay,lastDay};
}
function aggregateTimedExpenses(entries,date){
 if(!Array.isArray(entries)||typeof date!=='string')return [];
 const grouped=new Map();
 entries.forEach(entry=>{
  if(!entry||entry.date!==date||entry.type!=='out'||entry.savingsDeposit===true||!tm(entry.time))return;
  const amount=Number(entry.amt);
  if(!Number.isFinite(amount)||amount<=0)return;
  const point=grouped.get(entry.time)||{time:entry.time,amount:0,count:0};
  point.amount+=amount;
  point.count+=1;
  grouped.set(entry.time,point);
 });
 return [...grouped.values()].sort((a,b)=>a.time.localeCompare(b.time));
}
function clean(d){
 const b=blank();
 if(!d||typeof d!=='object'||Array.isArray(d))return b;
 const A=x=>Array.isArray(x)?x.slice(0,5000).filter(v=>v&&typeof v==='object'&&!Array.isArray(v)):[];
 b.tx=A(d.tx).map((t,i)=>{
  const type=t.type==='in'?'in':'out';
  const receipt = typeof t.receipt === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(t.receipt) ? {receipt:t.receipt} : {};
  const receiptMeta = receipt.receipt && ['image/jpeg','image/png','application/pdf'].includes(t.receiptMime) ? {receiptMime:t.receiptMime} : {};
  const time=tm(t.time);
  const rawCategory=catName(t.cat)||'Lainnya';
  const savingsDeposit=t.savingsDeposit===true&&type==='out'&&sameCat(rawCategory,'Tabungan')&&typeof t.goalId==='string'&&!!t.goalId;
  const goalId=savingsDeposit?str(t.goalId,40):'';
  return{...receipt,...receiptMeta,...(time?{time}:{}),...(savingsDeposit?{savingsDeposit:true,goalId}:{}),id:str(t.id,40)||'tx-'+i,date:dt(t.date),type,cat:savingsDeposit?'Tabungan':rawCategory,amt:num(t.amt),title:str(t.title,80).trim(),note:str(t.note,240)};
 }).filter(t=>t.date&&t.amt>0);
 if(d.bud&&typeof d.bud==='object'&&!Array.isArray(d.bud))for(const [c,v] of Object.entries(d.bud).slice(0,500)){const name=catName(c);if(name&&num(v)>0)b.bud[name]=num(v)}
 for(const type of ['out','in']){
  const defaults=type==='out'?EXP:INC;
  const stored=Array.isArray(d.categories?.[type])?d.categories[type].filter(x=>typeof x==='string').slice(0,500):defaults;
  b.categories[type]=uniqueCats([...stored,...(type==='out'?Object.keys(b.bud):[]),...b.tx.filter(t=>t.type===type).map(t=>t.cat)]);
  if(!b.categories[type].length)b.categories[type]=[...defaults];
 }
 if(Array.isArray(d.hiddenBudgets)){
  b.hiddenBudgets=uniqueCats(d.hiddenBudgets.filter(x=>typeof x==='string').slice(0,5000)).filter(c=>b.categories.out.includes(c));
  for(const c of b.hiddenBudgets)delete b.bud[c];
 }
 b.goals=A(d.goals).map((g,i)=>({id:str(g.id,40)||'goal-'+i,name:str(g.name,50).trim(),target:num(g.target),saved:num(g.saved),funded:Math.min(num(g.saved),num(g.funded))})).filter(g=>g.name&&g.target>0);
 b.debts=A(d.debts).map((x,i)=>({id:str(x.id,40)||'debt-'+i,who:str(x.who,50).trim(),amt:num(x.amt),dir:x.dir==='owe'?'owe':'lent',note:str(x.note),done:!!x.done})).filter(x=>x.who&&x.amt>0);
 b.tasks=A(d.tasks).map((x,i)=>({id:str(x.id,40)||'task-'+i,t:str(x.t,100).trim(),due:dt(x.due),done:!!x.done})).filter(x=>x.t);
 b.next=dt(d.next);return b
}
let S;try{S=clean(JSON.parse(localStorage.getItem(KEY)))}catch(e){S=blank()}
function save(){
 try{
  const cloud=window.KantongCloud;
  const user=window.KANTONG_CURRENT_USER;
  if(cloud&&cloud.isAuthenticated()&&user&&user.id){
   cloud.saveFinance(S).catch(e=>{
    console.error('Kantong sync:',e);
    toast('Perubahan tersimpan di perangkat ini, tetapi belum tersinkron. Periksa internet lalu coba lagi.');
   });
  }else{
   localStorage.setItem(KEY,JSON.stringify(S));
  }
  return true;
 }catch(e){
  setTimeout(()=>toast('Penyimpanan browser gagal atau penuh. Perubahan ini belum tersimpan permanen; unduh cadangan.'),0);
  return false;
 }
}
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const rp=n=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(n);
const pad=n=>String(n).padStart(2,'0');
const dAgo=n=>{const d=new Date();d.setDate(d.getDate()-n);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const today=()=>dAgo(0);
const fmtD=s=>new Date(s+'T00:00:00').toLocaleDateString('id-ID',{weekday:'short',day:'numeric',month:'short',year:'numeric'});
const sum=(a,ty)=>a.filter(t=>t.type===ty&&!t.savingsDeposit).reduce((s,t)=>s+t.amt,0);
const balance=()=>sum(S.tx,'in')-sum(S.tx,'out')-S.goals.reduce((total,g)=>total+num(g.funded),0);
const categoryList=type=>uniqueCats([...S.categories[type],...(type==='out'?Object.keys(S.bud):[]),...S.tx.filter(t=>t.type===type).map(t=>t.cat)]);
const expenseCats=()=>categoryList('out');
const budgetCards=()=>expenseCats().filter(c=>!sameCat(c,'Tabungan')&&!S.hiddenBudgets.includes(c));
const transactionCategories=(type,existing=null)=>uniqueCats([
 ...(type==='out'?budgetCards():categoryList('in')),
 ...(existing?.type===type?[existing.cat]:[])
]);
const canUseCategory=(type,category,existing=null)=>!!category&&transactionCategories(type,existing).includes(category);
function removeBudget(c){
 if(!expenseCats().includes(c))return false;
 delete S.bud[c];
 if(!S.hiddenBudgets.includes(c))S.hiddenBudgets.push(c);
 return true;
}
function addCategory(type,name){
 const c=catName(name);
 if(!c)return {error:'Isi nama kategori.'};
 if(type==='out'&&sameCat(c,'Tabungan'))return {error:'Tabungan adalah kategori khusus untuk riwayat setoran.'};
 const found=categoryList(type).find(x=>sameCat(x,c));
 if(found){
  if(type==='out'&&S.hiddenBudgets.includes(found)){
   S.hiddenBudgets=S.hiddenBudgets.filter(c=>c!==found);
   return {name:found,existing:false,restored:true};
  }
  return {name:found,existing:true};
 }
 if(S.categories[type].length>=500)return {error:'Jumlah kategori sudah mencapai batas.'};
 S.categories[type].push(c);return {name:c};
}
function setBudget(old,name,value){
 const c=catName(name),v=num(value);if(!c||!v)return 'Isi kategori dan batas anggaran.';
 if(sameCat(c,'Tabungan'))return 'Nama Tabungan digunakan khusus untuk riwayat setoran.';
 const match=categoryList('out').find(x=>sameCat(x,c)&&x!==old);
 if(match&&(old||Object.hasOwn(S.bud,match)))return 'Kategori ini sudah digunakan.';
 const key=match||c;
 if(old&&old!==key){
  delete S.bud[old];S.categories.out=S.categories.out.map(x=>x===old?key:x);
  S.tx.forEach(t=>{if(t.type==='out'&&t.cat===old)t.cat=key});
 }
 if(!S.categories.out.includes(key)){if(S.categories.out.length>=500)return 'Jumlah kategori sudah mencapai batas.';S.categories.out.push(key)}
 S.hiddenBudgets=S.hiddenBudgets.filter(c=>c!==key&&c!==old);
 S.bud[key]=v;return '';
}
