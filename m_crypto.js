/* m_crypto.js — Romon toolbox module (tabs: trade, hold)
 * 1) interactive candlestick chart (zoom/pan/pinch, crosshair+OHLC, EMA21/50, volume, S/R, entry/SL/TP, fullscreen)
 * 2) 50-coin scanner (one batched tickers call + 1h klines, concurrency 5, 8s timeout, progressive rows)
 * 3) crypto heatmap on the trade tab
 * 4) "برترین فناوری‌های بلاکچین" cards on the hold tab with live chips
 * Integration: window.ROMON_HOOKS (tab, el=#view). Top-level nodes carry data-hook, replaced card bodies carry data-keep,
 * so the page's live patching leaves them alone. Exposes window.RCrypto. Never throws to the page. */
(function(){
"use strict";
if(window.RCrypto)return;
const W=window,D=document;
const fnx=n=>typeof W[n]==="function"?W[n]:null;
const FA=x=>{try{const f=fnx("fa");return f?f(x):String(x);}catch(e){return String(x);}};
const NF=(v,d)=>{if(v==null||!isFinite(v))return"—";try{const f=fnx("nf");if(f)return f(v,d);}catch(e){}const a=Math.abs(v);if(d==null)d=a>=1000?0:a>=1?2:a>=0.01?4:8;return FA(Number(v).toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d}));};
const PCT=(v,d=2)=>{if(v==null||!isFinite(v))return"—";return (v>=0?"▴ ":"▾ ")+FA(Math.abs(v).toFixed(d))+"٪";};
const CLS=v=>v>0?"up":v<0?"dn":"";
const ESC=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const CARD=(t,b,x="",attrs="")=>`<section class="card ${x}" ${attrs}><h3>${t}</h3>${b}</section>`;
const ST=()=>W.S||{};
const tabNow=()=>(W.S&&W.S.tab)||"";
const TT=()=>{try{return typeof T!=="undefined"?T:null;}catch(e){return null;}}; /* trade state from tabs1 (global const) */
const byId=id=>D.getElementById(id);
const log=e=>{try{console.warn("[m_crypto]",e&&e.message||e);}catch(_){}};
const safe=fn=>function(){try{return fn.apply(this,arguments);}catch(e){log(e);}};

/* ---------- network ---------- */
async function jget(url,ms=8000,ext){
 if(typeof fetch!=="function")throw new Error("fetch در دسترس نیست");
 if(ext&&ext.aborted)throw new Error("لغو شد");
 const c=new AbortController(),t=setTimeout(()=>c.abort(),ms),onA=()=>c.abort();
 if(ext)ext.addEventListener("abort",onA);
 try{const r=await fetch(url,{signal:c.signal});if(!r.ok)throw new Error("HTTP "+r.status);return await r.json();}
 catch(e){if(e&&e.name==="AbortError")throw new Error(ext&&ext.aborted?"لغو شد":"زمان تمام شد");throw e;}
 finally{clearTimeout(t);if(ext)ext.removeEventListener("abort",onA);}}

/* stablecoins and leveraged tokens never enter the scanner / heatmap */
const STABLES=new Set(["USDT","USDC","FDUSD","DAI","TUSD","USDE","USDD","PYUSD","BUSD","U","EUR","EURI","EURC","EURT","USDP","USD1","RLUSD","RWUSD","USDS","XUSD","BFUSD","AEUR","USDQ","USDJ","GUSD","LUSD","FRAX","SUSD","CUSD","USTC","UST","USDX","USD0","USDG","TRY","BRL","GBP","AUD","IDRT","BIDR","ZUSD","DUSD","USDF","USDTB","SUSDE","USDA","FDUSD"]);
const LEV_BASES=/^(BTC|ETH|BNB|XRP|ADA|DOT|LINK|LTC|TRX|XLM|EOS|FIL|SXP|UNI|AAVE|SUSHI|YFI|1INCH|BCH|XTZ|SOL|DOGE)(UP|DOWN|BULL|BEAR)$/;
function excluded(base){return !base||STABLES.has(base)||/\d+[LS]$/.test(base)||LEV_BASES.test(base)||/^(BULL|BEAR)$/.test(base);}
const normSym=s=>{s=String(s||"").toUpperCase().replace(/[^A-Z0-9]/g,"");if(!s)return"BTCUSDT";if(!/USDT$/.test(s))s+="USDT";return s;};
const baseOf=s=>String(s).toUpperCase().replace(/USDT$/,"");

/* ---------- batched tickers (OKX → Bybit → Gate → Nobitex) ---------- */
const NBX_COINS="btc,eth,usdt,sol,xrp,bnb,doge,ada,trx,ton,link,dot,ltc,bch,avax,shib,pepe,uni,near,atom,arb,op,apt,sui,fil,etc,xlm,aave,mkr,ldo,inj,ftm,sand,mana,axs,gala,ape,grt,snx,crv,comp,1inch,matic,pol,algo,egld,flow,chz,imx,rndr,render,fet,agix,ocean,tia,sei,jup,wif,bonk,floki,ondo,strk,zk,eigen,pyth,w,zro,jto,tao,akt,zec,xmr,hnt,ar,stx,cow,rpl,not,dogs,cati,hmstr,trump,ena,wld,hbar,kas,icp,vet,qnt,theta,xtz,zil";
const TSRC=[
 ["OKX",async sig=>(await jget("https://www.okx.com/api/v5/market/tickers?instType=SPOT",8000,sig)).data.filter(t=>/-USDT$/.test(t.instId)).map(t=>{const base=t.instId.split("-")[0],last=+t.last,o=+t.open24h;return {base,sym:base+"USDT",last,ch:o?(last/o-1)*100:null,qv:+t.volCcy24h,hi:+t.high24h,lo:+t.low24h};})],
 ["Bybit",async sig=>(await jget("https://api.bybit.com/v5/market/tickers?category=spot",8000,sig)).result.list.filter(t=>/USDT$/.test(t.symbol)).map(t=>{const base=t.symbol.replace(/USDT$/,"");return {base,sym:t.symbol,last:+t.lastPrice,ch:+t.price24hPcnt*100,qv:+t.turnover24h,hi:+t.highPrice24h,lo:+t.lowPrice24h};})],
 ["Gate",async sig=>(await jget("https://api.gateio.ws/api/v4/spot/tickers",10000,sig)).filter(t=>/_USDT$/.test(t.currency_pair)).map(t=>{const base=t.currency_pair.replace(/_USDT$/,"");return {base,sym:base+"USDT",last:+t.last,ch:+t.change_percentage,qv:+t.quote_volume,hi:+t.high_24h,lo:+t.low_24h};})],
 ["نوبیتکس",async sig=>{const d=await jget("https://api.nobitex.ir/market/stats?srcCurrency="+NBX_COINS+"&dstCurrency=usdt",8000,sig);return Object.entries(d.stats||{}).filter(([k,v])=>/-usdt$/.test(k)&&v&&!v.isClosed&&+v.latest>0).map(([k,v])=>{const base=k.split("-")[0].toUpperCase();return {base,sym:base+"USDT",last:+v.latest,ch:+v.dayChange,qv:+v.volumeDst||0,hi:+v.dayHigh,lo:+v.dayLow};});}]];
const TK={list:[],map:{},src:"",at:0,err:"",p:null,extra:{},extraAt:0,failAt:0};
function setTickers(list,src){TK.list=list.filter(x=>x.base&&isFinite(x.last)&&x.last>0);TK.map={};TK.list.forEach(x=>{TK.map[x.base]=x;});TK.src=src;TK.at=Date.now();
 try{const S=ST();if(S.tk&&S.px)TK.list.forEach(x=>{if(!S.tk[x.sym]&&x.ch!=null)S.tk[x.sym]={c:x.last,h:x.hi,l:x.lo,q:x.qv,ch:x.ch};});}catch(e){}}
async function tickers(force,maxAge=60000){
 if(!force&&TK.at&&Date.now()-TK.at<maxAge)return TK;
 if(TK.p)return TK.p;
 if(!force&&TK.failAt&&Date.now()-TK.failAt<30000)throw new Error(TK.err||"تیکرها در دسترس نیست");
 TK.p=(async()=>{const errs=[];const order=TK.src?[...TSRC.filter(x=>x[0]===TK.src),...TSRC.filter(x=>x[0]!==TK.src)]:TSRC;
  for(const [name,fn] of order){try{const l=await fn();if(l&&l.length>=20){setTickers(l,name);TK.err="";TK.failAt=0;return TK;}errs.push(name+": خالی");}catch(e){errs.push(name+": "+(e.message||"خطا"));}}
  TK.err=errs.join(" · ");TK.failAt=Date.now();throw new Error(TK.err);})();
 try{return await TK.p;}finally{TK.p=null;}}
/* one supplemental Gate batch for symbols the primary source does not list (e.g. XMR, AKT on OKX) */
async function fillMissing(bases){const miss=bases.filter(b=>!TK.map[b]&&!TK.extra[b]);if(!miss.length||TK.src==="Gate"||Date.now()-TK.extraAt<300000)return;TK.extraAt=Date.now();
 try{const l=await TSRC[2][1]();l.forEach(x=>{if(miss.includes(x.base))TK.extra[x.base]={...x,src:"Gate"};});}catch(e){}}
const tick=b=>TK.map[b]||TK.extra[b]||null;

/* ---------- klines (OKX → Bybit → Gate → Binance data-api) ---------- */
const TF={"5m":{okx:"5m",by:"5",gate:"5m",bin:"5m",ms:3e5},"15m":{okx:"15m",by:"15",gate:"15m",bin:"15m",ms:9e5},"1h":{okx:"1H",by:"60",gate:"1h",bin:"1h",ms:36e5},
 "4h":{okx:"4H",by:"240",gate:"4h",bin:"4h",ms:144e5},"1d":{okx:"1Dutc",by:"D",gate:"1d",bin:"1d",ms:864e5},"1w":{okx:"1Wutc",by:"W",gate:"7d",bin:"1w",ms:6048e5}};
const TFS=["5m","15m","1h","4h","1d","1w"];
const TFL={"5m":"۵ دقیقه","15m":"۱۵ دقیقه","1h":"۱ ساعت","4h":"۴ ساعت","1d":"روزانه","1w":"هفتگی"};
const okC=k=>k.filter(c=>isFinite(c.t)&&isFinite(c.o)&&isFinite(c.h)&&isFinite(c.l)&&isFinite(c.c)&&c.h>0).sort((a,b)=>a.t-b.t);
const KSRC=[
 ["OKX",async(s,tf,n,sig)=>{const d=await jget(`https://www.okx.com/api/v5/market/candles?instId=${baseOf(s)}-USDT&bar=${TF[tf].okx}&limit=${Math.min(n,300)}`,8000,sig);if(!d.data||!d.data.length)throw new Error("خالی");return d.data.map(x=>({t:+x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4],v:+x[5]}));}],
 ["Bybit",async(s,tf,n,sig)=>{const d=await jget(`https://api.bybit.com/v5/market/kline?category=spot&symbol=${s}&interval=${TF[tf].by}&limit=${Math.min(n,1000)}`,8000,sig);const l=d.result&&d.result.list;if(!l||!l.length)throw new Error("خالی");return l.map(x=>({t:+x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4],v:+x[5]}));}],
 ["Gate",async(s,tf,n,sig)=>{const d=await jget(`https://api.gateio.ws/api/v4/spot/candlesticks?currency_pair=${baseOf(s)}_USDT&interval=${TF[tf].gate}&limit=${Math.min(n,1000)}`,8000,sig);if(!Array.isArray(d)||!d.length)throw new Error("خالی");return d.map(x=>({t:+x[0]*1000,o:+x[5],h:+x[3],l:+x[4],c:+x[2],v:+x[6]}));}],
 ["Binance",async(s,tf,n,sig)=>{const d=await jget(`https://data-api.binance.vision/api/v3/klines?symbol=${s}&interval=${TF[tf].bin}&limit=${Math.min(n,1000)}`,8000,sig);if(!Array.isArray(d)||!d.length)throw new Error("خالی");return d.map(x=>({t:+x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4],v:+x[5]}));}]];
const KS={pref:null};
async function klines(sym,tf="1h",n=300,sig){sym=normSym(sym);if(!TF[tf])tf="1h";const order=KS.pref?[...KSRC.filter(x=>x[0]===KS.pref),...KSRC.filter(x=>x[0]!==KS.pref)]:KSRC;const errs=[];
 for(const [name,fn] of order){if(sig&&sig.aborted)throw new Error("زمان تمام شد");try{const k=okC(await fn(sym,tf,n,sig));if(k.length<2)throw new Error("داده کم");KS.pref=name;return {k:k.slice(-n),src:name};}catch(e){errs.push(name+": "+(e.message||"خطا"));}}
 throw new Error(errs.join(" · "));}

