/* m_ta.js — Romon toolbox module: tab «تحلیل تکنیکال» (id "ta")
 * Sections (segmented): گواهی سپرده | بورس تهران | کریپتو, plus «نمودار از فایل اکسل» (xlsx/xls/csv upload).
 * Each dataset → interactive candlestick chart (window.RChart from m_crypto.js: zoom/pan/crosshair/fullscreen, volume,
 * EMA21/50/200, Bollinger, ≥3 S/R each side), indicator panel (RSI, MACD, Stoch, ADX, ATR, OBV, MFI, Ichimoku, candle
 * patterns, divergences, trend), «وضعیت نمودار» summary, «پیش‌بینی روند» (regression + ATR band + indicator-vote ensemble,
 * drawn as a dashed area), inline open-source AI analysis, and «امتیاز تحلیل من» saved per symbol in RStore.ns("ta").
 * Integration: tabs1.js R.ta renders <div id="taRoot" data-keep>; this module's ROMON_HOOKS entry re-attaches one persistent
 * app node into it on every render (idempotent). Exposes window.RTA (pure helpers for tests). Never throws to the page. */
(function(){
"use strict";
if(window.RTA)return;
const W=window,D=document;
const fnx=n=>typeof W[n]==="function"?W[n]:null;
const FA=x=>{try{const f=fnx("fa");return f?f(x):String(x);}catch(e){return String(x);}};
const NF=(v,d)=>{if(v==null||!isFinite(v))return"—";try{const f=fnx("nf");if(f)return f(v,d);}catch(e){}const a=Math.abs(v);if(d==null)d=a>=1000?0:a>=1?2:a>=0.01?4:8;return FA(Number(v).toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d}));};
const PCT=(v,d=2)=>{if(v==null||!isFinite(v))return"—";return (v>=0?"▴ ":"▾ ")+FA(Math.abs(v).toFixed(d))+"٪";};
const CLS=v=>v>0?"up":v<0?"dn":"";
const ESC=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const log=e=>{try{console.warn("[m_ta]",e&&e.message||e);}catch(_){}};
const safe=fn=>function(){try{const r=fn.apply(this,arguments);if(r&&typeof r.catch==="function")r.catch(log);return r;}catch(e){log(e);}};
const toast=m=>{const t=fnx("toast");if(t)try{t(m);}catch(e){}};
const byId=id=>D.getElementById(id);
const ST=()=>W.S||{};
const tabNow=()=>(W.S&&W.S.tab)||"";
const DISC="این پیش‌بینی آماری است، توصیه سرمایه‌گذاری نیست";
const NOLIVE="داده زنده در دسترس نیست";

/* ---------------- digits / numbers ---------------- */
const toEn=s=>String(s==null?"":s).replace(/[۰-۹]/g,d=>"۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d));
function num(v){if(v==null||v==="")return NaN;if(typeof v==="number")return v;let s=toEn(v).trim();if(!s)return NaN;
 s=s.replace(/[٬,\s\u200c\u066c]/g,"").replace(/[٫\u066b]/g,".").replace(/[−–]/g,"-");let neg=false;if(/^\(.*\)$/.test(s)){neg=true;s=s.slice(1,-1);}
 s=s.replace(/[%٪$﷼]|ریال|تومان|IRR|USD|USDT/gi,"");const m=s.match(/^[-+]?\d*\.?\d+(e[-+]?\d+)?/i);if(!m||m[0].length!==s.length)return NaN;const n=+m[0];return neg?-n:n;}

/* ---------------- Jalali calendar (jalaali algorithm) ---------------- */
const div=(a,b)=>~~(a/b),mod=(a,b)=>a-~~(a/b)*b;
function jalCal(jy){const br=[-61,9,38,199,426,686,756,818,1111,1181,1210,1635,2060,2097,2192,2262,2324,2394,2456,3178];
 const gy=jy+621;let leapJ=-14,jp=br[0],jm,jump=0,n,i;
 for(i=1;i<br.length;i++){jm=br[i];jump=jm-jp;if(jy<jm)break;leapJ+=div(jump,33)*8+div(mod(jump,33),4);jp=jm;}
 n=jy-jp;leapJ+=div(n,33)*8+div(mod(n,33)+3,4);if(mod(jump,33)===4&&jump-n===4)leapJ+=1;
 const leapG=div(gy,4)-div((div(gy,100)+1)*3,4)-150,march=20+leapJ-leapG;
 if(jump-n<6)n=n-jump+div(jump+4,33)*33;let leap=mod(mod(n+1,33)-1,4);if(leap===-1)leap=4;return {leap,gy,march};}
function g2d(gy,gm,gd){let d=div((gy+div(gm-8,6)+100100)*1461,4)+div(153*mod(gm+9,12)+2,5)+gd-34840408;return d-div(div(gy+100100+div(gm-8,6),100)*3,4)+752;}
function d2g(jdn){let j=4*jdn+139361631;j=j+div(div(4*jdn+183187720,146097)*3,4)*4-3908;const i=div(mod(j,1461),4)*5+308,gd=div(mod(i,153),5)+1,gm=mod(div(i,153),12)+1,gy=div(j,1461)-100100+div(8-gm,6);return {gy,gm,gd};}
function j2g(jy,jm,jd){const r=jalCal(jy);return d2g(g2d(r.gy,3,r.march)+(jm-1)*31-div(jm,7)*(jm-7)+jd-1);}
function g2j(gy,gm,gd){const jdn=g2d(gy,gm,gd),g=d2g(jdn);let jy=g.gy-621;const r=jalCal(jy);let k=jdn-g2d(g.gy,3,r.march),jm,jd;
 if(k>=0){if(k<=185){jm=1+div(k,31);jd=mod(k,31)+1;return {jy,jm,jd};}k-=186;}else{jy-=1;k+=179;if(r.leap===1)k+=1;}
 jm=7+div(k,30);jd=mod(k,30)+1;return {jy,jm,jd};}
const utc=(y,m,d)=>Date.UTC(y,m-1,d,6);/* 06:00 UTC = 09:30 Tehran, stays on the same calendar day */
/* any date cell → ms timestamp (NaN if not a date) */
function parseDate(v){if(v==null||v==="")return NaN;
 if(v instanceof Date)return isNaN(v)?NaN:utc(v.getFullYear(),v.getMonth()+1,v.getDate());
 if(typeof v==="number"){if(v>19000000&&v<21000000){const y=div(v,10000),m=div(v%10000,100),d=v%100;return m>=1&&m<=12&&d>=1&&d<=31?utc(y,m,d):NaN;}
  if(v>13000000&&v<15000000){const y=div(v,10000),m=div(v%10000,100),d=v%100;if(m<1||m>12||d<1||d>31)return NaN;const g=j2g(y,m,d);return utc(g.gy,g.gm,g.gd);}
  if(v>20000&&v<80000){const ms=Math.round((v-25569)*864e5);const dt=new Date(ms);return utc(dt.getUTCFullYear(),dt.getUTCMonth()+1,dt.getUTCDate());}
  if(v>1e11&&v<1e13)return v;if(v>1e9&&v<1e10)return v*1000;return NaN;}
 const s=toEn(v).trim().replace(/[\u200c\u200f]/g,"");let m=s.match(/^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/);
 if(m){const y=+m[1],mo=+m[2],d=+m[3];if(mo<1||mo>12||d<1||d>31)return NaN;if(y>=1300&&y<1500){const g=j2g(y,mo,d);return utc(g.gy,g.gm,g.gd);}if(y>1800&&y<2200)return utc(y,mo,d);return NaN;}
 m=s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/);if(m){const d=+m[1],mo=+m[2],y=+m[3];if(y>1800&&mo>=1&&mo<=12&&d>=1&&d<=31)return utc(y,mo,d);if(y>=1300&&y<1500){const g=j2g(y,mo,d);return utc(g.gy,g.gm,g.gd);}return NaN;}
 if(/^\d{8}$/.test(s))return parseDate(+s);
 if(/^\d+(\.\d+)?$/.test(s))return parseDate(+s);
 const t=Date.parse(s);return isNaN(t)?NaN:parseDate(new Date(t));}
function jLabel(t,kind){if(!isFinite(t))return"";const d=new Date(t),j=g2j(d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate());const p=x=>String(x).padStart(2,"0");
 return FA(kind==="full"?`${j.jy}/${p(j.jm)}/${p(j.jd)}`:kind==="mo"?`${j.jy}/${p(j.jm)}`:`${p(j.jm)}/${p(j.jd)}`);}

/* ---------------- indicators (pure) ---------------- */
const ind={
 sma(a,n){const o=new Array(a.length).fill(null);let s=0;for(let i=0;i<a.length;i++){s+=a[i];if(i>=n)s-=a[i-n];if(i>=n-1)o[i]=s/n;}return o;},
 ema(a,n){const k=2/(n+1);let p=null;return a.map((v,i)=>p=i?v*k+p*(1-k):v);},
 rsi(a,n=14){const o=new Array(a.length).fill(null);if(a.length<=n)return o;let g=0,l=0;for(let i=1;i<=n;i++){const d=a[i]-a[i-1];g+=Math.max(d,0);l+=Math.max(-d,0);}g/=n;l/=n;o[n]=l===0?(g===0?50:100):100-100/(1+g/l);
  for(let i=n+1;i<a.length;i++){const d=a[i]-a[i-1];g=(g*(n-1)+Math.max(d,0))/n;l=(l*(n-1)+Math.max(-d,0))/n;o[i]=l===0?(g===0?50:100):100-100/(1+g/l);}return o;},
 macd(a,f=12,s=26,g=9){const e1=ind.ema(a,f),e2=ind.ema(a,s),m=e1.map((v,i)=>v-e2[i]),sg=ind.ema(m,g);return {m,s:sg,h:m.map((v,i)=>v-sg[i])};},
 stoch(k,n=14,sk=3,sd=3){const raw=k.map((c,i)=>{if(i<n-1)return null;let hh=-Infinity,ll=Infinity;for(let j=i-n+1;j<=i;j++){hh=Math.max(hh,k[j].h);ll=Math.min(ll,k[j].l);}return hh>ll?(c.c-ll)/(hh-ll)*100:50;});
  const sm=(a,p)=>a.map((v,i)=>{if(v==null||i<p-1)return null;const w=a.slice(i-p+1,i+1);return w.some(x=>x==null)?null:w.reduce((x,y)=>x+y,0)/p;});const K=sm(raw,sk);return {k:K,d:sm(K,sd)};},
 tr(k){return k.map((c,i)=>i?Math.max(c.h-c.l,Math.abs(c.h-k[i-1].c),Math.abs(c.l-k[i-1].c)):c.h-c.l);},
 atr(k,n=14){const t=ind.tr(k),o=new Array(k.length).fill(null);if(k.length<n)return o;let p=t.slice(0,n).reduce((a,b)=>a+b,0)/n;o[n-1]=p;for(let i=n;i<k.length;i++){p=(p*(n-1)+t[i])/n;o[i]=p;}return o;},
 adx(k,n=14){const L=k.length,adx=new Array(L).fill(null),pdi=new Array(L).fill(null),mdi=new Array(L).fill(null);if(L<n*2+1)return {adx,pdi,mdi};
  const t=ind.tr(k);let sT=0,sP=0,sM=0;const dx=[];
  for(let i=1;i<L;i++){const up=k[i].h-k[i-1].h,dn=k[i-1].l-k[i].l,pd=up>dn&&up>0?up:0,md=dn>up&&dn>0?dn:0;
   if(i<=n){sT+=t[i];sP+=pd;sM+=md;if(i<n)continue;}else{sT=sT-sT/n+t[i];sP=sP-sP/n+pd;sM=sM-sM/n+md;}
   const P=sT?100*sP/sT:0,M=sT?100*sM/sT:0;pdi[i]=P;mdi[i]=M;dx.push([i,P+M?100*Math.abs(P-M)/(P+M):0]);}
  let a=null;dx.forEach(([i,v],j)=>{if(j<n-1)return;if(j===n-1){a=dx.slice(0,n).reduce((x,y)=>x+y[1],0)/n;}else a=(a*(n-1)+v)/n;adx[i]=a;});return {adx,pdi,mdi};},
 obv(k){let o=0;return k.map((c,i)=>{if(i){if(c.c>k[i-1].c)o+=c.v||0;else if(c.c<k[i-1].c)o-=c.v||0;}return o;});},
 mfi(k,n=14){const tp=k.map(c=>(c.h+c.l+c.c)/3),o=new Array(k.length).fill(null);for(let i=n;i<k.length;i++){let p=0,m=0;for(let j=i-n+1;j<=i;j++){const f=tp[j]*(k[j].v||0);if(tp[j]>tp[j-1])p+=f;else if(tp[j]<tp[j-1])m+=f;}o[i]=m===0?(p===0?50:100):100-100/(1+p/m);}return o;},
 bb(a,n=20,m=2){const s=ind.sma(a,n);return a.map((_,i)=>{if(s[i]==null)return null;let v=0;for(let j=i-n+1;j<=i;j++)v+=(a[j]-s[i])**2;const sd=Math.sqrt(v/n);return [s[i]-m*sd,s[i],s[i]+m*sd];});},
 hhll(k,i,n){let hh=-Infinity,ll=Infinity;for(let j=Math.max(0,i-n+1);j<=i;j++){hh=Math.max(hh,k[j].h);ll=Math.min(ll,k[j].l);}return (hh+ll)/2;},
 ichimoku(k){const L=k.length;if(L<52)return null;const i=L-1,ten=ind.hhll(k,i,9),kij=ind.hhll(k,i,26);
  const j=i-26,sa=(ind.hhll(k,j,9)+ind.hhll(k,j,26))/2,sb=ind.hhll(k,j,52);const fa=(ten+kij)/2,fb=ind.hhll(k,i,52);
  const top=Math.max(sa,sb),bot=Math.min(sa,sb),c=k[i].c;const tenP=ind.hhll(k,i-1,9),kijP=ind.hhll(k,i-1,26);
  return {ten,kij,sa,sb,fa,fb,pos:c>top?1:c<bot?-1:0,tk:ten>kij?1:ten<kij?-1:0,tkCross:(tenP<=kijP&&ten>kij)?1:(tenP>=kijP&&ten<kij)?-1:0,fut:fa>fb?1:fa<fb?-1:0,chik:c>k[i-26].c?1:c<k[i-26].c?-1:0};},
 linreg(y){const n=y.length;if(n<3)return null;let sx=0,sy=0,sxx=0,sxy=0;for(let i=0;i<n;i++){sx+=i;sy+=y[i];sxx+=i*i;sxy+=i*y[i];}
  const den=n*sxx-sx*sx;if(!den)return null;const b=(n*sxy-sx*sy)/den,a=(sy-b*sx)/n;let ss=0,st=0;const my=sy/n;for(let i=0;i<n;i++){ss+=(y[i]-(a+b*i))**2;st+=(y[i]-my)**2;}
  return {a,b,r2:st?1-ss/st:0,sd:Math.sqrt(ss/Math.max(1,n-2)),end:a+b*(n-1)};}
};
/* extra full-length indicator series for the chart tools (all return arrays aligned to k; null where undefined) */
Object.assign(ind,{
 hl2n(k,i,n){if(i<n-1||i>=k.length)return null;let hh=-Infinity,ll=Infinity;for(let j=i-n+1;j<=i;j++){hh=Math.max(hh,k[j].h);ll=Math.min(ll,k[j].l);}return (hh+ll)/2;},
 ichiSeries(k,t=9,kj=26,sb=52){const L=k.length,N=L+kj,ten=new Array(L).fill(null),kij=new Array(L).fill(null),sa=new Array(N).fill(null),sbb=new Array(N).fill(null),chi=new Array(L).fill(null);
  for(let i=0;i<L;i++){ten[i]=ind.hl2n(k,i,t);kij[i]=ind.hl2n(k,i,kj);if(ten[i]!=null&&kij[i]!=null)sa[i+kj]=(ten[i]+kij[i])/2;const b=ind.hl2n(k,i,sb);if(b!=null)sbb[i+kj]=b;if(i-kj>=0)chi[i-kj]=k[i].c;}
  return {ten,kij,sa,sb:sbb,chi};},
 vwap(k,n=20){const o=new Array(k.length).fill(null);let pv=0,v=0;for(let i=0;i<k.length;i++){const tp=(k[i].h+k[i].l+k[i].c)/3,vi=k[i].v||0;pv+=tp*vi;v+=vi;if(i>=n){const o2=k[i-n],t2=(o2.h+o2.l+o2.c)/3;pv-=t2*(o2.v||0);v-=(o2.v||0);}if(i>=n-1&&v>0)o[i]=pv/v;}return o;},
 psar(k,step=0.02,max=0.2){const L=k.length,o=new Array(L).fill(null);if(L<3)return o;let up=k[1].c>=k[0].c,af=step,ep=up?Math.max(k[0].h,k[1].h):Math.min(k[0].l,k[1].l),sar=up?Math.min(k[0].l,k[1].l):Math.max(k[0].h,k[1].h);o[1]=sar;
  for(let i=2;i<L;i++){sar=sar+af*(ep-sar);if(up){sar=Math.min(sar,k[i-1].l,k[i-2].l);if(k[i].l<sar){up=false;sar=ep;ep=k[i].l;af=step;}else if(k[i].h>ep){ep=k[i].h;af=Math.min(max,af+step);}}
   else{sar=Math.max(sar,k[i-1].h,k[i-2].h);if(k[i].h>sar){up=true;sar=ep;ep=k[i].h;af=step;}else if(k[i].l<ep){ep=k[i].l;af=Math.min(max,af+step);}}o[i]=sar;}return o;},
 supertrend(k,n=10,m=3){const L=k.length,a=ind.atr(k,n),up=new Array(L).fill(null),dn=new Array(L).fill(null),dir=new Array(L).fill(0);let fu=null,fl=null,d=1;
  for(let i=0;i<L;i++){if(a[i]==null)continue;const hl=(k[i].h+k[i].l)/2,bu=hl+m*a[i],bl=hl-m*a[i];const pc=i?k[i-1].c:k[i].c;
   fu=fu==null||bu<fu||pc>fu?bu:fu;fl=fl==null||bl>fl||pc<fl?bl:fl;if(d===1&&k[i].c<fl)d=-1;else if(d===-1&&k[i].c>fu)d=1;dir[i]=d;if(d===1)up[i]=fl;else dn[i]=fu;}return {up,dn,dir};},
 cci(k,n=20){const tp=k.map(c=>(c.h+c.l+c.c)/3),sm=ind.sma(tp,n);return tp.map((v,i)=>{if(sm[i]==null)return null;let md=0;for(let j=i-n+1;j<=i;j++)md+=Math.abs(tp[j]-sm[i]);md/=n;return md?(v-sm[i])/(0.015*md):0;});},
 willr(k,n=14){return k.map((c,i)=>{if(i<n-1)return null;let hh=-Infinity,ll=Infinity;for(let j=i-n+1;j<=i;j++){hh=Math.max(hh,k[j].h);ll=Math.min(ll,k[j].l);}return hh>ll?(hh-c.c)/(hh-ll)*-100:-50;});}
});
/* ---- user indicator catalogue (picker): overlay on price or sub-pane; params editable ---- */
const PAL=["#22d3ee","#f472b6","#a3e635","#fb923c","#c084fc","#facc15","#60a5fa","#f87171"];
const INDS={
 ema:{n:"EMA",t:"میانگین متحرک نمایی",ov:1,p:[["n","دوره",20,1,500]]},
 sma:{n:"SMA",t:"میانگین متحرک ساده",ov:1,p:[["n","دوره",50,1,500]]},
 bb:{n:"BB",t:"باند بولینگر",ov:1,p:[["n","دوره",20,2,300],["m","انحراف",2,0.5,5]]},
 ichi:{n:"Ichimoku",t:"ابر ایچیموکو",ov:1,p:[["t","تنکان",9,2,100],["k","کیجون",26,2,200],["s","سنکو B",52,2,300]]},
 vwap:{n:"VWAP",t:"میانگین وزنی حجمی (غلتان)",ov:1,p:[["n","دوره",20,1,500]],vol:1},
 psar:{n:"SAR",t:"پارابولیک SAR",ov:1,p:[["s","گام",0.02,0.001,0.5],["m","حداکثر",0.2,0.01,1]]},
 st:{n:"Supertrend",t:"سوپرترند",ov:1,p:[["n","ATR",10,1,200],["m","ضریب",3,0.5,10]]},
 rsi:{n:"RSI",t:"قدرت نسبی",p:[["n","دوره",14,2,200]]},
 macd:{n:"MACD",t:"مکدی",p:[["f","سریع",12,1,200],["s","کند",26,2,300],["g","سیگنال",9,1,100]]},
 stoch:{n:"Stoch",t:"استوکاستیک",p:[["n","دوره",14,2,200],["k","K",3,1,50],["d","D",3,1,50]]},
 adx:{n:"ADX",t:"ADX و DI",p:[["n","دوره",14,2,200]]},
 obv:{n:"OBV",t:"حجم تعادلی",p:[],vol:1},
 mfi:{n:"MFI",t:"جریان پول",p:[["n","دوره",14,2,200]],vol:1},
 cci:{n:"CCI",t:"شاخص کانال کالا",p:[["n","دوره",20,2,300]]},
 wr:{n:"%R",t:"ویلیامز %R",p:[["n","دوره",14,2,200]]},
 vol:{n:"Vol",t:"حجم (پنل جدا)",p:[["n","میانگین",20,1,300]],vol:1}};
