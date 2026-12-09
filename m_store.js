/* m_store.js — Romon toolbox: RStore (local + cloud state), account sheet, watchlist, capital.
   Plain browser JS, no build step. Loaded after core.js / tabs1.js / tabs2.js / db-config.js.
   Integration: window.ROMON_HOOKS (fn(tabId, el)) — tabs: dash, tse, cert, ime, trade, hold, gold, risk, macro, plus 'boot'.
   Public API: window.RStore  (get/set/on/remove/ns/all/keys/ready/backend/cloud...). */
(function(){
"use strict";
if(window.RStore&&window.RStore._v)return;
var W=window,D=document;
var STATE_KEY="romon.state.v1",AUTH_KEY="romon-auth",DOMAIN="romon-market.app";

/* ---------------- small helpers ---------------- */
var FA_D="۰۱۲۳۴۵۶۷۸۹",AR_D="٠١٢٣٤٥٦٧٨٩";
function toAscii(s){return String(s==null?"":s).replace(/[۰-۹]/g,function(d){return FA_D.indexOf(d);}).replace(/[٠-٩]/g,function(d){return AR_D.indexOf(d);});}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function isEn(){try{return !!(W.S&&W.S.en);}catch(e){return false;}}
function faD(x){x=String(x);return isEn()?x:x.replace(/\d/g,function(d){return FA_D[d];});}
function NF(v,d){if(typeof W.nf==="function")return W.nf(v,d);if(v==null||isNaN(v))return "—";return faD(Number(v).toLocaleString("en-US",{minimumFractionDigits:d||0,maximumFractionDigits:d==null?2:d}));}
function PCT(v){if(typeof W.pct==="function")return W.pct(v,2);if(v==null||isNaN(v))return "—";return (v>=0?"▴ ":"▾ ")+faD(Math.abs(v).toFixed(2))+"٪";}
function CLS(v){return v>0?"up":v<0?"dn":"";}
function TOAST(m){try{if(typeof W.toast==="function")W.toast(m);}catch(e){}}
function clone(v){return v===undefined?undefined:JSON.parse(JSON.stringify(v));}
function debounce(fn,ms){var t;return function(){var a=arguments,self=this;clearTimeout(t);t=setTimeout(function(){fn.apply(self,a);},ms);};}
function getJSON(u,ms){ms=ms||8000;var ctl=typeof AbortController!=="undefined"?new AbortController():null;var t=setTimeout(function(){if(ctl)ctl.abort();},ms);
 return Promise.resolve().then(function(){return fetch(u,ctl?{signal:ctl.signal}:{});}).then(function(r){if(!r.ok)throw new Error("HTTP "+r.status);return r.json();}).finally(function(){clearTimeout(t);});}
function usdtLive(){try{return W.S&&W.S.usdtIrt||null;}catch(e){return null;}}

/* ---------------- 1. STORAGE ---------------- */
var backend="memory",mem={},idb=null;
function lsOK(){try{var k="__rs_t";W.localStorage.setItem(k,"1");W.localStorage.removeItem(k);return true;}catch(e){return false;}}
function idbOpen(){return new Promise(function(res,rej){try{var r=W.indexedDB.open("romon-store",1);r.onupgradeneeded=function(){r.result.createObjectStore("kv");};r.onsuccess=function(){res(r.result);};r.onerror=function(){rej(r.error);};r.onblocked=function(){rej(new Error("blocked"));};}catch(e){rej(e);}});}
function idbReq(mode,fn){return new Promise(function(res){try{var tx=idb.transaction("kv",mode),st=tx.objectStore("kv"),rq=fn(st);rq.onsuccess=function(){res(rq.result);};rq.onerror=function(){res(undefined);};}catch(e){res(undefined);}});}
function kvGet(k){if(backend==="localStorage"){try{return Promise.resolve(W.localStorage.getItem(k));}catch(e){}}
 if(backend==="indexedDB"&&idb)return idbReq("readonly",function(s){return s.get(k);}).then(function(v){return v==null?null:v;});
 return Promise.resolve(mem.hasOwnProperty(k)?mem[k]:null);}
function kvSet(k,v){mem[k]=v;if(backend==="localStorage"){try{W.localStorage.setItem(k,v);return Promise.resolve();}catch(e){}}
 if(backend==="indexedDB"&&idb)return idbReq("readwrite",function(s){return s.put(v,k);});return Promise.resolve();}
function kvDel(k){delete mem[k];if(backend==="localStorage"){try{W.localStorage.removeItem(k);return Promise.resolve();}catch(e){}}
 if(backend==="indexedDB"&&idb)return idbReq("readwrite",function(s){return s.delete(k);});return Promise.resolve();}

function defaults(){return {watchlist:[],capital:{},settings:{},_ts:0};}
var state=defaults(),loaded=false,preload={},listeners=[];
function fire(key,val,src){listeners.slice().forEach(function(l){if(l.key==null||l.key===key||key==="*"){try{l.fn(key,val,src);}catch(e){console.error(e);}}});}
var persist=debounce(function(){kvSet(STATE_KEY,JSON.stringify(state));},150);
function persistNow(){return kvSet(STATE_KEY,JSON.stringify(state));}

var ready=(function(){
 if(lsOK())backend="localStorage";
 var p=Promise.resolve();
 if(backend!=="localStorage"&&W.indexedDB){p=idbOpen().then(function(db){idb=db;backend="indexedDB";}).catch(function(){backend="memory";});}
 return p.then(function(){return kvGet(STATE_KEY);}).then(function(raw){
   if(raw){try{var o=typeof raw==="string"?JSON.parse(raw):raw;if(o&&typeof o==="object"){var keep=state;state=Object.assign(defaults(),o);
     Object.keys(preload).forEach(function(k){state[k]=keep[k];});if(Object.keys(preload).length){state._ts=keep._ts;persist();}}}catch(e){}}
   loaded=true;preload={};fire("*",null,"load");
 }).catch(function(){loaded=true;});
})();

var RStore={_v:1,
 ready:ready,
 get backend(){return backend;},
 get(key,def){var v=state[key];return v===undefined?def:clone(v);},
 set(key,val){if(!key||key==="_ts")return;state[key]=clone(val);state._ts=Date.now();if(!loaded)preload[key]=1;persist();fire(key,clone(val),"local");Cloud.schedule();},
 remove(key){if(!(key in state))return;delete state[key];state._ts=Date.now();persist();fire(key,undefined,"local");Cloud.schedule();},
 /* on(fn) → every change; on(key, fn) → that key only (and full reloads, key "*"). Returns an unsubscribe fn. */
 on(a,b){var l=typeof a==="function"?{key:null,fn:a}:{key:a,fn:b};listeners.push(l);return function(){var i=listeners.indexOf(l);if(i>=0)listeners.splice(i,1);};},
 /* namespaced store for other modules: RStore.ns("crypto").set("alerts",[...]) → key "crypto.alerts" */
 ns(prefix){var p=prefix+".";return {get:function(k,d){return RStore.get(p+k,d);},set:function(k,v){RStore.set(p+k,v);},remove:function(k){RStore.remove(p+k);},on:function(k,fn){return RStore.on(p+k,fn);}};},
 all(){return clone(state);},
 keys(){return Object.keys(state).filter(function(k){return k!=="_ts";});},
 updatedAt(){return state._ts||0;},
 flush(){return persistNow();},
 /* replace the whole state (import) — obj is a plain object of keys; fires "*" and syncs */
 replaceAll(obj,opt){if(!obj||typeof obj!=="object"||Array.isArray(obj))throw new Error("bad data");var o=clone(obj);delete o._ts;
  state=Object.assign(defaults(),o);state._ts=opt&&opt.ts!=null?opt.ts:Date.now();loaded=true;preload={};var p=persistNow();
  try{applyCapitalToS();}catch(e){}fire("*",null,opt&&opt.src||"import");if(!(opt&&opt.noSync))Cloud.schedule();return p;},
 /* wipe this device's copy. Signed in: _ts=0 so the cloud copy wins and is pulled back (cloud is NOT wiped). */
 clearLocal(){var signed=!!Cloud.user;var p=RStore.replaceAll({}, {ts:0,src:"clear",noSync:true});return p.then(function(){return signed?Cloud.pull():null;});}
};
W.RStore=RStore;

/* ---------------- 2. CLOUD + LOGIN (Supabase) ---------------- */
var authStorage={getItem:function(k){return kvGet("sb:"+k);},setItem:function(k,v){return kvSet("sb:"+k,v);},removeItem:function(k){return kvDel("sb:"+k);}};
var Cloud={sb:null,user:null,status:"local",err:"",lastSync:0,libP:null,clientP:null,timer:null,busy:false,
 cfg:function(){var c=W.ROMON_DB||{};return c.url&&c.key?c:null;},
 lib:function(){if(W.supabase&&W.supabase.createClient)return Promise.resolve(W.supabase);if(this.libP)return this.libP;
  this.libP=new Promise(function(res,rej){var s=D.createElement("script");s.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";s.async=true;
   var t=setTimeout(function(){rej(new Error("timeout"));},20000);
   s.onload=function(){clearTimeout(t);W.supabase&&W.supabase.createClient?res(W.supabase):rej(new Error("no supabase"));};
   s.onerror=function(){clearTimeout(t);rej(new Error("load failed"));};(D.head||D.documentElement).appendChild(s);});
  var self=this;this.libP.catch(function(){self.libP=null;});return this.libP;},
 client:function(){var self=this;if(this.sb)return Promise.resolve(this.sb);if(this.clientP)return this.clientP;var c=this.cfg();if(!c)return Promise.reject(new Error("not configured"));
  this.clientP=this.lib().then(function(lib){
   self.sb=lib.createClient(c.url,c.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,storage:authStorage,storageKey:AUTH_KEY}});
   self.sb.auth.onAuthStateChange(function(ev,sess){var u=sess&&sess.user||null,was=self.user&&self.user.id;self.user=u;
    if(!u){self.status="local";}else if(u.id!==was){setTimeout(function(){self.pull();},0);}paintAcct();});
   return self.sb.auth.getSession().then(function(r){var u=r&&r.data&&r.data.session&&r.data.session.user;if(u&&!self.user){self.user=u;setTimeout(function(){self.pull();},0);}paintAcct();return self.sb;});
  });
  this.clientP.catch(function(){self.clientP=null;});return this.clientP;},
 /* restore a saved session at boot without loading the library when there is none */
 resume:function(){var self=this;if(!this.cfg())return;ready.then(function(){return kvGet("sb:"+AUTH_KEY);}).then(function(v){if(v)self.client().catch(function(e){self.err=String(e.message||e);paintAcct();});});},
 email:function(u){u=String(u||"").trim();return u.indexOf("@")>=0?u.toLowerCase():u.toLowerCase()+"@"+DOMAIN;},
 signIn:function(u,pw){var self=this;return this.client().then(function(sb){return sb.auth.signInWithPassword({email:self.email(u),password:pw});}).then(function(r){if(r.error)throw r.error;self.user=r.data.user;return self.pull();});},
 signUp:function(u,pw,meta){var self=this;return this.client().then(function(sb){var o={email:self.email(u),password:pw};if(meta)o.options={data:meta};return sb.auth.signUp(o);}).then(function(r){if(r.error)throw r.error;if(!r.data.session)return "confirm";self.user=r.data.user;return self.pull();});},
 signOut:function(scope){var self=this;clearTimeout(this.timer);var p=this.sb?(scope==="global"?this.sb.auth.signOut({scope:"global"}):this.sb.auth.signOut()):Promise.resolve();return p.catch(function(){}).then(function(){self.user=null;self.status="local";paintAcct();});},
 pull:function(){var self=this;if(!this.sb||!this.user)return Promise.resolve();var uid=this.user.id;self.status="syncing";paintAcct();
  return this.sb.from("user_data").select("data,updated_at").eq("user_id",uid).maybeSingle().then(function(r){
   if(r.error)throw r.error;var row=r.data;
   if(row&&row.data&&typeof row.data==="object"){
    var rts=Date.parse(row.updated_at)||0,lts=state._ts||0,remote=Object.assign({},row.data);delete remote._ts;
    var local=Object.assign({},state);delete local._ts;
    var merged=rts>lts?Object.assign({},local,remote):Object.assign({},remote,local);
    var same=JSON.stringify(merged)===JSON.stringify(Object.assign({},remote));
    var changed=JSON.stringify(merged)!==JSON.stringify(local);
    state=Object.assign(defaults(),merged);state._ts=Math.max(rts,lts);persist();
    if(changed){applyCapitalToS();fire("*",null,"cloud");}
    if(!same||lts>rts)return self.push();
    self.status="synced";self.lastSync=Date.now();self.err="";paintAcct();return;
   }
   return self.push();
  }).catch(function(e){self.status="error";self.err=String(e&&e.message||e);paintAcct();});},
 push:function(){var self=this;if(!this.sb||!this.user)return Promise.resolve();if(this.busy){this.schedule();return Promise.resolve();}this.busy=true;
  var now=new Date().toISOString();
  return this.sb.from("user_data").upsert({user_id:this.user.id,data:state,updated_at:now},{onConflict:"user_id"}).then(function(r){
   self.busy=false;if(r.error)throw r.error;self.status="synced";self.lastSync=Date.now();self.err="";paintAcct();
  }).catch(function(e){self.busy=false;self.status="error";self.err=String(e&&e.message||e);paintAcct();});},
 schedule:function(){var self=this;if(!this.user)return;clearTimeout(this.timer);this.timer=setTimeout(function(){self.push();},2000);}
};
RStore.cloud=Cloud;
RStore.signIn=function(u,p){return Cloud.signIn(u,p);};
RStore.signOut=function(scope){return Cloud.signOut(scope);};
RStore.signUp=function(u,p,meta){return Cloud.signUp(u,p,meta);};
RStore.user=function(){return Cloud.user?{id:Cloud.user.id,email:Cloud.user.email}:null;};

