'use strict';
const KEY='kantong.v1',EXP=['Makan','Transport','Kos & listrik','Kuliah','Hiburan','Lainnya'],INC=['Kiriman orang tua','Kerja sampingan','Beasiswa','Lainnya'];
const COL=['#e4572e','#2a7de1','#0f8b6d','#d99a0b','#c2467a','#6b7a8f'],DAY=['Min','Sen','Sel','Rab','Kam','Jum','Sab'];
const col=(c,ty)=>ty==='in'?'#12805f':COL[EXP.includes(c)?EXP.indexOf(c):Array.from(c).reduce((n,x)=>n+x.charCodeAt(0),0)%COL.length];
const blank=()=>({tx:[],bud:Object.create(null),categories:{out:[...EXP],in:[...INC]},goals:[],debts:[],tasks:[],next:''});
const num=v=>{v=Number(v);return Number.isFinite(v)&&v>=0?Math.min(Math.floor(v),1e12):0};
const str=(v,n=80)=>String(v==null?'':v).slice(0,n);
const catName=v=>str(v,50).trim();
const sameCat=(a,b)=>a.toLocaleLowerCase('id-ID')===b.toLocaleLowerCase('id-ID');
const uniqueCats=values=>[...new Set(values.map(catName).filter(Boolean))];
const dt=v=>{if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))return '';const d=new Date(v+'T00:00:00');return Number.isNaN(d.getTime())||d.getFullYear()!==Number(v.slice(0,4))||d.getMonth()+1!==Number(v.slice(5,7))||d.getDate()!==Number(v.slice(8,10))?'':v};
function clean(d){
 const b=blank();
 if(!d||typeof d!=='object'||Array.isArray(d))return b;
 const A=x=>Array.isArray(x)?x.slice(0,5000).filter(v=>v&&typeof v==='object'&&!Array.isArray(v)):[];
 b.tx=A(d.tx).map((t,i)=>{
  const type=t.type==='in'?'in':'out';
  return{id:str(t.id,40)||'tx-'+i,date:dt(t.date),type,cat:catName(t.cat)||'Lainnya',amt:num(t.amt),title:str(t.title,80).trim(),note:str(t.note,240)};
 }).filter(t=>t.date&&t.amt>0);
 if(d.bud&&typeof d.bud==='object'&&!Array.isArray(d.bud))for(const [c,v] of Object.entries(d.bud).slice(0,500)){const name=catName(c);if(name&&num(v)>0)b.bud[name]=num(v)}
 for(const type of ['out','in']){
  const defaults=type==='out'?EXP:INC;
  const stored=Array.isArray(d.categories?.[type])?d.categories[type].filter(x=>typeof x==='string').slice(0,500):defaults;
  b.categories[type]=uniqueCats([...stored,...(type==='out'?Object.keys(b.bud):[]),...b.tx.filter(t=>t.type===type).map(t=>t.cat)]);
  if(!b.categories[type].length)b.categories[type]=[...defaults];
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
   localStorage.setItem('kantong.v1.user.'+user.id,JSON.stringify(S));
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
const sum=(a,ty)=>a.filter(t=>t.type===ty).reduce((s,t)=>s+t.amt,0);
const balance=()=>sum(S.tx,'in')-sum(S.tx,'out')-S.goals.reduce((total,g)=>total+num(g.funded),0);
const categoryList=type=>uniqueCats([...S.categories[type],...(type==='out'?Object.keys(S.bud):[]),...S.tx.filter(t=>t.type===type).map(t=>t.cat)]);
const expenseCats=()=>categoryList('out');
function addCategory(type,name){
 const c=catName(name),found=categoryList(type).find(x=>sameCat(x,c));
 if(!c)return {error:'Isi nama kategori.'};
 if(found)return {name:found,existing:true};
 if(S.categories[type].length>=500)return {error:'Jumlah kategori sudah mencapai batas.'};
 S.categories[type].push(c);return {name:c};
}
function setBudget(old,name,value){
 const c=catName(name),v=num(value);if(!c||!v)return 'Isi kategori dan batas anggaran.';
 const match=categoryList('out').find(x=>sameCat(x,c)&&x!==old);
 if(match&&(old||Object.hasOwn(S.bud,match)))return 'Kategori ini sudah digunakan.';
 const key=match||c;
 if(old&&old!==key){
  delete S.bud[old];S.categories.out=S.categories.out.map(x=>x===old?key:x);
  S.tx.forEach(t=>{if(t.type==='out'&&t.cat===old)t.cat=key});
 }
 if(!S.categories.out.includes(key)){if(S.categories.out.length>=500)return 'Jumlah kategori sudah mencapai batas.';S.categories.out.push(key)}
 S.bud[key]=v;return '';
}
const $=s=>document.querySelector(s);
function h(t,a,...c){const e=document.createElement(t);for(const k in a||{}){if(k.startsWith('on'))e.addEventListener(k.slice(2),a[k]);else e.setAttribute(k,a[k])}c.flat().forEach(x=>e.append(x==null?'':x));return e}
const sv=(t,a,...c)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',t);for(const k in a)e.setAttribute(k,a[k]);c.forEach(x=>e.append(x));return e};
const ic=p=>{const s=sv('svg',{viewBox:'0 0 24 24',width:20,height:20,fill:'none',stroke:'currentColor','stroke-width':2,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'});p.split('|').forEach(d=>s.append(sv('path',{d})));return s};
const IC={beranda:'M3 11l9-8 9 8|M5 10v10h14V10',transaksi:'M8 6h13|M8 12h13|M8 18h13|M3 6h.01|M3 12h.01|M3 18h.01',anggaran:'M21 12A9 9 0 1 1 12 3v9z',tabungan:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18|M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8',utang:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2|M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8|M22 21v-2a4 4 0 0 0-3-3.9|M16 3.1a4 4 0 0 1 0 7.8',tugas:'M5 12l5 5L20 7',data:'M12 3v12|M7 10l5 5 5-5|M4 21h16',myspace:'M4 4h16v16H4z|M8 8h8|M8 12h8|M8 16h5',plus:'M12 5v14|M5 12h14'};
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,2800)}
const fld=(l,i)=>h('label',{class:'f'},h('span',{},l),i);
const bar=(v,max,c)=>{const p=max>0?v/max:0;return h('div',{class:'bar'+(p>1?' over':'')},h('i',{style:'width:'+Math.min(100,p*100)+'%'+(c&&p<=1?';background:'+c:'')}))};
const sel=o=>h('select',{},o.map(x=>h('option',{value:x[0]},x[1])));
const empty=m=>h('p',{class:'empty'},m);
const head=(t,s,a)=>h('div',{class:'head'},h('div',{},h('h1',{},t),h('p',{class:'mute'},s)),a||'');
const del=(k,id)=>{S[k]=S[k].filter(x=>x.id!==id);save()};
const ICON={edit:'M12 20h9|M16.5 3.5a2.1 2.1 0 0 1 3 3L9 17l-4 1 1-4z',trash:'M3 6h18|M8 6V4h8v2|M6 6l1 14h10l1-14|M10 10v6|M14 10v6',bell:'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9|M10 21h4',settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8|M10 2h4l1 3 3 1 3 4-2 2 2 2-3 4-3 1-1 3h-4l-1-3-3-1-3-4 2-2-2-2 3-4 3-1z'};
const action=(kind,label,fn)=>h('button',{type:'button',class:'icon-btn '+(kind==='trash'?'danger':''),title:label,'aria-label':label,onclick:fn},ic(ICON[kind]));
const txRow=(t,onDel)=>h('div',{class:'li transaction-row'},h('i',{class:'dot',style:'background:'+col(t.cat,t.type)},t.cat[0]||'?'),
 h('div',{},h('b',{},t.title||t.cat),h('small',{},[t.title?t.cat:'',t.note,fmtD(t.date)].filter(Boolean).join(' · '))),h('span',{class:'amt '+t.type},(t.type==='in'?'+ ':'− ')+rp(t.amt)),
 onDel?h('div',{class:'item-actions'},action('edit','Edit transaksi',()=>openAdd(t)),action('trash','Hapus transaksi',()=>ask('Hapus transaksi?','Saldo akan dihitung ulang.',()=>onDel(t.id)))):h('span'));
const V={};
V.myspace=()=>window.renderMySpace();

function dialogForm(title,fields,onSave,submit='Simpan'){
 const d=$('#dq');
 const form=h('form',{onsubmit:e=>{e.preventDefault();if(onSave()!==false){d.close();route()}}},h('h2',{class:'dialog-title',id:'dialog-title'},title),...fields,
 h('div',{class:'acts'},h('button',{type:'button',class:'btn ghost',onclick:()=>d.close()},'Batal'),h('button',{type:'submit',class:'btn'},submit)));
 d.setAttribute('aria-labelledby','dialog-title');d.removeAttribute('aria-label');d.replaceChildren(form);if(!d.open)d.showModal();
}
function ask(title,message,fn){dialogForm(title,[h('p',{class:'mute'},message)],()=>{fn();},'Hapus')}
const moneyInput=(value='',placeholder='')=>h('input',{type:'number',min:'1',max:'1000000000000',step:'1',inputmode:'numeric',required:'',value,placeholder});
function openAdd(existing=null){
 if(!existing||!existing.id)existing=null;
 let ty=existing?.type||'out',ct=existing?.cat||categoryList('out')[0];
 const amt=moneyInput(existing?.amt||'','0');amt.className='amt-in';
 const date=h('input',{type:'date',value:existing?.date||today(),required:''}),title=h('input',{maxlength:'80',value:existing?.title||'',placeholder:'Mis. makan siang'}),note=h('textarea',{maxlength:'240',rows:'2',placeholder:'Catatan tambahan'},existing?.note||'');
 const seg=h('div',{class:'seg',role:'group','aria-label':'Jenis'}),chips=h('div',{class:'chips',role:'group','aria-label':'Kategori'});
 const categoryInput=h('input',{maxlength:'50',placeholder:'Nama kategori baru','aria-label':'Nama kategori baru',autocomplete:'off'});
 const categoryError=h('p',{class:'category-error',role:'status'});
 const closeCategory=()=>{categoryPanel.hidden=true;categoryInput.value='';categoryError.textContent=''};
 const addNew=()=>{const result=addCategory(ty,categoryInput.value);if(result.error){categoryError.textContent=result.error;return}ct=result.name;if(!result.existing){save();renderAccount()}closeCategory();dC();chips.querySelector('[aria-pressed=true]')?.focus()};
 const categoryPanel=h('div',{class:'category-editor',hidden:''},categoryInput,h('div',{class:'category-editor-actions'},h('button',{type:'button',class:'btn ghost',onclick:()=>{closeCategory();chips.querySelector('.add-category')?.focus()}},'Batal'),h('button',{type:'button',class:'btn',onclick:addNew},'Tambah')),categoryError);
 categoryInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addNew()}});
 const categories=()=>uniqueCats([...categoryList(ty),ct]);
 const dC=()=>chips.replaceChildren(...categories().map(c=>h('button',{type:'button',class:'chip','aria-pressed':String(c===ct),onclick:()=>{ct=c;dC()}},c)),h('button',{type:'button',class:'chip add-category',title:'Tambah kategori','aria-label':'Tambah kategori',onclick:()=>{categoryPanel.hidden=false;categoryInput.focus()}},ic(IC.plus)));
 const dS=()=>seg.replaceChildren(...[['out','Pengeluaran'],['in','Pemasukan']].map(([k,l])=>h('button',{type:'button','aria-pressed':String(k===ty),onclick:()=>{if(ty!==k){closeCategory();ty=k;ct=categoryList(k)[0];dS();dC()}}},l)));
 dS();dC();
 const quick=h('div',{class:'chips'},[5000,10000,20000,50000].map(v=>h('button',{type:'button',class:'chip',onclick:()=>{amt.value=Math.min(1e12,num(amt.value)+v)}},'+'+v/1000+'rb')));
 dialogForm(existing?'Edit transaksi':'Catat transaksi',[seg,fld('Nominal (Rp)',amt),quick,fld('Judul (opsional)',title),h('p',{class:'field-caption'},'Kategori'),chips,categoryPanel,fld('Tanggal',date),fld('Catatan (opsional)',note)],()=>{
 const value=num(amt.value);if(!value||!dt(date.value)){toast('Isi nominal dan tanggal dengan benar.');return false}
 const entry={id:existing?.id||uid(),date:date.value,type:ty,cat:ct,amt:value,title:str(title.value,80).trim(),note:str(note.value,240)};
 if(existing){const i=S.tx.findIndex(t=>t.id===existing.id);if(i<0){toast('Transaksi sudah berubah. Buka ulang.');return false}S.tx[i]=entry}else S.tx.push(entry);
 save();toast(existing?'Transaksi diperbarui.':'Transaksi disimpan.');});
}
function notices(){
 const mt=S.tx.filter(t=>t.date.startsWith(today().slice(0,7))),exp=sum(mt,'out');
 const cats=expenseCats().map(c=>[c,sum(mt.filter(t=>t.cat===c),'out')]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]),tips=[];
 if(cats.length)tips.push('Pengeluaran terbesar bulan ini: '+cats[0][0]+' ('+Math.round(cats[0][1]/exp*100)+'%).');
 const w1=sum(S.tx.filter(t=>t.date>=dAgo(6)&&t.date<=today()),'out'),w0=sum(S.tx.filter(t=>t.date>=dAgo(13)&&t.date<=dAgo(7)),'out');
 if(w0>0&&w1!==w0)tips.push('Pengeluaran 7 hari terakhir '+(w1<w0?'turun ':'naik ')+Math.round(Math.abs(w1/w0-1)*100)+'% dibanding 7 hari sebelumnya.');
 Object.keys(S.bud).forEach(c=>{const l=S.bud[c],sp=sum(mt.filter(t=>t.cat===c),'out');if(l>0&&sp>=l)tips.push('Anggaran '+c+(sp>l?' terlewati '+rp(sp-l):' sudah habis')+'.');else if(l>0&&sp>=l*.8)tips.push('Anggaran '+c+' tersisa '+rp(l-sp)+'.')});
 return tips;
}
V.notifikasi=()=>h('div',{},head('Notifikasi','Ringkasan pengeluaran dan pengingat anggaran.'),notices().length?notices().map(t=>h('section',{class:'notice'},ic(ICON.bell),h('p',{},t))):empty('Belum ada notifikasi.'));
function displayName(){const u=window.KANTONG_CURRENT_USER;return str(u?.user_metadata?.full_name||u?.user_metadata?.name||'Akun Kantong',80)}
function initials(){return displayName().split(/\s+/).slice(0,2).map(x=>x[0]||'').join('').toUpperCase()}
async function signOut(){try{const cloud=window.KantongCloud;await cloud.flushFinance();const {error}=await cloud.client.auth.signOut();if(error)throw error;location.hash='beranda'}catch(e){toast('Tidak dapat keluar. Coba lagi setelah sinkronisasi selesai.')}}
function accountEditor(kind){
 const user=window.KANTONG_CURRENT_USER;if(!user)return;
 const isName=kind==='name',field=h('input',{type:isName?'text':'email',required:'',maxlength:isName?'80':'254',value:isName?displayName():user.email||'',autocomplete:isName?'name':'email'});
 const d=$('#dq'),status=h('p',{role:'status',class:'account-status'});
 const form=h('form',{onsubmit:async e=>{
  e.preventDefault();const value=field.value.trim();if(!value)return;
  if(!isName&&value.toLowerCase()===(user.email||'').toLowerCase()){status.textContent='Masukkan email yang berbeda.';return}
  const btn=form.querySelector('button[type=submit]');btn.disabled=true;status.textContent='Menyimpan…';
  try{
   if(window.KANTONG_CURRENT_USER?.id!==user.id)throw Error('Sesi berubah.');
   const {data,error}=await window.KantongCloud.client.auth.updateUser(isName?{data:{full_name:value}}:{email:value},{emailRedirectTo:location.origin+location.pathname});
   if(error)throw error;
   if(window.KANTONG_CURRENT_USER?.id!==user.id)return;
   if(data?.user)window.KANTONG_CURRENT_USER=data.user;
   d.close();route();toast(isName?'Nama diperbarui.':data?.user?.email===value?'Email diperbarui.':'Periksa email untuk mengonfirmasi perubahan alamat.');
  }catch(error){status.textContent=error.message||'Perubahan belum dapat disimpan.';btn.disabled=false}
 }},h('h2',{id:'dialog-title',class:'dialog-title'},isName?'Ubah nama':'Ubah email'),fld(isName?'Nama':'Email baru',field),isName?'':h('p',{class:'mute sm'},'Perubahan email dapat memerlukan konfirmasi di alamat lama dan baru.'),status,h('div',{class:'acts'},h('button',{type:'button',class:'btn ghost',onclick:()=>d.close()},'Batal'),h('button',{type:'submit',class:'btn'},'Simpan')));
 d.setAttribute('aria-labelledby','dialog-title');d.removeAttribute('aria-label');d.replaceChildren(form);d.showModal();
}
function passwordEditor(){
 const user=window.KANTONG_CURRENT_USER;if(!user?.email){toast('Alamat email akun tidak tersedia.');return}
 const d=$('#dq'),status=h('p',{role:'status',class:'account-status'}),form=h('form',{onsubmit:async e=>{
 e.preventDefault();const btn=form.querySelector('button[type=submit]');btn.disabled=true;status.textContent='Mengirim tautan…';
 try{if(window.KANTONG_CURRENT_USER?.id!==user.id)throw Error('Sesi berubah.');const {error}=await window.KantongCloud.client.auth.resetPasswordForEmail(user.email,{redirectTo:location.origin+location.pathname});if(error)throw error;status.textContent='Permintaan dikirim. Periksa kotak masuk atau spam. Buka tautan untuk membuat kata sandi baru.';btn.textContent='Tautan diminta'}catch(error){status.textContent=error.message||'Tautan belum dapat dikirim.';btn.disabled=false}
 }},h('h2',{id:'dialog-title',class:'dialog-title'},'Ubah kata sandi'),h('p',{class:'mute'},'Tautan verifikasi akan dikirim ke '+user.email+'. Kata sandi akun Google tidak ikut berubah.'),status,h('div',{class:'acts'},h('button',{type:'button',class:'btn ghost',onclick:()=>d.close()},'Tutup'),h('button',{type:'submit',class:'btn'},'Kirim tautan')));
 d.setAttribute('aria-labelledby','dialog-title');d.removeAttribute('aria-label');d.replaceChildren(form);d.showModal();
}
function accountSettings(){
 const u=window.KANTONG_CURRENT_USER;
 const line=(label,value,fn)=>h('div',{class:'setting-line'},h('div',{},h('span',{class:'mute sm'},label),h('b',{},value)),action('edit','Ubah '+label,fn));
 return h('section',{class:'pn account-settings'},h('h2',{},'Akun'),line('Nama',displayName(),()=>accountEditor('name')),line('Email',u?.email||'Belum tersedia',()=>accountEditor('email')),line('Kata sandi','Ubah melalui tautan email',passwordEditor));
}