const indLabel=x=>{const D0=INDS[x.id];if(!D0)return x.id;const ps=D0.p.map(q=>x.p&&x.p[q[0]]!=null?x.p[q[0]]:q[2]);return D0.n+(ps.length?" "+ps.map(v=>FA(v)).join("،"):"");};
/* build chart layers for the active user indicators */
function userLayers(k,list){const L=[],dots=[],panes=[];let cloud=null,pad=0;const c=k.map(x=>x.c),hasV=k.some(x=>x.v>0),notes=[];
 (list||[]).forEach((x,j)=>{const D0=INDS[x.id];if(!D0)return;const P=q=>{const v=x.p&&x.p[q]!=null?+x.p[q]:(D0.p.find(y=>y[0]===q)||[])[2];return v;};const col=x.c||PAL[j%PAL.length],nm=indLabel(x);
  if(D0.vol&&!hasV){notes.push(`${D0.n}: داده حجم ندارد`);return;}
  switch(x.id){
   case "ema":L.push({d:ind.ema(c,P("n")).map((v,i)=>i<P("n")-1?null:v),c:col,name:nm,w:1.5});break;
   case "sma":L.push({d:ind.sma(c,P("n")),c:col,name:nm,w:1.5});break;
   case "bb":{const b=ind.bb(c,P("n"),P("m"));L.push({d:b.map(v=>v&&v[2]),c:col,name:nm+" بالا",dash:[4,3]},{d:b.map(v=>v&&v[1]),c:col,name:"",w:1},{d:b.map(v=>v&&v[0]),c:col,name:nm+" پایین",dash:[4,3]});break;}
   case "ichi":{const I=ind.ichiSeries(k,P("t"),P("k"),P("s"));L.push({d:I.ten,c:"#3b82f6",name:"تنکان"},{d:I.kij,c:"#ef4444",name:"کیجون"},{d:I.chi,c:"#a3a3a3",name:"چیکو",w:1},{d:I.sa,c:"#22c55e",name:"سنکو A",w:1,ext:1},{d:I.sb,c:"#f43f5e",name:"سنکو B",w:1,ext:1});cloud={a:I.sa,b:I.sb};pad=Math.max(pad,P("k")+3);break;}
   case "vwap":L.push({d:ind.vwap(k,P("n")),c:col,name:nm,w:1.6});break;
   case "psar":dots.push({d:ind.psar(k,P("s"),P("m")),c:col,name:"SAR"});break;
   case "st":{const S0=ind.supertrend(k,P("n"),P("m"));L.push({d:S0.up,c:"#22c55e",name:nm+" ▲",w:1.8,gap:1},{d:S0.dn,c:"#ef4444",name:nm+" ▼",w:1.8,gap:1});break;}
   case "rsi":panes.push({id:x.uid,name:nm,series:[{d:ind.rsi(c,P("n")),c:col,name:"RSI"}],levels:[70,50,30],range:[0,100]});break;
   case "macd":{const M=ind.macd(c,P("f"),P("s"),P("g")),cut=v=>v.map((y,i)=>i<P("s")-1?null:y);panes.push({id:x.uid,name:nm,series:[{d:cut(M.h),type:"hist",name:"هیست"},{d:cut(M.m),c:"#3b82f6",name:"MACD"},{d:cut(M.s),c:"#f59e0b",name:"سیگنال"}],levels:[0]});break;}
   case "stoch":{const S1=ind.stoch(k,P("n"),P("k"),P("d"));panes.push({id:x.uid,name:nm,series:[{d:S1.k,c:"#3b82f6",name:"K"},{d:S1.d,c:"#f59e0b",name:"D"}],levels:[80,20],range:[0,100]});break;}
   case "adx":{const A=ind.adx(k,P("n"));panes.push({id:x.uid,name:nm,series:[{d:A.adx,c:col,name:"ADX",w:1.6},{d:A.pdi,c:"#22c55e",name:"+DI"},{d:A.mdi,c:"#ef4444",name:"−DI"}],levels:[25]});break;}
   case "obv":panes.push({id:x.uid,name:nm,series:[{d:ind.obv(k),c:col,name:"OBV"}]});break;
   case "mfi":panes.push({id:x.uid,name:nm,series:[{d:ind.mfi(k,P("n")),c:col,name:"MFI"}],levels:[80,20],range:[0,100]});break;
   case "cci":panes.push({id:x.uid,name:nm,series:[{d:ind.cci(k,P("n")),c:col,name:"CCI"}],levels:[100,0,-100]});break;
   case "wr":panes.push({id:x.uid,name:nm,series:[{d:ind.willr(k,P("n")),c:col,name:"%R"}],levels:[-20,-80],range:[-100,0]});break;
   case "vol":panes.push({id:x.uid,name:nm,series:[{d:k.map(b=>b.v||0),type:"hist",c:"#64748b",name:"حجم"},{d:ind.sma(k.map(b=>b.v||0),P("n")),c:col,name:"MA"}]});break;}});
 return {lines:L,dots,panes,cloud,pad,notes};}

/* candle patterns on the last 3 bars (closeOnly → none) */
function patterns(k,trendDir){const out=[];const L=k.length;if(L<3)return out;
 const P=(i)=>{const c=k[i],b=Math.abs(c.c-c.o),r=Math.max(c.h-c.l,1e-12);return {c,b,r,up:c.c>c.o,dn:c.c<c.o,us:c.h-Math.max(c.o,c.c),ls:Math.min(c.o,c.c)-c.l,mid:(c.o+c.c)/2};};
 for(let off=0;off<3;off++){const i=L-1-off;if(i<2)break;const a=P(i),b=P(i-1),c2=P(i-2);const at=off===0?"آخرین کندل":off===1?"کندل قبلی":"۲ کندل قبل";const add=(n,s)=>out.push({n,s,off,at});
  const avgB=k.slice(Math.max(0,i-14),i).reduce((x,c)=>x+Math.abs(c.c-c.o),0)/Math.max(1,Math.min(14,i));
  if(a.b<=a.r*0.1)add(a.us>a.r*0.4&&a.ls<a.r*0.1?"دوجی سنگ قبر":a.ls>a.r*0.4&&a.us<a.r*0.1?"دوجی سنجاقک":"دوجی",0);
  else{
   if(a.ls>=2*a.b&&a.us<=Math.max(a.b*0.5,a.r*0.1))add(trendDir<0?"چکش (Hammer)":"مرد آویزان (Hanging Man)",trendDir<0?1:-1);
   if(a.us>=2*a.b&&a.ls<=Math.max(a.b*0.5,a.r*0.1))add(trendDir>0?"ستاره دنباله‌دار (Shooting Star)":"چکش معکوس (Inverted Hammer)",trendDir>0?-1:1);
   if(a.b>=a.r*0.9&&a.b>avgB*1.2)add(a.up?"ماروبوزو صعودی":"ماروبوزو نزولی",a.up?1:-1);}
  if(b.dn&&a.up&&a.c.c>=b.c.o&&a.c.o<=b.c.c&&a.b>b.b)add("پوشای صعودی (Bullish Engulfing)",1);
  if(b.up&&a.dn&&a.c.o>=b.c.c&&a.c.c<=b.c.o&&a.b>b.b)add("پوشای نزولی (Bearish Engulfing)",-1);
  if(b.dn&&a.up&&b.b>avgB&&a.b<b.b*0.6&&a.c.o>b.c.c&&a.c.c<b.c.o)add("هارامی صعودی",1);
  if(b.up&&a.dn&&b.b>avgB&&a.b<b.b*0.6&&a.c.o<b.c.c&&a.c.c>b.c.o)add("هارامی نزولی",-1);
  if(b.dn&&a.up&&a.c.o<b.c.l&&a.c.c>b.mid&&a.c.c<b.c.o)add("نفوذی (Piercing)",1);
  if(b.up&&a.dn&&a.c.o>b.c.h&&a.c.c<b.mid&&a.c.c>b.c.o)add("ابر سیاه (Dark Cloud)",-1);
  if(c2.dn&&c2.b>avgB&&b.b<c2.b*0.4&&a.up&&a.c.c>c2.mid)add("ستاره صبحگاهی (Morning Star)",1);
  if(c2.up&&c2.b>avgB&&b.b<c2.b*0.4&&a.dn&&a.c.c<c2.mid)add("ستاره عصرگاهی (Evening Star)",-1);
  if(off===0&&a.up&&b.up&&c2.up&&a.c.c>b.c.c&&b.c.c>c2.c.c&&a.b>a.r*0.5&&b.b>b.r*0.5&&c2.b>c2.r*0.5)add("سه سرباز سفید",1);
  if(off===0&&a.dn&&b.dn&&c2.dn&&a.c.c<b.c.c&&b.c.c<c2.c.c&&a.b>a.r*0.5&&b.b>b.r*0.5&&c2.b>c2.r*0.5)add("سه کلاغ سیاه",-1);}
 return out;}
/* regular + hidden divergences of RSI and MACD vs price, last ~80 bars, last pivot must be recent */
function divergences(k,rsi,macdM){const out=[];const L=k.length;if(L<30)return out;const from=Math.max(2,L-80),w=3;const hi=[],lo=[];
 for(let i=from;i<L-1;i++){let H=true,Lo=true;for(let j=Math.max(0,i-w);j<=Math.min(L-1,i+w);j++){if(j===i)continue;if(k[j].h>k[i].h)H=false;if(k[j].l<k[i].l)Lo=false;}if(H)hi.push(i);if(Lo)lo.push(i);}
 const chk=(arr,isLow,osc,name)=>{if(arr.length<2)return;const b=arr[arr.length-1],a=arr[arr.length-2];if(b-a<5||L-1-b>15||osc[a]==null||osc[b]==null)return;
  const pa=isLow?k[a].l:k[a].h,pb=isLow?k[b].l:k[b].h;
  if(isLow){if(pb<pa&&osc[b]>osc[a])out.push({n:`واگرایی مثبت معمولی ${name}`,s:1,ago:L-1-b});else if(pb>pa&&osc[b]<osc[a])out.push({n:`واگرایی مثبت مخفی ${name}`,s:1,ago:L-1-b});}
  else{if(pb>pa&&osc[b]<osc[a])out.push({n:`واگرایی منفی معمولی ${name}`,s:-1,ago:L-1-b});else if(pb<pa&&osc[b]>osc[a])out.push({n:`واگرایی منفی مخفی ${name}`,s:-1,ago:L-1-b});}};
 chk(lo,true,rsi,"RSI");chk(hi,false,rsi,"RSI");chk(lo,true,macdM,"MACD");chk(hi,false,macdM,"MACD");return out;}
/* local S/R fallback when m_crypto (RChart) is unavailable: swing pivots clustered by ATR, ≥3 per side */
function levelsLocal(k){const n=k.length;if(n<5)return {sup:[],res:[],atr:0};const last=k[n-1].c,A=(ind.atr(k)[n-1])||last*0.01,tol=Math.max(A*0.5,last*0.003),piv=[];
 [2,3,5,8].forEach(w=>{for(let i=w;i<n-w;i++){let H=true,L=true;for(let j=i-w;j<=i+w;j++){if(k[j].h>k[i].h)H=false;if(k[j].l<k[i].l)L=false;}if(H)piv.push(k[i].h);if(L)piv.push(k[i].l);}});
 piv.sort((a,b)=>a-b);const cl=[];piv.forEach(p=>{const c=cl[cl.length-1];if(c&&p-c.hi<=tol){c.m.push(p);c.hi=p;}else cl.push({m:[p],hi:p});});
 const C=cl.map(c=>({p:c.m.reduce((a,b)=>a+b,0)/c.m.length,n:c.m.length,kind:"pivot"}));let sup=C.filter(c=>c.p<last).sort((a,b)=>b.p-a.p),res=C.filter(c=>c.p>last).sort((a,b)=>a.p-b.p);
 for(let m=1;sup.length<3&&m<8;m++){const p=last-m*1.5*A;if(p>0)sup.push({p,n:0,kind:"atr"});}for(let m=1;res.length<3&&m<8;m++)res.push({p:last+m*1.5*A,n:0,kind:"atr"});
 sup.sort((a,b)=>b.p-a.p);res.sort((a,b)=>a.p-b.p);return {sup:sup.slice(0,5),res:res.slice(0,5),atr:A};}
const levelsOf=k=>{try{if(W.RChart&&W.RChart.levels){const l=W.RChart.levels(k);if(l&&l.sup&&l.res)return l;}}catch(e){}return levelsLocal(k);};

/* ---------------- analysis: indicators → states, votes, system score, forecast ---------------- */
const last=a=>{for(let i=a.length-1;i>=0;i--)if(a[i]!=null&&isFinite(a[i]))return a[i];return null;};
const at=(a,off)=>{const i=a.length-1-off;return i>=0&&a[i]!=null&&isFinite(a[i])?a[i]:null;};
function analyze(k,opt){opt=opt||{};const n=k.length;if(n<2)return null;const c=k.map(x=>x.c),lastC=c[n-1],prev=c[n-2];
 const hasVol=!opt.closeOnly&&k.some(x=>x.v>0)&&k.filter(x=>x.v>0).length>=n*0.6,closeOnly=!!opt.closeOnly;
 const e21=ind.ema(c,21),e50=ind.ema(c,50),e200=n>=200?ind.ema(c,200):null,bb=ind.bb(c),rsi=ind.rsi(c),macd=ind.macd(c),st=ind.stoch(k),adx=ind.adx(k),atrS=ind.atr(k),
  obv=hasVol?ind.obv(k):null,mfi=hasVol?ind.mfi(k):null,ichi=ind.ichimoku(k),lv=levelsOf(k);
 const A=last(atrS)||Math.abs(lastC-prev)||lastC*0.01;
 const lr=ind.linreg(c.slice(-Math.min(60,n))),lr20=ind.linreg(c.slice(-Math.min(20,n)));
 /* trend state */
 let tp=0,tc=0;const tv=(cond,w=1)=>{tc+=w;tp+=cond>0?w:cond<0?-w:0;};
 if(n>=50){tv(lastC>e50[n-1]?1:-1);tv(e21[n-1]>e50[n-1]?1:-1);}else if(n>=21)tv(lastC>e21[n-1]?1:-1);
 if(e200)tv(e50[n-1]>e200[n-1]?1:-1);
 if(lr&&A)tv(Math.abs(lr.b*20)>0.5*A?Math.sign(lr.b):0,1.5);
 const ADX=last(adx.adx),PDI=last(adx.pdi),MDI=last(adx.mdi);if(ADX!=null&&ADX>20)tv(PDI>MDI?1:-1);
 const tScore=tc?tp/tc:0,trend=tScore>0.3?1:tScore<-0.3?-1:0,strong=ADX!=null?ADX>=25:Math.abs(tScore)>0.7;
 const trendTxt=trend>0?"روند صعودی":trend<0?"روند نزولی":"روند خنثی";
 const pat=closeOnly||opt.noOpen?[]:patterns(k,trend);const dv=divergences(k,rsi,macd.m);
 /* indicator rows */
 const R=last(rsi),Mh=at(macd.h,0),Mh1=at(macd.h,1),Mm=at(macd.m,0),Ms=at(macd.s,0),K=last(st.k),Dd=last(st.d),MF=mfi?last(mfi):null;
 const obvSl=obv&&n>21?(obv[n-1]-obv[n-21]):null;const b=bb[n-1];const pB=b?(lastC-b[0])/((b[2]-b[0])||1)*100:null,bw=b?(b[2]-b[0])/(b[1]||1)*100:null;
 const bwHist=bb.slice(-120).filter(Boolean).map(x=>(x[2]-x[0])/(x[1]||1)*100);const squeeze=bw!=null&&bwHist.length>30&&bw<=Math.min(...bwHist)*1.1;
 const macdX=(()=>{for(let o=0;o<3;o++){const a=at(macd.h,o),p=at(macd.h,o+1);if(a!=null&&p!=null){if(p<=0&&a>0)return 1;if(p>=0&&a<0)return -1;}}return 0;})();
 /* ensemble votes */
 const votes=[];const vote=(name,s,why)=>votes.push({name,s,why});
 if(n>=50)vote("EMA21 / EMA50",e21[n-1]>e50[n-1]?1:-1,e21[n-1]>e50[n-1]?"EMA21 بالای EMA50":"EMA21 زیر EMA50");
 if(n>=50)vote("قیمت / EMA50",lastC>e50[n-1]?1:-1,lastC>e50[n-1]?"قیمت بالای EMA50":"قیمت زیر EMA50");
 if(e200)vote("EMA50 / EMA200",e50[n-1]>e200[n-1]?1:-1,e50[n-1]>e200[n-1]?"تقاطع طلایی برقرار":"تقاطع مرگ برقرار");
 if(Mh!=null&&n>=35)vote("MACD",Mh>0&&Mh>=(Mh1??Mh)?1:Mh<0&&Mh<=(Mh1??Mh)?-1:0,Mh>0?"هیستوگرام مثبت":"هیستوگرام منفی");
 if(R!=null)vote("RSI",R>55&&R<75?1:R<45&&R>25?-1:R>=75?-0.5:R<=25?0.5:0,R>=75?"اشباع خرید":R<=25?"اشباع فروش":R>55?"مومنتوم مثبت":R<45?"مومنتوم منفی":"خنثی");
 if(K!=null&&Dd!=null)vote("استوکاستیک",K>Dd&&K<80?1:K<Dd&&K>20?-1:0,K>=80?"اشباع خرید":K<=20?"اشباع فروش":K>Dd?"K بالای D":"K زیر D");
 if(ADX!=null)vote("ADX/DMI",ADX>20?(PDI>MDI?1:-1):0,ADX>20?(PDI>MDI?"+DI غالب":"−DI غالب"):"بدون روند (ADX<۲۰)");
 if(ichi)vote("ایچیموکو",ichi.pos,ichi.pos>0?"بالای ابر":ichi.pos<0?"زیر ابر":"داخل ابر");
 if(b)vote("بولینگر",lastC>b[1]?1:lastC<b[1]?-1:0,lastC>b[1]?"بالای خط میانی":"زیر خط میانی");
 if(obvSl!=null)vote("OBV",Math.sign(obvSl),obvSl>0?"ورود حجم":"خروج حجم");
 if(MF!=null)vote("MFI",MF>60&&MF<80?1:MF<40&&MF>20?-1:0,MF>=80?"اشباع خرید":MF<=20?"اشباع فروش":"—");
 if(lr&&A)vote("شیب رگرسیون",Math.abs(lr.b*20)>0.5*A?Math.sign(lr.b):0,lr.b>0?"شیب مثبت":"شیب منفی");
 const pNet=pat.filter(p=>p.off<=1).reduce((s,p)=>s+p.s,0);if(pat.length)vote("الگوهای کندلی",Math.sign(pNet),pNet>0?"الگوی صعودی":pNet<0?"الگوی نزولی":"متعادل");
 const dNet=dv.reduce((s,d)=>s+d.s,0);if(dv.length)vote("واگرایی",Math.sign(dNet),dNet>0?"واگرایی مثبت":"واگرایی منفی");
 const vs=votes.length?votes.reduce((s,v)=>s+v.s,0)/votes.length:0;const sysScore=Math.round(50+50*Math.max(-1,Math.min(1,vs)));
 /* forecast: regression slope blended with ensemble tilt, band = ATR·√h (≈1σ) widened by regression residual */
 const fc=(()=>{const slope=lr?lr.b:0,adj=slope*0.6+vs*A*0.15,res=lr?lr.sd:0;const mk=H=>{const pts=[];for(let h=0;h<=H;h++){const mid=lastC+adj*h,w=h?A*Math.sqrt(h)+res*0.35*Math.sqrt(h/H):0;pts.push({x:n-1+h,lo:Math.max(0,mid-w),mid,hi:mid+w});}return pts;};
  const b5=mk(5),b20=mk(20);const r2=lr?Math.max(0,Math.min(1,lr.r2)):0;
  let pu=Math.exp(1.6*vs),pd=Math.exp(-1.6*vs),pn=(0.6+0.8*(1-r2))*(1-Math.min(1,Math.abs(vs)));const S=pu+pd+pn;pu/=S;pd/=S;pn/=S;
  const sum=p=>({mid:p.mid,lo:p.lo,hi:p.hi,ch:(p.mid/lastC-1)*100});return {b5,b20,h5:sum(b5[5]),h20:sum(b20[20]),up:pu,down:pd,neutral:pn,r2,slope:adj,verdict:pu>Math.max(pd,pn)?"صعودی":pd>Math.max(pu,pn)?"نزولی":"خنثی"};})();
 return {noOpen:!!opt.noOpen,n,last:lastC,prev,chg:(lastC/prev-1)*100,first:c[0],hasVol,closeOnly,e21,e50,e200,bb,rsi,macd,st,adx,atr:atrS,A,obv,mfi,ichi,lv,lr,lr20,
  R,Mh,Mm,Ms,macdX,K,Dd,ADX,PDI,MDI,MF,obvSl,pB,bw,squeeze,trend,trendTxt,strong,tScore,pat,dv,votes,vs,sysScore,fc};}

/* «وضعیت نمودار» text summary */
function summary(a,unit){if(!a)return"";const s=[];const u=unit?" "+unit:"";
 s.push(`${a.trendTxt}${a.trend?(a.strong?" و قوی":" و ضعیف"):""}${a.ADX!=null?` (ADX ${NF(a.ADX,1)})`:""}؛ آخرین قیمت ${NF(a.last)}${u} (${PCT(a.chg)} نسبت به کندل قبل).`);
 if(a.n>=50)s.push(`قیمت ${a.last>a.e50[a.n-1]?"بالای":"زیر"} EMA50${a.e200?` و ${a.last>a.e200[a.n-1]?"بالای":"زیر"} EMA200`:""} است${a.n>=50?`؛ EMA21 ${a.e21[a.n-1]>a.e50[a.n-1]?"بالای":"زیر"} EMA50`:""}.`);
 if(a.R!=null)s.push(`مومنتوم: RSI ${NF(a.R,1)}${a.R>=70?" (اشباع خرید)":a.R<=30?" (اشباع فروش)":""}، MACD ${a.Mh>0?"مثبت":"منفی"}${a.macdX>0?" با تقاطع صعودی تازه":a.macdX<0?" با تقاطع نزولی تازه":""}.`);
 s.push(`نوسان: ATR ${NF(a.A)} (${NF(a.A/a.last*100,2)}٪ قیمت)${a.squeeze?"؛ باندهای بولینگر فشرده‌اند و احتمال حرکت شدید بالاست":""}.`);
 const s0=a.lv.sup[0],r0=a.lv.res[0];if(s0||r0)s.push(`نزدیک‌ترین حمایت ${s0?NF(s0.p)+` (${PCT((s0.p/a.last-1)*100)})`:"—"} و مقاومت ${r0?NF(r0.p)+` (${PCT((r0.p/a.last-1)*100)})`:"—"}.`);
 if(a.pat.length)s.push("الگوها: "+a.pat.slice(0,3).map(p=>p.n+" — "+p.at).join("، ")+".");
 if(a.dv.length)s.push(a.dv.map(d=>d.n).join("، ")+".");
 if(a.closeOnly)s.push("داده فقط قیمت پایانی دارد؛ الگوهای کندلی و اندیکاتورهای حجمی محاسبه نشدند.");else if(a.noOpen)s.push("قیمت باز در داده نیست؛ الگوهای کندلی محاسبه نشدند.");else if(!a.hasVol)s.push("داده حجم ندارد؛ OBV و MFI محاسبه نشدند.");
 s.push(`جمع‌بندی رأی ${FA(a.votes.length)} اندیکاتور: امتیاز سیستم ${FA(a.sysScore)} از ۱۰۰ (${a.sysScore>=60?"متمایل به خرید":a.sysScore<=40?"متمایل به فروش":"خنثی"}).`);
 return s.join(" ");}

/* compact JSON for the AI */
function aiPayload(a,meta){const r=v=>v==null||!isFinite(v)?null:+(+v).toPrecision(6);return {
 نماد:meta.name,بازار:meta.market,تایم‌فریم:meta.tfLabel,واحد:meta.unit||null,تعداد_کندل:a.n,آخرین_قیمت:r(a.last),تغییر_درصد:r(a.chg),روند:a.trendTxt,قدرت_روند:a.strong?"قوی":"ضعیف",
 اندیکاتورها:{RSI14:r(a.R),MACD:{خط:r(a.Mm),سیگنال:r(a.Ms),هیستوگرام:r(a.Mh)},Stoch:{K:r(a.K),D:r(a.Dd)},ADX:{adx:r(a.ADX),pdi:r(a.PDI),mdi:r(a.MDI)},ATR14:r(a.A),MFI14:r(a.MF),OBV_شیب20:a.obvSl==null?null:Math.sign(a.obvSl),
  EMA21:r(a.e21[a.n-1]),EMA50:a.n>=50?r(a.e50[a.n-1]):null,EMA200:a.e200?r(a.e200[a.n-1]):null,بولینگر_درصدB:r(a.pB),بولینگر_پهنا:r(a.bw),ایچیموکو:a.ichi?{موقعیت:a.ichi.pos,تنکان_کیجون:a.ichi.tk,ابر_آینده:a.ichi.fut}:null},
 حمایت:a.lv.sup.slice(0,3).map(l=>r(l.p)),مقاومت:a.lv.res.slice(0,3).map(l=>r(l.p)),الگوها:a.pat.slice(0,4).map(p=>p.n),واگرایی:a.dv.map(d=>d.n),
 امتیاز_سیستم:a.sysScore,پیش‌بینی:{افق۵:{میانه:r(a.fc.h5.mid),پایین:r(a.fc.h5.lo),بالا:r(a.fc.h5.hi)},افق۲۰:{میانه:r(a.fc.h20.mid),پایین:r(a.fc.h20.lo),بالا:r(a.fc.h20.hi)},احتمال:{صعود:r(a.fc.up),خنثی:r(a.fc.neutral),نزول:r(a.fc.down)}},
 امتیاز_کاربر:meta.userScore!=null?meta.userScore:null};}
