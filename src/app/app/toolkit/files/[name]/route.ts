import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { currentUser, isPaid } from "@/lib/auth";

// The Trader Reset Kit files live outside public/, so only signed-in users can open or download them.
const FILES: Record<string, string> = {
  "dashboard.html": "text/html; charset=utf-8",
  "trader-reset-kit-2027.xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "trader-reset-kit-workbook.pdf": "application/pdf",
  "trader-reset-kit-user-guide.pdf": "application/pdf",
};

// Inside OrderBlocks the kit's own sidebar and phone header are hidden: the page around it shows the menu instead.
// Its colours are swapped for OrderBlocks' dark glass look, whatever theme the kit was left on.
const EMBED = `<style>
.side,.top{display:none!important}main{padding:20px 24px 40px}
.demo:has([data-a=cleardemo]){display:none!important}
.addtrade{margin:0 0 16px;padding:10px 18px;font-weight:700;box-shadow:0 10px 30px -12px #c8f135}
.closeform{float:right;padding:6px 12px;font-size:13px}
.jhead{margin-bottom:14px!important}.jtools{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.jtools .addtrade{margin:0;padding:8px 16px;box-shadow:0 8px 24px -12px #c8f135}
.card.jfilt{margin:0 0 14px!important;padding:0 0 14px!important;background:none!important;border:0!important;border-bottom:1px solid rgba(255,255,255,.07)!important;border-radius:0!important;box-shadow:none!important;backdrop-filter:none!important}
#jform{margin-bottom:16px}
.cktop{display:flex;flex-wrap:wrap;align-items:center;gap:12px 22px;padding:14px 18px!important}.cktop>div:first-child{margin:0!important;flex-wrap:nowrap!important}.cktop>p{margin:0!important;font-size:13px;color:var(--mut)}
#ckhead{flex:1;min-width:320px;display:grid;grid-template-columns:auto minmax(80px,1fr) auto;align-items:center;gap:6px 16px}#ckhead>div:first-child{gap:8px!important;align-items:baseline}#ckhead>div:first-child b{font-size:26px!important}#ckhead .sub{font-size:12px}#ckhead .bar{margin:0}#ckhead>div:last-child{margin:0!important;gap:6px!important}#ckhead .tag{font-size:11px}
#ckhead>div:last-child{display:none!important}#ckhead{grid-template-columns:auto minmax(80px,1fr);min-width:240px}.cktop label{font-size:0;max-width:150px!important;min-width:0!important}.cktop label input{font-size:13px;padding:7px 10px}.cktop>div:first-child button{padding:7px 11px;font-size:13px}
#ckhist tr:has(th){display:none}#ckhist td{border:0!important}.ckcols .sub{font-size:12px!important}.ckcols h2{font-size:14px}
.ckacts{margin-left:auto}
[data-pg=daily] form[data-m=daily]{display:grid;grid-template-columns:repeat(2,minmax(0,150px)) repeat(3,minmax(0,1fr)) auto;gap:10px;align-items:end}[data-pg=daily] form[data-m=daily] label{margin:0}[data-pg=daily] form[data-m=daily]>button{height:40px}@media(max-width:1000px){[data-pg=daily] form[data-m=daily]{grid-template-columns:1fr 1fr}}
[data-pg=daily] .card h2,[data-pg=psych] .card h2{margin:0 0 12px}
[data-pg=capital] form[data-m=capital]{display:grid;grid-template-columns:minmax(0,160px) minmax(0,160px) minmax(0,180px) minmax(0,1fr) auto;gap:10px;align-items:end}[data-pg=capital] form label{margin:0}[data-pg=capital] form>button{height:40px}[data-pg=capital] .card h2{margin:0 0 12px}[data-pg=capital]>.card+.card{margin-top:14px!important}@media(max-width:1000px){[data-pg=capital] form[data-m=capital]{grid-template-columns:1fr 1fr}}[data-pg=daily]>.card+.card{margin-top:14px!important}
[data-pg=psych] .pf{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 22px}[data-pg=psych] .pf>:not(.pr){grid-column:1/-1}[data-pg=psych] .pf>label:first-child{max-width:200px!important}[data-pg=psych] .pf>label small{display:none}
[data-pg=psych] .pr{padding:10px 0!important;gap:10px}[data-pg=psych] .pr small{font-size:11.5px;color:var(--mut);line-height:1.35}[data-pg=psych] .pr b{font-size:13.5px}
[data-pg=calc]>.grid.g2{grid-template-columns:minmax(0,1.15fr) minmax(0,1fr)!important;gap:16px!important}@media(max-width:1000px){[data-pg=calc]>.grid.g2{grid-template-columns:1fr!important}}
#cform{padding:20px 22px!important}#cform h2{display:flex;align-items:center;gap:10px;margin:22px 0 12px;font-size:11px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--mut)}#cform h2:first-child{margin-top:0}
#cform h2::before{content:attr(data-n);display:grid;place-items:center;width:22px;height:22px;border-radius:7px;background:rgba(200,241,53,.14);color:#c8f135;font-size:11.5px;letter-spacing:0;font-family:ui-monospace,monospace}#cform h2::after{content:'';flex:1;height:1px;background:rgba(255,255,255,.07)}
#cform .cg{gap:12px;margin-bottom:6px}#cform label{font-size:12.5px;color:#d9e1e4}#cform small{font-size:11px;line-height:1.4;color:var(--mut);margin-top:5px}#cform>div:last-child{margin-top:18px;padding-top:16px;border-top:1px solid rgba(255,255,255,.07)}#cform>div:last-child button{padding:7px 13px;font-size:12.5px}
.crange{margin-top:8px}.crange input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:4px;padding:0!important;border:0!important;border-radius:99px;background:linear-gradient(90deg,#c8f135 var(--p,0%),rgba(255,255,255,.1) var(--p,0%))!important;cursor:pointer;outline:none}
.crange input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;border-radius:50%;background:#c8f135;border:3px solid #10161a;box-shadow:0 0 0 1px #c8f135,0 0 12px rgba(200,241,53,.5)}
.crange input[type=range]::-moz-range-thumb{width:12px;height:12px;border-radius:50%;background:#c8f135;border:3px solid #10161a}
.crange input[type=range]:focus-visible{outline:none!important;box-shadow:none!important}.crange input[type=range]:focus-visible::-webkit-slider-thumb{box-shadow:0 0 0 1px #c8f135,0 0 0 5px rgba(200,241,53,.25)}
.crend{display:flex;justify-content:space-between;align-items:center;margin-top:6px;font-size:10.5px;color:var(--mut);font-family:ui-monospace,monospace}.crend b{color:#c8f135;font-size:11.5px}
.cside{position:sticky;top:16px;display:flex;flex-direction:column;gap:12px}
#cres>.card:first-child:not(.kpi){padding:34px 24px!important;text-align:center;border-style:dashed!important}#cres>.card:first-child:not(.kpi) .sub{font-size:13px}
#cres>.grid.g2{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:10px!important}#cres .kpi{padding:14px!important;border-radius:14px!important}#cres .kpi span{font-size:11.5px}#cres .kpi b{font-size:19px!important;margin:4px 0}#cres .kpi span:last-child{font-size:10.5px;line-height:1.35}
#cres>.card:not(.kpi){margin-top:12px!important}#cres h2,.cinfo h2{font-size:14px;margin:0 0 10px}
.cwarn{margin:0!important;font-size:11.5px!important;line-height:1.5;padding:10px 12px!important;color:#d8c89a!important}
.cs{list-style:none;padding:0;margin:0;counter-reset:cs}.cs li{counter-increment:cs;position:relative;padding:8px 0 8px 34px;margin:0!important;font-size:12.5px;line-height:1.55;color:#c4ced2;border-bottom:1px dashed rgba(255,255,255,.06)}.cs li:last-child{border:0}
.cs li::before{content:counter(cs);position:absolute;left:0;top:8px;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-size:11px;font-family:ui-monospace,monospace;background:rgba(255,255,255,.06);color:var(--mut)}.cs li b{color:#fff}
.cinfo{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:16px;margin-top:16px;align-items:start}.cinfo>.card{margin:0!important}.cinfo p{font-size:13px;line-height:1.6;color:#c4ced2}.cinfo .sub{font-size:12px!important}@media(max-width:1000px){.cinfo{grid-template-columns:1fr}}
[data-pg=weekly] form[data-m],[data-pg=playbook] form[data-m],[data-pg=learning] form[data-m]{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end}[data-pg=weekly] form[data-m] label,[data-pg=playbook] form[data-m] label,[data-pg=learning] form[data-m] label{margin:0;flex:1 1 200px}[data-pg=weekly] form label:has([type=date]),[data-pg=learning] form label:has([type=date]),[data-pg=playbook] form label:has(select){flex:0 0 190px}[data-mod] form[data-m]>button{height:40px}
[data-mod] .card h2{margin:0 0 12px}[data-mod]>.card+.card{margin-top:14px!important}
[data-pg=planner]>div:has(>[data-a=gtab][style*=nowrap]){display:inline-flex!important;flex-wrap:wrap;gap:2px!important;padding:3px;margin-bottom:16px!important;border:1px solid rgba(255,255,255,.1);border-radius:10px;background:rgba(255,255,255,.03)}
[data-pg=planner]>div:has(>[data-a=gtab][style*=nowrap])>[data-a=gtab]{padding:6px 12px!important;font-size:12.5px!important;border:0!important;border-radius:7px!important;background:transparent!important;color:var(--mut)!important;box-shadow:none!important;font-weight:500}[data-pg=planner]>div:has(>[data-a=gtab][style*=nowrap])>[data-a=gtab]:not(.ghost){background:rgba(255,255,255,.1)!important;color:#fff!important;font-weight:700}[data-pg=planner]>div:has(>[data-a=gtab][style*=nowrap])>[data-a=gtab]:hover{color:#fff!important}
.gring{position:relative;display:grid;place-items:center;flex:none}.gring b{position:absolute;font-family:ui-monospace,monospace;font-size:13px;color:#fff}.gring.big b{font-size:24px;letter-spacing:-1px}
.grings>.card{display:flex!important;align-items:center;gap:16px;padding:16px 18px!important}.gtxt{min-width:0;flex:1}.gtxt h2{margin:0 0 4px!important;font-size:14px}.gtxt p{margin:0!important;font-size:12px;color:var(--mut)}.gtxt p b{color:#fff}.gtxt button{margin-top:10px!important;padding:5px 12px!important;font-size:12px!important}
.gotxt{display:flex;align-items:center;gap:22px;margin-top:6px}.goinfo{flex:1;min-width:0}.goinfo .gol{margin:0 0 6px;font-size:15px;color:#fff}.goinfo .sub{font-size:12px!important;margin:8px 0 0!important}.leg{display:flex;align-items:center;gap:6px 14px;flex-wrap:wrap;margin:0;font-size:11.5px;color:var(--mut)}.leg i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:-8px}
.mhead{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px}.mhead h2{margin:0!important}.mhead .addtrade{margin:0;padding:8px 16px;box-shadow:0 8px 24px -12px #c8f135}[data-mod]>.card:first-of-type{margin-bottom:14px}
.psrow{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:14px;margin-top:14px;align-items:start}.psrow>.card{margin:0!important}@media(max-width:1000px){.psrow{grid-template-columns:1fr}}
[data-pg=psych]>.card:last-child{margin-top:14px!important}
[data-pg=psych] .rt{gap:5px!important}[data-pg=psych] .rt span{width:32px!important;height:32px!important;min-width:0!important;font-size:13px!important;padding:0!important;display:grid!important;place-items:center}[data-pg=psych] .pf>p.sub{font-size:12px!important;margin:10px 0 4px!important}
.psrow .sub,.psrow li,.psrow p{font-size:13px}.psrow td,.psrow th{padding:7px 8px!important;font-size:12.5px}.psrow button{padding:6px 12px;font-size:12.5px}.psrow small{font-size:11.5px;color:var(--mut)}.ckacts button{padding:8px 14px;font-size:13px}
.ckcols{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-top:14px;align-items:start}.ckcols>.card{margin:0!important;padding:14px!important}@media(max-width:1000px){.ckcols{grid-template-columns:1fr}}
.ckcols .ci{padding:8px 10px;margin:6px 0;gap:10px;font-size:13px;align-items:center;border-radius:10px}.ckcols .ci small{font-size:11.5px;color:var(--mut);line-height:1.35;margin-top:1px}.ckcols .ci b{font-weight:600}
.ckcols .ci input{appearance:none;-webkit-appearance:none;width:30px!important;height:17px!important;margin:0!important;border-radius:99px;background:rgba(255,255,255,.14);position:relative;cursor:pointer;transition:background .2s;border:0}
.ckcols .ci input::before{content:'';position:absolute;top:2px;left:2px;width:13px;height:13px;border-radius:50%;background:#cfd8dc;transition:transform .2s,background .2s}
.ckcols .ci input:checked{background:var(--em)}.ckcols .ci input:checked::before{transform:translateX(13px);background:#fff}
.ckcols .ci:has(input:checked) b{color:#7ee8cf}.ckcols .card .card{padding:10px 12px!important;font-size:13px}
.ckrecent{margin-top:14px!important}.ckrh{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px}.ckrh h2{margin:0}.ckrh p{margin:0!important;font-size:12px;padding:4px 10px;border-radius:99px;background:rgba(0,184,148,.12);color:#7ee8cf!important}.ckrh p b{color:#fff}
#ckhist .tw{overflow:visible}#ckhist thead{display:none}#ckhist table,#ckhist tbody{display:block}#ckhist tbody{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px}
#ckhist tr{display:grid;grid-template-columns:1fr auto;align-items:center;gap:8px;padding:12px 14px;border:1px solid rgba(255,255,255,.08);border-radius:12px;background:rgba(255,255,255,.03)}#ckhist tr[hidden]{display:none}#ckhist tr:hover{background:rgba(255,255,255,.06)}
#ckhist td{padding:0;border:0;white-space:normal}#ckhist td:first-child{font-weight:600}#ckhist td:nth-child(2){grid-column:1/-1;grid-row:2;font-size:12px;color:var(--mut)}#ckhist td:nth-child(2) .bar{margin-top:6px}#ckhist td:last-child{grid-row:1;grid-column:2}#ckhist td:last-child button{padding:4px 10px;font-size:12px}
:root,:root[data-theme],:root:not([data-theme=light]){--bg:#10161a;--card:rgba(255,255,255,.035);--ink:#f7f9f8;--mut:#b0bcc2;--line:rgba(255,255,255,.08);--em:#00b894;--onem:#04140f;--mint:rgba(0,184,148,.12);--red:#e0403f;--inp:rgba(255,255,255,.04);color-scheme:dark}
body{background:radial-gradient(60rem 30rem at 10% -10%,rgba(0,184,148,.10),transparent 60%),radial-gradient(50rem 30rem at 110% 10%,rgba(224,64,63,.08),transparent 60%),radial-gradient(40rem 30rem at 50% 120%,rgba(139,92,246,.07),transparent 60%),#10161a;background-attachment:fixed}
body::before{display:none}
h1{font-size:26px;letter-spacing:-.02em}h2{font-size:15px;letter-spacing:-.01em}
.card,.kpi{background:linear-gradient(160deg,rgba(255,255,255,.06),rgba(255,255,255,.015))!important;border:1px solid rgba(255,255,255,.08)!important;border-radius:18px!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.07),0 24px 60px -34px #000!important;backdrop-filter:blur(20px) saturate(140%)}
.kpi b{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:28px}
.demo{background:rgba(252,211,77,.07)!important;border:1px solid rgba(252,211,77,.25)!important;color:#f5e6b8;border-radius:14px!important}
.demo button{background:rgba(252,211,77,.15)!important;color:#fcd34d!important;border:1px solid rgba(252,211,77,.3)!important}
button{background:#c8f135;color:#10161a;border-radius:10px;transition:filter .15s,transform .15s}
button:hover{filter:brightness(1.08)}button:active{transform:translateY(1px)}
button.ghost{background:rgba(255,255,255,.04);color:var(--ink);border:1px solid rgba(255,255,255,.1)}
button.ghost:hover{border-color:rgba(255,255,255,.25)}
button.tag{background:rgba(0,184,148,.14);color:#7ee8cf}
button.del{background:transparent;color:var(--red)}
input,select,textarea{background:rgba(255,255,255,.04)!important;border:1px solid rgba(255,255,255,.1)!important;border-radius:10px!important;color:var(--ink)!important}
input:focus,select:focus,textarea:focus{outline:2px solid #c8f135!important;outline-offset:1px;border-color:transparent!important}
select option{background:#19222a}
th{font:600 10px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace!important;letter-spacing:.14em;text-transform:uppercase;color:var(--mut)!important}
th,td{border-bottom:1px solid rgba(255,255,255,.06)!important}
tr:has(td):hover{background:rgba(255,255,255,.03)}
.ci{background:rgba(255,255,255,.035)!important;border-color:rgba(255,255,255,.08)!important}
.ci:has(input:checked){background:rgba(0,184,148,.1)!important;border-color:rgba(0,184,148,.5)!important}
.rt span{background:rgba(255,255,255,.04)!important;border-color:rgba(255,255,255,.1)!important}
.rt input:checked+span{background:#c8f135!important;color:#10161a!important;border-color:#c8f135!important}
.bar{background:rgba(255,255,255,.08)}
.pg{display:flex;align-items:center;gap:10px;justify-content:flex-end;flex-wrap:wrap;padding:10px 2px 0;font-size:12px;color:var(--mut)}
.pg select{width:auto!important;padding:4px 8px!important}
.pg button{padding:5px 11px;background:rgba(255,255,255,.05);color:var(--ink);border:1px solid rgba(255,255,255,.1)}
.pg button:disabled{opacity:.35;cursor:default}
.pg b{color:var(--ink);font-family:ui-monospace,monospace;font-weight:600}
</style></head>`;