/* ---------- indicators & levels ---------- */
function ema(a,n){const k=2/(n+1);let p;return a.map((v,i)=>p=i?v*k+p*(1-k):v);}
function rsi(a,n=14){if(a.length<=n)return null;let g=0,l=0;for(let i=1;i<=n;i++){const d=a[i]-a[i-1];g+=Math.max(d,0);l+=Math.max(-d,0);}g/=n;l/=n;for(let i=n+1;i<a.length;i++){const d=a[i]-a[i-1];g=(g*(n-1)+Math.max(d,0))/n;l=(l*(n-1)+Math.max(-d,0))/n;}return l===0?100:100-100/(1+g/l);}
function atr(k,n=14){let p=null;k.forEach((c,i)=>{const tr=i?Math.max(c.h-c.l,Math.abs(c.h-k[i-1].c),Math.abs(c.l-k[i-1].c)):c.h-c.l;p=p==null?tr:(p*(n-1)+tr)/n;});return p||0;}
/* swing pivots (several windows) clustered by ATR tolerance → ≥3 supports and ≥3 resistances */
function levels(k){const n=k.length;if(n<5)return {sup:[],res:[],atr:0,last:n?k[n-1].c:0};const last=k[n-1].c,A=atr(k)||last*0.01,tol=Math.max(A*0.5,last*0.003);const piv=[];
 [2,3,5,8].forEach(w=>{for(let i=w;i<n-w;i++){let H=true,L=true;for(let j=i-w;j<=i+w;j++){if(k[j].h>k[i].h)H=false;if(k[j].l<k[i].l)L=false;}if(H)piv.push({p:k[i].h,i,w});if(L)piv.push({p:k[i].l,i,w});}});
 piv.sort((a,b)=>a.p-b.p);const cl=[];piv.forEach(q=>{const c=cl[cl.length-1];if(c&&q.p-c.hiP<=tol){c.m.push(q);c.hiP=q.p;}else cl.push({m:[q],hiP:q.p});});
 const C=cl.map(c=>{const idx=new Set(c.m.map(q=>q.i)),wsum=c.m.reduce((a,q)=>a+q.w,0);return {p:c.m.reduce((a,q)=>a+q.p*q.w,0)/wsum,n:idx.size,rec:Math.max(...c.m.map(q=>q.i))/n,kind:"pivot"};});
 let sup=C.filter(c=>c.p<last*0.999).sort((a,b)=>b.p-a.p),res=C.filter(c=>c.p>last*1.001).sort((a,b)=>a.p-b.p);
 const far=(arr,p)=>arr.every(c=>Math.abs(c.p-p)>tol);
 [20,50,100,n].forEach(m=>{const s=k.slice(-m),lo=Math.min(...s.map(c=>c.l)),hi=Math.max(...s.map(c=>c.h));if(sup.length<3&&lo<last*0.999&&far(sup,lo))sup.push({p:lo,n:1,rec:1,kind:"low"});if(res.length<3&&hi>last*1.001&&far(res,hi))res.push({p:hi,n:1,rec:1,kind:"high"});});
 sup.sort((a,b)=>b.p-a.p);res.sort((a,b)=>a.p-b.p);
 for(let m=1;sup.length<3&&m<8;m++){const p=last-m*1.5*A;if(p>0&&far(sup,p))sup.push({p,n:0,rec:0,kind:"atr"});}
 for(let m=1;res.length<3&&m<8;m++){const p=last+m*1.5*A;if(far(res,p))res.push({p,n:0,rec:0,kind:"atr"});}
 sup.sort((a,b)=>b.p-a.p);res.sort((a,b)=>a.p-b.p);return {sup:sup.slice(0,5),res:res.slice(0,5),atr:A,last};}
/* trade plan: existing signal engine (analyze) when it has a side, else entry=last, SL=support−0.3ATR, TP1/TP2=next resistances */
function plan(k,lv,sym){const last=k[k.length-1].c;let r=null;try{const an=fnx("analyze");if(an&&k.length>=30){const b=baseOf(sym);r=an(k,{isBtc:b==="BTC",stable:STABLES.has(b)});}}catch(e){r=null;}
 if(r&&r.side&&r.side!=="none"&&isFinite(r.stop)){const e=Array.isArray(r.entry)?(r.entry[0]+r.entry[1])/2:last;return {src:"موتور سیگنال",side:r.side,entry:e,sl:r.stop,tp1:r.t1,tp2:r.t2,score:r.conf!=null?r.conf:r.score};}
 const s0=lv.sup[0]?lv.sup[0].p:last-1.5*lv.atr;const sl=s0-0.3*lv.atr;const tp1=lv.res[0]?lv.res[0].p:last+1.5*lv.atr,tp2=lv.res[1]?lv.res[1].p:tp1+1.5*lv.atr;
 return {src:"محاسبه از سطوح",side:"long",entry:last,sl,tp1,tp2,score:r?r.score:null,neutral:!!r};}

/* ---------- styles ---------- */
function css(){if(byId("mxc-css"))return;const s=D.createElement("style");s.id="mxc-css";s.textContent=`
#view>.mx-full,#view .mx-full{grid-column:1/-1}
.mx-chart .mx-ctl{display:flex;flex-wrap:wrap;gap:var(--sp2,8px);align-items:center;margin-bottom:var(--sp2,8px)}
.mx-chart .mx-ctl .bar{flex:1 1 220px;max-width:360px}.mx-chart .mx-ctl .bar input{direction:ltr;text-align:left;min-width:0}
.mx-chart .mx-ctl .tfs{flex:1 1 auto;margin:0}
.mx-tools{display:flex;gap:6px}.mx-tools button{min-height:36px;padding:0 10px;border-radius:var(--r-s,8px);background:var(--s2,#1a2230);color:var(--tx,#e8edf5);border:1px solid var(--line,#222b3a);cursor:pointer;font:inherit;font-size:var(--fs-sm,13px)}
.mx-cvbox{position:relative}
.mx-cv{width:100%;height:340px;display:block;background:var(--s1,#121924);border:1px solid var(--line,#222b3a);border-radius:var(--r-m,12px);direction:ltr;touch-action:pan-y;cursor:crosshair;user-select:none;-webkit-user-select:none}
.mx-cv:focus-visible{outline:2px solid var(--acc,#a5b4fc);outline-offset:2px}
@media(min-width:768px){.mx-cv{height:420px}}@media(min-width:1200px){.mx-cv{height:480px}}
.mx-chart.mx-fs{position:fixed;inset:0;z-index:2000;margin:0;border-radius:0;overflow:auto;display:flex;flex-direction:column;max-width:none;width:auto}
.mx-chart.mx-fs .mx-cvbox{flex:1 1 auto;min-height:260px}.mx-chart.mx-fs .mx-cv{height:100%;min-height:260px;touch-action:none}
.mx-chart.mx-fs .mx-lvt{display:none}
.rc-wrap .rc-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin-bottom:8px}.rc-wrap .rc-bar .mx-tools button{min-height:44px;min-width:44px}.rc-wrap.mx-fs{background:var(--bg,#0b0f17);padding:10px}
body.mx-noscroll{overflow:hidden}
.rc-wrap .mx-cv{height:calc(340px + var(--rcp,0) * 110px)}@media(min-width:768px){.rc-wrap .mx-cv{height:calc(420px + var(--rcp,0) * 110px)}}@media(min-width:1200px){.rc-wrap .mx-cv{height:calc(480px + var(--rcp,0) * 110px)}}
.mx-cv.rc-drawing{touch-action:none;cursor:copy}.mx-cv.rc-erase{touch-action:none;cursor:not-allowed}
.mx-hint{color:var(--mut,#9aa6b8);font-size:var(--fs-cap,12px)}
.mx-legend{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:var(--fs-cap,12px);color:var(--mut,#9aa6b8);margin:6px 0}.mx-legend i{display:inline-block;width:14px;height:3px;border-radius:2px;vertical-align:middle;margin-inline-end:4px}
.mx-lvt table td.r{color:var(--dn,#f87171)}.mx-lvt table td.s{color:var(--up,#34d399)}
.mx-prog{display:flex;align-items:center;gap:8px;margin:8px 0}.mx-prog .pbar{flex:1 1 auto}
.mx-scan th[data-mx-sort]{cursor:pointer;user-select:none}.mx-scan th[data-mx-sort].on{color:var(--acc,#a5b4fc)}
.mx-scan td .mx-sig{display:inline-block;padding:2px 8px;border-radius:999px;font-weight:600;font-size:var(--fs-cap,12px)}
.mx-sig.buy{background:var(--up-soft,rgba(52,211,153,.15));color:var(--up,#34d399)}.mx-sig.sell{background:var(--dn-soft,rgba(248,113,113,.15));color:var(--dn,#f87171)}.mx-sig.wait{background:var(--s2,#1a2230);color:var(--mut,#9aa6b8)}
.mx-scan tr.err td{color:var(--mut,#9aa6b8)}.mx-scan button.mx-retry{min-height:30px;padding:0 8px;border-radius:8px;border:1px solid var(--line,#222b3a);background:var(--s2,#1a2230);color:var(--tx,#e8edf5);cursor:pointer;font:inherit;font-size:12px}
.mx-scan .mx-bar{display:inline-block;width:46px;height:6px;border-radius:3px;background:var(--s2,#1a2230);vertical-align:middle;margin-inline-start:6px;overflow:hidden}.mx-scan .mx-bar i{display:block;height:100%}
.mx-heat .heat div{cursor:pointer}
.mx-tech .mx-tgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,290px),1fr));gap:var(--sp3,12px)}
.mx-tech .card{margin:0;display:flex;flex-direction:column}
.mx-tech .mx-solve{margin:4px 0 8px;color:var(--tx,#e8edf5)}
.mx-tech ul{list-style:none;padding:0;margin:0 0 8px;display:grid;gap:4px;font-size:var(--fs-sm,13px)}.mx-tech li b{font-weight:600}
.mx-tech .mx-mat{font-size:var(--fs-cap,12px);padding:2px 8px;border-radius:999px;margin-inline-start:6px;white-space:nowrap}
.mx-mat.m1{background:var(--up-soft,rgba(52,211,153,.15));color:var(--up,#34d399)}.mx-mat.m2{background:var(--warn-soft,rgba(251,191,36,.15));color:var(--warn,#fbbf24)}.mx-mat.m3{background:var(--acc-soft,rgba(165,180,252,.15));color:var(--acc,#a5b4fc)}
.mx-tech .chips{margin-top:auto}.mx-tech .chip small{margin-inline-start:4px}.mx-tech .chip .up{color:var(--up)}.mx-tech .chip .dn{color:var(--dn)}
.mx-tech .chip[data-mx-sym]{cursor:pointer}
`;(D.head||D.documentElement).appendChild(s);}

/* =====================================================================
   1) INTERACTIVE CHART
   ===================================================================== */
const CH={sym:"BTCUSDT",tf:"1h",k:[],src:"",e21:[],e50:[],lv:{sup:[],res:[]},pl:null,v:{s:0,e:0},hover:null,loading:false,err:"",at:0,seenT:"",lastPx:null,fs:false,req:0,raf:0};
function colors(){let cs=null;try{cs=getComputedStyle(D.body);}catch(e){}const g=(n,d)=>{const v=cs&&cs.getPropertyValue(n);return v&&v.trim()?v.trim():d;};
 return {up:g("--up","#34d399"),dn:g("--dn","#f87171"),mut:g("--mut","#9aa6b8"),line:g("--line","#222b3a"),tx:g("--tx","#e8edf5"),acc:g("--acc","#a5b4fc"),bg:g("--s1","#121924"),s2:g("--s2","#1a2230"),warn:g("--warn","#fbbf24")};}
const fmts={};function tfmt(t,kind){const loc=ST().en?"en-GB":"fa-IR";const key=loc+kind;if(!fmts[key]){const o={timeZone:"Asia/Tehran"};
  if(kind==="hm")Object.assign(o,{hour:"2-digit",minute:"2-digit",hour12:false});else if(kind==="dh")Object.assign(o,{day:"numeric",month:"short",hour:"2-digit",hour12:false});else if(kind==="dm")Object.assign(o,{day:"numeric",month:"short"});else Object.assign(o,{year:"numeric",month:"short",day:"numeric",hour:"2-digit",minute:"2-digit",hour12:false});
  try{fmts[key]=new Intl.DateTimeFormat(loc,o);}catch(e){fmts[key]={format:d=>d.toISOString().slice(0,16).replace("T"," ")};}}
 try{return fmts[key].format(new Date(t));}catch(e){return"";}}
const axisKind=(ch)=>{ch=ch||CH;if(ch.axis)return ch.axis;return ch.tf==="1d"||ch.tf==="1w"||ch.tf==="1M"?"dm":ch.tf==="4h"?"dh":"hm";};
function niceStep(r){const p=Math.pow(10,Math.floor(Math.log10(r||1))),f=r/p;return (f<1.5?1:f<3?2:f<7?5:10)*p;}
function resetView(ch){ch=ch||CH;const n=ch.k.length;const vis=Math.min(n,ch.vis||(ch.tf==="1w"||ch.tf==="1d"?150:120));ch.v={s:n-vis,e:n+(ch.padRight!=null?ch.padRight:3)};}
function clampView(ch){ch=ch||CH;const n=ch.k.length;if(!n)return;let {s,e}=ch.v;let w=e-s;const xr=ch.padRight!=null?Math.max(0,ch.padRight-3):0;w=Math.max(10,Math.min(w,n+40+xr));if(!isFinite(w))w=Math.min(n,120);
 const R=Math.max(w*0.35,xr+3);if(e>n+R){e=n+R;}if(e-w< -w*0.35){e=-w*0.35+w;}s=e-w;ch.v={s,e};}
function zoomAt(px,f,ch){ch=ch||CH;const g=ch.geo;if(!g)return;const w=ch.v.e-ch.v.s,xr=ch.padRight!=null?Math.max(0,ch.padRight-3):0,nw=Math.max(10,Math.min(w*f,ch.k.length+40+xr)),fr=Math.max(0,Math.min(1,px/g.PW)),a=ch.v.s+fr*w;ch.v={s:a-fr*nw,e:a-fr*nw+nw};clampView(ch);}
function sched(ch){ch=ch&&ch.k?ch:CH;if(ch.raf)return;const r=W.requestAnimationFrame||(f=>setTimeout(f,16));ch.raf=r(()=>{ch.raf=0;draw(ch);});}

/* generic renderer: draws state `ch` (defaults to the trade chart CH). Optional generic fields used by RChart.mount:
   ch.cv (canvas), ch.line (close-only line), ch.lines [{d,c,name,w,dash}], ch.bb [[lo,mid,hi]], ch.band [{x,lo,mid,hi}], ch.noVol, ch.lbl(i) */