function aiPrompt(a,meta){return `تحلیل تکنیکال «${meta.name}» (${meta.market}، ${meta.tfLabel}). فقط از این داده‌های محاسبه‌شده استفاده کن و عدد نساز. فارسی و کوتاه بنویس: ۱) جمع‌بندی یک‌خطی روند ۲) سطوح کلیدی حمایت/مقاومت ۳) سناریوی صعودی و نزولی با سطح تأیید ۴) ورود، حد ضرر و هدف پیشنهادی با ریسک به ریوارد ۵) ریسک اصلی. داده: ${JSON.stringify(aiPayload(a,meta))}`;}

/* ---------------- aggregation (daily → weekly Sat-start / Jalali month) ---------------- */
function aggregate(k,mode){if(mode!=="W"&&mode!=="M")return k;const out=[];let cur=null,key=null;
 k.forEach(c=>{let kk;if(!isFinite(c.t))kk=null;else{const d=new Date(c.t);if(mode==="W"){const dow=(d.getUTCDay()+1)%7;/* Sat=0 */kk=Math.floor((c.t-dow*864e5)/864e5);}else{const j=g2j(d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate());kk=j.jy*12+j.jm;}}
  if(kk===null||kk!==key){if(cur)out.push(cur);key=kk;cur={t:c.t,o:c.o,h:c.h,l:c.l,c:c.c,v:c.v||0};}else{cur.h=Math.max(cur.h,c.h);cur.l=Math.min(cur.l,c.l);cur.c=c.c;cur.v+=c.v||0;}});
 if(cur)out.push(cur);return out;}
/* closes → pseudo candles (o = previous close) for close-only data */
function fromCloses(cl,ts){return cl.map((c,i)=>{const o=i?cl[i-1]:c;return {t:ts?ts[i]:NaN,o,h:Math.max(o,c),l:Math.min(o,c),c,v:0};});}
/* fix redenomination jumps (e.g. coin certificate ÷1000 on 1405/09/14): scale older bars by a power of ten */
function fixScale(k){for(let i=k.length-1;i>0;i--){const r=k[i-1].c/k[i].c;if(r>50||r<0.02){const f=Math.pow(10,Math.round(Math.log10(k[i].c/k[i-1].c)));for(let j=0;j<i;j++){const c=k[j];c.o*=f;c.h*=f;c.l*=f;c.c*=f;}}}return k;}

/* ---------------- network ---------------- */
async function jget(url,ms=9000){if(typeof fetch!=="function")throw new Error("fetch در دسترس نیست");const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);
 try{const r=await fetch(url,{signal:c.signal});if(!r.ok)throw new Error("HTTP "+r.status);return await r.json();}catch(e){if(e&&e.name==="AbortError")throw new Error("زمان تمام شد");throw e;}finally{clearTimeout(t);}}
/* direct first; public CORS relays only as a fallback for sites that do not send CORS headers */
async function jgetAny(url){const tries=[["مستقیم",url],["allorigins","https://api.allorigins.win/raw?url="+encodeURIComponent(url)],["corsproxy","https://corsproxy.io/?url="+encodeURIComponent(url)]];const errs=[];
 for(const [n,u] of tries){try{return {d:await jget(u),via:n};}catch(e){errs.push(n+": "+(e.message||"خطا"));}}throw new Error(errs.join(" · "));}

/* crypto */
const CTF=["5m","15m","1h","4h","1d","1w"],CTFL={"5m":"۵ دقیقه","15m":"۱۵ دقیقه","1h":"۱ ساعت","4h":"۴ ساعت","1d":"روزانه","1w":"هفتگی"};
const CPAIRS=["BTCUSDT","ETHUSDT","SOLUSDT","BNBUSDT","XRPUSDT","DOGEUSDT","ADAUSDT","TONUSDT","TRXUSDT","AVAXUSDT","LINKUSDT","DOTUSDT","LTCUSDT","BCHUSDT","NEARUSDT","SUIUSDT","APTUSDT","ARBUSDT","OPUSDT","ATOMUSDT","UNIUSDT","AAVEUSDT","PEPEUSDT","SHIBUSDT","FILUSDT","ETCUSDT","XLMUSDT","HBARUSDT","ICPUSDT","INJUSDT","RENDERUSDT","FETUSDT","TAOUSDT","SEIUSDT","TIAUSDT","WLDUSDT","ENAUSDT","ONDOUSDT","JUPUSDT","PAXGUSDT","ALGOUSDT","STRKUSDT","ZECUSDT","XMRUSDT"];
const normSym=s=>{s=toEn(s).toUpperCase().replace(/[^A-Z0-9]/g,"");if(!s)return"BTCUSDT";if(!/USDT$/.test(s))s+="USDT";return s;};
async function loadCrypto(sym,tf){const kl=(W.RCrypto&&W.RCrypto.klines)||(W.RChart&&W.RChart.klines);
 if(kl){const r=await kl(sym,tf,300);return {candles:r.k,src:r.src};}
 const m={"5m":"5m","15m":"15m","1h":"1h","4h":"4h","1d":"1d","1w":"1w"}[tf];const d=await jget(`https://data-api.binance.vision/api/v3/klines?symbol=${sym}&interval=${m}&limit=300`);
 return {candles:d.map(x=>({t:+x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4],v:+x[5]})),src:"Binance"};}

/* Tehran Stock Exchange */
const TSE_CDN="https://cdn.tsetmc.com/api";
const IDX=[{key:"total",sym:"شاخص کل",name:"شاخص کل بورس تهران"},{key:"eq",sym:"شاخص هم‌وزن",name:"شاخص کل هم‌وزن"},{key:"fara",sym:"شاخص فرابورس",name:"شاخص کل فرابورس"}];
const normFa=s=>String(s||"").replace(/ي/g,"ی").replace(/ك/g,"ک").replace(/\u200c/g," ").trim();
const insOf=link=>{const m=String(link||"").match(/instInfo\/(\d+)/);return m?m[1]:null;};
function tseBaked(){const B=W.BAKED||{},out=IDX.map(x=>({...x,kind:"idx"}));
 (B.picks||[]).forEach(p=>out.push({kind:"stock",sym:p.s,name:p.n,ins:insOf(p.link),cl:p.cl}));
 (B.yesterday||[]).forEach(y=>{if(!out.some(o=>o.sym===y[0]))out.push({kind:"stock",sym:y[0],name:y[2]||"",ins:null});});
 ((ST().watch)||[]).forEach(w=>{if(w&&w.s&&!out.some(o=>o.sym===w.s))out.push({kind:"stock",sym:w.s,name:w.n||"",ins:null});});return out;}
async function tseSearch(q){q=normFa(q);if(!q)return[];let r=null;
 try{if(W.RMarket&&W.RMarket.search){r=await W.RMarket.search(q);}}catch(e){r=null;}
 if(!r){const {d}=await jgetAny(`${TSE_CDN}/Instrument/GetInstrumentSearch/${encodeURIComponent(q)}`);r=(d.instrumentSearch||d.InstrumentSearch||[]).map(x=>({ins:String(x.insCode),sym:normFa(x.lVal18AFC),name:normFa(x.lVal30),del:x.lastDate===0&&x.flow===0}));}
 return (r||[]).filter(x=>x.ins&&x.sym&&!x.del).slice(0,12).map(x=>({kind:"stock",sym:x.sym,name:x.name,ins:x.ins}));}
async function tseHistory(item){/* returns daily candles + src/note */
 if(item.kind==="idx"){const H=(W.TSEH||{})[item.key]||[];if(H.length<5)throw new Error("تاریخچه شاخص موجود نیست");
  const k=H.map((r,i)=>{const t=parseDate(r[0]),c=+r[1],o=i?+H[i-1][1]:c;return {t,o,h:Math.max(+r[2]||c,o,c),l:Math.min(+r[3]||c,o,c),c,v:0};});
  return {candles:k,noOpen:true,src:"ذخیره‌شده",note:`تاریخچه روزانه شاخص (${FA(H.length)} روز، به‌روز تا ${ESC((W.TSEH||{}).asOf||"")}). قیمت باز روزانه در دسترس نیست و برابر پایانی روز قبل در نظر گرفته شده.`,baked:true};}
 let ins=item.ins;if(!ins){try{const r=await tseSearch(item.sym);const m=r.find(x=>normFa(x.sym)===normFa(item.sym))||r[0];if(m)ins=m.ins;}catch(e){}}
 let err="";if(ins){try{const {d,via}=await jgetAny(`${TSE_CDN}/ClosingPrice/GetClosingPriceDailyList/${ins}/0`);const l=(d.closingPriceDaily||[]).filter(x=>+x.pClosing>0);
   if(l.length<2)throw new Error("داده خالی");const k=l.map(x=>{const c=+x.pClosing,o=+x.priceFirst||c;return {t:parseDate(+x.dEven),o,h:Math.max(+x.priceMax||c,o,c),l:Math.min(+x.priceMin||c,o,c),c,v:+x.qTotTran5J||0};}).sort((a,b)=>a.t-b.t);
   item.ins=ins;return {candles:k,src:"TSETMC"+(via==="مستقیم"?"":" ("+via+")"),note:""};}catch(e){err=e.message||"خطا";}}
 const bk=tseBaked().find(x=>x.sym===item.sym&&x.cl);if(bk&&bk.cl&&bk.cl.length>4)return {candles:fromCloses(bk.cl),closeOnly:true,src:"ذخیره‌شده",note:`${NOLIVE}؛ ${FA(bk.cl.length)} قیمت پایانی ذخیره‌شده (${ESC((W.BAKED||{}).asOf||"")}) بدون تاریخ نمایش داده می‌شود.`,baked:true};
 throw new Error(NOLIVE+(err?" — "+err:ins?"":" — کد نماد پیدا نشد"));}

/* IME deposit certificates (BCERT in tabs2.js): daily OHLCV from rahavard365 light-bars through cert_px.js (relay chain),
   falling back to the candles baked in cert_hist.js (generated from the same API), so a chart always appears.
   If the cert tab has a newer live price (CL) than the last bar, today's bar is extended with it. */
const CERT_SLUG={gold:"ime_certificate_gold_bars",silver:"ime_certificate_silver_bars",coin:"ime_certificate_coin"};
const certList=()=>((W.BCERT||{}).list||[]);
function certLive(k){try{return typeof CL!=="undefined"&&CL[k]?CL[k]:null;}catch(e){return null;}}
function mergeLive(k,c){const L=certLive(c.k);if(!L||!(L.pc>0)||!L.at||!k.length)return false;const last=k[k.length-1];
 const day=t=>new Date(t+12600e3).toISOString().slice(0,10);/* Tehran calendar day */
 if(L.at<=last.t)return false;if(day(L.at)===day(last.t)){last.c=L.pc;last.h=Math.max(last.h,L.pc);last.l=Math.min(last.l,L.pc);return true;}
 k.push({t:L.at,o:L.pc,h:L.hi||L.pc,l:L.lo||L.pc,c:L.pc,v:0});return true;}
async function certHistory(c){const P=W.RCertPx;let r=null,err="";
 if(P){try{r=await P.history(c.k);}catch(e){err=e.message||"خطا";}}
 if(!r&&P){const k=P.baked(c.k);if(k)r={candles:k,src:"ذخیره‌شده (ره‌آورد ۳۶۵)",baked:true,err};}
 if(!r)throw new Error(`تاریخچه روزانه «${c.n}» در دسترس نیست${err?" ("+err+")":""}. قیمت فعلی: ${NF(c.pc,0)} تومان. اگر تاریخچه را داری از بخش «نمودار از فایل اکسل» بارگذاری کن.`);
 const k=r.candles.map(x=>({...x}));const merged=mergeLive(k,c);const H=W.CERT_HIST||{};
 const note=`قیمت هر گواهی به تومان (${ESC(c.u||"")})؛ کندل روزانه بر پایه آخرین معامله هر روز، با حجم. `+(r.baked?`${NOLIVE}؛ ${FA(k.length)} کندل ذخیره‌شده تا ${ESC(H.asOfFa||H.asOf||"")} از ره‌آورد ۳۶۵.`:`${FA(k.length)} روز معاملاتی اخیر.`)+(merged?" کندل امروز با قیمت زنده تابلو به‌روز شد.":"");
 return {candles:k,src:r.src,note,baked:!!r.baked};}

/* ---------------- spreadsheet / CSV import ---------------- */
const XLSX_SRC=["https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js","https://unpkg.com/xlsx@0.18.5/dist/xlsx.full.min.js","xlsx.full.min.js"];
let xlsxP=null;
function loadXLSX(){if(W.XLSX&&W.XLSX.read)return Promise.resolve(W.XLSX);if(xlsxP)return xlsxP;
 xlsxP=(async()=>{const errs=[];for(const src of XLSX_SRC){try{await new Promise((res,rej)=>{const s=D.createElement("script");s.src=src;s.async=true;const t=setTimeout(()=>{s.remove();rej(new Error("زمان تمام شد"));},15000);
   s.onload=()=>{clearTimeout(t);W.XLSX&&W.XLSX.read?res():rej(new Error("بارگذاری ناقص"));};s.onerror=()=>{clearTimeout(t);s.remove();rej(new Error("بارگذاری نشد"));};(D.head||D.documentElement).appendChild(s);});return W.XLSX;}catch(e){errs.push(src.split("/")[2]||src+": "+e.message);}}
  xlsxP=null;throw new Error("کتابخانه SheetJS بارگذاری نشد ("+errs.join("، ")+"). فایل را به CSV ذخیره کن و دوباره بارگذاری کن.");})();return xlsxP;}
function parseCSV(text){text=String(text||"").replace(/^\uFEFF/,"");const first=text.split(/\r?\n/).find(l=>l.trim())||"";
 const delim=[",",";","\t","|"].map(d=>[d,first.split(d).length]).sort((a,b)=>b[1]-a[1])[0][0];const rows=[];let row=[],cell="",q=false;
 for(let i=0;i<text.length;i++){const ch=text[i];if(q){if(ch==='"'){if(text[i+1]==='"'){cell+='"';i++;}else q=false;}else cell+=ch;continue;}
  if(ch==='"'&&cell==="")q=true;else if(ch===delim){row.push(cell);cell="";}else if(ch==="\n"||ch==="\r"){if(ch==="\r"&&text[i+1]==="\n")i++;row.push(cell);cell="";if(row.some(x=>x.trim()!==""))rows.push(row);row=[];}else cell+=ch;}
 row.push(cell);if(row.some(x=>x.trim()!==""))rows.push(row);return rows.map(r=>r.map(x=>x.trim()));}
const ROLES=[["date","تاریخ"],["open","باز"],["high","بالا"],["low","پایین"],["close","پایانی"],["volume","حجم"]];
const RX={date:/date|time|day|تاریخ|زمان|روز/i,open:/^open|open$|^o$|باز|اولین|first/i,high:/high|^h$|max|بالا|بیشترین|سقف/i,low:/low|^l$|min|پایین|کمترین|کف/i,
 close:/close|^c$|پایانی|آخرین|last|price|قیمت|adj/i,volume:/vol|حجم|تعداد/i};
/* find header row + auto-map columns; rows = array of arrays */
function detectCols(rows){const head=Math.max(0,rows.slice(0,10).findIndex(r=>r.filter(x=>x!=null&&String(x).trim()!==""&&!isFinite(num(x))&&!isFinite(parseDate(x))).length>=2));
 const H=(rows[head]||[]).map(x=>String(x==null?"":x).trim());const map={},used=new Set();const ncol=Math.max(...rows.slice(head,head+20).map(r=>r.length),0);
 const hasHead=H.some(h=>h&&!isFinite(num(h))&&!isFinite(parseDate(h)));
 if(hasHead){/* prefer specific close words over generic «قیمت» */
  ["date","volume","open","high","low"].forEach(r=>{const i=H.findIndex((h,j)=>!used.has(j)&&RX[r].test(h));if(i>=0){map[r]=i;used.add(i);}});
  let ci=H.findIndex((h,j)=>!used.has(j)&&/close|پایانی|last|آخرین/i.test(h));if(ci<0)ci=H.findIndex((h,j)=>!used.has(j)&&RX.close.test(h));if(ci>=0){map.close=ci;used.add(ci);}}
 const body=rows.slice(hasHead?head+1:head,(hasHead?head+1:head)+30);
 if(map.date==null){for(let j=0;j<ncol;j++){if(used.has(j))continue;const ok=body.filter(r=>isFinite(parseDate(r[j]))).length;if(ok>=Math.max(2,body.length*0.7)){map.date=j;used.add(j);break;}}}
 if(map.close==null){const numCols=[];for(let j=0;j<ncol;j++){if(used.has(j))continue;if(body.filter(r=>isFinite(num(r[j]))).length>=Math.max(2,body.length*0.7))numCols.push(j);}
  if(numCols.length>=4&&map.open==null){[map.open,map.high,map.low,map.close]=numCols;if(numCols[4]!=null)map.volume=numCols[4];}else if(numCols.length)map.close=numCols[0];}
 return {head:hasHead?head:-1,headers:hasHead?H:Array.from({length:ncol},(_,j)=>"ستون "+FA(j+1)),map,ncol};}
function buildCandles(rows,det,map){map=map||det.map;const start=det.head+1,out=[],bad=[];if(map.close==null)throw new Error("ستون قیمت پایانی مشخص نیست");
 for(let i=start;i<rows.length;i++){const r=rows[i];if(!r)continue;const c=num(r[map.close]);if(!isFinite(c)||c<=0){if(r.some(x=>x!=null&&String(x).trim()!==""))bad.push(i+1);continue;}
  const t=map.date!=null?parseDate(r[map.date]):NaN;let o=map.open!=null?num(r[map.open]):NaN,h=map.high!=null?num(r[map.high]):NaN,l=map.low!=null?num(r[map.low]):NaN;const v=map.volume!=null?num(r[map.volume]):0;
  out.push({t,o,h,l,c,v:isFinite(v)&&v>0?v:0});}
 if(out.length<2)throw new Error("ردیف معتبر کافی پیدا نشد");
 const dated=out.filter(x=>isFinite(x.t)).length>=out.length*0.8;let reversed=false;
 if(dated){const f=out.find(x=>isFinite(x.t)),l=[...out].reverse().find(x=>isFinite(x.t));if(f&&l&&f.t>l.t){out.reverse();reversed=true;}out.sort((a,b)=>(isFinite(a.t)?a.t:0)-(isFinite(b.t)?b.t:0));}
 else out.forEach(x=>x.t=NaN);
 const closeOnly=map.open==null&&map.high==null&&map.low==null;
 out.forEach((x,i)=>{const pc=i?out[i-1].c:x.c;if(!isFinite(x.o))x.o=closeOnly?pc:(isFinite(x.h)&&isFinite(x.l)?pc:x.c);if(!isFinite(x.h))x.h=Math.max(x.o,x.c);if(!isFinite(x.l))x.l=Math.min(x.o,x.c);x.h=Math.max(x.h,x.o,x.c);x.l=Math.min(x.l,x.o,x.c);});
 return {candles:out,closeOnly,dated,reversed,skipped:bad.length};}
function sampleCSV(){const rows=["تاریخ,باز,بالا,پایین,پایانی,حجم"];let p=10000;let j={jy:1405,jm:7,jd:1};
 for(let i=0;i<40;i++){const drift=Math.sin(i/5)*120+i*12,o=p,c=Math.round(10000+drift+(i%3-1)*40),h=Math.max(o,c)+60+(i%4)*15,l=Math.min(o,c)-55-(i%5)*10;
  rows.push(`${j.jy}/${String(j.jm).padStart(2,"0")}/${String(j.jd).padStart(2,"0")},${o},${h},${l},${c},${150000+((i*7919)%90000)}`);p=c;j.jd++;if(j.jd>30){j.jd=1;j.jm++;}}
 return "\uFEFF"+rows.join("\r\n")+"\r\n";}

/* ---------------- storage (RStore ns "ta", localStorage fallback) ---------------- */
const store={get(k,d){try{if(W.RStore&&W.RStore.ns)return W.RStore.ns("ta").get(k,d);}catch(e){}try{const v=localStorage.getItem("romon.ta."+k);return v==null?d:JSON.parse(v);}catch(e){return d;}},
 set(k,v){try{if(W.RStore&&W.RStore.ns)return W.RStore.ns("ta").set(k,v);}catch(e){}try{localStorage.setItem("romon.ta."+k,JSON.stringify(v));}catch(e){}}};

/* ---------------- UI ---------------- */
const FACTORS=[["trend","روند"],["sr","حمایت/مقاومت"],["vol","حجم"],["pat","الگوها"],["ind","اندیکاتورها"],["fund","فاندامنتال"],["rr","ریسک به ریوارد"]];
const DEFW={trend:3,sr:2,vol:1,pat:1,ind:2,fund:2,rr:3};
const TA={seg:"crypto",sel:{crypto:{sym:"BTCUSDT",tf:"4h"},tse:{kind:"idx",key:"total",sym:"شاخص کل",name:"شاخص کل بورس تهران",tf:"D"},cert:{k:"gold",tf:"D"}},
 ovl:{ema:true,bb:true,lv:true,fc:20},inds:[],indsBy:{},node:null,ws:{},req:0,file:null,sugT:0};
(function restore(){const u=store.get("ui",null);if(u&&typeof u==="object"){if(["crypto","tse","cert"].includes(u.seg))TA.seg=u.seg;if(u.sel)["crypto","tse","cert"].forEach(s=>{if(u.sel[s])TA.sel[s]=Object.assign(TA.sel[s],u.sel[s]);});if(u.ovl)Object.assign(TA.ovl,u.ovl);if(Array.isArray(u.inds))TA.inds=u.inds.filter(x=>x&&INDS[x.id]).slice(0,10);}
 const by=store.get("indsBy",null);if(by&&typeof by==="object")Object.keys(by).forEach(k=>{if(Array.isArray(by[k]))TA.indsBy[k]=by[k].filter(x=>x&&INDS[x.id]).slice(0,10);});})();
const saveUI=()=>store.set("ui",{seg:TA.seg,sel:TA.sel,ovl:TA.ovl,inds:TA.inds});
const SEGS=[["cert","گواهی سپرده"],["tse","بورس تهران"],["crypto","کریپتو"]];
const TFS={crypto:CTF.map(t=>[t,CTFL[t]]),tse:[["D","روزانه"],["W","هفتگی"],["M","ماهانه"]],cert:[["D","روزانه"],["W","هفتگی"],["M","ماهانه"]]};
const tfMap={D:"1d",W:"1w",M:"1M"};