/* ---------------- styles (only what existing CSS lacks) ---------------- */
function injectCSS(){if(D.getElementById("rsCss"))return;var st=D.createElement("style");st.id="rsCss";st.textContent=[
 "#rsAcctBtn{min-width:var(--tap,44px);min-height:var(--tap,44px);padding:0 var(--sp3,12px);display:inline-flex;align-items:center;justify-content:center;gap:4px;background:var(--s2);color:var(--tx);border:1px solid var(--line);border-radius:var(--r-m,12px);font-size:var(--fs-sm,13px);white-space:nowrap;cursor:pointer}",
 "#rsAcctBtn:hover{background:var(--s3)}#rsAcctBtn.on{border-color:var(--up);color:var(--up)}",
 "@media (max-width:420px){#rsAcctBtn .rs-lbl{display:none}}",
 ".rs-sheet{position:fixed;inset:0;z-index:55;background:var(--scrim,rgba(0,0,0,.5));visibility:hidden;opacity:0;pointer-events:none;transition:opacity .2s,visibility 0s linear .3s}",
 ".rs-sheet.on{visibility:visible;opacity:1;pointer-events:auto;transition:opacity .2s}",
 ".rs-sheet .in{position:absolute;left:0;right:0;bottom:0;margin-inline:auto;max-width:480px;max-height:88vh;overflow-y:auto;background:var(--s1);color:var(--tx);border:1px solid var(--line);border-bottom:0;border-radius:var(--r-xl,24px) var(--r-xl,24px) 0 0;box-shadow:var(--shadow-2);padding:var(--sp4,16px) var(--pad-r,16px) calc(var(--sp4,16px) + env(safe-area-inset-bottom)) var(--pad,16px);transform:translateY(100%);transition:transform .3s var(--ease,ease)}",
 ".rs-sheet.on .in{transform:none}",
 "@media (min-width:768px){.rs-sheet .in{top:50%;bottom:auto;border-bottom:1px solid var(--line);border-radius:var(--r-xl,24px);transform:translateY(-40%);opacity:0;transition:transform .25s,opacity .2s}.rs-sheet.on .in{transform:translateY(-50%);opacity:1}}",
 ".rs-sheet h3{margin:0 0 var(--sp2,8px);padding-inline-end:96px;min-height:var(--tap,44px);display:flex;align-items:center;font-size:var(--fs-sec,18px);font-weight:600}",
 ".rs-sheet .rs-close{position:absolute;top:var(--sp4,16px);left:var(--pad,16px);background:var(--s2);color:var(--tx);border:1px solid var(--line);border-radius:var(--r-m,12px);min-height:var(--tap,44px);padding:0 var(--sp3,12px);cursor:pointer}",
 ".rs-st{display:flex;align-items:center;gap:6px;padding:var(--sp2,8px) var(--sp3,12px);border-radius:var(--r-m,12px);background:var(--s2);font-size:var(--fs-sm,13px);margin:var(--sp2,8px) 0}",
 ".rs-st.ok{background:var(--up-soft);color:var(--up)}.rs-st.err{background:var(--dn-soft);color:var(--dn)}",
 ".rs-sheet .form button.ghost,.rs-ghost{background:var(--s2)!important;color:var(--tx)!important;border:1px solid var(--line)!important}",
 ".rs-wl .rs-rows{margin-top:var(--sp2,8px)}.rs-wl .kv>span:first-child a{color:inherit;text-decoration:none;border-bottom:1px dashed var(--line-strong)}",
 ".rs-wl .kv .rs-t{font-size:var(--fs-cap,12px);color:var(--mut);margin-inline-start:6px}",
 ".rs-wl .kv>b{min-width:84px;text-align:left}.rs-wl .kv>em{font-style:normal;min-width:64px;text-align:left;font-size:var(--fs-sm,13px)}",
 ".rs-wl .form select{flex:0 0 96px}",
 ".rs-cap .rs-r{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:var(--sp1,4px) var(--sp2,8px);align-items:center;padding:var(--sp2,8px) 0;border-bottom:1px solid var(--line)}",
 ".rs-cap .rs-r:last-child{border-bottom:0}",
 ".rs-cap .rs-r>label{font-size:var(--fs-sm,13px);color:var(--tx);display:flex;align-items:center;gap:6px}",
 ".rs-cap .rs-p{font-variant-numeric:tabular-nums;text-align:left;font-weight:600;font-size:var(--fs-sm,13px)}.rs-cap .rs-p small{display:block;font-weight:400;color:var(--mut);font-size:var(--fs-cap,12px)}",
 ".rs-cap .rs-in{grid-column:1/-1;display:flex;gap:var(--sp2,8px);align-items:center}",
 ".rs-cap .rs-in input{flex:1 1 auto;min-width:0;min-height:var(--tap,44px);background:var(--s2);color:var(--tx);border:1px solid var(--line);border-radius:var(--r-m,12px);padding:var(--sp2,8px) var(--sp3,12px);font-size:max(16px,var(--fs-body,15px));font-variant-numeric:tabular-nums;direction:ltr;text-align:left}",
 ".rs-cap .rs-in input:focus-visible{outline:2px solid var(--acc);outline-offset:0}",
 ".rs-cap .rs-u{flex:none;color:var(--mut);font-size:var(--fs-cap,12px);min-width:36px}",
 ".rs-seg{flex:none;display:inline-flex;border:1px solid var(--line);border-radius:var(--r-m,12px);overflow:hidden}",
 ".rs-seg button{min-height:var(--tap,44px);min-width:var(--tap,44px);padding:0 10px;background:var(--s2);color:var(--mut);border:0;font-size:var(--fs-sm,13px);cursor:pointer}",
 ".rs-seg button.on{background:var(--acc-fill);color:var(--on-acc,#fff);font-weight:600}",
 "@media (min-width:600px){.rs-cap .rs-r{grid-template-columns:150px minmax(0,1fr) 84px}.rs-cap .rs-in{grid-column:auto}.rs-cap .rs-p{order:3}}",
 ".rs-tot{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--sp2,8px);margin:var(--sp3,12px) 0}",
 ".rs-tot>div{background:var(--s2);border-radius:var(--r-m,12px);padding:var(--sp2,8px) var(--sp3,12px)}.rs-tot small{display:block;color:var(--mut);font-size:var(--fs-cap,12px)}.rs-tot b{font-size:var(--fs-h3,16px);font-variant-numeric:tabular-nums}",
 ".rs-acts{display:flex;flex-wrap:wrap;gap:var(--sp2,8px);align-items:center;margin-top:var(--sp2,8px)}",
 ".rs-btn{display:inline-flex;align-items:center;justify-content:center;min-height:var(--tap,44px);min-width:var(--tap,44px);padding:0 var(--sp4,16px);background:var(--acc-fill);color:var(--on-acc,#fff);border:0;border-radius:var(--r-m,12px);font-size:var(--fs-sm,13px);font-weight:600;cursor:pointer}",
 ".rs-btn:hover{background:var(--acc-fill-hi)}",
 "#view>.rs-capcard{grid-column:1/-1}"
 ].join("\n");(D.head||D.documentElement).appendChild(st);}