function renderAccount(){
 const target=$('#account-tools');if(!target)return;const u=window.KANTONG_CURRENT_USER;
 if(!u){target.replaceChildren();return}
 const count=notices().length,details=h('details',{class:'account-menu'},h('summary',{class:'avatar','aria-label':'Menu akun'},initials()),h('div',{class:'account-pop'},h('b',{},displayName()),h('a',{href:'#setting',onclick:()=>details.open=false},'Setting'),h('button',{type:'button',onclick:()=>{details.open=false;signOut()}},'Keluar')));
 target.replaceChildren(h('a',{class:'icon-btn notification-link',href:'#notifikasi','aria-label':'Notifikasi, '+count+' pemberitahuan',title:'Notifikasi'},ic(ICON.bell),count?h('span',{class:'notice-count'},String(count)):''),details);

}

V.beranda=()=>{
 const T=today(),mt=S.tx.filter(t=>t.date.startsWith(T.slice(0,7)));
 const inc=sum(mt,'in'),exp=sum(mt,'out'),bal=balance();
 const days=S.next?Math.round((new Date(S.next+'T00:00:00')-new Date(T+'T00:00:00'))/864e5):0;
 const ts=sum(S.tx.filter(t=>t.date===T),'out'),per=days>0?Math.floor((bal+ts)/days):0,left=per-ts;
 const hero=h('section',{class:'hero hero-refined'},h('div',{class:'hero-top'},h('p',{class:'k'},days>0?'Sisa jatah hari ini':'Saldo tersedia'),h('span',{class:'hero-period'},days>0?days+' hari menuju kiriman':T.slice(0,7).replace('-',' / '))),
  h('p',{class:'big'+(days>0&&left<0?' neg':'')},rp(days>0?left:bal)),
  days>0?[h('div',{class:'hero-progress-label'},h('span',{},'Terpakai hari ini'),h('span',{},per>0?Math.round(ts/per*100)+'%':ts>0?'Melebihi jatah':'0%')),bar(ts,Math.max(per,1)),h('p',{class:'sm',style:'margin-top:.5rem'},rp(ts)+' dari jatah '+rp(Math.max(per,0))) ]:h('p',{class:'sm'},'Atur tanggal kiriman di menu Setting untuk melihat jatah harian.'),
  h('div',{class:'stats'},[['Saldo',bal],['Masuk bulan ini',inc],['Keluar bulan ini',exp]].map(([k,v])=>h('div',{},h('span',{},k),h('b',{},rp(v))))));
 const cats=expenseCats().map(c=>[c,sum(mt.filter(t=>t.cat===c),'out')]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);
 const dn=sv('svg',{viewBox:'0 0 42 42',class:'donut',role:'img','aria-label':'Diagram pengeluaran per kategori'});
 dn.append(sv('circle',{cx:21,cy:21,r:15.9155,fill:'none',stroke:'var(--bg)','stroke-width':6}));let off=25;
 cats.forEach(([c,v])=>{const p=v/exp*100;dn.append(sv('circle',{cx:21,cy:21,r:15.9155,fill:'none',stroke:col(c),'stroke-width':6,'stroke-dasharray':p+' '+(100-p),'stroke-dashoffset':off}));off-=p});
 const wk=[6,5,4,3,2,1,0].map(n=>{const d=dAgo(n);return[d,sum(S.tx.filter(t=>t.date===d),'out')]}),mx=Math.max(...wk.map(x=>x[1]),1);
 const ch=sv('svg',{viewBox:'0 0 280 130',class:'bars',role:'img','aria-label':'Pengeluaran 7 hari terakhir'});
 wk.forEach(([d,v],i)=>{const hh=v/mx*90,x=i*40+6;ch.append(sv('rect',{x,y:100-hh,width:28,height:Math.max(hh,3),rx:7,fill:i===6?'var(--acc)':'var(--pri)'}),sv('text',{x:x+14,y:120,'text-anchor':'middle','font-size':10,fill:'var(--mute)'},document.createTextNode(DAY[new Date(d+'T00:00:00').getDay()])))});
 const w1=wk.reduce((s,x)=>s+x[1],0);
 const rec=S.tx.filter(t=>t.date===T).slice().reverse().slice(0,5);
 return h('div',{},head('Beranda',fmtD(T)),hero,
  h('div',{class:'cols',style:'margin-top:1rem'},
   h('section',{class:'pn'},h('h2',{},'Pengeluaran per kategori'),cats.length?h('div',{class:'lg'},dn,h('ul',{},cats.map(([c,v])=>h('li',{},h('i',{class:'sw',style:'background:'+col(c)}),c,h('span',{},rp(v)))))):empty('Belum ada pengeluaran bulan ini.')),
   h('section',{class:'pn'},h('h2',{},'7 hari terakhir'),ch,h('p',{class:'mute sm'},'Total '+rp(w1)+' dalam seminggu.'))),
  h('h2',{},'Transaksi hari ini'),rec.length?rec.map(t=>txRow(t)):empty('Belum ada transaksi hari ini.'));
};
V.transaksi=()=>{
 const q=h('input',{type:'search',placeholder:'Cari catatan atau kategori','aria-label':'Cari'}),ty=sel([['','Semua jenis'],['out','Pengeluaran'],['in','Pemasukan']]),mon=h('input',{type:'month',value:today().slice(0,7),'aria-label':'Bulan'}),list=h('div');
 const draw=()=>{const k=q.value.toLowerCase(),r=S.tx.filter(t=>t.date.startsWith(mon.value)&&(!ty.value||t.type===ty.value)&&(t.cat+' '+t.title+' '+t.note).toLowerCase().includes(k)).sort((a,b)=>b.date.localeCompare(a.date)),g={};
  r.forEach(t=>(g[t.date]=g[t.date]||[]).push(t));
  list.replaceChildren(...(r.length?Object.keys(g).map(d=>h('section',{class:'day'},h('div',{class:'dh'},h('b',{},fmtD(d)),h('span',{},'Keluar '+rp(sum(g[d],'out')))),g[d].map(t=>txRow(t,id=>{del('tx',id);draw()})))):[empty('Tidak ada transaksi yang cocok.')]))};
 [q,ty,mon].forEach(e=>e.addEventListener('input',draw));draw();
 return h('div',{},head('Transaksi','Semua pemasukan dan pengeluaranmu.',null),h('div',{class:'row filt'},q,ty,mon),list)};