function css(){if(byId("ta-css"))return;const s=D.createElement("style");s.id="ta-css";s.textContent=`
#view>#taHost,#view>.ta-host{grid-column:1/-1}
.ta-app{display:flex;flex-direction:column;gap:var(--sp3,12px)}
.ta-seg{display:flex;gap:4px;padding:4px;background:var(--s2,#1a2230);border:1px solid var(--line,#222b3a);border-radius:var(--r-pill,999px);overflow-x:auto;scrollbar-width:none}
.ta-seg button{flex:1 0 auto;min-height:44px;padding:0 14px;border:0;border-radius:var(--r-pill,999px);background:none;color:var(--mut,#9aa6b8);font:inherit;font-size:var(--fs-sm,14px);cursor:pointer}
.ta-seg button.on{background:var(--acc-fill,#6366f1);color:var(--on-acc,#fff);font-weight:600}
.ta-ctl{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.ta-search{position:relative;flex:1 1 240px;max-width:460px;display:flex;gap:6px}
.ta-search input{flex:1 1 auto;min-width:0;min-height:44px;background:var(--s2);color:var(--tx);border:1px solid var(--line);border-radius:var(--r-m,10px);padding:0 12px;font:inherit;font-size:16px}
.ta-search>button,.ta-btn{min-height:44px;min-width:44px;padding:0 12px;border-radius:var(--r-m,10px);border:1px solid var(--line);background:var(--s2);color:var(--tx);font:inherit;font-size:var(--fs-sm,14px);cursor:pointer}
.ta-btn.pri{background:var(--acc-fill,#6366f1);border-color:transparent;color:var(--on-acc,#fff);font-weight:600}
.ta-sug{position:absolute;top:calc(100% + 4px);inset-inline:0;z-index:50;background:var(--s1,#121924);border:1px solid var(--line-strong,#334);border-radius:var(--r-m,10px);box-shadow:0 8px 24px rgba(0,0,0,.35);max-height:320px;overflow:auto;display:none}
.ta-sug.on{display:block}.ta-sug button{display:flex;width:100%;justify-content:space-between;gap:8px;align-items:center;min-height:44px;padding:6px 12px;border:0;border-bottom:1px solid var(--line);background:none;color:var(--tx);font:inherit;font-size:var(--fs-sm,14px);text-align:start;cursor:pointer}
.ta-sug button:hover,.ta-sug button:focus-visible{background:var(--s2)}.ta-sug small{color:var(--mut)}.ta-sug .hd{padding:6px 12px;font-size:12px;color:var(--mut)}
.ta-app .tfs{margin:0;flex:1 1 auto}
.ta-head{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center}.ta-head b{font-size:1.05rem}.ta-note{color:var(--mut);font-size:var(--fs-cap,12px);line-height:1.6;flex-basis:100%}
.ta-ovl{display:flex;flex-wrap:wrap;gap:6px}.ta-ovl button{min-height:44px;padding:0 12px;border-radius:var(--r-pill,999px);border:1px solid var(--line);background:var(--s2);color:var(--mut);font:inherit;font-size:13px;cursor:pointer}.ta-ovl button.on{color:var(--tx);border-color:var(--acc,#a5b4fc)}
.ta-cols{display:grid;grid-template-columns:minmax(0,1fr);gap:var(--sp3,12px)}
@media(min-width:768px){.ta-cols{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(min-width:1200px){.ta-cols{grid-template-columns:repeat(3,minmax(0,1fr))}.ta-cols .ta-wide{grid-column:span 2}}
.ta-box{background:var(--s2,#1a2230);border:1px solid var(--line);border-radius:var(--r-m,12px);padding:12px;min-width:0}
.ta-box h4{margin:0 0 8px;font-size:var(--fs-sm,14px);font-weight:600;color:var(--tx)}
.ta-ind{display:grid;gap:2px}.ta-ind .r{display:grid;grid-template-columns:minmax(84px,auto) 1fr auto;gap:8px;align-items:center;min-height:36px;border-bottom:1px solid var(--line);font-size:13px}.ta-ind .r:last-child{border-bottom:0}
.ta-ind .r span:nth-child(2){color:var(--mut);direction:rtl;overflow-wrap:anywhere}
.ta-chip{display:inline-block;padding:2px 8px;border-radius:999px;font-size:12px;white-space:nowrap;background:var(--s1);color:var(--mut)}.ta-chip.up{background:var(--up-soft,rgba(52,211,153,.15));color:var(--up)}.ta-chip.dn{background:var(--dn-soft,rgba(248,113,113,.15));color:var(--dn)}
.ta-state p{margin:0;line-height:1.9;font-size:14px}
.ta-prob{display:grid;gap:6px;margin:8px 0}.ta-prob .p{display:grid;grid-template-columns:52px 1fr 48px;gap:8px;align-items:center;font-size:13px}.ta-prob .bar{height:10px;border-radius:5px;background:var(--s1);overflow:hidden}.ta-prob .bar i{display:block;height:100%}
.ta-fc table,.ta-lv table{width:100%;font-size:13px}.ta-disc{display:block;margin-top:8px;padding:8px;border-radius:8px;background:var(--warn-soft,rgba(251,191,36,.12));color:var(--warn,#fbbf24);font-size:12px;line-height:1.7}
.ta-fc details{margin-top:6px;font-size:12px;color:var(--mut)}.ta-fc summary{min-height:44px;display:flex;align-items:center;cursor:pointer}
.ta-ai-out{margin-top:8px;font-size:14px;line-height:1.9}.ta-ai-out:empty{display:none}.ta-ai .acts{margin-top:0}.ta-ai .ask{margin-top:0}
.ta-score .f{display:grid;grid-template-columns:minmax(90px,1fr) minmax(90px,2fr) 34px 64px;gap:6px;align-items:center;min-height:44px;font-size:13px}
.ta-score input[type=range]{width:100%;min-height:44px;accent-color:var(--acc-fill,#6366f1)}.ta-score select{min-height:44px;background:var(--s1);color:var(--tx);border:1px solid var(--line);border-radius:8px;font:inherit;font-size:13px}
.ta-score .sc{display:flex;gap:10px;flex-wrap:wrap;margin:8px 0}.ta-score .sc div{flex:1 1 120px;background:var(--s1);border-radius:10px;padding:8px;text-align:center}.ta-score .sc b{display:block;font-size:1.5rem}
.ta-score textarea{min-height:64px;font-size:16px}.ta-saved{margin-top:8px;font-size:13px}.ta-saved .it{display:flex;gap:8px;align-items:center;justify-content:space-between;min-height:44px;border-bottom:1px solid var(--line)}.ta-saved .it small{color:var(--mut)}
.ta-file{border-top:1px dashed var(--line);padding-top:12px}.ta-file h3{margin:0 0 8px;font-size:var(--fs-h3,16px)}
.ta-drop{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.ta-drop input[type=file]{min-height:44px;max-width:100%;font:inherit;font-size:14px;color:var(--tx)}
.ta-map{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px;margin:8px 0}.ta-map label{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--mut)}.ta-map select{min-height:44px;background:var(--s2);color:var(--tx);border:1px solid var(--line);border-radius:8px;font:inherit;font-size:14px}
.ta-prev{overflow:auto;max-height:180px;font-size:12px;margin:6px 0}.ta-prev table{border-collapse:collapse}.ta-prev td,.ta-prev th{padding:4px 8px;border-bottom:1px solid var(--line);white-space:nowrap}
.ta-msg{color:var(--mut);font-size:13px;line-height:1.8}.ta-msg.err{color:var(--warn,#fbbf24)}
.ta-ws .mx-cv{height:calc(clamp(300px,46vh,460px) + var(--rcp,0) * 88px)}@media(min-width:768px){.ta-ws .mx-cv{height:calc(440px + var(--rcp,0) * 110px)}}@media(min-width:1200px){.ta-ws .mx-cv{height:calc(480px + var(--rcp,0) * 110px)}}
/* ---- chart frame + TradingView-style tools ---- */
.ta-cf{display:flex;flex-direction:column;gap:6px;min-width:0}
.ta-cf .rc-fs{display:none}.ta-cf .rc-wrap .rc-bar{display:none}
.ta-cbar{display:flex;gap:6px;align-items:center;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}.ta-cbar::-webkit-scrollbar{display:none}
.ta-cbar .tfs{display:flex;gap:4px;flex:0 0 auto;margin:0;flex-wrap:nowrap}.ta-cbar .tfs .tf{min-height:44px;white-space:nowrap}
.ta-cb{flex:0 0 auto;display:inline-flex;align-items:center;gap:6px;min-height:44px;min-width:44px;padding:0 12px;border-radius:var(--r-m,12px);border:1px solid var(--line);background:var(--s2);color:var(--tx);font:inherit;font-size:var(--fs-sm,13px);white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent}
.ta-cb.on{border-color:var(--acc,#a5b4fc);background:var(--acc-soft,rgba(165,180,252,.16));color:var(--acc,#a5b4fc)}
.ta-cb b.ta-icnt:not(:empty){min-width:20px;height:20px;padding:0 5px;border-radius:999px;background:var(--acc-fill,#6366f1);color:var(--on-acc,#fff);font-size:12px;display:inline-grid;place-items:center}
.ta-tb{display:flex;gap:4px;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:thin;-webkit-overflow-scrolling:touch;padding:4px;border:1px solid var(--line);border-radius:var(--r-m,12px);background:var(--bg,#0b0f17)}
.ta-cf:not(.ta-fs) .ta-tb{position:sticky;top:var(--ta-top,0px);z-index:6;box-shadow:0 6px 14px -10px rgba(0,0,0,.5)}
.ta-tl{flex:0 0 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-width:60px;max-width:84px;min-height:54px;padding:4px 6px;border-radius:10px;border:1px solid transparent;background:none;color:var(--tx);font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.ta-tl small{font-size:12px;line-height:1.25;color:var(--mut);text-align:center;white-space:normal}
.ta-tl.on{background:var(--acc-soft,rgba(165,180,252,.16));border-color:var(--acc,#a5b4fc);color:var(--acc,#a5b4fc)}.ta-tl.on small{color:var(--tx)}
.ta-tl:disabled{opacity:.4;cursor:default}.ta-tl:not(:disabled):active{transform:scale(.96)}
.ta-tsep{flex:0 0 1px;align-self:stretch;margin:6px 2px;background:var(--line)}
.ta-hint{font-size:12px;line-height:1.6;color:var(--mut);min-height:19px}
.ta-chart{position:relative;min-width:0}.ta-cf .mx-cvbox{position:relative}
.ta-ov{position:absolute;left:0;top:0;display:block;touch-action:pan-y;cursor:crosshair;outline:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;border-radius:var(--r-m,12px)}
.ta-ov.ta-lock{touch-action:none}.ta-ov:focus-visible{box-shadow:0 0 0 2px var(--acc,#a5b4fc)}
.ta-chips{display:flex;flex-wrap:wrap;gap:6px}.ta-chips:empty{display:none}
.ta-ichip{display:inline-flex;align-items:center;min-height:44px;border-radius:999px;border:1px solid var(--line);background:var(--s2);font-size:13px;overflow:hidden}
.ta-ichip button{min-height:44px;min-width:44px;border:0;background:none;color:var(--mut);font:inherit;cursor:pointer}.ta-ichip .ta-ichn{display:inline-flex;align-items:center;gap:6px;color:var(--tx);padding:0 4px 0 12px}
.ta-ichip i{width:10px;height:10px;border-radius:50%;display:inline-block}
.ta-sheet{position:fixed;inset:0;z-index:9500}.ta-sheet[hidden]{display:none}
.ta-shbg{position:absolute;inset:0;background:var(--scrim,rgba(0,0,0,.55))}
.ta-shp{position:absolute;inset-inline:0;bottom:0;max-height:84dvh;max-height:84vh;overflow:auto;overscroll-behavior:contain;background:var(--s1,#121924);border:1px solid var(--line);border-radius:18px 18px 0 0;padding:12px 14px calc(16px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:10px}
@media(min-width:768px){.ta-shp{inset-inline:auto;left:50%;transform:translateX(-50%);bottom:24px;width:560px;border-radius:18px}}
.ta-shh{display:flex;align-items:center;gap:8px;position:sticky;top:-12px;background:var(--s1,#121924);padding:4px 0;z-index:1}.ta-shh b{font-size:var(--fs-h3,16px)}.ta-shh small{flex:1;color:var(--mut);font-size:12px}
.ta-shq{min-height:44px;width:100%;box-sizing:border-box;background:var(--s2);color:var(--tx);border:1px solid var(--line);border-radius:var(--r-m,12px);padding:0 12px;font:inherit;font-size:16px}
.ta-shp h5{margin:6px 0 2px;font-size:12px;color:var(--mut);font-weight:600}
.ta-ci{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;min-height:48px;padding:6px 10px;border:0;border-bottom:1px solid var(--line);background:none;color:var(--tx);font:inherit;font-size:14px;text-align:start;cursor:pointer}
.ta-ci small{color:var(--mut);font-size:12px}.ta-ci i{font-style:normal;font-size:18px;color:var(--acc,#a5b4fc);min-width:32px;text-align:center}
.ta-ar{border:1px solid var(--line);border-radius:var(--r-m,12px);padding:8px;background:var(--s2);margin-bottom:6px}
.ta-arh{display:flex;align-items:center;gap:8px}.ta-arh b{flex:1;font-size:14px}.ta-arh small{color:var(--mut);font-size:12px}
.ta-arh input[type=color]{width:44px;height:44px;padding:2px;border:1px solid var(--line);border-radius:10px;background:var(--s1)}.ta-sw{width:18px;height:18px;border-radius:50%;margin:0 12px}
.ta-arp{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}.ta-arp label{display:flex;flex-direction:column;gap:4px;font-size:12px;color:var(--mut)}
.ta-arp input{width:88px;min-height:44px;background:var(--s1);color:var(--tx);border:1px solid var(--line);border-radius:8px;font:inherit;font-size:16px;padding:0 8px}
/* full screen (landscape friendly) */
body.ta-noscroll{overflow:hidden}
.ta-cf.ta-fs{position:fixed;inset:0;z-index:9000;margin:0;background:var(--bg,#0b0f17);height:100vh;height:100dvh;box-sizing:border-box;padding:max(6px,env(safe-area-inset-top)) max(6px,env(safe-area-inset-right)) max(6px,env(safe-area-inset-bottom)) max(6px,env(safe-area-inset-left));gap:4px}
.ta-cf.ta-fs .ta-chart{flex:1 1 auto;min-height:0;display:flex;flex-direction:column}
.ta-cf.ta-fs .rc-wrap{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;padding:0;background:none}
.ta-cf.ta-fs .mx-cvbox{flex:1 1 auto;min-height:160px}.ta-cf.ta-fs .mx-cv{position:absolute;inset:0;width:100%;height:100%!important}
.ta-cf.ta-fs .rc-legend,.ta-cf.ta-fs .rc-bar{display:none}.ta-cf.ta-fs .ta-chips{flex-wrap:nowrap;overflow-x:auto}
.ta-cf.ta-fs .ta-tl{min-height:48px}
@media (orientation:landscape) and (max-height:560px){
 .ta-cf.ta-fs{display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;column-gap:6px;row-gap:4px}
 .ta-cf.ta-fs .ta-tb{grid-column:1;grid-row:1/-1;flex-direction:column;overflow-y:auto;overflow-x:hidden;max-height:100%}
 .ta-cf.ta-fs .ta-tb .ta-tl{min-width:58px;min-height:44px}.ta-cf.ta-fs .ta-tsep{flex:0 0 1px;margin:2px 6px}
 .ta-cf.ta-fs .ta-cbar{grid-column:2;grid-row:1}.ta-cf.ta-fs .ta-chart{grid-column:2;grid-row:2}.ta-cf.ta-fs .ta-chips{grid-column:2;grid-row:3}.ta-cf.ta-fs .ta-chips .ta-ichip,.ta-cf.ta-fs .ta-chips .ta-ichip button{min-height:36px}
 .ta-cf.ta-fs .ta-hint{display:none}}
@media(max-width:420px){.ta-score .f{grid-template-columns:1fr 34px 64px}.ta-score .f input[type=range]{grid-column:1/-1;grid-row:2}}
`;(D.head||D.documentElement).appendChild(s);}

/* ================= chart tools (TradingView-style, touch first) =================
 * One transparent overlay canvas sits exactly on top of the RChart canvas and owns every gesture (Pointer Events: touch,
 * pen and mouse alike). RChart still renders candles/indicators/crosshair; the overlay renders the user's drawings,
 * selection handles and the in-progress preview, re-painted whenever RChart repaints (hooked on chart.state.geo).
 * Cursor tool: 1 finger = pan, 2 fingers = pinch zoom + pan, long-press = crosshair with OHLC, tap = select drawing,
 * drag a selected drawing's handle = edit that point, drag its body = move it, double-tap empty = reset view.
 * Drawing tools: tap-tap (one tap per point) or press-drag-release; channel / Fibonacci extension need a 3rd point.
 * Drawings are stored per symbol (timeframe-independent: points carry the bar time) in RStore ns "ta" → "draw". */
const TOOLS=[["cursor","نشانگر",0],["trend","خط روند",2],["hline","خط افقی",1],["vline","خط عمودی",1],["ray","اشعه",2],["channel","کانال موازی",3],
 ["rect","مستطیل",2],["fib","فیبوناچی اصلاحی",2],["fibext","فیبوناچی گسترشی",3],["text","متن",1],["measure","اندازه‌گیری",2]];