/* ---------------- account button + sheet ---------------- */
function initHeader(){injectCSS();
 if(!D.getElementById("rsAcctBtn")){var b=D.createElement("button");b.id="rsAcctBtn";b.type="button";b.setAttribute("aria-haspopup","dialog");
  var mb=D.getElementById("menuBtn");if(mb&&mb.parentNode)mb.insertAdjacentElement("afterend",b);else{var top=D.querySelector("header .top")||D.querySelector("header");if(top)top.appendChild(b);else return;}}
 if(!D.getElementById("rsAcct")){var sh=D.createElement("div");sh.id="rsAcct";sh.className="rs-sheet";sh.setAttribute("role","dialog");sh.setAttribute("aria-modal","true");sh.setAttribute("aria-labelledby","rsAcctT");
  sh.innerHTML='<div class="in"><button type="button" class="rs-close" data-rs-act="close">✕ بستن</button><h3 id="rsAcctT">حساب کاربری</h3><div id="rsAcctBody"></div></div>';D.body.appendChild(sh);}
 paintAcct();}
function acctOpen(){var s=D.getElementById("rsAcct");if(!s)return;paintAcct(true);s.classList.add("on");
 if(Cloud.cfg()&&!Cloud.sb)Cloud.client().catch(function(e){Cloud.err="کتابخانه ابری بارگذاری نشد";paintAcct();});
 setTimeout(function(){var i=D.getElementById("rsAcU");if(i&&!Cloud.user)try{i.focus();}catch(e){}},50);}