function budgetEditor(old){
 const name=h('input',{required:'',maxlength:'50',value:old||'',placeholder:'Mis. Makan'}),limit=moneyInput(old?S.bud[old]||'':'','150000');
 dialogForm(old?'Atur anggaran':'Tambah anggaran',[fld('Nama kategori',name),fld('Batas bulanan (Rp)',limit)],()=>{
 const error=setBudget(old,name.value,limit.value);if(error){toast(error);return false}
 save();toast('Anggaran disimpan.');});
}
V.anggaran=()=>{
 const mt=S.tx.filter(t=>t.date.startsWith(today().slice(0,7))),keys=expenseCats();
 return h('div',{},head('Anggaran','Atur batas pengeluaran bulanan sesuai kebutuhanmu.',h('button',{class:'btn add-button',onclick:()=>budgetEditor()},ic(IC.plus),'Tambah anggaran')),
 h('div',{class:'cols'},keys.map(c=>{const sp=sum(mt.filter(t=>t.cat===c),'out'),lim=S.bud[c]||0;
 return h('section',{class:'pn budget-card'+(!lim?' budget-unset':'')},h('div',{class:'li2'},h('b',{},c),h('div',{class:'item-actions'},action('edit','Atur anggaran '+c,()=>budgetEditor(c)),lim?action('trash','Hapus batas anggaran '+c,()=>ask('Hapus batas anggaran?', 'Kategori dan riwayat transaksi tetap tersimpan.',()=>{delete S.bud[c];save()})):'')),
 h('p',{class:'budget-value'},rp(sp),h('small',{class:'mute'},lim?' / '+rp(lim):' terpakai')),lim?bar(sp,lim,col(c)):h('div',{class:'bar budget-placeholder','aria-hidden':'true'}),h('p',{class:lim&&sp>lim?'out':'mute sm'},!lim?'Belum diatur':sp>lim?'Melebihi batas '+rp(sp-lim):'Sisa '+rp(lim-sp))) })));
};

