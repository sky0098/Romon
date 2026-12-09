/* m_market.js — Romon toolbox module (tabs: tse, dash)
 * 5) window.RMarket.quote(sym) + TSE symbol search card (BAKED first, then cdn.tsetmc.com live)
 * 6) live update of the 5 picks during market hours (Sat–Wed 09:00–12:30 Asia/Tehran), BAKED-date badge otherwise
 * 7) source health: every source tagged داخلی/خارجی, live probes of domestic APIs, coverage per data area,
 *    and a domestic fear & greed proxy from Nobitex 24h stats shown next to alternative.me
 * Integration: window.ROMON_HOOKS (tab, el=#view). Added top-level nodes carry data-hook, nodes rewritten in place carry
 * data-keep, so the page's per-second live patching leaves them alone. Never throws to the page. */
(function(){
"use strict";
if(window.RMarket)return;
const W=window,D=document;
const fnx=n=>typeof W[n]==="function"?W[n]:null;
const FA=x=>{try{const f=fnx("fa");return f?f(x):String(x);}catch(e){return String(x);}};
const NF=(v,d)=>{if(v==null||!isFinite(v))return"—";try{const f=fnx("nf");if(f)return f(v,d);}catch(e){}const a=Math.abs(v);if(d==null)d=a>=1000?0:a>=1?2:4;return FA(Number(v).toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d}));};
const PCT=(v,d=2)=>{if(v==null||!isFinite(v))return"—";return (v>=0?"▴ ":"▾ ")+FA(Math.abs(v).toFixed(d))+"٪";};
const CLS=v=>v>0?"up":v<0?"dn":"";
const ESC=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const ST=()=>W.S||{};
const B=()=>W.BAKED||{};
const tabNow=()=>(W.S&&W.S.tab)||"";
const byId=id=>D.getElementById(id);
const log=e=>{try{console.warn("[m_market]",e&&e.message||e);}catch(_){}};
const safe=fn=>function(){try{return fn.apply(this,arguments);}catch(e){log(e);}};
const agoTxt=t=>{try{const f=fnx("ago");if(f)return f(t);}catch(e){}return "";};
const hm=t=>{try{return new Date(t).toLocaleTimeString(ST().en?"en-GB":"fa-IR",{timeZone:"Asia/Tehran",hour:"2-digit",minute:"2-digit"});}catch(e){return "";}};
async function jget(url,ms=8000){if(typeof fetch!=="function")throw new Error("fetch در دسترس نیست");const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);
 try{const r=await fetch(url,{signal:c.signal});if(!r.ok)throw new Error("HTTP "+r.status);return await r.json();}catch(e){if(e&&e.name==="AbortError")throw new Error("زمان تمام شد");throw e;}finally{clearTimeout(t);}}
const CDN="https://cdn.tsetmc.com/api";
const TSE_HOME="https://www.tsetmc.com";

/* ---------- market clock (Intl, Asia/Tehran) ---------- */
function teh(){try{const p=new Intl.DateTimeFormat("en-US",{timeZone:"Asia/Tehran",weekday:"short",hour:"2-digit",minute:"2-digit",hour12:false}).formatToParts(new Date());const g=t=>(p.find(x=>x.type===t)||{}).value;let h=+g("hour");if(h===24)h=0;return {wd:g("weekday"),m:h*60+(+g("minute"))};}catch(e){return {wd:"",m:-1};}}
function tseOpen(){const t=teh();return ["Sat","Sun","Mon","Tue","Wed"].includes(t.wd)&&t.m>=540&&t.m<=750;}

/* ---------- symbols ---------- */
const normFa=s=>String(s||"").replace(/[يى]/g,"ی").replace(/ك/g,"ک").replace(/\u200c/g," ").replace(/\s+/g," ").trim();
const key=s=>normFa(s).replace(/ /g,"");
const insOf=l=>(String(l||"").match(/instInfo\/(\d+)/)||[])[1]||null;
function bakedList(){const b=B(),out=[];(b.picks||[]).forEach(p=>out.push({sym:p.s,name:p.n,price:p.p,change:p.ch,pe:p.pe,spe:p.spe,relVol:p.v,bp:p.bp,inf:p.inf,queue:p.q,closes:p.cl,link:p.link,ins:insOf(p.link),src:"baked",asOf:b.asOf,pick:true}));
 (b.yesterday||[]).forEach(y=>{if(!out.some(o=>o.sym===y[0]))out.push({sym:y[0],change:y[1],note:y[2],src:"baked",asOf:b.asOf});});
 ((ST().watch)||[]).forEach(w=>{if(w&&w.s&&!out.some(o=>key(o.sym)===key(w.s)))out.push({sym:w.s,src:"watch"});});return out;}
function bakedFind(q){const k=key(q);if(!k)return null;const L=bakedList();return L.find(o=>key(o.sym)===k)||L.find(o=>o.name&&key(o.name)===k)||L.find(o=>o.name&&key(o.name).includes(k))||null;}

/* ---------- tsetmc live endpoints ---------- */
const INS={},NAMES={};const LV={};
async function tseSearch(q){const d=await jget(`${CDN}/Instrument/GetInstrumentSearch/${encodeURIComponent(normFa(q))}`);const l=d.instrumentSearch||d.InstrumentSearch||[];
 const r=l.map(x=>({ins:String(x.insCode),sym:normFa(x.lVal18AFC),name:normFa(x.lVal30),flow:x.flow,del:x.lastDate===0&&x.flow===0})).filter(x=>x.ins&&x.sym);
 r.forEach(x=>{const k=key(x.sym);if(!NAMES[k]||!x.del){NAMES[k]={sym:x.sym,name:x.name,src:"tsetmc"};if(!INS[k]||!x.del)INS[k]=x.ins;}});return r;}