function draw(ch){ch=ch&&ch.k?ch:CH;const cv=ch.cv||byId(ch.cvId||"mxCv");if(!cv)return;let x;try{x=cv.getContext("2d");}catch(e){x=null;}if(!x)return;
 const dpr=W.devicePixelRatio||1,Wd=Math.max(260,cv.clientWidth||(cv.parentNode&&cv.parentNode.clientWidth)||640),Hd=Math.max(200,cv.clientHeight||360);
 cv.width=Math.round(Wd*dpr);cv.height=Math.round(Hd*dpr);if(x.setTransform)x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,Wd,Hd);
 const C=colors(),k=ch.k;x.font="11px Vazirmatn,Tahoma,sans-serif";x.textBaseline="middle";
 if(!k.length){x.fillStyle=C.mut;x.textAlign="center";x.fillText(ch.loading?"در حال دریافت کندل‌ها…":(ch.err?(ch.emptyMsg||"داده در دسترس نیست — دکمه بازنشانی را بزن"):"—"),Wd/2,Hd/2);x.textAlign="start";return;}
 clampView(ch);const hasVol=ch===CH?true:(!ch.noVol&&k.some(c=>c.v>0));const RA=Wd<420?58:68,TB=22,PW=Wd-RA,PH=Hd-TB;
 const PN=(ch.panes||[]).filter(p=>p&&p.series&&p.series.length),PNH=PN.length?Math.max(28,Math.min(110,Math.round(PH*0.55/PN.length),Math.max(56,Math.round(PH*0.22)))):0,MB=PH-PN.length*PNH;
 const VH=hasVol?Math.round(MB*0.17):0,priceH=MB-VH-4,{s,e}=ch.v,n=e-s,cw=PW/n;
 const i0=Math.max(0,Math.floor(s)),i1=Math.min(k.length-1,Math.ceil(e));
 let lo=Infinity,hi=-Infinity,vmax=0;for(let i=i0;i<=i1;i++){lo=Math.min(lo,k[i].l);hi=Math.max(hi,k[i].h);vmax=Math.max(vmax,k[i].v||0);}
 if(!isFinite(lo)){const l=k[k.length-1];lo=l.l;hi=l.h;}
 const last=k[k.length-1].c;const near=[ch.lv.sup[0]&&ch.lv.sup[0].p,ch.lv.res[0]&&ch.lv.res[0].p,ch.pl&&ch.pl.sl,ch.pl&&ch.pl.tp1].filter(v=>v&&Math.abs(v/last-1)<0.12);
 if(i1>=k.length-1)near.forEach(v=>{lo=Math.min(lo,v);hi=Math.max(hi,v);});
 if(ch.band)ch.band.forEach(b=>{if(b.x>=s&&b.x<=e&&isFinite(b.lo)&&isFinite(b.hi)){lo=Math.min(lo,b.lo);hi=Math.max(hi,b.hi);}});
 if(ch.cloud){const ca=ch.cloud.a||[],cb=ch.cloud.b||[];for(let i=Math.max(0,Math.floor(s));i<=Math.min(ca.length-1,Math.ceil(e));i++){[ca[i],cb[i]].forEach(v=>{if(v!=null&&isFinite(v)){lo=Math.min(lo,v);hi=Math.max(hi,v);}});}}
 if(ch.fitLines&&ch.lines)ch.lines.forEach(L=>{const a=L.d;if(!a)return;for(let i=i0;i<=i1;i++){const v=a[i];if(v!=null&&isFinite(v)){lo=Math.min(lo,v);hi=Math.max(hi,v);}}});
 const pad=(hi-lo)*0.07||hi*0.01||1;lo-=pad;hi+=pad;
 const Y=v=>8+(hi-v)/(hi-lo)*(priceH-8),X=i=>(i-s+0.5)*cw,Pof=y=>hi-(y-8)/(priceH-8)*(hi-lo);
 ch.geo={RA,TB,PW,PH,VH,priceH,cw,Wd,Hd,Pof,X,Y,MB,PNH,s,PN:PN.length};
 const st=niceStep((hi-lo)/5);x.strokeStyle=C.line;x.lineWidth=1;x.fillStyle=C.mut;
 for(let v=Math.ceil(lo/st)*st;v<=hi;v+=st){const y=Y(v);if(y<4||y>priceH)continue;x.globalAlpha=.45;x.beginPath();x.moveTo(0,Math.round(y)+.5);x.lineTo(PW,Math.round(y)+.5);x.stroke();x.globalAlpha=1;x.fillText(NF(v),PW+6,y);}
 x.beginPath();x.moveTo(PW+.5,0);x.lineTo(PW+.5,PH);x.moveTo(0,PH+.5);x.lineTo(PW,PH+.5);x.stroke();
 const kind=axisKind(ch),every=Math.max(1,Math.ceil(78/cw));x.textAlign="center";
 const lblAt=i=>ch.lbl?ch.lbl(i,kind):(isFinite(k[i].t)?tfmt(k[i].t,kind):FA("#"+(i+1)));
 for(let i=Math.ceil(Math.max(0,s)/every)*every;i<=i1;i+=every){const X0=X(i);if(X0<20||X0>PW-20)continue;x.globalAlpha=.25;x.beginPath();x.moveTo(X0,0);x.lineTo(X0,PH);x.stroke();x.globalAlpha=1;x.fillText(lblAt(i),X0,PH+TB/2+1);}
 x.textAlign="start";
 x.save();x.beginPath();x.rect(0,0,PW,MB);x.clip();
 const bw=Math.max(1,cw*0.7);
 if(hasVol){for(let i=i0;i<=i1;i++){const c=k[i],vh=vmax?(c.v||0)/vmax*VH:0;x.fillStyle=c.c>=c.o?C.up:C.dn;x.globalAlpha=.28;x.fillRect(X(i)-bw/2,MB-vh,bw,vh);}x.globalAlpha=1;}
 /* ichimoku cloud (generic): ch.cloud {a,b} indexed by bar, may run past the last bar */
 if(ch.cloud){const ca=ch.cloud.a||[],cb=ch.cloud.b||[];const j0=Math.max(1,Math.floor(s)),j1=Math.min(ca.length-1,Math.ceil(e));
  for(let i=j0;i<=j1;i++){const a0=ca[i-1],b0=cb[i-1],a1=ca[i],b1=cb[i];if([a0,b0,a1,b1].some(v=>v==null||!isFinite(v)))continue;x.fillStyle=a1>=b1?(ch.cloud.up||C.up):(ch.cloud.dn||C.dn);x.globalAlpha=.12;
   x.beginPath();x.moveTo(X(i-1),Y(a0));x.lineTo(X(i),Y(a1));x.lineTo(X(i),Y(b1));x.lineTo(X(i-1),Y(b0));x.closePath();x.fill();}x.globalAlpha=1;}
 /* bollinger (generic) */
 if(ch.bb){const pts=[];for(let i=Math.max(i0,0);i<=i1;i++){const b=ch.bb[i];if(b)pts.push([X(i),Y(b[0]),Y(b[1]),Y(b[2])]);}
  if(pts.length>1){x.fillStyle=C.acc;x.globalAlpha=.06;x.beginPath();pts.forEach((p,j)=>j?x.lineTo(p[0],p[3]):x.moveTo(p[0],p[3]));for(let j=pts.length-1;j>=0;j--)x.lineTo(pts[j][0],pts[j][1]);x.closePath();x.fill();x.globalAlpha=.7;
   [[1,[4,3]],[2,[]],[3,[4,3]]].forEach(([q,d])=>{x.strokeStyle=q===2?C.mut:C.acc;x.setLineDash(d);x.beginPath();pts.forEach((p,j)=>j?x.lineTo(p[0],p[q]):x.moveTo(p[0],p[q]));x.stroke();});x.setLineDash([]);x.globalAlpha=1;}}
 /* candles or close line */
 if(ch.line){x.strokeStyle=last>=k[0].c?C.up:C.dn;x.lineWidth=1.8;x.beginPath();let on=false;for(let i=i0;i<=i1;i++){on?x.lineTo(X(i),Y(k[i].c)):(x.moveTo(X(i),Y(k[i].c)),on=true);}x.stroke();x.lineWidth=1;}
 else for(let i=i0;i<=i1;i++){const c=k[i],up=c.c>=c.o,X0=X(i);x.strokeStyle=x.fillStyle=up?C.up:C.dn;x.beginPath();x.moveTo(Math.round(X0)+.5,Y(c.h));x.lineTo(Math.round(X0)+.5,Y(c.l));x.stroke();
  const t=Math.min(Y(c.o),Y(c.c)),h=Math.max(1,Math.abs(Y(c.o)-Y(c.c)));x.fillRect(X0-bw/2,t,bw,h);}
 /* moving averages */
 const LS=ch.lines||[{d:ch.e21,c:"#3b82f6"},{d:ch.e50,c:"#f59e0b"}];
 LS.forEach(L=>{const a=L.d;if(!a)return;x.strokeStyle=L.c;x.lineWidth=L.w||1.4;x.setLineDash(L.dash||[]);x.beginPath();let on=false;const j1=Math.min(a.length-1,L.ext?Math.ceil(e):i1);for(let i=Math.max(i0,1);i<=j1;i++){const v=a[i];if(v==null||!isFinite(v)){if(L.gap)on=false;continue;}on?x.lineTo(X(i),Y(v)):(x.moveTo(X(i),Y(v)),on=true);}x.stroke();x.setLineDash([]);});x.lineWidth=1;
 if(ch.dots)ch.dots.forEach(D0=>{const a=D0.d;if(!a)return;x.fillStyle=D0.c;for(let i=i0;i<=i1;i++){const v=a[i];if(v==null||!isFinite(v))continue;x.beginPath();x.arc(X(i),Y(v),Math.max(1.4,Math.min(2.6,cw*0.18)),0,Math.PI*2);x.fill();}});
 /* forecast band (dashed area beyond the last bar) */
 if(ch.band&&ch.band.length>1){const B=ch.band,col=ch.bandColor||C.warn;x.fillStyle=col;x.globalAlpha=.13;x.beginPath();B.forEach((b,j)=>j?x.lineTo(X(b.x),Y(b.hi)):x.moveTo(X(b.x),Y(b.hi)));for(let j=B.length-1;j>=0;j--)x.lineTo(X(B[j].x),Y(B[j].lo));x.closePath();x.fill();x.globalAlpha=.9;
  x.strokeStyle=col;x.setLineDash([5,4]);[["hi"],["lo"],["mid"]].forEach(([q])=>{x.lineWidth=q==="mid"?1.6:1;x.beginPath();B.forEach((b,j)=>j?x.lineTo(X(b.x),Y(b[q])):x.moveTo(X(b.x),Y(b[q])));x.stroke();});x.setLineDash([]);x.lineWidth=1;x.globalAlpha=1;
  if(ch.bandLabel){const b=B[B.length-1];x.fillStyle=col;x.font="10px Vazirmatn,Tahoma,sans-serif";x.textAlign="end";x.fillText(ch.bandLabel,Math.min(PW-4,X(b.x)),Math.max(10,Y(b.hi)-8));x.textAlign="start";x.font="11px Vazirmatn,Tahoma,sans-serif";}}
 const labels=[];const hl=(p,col,txt,dash,w)=>{if(!isFinite(p))return;const y=Y(p);if(y<2||y>priceH)return;x.strokeStyle=col;x.lineWidth=w||1;x.setLineDash(dash||[]);x.globalAlpha=.9;x.beginPath();x.moveTo(0,Math.round(y)+.5);x.lineTo(PW,Math.round(y)+.5);x.stroke();x.setLineDash([]);x.globalAlpha=1;
  if(txt){x.fillStyle=col;x.font="10px Vazirmatn,Tahoma,sans-serif";x.fillText(txt,4,y-7);x.font="11px Vazirmatn,Tahoma,sans-serif";}labels.push({y,t:NF(p),bg:col});};
 ch.lv.sup.forEach((l,j)=>hl(l.p,C.up,j===0?"حمایت":(ch.lvAll?"ح"+FA(j+1):""),[6,4],l.n>=3?1.6:1));
 ch.lv.res.forEach((l,j)=>hl(l.p,C.dn,j===0?"مقاومت":(ch.lvAll?"م"+FA(j+1):""),[6,4],l.n>=3?1.6:1));
 drawUser(ch,x,C,{X,Y,PW,priceH,cw,s},hl);
 if(ch.pl){hl(ch.pl.entry,C.acc,"ورود",[2,3],1.2);hl(ch.pl.sl,"#ef4444","حد ضرر",[],1.4);hl(ch.pl.tp1,"#10b981","TP1",[],1.4);hl(ch.pl.tp2,"#10b981","TP2",[3,3],1.2);}
 x.restore();
 const lc=k[k.length-1];labels.push({y:Y(last),t:NF(last),bg:lc.c>=lc.o?C.up:C.dn,strong:1});
 if(i1>=k.length-1){x.strokeStyle=lc.c>=lc.o?C.up:C.dn;x.globalAlpha=.6;x.setLineDash([1,3]);x.beginPath();x.moveTo(0,Y(last));x.lineTo(PW,Y(last));x.stroke();x.setLineDash([]);x.globalAlpha=1;}
 let hi_=null;if(ch.hover){const hx=Math.max(0,Math.min(PW-1,ch.hover.x)),hy=Math.max(0,Math.min(PH,ch.hover.y));hi_=Math.max(i0,Math.min(k.length-1,Math.floor(s+hx/cw)));
  x.strokeStyle=C.mut;x.setLineDash([3,3]);x.beginPath();x.moveTo(X(hi_),0);x.lineTo(X(hi_),PH);if(hy<priceH){x.moveTo(0,hy);x.lineTo(PW,hy);}x.stroke();x.setLineDash([]);
  if(hy<priceH)labels.push({y:hy,t:NF(Pof(hy)),bg:C.s2,fg:C.tx,cross:1});
  const tl=ch.lbl?ch.lbl(hi_,"full"):(isFinite(k[hi_].t)?tfmt(k[hi_].t,"full"):FA("#"+(hi_+1))),tw=(x.measureText(tl).width||60)+12,tx0=Math.max(0,Math.min(PW-tw,X(hi_)-tw/2));x.fillStyle=C.s2;x.fillRect(tx0,PH+2,tw,TB-3);x.fillStyle=C.tx;x.textAlign="center";x.fillText(tl,tx0+tw/2,PH+TB/2+1);x.textAlign="start";}
 labels.sort((a,b)=>a.y-b.y);const LH=15;for(let j=1;j<labels.length;j++)if(labels[j].y-labels[j-1].y<LH)labels[j].y=labels[j-1].y+LH;
 for(let j=labels.length-1;j>=0;j--){if(labels[j].y>PH-LH/2)labels[j].y=PH-LH/2;if(j<labels.length-1&&labels[j+1].y-labels[j].y<LH)labels[j].y=labels[j+1].y-LH;}
 labels.forEach(L=>{x.fillStyle=L.bg;x.globalAlpha=L.cross?1:.92;x.fillRect(PW+1,L.y-LH/2+1,RA-2,LH-2);x.globalAlpha=1;x.fillStyle=L.fg||"#fff";x.fillText(L.t,PW+5,L.y+1);});
 const ci=hi_!=null?hi_:k.length-1,c=k[ci],pv=ci?k[ci-1].c:c.o,chg=(c.c/pv-1)*100;
 x.font="11px Vazirmatn,Tahoma,sans-serif";const full=ch.line?`C ${NF(c.c)}  ${PCT(chg)}${hasVol?"  Vol "+NF(c.v,c.v>=100?0:2):""}`:`O ${NF(c.o)}  H ${NF(c.h)}  L ${NF(c.l)}  C ${NF(c.c)}  ${PCT(chg)}${hasVol||!ch.lines?"  Vol "+NF(c.v,c.v>=100?0:2):""}`;
 const mw=t=>x.measureText(t).width||t.length*6;const L1=mw(full)+16<=PW?[full]:(ch.line?[full]:[`O ${NF(c.o)}  H ${NF(c.h)}`,`L ${NF(c.l)}  C ${NF(c.c)}  ${PCT(chg)}`]);
 let maTxt=ch.lines?ch.lines.filter(L=>L.name&&L.d&&L.d[ci]!=null).map(L=>`${L.name} ${NF(L.d[ci])}`).join("  "):`EMA21 ${NF(ch.e21[ci])}  EMA50 ${NF(ch.e50[ci])}`;
 if(ch.bb&&ch.bb[ci]&&ch.bbName)maTxt+=(maTxt?"  ":"")+`${ch.bbName} ${NF(ch.bb[ci][2])}/${NF(ch.bb[ci][0])}`;
 if(ch.dots)ch.dots.forEach(D0=>{if(D0.name&&D0.d&&D0.d[ci]!=null)maTxt+=(maTxt?"  ":"")+`${D0.name} ${NF(D0.d[ci])}`;});
 const lines=[...L1.map(t=>[t,chg>=0?C.up:C.dn])];if(maTxt)lines.push([maTxt,C.mut]);if(hi_!=null)lines.push([ch.lbl?ch.lbl(ci,"full"):(isFinite(c.t)?tfmt(c.t,"full"):""),C.mut]);
 const lw=Math.min(PW-8,Math.max(...lines.map(l=>mw(l[0])))+12);x.fillStyle=C.bg;x.globalAlpha=.82;x.fillRect(4,4,lw,lines.length*15+6);x.globalAlpha=1;
 lines.forEach((l,j)=>{x.fillStyle=l[1];x.fillText(l[0],10,14+j*15);});
 if(PN.length)drawPanes(ch,x,C,PN,{MB,PNH,PW,X,i0,i1,ci,hover:ch.hover,s});}