function goalEditor(g){
 const name=h('input',{required:'',maxlength:'50',value:g?.name||'',placeholder:'Mis. laptop baru'}),target=moneyInput(g?.target||'','8000000');
 dialogForm(g?'Edit target':'Tambah target',[fld('Nama target',name),fld('Jumlah target (Rp)',target)],()=>{
 const n=str(name.value,50).trim(),v=num(target.value);if(!n||!v)return false;
 if(g){const item=S.goals.find(x=>x.id===g.id);if(!item)return false;item.name=n;item.target=v}
 else S.goals.push({id:uid(),name:n,target:v,saved:0,funded:0});
 save();});
}
function deposit(g){
 const amount=moneyInput('','100000');
 dialogForm('Setor ke '+g.name,[h('p',{class:'mute'},'Saldo tersedia: '+rp(balance())),fld('Nominal (Rp)',amount)],()=>{
 const item=S.goals.find(x=>x.id===g.id),v=num(amount.value);if(!item||!v||v>balance()||item.saved+v>1e12){toast('Nominal melebihi saldo atau batas tabungan.');return false}
 item.saved+=v;item.funded=num(item.funded)+v;save();toast('Setoran berhasil dicatat.');},'Setor');
}
V.tabungan=()=>h('div',{},head('Tabungan','Pisahkan saldo untuk targetmu.',h('button',{class:'btn add-button',onclick:()=>goalEditor()},ic(IC.plus),'Tambah target')),
 h('div',{class:'cols'},S.goals.length?S.goals.map(g=>{const p=Math.round(g.saved/g.target*100);return h('section',{class:'pn'},h('div',{class:'li2'},h('b',{},g.name),h('div',{class:'item-actions'},action('edit','Edit target '+g.name,()=>goalEditor(g)),action('trash','Hapus target '+g.name,()=>ask('Hapus target?',num(g.funded)?rp(g.funded)+' akan kembali ke saldo. Setoran lama tidak dihitung ulang.':'Target ini akan dihapus.',()=>del('goals',g.id))))),h('p',{class:'pct'},p+'%'),bar(g.saved,g.target),h('p',{class:'mute sm'},rp(g.saved)+' dari '+rp(g.target)),h('button',{class:'btn ghost',onclick:()=>deposit(g)},'Setor'))}):empty('Belum ada target tabungan.')));