async function tseClosing(ins){const d=await jget(`${CDN}/ClosingPrice/GetClosingPriceInfo/${ins}`);const c=d.closingPriceInfo;if(!c)throw new Error("پاسخ خالی");const y=+c.priceYesterday,last=+c.pDrCotVal||+c.pClosing,cl=+c.pClosing;
 return {price:last,close:cl,yclose:y,change:y?(last/y-1)*100:null,closeChange:y?(cl/y-1)*100:null,high:+c.priceMax||null,low:+c.priceMin||null,first:+c.priceFirst||null,vol:+c.qTotTran5J||0,value:+c.qTotCap||0,trades:+c.zTotTran||0,dEven:c.dEven,hEven:c.hEven,ins:String(ins)};}
async function tseInfo(ins){const d=await jget(`${CDN}/Instrument/GetInstrumentInfo/${ins}`);const i=d.instrumentInfo||{},e=i.eps||{};return {sym:normFa(i.lVal18AFC||""),name:normFa(i.lVal30||""),eps:+e.estimatedEPS||+e.epsValue||null,spe:+e.sectorPE||null,sector:normFa((i.sector||{}).lSecVal||"")};}
async function tseHist(ins){const d=await jget(`${CDN}/ClosingPrice/GetClosingPriceDailyList/${ins}/60`);const l=d.closingPriceDaily||[];return l.map(x=>({d:+x.dEven,c:+x.pClosing})).filter(x=>x.c>0).sort((a,b)=>a.d-b.d).map(x=>x.c);}
async function tseClient(ins){const d=await jget(`${CDN}/ClientType/GetClientType/${ins}/1/0`);const c=d.clientType||{};const bi=+c.buy_I_Volume,bc=+c.buy_CountI,si=+c.sell_I_Volume,sc=+c.sell_CountI;
 return {bp:bc&&sc&&si?(bi/bc)/(si/sc):null,realNetVol:isFinite(bi-si)?bi-si:null};}
const pickMatch=(l,q)=>{const k=key(q);return l.find(x=>key(x.sym)===k&&!x.del)||l.find(x=>key(x.sym)===k)||null;};

/* ---------- public quote API ---------- */
function merge(base,live){const o={...(base||{})};if(live){Object.assign(o,{price:live.price,change:live.change,close:live.close,closeChange:live.closeChange,high:live.high,low:live.low,vol:live.vol,value:live.value,yclose:live.yclose,ins:live.ins||o.ins,src:"tsetmc",live:true,at:live.at});
 if(live.eps&&live.price)o.pe=live.price/live.eps;if(live.spe)o.spe=live.spe;if(live.bp!=null)o.bp=live.bp;if(live.closes&&live.closes.length>5)o.closes=live.closes;if(live.name&&!o.name)o.name=live.name;if(live.sector)o.sector=live.sector;if(live.realNet!=null)o.realNet=live.realNet;}
 if(!o.link&&o.ins)o.link=`${TSE_HOME}/instInfo/${o.ins}`;return o;}
/* sync: best known value right now (live cache within 10 min, else BAKED) */
function quoteNow(sym){const b=bakedFind(sym);const k=key(b?b.sym:sym);const L=LV[k];return (b||L)?merge(b||{sym:normFa(sym)},L&&Date.now()-L.at<600000?L:null):null;}
/* async: BAKED merged with live tsetmc data when reachable; {deep:true} also loads P/E, 60-day closes and buyer power */
async function quote(sym,opt={}){const q=normFa(sym);if(!q)throw new Error("نماد خالی است");const b=bakedFind(q);let base=b?{...b}:null;const k=key(b?b.sym:q);
 const L=LV[k];if(L&&Date.now()-L.at<60000&&(!opt.deep||L.deep))return merge(base,L);
 if(!base&&NAMES[k])base={...NAMES[k]};
 try{let ins=(b&&b.ins)||INS[k];
  if(!ins){const r=await tseSearch(q);const m=pickMatch(r,q)||(r.length===1?r[0]:null);if(!m){if(base)return {...base,liveErr:"در tsetmc پیدا نشد"};const e=new Error("نماد پیدا نشد");e.matches=r.slice(0,8);throw e;}
   ins=m.ins;INS[key(m.sym)]=ins;base=base||{sym:m.sym,name:m.name,src:"tsetmc"};}
  base=base||{sym:q,src:"tsetmc"};const c=await tseClosing(ins);const live={...c,at:Date.now()};
  if(opt.deep){const [inf,hist,cli]=await Promise.allSettled([tseInfo(ins),tseHist(ins),tseClient(ins)]);
   if(inf.status==="fulfilled"){live.eps=inf.value.eps;live.spe=inf.value.spe;live.name=inf.value.name;live.sector=inf.value.sector;}
   if(hist.status==="fulfilled"&&hist.value.length>5){live.closes=hist.value.slice(-60);const lastC=live.closes[live.closes.length-1];if(c.close&&lastC!==c.close&&tseOpen())live.closes.push(c.price);}
   if(cli.status==="fulfilled"){live.bp=cli.value.bp;if(cli.value.realNetVol!=null)live.realNet=cli.value.realNetVol*c.price;}live.deep=true;}
  LV[k]=live;return merge(base,live);}
 catch(e){if(base)return {...merge(base,null),liveErr:e.message||"خطا"};throw e;}}

