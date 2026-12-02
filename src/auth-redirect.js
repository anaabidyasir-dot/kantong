/* Public HTTPS email redirects; never use a localhost URL in cross-device mail. */
'use strict';
const KantongAuthRedirect=(()=>{
 function publicURL(raw){
  try{
   const u=new URL(raw);
   if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash)return null;
   const host=u.hostname.toLowerCase();
   if(!host.includes('.')||host.endsWith('.localhost')||host.endsWith('.local')||/^\d+\.\d+\.\d+\.\d+$/.test(host)||host.includes(':'))return null;
   return u.href;
  }catch{return null}
 }
 function emailURL(current=window.location,config=window.KANTONG_SUPABASE_CONFIG||{}){
  const here=publicURL(current.origin+current.pathname);
  if(here)return here;
  const configured=publicURL(config.publicAppUrl||'');
  if(configured)return configured;
  throw new Error('Buka Kantong melalui alamat HTTPS Netlify atau isi publicAppUrl sebelum meminta tautan email. Localhost tidak dapat dibuka dari HP.');
 }
 const callbackError=typeof window!=='undefined'&&[window.location.search,window.location.hash.slice(1)].some(value=>new URLSearchParams(value).has('error')||new URLSearchParams(value).has('error_code'));
 function confirmationURL(current,config){ return new URL('auth-confirm.html',emailURL(current,config)).href; }
 return Object.freeze({publicURL,emailURL,confirmationURL,callbackError});
})();