function editDebt(x){
 const who=h('input',{required:'',maxlength:'50',value:x.who}),amt=moneyInput(x.amt),dir=sel([['owe','Aku yang berutang'],['lent','Dia yang berutang']]),note=h('input',{maxlength:'80',value:x.note});dir.value=x.dir;
 dialogForm('Edit utang',[fld('Nama',who),fld('Nominal (Rp)',amt),fld('Posisi',dir),fld('Catatan',note)],()=>{const item=S.debts.find(v=>v.id===x.id);if(!item||!who.value.trim()||!num(amt.value))return false;Object.assign(item,{who:str(who.value.trim(),50),amt:num(amt.value),dir:dir.value,note:str(note.value)});save()});
}
V.utang=()=>{
 const w=h('input',{required:'',maxlength:'50',placeholder:'Nama teman'}),a=h('input',{type:'number',min:'1',max:'1000000000',required:'',placeholder:'50000'}),d=sel([['owe','Aku yang berutang'],['lent','Dia yang berutang']]),nt=h('input',{maxlength:'80',placeholder:'mis. patungan fotokopi'});
 const form=h('form',{class:'row pn',onsubmit:e=>{e.preventDefault();if(!num(a.value)||!w.value.trim())return;S.debts.push({id:uid(),who:str(w.value.trim(),50),amt:num(a.value),dir:d.value,note:str(nt.value),done:false});save();route()}},fld('Siapa',w),fld('Nominal (Rp)',a),fld('Posisi',d),fld('Catatan',nt),h('button',{type:'submit',class:'btn'},'Catat'));
 const op=S.debts.filter(x=>!x.done),owe=op.filter(x=>x.dir==='owe').reduce((s,x)=>s+x.amt,0),lent=op.filter(x=>x.dir==='lent').reduce((s,x)=>s+x.amt,0);
 const tot=h('input',{type:'number',min:'1',placeholder:'Total tagihan'}),ppl=h('input',{type:'number',min:'2',max:'100',value:'4','aria-label':'Jumlah orang'}),res=h('p',{class:'big',style:'font-size:1.8rem;margin:.6rem 0 0'},rp(0));
 const calc=()=>{res.textContent=rp(Math.ceil(num(tot.value)/Math.max(2,num(ppl.value)||2)))+' per orang'};[tot,ppl].forEach(e=>e.addEventListener('input',calc));
 return h('div',{},head('Utang dan patungan','Catat siapa berutang ke siapa, biar pertemanan tetap aman.'),form,
  h('div',{class:'cols',style:'margin:1rem 0'},h('section',{class:'pn'},h('p',{class:'mute sm'},'Yang harus kamu bayar'),h('p',{class:'pct out'},rp(owe))),h('section',{class:'pn'},h('p',{class:'mute sm'},'Yang harus dibayar ke kamu'),h('p',{class:'pct in'},rp(lent)))),
  S.debts.length?S.debts.map(x=>h('div',{class:'li'},h('i',{class:'dot',style:'background:'+(x.dir==='owe'?'#d9482b':'#12805f')},x.who[0]),h('div',{class:x.done?'done':''},x.who+(x.dir==='owe'?' (kamu berutang)':' (berutang ke kamu)'),h('small',{},x.note||'Tanpa catatan')),h('span',{class:'amt '+(x.dir==='owe'?'out':'in')},rp(x.amt)),
   h('div',{class:'item-actions'},h('button',{class:'btn ghost compact',onclick:()=>{x.done=!x.done;save();route()}},x.done?'Buka lagi':'Lunas'),action('edit','Edit utang '+x.who,()=>editDebt(x)),action('trash','Hapus utang '+x.who,()=>ask('Hapus catatan utang?','Catatan ini akan dihapus.',()=>del('debts',x.id)))))):empty('Belum ada catatan utang.'),
  h('h2',{},'Kalkulator patungan'),h('section',{class:'pn'},h('div',{class:'row'},fld('Total (Rp)',tot),fld('Jumlah orang',ppl)),res))};