/* indicator sub-panes under the price chart: ch.panes [{name,series:[{d,c,name,type:'line'|'hist'}],levels:[..],range:[lo,hi],zero}] */
function drawPanes(ch,x,C,PN,g){const {MB,PNH,PW,X,i0,i1,ci}=g;
 PN.forEach((p,j)=>{const top=MB+j*PNH,bot=top+PNH;let lo=Infinity,hi=-Infinity;
  if(p.range){lo=p.range[0];hi=p.range[1];}else{p.series.forEach(S0=>{const a=S0.d||[];for(let i=i0;i<=i1;i++){const v=a[i];if(v!=null&&isFinite(v)){lo=Math.min(lo,v);hi=Math.max(hi,v);}}});(p.levels||[]).forEach(v=>{lo=Math.min(lo,v);hi=Math.max(hi,v);});if(p.zero||p.series.some(S0=>S0.type==="hist")){lo=Math.min(lo,0);hi=Math.max(hi,0);}}
  if(!isFinite(lo)||!isFinite(hi)){lo=0;hi=1;}if(hi===lo){hi+=Math.abs(hi)*0.01||1;lo-=Math.abs(lo)*0.01||1;}const pad=p.range?0:(hi-lo)*0.08;
  const yy=v=>top+16+(hi+pad-v)/(hi-lo+2*pad)*(PNH-22);
  x.strokeStyle=C.line;x.lineWidth=1;x.globalAlpha=1;x.beginPath();x.moveTo(0,top+.5);x.lineTo(PW+60,top+.5);x.stroke();
  x.save();x.beginPath();x.rect(0,top+1,PW,PNH-1);x.clip();
  (p.levels||[]).forEach(v=>{x.strokeStyle=C.mut;x.globalAlpha=.55;x.setLineDash([3,3]);x.beginPath();x.moveTo(0,Math.round(yy(v))+.5);x.lineTo(PW,Math.round(yy(v))+.5);x.stroke();x.setLineDash([]);x.globalAlpha=1;});
  const bw=Math.max(1,(X(1)-X(0))*0.6);
  p.series.forEach(S0=>{const a=S0.d||[];if(S0.type==="hist"){for(let i=i0;i<=i1;i++){const v=a[i];if(v==null||!isFinite(v))continue;x.fillStyle=S0.c||(v>=0?C.up:C.dn);if(!S0.c)x.fillStyle=v>=0?C.up:C.dn;x.globalAlpha=.55;const y0=yy(0),y1=yy(v);x.fillRect(X(i)-bw/2,Math.min(y0,y1),bw,Math.max(1,Math.abs(y1-y0)));}x.globalAlpha=1;return;}
   x.strokeStyle=S0.c||C.acc;x.lineWidth=S0.w||1.3;x.beginPath();let on=false;for(let i=i0;i<=i1;i++){const v=a[i];if(v==null||!isFinite(v)){on=false;continue;}on?x.lineTo(X(i),yy(v)):(x.moveTo(X(i),yy(v)),on=true);}x.stroke();x.lineWidth=1;});
  x.restore();
  x.fillStyle=C.mut;x.font="10px Vazirmatn,Tahoma,sans-serif";x.fillText(NF(hi+0,Math.abs(hi)>=1000?0:2),PW+6,top+10);x.fillText(NF(lo,Math.abs(lo)>=1000?0:2),PW+6,bot-8);
  const vals=p.series.filter(S0=>S0.name).map(S0=>{const v=(S0.d||[])[ci];return [S0.name+" "+(v==null||!isFinite(v)?"—":NF(v,Math.abs(v)>=1000?0:2)),S0.c||C.tx];});
  x.font="11px Vazirmatn,Tahoma,sans-serif";let xx=6;x.fillStyle=C.tx;x.fillText(p.name||"",xx,top+9);xx+=(x.measureText(p.name||"").width||40)+8;
  vals.forEach(([t,c])=>{x.fillStyle=c;x.fillText(t,xx,top+9);xx+=(x.measureText(t).width||50)+8;});
  if(g.hover&&g.hover.y>top&&g.hover.y<bot){const v=hi+pad-(g.hover.y-top-16)/(PNH-22)*(hi-lo+2*pad);x.fillStyle=C.s2;x.fillRect(PW+1,g.hover.y-7,58,14);x.fillStyle=C.tx;x.fillText(NF(v,Math.abs(v)>=1000?0:2),PW+5,g.hover.y);
   x.strokeStyle=C.mut;x.setLineDash([3,3]);x.beginPath();x.moveTo(0,g.hover.y);x.lineTo(PW,g.hover.y);x.stroke();x.setLineDash([]);}});}
/* ---- user drawings: ch.drawings [{id,type,a:{t,i,p},b,text}] + in-progress ch.drawTmp + ch.measure ---- */
function datedK(k){return k.length>1&&isFinite(k[0].t)&&isFinite(k[k.length-1].t);}
function stepK(k){const n=k.length;if(n<2)return 864e5;const d=[];for(let i=Math.max(1,n-30);i<n;i++)d.push(k[i].t-k[i-1].t);d.sort((a,b)=>a-b);return d[d.length>>1]||864e5;}
function ptIdx(ch,pt){const k=ch.k;if(!pt)return NaN;if(pt.t!=null&&isFinite(pt.t)&&datedK(k)){const n=k.length,t=pt.t;
  if(t>=k[n-1].t)return n-1+(t-k[n-1].t)/stepK(k);if(t<=k[0].t)return (t-k[0].t)/stepK(k);let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(k[m].t<=t)lo=m;else hi=m;}return lo+(t-k[lo].t)/((k[hi].t-k[lo].t)||1);}
 return pt.i;}
function idxT(ch,i){const k=ch.k;if(!datedK(k))return null;const n=k.length;if(i>=n-1)return k[n-1].t+(i-(n-1))*stepK(k);if(i<=0)return k[0].t+i*stepK(k);const a=Math.floor(i),f=i-a;return k[a].t+f*(k[a+1].t-k[a].t);}
const FIB=[0,0.236,0.382,0.5,0.618,0.786,1];
function drawUser(ch,x,C,g,hl){const {X,Y,PW,priceH}=g;const P=pt=>({x:X(ptIdx(ch,pt)),y:Y(pt.p)});const col=d=>d.c||C.acc;
 const one=(d,tmp)=>{if(!d||!d.a)return;const A=P(d.a),B=d.b?P(d.b):A;x.strokeStyle=col(d);x.fillStyle=col(d);x.lineWidth=tmp?1.2:1.6;x.setLineDash(tmp?[4,3]:[]);
  if(d.type==="trend"){x.beginPath();x.moveTo(A.x,A.y);x.lineTo(B.x,B.y);x.stroke();[A,B].forEach(q=>{x.beginPath();x.arc(q.x,q.y,2.5,0,Math.PI*2);x.fill();});}
  else if(d.type==="ray"){const dx=B.x-A.x,dy=B.y-A.y,t=dx>=0?(PW-A.x)/(dx||1e-9):(0-A.x)/(dx||-1e-9);const ex=dx===0?A.x:A.x+dx*Math.max(1,t),ey=dx===0?(dy>=0?priceH:0):A.y+dy*Math.max(1,t);x.beginPath();x.moveTo(A.x,A.y);x.lineTo(ex,ey);x.stroke();x.beginPath();x.arc(A.x,A.y,2.5,0,Math.PI*2);x.fill();}
  else if(d.type==="hline"){if(!tmp)hl(d.a.p,col(d),d.text||"",[],1.4);else{x.beginPath();x.moveTo(0,A.y);x.lineTo(PW,A.y);x.stroke();}}
  else if(d.type==="rect"){x.globalAlpha=.12;x.fillRect(Math.min(A.x,B.x),Math.min(A.y,B.y),Math.abs(B.x-A.x),Math.abs(B.y-A.y));x.globalAlpha=1;x.strokeRect(Math.min(A.x,B.x),Math.min(A.y,B.y),Math.abs(B.x-A.x),Math.abs(B.y-A.y));}
  else if(d.type==="fib"){const x0=Math.min(A.x,B.x);x.font="10px Vazirmatn,Tahoma,sans-serif";FIB.forEach(l=>{const p=d.b.p+(d.a.p-d.b.p)*l,y=Y(p);x.globalAlpha=l===0.5||l===0.618?1:.75;x.beginPath();x.moveTo(x0,y);x.lineTo(PW,y);x.stroke();x.fillText(`${FA((l*100).toFixed(1))}٪  ${NF(p)}`,Math.min(PW-110,x0+4),y-6);});x.globalAlpha=1;x.font="11px Vazirmatn,Tahoma,sans-serif";
   x.setLineDash([2,3]);x.beginPath();x.moveTo(A.x,A.y);x.lineTo(B.x,B.y);x.stroke();}
  else if(d.type==="text"){const t=String(d.text||"");x.font="12px Vazirmatn,Tahoma,sans-serif";const w=(x.measureText(t).width||t.length*7)+10;x.globalAlpha=.85;x.fillStyle=C.s2;x.fillRect(A.x,A.y-10,w,20);x.globalAlpha=1;x.strokeRect(A.x,A.y-10,w,20);x.fillStyle=C.tx;x.fillText(t,A.x+5,A.y+1);x.font="11px Vazirmatn,Tahoma,sans-serif";}
  else if(d.type==="measure"){const up=d.b.p>=d.a.p,c=up?C.up:C.dn;x.fillStyle=c;x.strokeStyle=c;x.globalAlpha=.14;x.fillRect(Math.min(A.x,B.x),Math.min(A.y,B.y),Math.abs(B.x-A.x),Math.abs(B.y-A.y));x.globalAlpha=1;
   x.beginPath();x.moveTo(A.x,A.y);x.lineTo(B.x,B.y);x.stroke();const m=measureOf(ch,d),t1=`${m.dp>=0?"+":""}${NF(m.dp)} (${PCT(m.pct)})`,t2=`${FA(Math.round(m.bars))} کندل${m.days!=null?" · "+FA(Math.round(m.days))+" روز":""}`;
   x.font="11px Vazirmatn,Tahoma,sans-serif";const w=Math.max(x.measureText(t1).width||90,x.measureText(t2).width||90)+12,bx=Math.min(PW-w-2,Math.max(2,(A.x+B.x)/2-w/2)),by=Math.max(2,Math.min(priceH-36,Math.min(A.y,B.y)-38));
   x.fillStyle=C.s2;x.globalAlpha=.92;x.fillRect(bx,by,w,34);x.globalAlpha=1;x.fillStyle=c;x.fillText(t1,bx+6,by+10);x.fillStyle=C.tx;x.fillText(t2,bx+6,by+25);}
  x.setLineDash([]);x.lineWidth=1;};
 (ch.drawings||[]).forEach(d=>one(d,false));if(ch.measure)one(Object.assign({type:"measure"},ch.measure),false);if(ch.drawTmp)one(ch.drawTmp,true);}
function measureOf(ch,d){const ia=ptIdx(ch,d.a),ib=ptIdx(ch,d.b),ta=d.a.t!=null?d.a.t:idxT(ch,ia),tb=d.b.t!=null?d.b.t:idxT(ch,ib);
 return {dp:d.b.p-d.a.p,pct:(d.b.p/d.a.p-1)*100,bars:ib-ia,days:ta!=null&&tb!=null&&isFinite(ta)&&isFinite(tb)?(tb-ta)/864e5:null};}