/* ---------- technicals from closes ---------- */
function rsi(a,n=14){if(!a||a.length<=n)return null;let g=0,l=0;for(let i=1;i<=n;i++){const d=a[i]-a[i-1];g+=Math.max(d,0);l+=Math.max(-d,0);}g/=n;l/=n;for(let i=n+1;i<a.length;i++){const d=a[i]-a[i-1];g=(g*(n-1)+Math.max(d,0))/n;l=(l*(n-1)+Math.max(-d,0))/n;}return l===0?100:100-100/(1+g/l);}
const sma=(a,n)=>a.length>=n?a.slice(-n).reduce((x,y)=>x+y,0)/n:null;
function tech(o){const c=(o.closes||[]).filter(x=>x>0).slice();const price=o.price||c[c.length-1];if(c.length&&price&&c[c.length-1]!==price)c.push(price);
 const out={rsi:rsi(c,14),n:c.length};const m10=sma(c,10),m20=sma(c,20);
 out.trend=m10&&m20?(price>m10&&m10>m20?["صعودی","up"]:price<m10&&m10<m20?["نزولی","dn"]:["خنثی",""]):["داده کافی نیست",""];
 const lo=[],hi=[];for(let i=2;i<c.length-2;i++){const w=c.slice(i-2,i+3);if(c[i]===Math.min(...w))lo.push(c[i]);if(c[i]===Math.max(...w))hi.push(c[i]);}
 out.sup=lo.filter(x=>x<price*0.995).sort((a,b)=>b-a).slice(0,2);out.res=hi.filter(x=>x>price*1.005).sort((a,b)=>a-b).slice(0,2);
 if(!out.sup.length&&c.length)out.sup=[Math.min(...c.slice(-10))].filter(x=>x<price);if(!out.res.length&&c.length)out.res=[Math.max(...c)].filter(x=>x>price);
 let sw=null;try{const f=fnx("swing");if(f&&c.length>5)sw=f(c);}catch(e){sw=null;}
 const s1=out.sup[0]||price*0.95,r1=out.res[0]||price*1.12;
 out.lad={e1:price,e2:Math.round(Math.max(s1,price*0.97)),sl:sw&&isFinite(sw.stop)?sw.stop:Math.round(s1*0.98),t1:sw&&isFinite(sw.t1)?sw.t1:Math.round(r1),t2:sw&&isFinite(sw.t2)?sw.t2:Math.round(price*1.25)};
 return out;}

/* ---------- styles ---------- */
function css(){if(byId("mxm-css"))return;const s=D.createElement("style");s.id="mxm-css";s.textContent=`
#view>.mx-full,#view .mx-full{grid-column:1/-1}
.mm-tse .form input{direction:rtl}.mm-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 10px;margin:8px 0}
.mm-head small{color:var(--mut)}.mm-picks{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}
.mm-src .chips{margin:4px 0}.mm-src .chip i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-inline-end:4px;vertical-align:middle;background:var(--mut)}
.mm-src .chip i.ok{background:var(--up)}.mm-src .chip i.fail{background:var(--dn)}.mm-src .chip i.wait{background:var(--warn)}
.mm-tag{font-size:var(--fs-cap,12px);padding:1px 6px;border-radius:999px;margin-inline-start:4px;white-space:nowrap}
.mm-tag.in{background:var(--up-soft,rgba(52,211,153,.15));color:var(--up)}.mm-tag.out{background:var(--s2);color:var(--mut)}
.mm-src table td{vertical-align:top;white-space:normal}.mm-src h4{margin:12px 0 4px;font-size:var(--fs-sm,13px)}
.mm-fng{display:inline-block;margin-top:4px}
`;(D.head||D.documentElement).appendChild(s);}

/* =====================================================================
   5) TSE SEARCH
   ===================================================================== */
