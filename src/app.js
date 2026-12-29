/* App navigation, account lifecycle and synchronization. Loaded after views.js. */
'use strict';
const NAV=[['beranda','Beranda'],['transaksi','Transaksi'],['rincian','Rincian'],['utang','Utang']];
let noticeSnapshot=null;
function announceNotices(){
 const current=notices(),signature=current.join('\u001f');
 if(noticeSnapshot===null){noticeSnapshot=signature;return}
 if(signature===noticeSnapshot)return;
 const previous=new Set(noticeSnapshot?noticeSnapshot.split('\u001f'):[]);
 const fresh=current.filter(message=>!previous.has(message));
 noticeSnapshot=signature;
 if(fresh.length)toast(fresh[fresh.length-1],'info');
}
function route(){
 const hash=location.hash.slice(1);
 const aliases={data:'setting',profil:'setting',anggaran:'rincian',tabungan:'rincian'};
 const requested=aliases[hash]||(/^(ask[-_ ]?space)$/i.test(hash)?'beranda':hash);
 const k=Object.prototype.hasOwnProperty.call(V,requested)?requested:'beranda';
 const links=NAV.map(([id,label])=>h('a',{href:'#'+id,'aria-current':id===k?'page':'false'},ic(IC[id]||IC.rincian),label));
 const add=h('button',{type:'button',class:'nav-add','aria-label':'Tambah data',title:'Tambah data',onclick:()=>openQuickAdd()},ic(IC.plus),h('span',{},'Tambah'));
 $('#nav').replaceChildren(links[0],links[1],add,links[2],links[3]);
 const page=V[k]();
 page.className=(page.className||'')+' page-enter';
 $('#main').replaceChildren(page);
 renderAccount();
 if(typeof announceNotices==='function')announceNotices();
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
  noticeSnapshot=notices().join('\u001f');
  if($('#dq').open)$('#dq').close();
  route();
  return;
 }
 if(activeCloudUser===user.id&&window.KANTONG_CLOUD_READY){renderAccount();if(location.hash==='#setting'&&!$('#dq').open)route();return;}
 if(loadingCloudUser===user.id)return;
 loadingCloudUser=user.id;
 const keepCached=activeCloudUser===user.id;
 window.KANTONG_CLOUD_READY=false;
 if(!keepCached){if($('#dq').open)$('#dq').close();S=blank();route();}
 const authScreen=document.getElementById('auth-screen');
 if(authScreen){
  authScreen.replaceChildren(h('section',{class:'auth-card'},
   h('div',{class:'loading-mark'},h('img',{src:'assets/logo.webp',alt:''})),h('h1',{},keepCached?'Menyambungkan kembali':'Menyiapkan Kantong'),
   h('p',{},'Memuat catatan akunmu.'),h('div',{class:'loading-track',role:'progressbar','aria-label':'Memuat data akun'},h('i'))));
  authScreen.hidden=false;
 }
 document.body.classList.add('auth-booting','auth-signed-out');
 try{
  const initial=await window.KantongCloud.loadFinance(S);
  if(!window.KANTONG_CURRENT_USER||window.KANTONG_CURRENT_USER.id!==user.id)return;
  S=clean(initial);
  noticeSnapshot=notices().join('\u001f');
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
   toast('Data berhasil disinkronkan.','success');
  });
  route();
 }catch(error){
  if(window.KANTONG_CURRENT_USER?.id!==user.id)return;
  console.error('Kantong initial sync:',error);
  try{
   const cached=localStorage.getItem('kantong.v1.user.'+user.id);
   if(cached){
    S=clean(JSON.parse(cached));
    noticeSnapshot=notices().join('\u001f');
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
// Refresh authoritative account data after returning from an email confirmation.
let refreshingAccount=false;
async function refreshAccountOnReturn(){
 const current=window.KANTONG_CURRENT_USER;
 if(!current?.id||refreshingAccount||document.hidden)return;
 refreshingAccount=true;
 try{
  const {data,error}=await window.KantongCloud.client.auth.getUser();
  if(error||data?.user?.id!==current.id||window.KANTONG_CURRENT_USER?.id!==current.id)return;
  const changed=window.KANTONG_CURRENT_USER.email!==data.user.email;
  if(changed){
   const refreshed=await window.KantongCloud.client.auth.refreshSession();
   if(refreshed.error||window.KANTONG_CURRENT_USER?.id!==current.id)return;
   window.KANTONG_CURRENT_USER=refreshed.data.user||data.user;
   if(!$('#dq').open)route();else renderAccount();
   toast('Email akun diperbarui.','success');
  }
 }catch(error){console.warn('Account refresh unavailable',error?.code||'network')}
 finally{refreshingAccount=false}
}
window.addEventListener('focus',refreshAccountOnReturn);
document.addEventListener('visibilitychange',refreshAccountOnReturn);
window.addEventListener('kantong-auth-notice',event=>toast(event.detail,'error'));
document.addEventListener('click',event=>{
 const menu=document.querySelector('.account-menu[open]');
 if(menu&&!menu.contains(event.target))menu.open=false;
});
document.addEventListener('keydown',event=>{
 const menu=document.querySelector('.account-menu[open]');
 if(event.key==='Escape'&&menu){menu.open=false;menu.querySelector('summary')?.focus()}
});
window.addEventListener('kantong-cloud-error',event=>{
 const message=event.detail&&event.detail.message;
 toast('Sinkronisasi belum berhasil. Data lokal masih tersedia.','error');
});
$('#desktop-add')?.addEventListener('click',()=>openQuickAdd());
const transactionDialog=$('#dq');
transactionDialog.addEventListener('cancel',e=>{if(transactionDialog.querySelector('[aria-busy=true]'))e.preventDefault()});
transactionDialog.addEventListener('click',e=>{if(e.target===transactionDialog&&!transactionDialog.querySelector('[aria-busy=true]'))transactionDialog.close()});
addEventListener('hashchange',()=>{route();scrollTo(0,0)});
route();


window.addEventListener('online',()=>{
 const user=window.KANTONG_CURRENT_USER;
 if(user&&!window.KANTONG_CLOUD_READY&&!loadingCloudUser)connectAccount({user});
});
