'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
function createMock(){const make=tag=>({tag,attrs:{},children:[],style:{},value:'',setAttribute(k,v){this.attrs[k]=String(v);if(k==='value')this.value=String(v)},addEventListener(){},append(...v){this.children.push(...v)},replaceChildren(...v){this.children=v}});const nodes=new Map();return {createElement:make,createElementNS:(_,t)=>make(t),createTextNode:t=>String(t),querySelector:s=>{if(!nodes.has(s))nodes.set(s,make(s));return nodes.get(s)}}}
test('script syntax and HTML references',()=>{const html=read('index.html');for(const [,url] of html.matchAll(/(?:src|href)="([^"]+)"/g)){if(/^https?:|^#/.test(url))continue;assert.ok(fs.existsSync(path.join(root,url)),url);if(url.endsWith('.js'))new vm.Script(read(url),{filename:url})}assert.ok(!html.includes('myspace'));assert.ok(!read('src/supabase-client.js').includes('MySpace'));assert.ok(!read('supabase-schema.sql').includes('myspace_items'))});
test('financial model and simulated page rendering',()=>{const app=read('src/app.js');const cut=app.indexOf("window.addEventListener('kantong-auth-change'");assert.ok(cut>0);const body="\nconst assert=(condition,label)=>{if(!condition)throw Error(label);count++};\nlet count=0;\nS=clean({});assert(budgetCards().length===6,'default budget cards');\nassert(categoryList('in').length===4,'default income categories');\nassert(removeBudget('Makan'),'remove budget');assert(!budgetCards().includes('Makan'),'hidden budget');\nassert(expenseCats().includes('Makan'),'transaction category retained');\nS=clean(JSON.parse(JSON.stringify(S)));assert(!budgetCards().includes('Makan'),'deletion persisted');\nassert(!setBudget(undefined,'makan',50000),'restore budget');assert(S.bud.Makan===50000&&budgetCards().includes('Makan'),'restored card');\nassert(addCategory('in','Bonus').name==='Bonus','add income category');assert(addCategory('in',' bonus ').existing,'duplicate check');\nassert(!expenseCats().includes('Bonus'),'income separated');\nS=clean({tx:[{id:'i',date:'2026-12-01',type:'in',cat:'Lainnya',amt:100000},{id:'o',date:'2026-12-01',type:'out',cat:'Makan',amt:10000,title:'Siang',note:'Catatan'}],goals:[{name:'Laptop',target:200000,saved:20000}],tasks:[{t:'Tugas lama'}]});\nassert(balance()===90000,'legacy deposit not deducted');assert(S.tx[1].title==='Siang','transaction title preserved');assert(S.tasks.length===1,'legacy task preserved');\nS.goals[0].saved+=15000;S.goals[0].funded+=15000;assert(balance()===75000,'new deposit deducted');assert(sum(S.tx,'out')===10000,'deposit not expense');\nS=clean(JSON.parse(JSON.stringify(S)));assert(balance()===75000,'balance after reload');\nS.goals=[];assert(balance()===90000,'return funded balance');\nfor(const c of budgetCards())removeBudget(c);assert(budgetCards().length===0,'all cards removable');S=clean(JSON.parse(JSON.stringify(S)));assert(budgetCards().length===0,'empty persists');assert(S.tx.length===2,'history preserved');\nS=clean(JSON.parse('{\"bud\":{\"__proto__\":100},\"goals\":[{\"name\":\"x\",\"target\":1,\"saved\":5,\"funded\":99}]}'));assert(Object.getPrototypeOf(S.bud)===null,'safe budget map');assert(S.goals[0].funded===5,'funded clamp');\nS=clean({});const all=n=>[n,...(n.children||[]).filter(x=>x&&typeof x==='object').flatMap(all)];\nassert(all(V.anggaran()).filter(x=>x.attrs.class?.includes('budget-card')).length===6,'render defaults');

S=clean({tx:[
 {id:'food',date:today(),type:'out',cat:'Makan',amt:75000},
 {id:'ride',date:today(),type:'out',cat:'Transport',amt:25000}
]});
const homeNodes=all(V.beranda());
assert(homeNodes.some(x=>x.attrs.class==='balance-toggle'),'saldo privacy control');
assert(homeNodes.some(x=>x.attrs.class==='category-percent'&&x.children.includes('75%')),'category percentage visible');
assert(homeNodes.some(x=>x.attrs.class==='category-percent'&&x.children.includes('25%')),'category share calculated from visible categories');
\nassert(all(V.anggaran()).filter(x=>x.attrs['aria-label']?.startsWith('Hapus anggaran ')).length===6,'render delete icons');\nconst accountRows=all(accountSettings());
assert(accountRows.filter(x=>x.attrs['aria-label']?.startsWith('Ubah ')).length===1,'only name is editable');
assert(accountRows.some(x=>x.attrs.class==='setting-line setting-readonly'),'email remains read-only');\nassert(!Object.hasOwn(V,'myspace'),'removed page');assert(!NAV.some(([id])=>id==='myspace'),'removed menu');\nlocation.hash='#myspace';route();assert(document.querySelector('#main').children.length===1,'legacy route fallback');\nassert(document.querySelector('#nav').children.length===5,'five navigation items');\nfor(const [id] of NAV){location.hash='#'+id;route();assert(document.querySelector('#main').children.length===1,'render '+id);assert(document.querySelector('#nav').children.length===5,'five navbar items '+id)}\nS=clean({});assert(transactionCategories('out').length===6,'default chooser');\nassert(!setBudget(undefined,'Buku',10000),'new budget');\nassert(transactionCategories('out').includes('Buku'),'new budget visible');\nS.tx.push({id:'historical',type:'out',cat:'Buku',amt:1000,date:'2026-12-01'});\nassert(removeBudget('Buku'),'archive budget');\nassert(!transactionCategories('out').includes('Buku'),'archived category hidden for new');\nassert(transactionCategories('out',S.tx[0]).includes('Buku'),'historical edit allowed');\nassert(!canUseCategory('out','Buku'),'reject new archived category');\nassert(expenseCats().includes('Buku')&&sum(S.tx,'out')===1000,'report intact');\nS=clean(JSON.parse(JSON.stringify(S)));assert(!transactionCategories('out').includes('Buku'),'archive reload');\nassert(addCategory('out','buku').restored,'restore via plus');\nassert(transactionCategories('out').includes('Buku')&&budgetCards().includes('Buku'),'restore both');\nfor(const c of budgetCards())removeBudget(c);assert(transactionCategories('out').length===0,'no categories safe');\nassert(!canUseCategory('out',''),'empty selection rejected');\nassert(transactionCategories('in').length===4,'income unchanged');\nreturn count;\n";const code=read('src/finance.js')+'\n'+read('src/views.js')+'\n'+app.slice(0,cut)+'\n'+body;const result=new Function('document','window','localStorage','location',code)(createMock(),{KANTONG_CURRENT_USER:null},{getItem:()=>null},{hash:''});assert.equal(result,52)});

test('public email redirects',()=>{const ctx={URL};vm.createContext(ctx);vm.runInContext(read('src/auth-redirect.js'),ctx);const check=vm.runInContext('KantongAuthRedirect',ctx);assert.equal(check.emailURL({origin:'https://preview.example.com',pathname:'/'},{}),'https://preview.example.com/');assert.throws(()=>check.emailURL({origin:'http://127.0.0.1:5500',pathname:'/index.html'},{}));assert.equal(check.emailURL({origin:'http://127.0.0.1:5500',pathname:'/index.html'},{publicAppUrl:'https://app.example.com/'}),'https://app.example.com/');for(const url of ['http://app.example.com','https://localhost','https://127.0.0.1','https://app.example.com/#token','https://user:pass@app.example.com'])assert.equal(check.publicURL(url),null,url)});

test('Google entry and isolated email confirmation contract',()=>{
 const auth=read('src/auth.js'),cloud=read('src/supabase-client.js'),views=read('src/views.js'),confirm=read('src/email-confirm.js');
 assert.match(auth,/Masuk ke Kantong/);
 assert.match(auth,/provider: 'google'/);
 assert.doesNotMatch(auth,/signInWithOtp|signInWithPassword|resetPasswordForEmail|\.signUp\(/);
 assert.match(cloud,/persistSession: true/);
 assert.match(cloud,/autoRefreshToken: true/);
 assert.doesNotMatch(views,/KantongAuthRedirect\.confirmationURL\(\)/);
 assert.doesNotMatch(views,/accountEditor\('email'\)|Ubah email/);
 assert.match(views,/account-logout/);
 assert.match(confirm,/persistSession: false/);
 assert.match(confirm,/verifyOtp\(\{ token_hash: token, type: 'email_change' \}\)/);
 assert.match(confirm,/history\.replaceState/);
 new vm.Script(confirm);
 const ctx={URL};vm.createContext(ctx);vm.runInContext(read('src/auth-redirect.js'),ctx);
 const helper=vm.runInContext('KantongAuthRedirect',ctx);
 assert.equal(helper.confirmationURL({origin:'https://preview.example.com',pathname:'/'},{}),'https://preview.example.com/auth-confirm.html');
 assert.equal(helper.confirmationURL({origin:'http://127.0.0.1:5500',pathname:'/index.html'},{publicAppUrl:'https://app.example.com/'}),'https://app.example.com/auth-confirm.html');
});