function segDist(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,L=dx*dx+dy*dy;let t=L?((px-ax)*dx+(py-ay)*dy)/L:0;t=Math.max(0,Math.min(1,t));return Math.hypot(px-(ax+t*dx),py-(ay+t*dy));}
function hitDrawing(ch,p){const g=ch.geo;if(!g||!ch.drawings)return -1;const P=pt=>({x:g.X(ptIdx(ch,pt)),y:g.Y(pt.p)});let best=-1,bd=14;
 ch.drawings.forEach((d,j)=>{const A=P(d.a),B=d.b?P(d.b):A;let dist=Infinity;
  if(d.type==="hline")dist=Math.abs(p.y-A.y);else if(d.type==="text")dist=(p.x>=A.x-4&&p.x<=A.x+140&&Math.abs(p.y-A.y)<14)?0:Math.hypot(p.x-A.x,p.y-A.y);
  else if(d.type==="rect"||d.type==="fib"){const x0=Math.min(A.x,B.x),x1=d.type==="fib"?g.PW:Math.max(A.x,B.x),y0=Math.min(A.y,B.y),y1=Math.max(A.y,B.y);dist=(p.x>=x0-6&&p.x<=x1+6&&p.y>=y0-6&&p.y<=y1+6)?Math.min(Math.abs(p.y-y0),Math.abs(p.y-y1),Math.abs(p.x-x0),d.type==="fib"?99:Math.abs(p.x-x1),d.type==="fib"?FIB.reduce((m,l)=>Math.min(m,Math.abs(p.y-g.Y(d.b.p+(d.a.p-d.b.p)*l))),99):99):Infinity;}
  else if(d.type==="ray"){const dx=B.x-A.x,dy=B.y-A.y,t=dx>=0?(g.PW-A.x)/(dx||1e-9):(0-A.x)/(dx||-1e-9),f=Math.max(1,t);dist=segDist(p.x,p.y,A.x,A.y,A.x+dx*f,A.y+dy*f);}
  else dist=segDist(p.x,p.y,A.x,A.y,B.x,B.y);
  if(dist<bd){bd=dist;best=j;}});return best;}

function lvTable(){const lv=CH.lv,last=CH.k.length?CH.k[CH.k.length-1].c:null,p=CH.pl;if(!last)return"";
 const kindL={pivot:"پیوت",low:"کف دوره",high:"سقف دوره",atr:"برآورد ATR"};
 const row=(t,c,l)=>`<tr><td class="${c}">${t}</td><td><b>${NF(l.p)}</b></td><td class="${CLS(l.p-last)}">${PCT((l.p/last-1)*100)}</td><td>${l.n?FA(l.n)+" برخورد":"—"}</td><td><small>${kindL[l.kind]||""}</small></td></tr>`;
 const res=lv.res.slice().reverse().map((l,j,a)=>row("مقاومت "+FA(a.length-j),"r",l)).join(""),sup=lv.sup.map((l,j)=>row("حمایت "+FA(j+1),"s",l)).join("");
 const pr=p?`<tr><td colspan="5"><b>${p.neutral?"موتور سیگنال: خنثی؛ سطوح پیشنهادی از حمایت/مقاومت":"برنامه معامله ("+p.src+")"}</b></td></tr>
  <tr><td>ورود</td><td><b>${NF(p.entry)}</b></td><td></td><td colspan="2"><small>${p.side==="short"?"فروش (شورت)":"خرید (لانگ)"}</small></td></tr>
  <tr><td class="r">حد ضرر</td><td><b>${NF(p.sl)}</b></td><td class="${CLS(p.sl-p.entry)}">${PCT((p.sl/p.entry-1)*100)}</td><td colspan="2"><small>${p.src==="محاسبه از سطوح"?"حمایت نزدیک − ۰٫۳ ATR":""}</small></td></tr>
  <tr><td class="s">تارگت ۱</td><td><b>${NF(p.tp1)}</b></td><td class="${CLS(p.tp1-p.entry)}">${PCT((p.tp1/p.entry-1)*100)}</td><td colspan="2"><small>ریسک به ریوارد ۱:${FA((Math.abs(p.tp1-p.entry)/(Math.abs(p.entry-p.sl)||1)).toFixed(1))}</small></td></tr>
  <tr><td class="s">تارگت ۲</td><td><b>${NF(p.tp2)}</b></td><td class="${CLS(p.tp2-p.entry)}">${PCT((p.tp2/p.entry-1)*100)}</td><td colspan="2"></td></tr>`:"";
 return `<table><thead><tr><th>سطح</th><th>قیمت</th><th>فاصله</th><th>اعتبار</th><th>نوع</th></tr></thead><tbody>${res}<tr><td>قیمت فعلی</td><td><b>${NF(last)}</b></td><td colspan="3"><small>ATR ۱۴: ${NF(lv.atr)}</small></td></tr>${sup}${pr}</tbody></table>`;}
function paintMeta(){const h=byId("mxChHead");if(h){const k=CH.k,l=k.length?k[k.length-1]:null,f=k.length?k[0]:null;
  h.innerHTML=`<b>${ESC(baseOf(CH.sym))}/USDT</b> · ${TFL[CH.tf]} ${l?`· <b class="${CLS(l.c-f.o)}">${NF(l.c)}</b>`:""} <span class="bdg ${CH.err?"stale":CH.src?"live":"baked"}">${CH.loading?"در حال دریافت…":CH.err?"خطا · "+ESC(CH.err.slice(0,60)):CH.src?"منبع: "+CH.src:"—"}</span>`;}
 const t=byId("mxLvt");if(t)t.innerHTML=CH.k.length?lvTable():`<p class="mut">${CH.loading?"در حال دریافت…":"سطحی محاسبه نشده است."}</p>`;}
function compute(){const k=CH.k;if(!k.length){CH.lv={sup:[],res:[]};CH.pl=null;return;}const c=k.map(x=>x.c);CH.e21=ema(c,21);CH.e50=ema(c,50);CH.lv=levels(k);CH.pl=plan(k,CH.lv,CH.sym);}
async function loadChart(keepView){const id=++CH.req;CH.loading=true;CH.err="";paintMeta();if(!CH.k.length)sched();
 try{const atRight=CH.k.length&&CH.v.e>=CH.k.length-1;const r=await klines(CH.sym,CH.tf,300);if(id!==CH.req)return;const oldN=CH.k.length;CH.k=r.k;CH.src=r.src;CH.at=Date.now();CH.lastPx=null;compute();
  if(!keepView||!oldN)resetView();else if(atRight){const d=CH.k.length-oldN;CH.v={s:CH.v.s+d,e:CH.v.e+d};}}
 catch(e){if(id!==CH.req)return;CH.err=e.message||"خطا";CH.errAt=Date.now();if(!keepView){CH.k=[];compute();}}
 finally{if(id===CH.req){CH.loading=false;paintMeta();sched();}}}
function setChart(sym,tf){sym=normSym(sym);tf=TFS.includes(tf)?tf:CH.tf;const changed=sym!==CH.sym||tf!==CH.tf;CH.sym=sym;CH.tf=tf;
 const t=TT();if(t){const tfOK=["1m","5m","15m","1h","4h","1d"].includes(tf);if(t.sym!==sym||(tfOK&&t.tf!==tf)){t.sym=sym;if(tfOK)t.tf=tf;CH.seenT=t.sym+"|"+t.tf;
  const rr=fnx("render");if(rr&&tabNow()==="trade"){CH.k=changed?[]:CH.k;if(changed){CH.err="";}rr();if(!byId("mxChart"))loadChart(false);return;}}CH.seenT=t.sym+"|"+t.tf;}
 if(changed){CH.k=[];}const inp=byId("mxSym");if(inp&&D.activeElement!==inp)inp.value=CH.sym;
 D.querySelectorAll("[data-mx-tf]").forEach(b=>b.classList.toggle("on",b.dataset.mxTf===CH.tf));loadChart(!changed);}
function chartHTML(){return `<section class="card mx-full mx-chart${CH.fs?" mx-fs":""}" id="mxChart" data-hook><h3>نمودار تعاملی <small id="mxChHead"></small></h3>
 <div class="mx-ctl"><div class="bar"><input id="mxSym" list="mxSymList" value="${ESC(CH.sym)}" placeholder="نماد (مثلاً SOL یا ETHUSDT)" aria-label="نماد ارز" autocomplete="off" spellcheck="false"><datalist id="mxSymList"></datalist><button id="mxSymGo" type="button">برو</button></div>
 <div class="tfs" role="group" aria-label="تایم‌فریم">${TFS.map(t=>`<button type="button" class="tf ${t===CH.tf?"on":""}" data-mx-tf="${t}">${FA(t)}</button>`).join("")}</div>
 <div class="mx-tools"><button type="button" id="mxReset" title="بازنشانی بزرگ‌نمایی">↺ بازنشانی</button><button type="button" id="mxFs" aria-pressed="${CH.fs}" title="تمام‌صفحه">${CH.fs?"✕ خروج":"⛶ تمام‌صفحه"}</button></div></div>
 <div class="mx-cvbox"><canvas id="mxCv" class="mx-cv" tabindex="0" aria-label="نمودار شمعی؛ چرخ ماوس یا دو انگشت برای بزرگ‌نمایی، کشیدن برای جابه‌جایی، کلیدهای + − ← →"></canvas></div>
 <div class="mx-legend"><span><i style="background:#3b82f6"></i>EMA21</span><span><i style="background:#f59e0b"></i>EMA50</span><span><i style="background:var(--up)"></i>حمایت</span><span><i style="background:var(--dn)"></i>مقاومت</span><span><i style="background:var(--acc)"></i>ورود</span><span><i style="background:#ef4444"></i>حد ضرر</span><span><i style="background:#10b981"></i>تارگت</span><span class="mx-hint">چرخ ماوس/دو انگشت: زوم · کشیدن: جابه‌جایی · دوبار کلیک: بازنشانی</span></div>
 <div class="mx-lvt" id="mxLvt"></div></section>`;}
function bindCanvas(cv,ch){ch=ch||CH;if(!cv||cv._mx)return;cv._mx=1;const P=new Map();let pan=null,pinch=null,moved=false,dr=null;
 const pos=e=>{const r=cv.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};};
 /* drawing tools (RChart only): ch.drawMode = trend|ray|hline|rect|fib|text|measure|erase */
 const toData=p=>{const g=ch.geo;if(!g)return null;const i=g.s+Math.max(0,Math.min(g.PW,p.x))/g.cw-0.5,pr=g.Pof(Math.max(0,Math.min(g.priceH,p.y)));const t=idxT(ch,i);return {i,t:t==null?null:t,p:pr};};
 const TWO={trend:1,ray:1,rect:1,fib:1,measure:1};
 const finish=()=>{const d=ch.drawTmp;ch.drawTmp=null;dr=null;if(!d)return;const g=ch.geo;if(d.type!=="measure"&&g&&d.b&&Math.hypot(g.X(ptIdx(ch,d.a))-g.X(ptIdx(ch,d.b)),g.Y(d.a.p)-g.Y(d.b.p))<4){sched(ch);return;}
  if(d.type==="measure"){ch.measure={a:d.a,b:d.b};}else{(ch.drawings=ch.drawings||[]).push(Object.assign({id:"d"+Date.now().toString(36)+Math.random().toString(36).slice(2,5)},d));if(ch.onDraw)ch.onDraw(ch.drawings.slice());}
  if(!ch.drawSticky&&ch.setMode)ch.setMode(null);sched(ch);};
 const drawDown=(p,e)=>{const m=ch.drawMode,q=toData(p);if(!q)return;if(m==="erase"){const j=hitDrawing(ch,p);if(j>=0){ch.drawings.splice(j,1);if(ch.onDraw)ch.onDraw(ch.drawings.slice());}else if(ch.measure){ch.measure=null;}sched(ch);return;}
  if(m==="hline"){(ch.drawings=ch.drawings||[]).push({id:"d"+Date.now().toString(36),type:"hline",a:q});if(ch.onDraw)ch.onDraw(ch.drawings.slice());if(!ch.drawSticky&&ch.setMode)ch.setMode(null);sched(ch);return;}
  if(m==="text"){const ask=ch.askText||(W.prompt&&((m0,d0)=>W.prompt(m0,d0)));let t=null;try{t=ask?ask("متن یادداشت:",""):null;}catch(_){t=null;}if(t&&String(t).trim()){(ch.drawings=ch.drawings||[]).push({id:"d"+Date.now().toString(36),type:"text",a:q,text:String(t).trim().slice(0,80)});if(ch.onDraw)ch.onDraw(ch.drawings.slice());}if(!ch.drawSticky&&ch.setMode)ch.setMode(null);sched(ch);return;}
  if(TWO[m]){if(ch.drawTmp&&dr==="wait"){ch.drawTmp.b=q;dr="second";}else{ch.drawTmp={type:m,a:q,b:q};dr="first";if(m==="measure")ch.measure=null;}dr+="";ch._dp=p;sched(ch);}};
 const drawMove=p=>{if(ch.drawTmp){const q=toData(p);if(q)ch.drawTmp.b=q;}ch.hover=p;sched(ch);};
 const drawUp=p=>{if(!ch.drawTmp){return;}const far=ch._dp&&Math.hypot(p.x-ch._dp.x,p.y-ch._dp.y)>8;if(dr==="first"&&!far){dr="wait";sched(ch);return;}const q=toData(p);if(q)ch.drawTmp.b=q;finish();};
 cv.addEventListener("keydown",safe(e=>{if(e.key==="Escape"&&(ch.drawTmp||ch.drawMode)){ch.drawTmp=null;dr=null;if(ch.setMode)ch.setMode(null);sched(ch);e.stopPropagation();}}));
 const dist=()=>{const a=[...P.values()];return Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)||1;};
 const xr=()=>ch.padRight!=null?Math.max(0,ch.padRight-3):0;
 cv.addEventListener("pointerdown",safe(e=>{const p=pos(e);if(ch.drawMode&&(e.button==null||e.button===0)){e.preventDefault&&e.preventDefault();try{cv.setPointerCapture(e.pointerId);}catch(_){}drawDown(p,e);return;}P.set(e.pointerId,p);moved=false;try{cv.setPointerCapture(e.pointerId);}catch(_){}
  if(P.size===1){pan={x:p.x,s:ch.v.s,e:ch.v.e};}else if(P.size===2){pan=null;const a=[...P.values()];pinch={d:dist(),s:ch.v.s,e:ch.v.e,mx:(a[0].x+a[1].x)/2};}}));
 cv.addEventListener("pointermove",safe(e=>{const p=pos(e);if(ch.drawMode){drawMove(p);return;}if(P.has(e.pointerId))P.set(e.pointerId,p);const g=ch.geo;
  if(pinch&&P.size>=2&&g){const w=pinch.e-pinch.s,f=pinch.d/dist(),nw=Math.max(10,Math.min(w*f,ch.k.length+40+xr())),fr=Math.max(0,Math.min(1,pinch.mx/g.PW)),a=pinch.s+fr*w;ch.v={s:a-fr*nw,e:a-fr*nw+nw};clampView(ch);moved=true;sched(ch);return;}
  if(pan&&P.size===1&&g){const dx=p.x-pan.x;if(Math.abs(dx)>3)moved=true;const sh=dx/g.cw;ch.v={s:pan.s-sh,e:pan.e-sh};clampView(ch);if(e.pointerType==="mouse")ch.hover=p;sched(ch);return;}
  if(e.pointerType==="mouse"||P.size===0){ch.hover=p;sched(ch);}}));
 const up=safe(e=>{const p=pos(e);if(ch.drawMode){drawUp(p);P.delete(e.pointerId);return;}P.delete(e.pointerId);if(P.size<2)pinch=null;if(!P.size){if(!moved&&e.pointerType!=="mouse"){ch.hover=p;sched(ch);}pan=null;}});
 cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",e=>{P.delete(e.pointerId);pinch=null;pan=null;});
 cv.addEventListener("pointerleave",e=>{if(e.pointerType==="mouse"&&!P.size){ch.hover=null;sched(ch);}});
 cv.addEventListener("wheel",safe(e=>{e.preventDefault();const p=pos(e);zoomAt(p.x,e.deltaY>0?1.15:1/1.15,ch);ch.hover=p;sched(ch);}),{passive:false});
 cv.addEventListener("dblclick",safe(()=>{resetView(ch);sched(ch);}));
 cv.addEventListener("keydown",safe(e=>{const g=ch.geo;if(!g)return;const w=ch.v.e-ch.v.s,st=Math.max(1,w*0.1);
  if(e.key==="+"||e.key==="="){zoomAt(g.PW/2,1/1.2,ch);}else if(e.key==="-"||e.key==="_"){zoomAt(g.PW/2,1.2,ch);}else if(e.key==="ArrowLeft"){ch.v={s:ch.v.s-st,e:ch.v.e-st};clampView(ch);}else if(e.key==="ArrowRight"){ch.v={s:ch.v.s+st,e:ch.v.e+st};clampView(ch);}else if(e.key==="0"||e.key==="Home"){resetView(ch);}else return;e.preventDefault();sched(ch);}));}