function acctClose(){var s=D.getElementById("rsAcct");if(s)s.classList.remove("on");var b=D.getElementById("rsAcctBtn");if(b)try{b.focus();}catch(e){}}
var acctMsg="";
function backendName(){return backend==="localStorage"?"حافظه مرورگر":backend==="indexedDB"?"IndexedDB مرورگر":"حافظه موقت (با بستن صفحه پاک می‌شود)";}
var lastUid=null;
function authEvt(){var id=Cloud.user&&Cloud.user.id||null;if(id===lastUid)return;lastUid=id;try{D.dispatchEvent(new W.CustomEvent("rs-auth",{detail:{user:Cloud.user}}));}catch(e){}}
function paintAcct(full){authEvt();var b=D.getElementById("rsAcctBtn");
 if(b){var u=Cloud.user,name=u&&u.email?u.email.replace("@"+DOMAIN,""):"";if(name.length>12)name=name.slice(0,11)+"…";
  b.innerHTML='<span aria-hidden="true">👤</span><span class="rs-lbl">'+(u?esc(name):"ورود")+"</span>";b.classList.toggle("on",!!(u&&Cloud.status==="synced"));
  b.setAttribute("aria-label",u?"حساب کاربری: "+(u.email||""):"ورود به حساب");b.title=u?(Cloud.status==="synced"?"همگام‌سازی ابری فعال":"فقط ذخیره محلی"):"ورود";}
 var body=D.getElementById("rsAcctBody");if(!body)return;
 var sheetOn=D.getElementById("rsAcct").classList.contains("on");
 var ae=D.activeElement;if(!full&&sheetOn&&ae&&body.contains(ae)&&/INPUT/.test(ae.nodeName)){var stl=body.querySelector(".rs-st");if(stl)stl.outerHTML=statusLine();return;}
 var h;
 if(!Cloud.cfg()){h='<p>پایگاه داده ابری هنوز تنظیم نشده؛ ذخیره روی همین دستگاه انجام می‌شود</p><div class="rs-st">فقط ذخیره محلی · '+backendName()+"</div>";}
 else if(Cloud.user){h=statusLine()+'<div class="kv"><span>حساب</span><b dir="ltr">'+esc(Cloud.user.email||"")+'</b></div><div class="kv"><span>آخرین همگام‌سازی</span><small>'+(Cloud.lastSync&&typeof W.ago==="function"?W.ago(Cloud.lastSync):Cloud.lastSync?"انجام شد":"—")+'</small></div>'+
  '<div class="rs-acts">'+(W.RUser?'<button type="button" class="rs-btn" data-rs-act="panel">پنل کاربری</button>':"")+'<button type="button" class="rs-btn" data-rs-act="sync">↻ همگام‌سازی الان</button><button type="button" class="rs-btn rs-ghost" data-rs-act="logout">خروج</button></div><small class="mut">واچ‌لیست، دارایی‌ها و تنظیمات روی همه دستگاه‌هایی که با این حساب وارد شوی یکی می‌شود.</small>';}
 else if(W.RUser&&W.RUser.mode&&W.RUser.mode!=="in"){h=statusLine()+W.RUser.authHTML();}
 else{h=statusLine()+'<form class="form col" id="rsAcForm" autocomplete="on"><label>نام کاربری یا ایمیل<input id="rsAcU" name="username" autocomplete="username" dir="ltr" autocapitalize="none" spellcheck="false" placeholder="romon"></label><label>رمز عبور<input id="rsAcP" name="password" type="password" autocomplete="current-password" dir="ltr"></label>'+
  '<div class="rs-acts"><button type="submit" class="rs-btn">ورود</button><button type="button" class="rs-btn rs-ghost" data-rs-act="signup">ساخت حساب</button>'+(W.RUser?'<button type="button" class="rs-btn rs-ghost" data-rs-act="forgot">فراموشی رمز</button>':"")+'</div></form>'+(acctMsg?'<p class="mut" role="status">'+esc(acctMsg)+"</p>":"")+'<small class="mut">نام کاربری بدون @ به‌صورت <span dir="ltr">name@'+DOMAIN+"</span> ثبت می‌شود. تا وقتی وارد نشوی، داده‌ها فقط روی همین دستگاه ذخیره می‌شوند.</small>";}
 body.innerHTML=h;if(W.RUser&&W.RUser.afterPaint)try{W.RUser.afterPaint(body);}catch(e){}}
function statusLine(){var on=Cloud.user&&Cloud.status==="synced";var t=on?"همگام‌سازی ابری فعال ✓":Cloud.user&&Cloud.status==="syncing"?"در حال همگام‌سازی…":"فقط ذخیره محلی";
 if(Cloud.user&&Cloud.status==="error")t="فقط ذخیره محلی · خطای همگام‌سازی";
 return '<div class="rs-st '+(on?"ok":Cloud.status==="error"&&Cloud.user?"err":"")+'" role="status">'+t+(on?"":" · "+backendName())+"</div>";}
function errFa(e){var m=String(e&&e.message||e||"");if(/invalid login/i.test(m))return "نام کاربری یا رمز اشتباه است.";if(/already registered|already exists/i.test(m))return "این نام کاربری قبلاً ثبت شده؛ وارد شو.";
 if(/password/i.test(m)&&/6|short|least/i.test(m))return "رمز باید دست‌کم ۶ نویسه باشد.";if(/not confirmed/i.test(m))return "ایمیل هنوز تأیید نشده.";if(/load|fetch|network|timeout/i.test(m))return "اتصال به سرور برقرار نشد؛ دوباره امتحان کن.";return "خطا: "+m;}
function doAuth(kind){var u=(D.getElementById("rsAcU")||{}).value,p=(D.getElementById("rsAcP")||{}).value;
 if(!u||!p){acctMsg="نام کاربری و رمز را وارد کن.";paintAcct(true);return;}
 acctMsg=kind==="up"?"در حال ساخت حساب…":"در حال ورود…";paintAcct(true);
 (kind==="up"?Cloud.signUp(u,p):Cloud.signIn(u,p)).then(function(r){acctMsg=r==="confirm"?"حساب ساخته شد؛ ایمیل تأیید را باز کن و بعد وارد شو.":"";paintAcct(true);if(r!=="confirm")TOAST("وارد شدی ✓");})
 .catch(function(e){acctMsg=errFa(e);paintAcct(true);});}

/* ---------------- 3. WATCHLIST ---------------- */
var CRYPTO=["BTC","ETH","SOL","BNB","XRP","DOGE","ADA","TON","TRX","AVAX","DOT","LINK","POL","LTC","BCH","SHIB","PEPE","NEAR","APT","SUI","ARB","OP","ATOM","XLM","HBAR","ALGO","STRK","ZEC","ETC","FIL","ICP","UNI","AAVE","INJ","TIA","SEI","WIF","NOT","PAXG","XAUT","RENDER","FET","ONDO","JUP","ENA","WLD","BONK","FLOKI","CAKE","XMR"];
var TSE_COMMON=["فولاد","فملی","شپنا","شبندر","شتران","خودرو","خساپا","وبملت","وتجارت","وپارس","وبصادر","شستا","کگل","کچاد","فارس","پارسان","اخابر","همراه","وغدیر","ومعادن","تاپیکو","حکشتیرانی","فخوز","کاوه","شپدیس","زاگرس","جم","تاپیکو","سیمان","ستران","سفارس","سخوز","سصوفی","سشمال","ساروم","سدشت","فرآور","کرمان","خپارس","وخارزم","آپ","رمپنا","مپنا","دی","وکغدیر","شتبریز","فپردیس","کگاز"];
function bakedStocks(){var B=W.BAKED||{},m={};(B.picks||[]).forEach(function(p){m[p.s]={p:p.p,ch:p.ch,link:p.link,n:p.n};});return m;}
function stockSyms(){var B=W.BAKED||{},set={};(B.picks||[]).forEach(function(p){set[p.s]=1;});(B.yesterday||[]).forEach(function(y){set[y[0]]=1;});
 ((B.cement||{}).lead||[]).forEach(function(l){set[l[0]]=1;});TSE_COMMON.forEach(function(s){set[s]=1;});return Object.keys(set);}