const TS={q:"",busy:false,res:null,err:"",matches:null,req:0};
function bdg(o){if(o.live)return `<span class="bdg ${tseOpen()?"live":"baked"}">${tseOpen()?"زنده":"پایانی"} · tsetmc · ${hm(o.at)}</span>`;return `<span class="bdg baked">ذخیره‌شده · ${ESC(o.asOf||B().asOf||"")}</span>`;}
function resHTML(o){const t=tech(o),sp=fnx("spark");const vol=o.live?(o.vol?NF(o.vol/1e6,2)+" میلیون سهم":"—"):(o.relVol!=null?FA(o.relVol)+"× میانگین":"—");
 const pe=o.pe!=null?FA((+o.pe).toFixed(1)):"—";const link=o.link||(o.ins?`${TSE_HOME}/instInfo/${o.ins}`:TSE_HOME);const L=t.lad;
 return `<div class="mm-head"><b class="big">${ESC(o.sym)}</b><small>${ESC(o.name||"")}${o.sector?" · "+ESC(o.sector):""}</small><span class="${CLS(o.change)}">${PCT(o.change)}</span>${bdg(o)}</div>
 ${o.liveErr?`<div class="warn">داده زنده در دسترس نیست (${ESC(o.liveErr)})؛ آخرین داده ذخیره‌شده نمایش داده می‌شود. <a href="${TSE_HOME}" target="_blank" rel="noopener">tsetmc.com</a></div>`:""}
 <div class="kv"><span>قیمت</span><b>${o.price?NF(o.price,0)+" ریال":"—"}</b>${sp&&o.closes&&o.closes.length>1?sp(o.closes.slice(-40),120,30):""}</div>
 ${o.live&&o.close?`<div class="kv"><span>پایانی</span><b>${NF(o.close,0)}</b><span class="${CLS(o.closeChange)}">${PCT(o.closeChange)}</span></div>`:""}
 ${o.live&&o.low?`<div class="kv"><span>دامنه امروز</span><b>${NF(o.low,0)} – ${NF(o.high,0)}</b></div>`:""}
 <div class="grid2 tight"><div>P/E: <b>${pe}</b>${o.spe?` (گروه ${FA((+o.spe).toFixed(1))})`:""}</div><div>حجم: <b>${vol}</b></div>
 <div>قدرت خریدار: <b class="${o.bp>=1?"up":o.bp!=null?"dn":""}">${o.bp!=null?FA((+o.bp).toFixed(2)):"—"}</b></div><div>${o.inf!=null?`ورود پول حقیقی: <b class="${CLS(o.inf)}">${FA(o.inf)} میلیارد ت</b>`:o.realNet!=null?`خالص حقیقی: <b class="${CLS(o.realNet)}">${NF(o.realNet/1e10,1)} میلیارد ت</b>`:`صف خرید: <b>${o.queue?"دارد":"—"}</b>`}</div>
 <div>RSI ۱۴: <b class="${t.rsi>70?"dn":t.rsi<30?"up":""}">${t.rsi!=null?FA(t.rsi.toFixed(0)):"—"}</b>${t.n&&t.n<15?` <small class="mut">(${FA(t.n)} روز داده)</small>`:""}</div><div>روند: <b class="${t.trend[1]}">${t.trend[0]}</b></div>
 <div>حمایت: <b class="up">${t.sup.length?t.sup.map(x=>NF(x,0)).join(" · "):"—"}</b></div><div>مقاومت: <b class="dn">${t.res.length?t.res.map(x=>NF(x,0)).join(" · "):"—"}</b></div></div>
 ${o.price?`<div class="grid2 tight lv"><div>ورود ۱: <b>${NF(L.e1,0)}</b></div><div>ورود ۲ (پولبک): <b>${NF(L.e2,0)}</b></div><div>حد ضرر: <b class="dn">${NF(L.sl,0)}</b></div><div>هدف ۱: <b class="up">${NF(L.t1,0)}</b></div><div>هدف ۲: <b class="up">${NF(L.t2,0)}</b></div><div>ریسک به ریوارد: <b>۱:${FA((Math.abs(L.t1-L.e1)/(Math.abs(L.e1-L.sl)||1)).toFixed(1))}</b></div></div>`:""}
 ${o.note?`<small class="mut">${ESC(o.note)}</small>`:""}
 <div class="acts"><button type="button" class="ghost" data-mm-watch="${ESC(o.sym)}">+ واچ‌لیست</button><a href="${ESC(link)}" target="_blank" rel="noopener">تابلو در TSETMC</a><button type="button" class="ask" data-mm-ai="1">✦ تحلیل با هوش مصنوعی اوپن‌سورس</button></div>
 <small class="mut">سطوح از قیمت‌های پایانی محاسبه شده‌اند؛ آموزشی است و توصیه سرمایه‌گذاری نیست.</small>`;}
function outHTML(){if(TS.busy&&!TS.res)return `<p class="mut">در حال جستجو در tsetmc…</p>`;
 if(TS.matches&&TS.matches.length)return `<p class="mut">چند نماد پیدا شد؛ یکی را انتخاب کن:</p><div class="mm-picks">${TS.matches.map(m=>`<button type="button" class="chip" data-mm-pick="${ESC(m.ins)}" data-mm-sym="${ESC(m.sym)}"><b>${ESC(m.sym)}</b> <small>${ESC(m.name)}</small></button>`).join("")}</div>`;
 if(TS.err)return `<div class="warn">داده زنده در دسترس نیست. ${ESC(TS.err)}</div><div class="acts"><a href="${TSE_HOME}" target="_blank" rel="noopener">جستجو در www.tsetmc.com</a></div>`;
 if(TS.res)return resHTML(TS.res)+(TS.busy?`<small class="mut">در حال دریافت داده زنده…</small>`:"");
 return `<p class="mut">نماد یا نام شرکت را بنویس. سهم‌های منتخب امروز فوری باز می‌شوند؛ بقیه از tsetmc زنده خوانده می‌شوند.</p>`;}
function paintTse(){const o=byId("mxTseOut");if(o)o.innerHTML=outHTML();}
function tseCardHTML(){const L=bakedList();return `<section class="card mx-full mm-tse" id="mxTse" data-hook><h3>جستجوی سهم بورس تهران</h3>
 <div class="form"><input id="mxTseQ" list="mxTseList" placeholder="نماد یا نام (مثلاً سپیدار یا فولاد)" aria-label="نماد یا نام سهم" value="${ESC(TS.q)}" autocomplete="off"><datalist id="mxTseList">${L.map(o=>`<option value="${ESC(o.sym)}">${ESC(o.name||"")}</option>`).join("")}</datalist><button type="button" id="mxTseGo">جستجو</button></div>
 <div id="mxTseOut">${outHTML()}</div></section>`;}
async function doSearch(q,ins){q=normFa(q);if(!q&&!ins)return;TS.q=q;const id=++TS.req;TS.err="";TS.matches=null;const b=ins?null:bakedFind(q);TS.res=b?merge(b,null):null;TS.busy=true;paintTse();
 try{let r;if(ins){INS[key(q)]=ins;}r=await quote(b?b.sym:q,{deep:true});if(id!==TS.req)return;TS.res=r;}
 catch(e){if(id!==TS.req)return;if(e.matches&&e.matches.length){TS.matches=e.matches;TS.res=null;}else{TS.err=e.message==="نماد پیدا نشد"?"نماد «"+q+"» در tsetmc پیدا نشد.":"("+(e.message||"خطا")+")";}}
 finally{if(id===TS.req){TS.busy=false;paintTse();}}}