const NEED=Object.fromEntries(TOOLS.map(t=>[t[0],t[2]]));const TOOLN=Object.fromEntries(TOOLS.map(t=>[t[0],t[1]]));
const FIBR=[0,0.236,0.382,0.5,0.618,0.786,1],FIBX=[0,0.382,0.618,1,1.272,1.618,2,2.618];
const FIBC=["#94a3b8","#f87171","#fb923c","#facc15","#34d399","#22d3ee","#94a3b8","#c084fc"];
const SVG=p=>`<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const ICO={cursor:'<path d="M5 2.5l10 7.2-4.4 1 2.6 5.3-2 .9-2.6-5.3L5 15z"/>',trend:'<path d="M3.5 16.5L16.5 3.5"/><circle cx="3.5" cy="16.5" r="1.6"/><circle cx="16.5" cy="3.5" r="1.6"/>',
 hline:'<path d="M1.5 10h17"/><circle cx="10" cy="10" r="1.6"/>',vline:'<path d="M10 1.5v17"/><circle cx="10" cy="10" r="1.6"/>',ray:'<path d="M3.5 16.5L17 4"/><path d="M12.5 4H17v4.5"/><circle cx="3.5" cy="16.5" r="1.6"/>',
 channel:'<path d="M2 12.5L12.5 3"/><path d="M7.5 17L18 7.5"/><path d="M4.8 14.8L15.3 5.3" stroke-dasharray="1.5 2"/>',rect:'<rect x="3" y="5" width="14" height="10" rx="1"/>',
 fib:'<path d="M2 3.5h16M2 7.5h16M2 10.5h16M2 13.5h16M2 16.5h16" stroke-width="1.3"/>',fibext:'<path d="M2 17l5-9 4 5" stroke-dasharray="1.6 1.8"/><path d="M11 4h7M11 8h7M11 13h7M11 17h7" stroke-width="1.3"/>',
 text:'<path d="M4 4h12M10 4v13M7.5 17h5"/>',measure:'<path d="M10 2.5v15M6.5 6L10 2.5 13.5 6M6.5 14l3.5 3.5 3.5-3.5"/>',
 del:'<path d="M3.5 5.5h13M8 5.5V3.5h4v2M5.5 5.5l.8 11h7.4l.8-11"/>',clear:'<path d="M3.5 5.5h13M8 5.5V3.5h4v2M5.5 5.5l.8 11h7.4l.8-11"/><path d="M8.2 9l3.6 4.5M11.8 9l-3.6 4.5"/>',
 undo:'<path d="M7 3.5L3 7.5l4 4"/><path d="M3 7.5h9a4.5 4.5 0 010 9H8"/>',magnet:'<path d="M5 3v7a5 5 0 0010 0V3"/><path d="M5 6h3M12 6h3"/>',
 fs:'<path d="M3 7.5V3h4.5M12.5 3H17v4.5M17 12.5V17h-4.5M7.5 17H3v-4.5"/>',fsx:'<path d="M7.5 3v4.5H3M17 7.5h-4.5V3M12.5 17v-4.5H17M3 12.5h4.5V17"/>',
 ind:'<path d="M2 15c3 0 3.5-9 6.5-9s3 7 5.5 7 2.5-5 4-5"/><path d="M2 18h16" stroke-width="1.2"/>',reset:'<path d="M4 10a6 6 0 1 0 2-4.5"/><path d="M4 3v3.5h3.5"/>'};
const datedK=k=>k.length>1&&isFinite(k[0].t)&&isFinite(k[k.length-1].t);
function stepK(k){const n=k.length;if(n<2)return 864e5;const d=[];for(let i=Math.max(1,n-30);i<n;i++)d.push(k[i].t-k[i-1].t);d.sort((a,b)=>a-b);return d[d.length>>1]||864e5;}
/* point {t,i,p} → fractional bar index in the CURRENT candles (time wins when both sides are dated, so drawings survive TF changes) */
function ptI(k,pt){if(!pt)return NaN;if(pt.t!=null&&isFinite(pt.t)&&datedK(k)){const n=k.length,t=pt.t;if(t>=k[n-1].t)return n-1+(t-k[n-1].t)/stepK(k);if(t<=k[0].t)return (t-k[0].t)/stepK(k);
  let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(k[m].t<=t)lo=m;else hi=m;}return lo+(t-k[lo].t)/((k[hi].t-k[lo].t)||1);}return pt.i;}
function idxT(k,i){if(!datedK(k))return null;const n=k.length;if(i>=n-1)return k[n-1].t+(i-(n-1))*stepK(k);if(i<=0)return k[0].t+i*stepK(k);const a=Math.floor(i),f=i-a;return k[a].t+f*(k[a+1].t-k[a].t);}
function segD(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,L=dx*dx+dy*dy;let t=L?((px-ax)*dx+(py-ay)*dy)/L:0;t=Math.max(0,Math.min(1,t));return Math.hypot(px-(ax+t*dx),py-(ay+t*dy));}
const dPts=d=>[d.a,d.b,d.c].filter(Boolean);
const uidD=()=>"d"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
/* channel: parallel through c of the line a→b (in price/index space) */
function chanOff(k,d){const ia=ptI(k,d.a),ib=ptI(k,d.b),ic=ptI(k,d.c);const s=(d.b.p-d.a.p)/((ib-ia)||1e-9);return d.c.p-(d.a.p+s*(ic-ia));}
const fibLevels=d=>d.type==="fib"?FIBR.map(l=>({l,p:d.b.p+(d.a.p-d.b.p)*l})):d.type==="fibext"&&d.c?FIBX.map(l=>({l,p:d.c.p+(d.b.p-d.a.p)*l})):[];

function makeTools(ws){
 const T={tool:"cursor",pts:[],flt:null,sel:-1,list:[],undo:[],magnet:!!store.get("magnet",false),fs:false,P:new Map(),g:null,ov:null,frame:null,hint:"",lastTap:0};
 const ch=()=>ws.chart,st=()=>ws.chart&&ws.chart.state,K=()=>(st()&&st().k)||[];
 const C=()=>{try{return W.RChart.colors();}catch(e){return {up:"#34d399",dn:"#f87171",acc:"#a5b4fc",mut:"#9aa6b8",tx:"#e8edf5",s2:"#1a2230",bg:"#0b0f17",line:"#222b3a",warn:"#fbbf24"};}};
 const F=(px)=>px+"px Vazirmatn,Tahoma,sans-serif";
 let q0=false;const queue=()=>{if(q0)return;q0=true;Promise.resolve().then(()=>{q0=false;T.paint();});};T.queue=queue;
 /* ---------- mount the overlay on the chart's canvas box ---------- */
 T.attach=()=>{const c=ch();if(!c||T.ov)return;const box=c.el.querySelector(".mx-cvbox");if(!box)return;const s=c.state;
  const ov=D.createElement("canvas");ov.className="ta-ov";ov.tabIndex=0;ov.setAttribute("role","application");ov.setAttribute("aria-label","سطح رسم نمودار: یک انگشت جابه‌جایی، دو انگشت زوم، لمس طولانی نشانگر قیمت");box.appendChild(ov);T.ov=ov;
  let g0=s.geo;try{Object.defineProperty(s,"geo",{configurable:true,enumerable:true,get(){return g0;},set(v){g0=v;queue();}});}catch(e){}
  s.fpx=12;bind(ov);queue();};
 const geo=()=>{const s=st();return s&&s.geo;};
 /* screen ↔ data */
 const pos=e=>{const r=T.ov.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};};
 const toPx=pt=>{const g=geo();return {x:g.X(ptI(K(),pt)),y:g.Y(pt.p)};};
 function toData(p,snap){const g=geo();if(!g)return null;const k=K();let i=g.s+Math.max(0,Math.min(g.PW,p.x))/g.cw-0.5,pr=g.Pof(Math.max(0,Math.min(g.priceH,p.y)));
  if(snap&&k.length){const ii=Math.max(0,Math.min(k.length-1,Math.round(i)));if(Math.abs(ii-i)<=1.5){const b=k[ii];let best=null,bd=30;[b.o,b.h,b.l,b.c].forEach(v=>{const dy=Math.abs(g.Y(v)-p.y);if(dy<bd){bd=dy;best=v;}});i=ii;if(best!=null)pr=best;}}
  const t=idxT(k,i);return {i:+i.toFixed(4),t:t==null?null:t,p:pr};}
 /* ---------- painting ---------- */
 T.paint=()=>{const ov=T.ov,g=geo();if(!ov||!ov.isConnected&&!ov.parentNode)return;const base=ov.parentNode&&ov.parentNode.querySelector("canvas.mx-cv");
  if(base){ov.style.left=(base.offsetLeft+base.clientLeft)+"px";ov.style.top=(base.offsetTop+base.clientTop)+"px";ov.style.width=(base.clientWidth||(g&&g.Wd)||0)+"px";ov.style.height=(base.clientHeight||(g&&g.Hd)||0)+"px";}
  let x;try{x=ov.getContext("2d");}catch(e){x=null;}if(!x||!g)return;const dpr=W.devicePixelRatio||1,Wd=g.Wd,Hd=g.Hd;
  if(ov.width!==Math.round(Wd*dpr))ov.width=Math.round(Wd*dpr);if(ov.height!==Math.round(Hd*dpr))ov.height=Math.round(Hd*dpr);if(x.setTransform)x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,Wd,Hd);
  if(!K().length)return;const c=C();
  x.save();x.beginPath();x.rect(0,0,g.PW,g.priceH);x.clip();
  T.list.forEach((d,j)=>{try{one(x,d,c,g,false,j===T.sel);}catch(e){}});
  const tmp=T.preview();if(tmp)one(x,tmp,c,g,true,false);
  if(T.sel>=0&&T.list[T.sel])handles(x,T.list[T.sel],c,g);if(T.pts.length)T.pts.forEach(pt=>{const q=toPx(pt);dot(x,q.x,q.y,c.acc,c);});
  x.restore();
  /* axis tags for horizontal / vertical lines (drawn in the axis gutters) */
  x.font=F(12);x.textBaseline="middle";T.list.forEach((d,j)=>{if(d.type==="hline"){const y=g.Y(d.a.p);if(y<0||y>g.priceH)return;x.fillStyle=d.c||c.acc;x.fillRect(g.PW+1,y-8,g.RA-2,16);x.fillStyle="#fff";x.fillText(NF(d.a.p),g.PW+4,y+1);}
   else if(d.type==="vline"){const X0=g.X(ptI(K(),d.a));if(X0<0||X0>g.PW)return;const tl=lbl(ptI(K(),d.a)),tw=(x.measureText(tl).width||60)+10;x.fillStyle=d.c||c.acc;x.fillRect(Math.max(0,Math.min(g.PW-tw,X0-tw/2)),g.PH+2,tw,g.TB-3);x.fillStyle="#fff";x.textAlign="center";x.fillText(tl,Math.max(tw/2,Math.min(g.PW-tw/2,X0)),g.PH+g.TB/2+1);x.textAlign="start";}});};
 const lbl=i=>{const s=st(),k=K(),j=Math.max(0,Math.min(k.length-1,Math.round(i)));try{if(s.lbl)return s.lbl(j,"full");}catch(e){}return isFinite(k[j]&&k[j].t)?jLabel(k[j].t,"full"):FA("#"+(j+1));};
 const dot=(x,X0,Y0,col,c,r)=>{x.beginPath();x.arc(X0,Y0,r||3,0,Math.PI*2);x.fillStyle=col;x.fill();};
 function handles(x,d,c,g){dPts(d).forEach(pt=>{const q=toPx(pt);const X0=d.type==="hline"?Math.max(14,Math.min(g.PW-14,q.x)):q.x,Y0=d.type==="vline"?Math.max(14,Math.min(g.priceH-14,q.y)):q.y;
  x.beginPath();x.arc(X0,Y0,7,0,Math.PI*2);x.fillStyle=c.bg;x.fill();x.lineWidth=2.2;x.strokeStyle=c.acc;x.stroke();x.lineWidth=1;});}
 function one(x,d,c,g,tmp,sel){const k=K(),col=d.c||c.acc,P=pt=>toPx(pt);if(!d.a)return;const A=P(d.a),B=d.b?P(d.b):A;x.strokeStyle=col;x.fillStyle=col;x.lineWidth=sel?2.4:tmp?1.4:1.7;x.setLineDash(tmp?[5,4]:[]);x.font=F(12);x.textBaseline="middle";
  const ext=(P0,P1)=>{const dx=P1.x-P0.x,dy=P1.y-P0.y;if(Math.abs(dx)<1e-6)return {x:P0.x,y:dy>=0?g.priceH:0};const t=dx>0?(g.PW-P0.x)/dx:(0-P0.x)/dx;return {x:P0.x+dx*Math.max(1,t),y:P0.y+dy*Math.max(1,t)};};
  const ln=(a,b)=>{x.beginPath();x.moveTo(a.x,a.y);x.lineTo(b.x,b.y);x.stroke();};
  switch(d.type){
   case "trend":ln(A,B);break;
   case "ray":ln(A,ext(A,B));break;
   case "hline":x.beginPath();x.moveTo(0,A.y);x.lineTo(g.PW,A.y);x.stroke();if(d.text){x.fillText(d.text,6,A.y-9);}break;
   case "vline":x.beginPath();x.moveTo(A.x,0);x.lineTo(A.x,g.priceH);x.stroke();break;
   case "rect":{const x0=Math.min(A.x,B.x),y0=Math.min(A.y,B.y),w=Math.abs(B.x-A.x),h=Math.abs(B.y-A.y);x.globalAlpha=.13;x.fillRect(x0,y0,w,h);x.globalAlpha=1;x.strokeRect(x0,y0,w,h);break;}
   case "channel":{if(!d.c){ln(A,B);break;}const off=chanOff(k,d),A2={x:A.x,y:g.Y(d.a.p+off)},B2={x:B.x,y:g.Y(d.b.p+off)};
    x.globalAlpha=.1;x.beginPath();x.moveTo(A.x,A.y);x.lineTo(B.x,B.y);x.lineTo(B2.x,B2.y);x.lineTo(A2.x,A2.y);x.closePath();x.fill();x.globalAlpha=1;ln(A,B);ln(A2,B2);
    x.setLineDash([4,4]);x.globalAlpha=.7;ln({x:A.x,y:(A.y+A2.y)/2},{x:B.x,y:(B.y+B2.y)/2});x.globalAlpha=1;x.setLineDash(tmp?[5,4]:[]);break;}
   case "fib":case "fibext":{const L=fibLevels(d);if(d.type==="fibext"){x.setLineDash([3,4]);ln(A,B);if(d.c)ln(B,P(d.c));x.setLineDash(tmp?[5,4]:[]);if(!d.c)break;}
    const x0=d.type==="fibext"?P(d.c).x:Math.min(A.x,B.x);if(d.type==="fib"){x.setLineDash([3,4]);ln(A,B);x.setLineDash(tmp?[5,4]:[]);}
    L.forEach(({l,p},j)=>{const y=g.Y(p),cc=FIBC[j%FIBC.length];x.strokeStyle=cc;x.globalAlpha=l===0.5||l===0.618||l===1.618?1:.8;x.beginPath();x.moveTo(x0,y);x.lineTo(g.PW,y);x.stroke();
     x.fillStyle=cc;x.fillText(`${FA(l.toFixed(3).replace(/0+$/,"").replace(/\.$/,""))}  ${NF(p)}`,Math.max(2,Math.min(g.PW-130,x0+4)),y-8);});x.globalAlpha=1;
    if(L.length>1){x.fillStyle=col;x.globalAlpha=.06;const ya=g.Y(L[0].p),yb=g.Y(L[L.length-1].p);x.fillRect(x0,Math.min(ya,yb),g.PW-x0,Math.abs(yb-ya));x.globalAlpha=1;}break;}
   case "text":{const t=String(d.text||"");const w=(x.measureText(t).width||t.length*7)+14;x.globalAlpha=.9;x.fillStyle=c.s2;x.fillRect(A.x,A.y-13,w,26);x.globalAlpha=1;x.strokeRect(A.x,A.y-13,w,26);x.fillStyle=c.tx;x.fillText(t,A.x+7,A.y+1);break;}
   case "measure":{const up=d.b.p>=d.a.p,cc=up?c.up:c.dn;x.strokeStyle=cc;x.fillStyle=cc;x.globalAlpha=.15;x.fillRect(Math.min(A.x,B.x),Math.min(A.y,B.y),Math.abs(B.x-A.x),Math.abs(B.y-A.y));x.globalAlpha=1;ln(A,B);
    const ia=ptI(k,d.a),ib=ptI(k,d.b),ta=idxT(k,ia),tb=idxT(k,ib),days=ta!=null&&tb!=null?(tb-ta)/864e5:null;
    const t1=`${d.b.p-d.a.p>=0?"+":""}${NF(d.b.p-d.a.p)} (${PCT((d.b.p/d.a.p-1)*100)})`,t2=`${FA(Math.round(ib-ia))} کندل${days!=null?" · "+FA(Math.round(days))+" روز":""}`;
    const w=Math.max(x.measureText(t1).width||100,x.measureText(t2).width||100)+14,bx=Math.min(g.PW-w-2,Math.max(2,(A.x+B.x)/2-w/2)),by=Math.max(2,Math.min(g.priceH-40,Math.min(A.y,B.y)-44));
    x.fillStyle=c.s2;x.globalAlpha=.94;x.fillRect(bx,by,w,38);x.globalAlpha=1;x.fillStyle=cc;x.fillText(t1,bx+7,by+11);x.fillStyle=c.tx;x.fillText(t2,bx+7,by+28);break;}}
  if(tmp||d.type==="trend"||d.type==="ray")[A,d.b?B:null].forEach(q=>{if(q)dot(x,q.x,q.y,col,c,2.6);});
  x.setLineDash([]);x.lineWidth=1;}
 /* in-progress drawing built from the placed points + the floating point under the finger */
 T.preview=()=>{const n=NEED[T.tool];if(!n||!T.pts.length)return null;const pts=T.pts.concat(T.flt&&T.pts.length<n?[T.flt]:[]);const d={type:T.tool,a:pts[0],b:pts[1]||pts[0]};if(pts[2])d.c=pts[2];
  if(T.tool==="channel"&&!pts[2])delete d.c;if(T.tool==="fibext"&&!pts[2])delete d.c;return d;};
 /* ---------- hit testing ---------- */
 function hit(p,tol){const g=geo();if(!g)return null;const k=K();
  if(T.sel>=0&&T.list[T.sel]){const d=T.list[T.sel];const hp=dPts(d);for(let j=0;j<hp.length;j++){const q=toPx(hp[j]);const X0=d.type==="hline"?Math.max(14,Math.min(g.PW-14,q.x)):q.x,Y0=d.type==="vline"?Math.max(14,Math.min(g.priceH-14,q.y)):q.y;if(Math.hypot(p.x-X0,p.y-Y0)<=tol+6)return {kind:"handle",idx:T.sel,j};}}
  let best=null,bd=tol;
  for(let j=T.list.length-1;j>=0;j--){const d=T.list[j];if(!d||!d.a)continue;const A=toPx(d.a),B=d.b?toPx(d.b):A;let dist=Infinity;
   switch(d.type){case "hline":dist=Math.abs(p.y-A.y);break;case "vline":dist=Math.abs(p.x-A.x);break;
    case "trend":case "measure":dist=d.type==="measure"&&p.x>=Math.min(A.x,B.x)&&p.x<=Math.max(A.x,B.x)&&p.y>=Math.min(A.y,B.y)&&p.y<=Math.max(A.y,B.y)?0:segD(p.x,p.y,A.x,A.y,B.x,B.y);break;
    case "ray":{const dx=B.x-A.x,dy=B.y-A.y,t=Math.abs(dx)<1e-6?1:Math.max(1,dx>0?(g.PW-A.x)/dx:(0-A.x)/dx);dist=segD(p.x,p.y,A.x,A.y,A.x+dx*t,A.y+dy*t);break;}
    case "rect":{const x0=Math.min(A.x,B.x),x1=Math.max(A.x,B.x),y0=Math.min(A.y,B.y),y1=Math.max(A.y,B.y);dist=p.x>=x0&&p.x<=x1&&p.y>=y0&&p.y<=y1?0:Math.min(segD(p.x,p.y,x0,y0,x1,y0),segD(p.x,p.y,x0,y1,x1,y1),segD(p.x,p.y,x0,y0,x0,y1),segD(p.x,p.y,x1,y0,x1,y1));break;}
    case "channel":{if(!d.c){dist=segD(p.x,p.y,A.x,A.y,B.x,B.y);break;}const off=chanOff(k,d),ya2=g.Y(d.a.p+off),yb2=g.Y(d.b.p+off);const x0=Math.min(A.x,B.x),x1=Math.max(A.x,B.x);
     if(p.x>=x0&&p.x<=x1){const f=(p.x-A.x)/((B.x-A.x)||1e-9),y1=A.y+(B.y-A.y)*f,y2=ya2+(yb2-ya2)*f;if(p.y>=Math.min(y1,y2)&&p.y<=Math.max(y1,y2)){dist=0;break;}}
     dist=Math.min(segD(p.x,p.y,A.x,A.y,B.x,B.y),segD(p.x,p.y,A.x,ya2,B.x,yb2));break;}
    case "fib":case "fibext":{const x0=d.type==="fibext"&&d.c?toPx(d.c).x:Math.min(A.x,B.x);if(p.x<x0-tol){dist=segD(p.x,p.y,A.x,A.y,B.x,B.y);break;}dist=fibLevels(d).reduce((m,L)=>Math.min(m,Math.abs(p.y-g.Y(L.p))),Infinity);dist=Math.min(dist,segD(p.x,p.y,A.x,A.y,B.x,B.y));break;}
    case "text":{const w=Math.max(40,String(d.text||"").length*7.5+14);dist=p.x>=A.x-4&&p.x<=A.x+w&&Math.abs(p.y-A.y)<=16?0:Math.hypot(p.x-A.x,p.y-A.y);break;}}
   if(dist<bd){bd=dist;best={kind:"body",idx:j};if(dist===0)break;}}
  return best;}
 /* ---------- state changes ---------- */
 const snap=()=>{T.undo.push(JSON.stringify(T.list));if(T.undo.length>60)T.undo.shift();};
 const commitSave=()=>{ws.saveDrawings(T.list);ui();queue();};
 T.setList=l=>{T.list=(l||[]).filter(d=>d&&d.type&&d.a).map(d=>Object.assign({},d));T.sel=-1;T.pts=[];T.flt=null;T.undo=[];ui();queue();};
 T.setTool=m=>{m=NEED[m]!=null?m:"cursor";T.tool=m;T.pts=[];T.flt=null;if(m!=="cursor")T.sel=-1;const s=st();if(s){s.hover=null;ws.chart.redraw();}ui();queue();};
 T.del=()=>{if(T.sel<0||!T.list[T.sel])return false;snap();T.list.splice(T.sel,1);T.sel=-1;commitSave();return true;};
 T.clear=()=>{if(!T.list.length)return 0;const n=T.list.length;snap();T.list=[];T.sel=-1;commitSave();return n;};
 T.undoOne=()=>{if(!T.undo.length)return false;try{T.list=JSON.parse(T.undo.pop());}catch(e){return false;}T.sel=-1;commitSave();return true;};
 T.toggleMagnet=()=>{T.magnet=!T.magnet;store.set("magnet",T.magnet);ui();};
 function finish(){const n=NEED[T.tool],pts=T.pts;if(pts.length<n)return;const d={id:uidD(),type:T.tool,a:pts[0]};if(n>=2)d.b=pts[1];if(n>=3)d.c=pts[2];
  if(n>=2){const A=toPx(d.a),B=toPx(d.b);if(Math.hypot(A.x-B.x,A.y-B.y)<5&&T.tool!=="channel"&&T.tool!=="fibext"){T.pts=[];T.flt=null;ui("دو نقطه خیلی نزدیک بودند؛ دوباره امتحان کن");queue();return;}}
  if(T.tool==="text"){const t=askText("متن یادداشت روی نمودار:","");if(!t){T.pts=[];T.flt=null;ui();queue();return;}d.text=t;}
  snap();T.list.push(d);if(T.list.length>150)T.list.shift();T.sel=T.list.length-1;T.pts=[];T.flt=null;T.tool="cursor";commitSave();}
 const askText=(m,d0)=>{let t=null;try{const pr=W.prompt;t=typeof pr==="function"?pr.call(W,m,d0):null;}catch(e){t=null;}t=t==null?"":String(t).trim().slice(0,80);return t;};
 /* ---------- UI sync (toolbar buttons, hint) ---------- */
 const HINTS={cursor:"یک انگشت: جابه‌جایی · دو انگشت: زوم · لمس طولانی: قیمت و OHLC · لمس یک رسم: انتخاب و ویرایش",
  trend:["نقطه شروع خط روند را لمس کن (یا بکش)","نقطه پایان را لمس کن"],ray:["نقطه شروع اشعه را لمس کن","جهت اشعه را با نقطه دوم مشخص کن"],hline:["روی قیمت دلخواه بزن"],vline:["روی زمان دلخواه بزن"],
  channel:["نقطه اول خط کانال را لمس کن","نقطه دوم خط کانال را لمس کن","عرض کانال: نقطه سوم را روی سقف/کف مقابل لمس کن"],rect:["یک گوشه مستطیل را لمس کن","گوشه مقابل را لمس کن"],
  fib:["شروع موج (کف یا سقف) را لمس کن","پایان موج را لمس کن"],fibext:["شروع موج اول را لمس کن","پایان موج اول را لمس کن","نقطه پایان اصلاح (موج دوم) را لمس کن"],text:["جای یادداشت را لمس کن"],measure:["نقطه شروع اندازه‌گیری را لمس کن","نقطه پایان را لمس کن"]};
 function ui(msg){const f=T.frame;if(!f)return;f.querySelectorAll("[data-tool]").forEach(b=>{const on=b.dataset.tool===T.tool;b.classList.toggle("on",on);b.setAttribute("aria-pressed",String(on));});
  const sb=f.querySelector('[data-tact="del"]');if(sb)sb.disabled=T.sel<0;const ub=f.querySelector('[data-tact="undo"]');if(ub)ub.disabled=!T.undo.length;const cb=f.querySelector('[data-tact="clear"]');if(cb)cb.disabled=!T.list.length;
  const mg=f.querySelector("[data-tmag]");if(mg){mg.classList.toggle("on",T.magnet);mg.setAttribute("aria-pressed",String(T.magnet));}
  const h=f.querySelector(".ta-hint");if(h){const H=HINTS[T.tool];let t=msg||(Array.isArray(H)?`${TOOLN[T.tool]}: ${H[Math.min(T.pts.length,H.length-1)]}`:H);
   if(!msg&&T.tool==="cursor"&&T.sel>=0&&T.list[T.sel])t=`«${TOOLN[T.list[T.sel].type]||"رسم"}» انتخاب شد: دایره‌ها را بکش تا ویرایش شود، بدنه را بکش تا جابه‌جا شود${T.list[T.sel].type==="text"?"، دوباره لمس کن تا متن عوض شود":""} · «پاک کردن انتخاب» حذفش می‌کند`;h.textContent=t;}
  if(T.ov)T.ov.classList.toggle("ta-lock",T.tool!=="cursor"||T.sel>=0||T.fs);}
 T.ui=ui;
 /* ---------- gestures ---------- */
 function bind(ov){let G=null,lp=0,pinch=null;
  const tol=e=>e.pointerType==="mouse"?9:18;
  const cancelLP=()=>{if(lp){clearTimeout(lp);lp=0;}};
  const xr=()=>{const s=st();return s&&s.padRight!=null?Math.max(0,s.padRight-3):0;};
  const setV=(s0,e0)=>{const s=st();s.v={s:s0,e:e0};ws.chart.redraw();};
  const zoomAt=(px,f)=>{const s=st(),g=geo();if(!s||!g)return;const w=s.v.e-s.v.s,nw=Math.max(10,Math.min(w*f,s.k.length+40+xr())),fr=Math.max(0,Math.min(1,px/g.PW)),a=s.v.s+fr*w;setV(a-fr*nw,a-fr*nw+nw);};
  const two=()=>{const a=[...T.P.values()];return {d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)||1,mx:(a[0].x+a[1].x)/2};};
  ov.addEventListener("pointerdown",safe(e=>{if(e.button!=null&&e.button>0)return;const s=st(),g=geo();if(!s||!g||!s.k.length)return;const p=pos(e);try{ov.focus({preventScroll:true});}catch(_){}
   T.P.set(e.pointerId,p);try{ov.setPointerCapture(e.pointerId);}catch(_){}
   if(T.P.size===2){cancelLP();/* second finger: abort what the first started, pinch instead */if(G&&G.placed){T.pts.pop();}if(G&&G.snapDone&&G.kind!=="pan"){/* keep edit */}G=null;const t=two();pinch={d:t.d,mx:t.mx,s:s.v.s,e:s.v.e};s.hover=null;T.cross=false;ws.chart.redraw();ui();return;}
   if(T.P.size>2)return;
   G={id:e.pointerId,x0:p.x,y0:p.y,t0:Date.now(),moved:false,type:e.pointerType||"mouse",kind:null};
   if(T.tool!=="cursor"){const q=toData(p,T.magnet);if(!q)return;e.preventDefault&&e.preventDefault();G.kind="draw";if(NEED[T.tool]===1){T.pts=[];T.flt=q;}else if(!T.pts.length){T.pts=[q];G.placed=true;G.first=true;}else{T.flt=q;}s.hover=p;ws.chart.redraw();ui();queue();return;}
   const h=hit(p,tol(e));
   if(h&&h.kind==="handle"){G.kind="handle";G.j=h.j;G.idx=h.idx;e.preventDefault&&e.preventDefault();}
   else if(h&&h.kind==="body"&&h.idx===T.sel){G.kind="move";G.idx=h.idx;G.orig=JSON.parse(JSON.stringify(T.list[h.idx]));G.q0=toData(p,false);e.preventDefault&&e.preventDefault();}
   else{G.kind="pan";G.hit=h;G.s=s.v.s;G.e=s.v.e;}
   if(G.type!=="mouse"){lp=setTimeout(()=>{lp=0;if(G&&!G.moved&&T.P.size===1&&(G.kind==="pan")){G.kind="cross";T.cross=true;s.hover=p;ws.chart.redraw();if(W.navigator&&W.navigator.vibrate)try{W.navigator.vibrate(12);}catch(_){}}},430);}}));
  ov.addEventListener("pointermove",safe(e=>{const s=st(),g=geo();if(!s||!g)return;const p=pos(e);if(T.P.has(e.pointerId))T.P.set(e.pointerId,p);
   if(pinch&&T.P.size>=2){const t=two(),w=pinch.e-pinch.s,nw=Math.max(10,Math.min(w*pinch.d/t.d,s.k.length+40+xr())),a=pinch.s+Math.max(0,Math.min(1,pinch.mx/g.PW))*w,ns=a-Math.max(0,Math.min(1,t.mx/g.PW))*nw;setV(ns,ns+nw);return;}
   if(!G||G.id!==e.pointerId){/* hover (mouse, no button) */if(e.pointerType==="mouse"&&!T.P.size){s.hover=p;if(T.tool!=="cursor"&&T.pts.length){T.flt=toData(p,T.magnet);queue();}ws.chart.redraw();}return;}
   if(!G.moved&&Math.hypot(p.x-G.x0,p.y-G.y0)>6){G.moved=true;cancelLP();}
   if(G.kind==="draw"){T.flt=toData(p,T.magnet);s.hover=p;ws.chart.redraw();queue();return;}
   if(G.kind==="cross"){s.hover=p;ws.chart.redraw();return;}
   if(G.kind==="handle"&&G.moved){if(!G.snapDone){snap();G.snapDone=true;}const d=T.list[G.idx],key=["a","b","c"][G.j],q=toData(p,T.magnet);if(d&&q){d[key]=q;}queue();return;}
   if(G.kind==="move"&&G.moved){if(!G.snapDone){snap();G.snapDone=true;}const q=toData(p,false);const d=T.list[G.idx];if(!d||!q)return;const di=q.i-G.q0.i,dp=q.p-G.q0.p,k=K();
    ["a","b","c"].forEach(key=>{const o=G.orig[key];if(!o)return;const ni=ptI(k,o)+di,t=idxT(k,ni);d[key]={i:+ni.toFixed(4),t:t==null?null:t,p:o.p+dp};});queue();return;}
   if(G.kind==="pan"&&G.moved){const dx=p.x-G.x0,sh=dx/g.cw;setV(G.s-sh,G.e-sh);}}));
  const up=safe(e=>{const s=st();const p=T.ov?pos(e):{x:0,y:0};T.P.delete(e.pointerId);cancelLP();
   if(pinch){if(T.P.size<2)pinch=null;G=null;return;}
   if(!G||G.id!==e.pointerId||!s)return;const g0=G;G=null;
   if(g0.kind==="draw"){const q=toData(p,T.magnet);if(!q)return;const n=NEED[T.tool];
    if(n===1){T.pts=[q];}else if(g0.first){if(g0.moved)T.pts.push(q);}else T.pts.push(q);
    T.flt=e.pointerType==="mouse"?q:null;if(e.pointerType!=="mouse")s.hover=null;ws.chart.redraw();if(T.pts.length>=n)finish();else{ui();queue();}return;}
   if(g0.kind==="handle"||g0.kind==="move"){if(g0.snapDone)commitSave();else if(g0.kind==="move"&&!g0.moved){tapSel(p,e);}return;}
   if(g0.kind==="cross"){/* keep the crosshair until the next tap */return;}
   if(g0.kind==="pan"&&!g0.moved){tapSel(p,e);}});
  function tapSel(p,e){const s=st();const h=hit(p,tol(e));const now=Date.now();
   if(T.cross&&e.pointerType!=="mouse"){T.cross=false;s.hover=null;ws.chart.redraw();if(!h)return;}
   if(h){if(h.idx===T.sel&&T.list[h.idx]&&T.list[h.idx].type==="text"){const d=T.list[h.idx],t=askText("ویرایش متن:",d.text||"");if(t&&t!==d.text){snap();d.text=t;commitSave();}return;}T.sel=h.idx;ui();queue();return;}
   if(T.sel>=0){T.sel=-1;ui();queue();}
   if(now-T.lastTap<320){ws.chart.reset();T.lastTap=0;return;}T.lastTap=now;}
  ov.addEventListener("pointerup",up);ov.addEventListener("pointercancel",safe(e=>{T.P.delete(e.pointerId);cancelLP();if(T.P.size<2)pinch=null;if(G&&G.id===e.pointerId){if(G.snapDone)commitSave();if(G.kind==="draw"&&G.placed&&!G.moved){/* keep first point (tap-tap) */}G=null;}}));
  ov.addEventListener("pointerleave",safe(e=>{if(e.pointerType==="mouse"&&!T.P.size){const s=st();if(s){s.hover=null;ws.chart.redraw();}if(T.flt&&T.tool!=="cursor"){T.flt=null;queue();}}}));
  /* stop the page from scrolling/zooming while a gesture belongs to the chart (pan-y lets vertical swipes scroll the page otherwise) */
  ov.addEventListener("touchmove",e=>{if(e.cancelable&&(T.tool!=="cursor"||pinch||T.P.size>1||(G&&G.kind!=="pan")||(G&&G.kind==="pan"&&G.moved)||T.fs))e.preventDefault();},{passive:false});
  ov.addEventListener("touchstart",e=>{if(e.cancelable&&e.touches&&e.touches.length>1)e.preventDefault();},{passive:false});
  ov.addEventListener("contextmenu",e=>{if(T.tool!=="cursor"||(G&&G.type!=="mouse"))e.preventDefault();});
  ov.addEventListener("wheel",safe(e=>{e.preventDefault();const p=pos(e);zoomAt(p.x,e.deltaY>0?1.15:1/1.15);st().hover=p;ws.chart.redraw();}),{passive:false});
  ov.addEventListener("dblclick",safe(e=>{if(T.tool==="cursor"&&!hit(pos(e),9))ws.chart.reset();}));
  ov.addEventListener("keydown",safe(e=>{if(e.key==="Escape"){if(T.tool!=="cursor"||T.pts.length){T.setTool("cursor");e.stopPropagation();e.preventDefault();return;}if(T.sel>=0){T.sel=-1;ui();queue();e.stopPropagation();return;}return;}
   if((e.key==="Delete"||e.key==="Backspace")&&T.sel>=0){e.preventDefault();T.del();return;}
   if((e.ctrlKey||e.metaKey)&&(e.key==="z"||e.key==="Z")){e.preventDefault();T.undoOne();return;}
   const base=ov.parentNode&&ov.parentNode.querySelector("canvas.mx-cv");if(base&&/^(\+|=|-|_|ArrowLeft|ArrowRight|0|Home)$/.test(e.key)){e.preventDefault();base.dispatchEvent(new W.KeyboardEvent("keydown",{key:e.key,bubbles:false}));}}));}
 return T;}

/* position:fixed breaks inside a transformed ancestor (the tab card keeps transform from its entry animation):
   while the sheet or full screen is open, clear transform/filter/contain on the ancestors and restore them afterwards */
function freeFixed(el,on){let e=el&&el.parentElement;while(e&&e!==D.body&&e!==D.documentElement){if(on){let c=null;try{c=W.getComputedStyle(e);}catch(_){c=null;}
  if(c&&((c.transform&&c.transform!=="none")||(c.filter&&c.filter!=="none")||(c.contain&&c.contain!=="none"&&c.contain!=="")||(c.willChange&&/transform|filter/.test(c.willChange)))&&!e.dataset.taFree){e.dataset.taFree=JSON.stringify([e.style.transform,e.style.animation,e.style.filter,e.style.contain,e.style.willChange]);e.style.transform="none";e.style.animation="none";e.style.filter="none";e.style.contain="none";e.style.willChange="auto";}}
  else if(e.dataset.taFree){try{const v=JSON.parse(e.dataset.taFree);[e.style.transform,e.style.animation,e.style.filter,e.style.contain,e.style.willChange]=v;}catch(_){}delete e.dataset.taFree;}e=e.parentElement;}}
const anyOpen=()=>Object.values(TA.ws).some(w=>w&&(w.el.querySelector(".ta-cf.ta-fs")||w.el.querySelector(".ta-sheet:not([hidden])")));
/* chart frame: chart bar (timeframes · indicators · magnet · fullscreen), drawing toolbar, hint, chart, indicator chips, indicator sheet */
const FIXCOL={ichi:1,st:1,macd:1,stoch:1};
/* right price-axis width that fits the longest 12px label (7-digit toman prices were cut off at 58px on phones) */
let AXC=null;function axisW(k,cv){if(!k||!k.length)return 0;let hi=-Infinity,lo=Infinity;k.forEach(c=>{if(c.h>hi)hi=c.h;if(c.l<lo)lo=c.l;});
 let w=0;try{/* measure on the chart's own (attached) canvas: a detached canvas may not have the web font yet and under-measures */
  let cx=null;try{cx=cv&&cv.getContext&&cv.getContext("2d");}catch(e){cx=null;}if(!cx){if(!AXC){const c=D.createElement("canvas");AXC=c.getContext&&c.getContext("2d");}cx=AXC;}
  if(cx){const f0=cx.font;cx.font="12px Vazirmatn,Tahoma,sans-serif";w=Math.max(...[hi*1.15,lo*0.85,hi].map(v=>+(cx.measureText(NF(v)).width)||0))*1.08;cx.font=f0;}}catch(e){w=0;}
 if(!(w>20))w=String(NF(hi)).length*7.2;return Math.min(120,Math.ceil(w+14));}
function frameHTML(id){const tb=TOOLS.map(([m,n])=>`<button type="button" class="ta-tl" data-tool="${m}" aria-pressed="${m==="cursor"}" title="${n}">${SVG(ICO[m])}<small>${n}</small></button>`).join("");
 const acts=[["del","پاک کردن انتخاب"],["clear","پاک کردن همه"],["undo","برگشت"]].map(([a,n])=>`<button type="button" class="ta-tl" data-tact="${a}" title="${n}" disabled>${SVG(ICO[a])}<small>${n}</small></button>`).join("");
 return `<div class="ta-cf">
 <div class="ta-cbar"><div class="tfs ta-tfbar"${id==="main"?' id="taTf"':""} role="group" aria-label="تایم‌فریم"></div>
  <button type="button" class="ta-cb" data-ind-open aria-haspopup="dialog">${SVG(ICO.ind)}<span>اندیکاتورها</span><b class="ta-icnt"></b></button>
  <button type="button" class="ta-cb" data-tmag aria-pressed="false" title="آهنربا: نقطه‌ها به باز/سقف/کف/پایانی کندل می‌چسبند">${SVG(ICO.magnet)}<span>آهنربا</span></button>
  <button type="button" class="ta-cb" data-treset title="بازنشانی بزرگ‌نمایی">${SVG(ICO.reset)}<span>بازنشانی</span></button>
  <button type="button" class="ta-cb" data-tfs aria-pressed="false">${SVG(ICO.fs)}<span>تمام‌صفحه</span></button></div>
 <div class="ta-tb" role="toolbar" aria-label="ابزار رسم روی نمودار">${tb}<i class="ta-tsep" aria-hidden="true"></i>${acts}</div>
 <div class="ta-hint" aria-live="polite"></div>
 <div class="ta-chart"></div>
 <div class="ta-chips" aria-live="polite"></div>
 <div class="ta-sheet" hidden><div class="ta-shbg" data-ind-close></div><div class="ta-shp" role="dialog" aria-modal="true" aria-label="اندیکاتورها">
  <div class="ta-shh"><b>اندیکاتورها</b><small class="ta-shk"></small><button type="button" class="ta-cb" data-ind-close aria-label="بستن">✕ بستن</button></div>
  <input type="search" class="ta-shq" data-ind-q placeholder="جستجو: RSI، میانگین، بولینگر، مکدی…" aria-label="جستجوی اندیکاتور" autocomplete="off">
  <div class="ta-sha"></div><div class="ta-shl"></div></div></div>
