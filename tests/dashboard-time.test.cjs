'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

function financeModel() {
  const context = {
    localStorage: { getItem: () => null, setItem: () => {} },
    window: {},
    console
  };
  return vm.runInNewContext(read('src/finance.js') + '\n({ clean, tm, monthWeekRange, aggregateTimedExpenses })', context);
}

test('optional transaction times accept valid HH:MM and ignore invalid values', () => {
  const { clean, tm } = financeModel();
  const data = clean({ tx: [
    { id: 'midnight', date: '2026-12-01', type: 'out', cat: 'Makan', amt: 1000, time: '00:00' },
    { id: 'last-minute', date: '2026-12-02', type: 'in', cat: 'Lainnya', amt: 2000, time: '23:59' },
    { id: 'invalid-hour', date: '2026-12-03', type: 'out', cat: 'Makan', amt: 3000, time: '24:00' },
    { id: 'invalid-minute', date: '2026-12-04', type: 'out', cat: 'Makan', amt: 4000, time: '12:60' },
    { id: 'legacy', date: '2026-12-05', type: 'out', cat: 'Makan', amt: 5000 }
  ] });

  assert.equal(data.tx[0].time, '00:00');
  assert.equal(data.tx[1].time, '23:59');
  assert.equal(Object.hasOwn(data.tx[2], 'time'), false);
  assert.equal(Object.hasOwn(data.tx[3], 'time'), false);
  assert.equal(Object.hasOwn(data.tx[4], 'time'), false);
  assert.equal(tm('9:30'), '');
  assert.equal(tm('09:30'), '09:30');
});

test('dashboard exposes independent month filters, four week ranges and an interactive time chart', () => {
  const views = read('src/views.js');
  const css = read('styles/dashboard-refinements.css');
  const html = read('index.html');

  assert.match(views, /Pilih bulan pengeluaran per kategori/);
  assert.match(views, /Pilih bulan untuk grafik pekanan/);
  assert.match(views, /\[1,2,3,4\]/);
  assert.match(views, /week-tab/);
  assert.match(views, /type:'month'/);
  assert.match(views, /time-series-point/);
  assert.match(views, /pointerenter/);
  assert.match(views, /function timeControl/);
  assert.match(views, /'Atur jam'/);
  assert.match(css, /\.week-navigation/);
  assert.match(css, /\.time-series-line/);
  assert.match(css, /\.dashboard-panel/);
  assert.match(html, /styles\/dashboard-refinements\.css/);
});

test('transaction history only displays a time when the transaction has one', () => {
  const views = read('src/views.js');
  const finance = read('src/finance.js');
  assert.match(views, /t\.time\?' · Pukul '\+t\.time:''/);
  assert.match(finance, /\.\.\(time\?\{time\}:\{\}\)/);
});


test('Pekan 4 includes all remaining dates through the last day of the month', () => {
  const { monthWeekRange } = financeModel();
  const cases = [
    ['2026-12', '2026-12-22', '2026-12-31'],
    ['2026-11', '2026-11-22', '2026-11-30'],
    ['2028-02', '2028-02-22', '2028-02-29'],
    ['2027-02', '2027-02-22', '2027-02-28']
  ];
  for (const [month, start, end] of cases) {
    const range = monthWeekRange(month, 4);
    assert.equal(range.start, start);
    assert.equal(range.end, end);
  }
  assert.equal(monthWeekRange('2026-12', 1).end, '2026-12-07');
  assert.equal(monthWeekRange('2026-12', 2).start, '2026-12-08');
  assert.equal(monthWeekRange('2026-12', 3).end, '2026-12-21');
  assert.equal(monthWeekRange('2026-13', 4), null);
  assert.equal(monthWeekRange('2026-12', 5), null);
});

test('each daily bar opens a time chart for that date and a dismissible first-use tip is present', () => {
  const views = read('src/views.js');
  assert.match(views, /daily-bar-item/);
  assert.match(views, /selectedDate=day.date;chartMode='line'/);
  assert.match(views, /aggregateTimedExpenses\(entries,date\)/);
  assert.match(views, /Pilih salah satu batang/);
  assert.match(views, /kantong.week-chart-tip-seen/);
  assert.match(views, /chart-tip-close/);
  assert.doesNotMatch(views, /week-arrow/);
});