function mountTse(el){let sec=el.querySelector("#mxTse");if(!sec){const h=D.createElement("div");h.innerHTML=tseCardHTML();sec=h.firstElementChild;}
 const tp=[...el.children].find(c=>c!==sec&&c.classList&&c.classList.contains("tp"))||null;
 if(sec.parentNode!==el||sec.previousElementSibling!==tp){const ae=D.activeElement;if(sec.parentNode===el&&ae&&sec.contains(ae))return;el.insertBefore(sec,tp?tp.nextSibling:el.firstChild);}}
function wlAdd(sym){const R=W.RStore;let how="";
 /* m_store.js keeps watchlist items as {s,t:"stock"|"token",at}; type/sym are added too for older readers */
 try{if(R&&typeof R.get==="function"&&typeof R.set==="function"){const l=R.get("watchlist",[]);const a=Array.isArray(l)?l.slice():[];
   if(a.some(x=>x&&(x.s===sym||x.sym===sym)&&(x.t||x.type||"stock")==="stock"))how="dup";else{a.push({s:sym,t:"stock",at:Date.now(),type:"stock",sym});R.set("watchlist",a);how="RStore";}}
  else if(R&&typeof R.add==="function"){R.add("watchlist",{s:sym,t:"stock",type:"stock",sym});how="RStore";}}catch(e){log(e);how="";}
 if(!how){const S=ST();S.watch=S.watch||[];if(S.watch.some(w=>w.s===sym))how="dup";else{S.watch.push({s:sym});how="local";}}
 const t=fnx("toast");if(t)t(how==="dup"?"این سهم در واچ‌لیست هست":"به واچ‌لیست اضافه شد: "+sym);}
function askStock(){const o=TS.res;if(!o)return;const t=tech(o);const ai=W.aiAsk;
 const q=`سهم ${o.sym}${o.name?" ("+o.name+")":""} در بورس تهران را تحلیل کن (بنیادی و تکنیکال، مناسب سوئینگ؟). داده‌ها${o.live?" (زنده tsetmc)":" (ذخیره‌شده "+(o.asOf||"")+")"}: قیمت ${o.price||"?"} ریال، تغییر ${o.change!=null?o.change.toFixed(2):"?"}٪، P/E ${o.pe!=null?(+o.pe).toFixed(1):"?"}${o.spe?" در برابر گروه "+(+o.spe).toFixed(1):""}، قدرت خریدار ${o.bp!=null?(+o.bp).toFixed(2):"?"}، RSI۱۴ ${t.rsi!=null?t.rsi.toFixed(0):"?"}، روند ${t.trend[0]}، حمایت ${t.sup.join("/")||"?"}، مقاومت ${t.res.join("/")||"?"}، ورود ${t.lad.e1}/${t.lad.e2}، حد ضرر ${t.lad.sl}، هدف ${t.lad.t1}/${t.lad.t2}${o.closes?"، قیمت‌های پایانی اخیر: "+o.closes.slice(-20).join(","):""}.`;
 if(typeof ai==="function"){try{ai(q);}catch(e){log(e);}}else{const tt=fnx("toast");if(tt)tt("دستیار هوش مصنوعی هنوز بارگذاری نشده است");}}

/* =====================================================================
   6) LIVE 5 PICKS
   ===================================================================== */
const LP={at:0,err:"",busy:false,data:{},tried:0};
async function pollPicks(force){if(LP.busy||(!force&&!tseOpen()))return;LP.busy=true;LP.tried=Date.now();
 try{const picks=(B().picks||[]).map(p=>({s:p.s,ins:insOf(p.link)})).filter(p=>p.ins);let ok=0;const errs=[];
  const rs=await Promise.allSettled(picks.map(p=>tseClosing(p.ins).then(c=>({p,c}))));
  rs.forEach(r=>{if(r.status==="fulfilled"&&r.value.c.price){const {p,c}=r.value;LP.data[p.s]={price:c.price,change:c.change,at:Date.now()};LV[key(p.s)]={...c,at:Date.now()};ok++;}else if(r.status==="rejected")errs.push(r.reason&&r.reason.message);});
  if(ok){LP.at=Date.now();LP.err="";}else LP.err=errs[0]||"پاسخی دریافت نشد";}
 catch(e){LP.err=e.message||"خطا";}finally{LP.busy=false;applyPicks();}}
function pickBadge(){const b=B();if(tseOpen()){if(LP.at&&Date.now()-LP.at<180000)return `<span class="bdg live">زنده · ${hm(LP.at)}</span>`;return `<span class="bdg stale">${LP.err?"زنده در دسترس نیست":"در حال اتصال"} · داده ${ESC(b.asOf||"")}</span>`;}
 return `<span class="bdg baked">بازار بسته · داده ${ESC(b.asOf||"")}</span>`;}