</div>`;}
function sheetActiveHTML(list){if(!list.length)return `<p class="ta-msg">هنوز اندیکاتوری اضافه نشده؛ از فهرست زیر انتخاب کن.</p>`;
 return `<h5>فعال روی این نمودار (${FA(list.length)})</h5>`+list.map((x,j)=>{const D0=INDS[x.id];if(!D0)return"";const col=x.c||PAL[j%PAL.length];
  return `<div class="ta-ar"><div class="ta-arh">${FIXCOL[x.id]?`<i class="ta-sw" style="background:${col}"></i>`:`<input type="color" data-ind-col="${ESC(x.uid)}" value="${ESC(col)}" aria-label="رنگ ${ESC(D0.n)}">`}<b>${ESC(indLabel(x))}</b><small>${D0.ov?"روی نمودار":"پنل جدا"}</small><button type="button" class="ta-cb" data-ind-del="${ESC(x.uid)}" aria-label="حذف ${ESC(indLabel(x))}">✕ حذف</button></div>
   ${D0.p.length?`<div class="ta-arp">${D0.p.map(([k,n,dv,mn,mx])=>`<label>${n}<input type="number" inputmode="decimal" data-ind-pu="${ESC(x.uid)}" data-ind-pk="${k}" value="${x.p&&x.p[k]!=null?x.p[k]:dv}" min="${mn}" max="${mx}" step="${dv<1?0.01:dv<10&&String(dv).includes(".")?0.1:1}"></label>`).join("")}</div>`:""}</div>`;}).join("");}
function sheetListHTML(q){q=normFa(toEn(q||"")).toLowerCase();const m=([k,d])=>!q||k.includes(q)||d.n.toLowerCase().includes(q)||normFa(d.t).toLowerCase().includes(q);
 const row=([k,d])=>`<button type="button" class="ta-ci" data-ind-add="${k}"><span><b>${d.n}</b> <small>${d.t}${d.vol?" · نیاز به حجم":""}</small></span><i aria-hidden="true">＋</i></button>`;
 const ov=Object.entries(INDS).filter(([,d])=>d.ov).filter(m),pn=Object.entries(INDS).filter(([,d])=>!d.ov).filter(m);
 return (ov.length?`<h5>روی نمودار قیمت</h5>${ov.map(row).join("")}`:"")+(pn.length?`<h5>پنل زیر نمودار</h5>${pn.map(row).join("")}`:"")+(!ov.length&&!pn.length?`<p class="ta-msg">اندیکاتوری با این نام پیدا نشد.</p>`:"");}

/* one analysis workspace (chart + panels) — used by the market section and the file section */
function makeWS(id){const el=D.createElement("div");el.className="ta-ws";el.id="taWs_"+id;
 el.innerHTML=`<div class="ta-head"><b class="ta-name">—</b><span class="bdg ta-src"></span><span class="ta-chip ta-trend"></span><small class="ta-note"></small></div>
 <div class="ta-ovl" role="group" aria-label="لایه‌های نمودار"><button type="button" data-ovl="ema">EMA ۲۱/۵۰/۲۰۰</button><button type="button" data-ovl="bb">بولینگر</button><button type="button" data-ovl="lv">حمایت/مقاومت</button><button type="button" data-ovl="fc5">پیش‌بینی ۵ کندل</button><button type="button" data-ovl="fc20">پیش‌بینی ۲۰ کندل</button></div>
 ${frameHTML(id)}