function cryptoSyms(){var set={};CRYPTO.forEach(function(s){set[s]=1;});((W.BAKED||{}).radar||[]).forEach(function(r){set[String(r[0]).replace(/USDT$/,"")]=1;});return Object.keys(set);}
function normSym(s,t){s=toAscii(String(s||"")).trim().replace(/\s+/g," ");if(t==="token"){s=s.toUpperCase().replace(/[^A-Z0-9]/g,"");s=s.replace(/(USDT|USDC|USD|IRT|TMN)$/,"")||s;}return s;}
function guessType(s){return /[A-Za-z]/.test(s)&&!/[\u0600-\u06FF]/.test(s)?"token":/[\u0600-\u06FF]/.test(s)?"stock":null;}
function WL(){var a=RStore.get("watchlist",[]);return Array.isArray(a)?a.filter(function(x){return x&&x.s;}):[];}

var TP={},TPsrc="",TPat=0,TPbusy=false,SQ={};
function fetchTokens(){var syms=WL().filter(function(x){return x.t==="token";}).map(function(x){return x.s;});
 if(!syms.length||TPbusy)return Promise.resolve();if(D.hidden&&TPat)return Promise.resolve();TPbusy=true;
 var need=syms.slice(),got={},src=[];
 function fill(name,map){var n=0;need=need.filter(function(s){if(map[s]){got[s]=map[s];n++;return false;}return true;});if(n)src.push(name);}
 var chainP=[
  function(){return getJSON("https://www.okx.com/api/v5/market/tickers?instType=SPOT").then(function(d){var m={};(d.data||[]).forEach(function(t){var p=String(t.instId||"").split("-");if(p[1]==="USDT"&&need.indexOf(p[0])>=0){var c=+t.last,o=+t.open24h;if(c)m[p[0]]={usd:c,ch:o?(c/o-1)*100:null};}});fill("OKX",m);});},
  function(){return getJSON("https://api.bybit.com/v5/market/tickers?category=spot").then(function(d){var m={};((d.result||{}).list||[]).forEach(function(t){var s=String(t.symbol||"");if(/USDT$/.test(s)){var b=s.slice(0,-4);if(need.indexOf(b)>=0&&+t.lastPrice)m[b]={usd:+t.lastPrice,ch:t.price24hPcnt!=null?+t.price24hPcnt*100:null};}});fill("Bybit",m);});},
  function(){return getJSON("https://api.nobitex.ir/market/stats?srcCurrency="+need.map(function(s){return s.toLowerCase();}).join(",")+"&dstCurrency=rls").then(function(d){var m={},st=d.stats||{},r=rateNow().v;
   Object.keys(st).forEach(function(k){var b=k.split("-")[0].toUpperCase(),v=st[k];if(v&&!v.isClosed&&+v.latest){var irt=+v.latest/10;m[b]={irt:irt,usd:r?irt/r:null,ch:v.dayChange!=null?+v.dayChange:null};}});fill("Nobitex",m);});}
 ];
 var i=0;function next(){if(!need.length||i>=chainP.length)return Promise.resolve();return chainP[i++]().catch(function(){}).then(next);}
 return next().then(function(){
  need.forEach(function(s){var tk=W.S&&W.S.tk&&W.S.tk[s+"USDT"];if(tk&&tk.c){got[s]={usd:tk.c,ch:tk.ch};if(src.indexOf("جریان زنده")<0)src.push("جریان زنده");}});
  Object.keys(got).forEach(function(s){got[s].at=Date.now();TP[s]=got[s];});if(Object.keys(got).length){TPsrc=src.join("، ");TPat=Date.now();}
  TPbusy=false;paintPrices();}).catch(function(){TPbusy=false;});}
function stockQuote(s){var c=SQ[s];if(c&&Date.now()-c.at<60000)return c;var q=null;
 try{if(W.RMarket&&typeof W.RMarket.quote==="function")q=W.RMarket.quote(s);}catch(e){q=null;}
 var bk=bakedStocks()[s]||null;
 if(q&&typeof q.then==="function"){SQ[s]=Object.assign({},bk||{},{at:Date.now(),pending:true});q.then(function(r){if(r){SQ[s]=normQ(r,bk);paintPrices();}}).catch(function(){});return SQ[s];}
 SQ[s]=q?normQ(q,bk):Object.assign({},bk||{},{at:Date.now(),baked:!!bk});return SQ[s];}
function normQ(r,bk){var o={at:Date.now()};o.p=r.p!=null?+r.p:r.price!=null?+r.price:r.last!=null?+r.last:bk&&bk.p;o.ch=r.ch!=null?+r.ch:r.change!=null?+r.change:r.pct!=null?+r.pct:bk&&bk.ch;
 o.link=r.link||r.url||(bk&&bk.link)||(r.insCode?"https://www.tsetmc.com/instInfo/"+r.insCode:null);o.n=r.n||r.name||(bk&&bk.n);o.live=!!r.live;o.lat=r.live&&r.at?r.at:null;o.baked=!r.live&&o.p!=null;return o;}
function hmT(t){try{return new Date(t).toLocaleTimeString(isEn()?"en-GB":"fa-IR",{hour:"2-digit",minute:"2-digit",timeZone:"Asia/Tehran"});}catch(e){return"";}}
function frTag(live,at,baked){return live&&at?' <small class="fr live">زنده '+hmT(at)+"</small>":baked?' <small class="fr baked">ذخیره‌شده '+esc((W.BAKED||{}).asOf||"")+"</small>":at?' <small class="fr stale">'+hmT(at)+"</small>":"";}
function pxHTML(x){if(x.t==="token"){var q=TP[x.s];if(!q)return ["…",""];var p=(q.usd!=null?"$"+NF(q.usd):NF(q.irt,0)+" ت")+frTag(q.at&&Date.now()-q.at<120000,q.at,false);return [p,q.ch!=null?PCT(q.ch):"—",q.ch];}
 var s=stockQuote(x.s);return [s.p!=null?NF(s.p,0)+" <small>ریال</small>"+frTag(s.live,s.lat,s.baked||(!s.live&&s.p!=null)):'<small class="mut">داده موجود نیست</small>',s.ch!=null?PCT(s.ch):"—",s.ch];}
function rowHTML(x,i){var link=null,label=esc(x.s),sub="";
 if(x.t==="stock"){var s=stockQuote(x.s);link=s.link||null;if(s.n)sub=' title="'+esc(s.n)+'"';}
 var name=link?'<a href="'+esc(link)+'" target="_blank" rel="noopener"'+sub+">"+label+"</a>":label;var px=pxHTML(x);
 return '<div class="kv" data-rs-row="'+esc(x.t+":"+x.s)+'"><span>'+name+'<span class="rs-t">'+(x.t==="token"?"توکن":"سهم")+'</span></span><b data-rs-px>'+px[0]+'</b><em data-rs-ch class="'+CLS(px[2])+'">'+px[1]+'</em><button type="button" class="x" data-rs-del="'+i+'" aria-label="حذف '+label+'">✕</button></div>';}