V.setting=()=>{
 const nx=h('input',{type:'date',value:S.next});nx.addEventListener('change',()=>{S.next=dt(nx.value);save();toast('Tanggal kiriman disimpan.')});
 const fi=h('input',{type:'file',accept:'.json,application/json'});
 fi.addEventListener('change',()=>{const f=fi.files[0];if(!f)return;if(f.size>2e6)return toast('File terlalu besar.');
  const r=new FileReader();r.onload=()=>{try{const parsed=JSON.parse(r.result);if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw new Error('Format tidak sesuai');const n=clean(parsed);if(confirm('Ganti semua data sekarang dengan isi cadangan ini?')){S=n;const ok=save();route();if(ok)toast('Cadangan berhasil dipulihkan.')}}catch(e){toast('File bukan cadangan Kantong yang valid atau isinya rusak.')}};r.onerror=()=>toast('File cadangan tidak berhasil dibaca.');r.readAsText(f)});
 const syncText=window.KANTONG_CLOUD_READY
  ? 'Data akun tersimpan di cloud dan disinkronkan ke perangkat lain saat terhubung internet. File MySpace disimpan privat.'
  : 'Sinkronisasi cloud belum siap. Perubahan tersimpan pada perangkat ini dan akan dicoba dikirim saat koneksi kembali. Unduh cadangan secara berkala.';
 return h('div',{},head('Setting','Kelola akun dan data Kantong.'),accountSettings(),
  h('section',{class:'pn'},h('h2',{},'Tanggal kiriman berikutnya'),h('p',{class:'mute sm'},'Dipakai untuk menghitung jatah harian di Beranda.'),fld('Tanggal',nx)),
  h('section',{class:'pn',style:'margin-top:1rem'},h('h2',{},'Sinkronisasi dan cadangan'),h('p',{class:'mute sm'},syncText+' File cadangan JSON tetap penting karena paket gratis tidak menyediakan backup database otomatis harian. Simpan hasil unduhan di tempat yang aman.'),
   h('div',{class:'inl'},h('button',{class:'btn',onclick:()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(S,null,1)],{type:'application/json'})),a=h('a',{href:url,download:'kantong-cadangan-'+today()+'.json'});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}},'Unduh cadangan')),
   h('div',{style:'margin-top:1rem'},fld('Pulihkan dari file cadangan',fi))),
  h('section',{class:'pn',style:'margin-top:1rem'},h('h2',{},'Hapus semua data'),h('p',{class:'mute sm'},'Peringatan: file cadangan berisi catatan keuangan dalam bentuk yang dapat dibaca. Jangan bagikan kepada orang lain.'),h('button',{class:'btn ghost',onclick:()=>{if(confirm('Hapus semua data? Ini tidak bisa dibatalkan.')){S=blank();save();route()}}},'Hapus semua data')))};