<p class="ta-msg ta-cmsg" hidden></p>
 <div class="ta-cols">
  <section class="ta-box ta-state ta-wide"><h4>وضعیت نمودار</h4><p class="ta-sum">—</p></section>
  <section class="ta-box ta-fc"><h4>پیش‌بینی روند</h4><div class="ta-fcb">—</div><small class="ta-disc">⚠ ${DISC}.</small></section>
  <section class="ta-box ta-indbox"><h4>اندیکاتورها</h4><div class="ta-ind"></div></section>
  <section class="ta-box ta-lv"><h4>حمایت و مقاومت</h4><div class="ta-lvb">—</div></section>
  <section class="ta-box ta-pat"><h4>الگوهای کندلی و واگرایی</h4><div class="ta-patb">—</div></section>
  <section class="ta-box ta-ai"><h4>تحلیل با هوش مصنوعی</h4><div class="acts"><button type="button" class="ask" data-ta-ai="${id}" data-ask="تحلیل تکنیکال">✦ تحلیل با هوش مصنوعی اوپن‌سورس</button><button type="button" class="ghost ta-btn" data-ta-chat="${id}">ادامه در گفتگو</button></div><div class="ta-ai-out" aria-live="polite"></div><small class="ta-msg">داده‌های محاسبه‌شده همین نمودار (اندیکاتورها، سطوح و پیش‌بینی) به‌صورت JSON فشرده به مدل داده می‌شود.</small></section>
  <section class="ta-box ta-score ta-wide"><h4>امتیاز تحلیل من</h4><div class="ta-fs"></div><div class="sc"><div><small>امتیاز من</small><b class="ta-us">—</b></div><div><small>امتیاز سیستم</small><b class="ta-ss">—</b></div></div>
   <textarea class="ta-notes" rows="2" placeholder="یادداشت تحلیل (اختیاری)…" aria-label="یادداشت تحلیل"></textarea>
   <div class="acts"><button type="button" class="ta-btn pri" data-ta-save="${id}">ذخیره تحلیل</button><button type="button" class="ta-btn" data-ta-sugg="${id}">پیشنهاد از سیستم</button></div><div class="ta-saved"></div></section>
 </div>`;
 const q=s=>el.querySelector(s);
 q(".ta-fs").innerHTML=FACTORS.map(([k,n])=>`<div class="f"><label for="taF_${id}_${k}">${n}</label><input type="range" id="taF_${id}_${k}" min="0" max="10" step="1" value="5" data-f="${k}"><b data-fv="${k}">${FA(5)}</b><select data-w="${k}" aria-label="وزن ${n}">${[1,2,3,4,5].map(w=>`<option value="${w}" ${w===DEFW[k]?"selected":""}>وزن ${FA(w)}</option>`).join("")}</select></div>`).join("");
 const ws={id,el,chart:null,a:null,meta:null,data:null,
  mountChart(){if(this.chart||!W.RChart||!W.RChart.mount)return;this.chart=W.RChart.mount(q(".ta-chart"),{candles:[],emptyMsg:"—",fpx:12});if(!this.chart)return;
   this.tools=makeTools(this);this.tools.frame=q(".ta-cf");this.tools.attach();this.tools.ui();this.paintTf();},
  setLoading(msg){this.mountChart();q(".ta-cmsg").hidden=true;q(".ta-src").textContent="در حال دریافت…";q(".ta-src").className="bdg ta-src baked";if(this.chart)this.chart.set({loading:true,err:"",candles:this.data?this.chart.state.k:[]});},
  setError(msg,name){this.mountChart();this.a=null;this.data=null;q(".ta-name").textContent=name||"—";q(".ta-src").textContent=NOLIVE;q(".ta-src").className="bdg ta-src stale";q(".ta-trend").textContent="";q(".ta-note").textContent="";
   const m=q(".ta-cmsg");m.hidden=false;m.className="ta-msg ta-cmsg err";m.textContent=msg;if(this.chart)this.chart.set({candles:[],loading:false,err:msg,emptyMsg:NOLIVE,band:null,lines:null,bb:null});
   ["ta-sum","ta-fcb","ta-lvb","ta-patb"].forEach(c=>{const e=q("."+c);if(e)e.textContent="—";});q(".ta-ind").innerHTML="";q(".ta-ss").textContent="—";this.paintSaved();},
  setData(data,meta){this.mountChart();this.data=data;this.meta=meta;let k=data.candles.filter(c=>c&&isFinite(c.c)&&c.c>0);if(k.length<2){this.setError("داده کافی برای رسم نمودار نیست.",meta.name);return;}
   this.a=analyze(k,{closeOnly:data.closeOnly,noOpen:data.noOpen});this.k=k;q(".ta-cmsg").hidden=true;
   if(k.length<30){const m=q(".ta-cmsg");m.hidden=false;m.className="ta-msg ta-cmsg";m.textContent=`فقط ${FA(k.length)} کندل موجود است؛ برخی اندیکاتورها (EMA50/200، ایچیموکو، ADX) محاسبه نمی‌شوند.`;}
   this.paint(true);},
  chartOpts(){const a=this.a,o=TA.ovl,d=this.data,m=this.meta;const L=[];if(o.ema){L.push({d:a.e21,c:"#3b82f6",name:"EMA21"});if(a.n>=50)L.push({d:a.e50,c:"#f59e0b",name:"EMA50"});if(a.e200)L.push({d:a.e200,c:"#a855f7",name:"EMA200"});}
   const fc=o.fc===5?a.fc.b5:o.fc===20?a.fc.b20:null;const dated=this.k.some(c=>isFinite(c.t));
   const lbl=dated?(m.market==="کریپتو"?null:(i,kind)=>{const t=this.k[i]&&this.k[i].t;return jLabel(t,kind==="full"?"full":m.tf==="M"?"mo":"dm");}):(i)=>FA("#"+(i+1));
   const U=userLayers(this.k,this.inds());this.uNotes=U.notes;L.push(...U.lines);const pr=Math.max(fc?o.fc+4:3,U.pad||0);
   return {candles:this.k,line:!!d.closeOnly,noVol:!a.hasVol,tf:m.chartTf||"1d",lines:L.length?L:[{d:null}],bb:o.bb?a.bb:null,bbName:o.bb?"BB۲۰":"",dots:U.dots,panes:U.panes,cloud:U.cloud,levels:o.lv?{sup:a.lv.sup.slice(0,4),res:a.lv.res.slice(0,4),atr:a.lv.atr}:{sup:[],res:[]},lvAll:true,
    fpx:12,axisW:axisW(this.k,this.chart&&this.chart.state.cv),band:fc,bandLabel:fc?`پیش‌بینی ${FA(o.fc)} کندل`:"",padRight:pr,lbl:lbl||undefined,loading:false,err:"",
    title:`<small class="mut">${ESC(m.tfLabel||"")}${d.closeOnly?" · نمودار خطی (فقط قیمت پایانی)":""}</small>`,
    legend:`${o.ema?`<span><i style="background:#3b82f6"></i>EMA21</span><span><i style="background:#f59e0b"></i>EMA50</span>${a.e200?`<span><i style="background:#a855f7"></i>EMA200</span>`:""}`:""}${o.bb?`<span><i style="background:var(--acc)"></i>بولینگر ۲۰،۲</span>`:""}${o.lv?`<span><i style="background:var(--up)"></i>حمایت</span><span><i style="background:var(--dn)"></i>مقاومت</span>`:""}${fc?`<span><i style="background:var(--warn)"></i>باند پیش‌بینی (خط‌چین)</span>`:""}`};},
  paint(newData){const a=this.a,m=this.meta||{},d=this.data;
   this.el.querySelectorAll("[data-ovl]").forEach(b=>{const k=b.dataset.ovl;b.classList.toggle("on",k==="fc5"?TA.ovl.fc===5:k==="fc20"?TA.ovl.fc===20:!!TA.ovl[k]);b.setAttribute("aria-pressed",String(b.classList.contains("on")));});
   if(!a){this.paintSaved();return;}
   q(".ta-name").textContent=m.name||"—";const src=q(".ta-src");src.textContent=(d.baked?"ذخیره‌شده":"زنده")+" · "+(d.src||"");src.className="bdg ta-src "+(d.baked?"baked":"live");
   const tr=q(".ta-trend");tr.textContent=a.trendTxt;tr.className="ta-chip ta-trend "+(a.trend>0?"up":a.trend<0?"dn":"");q(".ta-note").innerHTML=d.note||"";
   if(this.chart){const o=this.chartOpts();if(newData)o.drawings=[];this.chart.set(o,!newData);if(newData&&this.tools)this.tools.setList(this.loadDrawings());}
   this.paintTf();
   this.paintTools();
   q(".ta-sum").textContent=summary(a,m.unit);
   /* indicators */
   const chip=(s,t)=>`<span class="ta-chip ${s>0?"up":s<0?"dn":""}">${t}</span>`;const rows=[];const row=(n,v,s,t)=>rows.push(`<div class="r"><b>${n}</b><span>${v}</span>${chip(s,t)}</div>`);
   const ok=v=>v!=null&&isFinite(v);
   row("RSI ۱۴",ok(a.R)?NF(a.R,1):"—",ok(a.R)?(a.R>=70?-1:a.R<=30?1:a.R>50?1:-1):0,!ok(a.R)?"—":a.R>=70?"اشباع خرید":a.R<=30?"اشباع فروش":a.R>50?"صعودی":"نزولی");
   row("MACD",ok(a.Mh)?`${NF(a.Mm)} / ${NF(a.Ms)} · هیست ${NF(a.Mh)}`:"—",Math.sign(a.Mh||0),!ok(a.Mh)?"—":a.macdX>0?"تقاطع صعودی":a.macdX<0?"تقاطع نزولی":a.Mh>0?"مثبت":"منفی");
   row("استوکاستیک",ok(a.K)?`K ${NF(a.K,1)} · D ${NF(a.Dd,1)}`:"—",ok(a.K)?(a.K>=80?-1:a.K<=20?1:a.K>a.Dd?1:-1):0,!ok(a.K)?"—":a.K>=80?"اشباع خرید":a.K<=20?"اشباع فروش":a.K>a.Dd?"K>D":"K<D");
   row("ADX ۱۴",ok(a.ADX)?`${NF(a.ADX,1)} · +DI ${NF(a.PDI,1)} · −DI ${NF(a.MDI,1)}`:"—",ok(a.ADX)&&a.ADX>20?(a.PDI>a.MDI?1:-1):0,!ok(a.ADX)?"—":a.ADX<20?"بدون روند":a.ADX<25?"روند در حال شکل‌گیری":"روند قوی");
   row("ATR ۱۴",`${NF(a.A)} (${NF(a.A/a.last*100,2)}٪)`,0,a.A/a.last>0.04?"پرنوسان":"نوسان عادی");
   row("OBV",a.obvSl==null?"حجم موجود نیست":(a.obvSl>0?"افزایشی (۲۰ کندل)":"کاهشی (۲۰ کندل)"),a.obvSl==null?0:Math.sign(a.obvSl),a.obvSl==null?"—":a.obvSl>0?"ورود حجم":"خروج حجم");
   row("MFI ۱۴",ok(a.MF)?NF(a.MF,1):"حجم موجود نیست",ok(a.MF)?(a.MF>=80?-1:a.MF<=20?1:a.MF>50?1:-1):0,!ok(a.MF)?"—":a.MF>=80?"اشباع خرید":a.MF<=20?"اشباع فروش":a.MF>50?"جریان ورودی":"جریان خروجی");
   const I=a.ichi;row("ایچیموکو",I?`${I.pos>0?"بالای ابر":I.pos<0?"زیر ابر":"داخل ابر"} · تنکان ${I.tk>0?"بالای":"زیر"} کیجون${I.tkCross?(I.tkCross>0?" (تقاطع صعودی)":" (تقاطع نزولی)"):""} · ابر آینده ${I.fut>0?"سبز":"قرمز"} · چیکو ${I.chik>0?"بالای":"زیر"} قیمت`:"حداقل ۵۲ کندل لازم است",I?I.pos:0,I?(I.pos>0?"صعودی":I.pos<0?"نزولی":"خنثی"):"—");
   row("میانگین‌ها",`EMA21 ${NF(a.e21[a.n-1])}${a.n>=50?` · EMA50 ${NF(a.e50[a.n-1])}`:""}${a.e200?` · EMA200 ${NF(a.e200[a.n-1])}`:""}`,a.n>=50?(a.e21[a.n-1]>a.e50[a.n-1]?1:-1):0,a.n>=50?(a.e21[a.n-1]>a.e50[a.n-1]?"چیدمان صعودی":"چیدمان نزولی"):"—");
   row("بولینگر ۲۰",ok(a.pB)?`%B ${NF(a.pB,0)} · پهنا ${NF(a.bw,2)}٪`:"—",ok(a.pB)?(a.pB>100?-1:a.pB<0?1:a.pB>50?1:-1):0,!ok(a.pB)?"—":a.squeeze?"فشردگی":a.pB>100?"بالای باند":a.pB<0?"زیر باند":a.pB>50?"نیمه بالا":"نیمه پایین");
   row("روند",`${a.trendTxt}${a.strong?" (قوی)":""}`,a.trend,a.trend>0?"صعودی":a.trend<0?"نزولی":"خنثی");
   q(".ta-ind").innerHTML=rows.join("");
   /* forecast */
   const F=a.fc,pr=(n,v,c)=>`<div class="p"><span>${n}</span><span class="bar"><i style="width:${Math.round(v*100)}%;background:${c}"></i></span><b>${FA(Math.round(v*100))}٪</b></div>`;
   const hz=(n,h)=>`<tr><td>${n}</td><td><b class="${CLS(h.ch)}">${NF(h.mid)}</b> <small class="${CLS(h.ch)}">${PCT(h.ch,1)}</small></td><td><small>${NF(h.lo)} تا ${NF(h.hi)}</small></td></tr>`;
   q(".ta-fcb").innerHTML=`<p style="margin:0 0 6px">جهت محتمل: <b class="${F.verdict==="صعودی"?"up":F.verdict==="نزولی"?"dn":""}">${F.verdict}</b> <small class="mut">(R² رگرسیون ${NF(F.r2,2)})</small></p><div class="ta-prob">${pr("صعود",F.up,"var(--up)")}${pr("خنثی",F.neutral,"var(--mut)")}${pr("نزول",F.down,"var(--dn)")}</div>
    <table><thead><tr><th>افق</th><th>میانه</th><th>محدوده ±۱σ</th></tr></thead><tbody>${hz("۵ کندل",F.h5)}${hz("۲۰ کندل",F.h20)}</tbody></table>
    <details><summary>رأی اندیکاتورها (${FA(a.votes.length)})</summary>${a.votes.map(v=>`<div>${v.s>0?"▴":v.s<0?"▾":"•"} ${v.name}: ${v.why}</div>`).join("")}<div>روش: شیب رگرسیون خطی ${FA(Math.min(60,a.n))} کندل آخر (۶۰٪) + برآیند رأی‌ها (۴۰٪)، پهنای باند = ATR×√افق.</div></details>`;
   /* levels */
   const lr=(t,c,l)=>`<tr><td class="${c}">${t}</td><td><b>${NF(l.p)}</b></td><td class="${CLS(l.p-a.last)}">${PCT((l.p/a.last-1)*100)}</td><td><small>${l.n?FA(l.n)+" برخورد":l.kind==="atr"?"برآورد ATR":"کف/سقف دوره"}</small></td></tr>`;
   q(".ta-lvb").innerHTML=`<table><tbody>${a.lv.res.slice(0,4).reverse().map((l,j,arr)=>lr("مقاومت "+FA(arr.length-j),"dn",l)).join("")}<tr><td>قیمت فعلی</td><td><b>${NF(a.last)}</b></td><td colspan="2"><small>ATR ${NF(a.A)}</small></td></tr>${a.lv.sup.slice(0,4).map((l,j)=>lr("حمایت "+FA(j+1),"up",l)).join("")}</tbody></table>`;
   q(".ta-patb").innerHTML=(a.closeOnly||a.noOpen?`<p class="ta-msg">${a.closeOnly?"داده فقط قیمت پایانی دارد":"قیمت باز در داده نیست"}؛ الگوهای کندلی محاسبه نمی‌شوند.</p>`:a.pat.length?a.pat.map(p=>`<div class="kv"><span>${chip(p.s,p.s>0?"صعودی":p.s<0?"نزولی":"خنثی")} ${p.n}</span><small>${p.at}</small></div>`).join(""):`<p class="ta-msg">در ۳ کندل آخر الگوی شاخصی دیده نشد.</p>`)
    +(a.dv.length?a.dv.map(d=>`<div class="kv"><span>${chip(d.s,d.s>0?"مثبت":"منفی")} ${d.n}</span><small>${FA(d.ago)} کندل پیش</small></div>`).join(""):`<p class="ta-msg">واگرایی معتبری در ۸۰ کندل اخیر پیدا نشد.</p>`);
   q(".ta-ss").textContent=FA(a.sysScore);const aiB=q("[data-ta-ai]");if(aiB)aiB.dataset.ask=aiPrompt(a,this.metaAI());
   if(newData)this.loadScore();this.calcScore();this.paintSaved();},
  drawKey(){const m=this.meta||{},k=m.key||"";return /^(crypto|tse|cert):/.test(k)?k.split(":").slice(0,2).join(":"):k;},
  loadDrawings(){const all=store.get("draw",{})||{};return (all[this.drawKey()]||[]).filter(d=>d&&d.type&&d.a);},
  saveDrawings(list){const k=this.drawKey();if(!k)return;const all=store.get("draw",{})||{};if(list&&list.length)all[k]=list.slice(-100);else delete all[k];store.set("draw",all);},
  inds(){const k=this.drawKey();return (k&&TA.indsBy[k])||TA.inds;},
  setInds(l){l=(l||[]).slice(0,10);const k=this.drawKey();TA.inds=l;if(k)TA.indsBy[k]=l;store.set("indsBy",TA.indsBy);saveUI();if(this.a)this.paint(false);else this.paintTools();this.paintSheet();},
  paintTools(){const L=this.inds();const ch=q(".ta-chips");if(ch)ch.innerHTML=L.map((x,j)=>`<span class="ta-ichip"><button type="button" class="ta-ichn" data-ind-open title="ویرایش پارامترها"><i style="background:${x.c||PAL[j%PAL.length]}"></i>${ESC(indLabel(x))}</button><button type="button" data-ind-del="${ESC(x.uid)}" aria-label="حذف ${ESC(indLabel(x))}" title="حذف">✕</button></span>`).join("")+(this.uNotes&&this.uNotes.length?`<small class="ta-msg">${ESC(this.uNotes.join("؛ "))}</small>`:"");
   const c=q(".ta-icnt");if(c)c.textContent=L.length?FA(L.length):"";if(this.tools)this.tools.ui();},
  paintTf(){const bar=q(".ta-tfbar");if(!bar)return;if(this.id==="main"){const s=TA.sel[TA.seg];bar.innerHTML=TFS[TA.seg].map(([v,l])=>`<button type="button" class="tf ${v===s.tf?"on":""}" data-ta-tf="${v}" aria-pressed="${v===s.tf}">${l}</button>`).join("");}
   else{const sel=TA.node&&TA.node.querySelector("#taFTf"),v=sel?sel.value:"D";bar.innerHTML=[["D","روزانه"],["W","هفتگی"],["M","ماهانه"]].map(([k,l])=>`<button type="button" class="tf ${k===v?"on":""}" data-ta-ftf="${k}" aria-pressed="${k===v}">${l}</button>`).join("");}},
  openSheet(){const sh=q(".ta-sheet");if(!sh)return;sh.hidden=false;freeFixed(sh,true);this.paintSheet(true);const inp=sh.querySelector("[data-ind-q]");if(inp&&(!W.matchMedia||!W.matchMedia("(pointer:coarse)").matches))try{inp.focus();}catch(e){}},
  closeSheet(){const sh=q(".ta-sheet");if(sh&&!sh.hidden){sh.hidden=true;if(!anyOpen())freeFixed(sh,false);}},
  paintSheet(all){const sh=q(".ta-sheet");if(!sh||sh.hidden)return;sh.querySelector(".ta-sha").innerHTML=sheetActiveHTML(this.inds());const k=sh.querySelector(".ta-shk");if(k)k.textContent=(this.meta&&this.meta.name)||"";
   if(all)sh.querySelector(".ta-shl").innerHTML=sheetListHTML(sh.querySelector("[data-ind-q]").value);},
  addInd(id){const D0=INDS[id];if(!D0)return null;const L=this.inds().slice();if(L.length>=10){toast("حداکثر ۱۰ اندیکاتور");return null;}const used=new Set(L.map(x=>x.c));const p={};D0.p.forEach(([k,,dv])=>p[k]=dv);
   const x={uid:"i"+Date.now().toString(36)+Math.random().toString(36).slice(2,5),id,p,c:PAL.find(c=>!used.has(c))||PAL[L.length%PAL.length]};L.push(x);this.setInds(L);toast(indLabel(x)+" اضافه شد");return x;},
  delInd(uid){this.setInds(this.inds().filter(x=>x.uid!==uid));},
  setIndParam(uid,k,v){const L=this.inds().map(x=>Object.assign({},x,{p:Object.assign({},x.p)}));const x=L.find(y=>y.uid===uid);if(!x)return;const D0=INDS[x.id],P0=D0&&D0.p.find(y=>y[0]===k);if(!P0)return;
   let n=num(v);if(!isFinite(n))n=P0[2];n=Math.max(P0[3],Math.min(P0[4],n));if(P0[2]>=1&&Number.isInteger(P0[2]))n=Math.round(n);x.p[k]=n;this.setInds(L);},
  setIndColor(uid,c){if(!/^#[0-9a-f]{6}$/i.test(c))return;const L=this.inds().map(x=>x.uid===uid?Object.assign({},x,{c}):x);this.setInds(L);},
  fullscreen(on){const f=q(".ta-cf"),T=this.tools;if(!f)return;on=on==null?!f.classList.contains("ta-fs"):!!on;f.classList.toggle("ta-fs",on);if(T)T.fs=on;if(on)freeFixed(f,true);else if(!anyOpen())freeFixed(f,false);
   D.body.classList.toggle("ta-noscroll",Object.values(TA.ws).some(w=>w&&w.el.querySelector(".ta-cf.ta-fs")));
   const b=f.querySelector("[data-tfs]");if(b){b.innerHTML=SVG(on?ICO.fsx:ICO.fs)+`<span>${on?"خروج":"تمام‌صفحه"}</span>`;b.setAttribute("aria-pressed",String(on));}
   try{if(on&&f.requestFullscreen&&!D.fullscreenElement){const pr=f.requestFullscreen({navigationUI:"hide"});if(pr&&pr.catch)pr.catch(()=>{});}else if(!on&&D.fullscreenElement===f&&D.exitFullscreen){const pr=D.exitFullscreen();if(pr&&pr.catch)pr.catch(()=>{});}}catch(e){}
   if(T)T.ui();const me=this;[60,350].forEach(ms=>setTimeout(()=>{if(me.chart)me.chart.redraw();},ms));},
  metaAI(){const m=this.meta||{};return {name:m.name,market:m.market,tfLabel:m.tfLabel,unit:m.unit,userScore:this.userScore};},
  key(){const m=this.meta||{};return m.key||"";},
  loadScore(){const all=store.get("analyses",{})||{},L=all[this.key()]||[];const p=L[L.length-1];
   FACTORS.forEach(([k])=>{const r=q(`[data-f="${k}"]`),w=q(`[data-w="${k}"]`);if(r)r.value=p&&p.f&&p.f[k]!=null?p.f[k]:5;if(w)w.value=p&&p.w&&p.w[k]?p.w[k]:DEFW[k];});q(".ta-notes").value="";},
  calcScore(){let s=0,t=0;FACTORS.forEach(([k])=>{const v=+(q(`[data-f="${k}"]`)||{}).value||0,w=+(q(`[data-w="${k}"]`)||{}).value||1;s+=v*w;t+=10*w;const b=q(`[data-fv="${k}"]`);if(b)b.textContent=FA(v);});
   this.userScore=t?Math.round(s/t*100):null;const u=q(".ta-us");u.textContent=this.userScore==null?"—":FA(this.userScore);u.className="ta-us "+(this.userScore>=60?"up":this.userScore<=40?"dn":"");return this.userScore;},
  suggest(){const a=this.a;if(!a)return;const cl=x=>Math.max(0,Math.min(10,Math.round(x)));const vv=n=>{const v=a.votes.find(x=>x.name===n);return v?v.s:0;};
   const s0=a.lv.sup[0],r0=a.lv.res[0];const rr=s0&&r0?(r0.p-a.last)/Math.max(1e-9,a.last-s0.p):1;
   const set={trend:5+a.tScore*5,sr:s0&&r0?(rr>=2?8:rr>=1?6:3):5,vol:a.hasVol?5+vv("OBV")*3+vv("MFI")*1:5,pat:5+Math.sign(a.pat.filter(p=>p.off<=1).reduce((x,p)=>x+p.s,0))*3+Math.sign(a.dv.reduce((x,d)=>x+d.s,0))*1,ind:a.sysScore/10,fund:5,rr:rr>=3?9:rr>=2?7:rr>=1?5:3};
   FACTORS.forEach(([k])=>{const r=q(`[data-f="${k}"]`);if(r)r.value=cl(set[k]);});this.calcScore();toast("امتیازها از روی محاسبات سیستم پر شد؛ «فاندامنتال» را خودت تنظیم کن");},
  save(){if(!this.a||!this.key()){toast("اول یک نماد را تحلیل کن");return;}const all=store.get("analyses",{})||{};const k=this.key();const f={},w={};FACTORS.forEach(([x])=>{f[x]=+(q(`[data-f="${x}"]`)||{}).value;w[x]=+(q(`[data-w="${x}"]`)||{}).value;});
   (all[k]=all[k]||[]).push({t:Date.now(),name:this.meta.name,market:this.meta.market,tf:this.meta.tfLabel,price:this.a.last,user:this.calcScore(),sys:this.a.sysScore,f,w,note:q(".ta-notes").value.trim().slice(0,600)});
   if(all[k].length>30)all[k]=all[k].slice(-30);store.set("analyses",all);q(".ta-notes").value="";this.paintSaved();toast("تحلیل ذخیره شد");},
  paintSaved(){const box=q(".ta-saved");if(!box)return;const all=store.get("analyses",{})||{};const items=[];Object.entries(all).forEach(([k,L])=>(L||[]).forEach((x,i)=>items.push({k,i,x})));items.sort((a,b)=>b.x.t-a.x.t);
   if(!items.length){box.innerHTML=`<p class="ta-msg">هنوز تحلیلی ذخیره نشده است.</p>`;return;}const cur=this.key();
   const fmtD=t=>{try{return new Date(t).toLocaleDateString(ST().en?"en-GB":"fa-IR",{timeZone:"Asia/Tehran",month:"short",day:"numeric"});}catch(e){return"";}};
   box.innerHTML=`<h4>تحلیل‌های ذخیره‌شده</h4>`+items.slice(0,20).map(({k,i,x})=>`<div class="it"><span><b>${ESC(x.name)}</b> <small>${ESC(x.market||"")} · ${ESC(x.tf||"")} · ${fmtD(x.t)}</small>${k===cur?' <span class="ta-chip up">همین نماد</span>':""}<br><small>من ${FA(x.user)} · سیستم ${FA(x.sys)} · قیمت ${NF(x.price)}${x.note?" — "+ESC(x.note.slice(0,80)):""}</small></span><button type="button" class="x" data-ta-del="${ESC(k)}|${i}" aria-label="حذف">✕</button></div>`).join("");}};
 return ws;}

/* inline AI: the same open-source chain the dashboard «تحلیل امروز» card uses (aiRun + mdLite), sheet as fallback */
async function runAI(ws,openSheet){const q=ws.el.querySelector(".ta-ai-out");if(!ws.a){toast("اول داده را بارگذاری کن");return;}const prompt=aiPrompt(ws.a,ws.metaAI());
 const aiRun=fnx("aiRun"),md=fnx("mdLite")||(t=>ESC(t).replace(/\n/g,"<br>"));
 if(openSheet||!aiRun){const ask=fnx("aiAsk");if(ask){try{ask(prompt);}catch(e){log(e);}}else toast("تحلیلگر هوش مصنوعی هنوز آماده نیست");return;}
 if(ws.aiBusy)return;ws.aiBusy=true;q.innerHTML=`<span class="typing" aria-label="در حال تحلیل"><i></i><i></i><i></i></span>`;
 let txt,src="";try{let keep=null,AIo=null;try{AIo=typeof AI!=="undefined"?AI:W.AI;}catch(e){AIo=W.AI;}if(AIo){keep=AIo.msgs;AIo.msgs=[];}let p;try{p=aiRun(prompt);}finally{if(AIo)AIo.msgs=keep;}txt=await p;src=(AIo&&AIo.src)||"";}
 catch(e){txt="تحلیلگر پاسخ نداد: "+(e.message||"خطا");src="آفلاین";}
 ws.aiBusy=false;const off=src==="آفلاین";
 q.innerHTML=(off?`<p class="ta-msg err">سرویس‌های هوش مصنوعی پاسخ ندادند؛ خلاصه آفلاین عمومی نمایش داده شد. جمع‌بندی تکنیکال همین نماد:</p><p>${ESC(summary(ws.a,ws.meta.unit))}</p>`:"")+`<div>${md(txt)}</div><small class="mut">${off?"تحلیل آفلاین":"منبع: "+ESC(src)} · ${DISC}</small>`;}

/* ---------------- market section (segments) ---------------- */
function curLabel(){const s=TA.sel[TA.seg];if(TA.seg==="crypto")return s.sym.replace(/USDT$/,"")+"/USDT";if(TA.seg==="tse")return s.sym;const c=certList().find(x=>x.k===s.k);return c?c.n:s.k;}
async function loadMarket(){const ws=TA.ws.main;if(!ws)return;const id=++TA.req,seg=TA.seg,s=TA.sel[seg];const tfL=(TFS[seg].find(x=>x[0]===s.tf)||[0,""])[1];
 ws.setLoading();paintCtl();
 try{let data,meta;
  if(seg==="crypto"){const r=await loadCrypto(s.sym,s.tf);data={candles:r.k||r.candles,src:r.src,note:""};meta={name:s.sym.replace(/USDT$/,"")+"/USDT",market:"کریپتو",tfLabel:tfL,unit:"دلار",chartTf:s.tf,tf:s.tf,key:"crypto:"+s.sym+":"+s.tf};}
  else if(seg==="tse"){const r=await tseHistory(s);data={...r,candles:aggregate(r.candles,r.closeOnly&&!r.candles.some(c=>isFinite(c.t))?"D":s.tf)};
   if(r.closeOnly&&s.tf!=="D"&&!r.candles.some(c=>isFinite(c.t)))data.note+=" (بدون تاریخ؛ تجمیع هفتگی/ماهانه ممکن نیست)";
   meta={name:s.sym,market:"بورس تهران",tfLabel:tfL,unit:s.kind==="idx"?"واحد":"ریال",chartTf:tfMap[s.tf],tf:s.tf,key:"tse:"+s.sym+":"+s.tf};}
  else{const c=certList().find(x=>x.k===s.k)||certList()[0];if(!c)throw new Error("فهرست گواهی‌ها در دسترس نیست");const r=await certHistory(c);data={...r,candles:aggregate(r.candles,s.tf)};
   meta={name:"گواهی "+c.n,market:"گواهی سپرده بورس کالا",tfLabel:tfL,unit:"تومان",chartTf:tfMap[s.tf],tf:s.tf,key:"cert:"+c.k+":"+s.tf};}
  if(id!==TA.req)return;ws.setData(data,meta);}
 catch(e){if(id!==TA.req)return;ws.setError((e&&e.message)||NOLIVE,curLabel());}}
function paintCtl(){const app=TA.node;if(!app)return;app.querySelectorAll("[data-ta-seg]").forEach(b=>{const on=b.dataset.taSeg===TA.seg;b.classList.toggle("on",on);b.setAttribute("aria-selected",String(on));});
 const s=TA.sel[TA.seg],inp=app.querySelector("#taQ");if(inp&&D.activeElement!==inp)inp.value=TA.seg==="crypto"?s.sym:TA.seg==="tse"?s.sym:curLabel();
 if(inp)inp.placeholder=TA.seg==="crypto"?"جفت‌ارز (مثلاً ETH یا SOLUSDT)":TA.seg==="tse"?"نماد یا شاخص (مثلاً فولاد، شاخص کل)":"گواهی (طلا، نقره، سکه، مس…)";
 if(TA.ws.main)TA.ws.main.paintTf();}
function sugItems(q){q=normFa(toEn(q)).toUpperCase();const seg=TA.seg;
 if(seg==="crypto"){let l=CPAIRS;try{if(W.RCrypto&&W.RCrypto.tickerCache&&W.RCrypto.tickerCache.list.length)l=[...new Set([...CPAIRS,...W.RCrypto.tickerCache.list.filter(x=>!W.RCrypto.excluded||!W.RCrypto.excluded(x.base)).sort((a,b)=>b.qv-a.qv).slice(0,300).map(x=>x.sym)])];}catch(e){}
  return l.filter(s=>!q||s.startsWith(q)||s.replace("USDT","").includes(q)).slice(0,12).map(s=>({v:s,t:s.replace("USDT","")+"/USDT",n:""}));}
 if(seg==="tse")return tseBaked().filter(x=>!q||normFa(x.sym).toUpperCase().includes(q)||normFa(x.name).toUpperCase().includes(q)).slice(0,12).map(x=>({v:JSON.stringify(x.kind==="idx"?{kind:"idx",key:x.key,sym:x.sym,name:x.name}:{kind:"stock",sym:x.sym,name:x.name,ins:x.ins}),t:x.sym,n:x.name}));
 return certList().filter(c=>!q||normFa(c.n).includes(q)||c.s.toUpperCase().includes(q)||c.k.toUpperCase().includes(q)).map(c=>({v:c.k,t:c.n,n:"تاریخچه روزانه · "+NF(c.pc,0)+" ت"}));}
function showSug(q){const box=TA.node&&TA.node.querySelector("#taSug");if(!box)return;const it=sugItems(q);
 const html=it.map(x=>`<button type="button" role="option" data-ta-pick="${ESC(x.v)}"><b>${ESC(x.t)}</b><small>${ESC(x.n||"")}</small></button>`).join("");
 box.innerHTML=(html||`<div class="hd">موردی در فهرست آماده نیست${TA.seg==="tse"?"؛ جستجوی زنده TSETMC…":""}</div>`)+(TA.seg==="tse"&&q.trim()?`<div class="hd ta-live">جستجوی زنده TSETMC…</div>`:"");box.classList.add("on");
 if(TA.seg==="tse"&&q.trim()){clearTimeout(TA.sugT);const my=q;TA.sugT=setTimeout(async()=>{let r=[],err="";try{r=await tseSearch(my);}catch(e){err=NOLIVE;}const inp=TA.node.querySelector("#taQ");if(!inp||inp.value!==my||!box.classList.contains("on"))return;
  const lv=box.querySelector(".ta-live");const extra=r.filter(x=>!it.some(y=>y.t===x.sym)).map(x=>`<button type="button" role="option" data-ta-pick="${ESC(JSON.stringify({kind:"stock",sym:x.sym,name:x.name,ins:x.ins}))}"><b>${ESC(x.sym)}</b><small>${ESC(x.name)} · زنده</small></button>`).join("");
  if(lv)lv.outerHTML=extra||`<div class="hd">${err?err+" (جستجوی زنده)":"نتیجه زنده‌ای پیدا نشد"}</div>`;},350);}}
function hideSug(){const b=TA.node&&TA.node.querySelector("#taSug");if(b)b.classList.remove("on");}
function pick(v){const seg=TA.seg,s=TA.sel[seg];if(seg==="crypto")s.sym=normSym(v);else if(seg==="tse"){let o=null;try{o=JSON.parse(v);}catch(e){o=null;}
  if(!o){const nv=normFa(v),b=tseBaked().find(x=>normFa(x.sym)===nv||normFa(x.name)===nv);o=b?(b.kind==="idx"?{kind:"idx",key:b.key,sym:b.sym,name:b.name}:{kind:"stock",sym:b.sym,name:b.name,ins:b.ins}):{kind:"stock",sym:nv,name:"",ins:null};}
  TA.sel.tse=Object.assign({tf:s.tf},o);}
 else{const c=certList().find(x=>x.k===v)||certList().find(x=>normFa(x.n).includes(normFa(v)))||certList().find(x=>x.s.toUpperCase()===String(v).toUpperCase());if(!c){toast("گواهی پیدا نشد");return;}s.k=c.k;}
 hideSug();saveUI();loadMarket();}

/* ---------------- file section ---------------- */
function fileHTML(){return `<section class="ta-file" aria-labelledby="taFileH"><h3 id="taFileH">نمودار از فایل اکسل</h3>
 <p class="ta-msg">فایل ‎.xlsx، ‎.xls یا ‎.csv با ستون‌های تاریخ، باز، بالا، پایین، پایانی و حجم (یا فقط قیمت پایانی). تاریخ شمسی (۱۴۰۵/۰۹/۱۵)، میلادی و تاریخ سریالی اکسل پشتیبانی می‌شود. فایل فقط در همین مرورگر خوانده می‌شود.</p>
 <div class="ta-drop"><input type="file" id="taFile" accept=".xlsx,.xls,.csv,.txt,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" aria-label="انتخاب فایل اکسل یا CSV"><button type="button" class="ta-btn" id="taSample">⬇ دانلود قالب نمونه CSV</button></div>
 <div id="taFileSt" class="ta-msg" aria-live="polite"></div>
 <div id="taFileCfg" hidden><label class="ta-map" style="grid-template-columns:1fr"><span>برگه (Sheet)</span><select id="taSheet"></select></label><div class="ta-map" id="taMap"></div>
  <div class="ta-map"><label>نام نمودار<input id="taFName" style="min-height:44px;background:var(--s2);color:var(--tx);border:1px solid var(--line);border-radius:8px;padding:0 8px;font:inherit;font-size:16px"></label><label>تایم‌فریم داده<select id="taFTf"><option value="D">روزانه</option><option value="W">هفتگی (تجمیع)</option><option value="M">ماهانه (تجمیع)</option></select></label></div>
  <div class="ta-prev" id="taPrev"></div><div class="acts"><button type="button" class="ta-btn pri" id="taDraw">رسم نمودار و تحلیل</button></div></div>
 <div id="taFileWs"></div></section>`;}
/* bytes → text: UTF-8 first, Windows-1256 (Persian Excel CSV) if UTF-8 shows replacement characters */
async function decodeText(buf,f){const TD=W.TextDecoder||(typeof TextDecoder!=="undefined"?TextDecoder:null);
 if(TD){let t=new TD("utf-8").decode(buf);if(/\uFFFD/.test(t)){try{t=new TD("windows-1256").decode(buf);}catch(e){}}return t;}
 return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result||""));r.onerror=()=>rej(r.error||new Error("خواندن فایل ممکن نشد"));r.readAsText(f,"utf-8");});}
async function readFile(f){const st=TA.node.querySelector("#taFileSt"),cfg=TA.node.querySelector("#taFileCfg");cfg.hidden=true;st.className="ta-msg";st.textContent="در حال خواندن «"+f.name+"»…";
 try{const name=f.name||"فایل",isCSV=/\.(csv|txt)$/i.test(name)||/csv|text\/plain/.test(f.type||"");const buf=await (f.arrayBuffer?f.arrayBuffer():new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(r.error);r.readAsArrayBuffer(f);}));
  let sheets;if(isCSV){sheets={"CSV":parseCSV(await decodeText(buf,f))};}
  else{st.textContent="در حال بارگذاری کتابخانه SheetJS…";const X=await loadXLSX();const wb=X.read(new Uint8Array(buf),{type:"array",cellDates:true});sheets={};wb.SheetNames.forEach(n=>{sheets[n]=X.utils.sheet_to_json(wb.Sheets[n],{header:1,raw:true,defval:null,blankrows:false});});}
  const names=Object.keys(sheets).filter(n=>(sheets[n]||[]).length);if(!names.length)throw new Error("فایل خالی است");
  TA.file={name:name.replace(/\.[^.]+$/,""),sheets,sheet:names.sort((a,b)=>sheets[b].length-sheets[a].length)[0]};
  TA.node.querySelector("#taSheet").innerHTML=Object.keys(sheets).map(n=>`<option value="${ESC(n)}" ${n===TA.file.sheet?"selected":""}>${ESC(n)} (${FA(sheets[n].length)} ردیف)</option>`).join("");
  TA.node.querySelector("#taFName").value=TA.file.name;fileMapUI();cfg.hidden=false;st.textContent=`«${name}» خوانده شد. ستون‌ها خودکار تشخیص داده شد؛ در صورت نیاز تغییر بده و «رسم نمودار» را بزن.`;drawFile();}
 catch(e){st.className="ta-msg err";st.textContent="خطا: "+(e.message||"فایل خوانده نشد");}}
function fileMapUI(){const F=TA.file;if(!F)return;const rows=F.sheets[F.sheet]||[];const det=detectCols(rows);F.det=det;F.map=Object.assign({},det.map);
 TA.node.querySelector("#taMap").innerHTML=ROLES.map(([r,n])=>`<label>${n}<select data-ta-map="${r}"><option value="">—</option>${det.headers.map((h,j)=>`<option value="${j}" ${F.map[r]===j?"selected":""}>${ESC(h||("ستون "+FA(j+1)))}</option>`).join("")}</select></label>`).join("");
 const st=det.head+1,sample=rows.slice(Math.max(0,det.head),st+5);TA.node.querySelector("#taPrev").innerHTML=`<table>${sample.map((r,i)=>`<tr>${(r||[]).slice(0,10).map(c=>i===0&&det.head>=0?`<th>${ESC(c)}</th>`:`<td>${ESC(c instanceof Date?c.toISOString().slice(0,10):c)}</td>`).join("")}</tr>`).join("")}</table>`;}
function drawFile(){const F=TA.file,st=TA.node.querySelector("#taFileSt");if(!F)return;try{const rows=F.sheets[F.sheet];const r=buildCandles(rows,F.det,F.map);const tf=TA.node.querySelector("#taFTf").value;
  if(!TA.ws.file){TA.ws.file=makeWS("file");TA.node.querySelector("#taFileWs").appendChild(TA.ws.file.el);}
  const name=TA.node.querySelector("#taFName").value.trim()||F.name;const k=r.dated?aggregate(r.candles,tf):r.candles;
  const note=[`${FA(r.candles.length)} ردیف از برگه «${ESC(F.sheet)}»`,r.closeOnly?"فقط قیمت پایانی (نمودار خطی)":"",!r.dated?"بدون تاریخ معتبر؛ ترتیب ردیف‌ها حفظ شد":"",r.reversed?"ترتیب جدیدبه‌قدیم برعکس شد":"",r.skipped?`${FA(r.skipped)} ردیف نامعتبر رد شد`:"",!r.dated&&tf!=="D"?"تجمیع بدون تاریخ ممکن نیست":""].filter(Boolean).join(" · ");
  TA.ws.file.setData({candles:k,closeOnly:r.closeOnly,src:"فایل",note,baked:false},{name,market:"فایل اکسل",tfLabel:{D:"روزانه",W:"هفتگی",M:"ماهانه"}[tf],tf,chartTf:tfMap[tf],unit:"",key:"file:"+name});
  st.className="ta-msg";st.textContent=`نمودار «${name}» رسم شد (${FA(k.length)} کندل).`;}
 catch(e){st.className="ta-msg err";st.textContent="خطا: "+(e.message||"رسم ممکن نشد");}}
function downloadSample(){try{const blob=new Blob([sampleCSV()],{type:"text/csv;charset=utf-8"});const U=W.URL||W.webkitURL;if(!U||!U.createObjectURL)throw new Error("دانلود در این مرورگر پشتیبانی نمی‌شود");
  const url=U.createObjectURL(blob),a=D.createElement("a");a.href=url;a.download="romon-ta-template.csv";a.rel="noopener";D.body.appendChild(a);a.click();setTimeout(()=>{a.remove();try{U.revokeObjectURL(url);}catch(e){}},1000);toast("قالب نمونه دانلود شد");}
 catch(e){toast(e.message||"دانلود ممکن نشد");}}

/* ---------------- app shell + events ---------------- */
function build(){const app=D.createElement("div");app.className="ta-app";app.id="taApp";
 app.innerHTML=`<div class="ta-seg" role="tablist" aria-label="بازار">${SEGS.map(([k,n])=>`<button type="button" role="tab" data-ta-seg="${k}">${n}</button>`).join("")}</div>
 <div class="ta-ctl"><div class="ta-search"><input id="taQ" type="search" autocomplete="off" spellcheck="false" aria-label="جستجوی نماد" aria-controls="taSug" aria-autocomplete="list"><button type="button" id="taGo" aria-label="نمایش">برو</button><div class="ta-sug" id="taSug" role="listbox"></div></div>
  <button type="button" class="ta-btn" id="taRe" title="دریافت دوباره" aria-label="دریافت دوباره">↻</button></div>
 <div id="taMainWs"></div>${fileHTML()}`;
 TA.ws.main=makeWS("main");app.querySelector("#taMainWs").appendChild(TA.ws.main.el);
 /* capture phase: our AI buttons are handled here so generic [data-ask] rebinding elsewhere never double-fires */
 app.addEventListener("click",safe(e=>{const t=e.target;if(!t||!t.closest)return;let b;
  if((b=t.closest("[data-ta-ai]"))){e.preventDefault();e.stopPropagation();runAI(TA.ws[b.dataset.taAi]);return;}
  if((b=t.closest("[data-ta-chat]"))){e.preventDefault();e.stopPropagation();runAI(TA.ws[b.dataset.taChat],true);return;}},true));
 app.addEventListener("click",safe(e=>{const t=e.target;if(!t||!t.closest)return;let b;
  if((b=t.closest("[data-ta-seg]"))){TA.seg=b.dataset.taSeg;saveUI();hideSug();loadMarket();return;}
  if((b=t.closest("[data-ta-tf]"))){TA.sel[TA.seg].tf=b.dataset.taTf;saveUI();loadMarket();return;}
  if((b=t.closest("[data-ta-pick]"))){pick(b.dataset.taPick);return;}
  if(t.closest("#taGo")){const v=app.querySelector("#taQ").value.trim();if(v)pick(v);return;}
  if(t.closest("#taRe")){loadMarket();return;}
  if((b=t.closest("[data-ovl]"))){const k=b.dataset.ovl;if(k==="fc5")TA.ovl.fc=TA.ovl.fc===5?0:5;else if(k==="fc20")TA.ovl.fc=TA.ovl.fc===20?0:20;else TA.ovl[k]=!TA.ovl[k];saveUI();Object.values(TA.ws).forEach(w=>{if(w&&w.a){w.paint(false);if(/^fc/.test(k)&&w.chart)w.chart.reset();}});return;}
  const wsOf=n=>Object.values(TA.ws).find(w=>w&&w.el.contains(n));
  const w0=wsOf(t);
  if((b=t.closest("[data-tool]"))){if(w0&&w0.tools){if(!w0.a){toast("اول نمودار را بارگذاری کن");return;}const m=b.dataset.tool;w0.tools.setTool(w0.tools.tool===m&&m!=="cursor"?"cursor":m);}return;}
  if((b=t.closest("[data-tact]"))){if(w0&&w0.tools){const a=b.dataset.tact;if(a==="del"){if(!w0.tools.del())toast("اول یک رسم را با لمس انتخاب کن");}else if(a==="clear"){const n0=w0.tools.list.length;if(!n0){toast("رسمی برای پاک کردن نیست");return;}const cf=W.confirm;if(typeof cf==="function"&&!w0.tools.fs){let ok=true;try{ok=cf.call(W,`همه ${FA(n0)} رسم این نماد پاک شود؟ (با «برگشت» قابل بازگشت است)`);}catch(e){ok=true;}if(ok===false)return;}w0.tools.clear();toast(`${FA(n0)} رسم پاک شد`);}else if(a==="undo"){if(!w0.tools.undoOne())toast("موردی برای برگشت نیست");}}return;}
  if((b=t.closest("[data-tmag]"))){if(w0&&w0.tools){w0.tools.toggleMagnet();toast(w0.tools.magnet?"آهنربا روشن: نقطه‌ها به OHLC کندل می‌چسبند":"آهنربا خاموش");}return;}
  if((b=t.closest("[data-treset]"))){if(w0&&w0.chart)w0.chart.reset();return;}
  if((b=t.closest("[data-tfs]"))){if(w0)w0.fullscreen();return;}
  if((b=t.closest("[data-ta-ftf]"))){const sel=app.querySelector("#taFTf");if(sel){sel.value=b.dataset.taFtf;drawFile();}return;}
  if((b=t.closest("[data-ind-open]"))){if(w0)w0.openSheet();return;}
  if((b=t.closest("[data-ind-close]"))){if(w0)w0.closeSheet();return;}
  if((b=t.closest("[data-ind-add]"))){if(w0){w0.addInd(b.dataset.indAdd);}return;}
  if((b=t.closest("[data-ind-del]"))){if(w0)w0.delInd(b.dataset.indDel);return;}
  if((b=t.closest("[data-ta-save]"))){TA.ws[b.dataset.taSave].save();return;}
  if((b=t.closest("[data-ta-sugg]"))){TA.ws[b.dataset.taSugg].suggest();return;}
  if((b=t.closest("[data-ta-del]"))){const [k,i]=b.dataset.taDel.split("|");const all=store.get("analyses",{})||{};if(all[k]){all[k].splice(+i,1);if(!all[k].length)delete all[k];store.set("analyses",all);}Object.values(TA.ws).forEach(w=>w&&w.paintSaved());return;}
  if(t.closest("#taSample")){downloadSample();return;}
  if(t.closest("#taDraw")){drawFile();return;}
  if(!t.closest(".ta-search"))hideSug();}));
 app.addEventListener("input",safe(e=>{const t=e.target;if(t.id==="taQ"){showSug(t.value);return;}
  if(t.dataset&&t.dataset.indQ!==undefined){const sh=t.closest(".ta-sheet");if(sh)sh.querySelector(".ta-shl").innerHTML=sheetListHTML(t.value);return;}
  if(t.dataset&&(t.dataset.f||t.dataset.w)){const ws=Object.values(TA.ws).find(w=>w&&w.el.contains(t));if(ws)ws.calcScore();}}));
 app.addEventListener("change",safe(e=>{const t=e.target;if(t.id==="taFile"&&t.files&&t.files[0]){readFile(t.files[0]);return;}
  if(t.id==="taSheet"&&TA.file){TA.file.sheet=t.value;fileMapUI();drawFile();return;}
  if(t.dataset&&t.dataset.taMap&&TA.file){TA.file.map[t.dataset.taMap]=t.value===""?null:+t.value;drawFile();return;}
  if(t.id==="taFTf"){drawFile();return;}
  if(t.dataset&&t.dataset.indPu){const ws=Object.values(TA.ws).find(w=>w&&w.el.contains(t));if(ws)ws.setIndParam(t.dataset.indPu,t.dataset.indPk,t.value);return;}
  if(t.dataset&&t.dataset.indCol){const ws=Object.values(TA.ws).find(w=>w&&w.el.contains(t));if(ws)ws.setIndColor(t.dataset.indCol,t.value);return;}
  if(t.dataset&&t.dataset.w){const ws=Object.values(TA.ws).find(w=>w&&w.el.contains(t));if(ws)ws.calcScore();}}));
 app.addEventListener("focusin",safe(e=>{if(e.target.id==="taQ")showSug(e.target.value===curLabel()||e.target.value===TA.sel[TA.seg].sym?"":e.target.value);}));
 app.addEventListener("keydown",safe(e=>{const t=e.target;if(t.id==="taQ"){if(e.key==="Enter"){e.preventDefault();const f=app.querySelector("#taSug.on [data-ta-pick]");const v=t.value.trim();if(TA.seg!=="crypto"&&f&&v)pick(f.dataset.taPick);else if(v)pick(v);}
  else if(e.key==="Escape")hideSug();else if(e.key==="ArrowDown"){const f=app.querySelector("#taSug.on [data-ta-pick]");if(f){e.preventDefault();f.focus();}}return;}
  if(t.dataset&&t.dataset.taPick&&(e.key==="ArrowDown"||e.key==="ArrowUp")){e.preventDefault();const n=e.key==="ArrowDown"?t.nextElementSibling:t.previousElementSibling;if(n&&n.dataset&&n.dataset.taPick)n.focus();else if(e.key==="ArrowUp")app.querySelector("#taQ").focus();}
  if(e.key==="Escape")hideSug();}));
 return app;}
function setTop(){try{const h=D.querySelector("header");if(TA.node)TA.node.style.setProperty("--ta-top",((h&&h.offsetHeight)||0)+"px");}catch(e){}}
let LIS=false;function listeners(){if(LIS)return;LIS=true;W.addEventListener("resize",safe(setTop));
 D.addEventListener("fullscreenchange",safe(()=>{if(!D.fullscreenElement)Object.values(TA.ws).forEach(w=>{if(w&&w.tools&&w.tools.fs)w.fullscreen(false);});}));
 D.addEventListener("keydown",safe(e=>{if(e.key!=="Escape")return;Object.values(TA.ws).forEach(w=>{if(!w)return;const sh=w.el.querySelector(".ta-sheet");if(sh&&!sh.hidden){w.closeSheet();return;}if(w.tools&&w.tools.fs&&w.tools.tool==="cursor"&&w.tools.sel<0)w.fullscreen(false);});}));}
function mount(el){el=el||byId("view");if(!el)return;css();listeners();const root=el.querySelector("#taRoot");if(!root)return;
 const first=!TA.node;if(first)TA.node=build();
 if(TA.node.parentNode!==root){root.textContent="";root.appendChild(TA.node);}
 setTimeout(setTop,0);
 if(first){paintCtl();loadMarket();}else{paintCtl();Object.values(TA.ws).forEach(w=>{if(!w)return;if(w.a)w.paint(false);else w.paintSaved();if(w.chart)w.chart.redraw();});}}
const run=safe((tab,el)=>{if(tab==="ta")mount(el);else if(tab==="boot"&&tabNow()==="ta")mount(el);
 if(tab!=="ta"&&tab!=="boot"){Object.values(TA.ws).forEach(w=>{if(w&&w.chart&&w.chart.state.fs)w.chart.fs(false);if(w&&w.tools&&w.tools.fs)w.fullscreen(false);if(w)w.closeSheet();});}});
(W.ROMON_HOOKS=W.ROMON_HOOKS||[]).push(run);
/* auto-refresh the live crypto chart every 60 s while the tab is open (TSE/cert are daily; no polling) */
setInterval(safe(()=>{if(tabNow()==="ta"&&TA.seg==="crypto"&&TA.ws.main&&TA.ws.main.a&&!TA.ws.main.aiBusy&&D.visibilityState!=="hidden"){const ae=D.activeElement;if(ae&&TA.node&&TA.node.contains(ae)&&/INPUT|SELECT|TEXTAREA/.test(ae.nodeName))return;
 const s=TA.sel.crypto,ws=TA.ws.main,id=TA.req;loadCrypto(s.sym,s.tf).then(r=>{if(id!==TA.req||TA.seg!=="crypto")return;const k=r.k||r.candles;if(!k||k.length<2)return;ws.data={...ws.data,candles:k,src:r.src};ws.k=k.filter(c=>isFinite(c.c));ws.a=analyze(ws.k,{});ws.paint(false);}).catch(()=>{});}}),60000);

W.RTA={version:3,TOOLS,ptI,chanOff,fibLevels,INDS,userLayers,ind,analyze,summary,patterns,divergences,levels:levelsOf,aggregate,fromCloses,fixScale,parseDate,j2g,g2j,num,parseCSV,detectCols,buildCandles,sampleCSV,loadXLSX,aiPayload,aiPrompt,
 tseHistory,certHistory,loadCrypto,state:TA,mount,load:loadMarket,pick,drawFile,readFile,CERT_SLUG};
})();