function rowsHTML(filter){var a=WL(),h=a.map(function(x,i){return filter&&x.t!==filter?"":rowHTML(x,i);}).join("");
 return h||'<small class="mut">'+(filter==="stock"?"هنوز سهمی اضافه نکرده‌ای.":"هنوز نمادی اضافه نکرده‌ای. مثلاً BTC یا فولاد.")+"</small>";}
function wlFoot(filter){var hasTok=!filter&&WL().some(function(x){return x.t==="token";});var hasSt=WL().some(function(x){return x.t==="stock";});var p=[];
 if(hasTok)p.push("توکن‌ها: "+(TPat?TPsrc+" · هر ۳۰ ثانیه":"در حال دریافت…"));
 if(hasSt)p.push("سهم‌ها: "+(W.RMarket&&W.RMarket.quote?"داده بازار":"قیمت ذخیره‌شده "+esc((W.BAKED||{}).asOf||""))+"، فقط نمادهای شناخته‌شده قیمت دارند");return p.join(" · ");}
var drafts={};
function wlCard(scope){var filter=scope==="tse"?"stock":null,id="rsWl_"+scope;
 var opts=(filter?stockSyms():stockSyms().concat(cryptoSyms())).map(function(s){return '<option value="'+esc(s)+'">';}).join("");
 var sel=filter?'<input type="hidden" id="'+id+'T" value="stock">':'<select id="'+id+'T" aria-label="نوع"><option value="stock">سهم</option><option value="token"'+(drafts[scope+"T"]==="token"?" selected":"")+">توکن</option></select>";
 return '<section class="card rs-wl" data-hook data-rs="wl-'+scope+'"><h3>'+(filter?"واچ‌لیست من (بورس)":"واچ‌لیست من")+'</h3>'+
  '<div class="form"><input id="'+id+'I" list="'+id+'L" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="نماد" placeholder="'+(filter?"نماد سهم، مثلاً فولاد":"نماد: BTC یا فولاد")+'" value="'+esc(drafts[scope]||"")+'">'+sel+'<button type="button" data-rs-add="'+scope+'">افزودن</button></div>'+
  '<datalist id="'+id+'L">'+opts+'</datalist><div class="rs-rows" data-rs-rows="'+(filter||"")+'">'+rowsHTML(filter)+'</div><small class="mut" data-rs-foot>'+wlFoot(filter)+"</small></section>";}
function mountWL(scope,el){var sec=el.querySelector('[data-rs="wl-'+scope+'"]');
 if(sec){refreshRows(sec);return;}
 var node=htmlNode(wlCard(scope));var first=el.firstElementChild;
 if(first&&first.nextElementSibling)el.insertBefore(node,first.nextElementSibling);else el.appendChild(node);}
function refreshRows(sec){var r=sec.querySelector("[data-rs-rows]");if(!r)return;var f=r.getAttribute("data-rs-rows")||null;
 var ae=D.activeElement;if(ae&&r.contains(ae))return;r.innerHTML=rowsHTML(f);var ft=sec.querySelector("[data-rs-foot]");if(ft)ft.innerHTML=wlFoot(f);}
function paintPrices(){D.querySelectorAll("[data-rs-row]").forEach(function(row){var k=row.getAttribute("data-rs-row"),i=k.indexOf(":"),x={t:k.slice(0,i),s:k.slice(i+1)},px=pxHTML(x);
 var b=row.querySelector("[data-rs-px]"),c=row.querySelector("[data-rs-ch]");if(b&&b.innerHTML!==px[0])b.innerHTML=px[0];if(c){if(c.innerHTML!==px[1])c.innerHTML=px[1];c.className=CLS(px[2]);}});
 D.querySelectorAll(".rs-wl [data-rs-foot]").forEach(function(f){var r=f.parentNode.querySelector("[data-rs-rows]");f.innerHTML=wlFoot(r&&r.getAttribute("data-rs-rows")||null);});}
function wlAdd(scope){var id="rsWl_"+scope,inp=D.getElementById(id+"I"),ts=D.getElementById(id+"T");if(!inp)return;var raw=inp.value.trim();if(!raw){try{inp.focus();}catch(e){}return;}
 var t=scope==="tse"?"stock":(ts&&ts.value)||"stock";var g=guessType(raw);if(scope!=="tse"&&g&&g!==t&&!drafts[scope+"Tset"])t=g;
 if(t==="stock"&&g==="token"&&scope==="tse"){TOAST("در این کارت فقط سهم بورس تهران اضافه می‌شود");return;}
 var s=normSym(raw,t);if(!s)return;var a=WL();if(a.some(function(x){return x.t===t&&x.s===s;})){TOAST("این نماد در واچ‌لیست هست");return;}
 a.push({s:s,t:t,at:Date.now()});drafts[scope]="";drafts[scope+"Tset"]=false;inp.value="";RStore.set("watchlist",a);TOAST((t==="token"?"توکن ":"سهم ")+s+" اضافه شد");if(t==="token")fetchTokens();}
function wlDel(i){var a=WL();if(i<0||i>=a.length)return;var s=a[i].s;a.splice(i,1);
 /* the pressed delete button sits inside the rows that refreshRows() refuses to rebuild while focused → move focus to the add field first (bug: row stayed visible until reload) */
 var ae=D.activeElement,sec=ae&&ae.closest&&ae.closest(".rs-wl");if(ae&&ae.blur)ae.blur();RStore.set("watchlist",a);TOAST(s+" حذف شد");if(sec){var inp=sec.querySelector("input[list]");if(inp)try{inp.focus({preventScroll:true});}catch(e){}}}
function htmlNode(h){var t=D.createElement("template");t.innerHTML=h.trim();return t.content.firstElementChild;}

/* ---------------- 4. CAPITAL ---------------- */
var CAP_ROWS=[["crypto","کریپتو","#f59e0b","crypto"],["tse","بورس تهران","#3b82f6","stock"],["gold","طلا","#eab308","gold"],["cert","گواهی سپرده / کالا","#14b8a6","ime"],["cash","نقد","#94a3b8",null]];
var RATE={v:null,src:"",at:0};
function rateNow(){var l=usdtLive();if(l)return {v:l,src:"تتر زنده"};if(RATE.v)return {v:RATE.v,src:RATE.src};var b=W.BAKED&&W.BAKED.fx&&(W.BAKED.fx.usdt||W.BAKED.fx.usd);return {v:b||null,src:"ذخیره‌شده"};}
function fetchRate(){if(usdtLive())return Promise.resolve();if(RATE.at&&Date.now()-RATE.at<55000)return Promise.resolve();
 return getJSON("https://api.nobitex.ir/market/stats?srcCurrency=usdt&dstCurrency=rls").then(function(d){var s=(d.stats||{})["usdt-rls"];if(!s||!+s.latest)throw 0;RATE={v:+s.latest/10,src:"نوبیتکس",at:Date.now()};})
 .catch(function(){return getJSON("https://call4.tgju.org/ajax.json").then(function(d){var c=(d.current||{}).price_dollar_rl;var v=c&&+String(c.p||c.price||"").replace(/[^\d.]/g,"");if(!v)throw 0;RATE={v:v/10,src:"tgju",at:Date.now()};});})
 .catch(function(){}).then(function(){paintCapTotals();});}