function toggleFs(on){CH.fs=on==null?!CH.fs:!!on;const sec=byId("mxChart");if(sec){sec.classList.toggle("mx-fs",CH.fs);const b=byId("mxFs");if(b){b.textContent=CH.fs?"✕ خروج":"⛶ تمام‌صفحه";b.setAttribute("aria-pressed",String(CH.fs));}}D.body.classList.toggle("mx-noscroll",CH.fs);setTimeout(sched,30);}
function fillSymList(){const dl=byId("mxSymList");if(!dl||dl.childElementCount||!TK.list.length)return;dl.innerHTML=TK.list.filter(x=>!excluded(x.base)).sort((a,b)=>b.qv-a.qv).slice(0,500).map(x=>`<option value="${x.sym}">`).join("");}
function mountChart(el){const cvOld=el.querySelector("#cvMain");
 /* hide the old main chart, its legend and its own symbol/timeframe bar (the sub-panels RSI/MACD/StochRSI stay) */
 [...el.children].forEach(c=>{if(c.hasAttribute("data-hook"))return;if(c.id==="cvMain"||(c.classList.contains("legend")&&/EMA9|بولینگر/.test(c.textContent))||(c.classList.contains("bar")&&c.querySelector("#symQ"))||(c.classList.contains("tfs")&&c.querySelector("[data-tf]")))c.style.display="none";});
 const t=TT();if(t){const key=t.sym+"|"+t.tf;if(key!==CH.seenT){const sym=normSym(t.sym),tf=TFS.includes(t.tf)?t.tf:(CH.seenT?CH.tf:"5m");if(sym!==CH.sym||(TFS.includes(t.tf)&&tf!==CH.tf)){CH.sym=sym;CH.tf=tf;CH.k=[];}CH.seenT=key;}}
 let sec=el.querySelector("#mxChart");if(!sec){const h=D.createElement("div");h.innerHTML=chartHTML();sec=h.firstElementChild;const anchor=cvOld||el.querySelector("#trHead");if(anchor&&anchor.parentNode===el)el.insertBefore(sec,anchor.id==="trHead"?anchor.nextSibling:anchor);else el.insertBefore(sec,el.firstChild);}
 bindCanvas(byId("mxCv"));fillSymList();paintMeta();
 if(!CH.k.length||Date.now()-CH.at>Math.min(TF[CH.tf].ms,300000))loadChart(!!CH.k.length);else sched();}
/* live: last candle follows the page's price feed; candles roll over by re-fetching */
function liveTick(){if(tabNow()!=="trade"||!byId("mxCv")||CH.loading)return;if(!CH.k.length){if(CH.err&&Date.now()-(CH.errAt||0)>20000)loadChart(false);return;}const S=ST(),p=S.px&&S.px[CH.sym];const l=CH.k[CH.k.length-1];
 if(Date.now()>=l.t+TF[CH.tf].ms&&Date.now()-CH.at>15000){loadChart(true);return;}
 if(p&&isFinite(p)&&p!==CH.lastPx){CH.lastPx=p;l.c=p;l.h=Math.max(l.h,p);l.l=Math.min(l.l,p);const c=CH.k.map(x=>x.c);CH.e21=ema(c,21);CH.e50=ema(c,50);sched();}}

/* =====================================================================
   2) 50-COIN SCANNER
   ===================================================================== */
const SC={rows:[],busy:false,done:0,total:0,src:"",ksrc:"",at:0,err:"",sort:{k:"score",dir:-1},gen:0,ctl:null};
function metrics(k,r){const c=k.map(x=>x.c),n=c.length,last=c[n-1],R=rsi(c,14),e21=ema(c,21),e50=ema(c,50),lv=levels(k);
 const trend=last>e21[n-1]&&e21[n-1]>e50[n-1]?1:last<e21[n-1]&&e21[n-1]<e50[n-1]?-1:0;const slope=n>5?(e21[n-1]/e21[n-6]-1)*100:0;
 const sup=lv.sup[0]?lv.sup[0].p:null,res=lv.res[0]?lv.res[0].p:null,dSup=sup?(last-sup)/last*100:null,dRes=res?(res-last)/last*100:null;
 const v=k.map(x=>x.v||0),v5=v.slice(-5).reduce((a,b)=>a+b,0)/5,v20=v.slice(-25,-5).reduce((a,b)=>a+b,0)/Math.max(1,v.slice(-25,-5).length),vr=v20?v5/v20:1;
 let s=50;s+=trend*15;s+=slope>0.3?5:slope<-0.3?-5:0;
 if(R!=null){if(R>=50&&R<=68)s+=10;else if(R>75)s-=12;else if(R<28)s+=6;else if(R<42)s-=6;}
 if(dRes!=null&&dSup!=null){if(dRes>3&&dSup<3)s+=10;else if(dRes<1)s-=8;if(dSup<1&&trend>=0)s+=4;}
 const ch=r.ch;if(ch!=null){if(ch>25)s-=12;else if(ch>2&&ch<=15)s+=5;else if(ch<-10)s-=5;}
 if(vr>1.5&&trend>0)s+=5;if(vr>1.5&&trend<0)s-=5;
 s=Math.max(0,Math.min(100,Math.round(s)));
 return {last,rsi:R,trend,dSup,dRes,score:s,sig:s>=65?"buy":s<=35?"sell":"wait",vr,spark:c.slice(-24)};}
const TRL={"1":["صعودی","up"],"-1":["نزولی","dn"],"0":["خنثی",""]},SIGL={buy:"خرید",sell:"فروش",wait:"صبر"};
function rowHTML(r){const b=ESC(r.base);
 if(r.st==="ok"){const tr=TRL[String(r.trend)];const sc=r.score,col=sc>=65?"var(--up)":sc<=35?"var(--dn)":"var(--warn)";
  return `<tr data-mx-row="${r.sym}" data-mx-sym="${r.sym}" tabindex="0"><td><b>${b}</b></td><td>${NF(r.last)}</td><td class="${CLS(r.ch)}">${PCT(r.ch,1)}</td><td class="${r.rsi>70?"dn":r.rsi<30?"up":""}">${r.rsi!=null?FA(r.rsi.toFixed(0)):"—"}</td><td class="${tr[1]}">${tr[0]}</td><td><small class="up">${r.dSup!=null?"ح −"+FA(r.dSup.toFixed(1))+"٪":"—"}</small> · <small class="dn">${r.dRes!=null?"م +"+FA(r.dRes.toFixed(1))+"٪":"—"}</small></td><td><b>${FA(sc)}</b><span class="mx-bar"><i style="width:${sc}%;background:${col}"></i></span></td><td><span class="mx-sig ${r.sig}">${SIGL[r.sig]}</span></td></tr>`;}
 if(r.st==="err")return `<tr class="err" data-mx-row="${r.sym}"><td><b>${b}</b></td><td>${NF(r.last)}</td><td class="${CLS(r.ch)}">${PCT(r.ch,1)}</td><td colspan="4"><small title="${ESC(r.err)}">خطا: ${ESC(String(r.err||"").slice(0,48))}</small></td><td><button type="button" class="mx-retry" data-mx-retry="${r.sym}">↻ تلاش دوباره</button></td></tr>`;
 return `<tr data-mx-row="${r.sym}"><td><b>${b}</b></td><td>${NF(r.last)}</td><td class="${CLS(r.ch)}">${PCT(r.ch,1)}</td><td colspan="5"><small class="mut">${r.st==="load"?"در حال دریافت کندل…":"در صف"}</small></td></tr>`;}
function sorted(){const {k,dir}=SC.sort;const val=r=>r.st!=="ok"&&(k==="score"||k==="rsi")?-Infinity:(r[k]!=null?r[k]:-Infinity);return SC.rows.slice().sort((a,b)=>{const x=val(a),y=val(b);if(x===y)return b.qv-a.qv;if(x===-Infinity)return 1;if(y===-Infinity)return -1;return (x-y)*dir;});}
function scanBodyHTML(){if(!SC.rows.length)return `<tr><td colspan="8" class="mut">${SC.busy?"در حال دریافت تیکرها…":SC.err?"تیکرها دریافت نشد: "+ESC(SC.err.slice(0,140)):"برای شروع «اسکن» را بزن."}</td></tr>`;return sorted().map(rowHTML).join("");}
function progHTML(){const pct=SC.total?Math.round(SC.done/SC.total*100):0,ok=SC.rows.filter(r=>r.st==="ok").length,er=SC.rows.filter(r=>r.st==="err").length;
 return `<div class="mx-prog"><div class="pbar" role="progressbar" aria-valuemin="0" aria-valuemax="${SC.total||50}" aria-valuenow="${SC.done}"><i style="width:${pct}%;background:var(--acc)"></i></div><small><b>${FA(SC.done)}/${FA(SC.total||50)}</b>${er?` · <span class="dn">${FA(er)} خطا</span>`:""}${ok?` · ${FA(ok)} تحلیل‌شده`:""}</small></div>`;}
function scanInner(){const th=(k,t)=>k?`<th data-mx-sort="${k}" class="${SC.sort.k===k?"on":""}" title="مرتب‌سازی">${t}${SC.sort.k===k?(SC.sort.dir<0?" ▾":" ▴"):""}</th>`:`<th>${t}</th>`;
 return `<div class="acts"><button type="button" id="mxScanGo">${SC.busy?"■ توقف":"↻ اسکن دوباره"}</button><small id="mxScanMeta" class="mut">${SC.at?"آخرین اسکن "+(fnx("ago")?W.ago(SC.at):""):""}${SC.src?" · تیکر: "+SC.src:""}${SC.ksrc?" · کندل: "+SC.ksrc:""}</small></div>
 <div id="mxScanProg">${progHTML()}</div>
 <table class="mx-scan"><thead><tr>${th(null,"نماد")}${th("last","قیمت")}${th("ch","۲۴س٪")}${th("rsi","RSI")}${th(null,"روند EMA")}${th("dSup","فاصله تا حمایت/مقاومت")}${th("score","امتیاز")}${th(null,"سیگنال")}</tr></thead><tbody id="mxScanBody">${scanBodyHTML()}</tbody></table>
 <small class="mut">۵۰ جفت USDT پرحجم (بدون استیبل‌کوین و توکن اهرمی) · کندل ۱ ساعته × ۱۰۰ · امتیاز: روند EMA21/50، RSI، فضا تا مقاومت، فیلتر ضد پامپ، حجم. روی ردیف بزن تا در نمودار باز شود. آموزشی است، توصیه سرمایه‌گذاری نیست.</small>`;}