test('month picker is icon-only, tabs have no arrows, cards have spacing and time button is full width', () => {
  const views = read('src/views.js');
  const css = read('styles/dashboard-refinements.css');
  assert.match(views, /class:'month-filter'/);
  assert.match(css, /\.month-filter input\s*\{[\s\S]*opacity:\s*0/);
  assert.match(css, /\.week-tabs\s*\{[\s\S]*grid-template-columns:\s*repeat\(4/);
  assert.match(css, /\.dashboard-cards\s*\{[\s\S]*margin-top:/);
  assert.match(css, /\.dashboard-cards\s*\{[\s\S]*gap:/);
  assert.match(css, /\.time-control\s*\{[\s\S]*width:\s*100%/);
  assert.match(css, /\.time-toggle\s*\{[\s\S]*width:\s*100%/);
});


test('selectedDate is declared in Beranda state for both week and daily chart interactions',()=>{
 const views=read('src/views.js');
 assert.match(views,/let chartMonth=currentMonth,activeWeek=1,chartMode='bars',selectedDate='';/);
 assert.match(views,/selectedDate=day\.date;chartMode='line';renderWeeklyChart\(\)/);
 assert.match(views,/selectedDate='';renderWeeklyChart\(\)/);
});
test('timed expenses are grouped by HH:MM for exactly one day',()=>{
 const {aggregateTimedExpenses}=financeModel();
 const actual=aggregateTimedExpenses([
  {date:'2026-12-09',type:'out',amt:20000,time:'09:00'},
  {date:'2026-12-09',type:'out',amt:30000,time:'09:00'},
  {date:'2026-12-09',type:'out',amt:10000,time:'18:30'},
  {date:'2026-12-10',type:'out',amt:50000,time:'12:00'},
  {date:'2026-12-09',type:'in',amt:90000,time:'10:00'},
  {date:'2026-12-09',type:'out',amt:60000,time:'11:00',savingsDeposit:true},
  {date:'2026-12-09',type:'out',amt:70000}
 ],'2026-12-09');
 assert.deepEqual(JSON.parse(JSON.stringify(actual)),[
  {time:'09:00',amount:50000,count:2},
  {time:'18:30',amount:10000,count:1}
 ]);
});
test('line chart keeps X and Y axes visible when a selected day has no timed transactions',()=>{
 const views=read('src/views.js');
 const chart=views.slice(views.indexOf('const buildTimeChart='),views.indexOf('const renderWeeklyChart='));
 assert.match(chart,/const svg=sv\('svg'/);
 assert.match(chart,/Jam transaksi/);
 assert.match(chart,/Nominal/);
 assert.match(chart,/chart-no-data/);
  assert.ok(chart.indexOf("const svg=sv('svg'") < chart.indexOf('if(!points.length)'), 'axes must be created before the no-data message');
});
test('Atur jam label is centered and its clock icon is independently positioned',()=>{
 const css=read('styles/dashboard-refinements.css');
 const button=css.slice(css.lastIndexOf('.time-toggle {'));
 assert.match(button,/justify-content:\s*center/);
 assert.match(button,/text-align:\s*center/);
 assert.match(button,/width:\s*100%/);
 assert.match(button,/\.time-toggle svg\s*\{[\s\S]*position:\s*absolute[\s\S]*left:/);
});


test('week tabs and individual day bars work through real Beranda click handlers', () => {
  class MockElement {
    constructor(tagName) { this.tagName=tagName; this.attributes={}; this.children=[]; this.listeners={}; this.hidden=false; this._text=null; }
    setAttribute(name,value) { this.attributes[name]=String(value); }
    addEventListener(type,callback) { (this.listeners[type] ||= []).push(callback); }
    append(...nodes) { for (const node of nodes.flat()) this.children.push(node==null?'':node); }
    replaceChildren(...nodes) { this.children=[]; this._text=null; this.append(...nodes); }
    set textContent(value) { this._text=String(value); this.children=[]; }
    get textContent() { return this._text!==null?this._text:this.children.map(node=>typeof node==='string'?node:node.textContent||'').join(''); }
    get className() { return this.attributes.class||''; }
    click() { for (const callback of this.listeners.click||[]) callback({type:'click'}); }
    focus() { for (const callback of this.listeners.focus||[]) callback({type:'focus'}); }
    findAll(predicate,matches=[]) {
      if(predicate(this))matches.push(this);
      for(const child of this.children)if(child&&typeof child==='object'&&typeof child.findAll==='function')child.findAll(predicate,matches);
      return matches;
    }
  }
  const document={
    createElement:tag=>new MockElement(tag),
    createElementNS:(_namespace,tag)=>new MockElement(tag),
    createTextNode:value=>String(value)
  };
  const h=(tag,attrs,...children)=>{
    const element=document.createElement(tag);
    for(const [name,value] of Object.entries(attrs||{})){
      if(name.startsWith('on'))element.addEventListener(name.slice(2),value);
      else element.setAttribute(name,value);
    }
    element.append(...children);
    return element;
  };
  const sv=(tag,attrs,...children)=>{
    const element=document.createElementNS('svg',tag);
    for(const [name,value] of Object.entries(attrs||{}))element.setAttribute(name,value);
    element.append(...children);
    return element;
  };
  const finance=financeModel(),storage=new Map();
  const context={
    document,h,sv,ic:()=>new MockElement('svg'),
    localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,String(value))},
    S:{next:'',tx:[
      {id:'a',date:'2026-12-09',type:'out',cat:'Makan',amt:20000,time:'09:00'},
      {id:'b',date:'2026-12-09',type:'out',cat:'Makan',amt:30000,time:'09:00'},
      {id:'c',date:'2026-12-09',type:'out',cat:'Makan',amt:15000,time:'18:30'},
      {id:'d',date:'2026-12-10',type:'out',cat:'Makan',amt:25000}
    ]},
    V:{},today:()=> '2026-12-31',
    sum:(items,type)=>items.filter(item=>item.type===type).reduce((total,item)=>total+item.amt,0),
    balance:()=>500000,bar:()=>h('div',{class:'mock-progress'}),
    expenseCats:()=>['Makan'],col:()=> '#0f8b6d',
    empty:message=>h('div',{class:'empty'},message),head:()=>h('div',{class:'page-head'}),
    txRow:()=>h('div',{class:'transaction-row'}),fmtD:date=>date,
    rp:value=>'Rp '+new Intl.NumberFormat('id-ID').format(value),
    DAY:['Min','Sen','Sel','Rab','Kam','Jum','Sab'],
    tm:finance.tm,monthWeekRange:finance.monthWeekRange,aggregateTimedExpenses:finance.aggregateTimedExpenses
  };
  const source=read('src/views.js'),begin=source.indexOf('V.beranda=()=>{'),finish=source.indexOf('\nV.transaksi=()=>',begin);
  assert.ok(begin>=0&&finish>begin,'Beranda function block must be present');
  vm.runInNewContext("'use strict';\n"+source.slice(begin,finish),context);
  const root=context.V.beranda();
  const byClass=name=>root.findAll(element=>element.className.split(/\\s+/).includes(name));
  const tab=week=>byClass('week-tab').find(element=>element.textContent==='Pekan '+week);

  tab(2).click();
  assert.deepEqual(byClass('daily-bar-date').map(element=>element.textContent),['08','09','10','11','12','13','14']);
  tab(3).click();
  assert.deepEqual(byClass('daily-bar-date').map(element=>element.textContent),['15','16','17','18','19','20','21']);
  tab(4).click();
  assert.deepEqual(byClass('daily-bar-date').map(element=>element.textContent),['22','23','24','25','26','27','28','29','30','31']);

  tab(2).click();
  const noTimeDay=byClass('daily-bar-item').find(element=>element.attributes.title.includes('2026-12-10'));
  assert.ok(noTimeDay,'Pekan 2 should show day 10');
  noTimeDay.click();
  assert.equal(byClass('time-chart-svg').length,1,'Selecting a day must render the X/Y chart');
  assert.equal(byClass('chart-no-data').length,1,'A day without a recorded hour still shows the axes and guidance');

  byClass('chart-return')[0].click();
  const timedDay=byClass('daily-bar-item').find(element=>element.attributes.title.includes('2026-12-09'));
  timedDay.click();
  assert.equal(byClass('time-chart-svg').length,1);
  assert.equal(byClass('time-series-point').length,2,'Transactions at the same time are grouped into one point');
  byClass('time-series-point')[0].click();
  assert.match(byClass('chart-tooltip')[0].textContent,/Pukul 09:00/);
});