const keep=(n,h,c)=>{if(!n)return;n.setAttribute("data-keep","");if(n.innerHTML!==h)n.innerHTML=h;if(c!=null&&n.className!==c)n.className=c;};
function liveFor(sym){const d=LP.data[sym];return d&&tseOpen()&&Date.now()-d.at<180000?d:null;}
function b0(){return B()||{};}
function applyPicks(){const v=byId("view");if(!v)return;const tab=tabNow();
 if(tab==="tse"){const h2=[...v.querySelectorAll("h2.sec")].find(h=>/۵\s*سهم/.test(h.textContent));if(h2){if(!h2.dataset.mmT)h2.dataset.mmT=h2.textContent.replace(/\s*(زنده|بازار بسته|زنده در دسترس نیست|در حال اتصال)[\s\S]*$/,"").trim();keep(h2,ESC(h2.dataset.mmT)+" "+pickBadge());}
  v.querySelectorAll("section.card.pick").forEach(sec=>{const nb=sec.querySelector(".ph b.big");if(!nb)return;const d=liveFor(nb.textContent.trim());if(!d)return;
   keep(sec.querySelector(".ph > span"),`${PCT(d.change,1)} <span class="bdg live">زنده ${hm(d.at)}</span>`,CLS(d.change));
   const kv=[...sec.querySelectorAll(".kv")].find(k=>{const s=k.querySelector("span");return s&&s.textContent.trim()==="قیمت";});if(kv)keep(kv.querySelector("b"),NF(d.price,0)+" ریال");const bp=(B().picks||[]).find(p=>p.s===nb.textContent.trim());keep(sec.querySelector(".pxkind"),"آخرین معامله · زنده "+hm(d.at)+" · TSETMC"+(bp?" (پایانی ذخیره‌شده "+NF(bp.p,0)+" ریال · "+ESC(b0().asOf||"")+")":""),"pxkind mut");});}
 if(tab==="dash"){const sec=[...v.querySelectorAll("section.card")].find(s=>{const h=s.querySelector("h3");return h&&/^پیک‌های امروز بورس/.test(h.textContent.trim());});if(!sec)return;
  keep(sec.querySelector("h3"),"پیک‌های امروز بورس "+pickBadge());
  sec.querySelectorAll(".kv").forEach(r=>{const s=r.querySelector("span");if(!s)return;const d=liveFor(s.textContent.trim());if(!d)return;keep(r.querySelector("b"),NF(d.price,0)+" ریال <small class=\"mut\">آخرین معامله</small>");const sp=r.querySelectorAll("span")[1];if(sp)keep(sp,PCT(d.change,1),CLS(d.change));});}}

/* =====================================================================
   7) SOURCE HEALTH + domestic probes + domestic fear/greed proxy
   ===================================================================== */
const NBX_IRT="btc,eth,usdt,sol,xrp,bnb,doge,ada,trx,ton,link,dot,ltc,bch,avax,shib,pepe,uni,near,atom,arb,op,apt,sui,fil,etc,xlm,aave,ldo,sand,mana,axs,gala,ape,grt,crv,algo,egld,flow,chz,imx,render,fet,floki,bonk,wif,not,trump,ena,wld,hbar,strk,zk,tia,ondo";
const FNG={v:null,cls:"",up:0,n:0,avg:null,at:0};
function fngCls(v){return v<25?"ترس شدید":v<45?"ترس":v<55?"خنثی":v<75?"طمع":"طمع شدید";}
function fngFromNobitex(d){const st=d&&d.stats||{};const ch=[];Object.entries(st).forEach(([k,v])=>{if(!/-rls$/.test(k)||/^(usdt|usdc|dai)-/.test(k)||!v||v.isClosed)return;const c=+v.dayChange;if(isFinite(c)&&+v.latest>0)ch.push(c);});
 if(ch.length<5)return null;const up=ch.filter(c=>c>0).length,avg=ch.reduce((a,c)=>a+Math.max(-15,Math.min(15,c)),0)/ch.length;
 const v=Math.round(100*(0.65*up/ch.length+0.35*Math.max(0,Math.min(1,(avg+10)/20))));return {v,cls:fngCls(v),up,n:ch.length,avg,at:Date.now()};}
const PROBES=[
 {id:"nobitex",n:"نوبیتکس",urls:["https://api.nobitex.ir/market/stats?srcCurrency="+NBX_IRT+"&dstCurrency=rls"],parse:d=>{if(!d||!d.stats)throw new Error("قالب نامعتبر");const f=fngFromNobitex(d);if(f)Object.assign(FNG,f);const u=d.stats["usdt-rls"];return {n:Object.keys(d.stats).length,usdt:u?+u.latest/10:null};}},
 {id:"bitpin",n:"بیت‌پین",urls:["https://api.bitpin.ir/v1/mkt/markets/","https://api.bitpin.org/api/v1/mkt/tickers/"],parse:d=>{const l=Array.isArray(d)?d:(d&&(d.results||d.data))||[];if(!l.length)throw new Error("خالی");const u=l.find(m=>m.code==="USDT_IRT"||m.symbol==="USDT_IRT");return {n:l.length,usdt:u?+(u.price||u.price_info&&u.price_info.price):null};}},
 {id:"wallex",n:"والکس",urls:["https://api.wallex.ir/v1/markets"],parse:d=>{const s=d&&d.result&&d.result.symbols;if(!s)throw new Error("قالب نامعتبر");const u=s.USDTTMN;return {n:Object.keys(s).length,usdt:u&&u.stats?+u.stats.lastPrice:null};}},
 {id:"tgju",n:"TGJU",urls:["https://call4.tgju.org/ajax.json","https://call3.tgju.org/ajax.json"],parse:d=>{const c=d&&d.current;if(!c)throw new Error("قالب نامعتبر");const n=x=>x&&x.p?+String(x.p).replace(/,/g,"")/10:null;return {n:Object.keys(c).length,usd:n(c.price_dollar_rl),coin:n(c.sekee),g18:n(c.geram18),cert:!!c.ime_certificate_gold_bars};}},
 {id:"tsetmc",n:"TSETMC",urls:[()=>{const i=insOf(((B().picks||[])[0]||{}).link)||"29590002988360984";return `${CDN}/ClosingPrice/GetClosingPriceInfo/${i}`;}],parse:d=>{if(!d||!d.closingPriceInfo)throw new Error("قالب نامعتبر");return {n:1,price:+d.closingPriceInfo.pDrCotVal||null};}}];