const NAV=[['beranda','Beranda'],['transaksi','Transaksi'],['anggaran','Anggaran'],['tabungan','Tabungan'],['utang','Utang'],['myspace','MySpace'],['setting','Setting']];
function route(){
 if(typeof window.cleanupMySpace==='function'){window.cleanupMySpace();window.cleanupMySpace=null;}
 const hash=location.hash.slice(1),requested=['data','profil'].includes(hash)?'setting':hash;
 const k=Object.prototype.hasOwnProperty.call(V,requested)?requested:'beranda';
 $('#nav').replaceChildren(...NAV.map(([id,l])=>h('a',{href:'#'+id,'aria-current':id===k?'page':'false'},ic(id==='setting'?ICON.settings:IC[id]),l)));
 $('#main').replaceChildren(V[k]());
 $('#fab').hidden=!['beranda','transaksi'].includes(k);renderAccount();
}
let cloudChannel=null,activeCloudUser=null,loadingCloudUser=null;
async function connectAccount(session){
 const user=session&&session.user?session.user:null;
 if(!user){
  window.KANTONG_CLOUD_READY=false;
  activeCloudUser=null;
  loadingCloudUser=null;
  if(cloudChannel&&window.KantongCloud&&window.KantongCloud.client){
   window.KantongCloud.client.removeChannel(cloudChannel).catch(()=>{});
   cloudChannel=null;
  }
  S=blank();
  if($('#dq').open)$('#dq').close();
  route();
  return;
 }
 if(activeCloudUser===user.id&&window.KANTONG_CLOUD_READY)return;
 if(loadingCloudUser===user.id)return;
 loadingCloudUser=user.id;
 const keepCached=activeCloudUser===user.id;
 window.KANTONG_CLOUD_READY=false;
 if(!keepCached){S=blank();route();}
 const authScreen=document.getElementById('auth-screen');
 if(authScreen){
  authScreen.replaceChildren(h('section',{class:'auth-card'},
   h('div',{class:'loading-mark'},h('img',{src:'logo.webp',alt:''})),h('h1',{},keepCached?'Menyambungkan kembali':'Menyiapkan Kantong'),
   h('p',{},'Memuat catatan akunmu.'),h('div',{class:'loading-track',role:'progressbar','aria-label':'Memuat data akun'},h('i'))));
  authScreen.hidden=false;
 }
 document.body.classList.add('auth-booting','auth-signed-out');
 try{
  const initial=await window.KantongCloud.loadFinance(S);
  if(!window.KANTONG_CURRENT_USER||window.KANTONG_CURRENT_USER.id!==user.id)return;
  S=clean(initial);
  activeCloudUser=user.id;
  window.KANTONG_CLOUD_READY=true;
  const authScreen=document.getElementById('auth-screen');
  if(authScreen)authScreen.hidden=true;
  document.body.classList.remove('auth-booting','auth-signed-out');
  if(cloudChannel)await window.KantongCloud.client.removeChannel(cloudChannel);
  cloudChannel=window.KantongCloud.subscribeFinance((data)=>{
   if(!window.KANTONG_CURRENT_USER||window.KANTONG_CURRENT_USER.id!==user.id)return;
   const incoming=clean(data);
   if(JSON.stringify(incoming)===JSON.stringify(S))return;
   if($('#dq').open){$('#dq').close();toast('Data berubah di perangkat lain. Buka ulang formulir.');}
   S=incoming;
   try{localStorage.setItem('kantong.v1.user.'+user.id,JSON.stringify(S))}catch(e){console.warn('Local cache unavailable',e)}
   route();
   toast('Data dari perangkat lain berhasil disinkronkan.');
  });
  route();
 }catch(error){
  console.error('Kantong initial sync:',error);
  try{
   const cached=localStorage.getItem('kantong.v1.user.'+user.id);
   if(cached){
    S=clean(JSON.parse(cached));
    activeCloudUser=user.id;
    const authScreen=document.getElementById('auth-screen');
    if(authScreen)authScreen.hidden=true;
    document.body.classList.remove('auth-booting','auth-signed-out');
    route();
    toast('Koneksi cloud belum tersedia. Menampilkan salinan lokal; perubahan akan dicoba sinkron saat internet kembali.');
   }else{
    const authScreen=document.getElementById('auth-screen');
    if(authScreen){
     authScreen.hidden=false;
     const card=h('section',{class:'auth-card'},h('h1',{},'Data belum bisa dimuat'),h('p',{},error.message||'Periksa koneksi dan konfigurasi Supabase.'),h('button',{class:'btn',onclick:()=>connectAccount({user})},'Coba lagi'));
     authScreen.replaceChildren(card);
    }
   }
  }catch(cacheError){
   toast('Data cloud belum dapat dimuat. Periksa koneksi, lalu muat ulang halaman.');
  }
 }finally{
  if(loadingCloudUser===user.id)loadingCloudUser=null;
 }
}
window.addEventListener('kantong-auth-change',event=>connectAccount(event.detail&&event.detail.session));
window.addEventListener('kantong-cloud-error',event=>{
 const message=event.detail&&event.detail.message;
 toast('Sinkronisasi belum berhasil'+(message?': '+message:'')+'. Data lokal masih tersedia.');
});
$('#fab').append(ic(IC.plus),h('span',{},'Catat'));$('#fab').addEventListener('click',()=>openAdd());
$('#dq').addEventListener('click',e=>{if(e.target===e.currentTarget)e.currentTarget.close()});
addEventListener('hashchange',()=>{route();scrollTo(0,0)});
route();


window.addEventListener('online',()=>{
 const user=window.KANTONG_CURRENT_USER;
 if(user&&!window.KANTONG_CLOUD_READY&&!loadingCloudUser)connectAccount({user});
});