function CAP(){var c=RStore.get("capital",{})||{};return c;}
function capVals(c){c=c||CAP();var r=rateNow().v||0,o={};CAP_ROWS.forEach(function(d){var v=+c[d[0]]||0;if(d[0]==="crypto"&&(c.cryptoCur||"usd")==="usd")v=v*r;o[d[0]]=v;});return o;}
function applyCapitalToS(){try{var S=W.S;if(!S)return;var c=CAP();if(!Object.keys(c).length)return;var v=capVals(c);
 if(S.port){S.port.crypto=Math.round(v.crypto);S.port.stock=v.tse;S.port.gold=v.gold;S.port.ime=v.cert;}
 if(c.target&&S.target)Object.keys(S.target).forEach(function(k){if(c.target[k]!=null)S.target[k]=+c.target[k];});}catch(e){}}
/* number field formatting: thousands separators while typing, Persian/English digits, caret kept */
function sepCh(){return isEn()?",":"٬";}function decCh(){return isEn()?".":"٫";}
function parseNum(s){s=toAscii(s).replace(/[٬,\s]/g,"").replace(/[٫]/g,".").replace(/[^\d.]/g,"");var i=s.indexOf(".");if(i>=0)s=s.slice(0,i+1)+s.slice(i+1).replace(/\./g,"");var n=parseFloat(s);return isNaN(n)?0:n;}
function fmtNum(raw,allowDec){var s=toAscii(raw).replace(/[٬,\s]/g,"").replace(/[٫]/g,".").replace(/[^\d.]/g,"");
 var dot=allowDec?s.indexOf("."):-1;var ip=(dot>=0?s.slice(0,dot):s).replace(/\./g,""),fp=dot>=0?s.slice(dot+1).replace(/\./g,"").slice(0,8):null;
 ip=ip.replace(/^0+(?=\d)/,"");var g=ip.replace(/\B(?=(\d{3})+(?!\d))/g,",");var out=g+(fp!=null?"."+fp:"");
 out=out.replace(/,/g,sepCh()).replace(/\./g,decCh());return faD(out);}
function fmtVal(n,allowDec){if(!n)return "";var s=allowDec?String(Math.round(n*1e8)/1e8):String(Math.round(n));return fmtNum(s,allowDec);}
function isSig(ch){return /[0-9۰-۹٠-٩]/.test(ch)||ch==="."||ch==="٫";}
function liveFormat(inp){var allowDec=inp.getAttribute("data-dec")==="1";var old=inp.value,pos=inp.selectionStart==null?old.length:inp.selectionStart;
 var k=0;for(var i=0;i<pos&&i<old.length;i++)if(isSig(old[i]))k++;var nv=fmtNum(old,allowDec);if(nv===old)return;inp.value=nv;
 var p=0,c=0;while(p<nv.length&&c<k){if(isSig(nv[p]))c++;p++;}try{if(D.activeElement===inp)inp.setSelectionRange(p,p);}catch(e){}}
function capHTML(){var c=CAP(),cur=c.cryptoCur||"usd",tg=c.target||(W.S&&W.S.target)||{};
 var rows=CAP_ROWS.map(function(d){var k=d[0],dec=k==="crypto"&&cur==="usd";
  var unit=k==="crypto"?'<div class="rs-seg" role="group" aria-label="واحد کریپتو"><button type="button" data-rs-cur="usd" class="'+(cur==="usd"?"on":"")+'" aria-pressed="'+(cur==="usd")+'">دلار</button><button type="button" data-rs-cur="irt" class="'+(cur==="irt"?"on":"")+'" aria-pressed="'+(cur==="irt")+'">تومان</button></div>':'<span class="rs-u">تومان</span>';
  return '<div class="rs-r"><label for="rsCap_'+k+'"><i class="dot" style="background:'+d[2]+'"></i>'+d[1]+'</label><div class="rs-in"><input id="rsCap_'+k+'" type="text" inputmode="'+(dec?"decimal":"numeric")+'" autocomplete="off" enterkeyhint="done" data-rs-cap="'+k+'" data-dec="'+(dec?1:0)+'" placeholder="۰" value="'+esc(fmtVal(+c[k]||0,dec))+'">'+unit+'</div>'+
   '<div class="rs-p" data-rs-pct="'+k+'">—'+(d[3]&&tg[d[3]]!=null?'<small>هدف '+faD(tg[d[3]])+"٪</small>":"")+"</div></div>";}).join("");
 var tgt=W.S&&W.S.target?'<h4>تخصیص هدف (٪)</h4><div class="form">'+[["crypto","کریپتو"],["stock","بورس"],["gold","طلا"],["ime","بورس کالا"]].map(function(x){return '<label>'+x[1]+' ٪<input type="text" inputmode="numeric" data-rs-tgt="'+x[0]+'" value="'+esc(faD(tg[x[0]]!=null?tg[x[0]]:W.S.target[x[0]]))+'"></label>';}).join("")+"</div>":"";
 return '<h3>کل دارایی من</h3><div class="rs-cap">'+rows+'</div><div class="rs-tot"><div><small>جمع (تومان)</small><b data-rs-tot="irt">—</b></div><div><small>جمع (دلار)</small><b data-rs-tot="usd">—</b></div></div>'+
  '<div class="donutw"><span data-rs-donut></span><div data-rs-rate class="mut"></div></div>'+
  '<div class="rs-acts"><button type="button" class="rs-btn" data-rs-act="capsave">ذخیره</button><small class="mut" data-rs-capst>'+(c.at?"ذخیره‌شده":"تغییرات خودکار ذخیره می‌شود")+"</small></div>"+tgt;}
function readCapForm(sec){var c=CAP();sec.querySelectorAll("[data-rs-cap]").forEach(function(i){c[i.getAttribute("data-rs-cap")]=parseNum(i.value);});
 var t=c.target||{};sec.querySelectorAll("[data-rs-tgt]").forEach(function(i){t[i.getAttribute("data-rs-tgt")]=parseNum(i.value);});if(Object.keys(t).length)c.target=t;return c;}
function paintCapTotals(sec,c){sec=sec||D.querySelector('[data-rs="cap"]');if(!sec)return;c=c||readCapForm(sec);var v=capVals(c),r=rateNow(),tot=0;CAP_ROWS.forEach(function(d){tot+=v[d[0]];});
 var tg=c.target||(W.S&&W.S.target)||{};
 CAP_ROWS.forEach(function(d){var e=sec.querySelector('[data-rs-pct="'+d[0]+'"]');if(!e)return;var p=tot?v[d[0]]/tot*100:0;
  e.innerHTML=(tot?NF(p,1)+"٪":"—")+(d[3]&&tg[d[3]]!=null?"<small>هدف "+faD(tg[d[3]])+"٪</small>":"");});
 var a=sec.querySelector('[data-rs-tot="irt"]'),b=sec.querySelector('[data-rs-tot="usd"]');if(a)a.textContent=NF(tot,0)+" ت";if(b)b.textContent=r.v?"$"+NF(tot/r.v,0):"—";
 var dn=sec.querySelector("[data-rs-donut]");if(dn&&typeof W.donut==="function")dn.innerHTML=tot?W.donut(CAP_ROWS.map(function(d){return {v:v[d[0]],c:d[2]};}),120):"";
 var rt=sec.querySelector("[data-rs-rate]");if(rt)rt.innerHTML=r.v?"نرخ دلار (تتر): <b>"+NF(r.v,0)+"</b> تومان · "+esc(r.src):"نرخ دلار در دسترس نیست";}
var capSaveDeb=debounce(function(){saveCap(true);},900);
function saveCap(toastIt){var sec=D.querySelector('[data-rs="cap"]');if(!sec)return;var c=readCapForm(sec);c.at=Date.now();RStore.set("capital",c);applyCapitalToS();
 var st=sec.querySelector("[data-rs-capst]");if(st)st.textContent="ذخیره شد ✓";if(toastIt)TOAST("ذخیره شد ✓");}