function paintScan(){const sec=byId("mxScan");if(!sec)return;const box=sec.querySelector(".mx-scanbox");if(box)box.innerHTML=scanInner();}
function paintRow(r){const tr=D.querySelector(`#mxScanBody tr[data-mx-row="${r.sym}"]`);if(!tr){paintScan();return;}const h=D.createElement("tbody");h.innerHTML=rowHTML(r);const n=h.firstElementChild;if(n)tr.replaceWith(n);}
function paintProg(){const p=byId("mxScanProg");if(p)p.innerHTML=progHTML();const m=byId("mxScanMeta");if(m&&SC.ksrc&&!m.textContent.includes(SC.ksrc))m.textContent+=" · کندل: "+SC.ksrc;}
async function scanOne(r,gen){if(gen!==SC.gen)return;r.st="load";r.err="";paintRow(r);const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),8000),outer=SC.ctl,onA=()=>ac.abort();if(outer)outer.signal.addEventListener("abort",onA);
 try{const {k,src}=await klines(r.sym,"1h",100,ac.signal);if(gen!==SC.gen)return;Object.assign(r,metrics(k,r));r.st="ok";SC.ksrc=src;}
 catch(e){if(gen!==SC.gen)return;r.st="err";r.err=ac.signal.aborted&&!(outer&&outer.signal.aborted)?"زمان تمام شد (۸ ثانیه)":(e.message||"خطا");}
 finally{clearTimeout(tm);if(outer)outer.signal.removeEventListener("abort",onA);}
 if(gen!==SC.gen)return;paintRow(r);}
async function pool(items,n,fn){let i=0;const run=async()=>{while(i<items.length){const j=i++;try{await fn(items[j],j);}catch(e){log(e);}}};await Promise.all(Array.from({length:Math.min(n,items.length)},run));}
async function runScan(){if(SC.busy){stopScan();return;}const gen=++SC.gen;SC.busy=true;SC.err="";SC.ctl=new AbortController();SC.done=0;SC.total=50;paintScan();
 try{const t=await tickers(true);if(gen!==SC.gen)return;SC.src=t.src;fillSymList();
  const top=t.list.filter(x=>!excluded(x.base)&&x.qv>0&&x.last>0).sort((a,b)=>b.qv-a.qv).slice(0,50);
  SC.rows=top.map(x=>({sym:x.sym,base:x.base,last:x.last,ch:x.ch,qv:x.qv,st:"wait"}));SC.total=SC.rows.length;paintScan();
  await pool(SC.rows,5,async r=>{await scanOne(r,gen);if(gen===SC.gen){SC.done++;paintProg();}});
  if(gen!==SC.gen)return;SC.at=Date.now();}
 catch(e){if(gen===SC.gen)SC.err=e.message||"خطا";}
 finally{if(gen===SC.gen){SC.busy=false;SC.ctl=null;paintScan();}}}
function stopScan(){SC.gen++;if(SC.ctl)SC.ctl.abort();SC.ctl=null;SC.busy=false;SC.rows.forEach(r=>{if(r.st==="load"||r.st==="wait"){r.st="err";r.err="متوقف شد";}});paintScan();}
async function retryOne(sym){const r=SC.rows.find(x=>x.sym===sym);if(!r)return;const gen=SC.gen;await scanOne(r,gen);paintProg();}
function mountScan(el){let sec=[...el.querySelectorAll("section.card")].find(s=>{const h=s.querySelector("h3");return h&&/اسکنر\s*۵۰/.test(h.textContent);});
 if(sec&&sec.id!=="mxScan"){sec.id="mxScan";sec.setAttribute("data-keep","");sec.classList.add("mx-full");sec.innerHTML=`<h3>اسکنر ۵۰ ارز برتر <small>(۱ ساعته)</small></h3><div class="mx-scanbox"></div>`;}
 if(!sec){const h=D.createElement("div");h.innerHTML=`<section class="card mx-full" id="mxScan" data-hook><h3>اسکنر ۵۰ ارز برتر <small>(۱ ساعته)</small></h3><div class="mx-scanbox"></div></section>`;sec=h.firstElementChild;const ch=byId("mxChart");(ch&&ch.parentNode===el)?el.insertBefore(sec,ch.nextSibling):el.appendChild(sec);}
 paintScan();if(!SC.busy&&(!SC.at||Date.now()-SC.at>15*60000)&&!SC.rows.length)runScan();}

/* =====================================================================
   3) HEATMAP (trade tab)
   ===================================================================== */
function heatOwn(){const top=TK.list.filter(x=>!excluded(x.base)&&x.qv>0).sort((a,b)=>b.qv-a.qv).slice(0,30);
 if(!top.length)return `<p class="mut">${TK.err?"تیکرها دریافت نشد؛ دوباره تلاش می‌شود.":"در حال دریافت…"}</p>`;
 return `<div class="heat">${top.map(c=>{const v=c.ch||0,a=Math.min(Math.abs(v)/10,1);return `<div data-mx-sym="${c.sym}" role="button" tabindex="0" title="${ESC(c.base)}: ${NF(c.last)} $" style="background:${v>=0?`rgba(34,197,94,${(.15+a*.7).toFixed(2)})`:`rgba(239,68,68,${(.15+a*.7).toFixed(2)})`}"><b>${ESC(c.base)}</b><small>${PCT(v,1)}</small></div>`;}).join("")}</div><small class="mut">۳۰ جفت USDT پرحجم · رنگ بر اساس تغییر ۲۴ ساعته · منبع: ${ESC(TK.src||"—")} · روی هر خانه بزن تا نمودارش باز شود</small>`;}
function paintHeat(){const box=byId("mxHeat");if(!box)return;const S=ST();
 if(fnx("renderHeatmap")&&S.mk&&S.mk.length>=10){try{W.renderHeatmap(box);const s=box.querySelector("section.card");if(s)s.classList.add("mx-full","mx-heat");return;}catch(e){log(e);}}
 box.innerHTML=CARD("نقشه حرارتی ۳۰ ارز",heatOwn(),"mx-full mx-heat");}
function mountHeat(el){let box=el.querySelector("#mxHeat");if(!box){box=D.createElement("div");box.id="mxHeat";box.className="mx-full";box.setAttribute("data-hook","");const sc=byId("mxScan");if(sc&&sc.parentNode===el)el.insertBefore(box,sc.nextSibling);else el.appendChild(box);}
 paintHeat();tickers(false).then(()=>{paintHeat();fillSymList();},()=>paintHeat());}

/* =====================================================================
   4) HOLD TAB — top blockchain technologies
   ===================================================================== */
const MAT={1:"بالغ",2:"در حال رشد",3:"نوظهور"};
const TECH=[
 {t:"رول‌آپ‌های دانش‌صفر",e:"ZK Rollups",m:2,s:"مقیاس‌پذیری اتریوم با اثبات رمزنگاری درستی تراکنش‌ها؛ برداشت سریع بدون دوره چالش.",p:[["zkSync","ZK","zkEVM سازگار با اتریوم و حساب هوشمند بومی"],["Starknet","STRK","زبان Cairo و اثبات STARK بدون راه‌اندازی مورد اعتماد"],["Scroll",null,"zkEVM هم‌ارز بایت‌کد؛ انتقال قرارداد بدون تغییر"],["Polygon zkEVM","POL","اثبات zk و لایه تجمیع AggLayer برای اکوسیستم پالیگان"]]},
 {t:"رول‌آپ‌های خوش‌بینانه",e:"Optimistic Rollups",m:1,s:"کارمزد پایین با فرض درستی تراکنش و اثبات تقلب؛ بیشترین سهم TVL لایه ۲.",p:[["Arbitrum","ARB","بزرگ‌ترین لایه ۲ از نظر TVL و Stylus برای قرارداد Rust/C++"],["Optimism","OP","OP Stack متن‌باز و ایده سوپرچین"],["Base",null,"لایه ۲ کوین‌بیس روی OP Stack؛ ورود کاربران خرد"]]},
 {t:"دسترس‌پذیری داده ماژولار",e:"Modular DA",m:2,s:"جدا کردن انتشار داده از اجرا؛ کاهش چشمگیر هزینه رول‌آپ‌ها.",p:[["Celestia","TIA","نخستین شبکه DA با نمونه‌برداری داده (DAS)"],["EigenDA","EIGEN","DA با امنیت اتر ری‌استیک‌شده و توان بالا"],["Avail",null,"DA با تعهد KZG و یکپارچه‌سازی رول‌آپ‌ها"]]},
 {t:"ری‌استیکینگ",e:"Restaking",m:2,s:"استفاده دوباره از امنیت دارایی استیک‌شده برای سرویس‌های دیگر (اوراکل، پل، DA).",p:[["EigenLayer","EIGEN","بازار امنیت مشترک (AVS) روی اتریوم"],["Symbiotic",null,"ری‌استیکینگ بدون مجوز با هر نوع وثیقه"]]},
 {t:"اجرای موازی",e:"Parallel Execution",m:2,s:"پردازش هم‌زمان تراکنش‌های مستقل برای توان هزاران تراکنش در ثانیه و کارمزد ناچیز.",p:[["Solana","SOL","Sealevel و کارمزد زیر یک سنت"],["Sui","SUI","مدل شیءمحور Move و نهایی‌شدن زیر ثانیه"],["Aptos","APT","موتور Block-STM برای اجرای خوش‌بینانه موازی"],["Monad",null,"EVM موازی با سازگاری کامل اتریوم"],["Sei","SEI","EVM موازی متمرکز بر معاملات"]]},
 {t:"انتزاع حساب",e:"Account Abstraction · ERC-4337",m:2,s:"کیف پول هوشمند بدون عبارت بازیابی: کارمزد با هر توکن، بازیابی اجتماعی، تراکنش گروهی.",p:[["ERC-4337",null,"استاندارد UserOperation و Bundler بدون تغییر اجماع"],["کیف پول هوشمند",null,"Safe و Smart Wallet با ورود Passkey"],["EIP-7702",null,"قابلیت هوشمند برای حساب‌های معمولی (ارتقای Pectra)"]]},
 {t:"ارتباط بین‌زنجیره‌ای",e:"Interoperability",m:2,s:"انتقال امن دارایی و پیام بین بلاکچین‌ها و کاهش ریسک پل‌ها.",p:[["Cosmos IBC","ATOM","پیام‌رسانی سبک‌کلاینتی بین ده‌ها زنجیره"],["Polkadot XCM","DOT","فرمت پیام بین پاراچین‌ها با امنیت مشترک"],["Chainlink CCIP","LINK","پیام‌رسانی با لایه مستقل مدیریت ریسک"],["LayerZero","ZRO","پیام‌رسانی omnichain و استاندارد OFT"],["Wormhole","W","شبکه نگهبانان بین بیش از ۳۰ زنجیره"]]},
 {t:"اوراکل‌ها",e:"Oracles",m:1,s:"رساندن داده دنیای واقعی (قیمت، رویداد) به قرارداد هوشمند.",p:[["Chainlink","LINK","استاندارد قیمت‌دهی DeFi با ده‌ها میلیارد دلار ارزش تأمین‌شده"],["Pyth","PYTH","قیمت لحظه‌ای مستقیم از صرافی‌ها با مدل pull"]]},
 {t:"استیکینگ نقدشونده",e:"Liquid Staking",m:1,s:"پاداش استیکینگ بدون قفل‌شدن سرمایه؛ توکن قابل استفاده در DeFi.",p:[["Lido","LDO","stETH، بزرگ‌ترین پروتکل استیکینگ اتریوم"],["Rocket Pool","RPL","استیکینگ غیرمتمرکز با نودهای کم‌سرمایه"],["Jito","JTO","استیکینگ سولانا همراه با درآمد MEV"]]},
 {t:"توکنیزه کردن دارایی واقعی",e:"RWA Tokenization",m:2,s:"آوردن اوراق خزانه، اعتبار و دارایی سنتی روی بلاکچین با تسویه ۲۴ ساعته.",p:[["Ondo","ONDO","توکن اوراق خزانه آمریکا (USDY، OUSG)"],["BlackRock BUIDL",null,"صندوق بازار پول توکنیزه بلک‌راک"],["Centrifuge",null,"توکنیزه کردن اعتبار و فاکتور برای DeFi"]]},
 {t:"هوش مصنوعی و پردازش غیرمتمرکز",e:"Decentralized AI / Compute",m:3,s:"بازار باز GPU و مدل‌ها بدون انحصار شرکت‌های بزرگ ابری.",p:[["Bittensor","TAO","زیرشبکه‌های رقابتی برای پاداش مدل‌های یادگیری"],["Render","RENDER","بازار GPU توزیع‌شده برای رندر و AI"],["Akash","AKT","ابر غیرمتمرکز برای اجاره ارزان GPU/CPU"],["ASI / Fetch.ai","FET","اتحاد عامل‌های هوشمند خودمختار"]]},
 {t:"حریم خصوصی",e:"Privacy",m:1,s:"تراکنش محرمانه و حفاظت از داده مالی کاربر روی دفتر کل عمومی.",p:[["Zcash","ZEC","تراکنش محافظت‌شده با zk-SNARK"],["Aztec",null,"لایه ۲ حریم‌خصوصی‌محور با قرارداد محرمانه"],["Monero","XMR","حریم خصوصی پیش‌فرض با امضای حلقه‌ای"]]},
 {t:"زیرساخت فیزیکی غیرمتمرکز",e:"DePIN",m:2,s:"ساخت شبکه‌های واقعی (مخابرات، ذخیره‌سازی، نقشه) با پاداش توکنی.",p:[["Helium","HNT","شبکه بی‌سیم و موبایل جمعی"],["Filecoin","FIL","بازار ذخیره‌سازی با اثبات نگهداری"],["Arweave","AR","ذخیره‌سازی دائمی با یک‌بار پرداخت"],["Hivemapper",null,"نقشه‌برداری جمعی با دوربین خودرو"]]},
 {t:"لایه ۲ بیت‌کوین و استیکینگ BTC",e:"Bitcoin L2 & BTC Staking",m:3,s:"پرداخت سریع، قرارداد هوشمند و بازده برای بیت‌کوین بدون تغییر لایه پایه.",p:[["Lightning",null,"پرداخت آنی و ارزان با کانال پرداخت"],["Stacks","STX","قرارداد هوشمند متصل به بیت‌کوین و sBTC"],["Babylon",null,"استیکینگ بومی BTC برای امنیت زنجیره‌های PoS"]]},
 {t:"اینتنت‌ها و محافظت از MEV",e:"Intents / MEV Protection",m:2,s:"کاربر هدف را اعلام می‌کند و حل‌کننده‌ها بهترین اجرا را می‌یابند؛ بدون ساندویچ و فرانت‌ران.",p:[["CoW Swap","COW","حراج دسته‌ای و تطبیق مستقیم سفارش‌ها"],["UniswapX",null,"معامله اینتنتی با پرکننده‌های رقابتی، بدون گس"],["Flashbots",null,"MEV-Boost و RPC خصوصی ضد فرانت‌ران"]]}];