const PR={};let probing=false,probeAt=0;
async function probeOne(p){const t0=Date.now();let last="";for(const u of p.urls){const url=typeof u==="function"?u():u;try{const d=await jget(url,8000);const info=p.parse(d);PR[p.id]={ok:true,ms:Date.now()-t0,at:Date.now(),info,err:""};return;}catch(e){last=e.message||"خطا";}}
 PR[p.id]={ok:false,ms:Date.now()-t0,at:Date.now(),info:null,err:last};}
async function probeAll(force){if(probing||(!force&&Date.now()-probeAt<170000))return;probing=true;PROBES.forEach(p=>{if(!PR[p.id])PR[p.id]={pending:true};});paintSrc(true);
 try{await Promise.allSettled(PROBES.map(probeOne));}finally{probing=false;probeAt=Date.now();paintSrc(true);paintFng();}}

const DOM_RE=/بیت‌پین|بیتپین|نوبیتکس|اکسیر|والکس|TGJU|tgju|tsetmc|TSETMC|ذخیره‌شده|ضمنی|bitpin|nobitex|wallex|exir/i;
const isDom=l=>DOM_RE.test(String(l||""));
const clean=s=>String(s==null?"":s).replace(/\s*Hark\s*/gi," جعبه ابزار ").trim();
function srcNames(){try{return typeof SRCNAMES!=="undefined"?SRCNAMES:{};}catch(e){return {};}}
const st=x=>x==null?"wait":x.pending?"wait":x.ok?"ok":"fail";
const pageSt=k=>{const s=ST().src||{};return s[k]==null?"wait":s[k]==="ناموفق"?"fail":"ok";};
const chip=(n,s,title,tag)=>`<span class="chip" title="${ESC(title||"")}"><i class="${s}"></i>${ESC(n)}${tag?`<span class="mm-tag ${tag==="in"?"in":"out"}">${tag==="in"?"داخلی":"خارجی"}</span>`:""}</span>`;
function areas(){const S=ST(),s=S.src||{},P=id=>PR[id];const pr=id=>{const x=P(id),p=PROBES.find(q=>q.id===id);return chip(p.n,st(x),x&&x.ok?`${x.ms}ms`:x&&x.err||"در حال بررسی","in");};
 const pg=(k,lab)=>s[k]?chip(clean(s[k])+(lab?" ("+lab+")":""),pageSt(k),S.srcErr&&S.srcErr[k]||"",isDom(s[k])?"in":"out"):"";
 const baked=chip("ذخیره‌شده "+(B().asOf||""),"ok","داده پخته‌شده در ساخت صفحه (tsetmc، alanchand)","in");
 const fngIr=FNG.at?chip(`شاخص داخلی ${FA(FNG.v)} (${FNG.cls})`,"ok",`${FNG.up} از ${FNG.n} بازار ریالی نوبیتکس مثبت`,"in"):chip("شاخص داخلی (نوبیتکس)",PR.nobitex&&PR.nobitex.ok===false?"fail":"wait","از آمار ۲۴ ساعته نوبیتکس","in");
 return [
  ["کریپتو",[pr("nobitex"),pr("bitpin"),pr("wallex")],[pg("price"),pg("tick24","اسکنر"),pg("candles","کندل"),pg("markets","۱۰۰ ارز")]],
  ["دلار/تتر",[pg("toman"),pr("tgju"),pr("nobitex"),pr("bitpin"),pr("wallex")],[]],
  ["طلا/سکه",[pr("tgju"),baked],[pg("gold"),pg("silver")]],
  ["بورس تهران",[pr("tsetmc"),baked],[]],
  ["ترس و طمع",[fngIr],[pg("fng")||chip("alternative.me","wait","","out")]],
  ["کالا",[pg("certs","گواهی")||pr("tgju"),baked],[]]];}
function srcHTML(){const S=ST(),s=S.src||{},names=srcNames(),A=areas();const tg=PR.tgju&&PR.tgju.info,dm=[];
 ["nobitex","bitpin","wallex"].forEach(id=>{const x=PR[id];if(x&&x.ok&&x.info&&x.info.usdt)dm.push(`${PROBES.find(p=>p.id===id).n}: ${NF(x.info.usdt,0)} ت`);});
 const pageRows=Object.keys(names).filter(k=>s[k]).map(k=>{const lab=clean(s[k]),dom=isDom(s[k]);return `<div class="kv"><span>${ESC(names[k])}</span><b class="${s[k]==="ناموفق"?"dn":"up"}">${ESC(lab)}</b><span class="mm-tag ${dom?"in":"out"}">${dom?"داخلی":"خارجی"}</span>${S.srcErr&&S.srcErr[k]?`<small>آخرین خطا: ${ESC(clean(S.srcErr[k]))}</small>`:""}</div>`;}).join("");
 const probeRows=PROBES.map(p=>{const x=PR[p.id];const i=x&&x.info;const extra=i?(i.usdt?`تتر ${NF(i.usdt,0)} ت`:i.usd?`دلار ${NF(i.usd,0)} ت`:i.price?`قیمت ${NF(i.price,0)}`:i.n?FA(i.n)+" بازار":""):"";
  return `<div class="kv"><span>${p.n} <span class="mm-tag in">داخلی</span></span><b class="${!x||x.pending?"":x.ok?"up":"dn"}">${!x||x.pending?"در حال بررسی…":x.ok?"✓ در دسترس":"✕ ناموفق"}</b>${x&&!x.pending?`<small>${x.ok?FA(x.ms)+" ms"+(extra?" · "+extra:""):ESC(x.err||"")}${x.at?" · "+hm(x.at):""}</small>`:""}</div>`;}).join("");
 return `<h3>سلامت منابع داده</h3>
 <h4>پوشش هر حوزه (داخلی / خارجی)</h4><table><thead><tr><th>حوزه</th><th>منابع داخلی</th><th>منابع خارجی</th></tr></thead><tbody>${A.map(a=>`<tr><td><b>${a[0]}</b></td><td><div class="chips">${a[1].filter(Boolean).join("")||"—"}</div></td><td><div class="chips">${a[2].filter(Boolean).join("")||"—"}</div></td></tr>`).join("")}</tbody></table>
 ${dm.length||tg?`<small class="mut">نرخ‌های داخلی: ${dm.join(" · ")}${tg&&tg.usd?" · دلار TGJU: "+NF(tg.usd,0)+" ت":""}${tg&&tg.coin?" · سکه: "+NF(tg.coin,0)+" ت":""}${tg&&tg.g18?" · طلای ۱۸: "+NF(tg.g18,0)+" ت":""}</small>`:""}
 <h4>منابع فعال صفحه</h4>${pageRows||`<p class="mut">در حال اتصال…</p>`}
 <h4>پروب زنده منابع داخلی</h4>${probeRows}
 <div class="acts"><button type="button" class="ghost" data-mm-probe="1" ${probing?"disabled":""}>${probing?"در حال بررسی…":"↻ بررسی دوباره منابع داخلی"}</button><small class="mut">${probeAt?"آخرین بررسی "+agoTxt(probeAt):""}</small></div>`;}
