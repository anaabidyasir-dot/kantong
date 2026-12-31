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
 const when=fmtD(t.date)+(t.time?' · Pukul '+t.time:'');
 const details=t.savingsDeposit?['Disisihkan ke '+(t.title.replace(/^Setoran:\s*/,'')||'target tabungan'),when]:[t.title,t.note,when];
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
function timeControl(value=''){
 const input=h('input',{type:'time',value:tm(value)||'',step:'60','aria-label':'Jam transaksi'});
 let panel,toggle;
 const clear=h('button',{type:'button',class:'time-clear',onclick:()=>{
  input.value='';panel.hidden=true;toggle.setAttribute('aria-expanded','false');
 }},'Hapus jam');
 panel=h('div',{class:'time-setting-panel',...(value?{}:{hidden:''})},fld('Jam transaksi',input),h('div',{class:'time-setting-actions'},clear));
 toggle=h('button',{type:'button',class:'time-toggle','aria-expanded':String(!!value),onclick:()=>{
  const opening=panel.hidden;panel.hidden=!opening;toggle.setAttribute('aria-expanded',String(opening));if(opening)input.focus();
 }},ic('M12 8v4l3 2|M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20'),'Atur jam');
 return {element:h('div',{class:'time-control'},toggle,panel),input,value:()=>tm(input.value)};
}
function openAdd(existing=null,initialType='out'){
 if(!existing||!existing.id)existing=null;
 let ty=existing?.type||initialType,ct=existing?.cat||transactionCategories(ty)[0]||'';
 const amt=moneyInput(existing?.amt||'','0');amt.className='amt-in';
 const date=h('input',{type:'date',value:existing?.date||today(),required:''}),clock=timeControl(existing?.time||''),note=h('textarea',{maxlength:'240',rows:'2',placeholder:'Catatan tambahan'},existing?.note||'');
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
 dialogForm(existing?'Edit transaksi':'Catat transaksi',[seg,fld('Nominal (Rp)',amt),receipt.panel,calculator(amt),h('p',{class:'field-caption'},'Kategori'),chips,categoryPanel,fld('Tanggal',date),clock.element,fld('Catatan (opsional)',note)],async()=>{
  const value=num(amt.value);
  if(!value||!dt(date.value)){toast('Isi nominal dan tanggal dengan benar.','error');return false}
  if(!canUseCategory(ty,ct,existing)){toast('Pilih atau tambahkan kategori terlebih dahulu.','error');return false}
  if(receipt.pending){toast('Struk sedang dibaca. Tunggu sebentar atau batalkan pilihan.');return false}
  if(!existing && S.tx.length>=5000){toast('Riwayat sudah mencapai 5.000 transaksi.','error');return false}
  if(!dt(date.value)){toast('Tanggal tidak valid.','error');return false}
  const entry={...existing,id:entryId,date:date.value,type:ty,cat:ct,amt:value,title:existing?.title||'',note:str(note.value,240)};
  const selectedTime=clock.value();if(selectedTime)entry.time=selectedTime;else delete entry.time;
  if(receipt.file){
   if(!window.KANTONG_CLOUD_READY){toast('Hubungkan kembali akun sebelum menyimpan struk.','error');return false}
   entry.receipt=receipt.id;
   entry.receiptMime=receipt.file.type;
   const cloud=window.KantongCloud;
   toast('Mengunggah struk secara privat…');
   if(!owner||window.KANTONG_CURRENT_USER?.id!==owner||!amt.isConnected||!$('#dq').open)return false;
   try {
    const saved=await cloud.saveReceiptEntry(entry,existing,receipt.file);
    if(window.KANTONG_CURRENT_USER?.id!==owner)return false;
    S=clean(saved);
    route();toast('Transaksi dan struk disimpan.','success');return true;
   } catch(error) {
    if(amt.isConnected)toast(error?.code==='40001'?'Transaksi berubah. Buka ulang sebelum mengedit.':'Struk gagal disimpan. Periksa koneksi atau policy Storage Supabase.','error');
    return false;
   }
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
 const T=today(),currentMonth=T.slice(0,7),mt=S.tx.filter(t=>t.date.startsWith(currentMonth));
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

 const monthName=month=>new Date(month+'-01T00:00:00').toLocaleDateString('id-ID',{month:'long',year:'numeric'});
 const dateShort=date=>new Date(date+'T00:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'short'});
 const monthPicker=(label,initial,onChange)=>{
  let selected=initial;
  const input=h('input',{type:'month',value:selected,max:currentMonth,'aria-label':label});
  input.addEventListener('change',()=>{
   const next=input.value;
   if(!/^([0-9]{4})-(0[1-9]|1[0-2])$/.test(next)||next>currentMonth){input.value=selected;return}
   selected=next;onChange(next);
  });
  return h('label',{class:'month-filter',title:label},ic('M4 4h16v16H4z|M8 2v4|M16 2v4|M4 9h16'),input);
 };

 // Category summary has its own month filter; the dashboard totals above stay on the current month.
 let categoryMonth=currentMonth;
 const categoryBody=h('div',{class:'dashboard-category-body'});
 const categoryMonthLabel=h('p',{class:'dashboard-card-subtitle'},monthName(categoryMonth));
 const categoryCard=h('section',{class:'pn dashboard-panel category-card'},
  h('div',{class:'dashboard-card-head'},
   h('div',{},h('h2',{},'Pengeluaran per kategori'),categoryMonthLabel),
   monthPicker('Pilih bulan pengeluaran per kategori',categoryMonth,month=>{
    categoryMonth=month;categoryMonthLabel.textContent=monthName(month);renderCategories();
   })),
  categoryBody);
 function renderCategories(){
  const rows=expenseCats().map(category=>[category,sum(S.tx.filter(t=>t.date.startsWith(categoryMonth)&&t.cat===category),'out')])
   .filter(item=>item[1]>0).sort((a,b)=>b[1]-a[1]);
  if(!rows.length){categoryBody.replaceChildren(empty('Belum ada pengeluaran pada '+monthName(categoryMonth)+'.'));return}
  const total=rows.reduce((value,item)=>value+item[1],0);
  const donut=sv('svg',{viewBox:'0 0 42 42',class:'donut','role':'img','aria-label':'Diagram persentase pengeluaran per kategori untuk '+monthName(categoryMonth)});
  donut.append(sv('circle',{cx:21,cy:21,r:15.9155,fill:'none',stroke:'var(--bg)','stroke-width':6}));
  let offset=25;
  rows.forEach(([category,value])=>{
   const percent=total>0?value/total*100:0;
   donut.append(sv('circle',{cx:21,cy:21,r:15.9155,fill:'none',stroke:col(category),'stroke-width':6,'stroke-dasharray':percent+' '+(100-percent),'stroke-dashoffset':offset}));
   offset-=percent;
  });
  const legend=h('ul',{},rows.map(([category,value])=>{
   const percent=total>0?Math.round(value/total*100):0;
   return h('li',{class:'category-legend-item','aria-label':category+', '+percent+' persen, '+rp(value)},
    h('span',{class:'category-legend-name'},h('i',{class:'sw',style:'background:'+col(category)}),h('span',{},category)),
    h('small',{class:'category-percent'},percent+'%'),
    h('strong',{class:'category-amount'},rp(value)));
  }));
  categoryBody.replaceChildren(h('div',{class:'lg dashboard-category-layout'},donut,legend));
 }
 renderCategories();

 // Four predictable date ranges make Pekan 1–4 available in every month.
 let chartMonth=currentMonth,activeWeek=1,chartMode='bars',selectedDate='';
 const chartMonthLabel=h('p',{class:'dashboard-card-subtitle'},monthName(chartMonth));
 const weekTabs=h('div',{class:'week-tabs',role:'tablist','aria-label':'Pilih pekan'});
 const chartArea=h('div',{class:'week-chart-area'});
 const chartTotal=h('p',{class:'week-chart-total'});
 let chartTipSeen=false;
 try{chartTipSeen=localStorage.getItem('kantong.week-chart-tip-seen')==='1'}catch{chartTipSeen=true}
 function dismissChartTip(){chartTip.hidden=true;try{localStorage.setItem('kantong.week-chart-tip-seen','1')}catch{}}
 const chartTip=h('div',{class:'chart-tip',role:'status',...(chartTipSeen?{hidden:''}:{})},
  h('span',{},'Pilih salah satu batang untuk melihat pengeluaran pada jam yang kamu catat.'),
  h('button',{type:'button',class:'chart-tip-close','aria-label':'Tutup petunjuk',title:'Tutup petunjuk',onclick:dismissChartTip},ic('M18 6L6 18|M6 6l12 12')));
 const weekBounds=(month,week)=>monthWeekRange(month,week);
 const renderWeekTabs=()=>{
  weekTabs.replaceChildren(...[1,2,3,4].map(week=>h('button',{
   type:'button',class:'week-tab'+(activeWeek===week?' active':''),
   role:'tab','aria-selected':String(activeWeek===week),
   'aria-label':'Pekan '+week,
   onclick:()=>{dismissChartTip();activeWeek=week;chartMode='bars';selectedDate='';renderWeekTabs();renderWeeklyChart();}
  },'Pekan '+week)));
 };
 const showChartTooltip=(tip,point)=>{
  tip.textContent='Pukul '+point.time+' · '+rp(point.amount)+' · '+point.count+' transaksi';
  tip.hidden=false;
 };
 const buildTimeChart=(entries,date)=>{
  const points=aggregateTimedExpenses(entries,date).map(point=>({
   ...point,minute:Number(point.time.slice(0,2))*60+Number(point.time.slice(3,5))
  }));
  const wrapper=h('div',{class:'line-chart-wrap'});
  const back=h('button',{type:'button',class:'chart-return',onclick:()=>{
   chartMode='bars';selectedDate='';renderWeeklyChart();
  }},ic('M15 18l-6-6 6-6|M9 12h12'),'Kembali ke grafik pekan');

  // Draw both axes even when no transaction has a recorded time.
  const x0=58,x1=326,y0=18,y1=155,plotWidth=x1-x0,plotHeight=y1-y0;
  const minMinute=points.length?points[0].minute:0;
  const maxMinute=points.length?points[points.length-1].minute:1439;
  const padding=points.length?(maxMinute===minMinute?60:Math.max(20,Math.round((maxMinute-minMinute)*.12))):0;
  const xMin=Math.max(0,minMinute-padding);
  const xMax=points.length?Math.min(1439,Math.max(minMinute+1,maxMinute+padding)):1439;
  const xRange=Math.max(1,xMax-xMin);
  const highestAmount=Math.max(0,...points.map(point=>point.amount));
  const yStep=Math.max(1000,Math.ceil(highestAmount/4/1000)*1000);
  const yMax=yStep*4;
  const xPos=point=>x0+(point.minute-xMin)/xRange*plotWidth;
  const yPos=point=>y1-point.amount/yMax*plotHeight;
  const compact=value=>'Rp '+new Intl.NumberFormat('id-ID',{notation:'compact',maximumFractionDigits:1}).format(value);
  const svg=sv('svg',{viewBox:'0 0 340 205',class:'time-chart-svg','role':'img','aria-label':'Grafik garis pengeluaran '+fmtD(date)+', sumbu mendatar jam transaksi dan sumbu tegak nominal'});
  for(let tick=0;tick<=4;tick++){
   const value=yMax*tick/4,y=y1-tick/4*plotHeight;
   svg.append(sv('line',{x1:x0,y1:y,x2:x1,y2:y,class:'chart-gridline'}),
    sv('text',{x:x0-8,y:y+3,'text-anchor':'end',class:'chart-axis-tick'},document.createTextNode(compact(value))));
  }
  for(let tick=0;tick<=4;tick++){
   const minute=Math.round(xMin+xRange*tick/4),x=x0+plotWidth*tick/4;
   const label=String(Math.floor(minute/60)).padStart(2,'0')+':'+String(minute%60).padStart(2,'0');
   svg.append(sv('line',{x1:x,y1:y1,x2:x,y2:y1+4,class:'chart-axis-line'}),
    sv('text',{x,y:y1+18,'text-anchor':'middle',class:'chart-axis-tick'},document.createTextNode(label)));
  }
  svg.append(sv('line',{x1:x0,y1:y0,x2:x0,y2:y1,class:'chart-axis-line'}),
   sv('line',{x1:x0,y1:y1,x2:x1,y2:y1,class:'chart-axis-line'}),
   sv('text',{x:13,y:90,transform:'rotate(-90 13 90)','text-anchor':'middle',class:'chart-axis-label'},document.createTextNode('Nominal')),
   sv('text',{x:(x0+x1)/2,y:198,'text-anchor':'middle',class:'chart-axis-label'},document.createTextNode('Jam transaksi')));
  if(points.length){
   const path=points.map((point,index)=>(index?'L':'M')+xPos(point).toFixed(2)+' '+yPos(point).toFixed(2)).join(' ');
   svg.append(sv('path',{d:path,class:'time-series-line'}));
  }
  const tooltip=h('div',{class:'chart-tooltip',role:'status',hidden:''});
  points.forEach(point=>{
   const description='Pukul '+point.time+', '+rp(point.amount)+', '+point.count+' transaksi';
   const circle=sv('circle',{cx:xPos(point),cy:yPos(point),r:7,class:'time-series-point',tabindex:0,role:'button','aria-label':description});
   circle.append(sv('title',{},document.createTextNode(description)));
   circle.addEventListener('pointerenter',()=>showChartTooltip(tooltip,point));
   circle.addEventListener('focus',()=>showChartTooltip(tooltip,point));
   circle.addEventListener('click',()=>showChartTooltip(tooltip,point));
   circle.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse')tooltip.hidden=true});
   circle.addEventListener('blur',()=>{tooltip.hidden=true});
   svg.append(circle);
  });
  if(!points.length){
   wrapper.append(h('p',{class:'chart-no-data'},'Belum ada transaksi pengeluaran yang mencatat jam pada tanggal ini. Gunakan tombol “Atur jam” saat mencatat transaksi agar titik grafik muncul.'));
  }
  wrapper.append(svg);
  if(points.length)wrapper.append(tooltip);
  wrapper.append(back);
  return wrapper;
 };
 const renderWeeklyChart=()=>{
  const bounds=weekBounds(chartMonth,activeWeek);
  if(!bounds){chartArea.replaceChildren(empty('Pekan tidak tersedia pada bulan ini.'));chartTotal.textContent='';return}
  const entries=S.tx.filter(t=>t.type==='out'&&!t.savingsDeposit&&t.date>=bounds.start&&t.date<=bounds.end)
   .sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||''));
  chartArea.replaceChildren();
  if(chartMode==='bars'){
   const total=entries.reduce((value,entry)=>value+entry.amt,0);
   chartTotal.textContent='Total '+rp(total)+' · '+dateShort(bounds.start)+'–'+dateShort(bounds.end)+'.';
   const days=Array.from({length:bounds.lastDay-bounds.firstDay+1},(_,index)=>{
    const day=bounds.firstDay+index,date=chartMonth+'-'+String(day).padStart(2,'0');
    return {day,date,weekday:DAY[new Date(date+'T00:00:00').getDay()],amount:0};
   });
   entries.forEach(entry=>{
    const dayIndex=Number(entry.date.slice(8,10))-bounds.firstDay;
    if(days[dayIndex])days[dayIndex].amount+=entry.amt;
   });
   const maxValue=Math.max(...days.map(day=>day.amount),1);
   const grid=h('div',{class:'daily-bars-grid',style:'--day-count:'+days.length});
   days.forEach(day=>{
    const height=day.amount?Math.max(5,day.amount/maxValue*100):3;
    const button=h('button',{
     type:'button',class:'daily-bar-item'+(day.amount?' has-expense':''),
     'data-date':day.date,
     title:day.weekday+', '+fmtD(day.date)+' · '+rp(day.amount),
     'aria-label':'Pilih '+day.weekday+', '+fmtD(day.date)+', pengeluaran '+rp(day.amount)+' untuk melihat grafik per jam',
     'aria-pressed':'false',
     onclick:()=>{dismissChartTip();selectedDate=day.date;chartMode='line';renderWeeklyChart();}
    },
     h('span',{class:'daily-bar-track'},h('i',{class:'daily-bar-fill'+(day.amount?' has-value':''),style:'height:'+height+'%'})),
     h('span',{class:'daily-bar-date'},String(day.day).padStart(2,'0')),
     h('span',{class:'daily-bar-weekday'},day.weekday));
    grid.append(button);
   });
   chartArea.replaceChildren(h('div',{class:'daily-bars-scroll'},grid));
  }else{
   const dayEntries=entries.filter(entry=>entry.date===selectedDate);
   chartTotal.textContent='Total '+rp(dayEntries.reduce((value,entry)=>value+entry.amt,0))+' · '+fmtD(selectedDate)+'.';
   chartArea.replaceChildren(buildTimeChart(dayEntries,selectedDate));
  }
 };
 const weekNavigation=h('div',{class:'week-navigation'},weekTabs);
 const chartCard=h('section',{class:'pn dashboard-panel weekly-card'},
  h('div',{class:'dashboard-card-head'},
   h('div',{},h('h2',{},'Pengeluaran per pekan'),chartMonthLabel),
   monthPicker('Pilih bulan untuk grafik pekanan',chartMonth,month=>{
    dismissChartTip();chartMonth=month;activeWeek=1;chartMode='bars';selectedDate='';chartMonthLabel.textContent=monthName(month);renderWeekTabs();renderWeeklyChart();
   })),
  weekNavigation,chartTip,chartArea,chartTotal);
 renderWeekTabs();renderWeeklyChart();

 const rec=S.tx.filter(t=>t.date===T).slice().reverse().slice(0,5);
 return h('div',{},head('Beranda',fmtD(T)),hero,
  h('div',{class:'cols dashboard-cards'},categoryCard,chartCard),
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
 const amount=moneyInput('','100000'),date=h('input',{type:'date',value:today(),required:''}),clock=timeControl();
 dialogForm('Setor ke '+g.name,[h('p',{class:'mute'},'Saldo tersedia: '+rp(balance())),fld('Nominal (Rp)',amount),fld('Tanggal',date),clock.element],()=>{
  const item=S.goals.find(x=>x.id===g.id),v=num(amount.value),selectedTime=clock.value();
  if(!dt(date.value)){toast('Tanggal tidak valid.','error');return false}
  if(!item||!v||v>balance()||item.saved+v>1e12||num(item.funded)+v>1e12){toast('Nominal melebihi saldo atau batas tabungan.','error');return false}
  if(S.tx.length>=5000){toast('Riwayat sudah mencapai 5.000 transaksi.','error');return false}
  const previous={saved:item.saved,funded:item.funded};
  const entry={id:uid(),date:date.value,...(selectedTime?{time:selectedTime}:{}),type:'out',cat:'Tabungan',amt:v,title:'Setoran: '+item.name,note:'Setoran tabungan',savingsDeposit:true,goalId:item.id};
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