// Long tables get pages: rows per page, a count and previous/next under each table. The kit redraws its
// view on every change, so tables are picked up again whenever the view changes.
const PAGER = `<script>(()=>{const size={},at={};let n=0;
function page(t,key){const rows=[...t.querySelectorAll('tr')].filter(r=>r.querySelector('td'));const per=size[key]||10;
let bar=t.closest('.tw')?.nextElementSibling;if(!bar||!bar.classList.contains('pg')){bar=document.createElement('div');bar.className='pg';(t.closest('.tw')||t).after(bar)}
if(rows.length<=10){bar.remove();rows.forEach(r=>r.hidden=false);return}
const pages=Math.ceil(rows.length/per);at[key]=Math.min(at[key]||0,pages-1);const p=at[key];
rows.forEach((r,i)=>r.hidden=i<p*per||i>=(p+1)*per);
bar.innerHTML='Rows per page <select>'+[10,25,50].map(v=>'<option'+(v==per?' selected':'')+'>'+v+'</option>').join('')+'</select><span><b>'+(p*per+1)+'–'+Math.min(rows.length,(p+1)*per)+'</b> of <b>'+rows.length+'</b></span><button type="button" data-p="-1"'+(p?'':' disabled')+'>‹ Prev</button><button type="button" data-p="1"'+(p<pages-1?'':' disabled')+'>Next ›</button>';
bar.querySelector('select').onchange=e=>{size[key]=+e.target.value;at[key]=0;page(t,key)};
bar.querySelectorAll('button').forEach(b=>b.onclick=e=>{e.stopPropagation();at[key]=p+ +b.dataset.p;page(t,key)})}
let formOpen=false;const modOpen={};
document.addEventListener('click',e=>{if(e.target.closest('[data-a=edit]'))formOpen=true},true);
function addForm(){const f=document.getElementById('jform');if(!f)return;const card=f.closest('.card')||f;if(card.dataset.tg)return;card.dataset.tg=1;
const open=document.createElement('button');open.type='button';open.className='addtrade';open.textContent='+ Add trade';
const close=document.createElement('button');close.type='button';close.className='ghost closeform';close.textContent='Cancel';
const show=v=>{formOpen=v;card.hidden=!v;open.hidden=v};
open.onclick=()=>{show(true);f.querySelector('input:not([type=hidden]),select')?.focus()};close.onclick=()=>show(false);
f.addEventListener('submit',()=>{formOpen=false});
const v=f.parentElement;v.querySelector(':scope>h1')?.remove();v.querySelector(':scope>p.sub')?.remove();
const tc=document.querySelector('#jres>.card'),fc=v.querySelector('[data-fl=q]')?.closest('.card');
if(tc&&fc){fc.classList.add('jfilt');tc.firstElementChild.after(fc);const hd=tc.firstElementChild,ex=hd.querySelector('[data-a=jexport]'),g=document.createElement('span');g.className='jtools';hd.classList.add('jhead');ex.before(g);g.append(open,ex);open.onclick=()=>{show(true);card.scrollIntoView({behavior:'smooth',block:'start'});f.querySelector('input:not([type=hidden]),select')?.focus({preventScroll:true})}}
else card.before(open);card.prepend(close);show(formOpen)}
addEventListener('input',e=>{const t=e.target;if(!t.dataset||!t.dataset.fl)return;const jr=document.getElementById('jres'),tc=jr&&jr.querySelector(':scope>.card'),fc=tc&&tc.querySelector('.jfilt');if(!fc)return;
e.stopImmediatePropagation();FL[t.dataset.fl]=t.value;const tmp=document.createElement('div');tmp.innerHTML=jres();const nk=tmp.children[0],nc=tmp.children[1];
jr.firstElementChild.replaceWith(nk);const ex=tc.querySelector('[data-a=jexport]'),nx=nc.querySelector('[data-a=jexport]');ex.textContent=nx.textContent;ex.disabled=nx.disabled;
while(fc.nextSibling)fc.nextSibling.remove();[...nc.children].slice(1).forEach(c=>tc.append(c));at[location.hash+0]=0},true);
function checkLayout(){const h=document.getElementById('ckhead');if(!h)return;const top=h.closest('.card');if(top.dataset.ck)return;top.dataset.ck=1;
const v=top.parentElement;v.querySelector(':scope>h1')?.remove();v.querySelector(':scope>p.sub')?.remove();top.classList.add('cktop');
const nd=v.querySelector('[data-go=new]')?.closest('.card');if(nd){const acts=nd.querySelector('[data-go=new]').parentElement;acts.classList.add('ckacts');top.append(acts);nd.remove()}
const secs=[...v.querySelectorAll(':scope>.card')].filter(c=>c.querySelector('[id^=cks-]'));if(secs.length){const g=document.createElement('div');g.className='ckcols';secs[0].before(g);secs.forEach(c=>g.append(c))}
const rc=document.getElementById('ckhist')?.closest('.card');if(rc){rc.classList.add('ckrecent');const hd=document.createElement('div');hd.className='ckrh';const t=rc.querySelector('h2'),f=document.getElementById('ckfull')?.parentElement;t.before(hd);hd.append(t);f&&hd.append(f)}}
function pageLayout(v){const pg=location.hash.slice(1);v.dataset.pg=pg;if(!['daily','psych','calc','risk','mistakes','capital','weekly','planner','playbook','learning','setup'].includes(pg))return;
v.querySelector(':scope>h1')?.remove();v.querySelector(':scope>p.sub')?.remove();
if(['daily','capital','weekly','playbook','learning'].includes(pg)){v.dataset.mod=1;const c=v.querySelectorAll(':scope>.card');if(c[0]&&!c[0].querySelector('h2')){const h=document.createElement('h2');h.textContent='New entry';c[0].prepend(h)}if(c[1]&&!c[1].querySelector('h2')){const h=document.createElement('h2');h.textContent={daily:'Your reviews',capital:'Deposits and withdrawals',weekly:'Your weekly reviews',playbook:'Your rules',learning:'Your lessons'}[pg];c[1].prepend(h)}}
if(v.dataset.mod){const c=v.querySelectorAll(':scope>.card'),fc=c[0],lc=c[1];if(fc&&lc&&!fc.dataset.tg&&fc.querySelector('form')){fc.dataset.tg=1;
const op=document.createElement('button');op.type='button';op.className='addtrade';op.textContent='+ Add entry';const cl=document.createElement('button');cl.type='button';cl.className='ghost closeform';cl.textContent='Cancel';
const show=x=>{modOpen[pg]=x;fc.hidden=!x;op.hidden=x};op.onclick=()=>{show(true);fc.querySelector('input,select,textarea')?.focus()};cl.onclick=()=>show(false);
fc.querySelector('form').addEventListener('submit',()=>{setTimeout(()=>{if(!document.querySelector('#view .err,#view [role=alert]'))modOpen[pg]=false},0)});
const h=lc.querySelector('h2'),hd=document.createElement('div');hd.className='mhead';h.before(hd);hd.append(h,op);fc.prepend(cl);show(!!modOpen[pg])}}
if(pg=='calc'&&!v.querySelector('.cside')){const cres=document.getElementById('cres'),demo=v.querySelector(':scope>.demo:not(:has([data-a=cleardemo]))');if(cres){const side=document.createElement('div');side.className='cside';cres.before(side);side.append(cres);if(demo){demo.classList.add('cwarn');side.append(demo)}}
v.querySelectorAll('#cform h2').forEach(h=>{const m=h.textContent.match(/^(\\d+)\\.\\s*(.*)/);if(m){h.dataset.n=m[1];h.textContent=m[2]}});
[['bal',10000,5000000,10000,x=>'₹'+(+x).toLocaleString('en-IN'),['₹10k','₹50L']],['rp',0.1,5,0.1,x=>(+x).toFixed(1)+'%',['0.1%','5%']]].forEach(([nm,mn,mx,st,fmt,ends])=>{const inp=v.querySelector('#cform input[name='+nm+']');if(!inp||inp.parentElement.querySelector('.crange'))return;
const w=document.createElement('div');w.className='crange';const r=document.createElement('input');r.type='range';r.min=mn;r.max=mx;r.step=st;r.setAttribute('aria-label',nm=='bal'?'Account balance slider':'Risk per trade slider');
const out=document.createElement('div');out.className='crend';out.innerHTML='<span>'+ends[0]+'</span><b></b><span>'+ends[1]+'</span>';
const paint=()=>{const val=Math.min(mx,Math.max(mn,+inp.value||mn));r.value=val;r.style.setProperty('--p',((val-mn)/(mx-mn)*100)+'%');out.querySelector('b').textContent=inp.value?fmt(inp.value):'–'};
r.addEventListener('input',e=>{e.stopPropagation();inp.value=r.value;inp.dispatchEvent(new Event('input',{bubbles:true}));paint()});inp.addEventListener('input',paint);
w.append(r,out);inp.after(w);paint()});
const cards=[...v.querySelectorAll(':scope>.card')];if(cards.length>=2){const g=document.createElement('div');g.className='cinfo';cards[0].before(g);cards.forEach(c=>g.append(c))}}
if(pg=='planner'){const ring=(d,m,txt,big)=>{const r=big?44:26,sw=big?8:6,sz=(r+sw)*2,c=2*Math.PI*r,arc=(f,off,col,o)=>'<circle cx="'+sz/2+'" cy="'+sz/2+'" r="'+r+'" fill="none" stroke="'+col+'" stroke-width="'+sw+'" stroke-linecap="round" stroke-dasharray="'+(Math.max(0,f*c-(f>0&&f<1?sw:0)))+' '+c+'" transform="rotate('+(-90+off*360)+' '+sz/2+' '+sz/2+')" opacity="'+o+'"/>';
return '<div class="gring'+(big?' big':'')+'"><svg width="'+sz+'" height="'+sz+'" viewBox="0 0 '+sz+' '+sz+'" aria-hidden="true"><circle cx="'+sz/2+'" cy="'+sz/2+'" r="'+r+'" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="'+sw+'"/>'+(m>0?arc(m,d,'#00b894',.45):'')+(d>0?arc(d,0,'#c8f135',1):'')+'</svg><b>'+txt+'</b></div>'};
const g=v.querySelector('.grid.g3');if(g&&!g.dataset.rg){g.dataset.rg=1;g.classList.add('grings');g.querySelectorAll(':scope>.card').forEach(c=>{const pp=c.querySelector('p'),t=pp?pp.textContent:'',a=t.match(/(\\d+) item\\(s\\)(?: · (\\d+) complete · (\\d+) in progress)?/),h=t.match(/(\\d+)%/);let html;
if(h)html=ring(+h[1]/100,0,h[1]+'%');else if(a&&a[2]!=null){const n=+a[1];html=ring(+a[2]/n,+a[3]/n,Math.round(a[2]/n*100)+'%')}else if(a)html=ring(+a[1]>0?1:0,0,a[1]).replace('#c8f135','#5b6b73');else html=ring(0,0,'–');
const bt=c.querySelector('button');[...c.children].forEach(x=>{if(x!==pp&&x!==bt&&x.tagName!='H2')x.remove()});const box=document.createElement('div');box.className='gtxt';box.append(...[...c.children]);c.innerHTML=html;c.append(box)})}
const ov=v.querySelector(':scope>.card');const pb=ov&&ov.querySelector('b');if(ov&&pb&&/%$/.test(pb.textContent)&&!ov.dataset.rg){ov.dataset.rg=1;ov.classList.add('gover');const row=pb.parentElement,sp=row.querySelector('span'),t=sp?sp.textContent:'',mm=t.match(/(\\d+) of (\\d+) goals complete · (\\d+)/);const d=mm?+mm[1]/+mm[2]:0,m=mm?+mm[3]/+mm[2]:0;
const bar=row.nextElementSibling;if(bar&&bar.tagName=='DIV')bar.remove();const w=document.createElement('div');w.className='gotxt';row.replaceWith(w);w.innerHTML=ring(d,m,pb.textContent,true);const info=document.createElement('div');info.className='goinfo';info.innerHTML='<p class="gol">'+(sp?sp.textContent:'')+'</p><p class="leg"><i style="background:#c8f135"></i>Complete <i style="background:#00b894;opacity:.5"></i>In progress <i style="background:rgba(255,255,255,.12)"></i>Not started</p>';const note=ov.querySelector('p.sub');if(note)info.append(note);w.append(info)}}
if(pg=='psych'){const c=[...v.querySelectorAll(':scope>.card')];if(c.length>=3&&!v.querySelector('.psrow')){const g=document.createElement('div');g.className='psrow';c[1].before(g);g.append(c[1],c[2])}}}
function all(){const v=document.getElementById('view');if(!v)return;pageLayout(v);addForm();checkLayout();v.querySelectorAll('table').forEach((t,i)=>page(t,location.hash+i))}
let q=0;const run=()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;obs.disconnect();all();watch()})};
const obs=new MutationObserver(run);const watch=()=>{const v=document.getElementById('view');v&&obs.observe(v,{childList:true,subtree:true})};
addEventListener('hashchange',()=>{n++;run()});all();watch()})()</script></body>`;

export async function GET(request: Request, { params }: RouteContext<"/app/toolkit/files/[name]">) {
  const user = await currentUser();
  if (!user) return new Response("Sign in first", { status: 401 });
  if (!isPaid(user)) return new Response("Choose a plan first", { status: 402 });
  const { name } = await params;
  const type = FILES[name];
  if (!type) return new Response("Not found", { status: 404 });
  const file = await readFile(join(process.cwd(), "toolkit", name));
  const body = name.endsWith(".html") && new URL(request.url).searchParams.has("embed") ? file.toString("utf8").replace("</head>", EMBED).replace("</body>", PAGER) : new Uint8Array(file);
  return new Response(body, {
    headers: {
      "Content-Type": type,
      "Cache-Control": name.endsWith(".html") ? "private, no-cache" : "private, max-age=3600",
      ...(name.endsWith(".html") ? {} : { "Content-Disposition": `attachment; filename="${name}"` }),
    },
  });
}