function paintSrc(force){const v=byId("view");if(!v||tabNow()!=="dash")return;const sec=byId("mmSrc")||[...v.querySelectorAll("section.card")].find(s=>{const h=s.querySelector("h3");return h&&h.textContent.trim()==="سلامت منابع داده";});if(!sec)return;
 if(sec.id!=="mmSrc"){sec.id="mmSrc";sec.classList.add("mm-src","mx-full");}sec.setAttribute("data-keep","");const h=srcHTML();if(force||sec._mm!==h){sec._mm=h;sec.innerHTML=h;}}
function paintFng(){const v=byId("view");if(!v||tabNow()!=="dash")return;const sec=[...v.querySelectorAll("section.card")].find(s=>{const h=s.querySelector("h3");return h&&h.textContent.trim()==="ترس و طمع";});if(!sec)return;
 const sm=[...sec.children].reverse().find(c=>c.tagName==="SMALL");if(!sm)return;if(!sm.dataset.mmOrig)sm.dataset.mmOrig=sm.innerHTML;
 const S=ST(),alt=S.fng&&S.fng.value!=null?`alternative.me: <b>${FA(S.fng.value)}</b>`:"alternative.me: —";
 const ir=FNG.at?`شاخص داخلی (نوبیتکس): <b class="${FNG.v>=55?"up":FNG.v<45?"dn":""}">${FA(FNG.v)}</b> ${FNG.cls} <span class="mut">(${FA(FNG.up)} از ${FA(FNG.n)} بازار ریالی مثبت)</span>`:`شاخص داخلی (نوبیتکس): ${PR.nobitex&&PR.nobitex.ok===false?"در دسترس نیست":"در حال محاسبه…"}`;
 keep(sm,`${sm.dataset.mmOrig}<br><span class="mm-fng">${alt} · ${ir}</span>`);}

/* ---------- delegated events ---------- */
D.addEventListener("click",safe(e=>{const t=e.target;if(!t||!t.closest)return;let b;
 if(t.closest("#mxTseGo")){const i=byId("mxTseQ");if(i)doSearch(i.value);return;}
 if((b=t.closest("[data-mm-pick]"))){const i=byId("mxTseQ");if(i)i.value=b.dataset.mmSym;doSearch(b.dataset.mmSym,b.dataset.mmPick);return;}
 if((b=t.closest("[data-mm-watch]"))){wlAdd(b.dataset.mmWatch);return;}
 if(t.closest("[data-mm-ai]")){askStock();return;}
 if(t.closest("[data-mm-probe]")){probeAll(true);return;}}));
D.addEventListener("keydown",safe(e=>{if(e.target&&e.target.id==="mxTseQ"&&e.key==="Enter"){e.preventDefault();doSearch(e.target.value);}}));
let lastSrcPaint=0;
D.addEventListener("tick",safe(()=>{const t=tabNow();if(t==="dash"&&Date.now()-lastSrcPaint>4000){lastSrcPaint=Date.now();paintSrc(false);paintFng();applyPicks();}
 if(t==="tse"&&LP.at)applyPicks();}));
setInterval(safe(()=>{if(tseOpen())pollPicks(false);else if(LP.at)applyPicks();}),60000);
setInterval(safe(()=>probeAll(false)),180000);

/* ---------- hook ---------- */
let booted=false;
function boot(){if(booted)return;booted=true;setTimeout(safe(()=>{probeAll(true);if(tseOpen())pollPicks(true);}),1200);}
const run=safe((tab,el)=>{el=el||byId("view");if(!el)return;css();boot();
 if(tab==="tse"){mountTse(el);applyPicks();}
 else if(tab==="dash"){applyPicks();paintSrc(true);paintFng();}
 else if(tab==="boot"){const t=tabNow();if(t==="tse"||t==="dash")run(t,el);}});
(W.ROMON_HOOKS=W.ROMON_HOOKS||[]).push(run);
W.RMarket={version:1,quote,quoteNow,search:tseSearch,closing:tseClosing,isOpen:tseOpen,refreshPicks:()=>pollPicks(true),probe:()=>probeAll(true),probes:PR,fngIr:FNG,live:LP,tech,mount:run};
})();