const TECH_SYMS=["ZK","STRK","POL","ARB","OP","TIA","EIGEN","SOL","SUI","APT","SEI","ATOM","DOT","LINK","ZRO","W","PYTH","LDO","RPL","JTO","ONDO","TAO","RENDER","AKT","FET","ZEC","XMR","HNT","FIL","AR","STX","COW"];
function chipVal(sym){const t=tick(sym)||((ST().tk||{})[sym+"USDT"]?{last:ST().tk[sym+"USDT"].c,ch:ST().tk[sym+"USDT"].ch}:null);if(!t||!isFinite(t.last))return `<small class="mut">—</small>`;return `<small>$${NF(t.last)}</small><small class="${CLS(t.ch)}">${PCT(t.ch,1)}</small>`;}
function techHTML(){return `<div class="mx-full mx-tech" id="mxTech" data-hook><h2 class="sec">برترین فناوری‌های بلاکچین</h2><p class="mut" style="margin:4px 0 12px">هر کارت: مسئله‌ای که حل می‌کند، دستاورد پروژه‌های پیشرو، سطح بلوغ و قیمت زنده توکن‌ها. روی هر نماد بزن تا نمودارش در تب ترید باز شود.</p>
 <div class="mx-tgrid">${TECH.map(c=>`<section class="card"><h3>${c.t}<span class="mx-mat m${c.m}">${MAT[c.m]}</span><br><small>${c.e}</small></h3><p class="mx-solve"><b>چه حل می‌کند:</b> ${c.s}</p>
 <ul>${c.p.map(p=>`<li><b>${p[0]}</b>${p[1]?` <small class="mut">(${p[1]})</small>`:""}: ${p[2]}</li>`).join("")}</ul>
 <div class="chips">${c.p.map(p=>p[1]?`<button type="button" class="chip" data-mx-sym="${p[1]}USDT" data-mx-hold="${p[1]}"><b>${p[1]}</b> <span data-mx-px="${p[1]}">${chipVal(p[1])}</span></button>`:`<span class="chip">${p[0]} <small class="mut">بدون توکن قابل معامله</small></span>`).join("")}</div></section>`).join("")}</div>
 <div class="acts"><small class="mut" id="mxTechSrc">قیمت‌ها: ${TK.src?ESC(TK.src)+" · "+(fnx("ago")?W.ago(TK.at):""):"در حال دریافت…"}</small><button type="button" class="ask" data-mx-ai="tech">✦ تحلیل با هوش مصنوعی اوپن‌سورس</button></div></div>`;}
function paintTechPrices(){D.querySelectorAll("#mxTech [data-mx-px]").forEach(s=>{const h=chipVal(s.dataset.mxPx);if(s.innerHTML!==h)s.innerHTML=h;});const m=byId("mxTechSrc");if(m)m.textContent="قیمت‌ها: "+(TK.src?TK.src+(Object.keys(TK.extra).length?" + Gate":"")+" · "+(fnx("ago")?W.ago(TK.at):""):TK.err?"دریافت نشد؛ دوباره تلاش می‌شود":"در حال دریافت…");}
function mountTech(el){let box=el.querySelector("#mxTech");if(!box){const h=D.createElement("div");h.innerHTML=techHTML();box=h.firstElementChild;el.appendChild(box);}
 else if(box!==el.lastElementChild&&box.nextElementSibling&&!box.nextElementSibling.hasAttribute("data-hook"))el.appendChild(box);
 paintTechPrices();const fresh=TK.at&&Date.now()-TK.at<60000;if(fresh&&!TECH_SYMS.some(x=>!tick(x)))return;(fresh?Promise.resolve():tickers(false)).then(()=>fillMissing(TECH_SYMS)).then(paintTechPrices,paintTechPrices);}

/* ---------- delegated events (survive every re-render) ---------- */
function goTrade(sym){const t=TT();sym=normSym(sym);if(t){t.sym=sym;}CH.sym=sym;CH.k=[];CH.err="";CH.seenT=t?t.sym+"|"+t.tf:"";const b=D.querySelector('#tabs [data-tab="trade"]');if(tabNow()!=="trade"&&b){b.click();}else if(fnx("render")&&tabNow()==="trade"){W.render();}else loadChart(false);
 setTimeout(()=>{const c=byId("mxChart");if(c&&c.scrollIntoView)try{c.scrollIntoView({behavior:"smooth",block:"start"});}catch(e){}},60);}
D.addEventListener("click",safe(e=>{const t=e.target;if(!t||!t.closest)return;let b;
 if((b=t.closest("[data-mx-tf]"))){setChart(CH.sym,b.dataset.mxTf);return;}
 if(t.closest("#mxSymGo")){const i=byId("mxSym");if(i)setChart(i.value,CH.tf);return;}
 if(t.closest("#mxReset")){if(!CH.k.length||CH.err)loadChart(false);else{resetView();CH.hover=null;sched();}return;}
 if(t.closest("#mxFs")){toggleFs();return;}
 if(t.closest("#mxScanGo")){runScan();return;}
 if((b=t.closest("[data-mx-retry]"))){retryOne(b.dataset.mxRetry);return;}
 if((b=t.closest("[data-mx-sort]"))){const k=b.dataset.mxSort;SC.sort=SC.sort.k===k?{k,dir:-SC.sort.dir}:{k,dir:-1};paintScan();return;}
 if((b=t.closest("[data-mx-ai]"))){askAI(b.dataset.mxAi);return;}
 if((b=t.closest("#mxScanBody tr[data-mx-sym], #mxHeat [data-mx-sym], #mxTech [data-mx-sym]"))){goTrade(b.dataset.mxSym);return;}}));
D.addEventListener("keydown",safe(e=>{const t=e.target;if(!t)return;if(t.id==="mxSym"&&e.key==="Enter"){e.preventDefault();setChart(t.value,CH.tf);return;}
 if(e.key==="Escape"&&CH.fs){toggleFs(false);return;}
 if((e.key==="Enter"||e.key===" ")&&t.matches&&t.matches("#mxScanBody tr[data-mx-sym], #mxHeat [data-mx-sym]")){e.preventDefault();goTrade(t.dataset.mxSym);}}));
function askAI(kind){const ai=W.aiAsk;let q="";
 if(kind==="tech"){const live=TECH_SYMS.map(s=>{const t=tick(s);return t?`${s} ${NF(t.last)}$ (${t.ch!=null?t.ch.toFixed(1):"?"}٪)`:null;}).filter(Boolean).join("، ");
  q=`فناوری‌های بلاکچین (رول‌آپ‌های ZK و خوش‌بینانه، DA ماژولار، ری‌استیکینگ، اجرای موازی، انتزاع حساب، ارتباط بین‌زنجیره‌ای، اوراکل، استیکینگ نقدشونده، RWA، هوش مصنوعی غیرمتمرکز، حریم خصوصی، DePIN، لایه ۲ بیت‌کوین، اینتنت‌ها) را برای هولد بلندمدت مقایسه کن و ۳ روایت با بیشترین پتانسیل و ریسک اصلی هرکدام را بگو. قیمت‌های زنده: ${live||"در دسترس نیست"}.`;}
 if(typeof ai==="function"){try{ai(q);}catch(e){log(e);}}else{const tt=fnx("toast");if(tt)tt("دستیار هوش مصنوعی هنوز بارگذاری نشده است");}}
W.addEventListener("resize",()=>{if(byId("mxCv"))sched();});
D.addEventListener("tick",safe(()=>{liveTick();if(tabNow()==="hold"&&byId("mxTech")){if(Date.now()-TK.at>60000&&!TK.p)tickers(false).then(paintTechPrices,paintTechPrices);}}));
setInterval(safe(()=>{const t=tabNow();if(t==="trade"&&byId("mxHeat")&&Date.now()-TK.at>60000&&!TK.p)tickers(false).then(paintHeat,()=>{});}),20000);


/* =====================================================================
   REUSABLE RENDERER — window.RChart.mount(container,{candles,levels,lines,bb,band,line,tf,...})
   Same engine as the trade chart (draw/bindCanvas above): zoom (wheel/pinch/+−), pan (drag/←→), crosshair+OHLC, volume,
   fullscreen (button/Esc). Returns a handle {state,set(opts),redraw(),fs(on),destroy(),el}. Never throws to the page.
   ===================================================================== */
const RC_ALL=new Set();let RC_FS=null;
function rcMount(container,opts){css();opts=opts||{};
 const st={k:[],lv:{sup:[],res:[]},pl:null,v:{s:0,e:0},hover:null,raf:0,geo:null,e21:[],e50:[],tf:"1d",padRight:3,loading:false,err:"",fs:false};
 const wrap=D.createElement("div");wrap.className="mx-chart rc-wrap";wrap.innerHTML=`<div class="rc-bar"><span class="rc-title"></span><span class="mx-tools"><button type="button" class="rc-reset" title="بازنشانی بزرگ‌نمایی">↺ بازنشانی</button><button type="button" class="rc-fs" aria-pressed="false" title="تمام‌صفحه">⛶ تمام‌صفحه</button></span></div><div class="mx-cvbox"><canvas class="mx-cv" tabindex="0" aria-label="نمودار شمعی؛ چرخ ماوس یا دو انگشت برای بزرگ‌نمایی، کشیدن برای جابه‌جایی، کلیدهای + − ← →"></canvas></div><div class="mx-legend rc-legend"></div>`;
 const cv=wrap.querySelector("canvas");st.cv=cv;st.setMode=m=>h.mode(m);
 const h={state:st,el:wrap,
  set(o,keepView){o=o||{};const kChanged=o.candles&&o.candles!==st.k;
   ["lines","bb","bbName","band","bandLabel","bandColor","line","tf","axis","lbl","noVol","pl","padRight","vis","emptyMsg","lvAll","loading","err","panes","dots","cloud","fitLines","drawings","onDraw","askText","drawSticky","onMode"].forEach(key=>{if(key in o)st[key]=o[key];});
   if("drawings" in o){st.drawTmp=null;st.measure=null;}if("panes" in o){const n=(st.panes||[]).filter(p=>p&&p.series&&p.series.length).length;wrap.style.setProperty("--rcp",String(n));}
   if("drawMode" in o)h.mode(o.drawMode);
   if(o.plan!==undefined)st.pl=o.plan;
   if(kChanged){const old=st.k.length;st.k=(o.candles||[]).filter(c=>c&&isFinite(c.c));if(!keepView||!old)resetView(st);}
   if(o.levels)st.lv={sup:o.levels.sup||[],res:o.levels.res||[],atr:o.levels.atr};else if(kChanged)st.lv=st.k.length>=5?levels(st.k):{sup:[],res:[]};
   if("title" in o)wrap.querySelector(".rc-title").innerHTML=o.title||"";
   if("legend" in o)wrap.querySelector(".rc-legend").innerHTML=o.legend||"";
   sched(st);return h;},
  redraw(){if(st.k.length)clampView(st);sched(st);return h;},
  mode(m){st.drawMode=m||null;st.drawTmp=null;cv.classList.toggle("rc-drawing",!!m&&m!=="erase");cv.classList.toggle("rc-erase",m==="erase");if(st.onMode)st.onMode(st.drawMode);sched(st);return h;},
  clearDrawings(){st.drawings=[];st.measure=null;st.drawTmp=null;if(st.onDraw)st.onDraw([]);sched(st);return h;},
  toData(px,py){const g=st.geo;if(!g)return null;const i=g.s+px/g.cw-0.5;return {i,t:idxT(st,i),p:g.Pof(py)};},
  toPx(pt){const g=st.geo;if(!g)return null;return {x:g.X(ptIdx(st,pt)),y:g.Y(pt.p)};},
  reset(){resetView(st);st.hover=null;sched(st);return h;},
  fs(on){st.fs=on==null?!st.fs:!!on;wrap.classList.toggle("mx-fs",st.fs);const b=wrap.querySelector(".rc-fs");b.textContent=st.fs?"✕ خروج":"⛶ تمام‌صفحه";b.setAttribute("aria-pressed",String(st.fs));
   RC_FS=st.fs?h:(RC_FS===h?null:RC_FS);D.body.classList.toggle("mx-noscroll",!!RC_FS||CH.fs);setTimeout(()=>sched(st),30);return h;},
  destroy(){RC_ALL.delete(h);if(RC_FS===h)h.fs(false);if(wrap.parentNode)wrap.parentNode.removeChild(wrap);}};
 wrap.querySelector(".rc-reset").addEventListener("click",safe(()=>h.reset()));
 wrap.querySelector(".rc-fs").addEventListener("click",safe(()=>h.fs()));
 bindCanvas(cv,st);RC_ALL.add(h);
 if(container)container.appendChild(wrap);
 h.set(Object.assign({},opts));return h;}
D.addEventListener("keydown",safe(e=>{if(e.key==="Escape"&&RC_FS)RC_FS.fs(false);}));
W.addEventListener("resize",safe(()=>{RC_ALL.forEach(h=>{if(h.el.isConnected)h.redraw();});}));
W.RChart=W.RChart||{version:2,mount:safe(rcMount),levels,klines,ema,atr,colors,measureOf,ptIdx,FIB};

/* ---------- hook ---------- */
const run=safe((tab,el)=>{el=el||byId("view");if(!el)return;css();
 if(tab==="trade"){mountChart(el);mountScan(el);mountHeat(el);}
 else if(tab==="hold"){mountTech(el);}
 else if(tab==="boot"){const t=tabNow();if(t==="trade"||t==="hold")run(t,el);}
 if(tab!=="trade"&&CH.fs)toggleFs(false);});
(W.ROMON_HOOKS=W.ROMON_HOOKS||[]).push(run);
W.RCrypto={version:1,tickers,klines,levels,plan,metrics,runScan,stopScan,setChart,chart:CH,scanner:SC,tickerCache:TK,mount:run,excluded};
})();
