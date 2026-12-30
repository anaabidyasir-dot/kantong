'use strict';
const $=s=>document.querySelector(s);
function h(t,a,...c){const e=document.createElement(t);for(const k in a||{}){if(k.startsWith('on'))e.addEventListener(k.slice(2),a[k]);else e.setAttribute(k,a[k])}c.flat().forEach(x=>e.append(x==null?'':x));return e}
const sv=(t,a,...c)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',t);for(const k in a)e.setAttribute(k,a[k]);c.forEach(x=>e.append(x));return e};
const ic=p=>{const s=sv('svg',{viewBox:'0 0 24 24',width:20,height:20,fill:'none',stroke:'currentColor','stroke-width':2,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'});p.split('|').forEach(d=>s.append(sv('path',{d})));return s};
const IC={beranda:'M3 11l9-8 9 8|M5 10v10h14V10',transaksi:'M8 6h13|M8 12h13|M8 18h13|M3 6h.01|M3 12h.01|M3 18h.01',anggaran:'M21 12A9 9 0 1 1 12 3v9z',tabungan:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18|M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8',utang:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2|M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8|M22 21v-2a4 4 0 0 0-3-3.9|M16 3.1a4 4 0 0 1 0 7.8',plus:'M12 5v14|M5 12h14',rincian:'M4 5h16|M4 12h16|M4 19h16'};
function toast(message,kind='info'){
 const t=$('#toast'),d=$('#dq');
 if(!t)return;
 clearTimeout(toast.t);
 t.replaceChildren(h('div',{class:'toast-icon','aria-hidden':'true'},ic(kind==='success'?'M5 12l4 4L19 6':kind==='error'?'M12 8v5|M12 17h.01':'M12 11v6|M12 7h.01')),h('span',{class:'toast-message'},message),h('button',{type:'button',class:'toast-close','aria-label':'Tutup pemberitahuan',onclick:()=>{t.hidden=true;clearTimeout(toast.t)}},ic('M6 6l12 12|M18 6L6 18')));
 t.dataset.kind=kind;
 const inline=d?.open?d.querySelector('.dialog-feedback'):null;
 if(inline && kind==='error'){inline.textContent=message;inline.hidden=false;t.hidden=true}else{t.hidden=false;if(inline){inline.textContent=message;inline.hidden=false}}
 toast.t=setTimeout(()=>{t.hidden=true;if(inline)inline.hidden=true},kind==='error'?6500:4000);
}
const fld=(l,i)=>h('label',{class:'f'},h('span',{},l),i);
const bar=(v,max,c)=>{const p=max>0?v/max:0;return h('div',{class:'bar'+(p>1?' over':'')},h('i',{style:'width:'+Math.min(100,p*100)+'%'+(c&&p<=1?';background:'+c:'')}))};
const sel=o=>h('select',{},o.map(x=>h('option',{value:x[0]},x[1])));
const empty=m=>h('p',{class:'empty'},m);
const head=(t,s,a)=>h('div',{class:'head'},h('div',{},h('h1',{},t),h('p',{class:'mute'},s)),a||'');
const del=(k,id)=>{S[k]=S[k].filter(x=>x.id!==id);if(save())toast('Catatan dihapus.','success')};
const ICON={receipt:'M5 3l2 1 2-1 3 1 3-1 2 1 2-1v18l-3-2-4 2-4-2-3 2z|M8 8h8|M8 12h6',edit:'M12 20h9|M16.5 3.5a2.1 2.1 0 0 1 3 3L9 17l-4 1 1-4z',trash:'M3 6h18|M8 6V4h8v2|M6 6l1 14h10l1-14|M10 10v6|M14 10v6',bell:'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9|M10 21h4',settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8|M10 2h4l1 3 3 1 3 4-2 2 2 2-3 4-3 1-1 3h-4l-1-3-3-1-3-4 2-2-2-2 3-4 3-1z'};
const action=(kind,label,fn)=>h('button',{type:'button',class:'icon-btn '+(kind==='trash'?'danger':''),title:label,'aria-label':label,onclick:fn},ic(ICON[kind]));
function txRow(t,onDel){
 const label=t.savingsDeposit?'Setoran tabungan':t.cat;
 const details=t.savingsDeposit?['Disisihkan ke '+(t.title.replace(/^Setoran:\s*/,'')||'target tabungan'),fmtD(t.date)]:[t.title,t.note,fmtD(t.date)];
 const actions=[];
 if(t.receipt)actions.push(action('receipt','Lihat struk '+label,()=>viewReceipt(t)));
 if(onDel&&!t.savingsDeposit){actions.push(action('edit','Edit transaksi',()=>openAdd(t)));actions.push(action('trash','Hapus transaksi',()=>ask('Hapus transaksi?','Saldo akan dihitung ulang.',()=>onDel(t.id))))}
 return h('div',{class:'li transaction-row'+(t.savingsDeposit?' savings-row':'')},
  h('i',{class:'dot',style:'background:'+(t.savingsDeposit?'var(--pri)':col(t.cat,t.type))},t.savingsDeposit?'＋':(t.cat[0]||'?')),
  h('div',{},h('b',{},label),h('small',{},details.filter(Boolean).join(' · '))),
  h('span',{class:'amt '+(t.savingsDeposit?'savings-transfer':t.type)},t.savingsDeposit?'Disetor '+rp(t.amt):(t.type==='in'?'+ ':'− ')+rp(t.amt)),
  onDel?h('div',{class:'item-actions'},...actions):h('span'));
}
const V={};

function dialogForm(title,fields,onSave,submit='Simpan'){
 const d=$('#dq');
 const form=h('form',{onsubmit:async e=>{
  e.preventDefault();
  if(form.inert)return;
  form.inert=true;
  form.setAttribute('aria-busy','true');
  try {
   const result=await onSave();
   if(result!==false && form.isConnected && d.open){d.close();route()}
  } catch {if(form.isConnected && d.open)toast('Gagal menyimpan. Periksa koneksi lalu coba lagi.','error')}
  finally {form.inert=false;form.removeAttribute('aria-busy')}
 }},h('h2',{class:'dialog-title',id:'dialog-title'},title),...fields,h('p',{class:'dialog-feedback',role:'status',hidden:''}),
 h('div',{class:'acts'},h('button',{type:'button',class:'btn ghost',onclick:()=>d.close()},'Batal'),h('button',{type:'submit',class:'btn'},submit)));
 d.setAttribute('aria-labelledby','dialog-title');d.removeAttribute('aria-label');d.replaceChildren(form);if(!d.open)d.showModal();
}
function ask(title,message,fn){dialogForm(title,[h('p',{class:'mute'},message)],()=>{fn();},'Hapus')}
const moneyInput=(value='',placeholder='')=>h('input',{type:'number',min:'1',max:'1000000000000',step:'1',inputmode:'numeric',required:'',value,placeholder});
function openAdd(existing=null,initialType='out'){
 if(!existing||!existing.id)existing=null;
 let ty=existing?.type||initialType,ct=existing?.cat||transactionCategories(ty)[0]||'';
 const amt=moneyInput(existing?.amt||'','0');amt.className='amt-in';
 const date=h('input',{type:'date',value:existing?.date||today(),required:''}),note=h('textarea',{maxlength:'240',rows:'2',placeholder:'Catatan tambahan'},existing?.note||'');
 const seg=h('div',{class:'seg',role:'group','aria-label':'Jenis'}),chips=h('div',{class:'chips',role:'group','aria-label':'Kategori'});
 const categoryInput=h('input',{maxlength:'50',placeholder:'Nama kategori baru','aria-label':'Nama kategori baru',autocomplete:'off'});
 const categoryError=h('p',{class:'category-error',role:'status'});
 const closeCategory=()=>{categoryPanel.hidden=true;categoryInput.value='';categoryError.textContent=''};
 const addNew=()=>{const result=addCategory(ty,categoryInput.value);if(result.error){categoryError.textContent=result.error;return}ct=result.name;if(!result.existing){if(save())toast('Kategori ditambahkan.','success');renderAccount()}closeCategory();dC();chips.querySelector('[aria-pressed=true]')?.focus()};
 const categoryPanel=h('div',{class:'category-editor',hidden:''},categoryInput,h('div',{class:'category-editor-actions'},h('button',{type:'button',class:'btn ghost',onclick:()=>{closeCategory();chips.querySelector('.add-category')?.focus()}},'Batal'),h('button',{type:'button',class:'btn',onclick:addNew},'Tambah')),categoryError);
 categoryInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addNew()}});
 const categories=()=>transactionCategories(ty,existing);
 const dC=()=>chips.replaceChildren(...categories().map(c=>h('button',{type:'button',class:'chip','aria-pressed':String(c===ct),onclick:()=>{ct=c;dC()}},c+(ty==='out'&&S.hiddenBudgets.includes(c)?' (arsip)':''))),h('button',{type:'button',class:'chip add-category',title:'Tambah kategori','aria-label':'Tambah kategori',onclick:()=>{categoryPanel.hidden=false;categoryInput.focus()}},ic(IC.plus)));
 const dS=()=>seg.replaceChildren(...[['out','Pengeluaran'],['in','Pemasukan']].map(([k,l])=>h('button',{type:'button','aria-pressed':String(k===ty),onclick:()=>{if(ty!==k){closeCategory();ty=k;ct=transactionCategories(k,existing)[0]||'';dS();dC()}}},l)));
 dS();dC();
 const receipt=receiptPicker(amt,existing);
 const owner=window.KANTONG_CURRENT_USER?.id;
 const entryId=existing?.id||uid();
 dialogForm(existing?'Edit transaksi':'Catat transaksi',[seg,fld('Nominal (Rp)',amt),receipt.panel,calculator(amt),h('p',{class:'field-caption'},'Kategori'),chips,categoryPanel,fld('Tanggal',date),fld('Catatan (opsional)',note)],async()=>{
  const value=num(amt.value);
  if(!value||!dt(date.value)){toast('Isi nominal dan tanggal dengan benar.','error');return false}
  if(!canUseCategory(ty,ct,existing)){toast('Pilih atau tambahkan kategori terlebih dahulu.','error');return false}
  if(receipt.pending){toast('Struk sedang dibaca. Tunggu sebentar atau batalkan pilihan.');return false}
  if(!existing && S.tx.length>=5000){toast('Riwayat sudah mencapai 5.000 transaksi.','error');return false}
  const entry={...existing,id:entryId,date:date.value,type:ty,cat:ct,amt:value,title:existing?.title||'',note:str(note.value,240)};
  if(receipt.file){
   if(!window.KANTONG_CLOUD_READY){toast('Hubungkan kembali akun sebelum menyimpan struk.','error');return false}
   entry.receipt=receipt.id;
   const cloud=window.KantongCloud;
   toast('Menyimpan transaksi dan struk…');
   const encoded=await base64Body(receipt.file);
   await cloud.flushFinance();
   if(!owner||window.KANTONG_CURRENT_USER?.id!==owner||!amt.isConnected||!$('#dq').open)return false;
   if(localStorage.getItem('kantong.v1.pending.'+owner)==='1'){toast('Tunggu sinkronisasi selesai, lalu simpan lagi.','error');return false}
   const {data,error}=await cloud.client.rpc('save_receipt_entry',{
    entry,previous_entry:existing,mime_type:receipt.file.type,encoded
   });
   if(window.KANTONG_CURRENT_USER?.id!==owner)return false;
   if(error){
    if(amt.isConnected)toast(error.code==='40001'?'Transaksi berubah. Buka ulang sebelum mengedit.':'Struk gagal disimpan. Periksa koneksi dan pemasangan fitur struk.','error');
    return false;
   }
   S=clean(data);
   try{localStorage.setItem('kantong.v1.user.'+owner,JSON.stringify(S))}catch{}
   route();toast('Transaksi dan struk disimpan.','success');return true;
  }
  const before=S.tx;
  S.tx=existing?before.map(t=>t.id===entryId?entry:t):[...before,entry];
  if(!save()){S.tx=before;return false}
  toast(existing?'Transaksi diperbarui.':'Transaksi disimpan.','success');
 });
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
function accountEditor(){
 const user=window.KANTONG_CURRENT_USER;if(!user)return;
 const field=h('input',{type:'text',required:'',maxlength:'80',value:displayName(),autocomplete:'name'});
 const d=$('#dq'),status=h('p',{role:'status',class:'account-status'});
 const form=h('form',{onsubmit:async e=>{
  e.preventDefault();const value=field.value.trim();
  if(!value){status.textContent='Nama tidak boleh kosong.';return}
  const btn=form.querySelector('button[type=submit]');btn.disabled=true;status.textContent='Menyimpan…';
  try{
   if(window.KANTONG_CURRENT_USER?.id!==user.id)throw Error('Sesi berubah.');
   const {data,error}=await window.KantongCloud.client.auth.updateUser({data:{full_name:value}});
   if(error)throw error;
   if(window.KANTONG_CURRENT_USER?.id!==user.id)return;
   if(data?.user)window.KANTONG_CURRENT_USER=data.user;
   d.close();route();toast('Nama diperbarui.','success');
  }catch(error){
   status.textContent=error?.status===429?'Terlalu banyak permintaan. Coba lagi nanti.':'Nama belum dapat disimpan. Periksa koneksi lalu coba lagi.';
   btn.disabled=false;
  }
 }},h('h2',{id:'dialog-title',class:'dialog-title'},'Ubah nama'),fld('Nama',field),status,h('div',{class:'acts'},h('button',{type:'button',class:'btn ghost',onclick:()=>d.close()},'Batal'),h('button',{type:'submit',class:'btn'},'Simpan')));
 d.setAttribute('aria-labelledby','dialog-title');d.removeAttribute('aria-label');d.replaceChildren(form);d.showModal();
}
function accountSettings(){
 const u=window.KANTONG_CURRENT_USER;
 const nameLine=h('div',{class:'setting-line'},h('div',{},h('span',{class:'mute sm'},'Nama'),h('b',{},displayName())),action('edit','Ubah nama',()=>accountEditor()));
 const emailLine=h('div',{class:'setting-line setting-readonly'},h('div',{},h('span',{class:'mute sm'},'Email'),h('b',{},u?.email||'Belum tersedia')));
 return h('section',{class:'pn account-settings'},h('h2',{},'Akun'),nameLine,emailLine);
}
function renderAccount(){
 const target=$('#account-tools');if(!target)return;const u=window.KANTONG_CURRENT_USER;
 if(!u){target.replaceChildren();return}
 const count=notices().length,details=h('details',{class:'account-menu'},h('summary',{class:'avatar','aria-label':'Menu akun'},initials()),h('div',{class:'account-pop'},h('div',{class:'account-identity'},h('span',{class:'avatar account-initials','aria-hidden':'true'},initials()),h('div',{},h('b',{},displayName()),h('small',{},u.email||'Akun Kantong'))),h('div',{class:'account-actions'},h('a',{href:'#setting',onclick:()=>details.open=false},ic(ICON.settings),'Pengaturan'),h('button',{type:'button',class:'account-logout',onclick:()=>{details.open=false;signOut()}},ic('M10 17l5-5-5-5|M15 12H3|M15 3h5a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-5'),'Keluar'))));
 target.replaceChildren(h('a',{class:'icon-btn notification-link',href:'#notifikasi','aria-label':'Notifikasi, '+count+' pemberitahuan',title:'Notifikasi'},ic(ICON.bell),count?h('span',{class:'notice-count'},String(count)):''),details);

}

V.beranda=()=>{
 const T=today(),mt=S.tx.filter(t=>t.date.startsWith(T.slice(0,7)));
 const inc=sum(mt,'in'),exp=sum(mt,'out'),bal=balance();
 const days=S.next?Math.round((new Date(S.next+'T00:00:00')-new Date(T+'T00:00:00'))/864e5):0;
 const ts=sum(S.tx.filter(t=>t.date===T),'out'),per=days>0?Math.floor((bal+ts)/days):0,left=per-ts;

 let concealAmounts=false;
 try{concealAmounts=localStorage.getItem('kantong.balance-hidden')==='1'}catch{}
 const privateValues=[];
 const privateValue=(value,tag='span',className='')=>{
  const node=h(tag,className?{class:className}:{},concealAmounts?'••••••':rp(value));
  privateValues.push({node,value});
  return node;
 };
 const updatePrivacy=()=>{
  concealAmounts=!concealAmounts;
  try{localStorage.setItem('kantong.balance-hidden',concealAmounts?'1':'0')}catch{}
  privateValues.forEach(({node,value})=>{node.textContent=concealAmounts?'••••••':rp(value)});
  balanceToggle.setAttribute('aria-label',concealAmounts?'Tampilkan saldo':'Sembunyikan saldo');
  balanceToggle.setAttribute('title',concealAmounts?'Tampilkan saldo':'Sembunyikan saldo');
  balanceToggle.setAttribute('aria-pressed',String(concealAmounts));
  balanceToggle.replaceChildren(ic(concealAmounts
   ?'M3 3l18 18|M10.6 10.6a2 2 0 0 0 2.8 2.8|M9.9 5.2A10.7 10.7 0 0 1 12 5c6.5 0 10 7 10 7a16 16 0 0 1-3 3.8|M6.6 6.6C3.7 8.4 2 12 2 12s3.5 7 10 7c1 0 2-.2 2.9-.5'
   :'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7|M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6'));
 };
 const balanceToggle=h('button',{type:'button',class:'balance-toggle','aria-label':concealAmounts?'Tampilkan saldo':'Sembunyikan saldo','aria-pressed':String(concealAmounts),title:concealAmounts?'Tampilkan saldo':'Sembunyikan saldo',onclick:updatePrivacy},
  ic(concealAmounts
   ?'M3 3l18 18|M10.6 10.6a2 2 0 0 0 2.8 2.8|M9.9 5.2A10.7 10.7 0 0 1 12 5c6.5 0 10 7 10 7a16 16 0 0 1-3 3.8|M6.6 6.6C3.7 8.4 2 12 2 12s3.5 7 10 7c1 0 2-.2 2.9-.5'
   :'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7|M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6'));

 const mainAmount=privateValue(days>0?left:bal,'span','hero-main-value');
 const hero=h('section',{class:'hero hero-refined'},
  h('div',{class:'hero-top'},
   h('div',{class:'hero-heading'},ic('M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7zm0 0V5a2 2 0 0 1 2-2h13|M17 13h.01'),h('p',{class:'k'},days>0?'Sisa jatah hari ini':'Saldo tersedia')),
   h('span',{class:'hero-period'},days>0?days+' hari menuju kiriman':T.slice(0,7).replace('-',' / '))),
  h('p',{class:'big'+(days>0&&left<0?' neg':'')},mainAmount),
  days>0
   ?h('div',{class:'hero-usage'},
     h('div',{class:'hero-progress-label'},h('span',{},'Terpakai hari ini'),h('span',{},per>0?Math.round(ts/per*100)+'%':ts>0?'Melebihi jatah':'0%')),
     bar(ts,Math.max(per,1)),
     h('p',{class:'hero-progress-detail'},privateValue(ts),' dari jatah ',privateValue(Math.max(per,0))))
   :h('p',{class:'hero-hint'},'Atur tanggal kiriman berikutnya melalui Pengaturan untuk melihat jatah harian.'),
  h('div',{class:'hero-balance-panel'},
   h('div',{class:'hero-balance-heading'},h('span',{},'Saldo'),balanceToggle),
   h('p',{class:'hero-balance-amount'},privateValue(bal,'strong')),
   h('div',{class:'hero-account-divider'}),
   h('div',{class:'hero-account-stats'},
    h('div',{class:'hero-account-stat'},h('span',{class:'hero-stat-label'},ic('M12 19V5|M5 12l7-7 7 7'),'Masuk bulan ini'),privateValue(inc,'b')),
    h('div',{class:'hero-account-stat'},h('span',{class:'hero-stat-label'},ic('M12 5v14|M19 12l-7 7-7-7'),'Keluar bulan ini'),privateValue(exp,'b')))));

 const cats=expenseCats().map(c=>[c,sum(mt.filter(t=>t.cat===c),'out')]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);
 const categoryTotal=cats.reduce((total,item)=>total+item[1],0);
 const dn=sv('svg',{viewBox:'0 0 42 42',class:'donut',role:'img','aria-label':'Diagram persentase pengeluaran per kategori'});
 dn.append(sv('circle',{cx:21,cy:21,r:15.9155,fill:'none',stroke:'var(--bg)','stroke-width':6}));
 let off=25;
 cats.forEach(([c,v])=>{
  const p=categoryTotal>0?v/categoryTotal*100:0;
  dn.append(sv('circle',{cx:21,cy:21,r:15.9155,fill:'none',stroke:col(c),'stroke-width':6,'stroke-dasharray':p+' '+(100-p),'stroke-dashoffset':off}));
  off-=p;
 });
 const wk=[6,5,4,3,2,1,0].map(n=>{const d=dAgo(n);return[d,sum(S.tx.filter(t=>t.date===d),'out')]}),mx=Math.max(...wk.map(x=>x[1]),1);
 const ch=sv('svg',{viewBox:'0 0 280 130',class:'bars',role:'img','aria-label':'Pengeluaran 7 hari terakhir'});
 wk.forEach(([d,v],i)=>{const hh=v/mx*90,x=i*40+6;ch.append(sv('rect',{x,y:100-hh,width:28,height:Math.max(hh,3),rx:7,fill:i===6?'var(--acc)':'var(--pri)'}),sv('text',{x:x+14,y:120,'text-anchor':'middle','font-size':10,fill:'var(--mute)'},document.createTextNode(DAY[new Date(d+'T00:00:00').getDay()])))});
 const w1=wk.reduce((s,x)=>s+x[1],0);
 const rec=S.tx.filter(t=>t.date===T).slice().reverse().slice(0,5);
 return h('div',{},head('Beranda',fmtD(T)),hero,
  h('div',{class:'cols',style:'margin-top:1rem'},
   h('section',{class:'pn'},h('h2',{},'Pengeluaran per kategori'),
    cats.length?h('div',{class:'lg'},dn,h('ul',{},cats.map(([c,v])=>{
     const percent=categoryTotal>0?Math.round(v/categoryTotal*100):0;
     return h('li',{class:'category-legend-item','aria-label':c+', '+percent+' persen, '+rp(v)},
      h('span',{class:'category-legend-name'},h('i',{class:'sw',style:'background:'+col(c)}),h('span',{},c)),
      h('small',{class:'category-percent'},percent+'%'),
      h('strong',{class:'category-amount'},rp(v)));
    }))):empty('Belum ada pengeluaran bulan ini.')),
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
 const error=setBudget(old,name.value,limit.value);if(error){toast(error,'error');return false}
 if(save())toast('Anggaran disimpan.','success');});
}
function budgetSection(){
 const month=today().slice(0,7),mt=S.tx.filter(t=>t.date.startsWith(month)),keys=budgetCards();
 const cards=keys.map(category=>{
  const spent=sum(mt.filter(t=>t.cat===category),'out'),limit=S.bud[category]||0;
  return h('section',{class:'pn budget-card'+(!limit?' budget-unset':'')},
   h('div',{class:'li2'},h('b',{},category),h('div',{class:'item-actions'},
    action('edit','Atur anggaran '+category,()=>budgetEditor(category)),
    action('trash','Hapus anggaran '+category,()=>ask('Hapus anggaran '+category+'?','Kartu dan kategori dari pilihan transaksi baru akan dihapus. Riwayat transaksi lama tetap tersimpan.',()=>{if(removeBudget(category)&&save())toast('Anggaran dihapus.','success')})))),
   h('p',{class:'budget-value'},rp(spent),h('small',{class:'mute'},limit?' / '+rp(limit):' terpakai')),
   limit?bar(spent,limit,col(category)):h('div',{class:'bar budget-placeholder','aria-hidden':'true'}),
   h('p',{class:limit&&spent>limit?'out':'mute sm'},!limit?'Belum diatur':spent>limit?'Melebihi batas '+rp(spent-limit):'Sisa '+rp(limit-spent)));
 });
 return h('section',{class:'rincian-section'},h('div',{class:'section-heading'},h('h2',{},'Anggaran'),h('p',{class:'mute sm'},'Pantau batas pengeluaran setiap kategori.')),
  h('div',{class:'cols'},cards.length?cards:empty('Belum ada anggaran. Gunakan tombol Tambah di navbar untuk membuat anggaran.')));
}

function goalEditor(g){
 const name=h('input',{required:'',maxlength:'50',value:g?.name||'',placeholder:'Mis. laptop baru'}),target=moneyInput(g?.target||'','8000000');
 dialogForm(g?'Edit target':'Tambah target',[fld('Nama target',name),fld('Jumlah target (Rp)',target)],()=>{
 const n=str(name.value,50).trim(),v=num(target.value);if(!n||!v)return false;
 if(g){const item=S.goals.find(x=>x.id===g.id);if(!item)return false;item.name=n;item.target=v}
 else S.goals.push({id:uid(),name:n,target:v,saved:0,funded:0});
 if(save())toast(g?'Target diperbarui.':'Target ditambahkan.','success');});
}
function deposit(g){
 const amount=moneyInput('','100000');
 dialogForm('Setor ke '+g.name,[h('p',{class:'mute'},'Saldo tersedia: '+rp(balance())),fld('Nominal (Rp)',amount)],()=>{
  const item=S.goals.find(x=>x.id===g.id),v=num(amount.value);
  if(!item||!v||v>balance()||item.saved+v>1e12||num(item.funded)+v>1e12){toast('Nominal melebihi saldo atau batas tabungan.','error');return false}
  if(S.tx.length>=5000){toast('Riwayat sudah mencapai 5.000 transaksi.','error');return false}
  const previous={saved:item.saved,funded:item.funded};
  const entry={id:uid(),date:today(),type:'out',cat:'Tabungan',amt:v,title:'Setoran: '+item.name,note:'Setoran tabungan',savingsDeposit:true,goalId:item.id};
  item.saved+=v;item.funded=num(item.funded)+v;S.tx.push(entry);
  if(!save()){item.saved=previous.saved;item.funded=previous.funded;S.tx.pop();return false}
  toast('Setoran dicatat dan ditambahkan ke riwayat.','success');
 },'Setor');
}
function savingsSection(){
 const cards=S.goals.map(goal=>{
  const percent=Math.round(goal.saved/goal.target*100);
  return h('section',{class:'pn savings-card'},
   h('div',{class:'li2'},h('b',{},goal.name),h('div',{class:'item-actions'},
    action('edit','Edit target '+goal.name,()=>goalEditor(goal)),
    action('trash','Hapus target '+goal.name,()=>ask('Hapus target?',num(goal.funded)?rp(goal.funded)+' akan kembali ke saldo tersedia. Riwayat setoran tetap tersimpan.':'Target ini akan dihapus.',()=>del('goals',goal.id))))),
   h('p',{class:'pct'},percent+'%'),bar(goal.saved,goal.target),
   h('p',{class:'mute sm'},rp(goal.saved)+' dari '+rp(goal.target)),
   h('button',{class:'btn ghost',onclick:()=>deposit(goal)},'Setor'));
 });
 return h('section',{class:'rincian-section'},h('div',{class:'section-heading'},h('h2',{},'Tabungan'),h('p',{class:'mute sm'},'Tabunglah uangmu untuk masa depanmu.')),
  h('div',{class:'cols'},cards.length?cards:empty('Belum ada target tabungan. Gunakan tombol Tambah di navbar untuk membuat target.')));
}
V.rincian=()=>h('div',{},head('Rincian','Atur anggaran dan target tabungan dari satu tempat.'),budgetSection(),savingsSection());
V.anggaran=()=>V.rincian();
V.tabungan=()=>V.rincian();



function debtEditor(entry=null){
 const who=h('input',{required:'',maxlength:'50',value:entry?.who||'',placeholder:'Nama teman'});
 const amount=moneyInput(entry?.amt||'','50000');
 const direction=sel([['owe','Aku yang berutang'],['lent','Dia yang berutang']]);
 const note=h('input',{maxlength:'80',value:entry?.note||'',placeholder:'Mis. patungan fotokopi'});
 if(entry)direction.value=entry.dir;
 dialogForm(entry?'Edit utang':'Catat utang',[fld('Nama',who),fld('Nominal (Rp)',amount),fld('Posisi',direction),fld('Catatan',note)],()=>{
  const value=num(amount.value),name=str(who.value.trim(),50);
  if(!name||!value){toast('Isi nama dan nominal dengan benar.','error');return false}
  if(entry){
   const current=S.debts.find(item=>item.id===entry.id);if(!current)return false;
   Object.assign(current,{who:name,amt:value,dir:direction.value,note:str(note.value,80)});
  }else{
   if(S.debts.length>=5000){toast('Riwayat utang sudah mencapai batas.','error');return false}
   S.debts.push({id:uid(),who:name,amt:value,dir:direction.value,note:str(note.value,80),done:false});
  }
  if(save())toast(entry?'Utang diperbarui.':'Utang dicatat.','success');
 },entry?'Simpan':'Catat');
}
V.utang=()=>{
 const openDebts=S.debts.filter(item=>!item.done);
 const owed=openDebts.filter(item=>item.dir==='owe').reduce((sum,item)=>sum+item.amt,0);
 const lent=openDebts.filter(item=>item.dir==='lent').reduce((sum,item)=>sum+item.amt,0);
 const total=h('input',{type:'number',min:'1',placeholder:'Total tagihan'});
 const people=h('input',{type:'number',min:'2',max:'100',value:'4','aria-label':'Jumlah orang'});
 const result=h('p',{class:'big',style:'font-size:1.8rem;margin:.6rem 0 0'},rp(0));
 const calculate=()=>{result.textContent=rp(Math.ceil(num(total.value)/Math.max(2,num(people.value)||2)))+' per orang'};
 [total,people].forEach(input=>input.addEventListener('input',calculate));
 const rows=S.debts.map(item=>{
  const actions=[
   h('button',{class:'btn ghost compact',onclick:()=>{item.done=!item.done;if(save())toast(item.done?'Utang ditandai lunas.':'Catatan dibuka kembali.','success');route()}},item.done?'Buka lagi':'Lunas'),
   action('edit','Edit utang '+item.who,()=>debtEditor(item)),
   action('trash','Hapus utang '+item.who,()=>ask('Hapus catatan utang?','Catatan ini akan dihapus.',()=>del('debts',item.id)))
  ];
  return h('div',{class:'li'},h('i',{class:'dot',style:'background:'+(item.dir==='owe'?'#d9482b':'#12805f')},item.who[0]),
   h('div',{class:item.done?'done':''},item.who+(item.dir==='owe'?' (kamu berutang)':' (berutang ke kamu)'),h('small',{},item.note||'Tanpa catatan')),
   h('span',{class:'amt '+(item.dir==='owe'?'out':'in')},rp(item.amt)),h('div',{class:'item-actions'},...actions));
 });
 return h('div',{},head('Utang','Catat dan pantau utang, piutang, serta patungan.'),
  h('div',{class:'cols',style:'margin:1rem 0'},
   h('section',{class:'pn'},h('p',{class:'mute sm'},'Yang harus kamu bayar'),h('p',{class:'pct out'},rp(owed))),
   h('section',{class:'pn'},h('p',{class:'mute sm'},'Yang harus dibayar ke kamu'),h('p',{class:'pct in'},rp(lent)))),
  rows.length?rows:empty('Belum ada catatan utang.'),
  h('h2',{},'Kalkulator patungan'),h('section',{class:'pn'},h('div',{class:'row'},fld('Total (Rp)',total),fld('Jumlah orang',people)),result));
};
function quickChoiceDialog(title,description,choices){
 const dialog=$('#quick-dialog');
 const options=choices.map(choice=>h('button',{type:'button',class:'quick-add-option',onclick:()=>{dialog.close();choice.run()}},
  h('span',{class:'quick-add-icon'},ic(choice.icon)),
  h('span',{},h('b',{},choice.label),h('small',{},choice.description)),
  ic('M9 18l6-6-6-6')));
 const cancel=h('button',{type:'button',class:'btn ghost quick-add-cancel',onclick:()=>dialog.close()},'Batal');
 const panel=h('div',{class:'quick-add-panel'},h('p',{class:'quick-add-eyebrow'},'TAMBAH DATA'),h('h2',{},title),h('p',{class:'mute sm'},description),h('div',{class:'quick-add-options'},...options),cancel);
 dialog.replaceChildren(panel);
 if(!dialog.open)dialog.showModal();
}
function openQuickAdd(){
 const raw=location.hash.slice(1),page=['anggaran','tabungan'].includes(raw)?'rincian':raw||'beranda';
 if(page==='rincian')return quickChoiceDialog('Apa yang ingin kamu tambahkan?','Pilih salah satu untuk melanjutkan.',[
  {label:'Anggaran',description:'Atur batas pengeluaran per kategori.',icon:IC.anggaran,run:()=>budgetEditor()},
  {label:'Tabungan',description:'Buat target atau mulai menyisihkan uang.',icon:IC.tabungan,run:()=>goalEditor()}
 ]);
 if(page==='utang')return debtEditor();
 if(page==='beranda')return quickChoiceDialog('Catat transaksi','Pilih jenis transaksi yang ingin dicatat.',[
  {label:'Pengeluaran',description:'Catat uang yang sudah digunakan.',icon:'M5 12h14|M12 5l7 7-7 7',run:()=>openAdd(null,'out')},
  {label:'Pemasukan',description:'Catat uang yang kamu terima.',icon:'M5 12h14|M12 19l-7-7 7-7',run:()=>openAdd(null,'in')}
 ]);
 return openAdd();
}


V.setting=()=>{
 const nx=h('input',{type:'date',value:S.next});nx.addEventListener('change',()=>{S.next=dt(nx.value);if(save())toast('Tanggal kiriman disimpan.','success')});
 const fi=h('input',{type:'file',accept:'.json,application/json'});
 fi.addEventListener('change',()=>{const f=fi.files[0];if(!f)return;if(f.size>2e6)return toast('File terlalu besar.');
  const r=new FileReader();r.onload=()=>{try{const parsed=JSON.parse(r.result);if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw new Error('Format tidak sesuai');const n=clean(parsed);if(confirm('Ganti semua data sekarang dengan isi cadangan ini?')){S=n;const ok=save();route();if(ok)toast('Cadangan berhasil dipulihkan.','success')}}catch(e){toast('File bukan cadangan Kantong yang valid atau isinya rusak.')}};r.onerror=()=>toast('File cadangan tidak berhasil dibaca.');r.readAsText(f)});
 const syncText=window.KANTONG_CLOUD_READY
  ? 'Data akun tersimpan di cloud dan disinkronkan ke perangkat lain saat terhubung internet.'
  : 'Sinkronisasi cloud belum siap. Perubahan tersimpan pada perangkat ini dan akan dicoba dikirim saat koneksi kembali. Unduh cadangan secara berkala.';
 return h('div',{},head('Pengaturan','Kelola akun dan data Kantong.'),accountSettings(),
  h('section',{class:'pn'},h('h2',{},'Tanggal kiriman berikutnya'),h('p',{class:'mute sm'},'Dipakai untuk menghitung jatah harian di Beranda.'),fld('Tanggal',nx)),
  h('section',{class:'pn',style:'margin-top:1rem'},h('h2',{},'Sinkronisasi dan cadangan'),h('p',{class:'mute sm'},syncText+' Cadangan JSON berisi catatan transaksi. Unduh file struk secara terpisah dari riwayat.'),
   h('div',{class:'inl'},h('button',{class:'btn',onclick:()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(S,null,1)],{type:'application/json'})),a=h('a',{href:url,download:'kantong-cadangan-'+today()+'.json'});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}},'Unduh cadangan')),
   h('div',{style:'margin-top:1rem'},fld('Pulihkan dari file cadangan',fi))),
  h('section',{class:'pn',style:'margin-top:1rem'},h('h2',{},'Hapus semua data'),h('p',{class:'mute sm'},'Peringatan: file cadangan berisi catatan keuangan dalam bentuk yang dapat dibaca. Jangan bagikan kepada orang lain.'),h('button',{class:'btn ghost',onclick:()=>{if(confirm('Hapus semua data? Ini tidak bisa dibatalkan.')){S=blank();if(save())toast('Data dihapus.','success');route()}}},'Hapus semua data')))};