function mountCap(el){var sec=el.querySelector('[data-rs="cap"]');
 if(sec){var ae=D.activeElement;if(!(ae&&sec.contains(ae)))paintCapTotals(sec);return;}
 var host=[].slice.call(el.querySelectorAll("section.card")).find(function(s){var h=s.querySelector("h3");return h&&/^\s*کل دارایی/.test(h.textContent);});
 if(host){host.setAttribute("data-keep","");host.setAttribute("data-rs","cap");host.innerHTML=capHTML();sec=host;}
 else{sec=htmlNode('<section class="card" data-hook data-rs="cap">'+capHTML()+"</section>");el.appendChild(sec);}
 sec.classList.add("rs-capcard");paintCapTotals(sec);fetchRate();}

/* ---------------- events (delegated, survive re-renders) ---------------- */
D.addEventListener("click",function(e){var t=e.target&&e.target.closest?e.target:null;if(!t)return;var b;
 if(t.closest("#rsAcctBtn")){e.preventDefault();if(Cloud.user&&W.RUser&&W.RUser.open){W.RUser.open();return;}acctOpen();return;}
 var sh=D.getElementById("rsAcct");if(sh&&sh.classList.contains("on")&&t===sh){acctClose();return;}
 if((b=t.closest("[data-rs-act]"))){var a=b.getAttribute("data-rs-act");
  if(a==="close")acctClose();else if(a==="logout")Cloud.signOut().then(function(){TOAST("از حساب خارج شدی؛ داده‌ها روی دستگاه می‌مانند");});
  else if(a==="sync"){Cloud.pull().then(function(){if(Cloud.status==="synced")TOAST("همگام شد ✓");});}
  else if(a==="signup"){if(W.RUser&&W.RUser.setMode)W.RUser.setMode("up");else doAuth("up");}
  else if(a==="forgot"){if(W.RUser&&W.RUser.setMode)W.RUser.setMode("forgot");}
  else if(a==="panel"){acctClose();if(W.RUser&&W.RUser.open)W.RUser.open();}else if(a==="capsave")saveCap(true);return;}
 if((b=t.closest("[data-rs-add]"))){wlAdd(b.getAttribute("data-rs-add"));return;}
 if((b=t.closest("[data-rs-del]"))){wlDel(+b.getAttribute("data-rs-del"));return;}
 if((b=t.closest("[data-rs-cur]"))){var sec=b.closest('[data-rs="cap"]');if(!sec)return;var c=readCapForm(sec),nc=b.getAttribute("data-rs-cur"),old=c.cryptoCur||"usd";if(nc===old)return;
  var r=rateNow().v;if(r&&c.crypto)c.crypto=nc==="irt"?Math.round(c.crypto*r):Math.round(c.crypto/r*100)/100;c.cryptoCur=nc;c.at=Date.now();RStore.set("capital",c);
  sec.innerHTML=capHTML();paintCapTotals(sec);applyCapitalToS();TOAST("ذخیره شد ✓");return;}
},false);
D.addEventListener("submit",function(e){if(e.target&&e.target.id==="rsAcForm"){e.preventDefault();doAuth("in");}});
D.addEventListener("keydown",function(e){var t=e.target;if(e.key==="Escape"){var sh=D.getElementById("rsAcct");if(sh&&sh.classList.contains("on"))acctClose();return;}
 if(e.key==="Enter"&&t&&t.id&&/^rsWl_(\w+)I$/.test(t.id)){e.preventDefault();wlAdd(t.id.replace(/^rsWl_|I$/g,""));}
 if(e.key==="Enter"&&t&&t.hasAttribute&&t.hasAttribute("data-rs-cap")){e.preventDefault();saveCap(true);try{t.blur();}catch(x){}}});
D.addEventListener("input",function(e){var t=e.target;if(!t||!t.getAttribute)return;
 var m=t.id&&/^rsWl_(\w+)I$/.exec(t.id);if(m){drafts[m[1]]=t.value;var ts=D.getElementById("rsWl_"+m[1]+"T");var g=guessType(t.value);if(ts&&ts.tagName==="SELECT"&&g&&!drafts[m[1]+"Tset"])ts.value=g;return;}
 if(t.hasAttribute("data-rs-cap")||t.hasAttribute("data-rs-tgt")){if(t.hasAttribute("data-rs-cap"))liveFormat(t);else{var v=t.value,nv=faD(toAscii(v).replace(/[^\d.]/g,""));if(nv!==v)t.value=nv;}
  var sec=t.closest('[data-rs="cap"]');paintCapTotals(sec);var st=sec&&sec.querySelector("[data-rs-capst]");if(st)st.textContent="در حال ذخیره…";capSaveDeb();}});
D.addEventListener("change",function(e){var t=e.target;if(t&&t.id&&/^rsWl_(\w+)T$/.test(t.id)){var sc=t.id.replace(/^rsWl_|T$/g,"");drafts[sc+"T"]=t.value;drafts[sc+"Tset"]=true;}});

/* ---------------- hooks + lifecycle ---------------- */
var booted=false,hookSeen=false;
function boot(){if(booted)return;booted=true;initHeader();Cloud.resume();ready.then(function(){applyCapitalToS();paintAcct();});
 setInterval(fetchTokens,30000);setInterval(fetchRate,60000);fetchTokens();fetchRate();
 D.addEventListener("visibilitychange",function(){if(!D.hidden&&Date.now()-TPat>30000)fetchTokens();});}
function onTab(tab,el){el=el||D.getElementById("view");if(!el)return;
 if(tab==="dash")mountWL("dash",el);else if(tab==="tse")mountWL("tse",el);else if(tab==="risk")mountCap(el);}
(W.ROMON_HOOKS=W.ROMON_HOOKS||[]).push(function(tab,el){if(tab==="boot"){boot();return;}hookSeen=true;if(!booted)boot();onTab(tab,el);});
RStore.on(function(key,val,src){
 if(key==="watchlist"||key==="*"){D.querySelectorAll(".rs-wl").forEach(refreshRows);if(key==="*"||src!=="local")fetchTokens();}
 if(key==="capital"&&src!=="local"||key==="*"){var sec=D.querySelector('[data-rs="cap"]');var ae=D.activeElement;if(sec&&!(ae&&sec.contains(ae))){sec.innerHTML=capHTML();paintCapTotals(sec);}applyCapitalToS();}
 if(key==="*")paintAcct();});
/* fallback when the host never calls ROMON_HOOKS: boot on load and follow #view re-renders (idempotent) */
function fallbackStart(){setTimeout(function(){boot();if(hookSeen)return;var v=D.getElementById("view");if(!v)return;
 var run=function(){if(hookSeen){obs.disconnect();return;}var t=W.S&&W.S.tab||"dash";onTab(t,v);};
 var pend=false,obs=new MutationObserver(function(){if(pend)return;pend=true;setTimeout(function(){pend=false;run();},0);});obs.observe(v,{childList:true});run();},400);}
if(D.readyState==="loading")D.addEventListener("DOMContentLoaded",fallbackStart);else fallbackStart();

RStore._acct={paint:function(){paintAcct(true);},open:acctOpen,close:acctClose,statusLine:statusLine,errFa:function(e){return errFa(e);},backendName:backendName,esc:esc,toAscii:toAscii,faD:faD,DOMAIN:DOMAIN};
RStore._internal={fmtNum:fmtNum,parseNum:parseNum,rateNow:rateNow,tokens:TP,fetchTokens:fetchTokens};
})();
