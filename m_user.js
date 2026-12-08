/* m_user.js — Romon toolbox: sign-up / sign-in forms and the user panel (پنل کاربری).
   Loaded right after m_store.js; builds on RStore.cloud (Supabase client, session, sync) and RStore._acct (account sheet).
   Supabase objects used (sql/002_users_feedback.sql): profiles, feedback, rpc username_available(u), rpc is_admin().
   Public API: window.RUser { mode, setMode(m), authHTML(), afterPaint(body), open(tab), close(), normPhone, strength, validUsername } */
(function(){
"use strict";
var W=window,D=document;
if(W.RUser)return;
var RS=W.RStore;if(!RS||!RS._acct||!RS.cloud){if(W.console)console.warn("m_user.js: RStore missing");return;}
var A=RS._acct,Cloud=RS.cloud,esc=A.esc,toAscii=A.toAscii,faD=A.faD,DOMAIN=A.DOMAIN;
function TOAST(m){try{if(typeof W.toast==="function")W.toast(m);}catch(e){}}
function isEn(){try{return !!(W.S&&W.S.en);}catch(e){return false;}}
function $(id){return D.getElementById(id);}
function val(id){var e=$(id);return e?e.value:"";}

/* ---------------- validation helpers ---------------- */
function normUsername(s){return toAscii(s).trim().toLowerCase();}
function validUsername(u){return /^[a-z0-9_]{3,20}$/.test(u);}
/* Iranian mobile → +989xxxxxxxxx ; "" when empty ; null when invalid */
function normPhone(s){var t=toAscii(s).replace(/[\s\-().\u200c]/g,"");if(!t)return "";
 if(/^\+98/.test(t))t=t.slice(3);else if(/^0098/.test(t))t=t.slice(4);else if(/^98\d{10}$/.test(t))t=t.slice(2);else if(/^0\d{10}$/.test(t))t=t.slice(1);
 return /^9\d{9}$/.test(t)?"+98"+t:null;}
function phoneLocal(p){return p&&/^\+989\d{9}$/.test(p)?"0"+p.slice(3):(p||"");}
function validEmail(e){return /^[^\s@<>()]+@[^\s@<>()]+\.[^\s@<>()]{2,}$/.test(e)&&!new RegExp("@"+DOMAIN.replace(/\./g,"\\.")+"$","i").test(e);}
function cleanName(s){return String(s||"").replace(/\s+/g," ").trim();}
function strength(pw){pw=String(pw||"");if(!pw)return {s:0,l:""};var s=0;if(pw.length>=8)s++;if(pw.length>=12)s++;if(/[a-z]/.test(pw)&&/[A-Z]/.test(pw))s++;if(/\d/.test(pw))s++;if(/[^A-Za-z0-9]/.test(pw))s++;
 if(pw.length<8)s=Math.min(s,1);if(/^(.)\1+$/.test(pw)||/^(12345678|password|qwerty)/i.test(pw))s=Math.min(s,1);s=Math.min(4,s);
 return {s:s,l:["خیلی ضعیف","ضعیف","متوسط","خوب","قوی"][s]};}
var V={
 first:function(v){v=cleanName(v);return !v?"نام را وارد کن.":v.length>50?"نام حداکثر ۵۰ نویسه است.":"";},
 last:function(v){v=cleanName(v);return !v?"نام خانوادگی را وارد کن.":v.length>50?"نام خانوادگی حداکثر ۵۰ نویسه است.":"";},
 email:function(v){v=String(v||"").trim();return !v?"ایمیل را وارد کن.":!validEmail(v)?"ایمیل معتبر نیست؛ مثلاً name@gmail.com":"";},
 phone:function(v){if(!String(v||"").trim())return "شماره همراه را وارد کن.";return normPhone(v)===null?"شماره همراه ایران: ۰۹xxxxxxxxx یا ‎+98‎":"";},
 user:function(v){v=normUsername(v);return !v?"نام کاربری را وارد کن.":v.length<3?"نام کاربری دست‌کم ۳ نویسه است.":v.length>20?"نام کاربری حداکثر ۲۰ نویسه است.":!validUsername(v)?"فقط حروف کوچک انگلیسی، رقم و _ مجاز است.":"";},
 pw:function(v){return !v?"رمز عبور را وارد کن.":v.length<8?"رمز باید دست‌کم ۸ نویسه باشد.":"";},
 pw2:function(v,p){return !v?"رمز را دوباره وارد کن.":v!==p?"تکرار رمز با رمز یکی نیست.":"";}
};
function errFa(e){var m=String(e&&e.message||e||"");
 if(/already registered|already exists|user_already_exists/i.test(m))return "این نام کاربری قبلاً ثبت شده؛ نام دیگری انتخاب کن یا وارد شو.";
 if(/database error saving new user|duplicate key|unique/i.test(m))return "این نام کاربری قبلاً ثبت شده؛ نام دیگری انتخاب کن.";
 if(/rate limit|too many/i.test(m))return "تعداد درخواست‌ها زیاد است؛ چند دقیقه بعد دوباره امتحان کن.";
 if(/different from the old|should be different|same_password/i.test(m))return "رمز جدید باید با رمز فعلی فرق کند.";
 if(/weak|pwned|leaked/i.test(m))return "این رمز ضعیف یا لو رفته است؛ رمز قوی‌تری انتخاب کن.";
 if(/permission denied|row-level security|rls/i.test(m))return "اجازه این کار را نداری.";
 if(/relation .* does not exist|could not find the|schema cache|PGRST20[0-9]|404/i.test(m))return "این بخش هنوز روی سرور فعال نشده است.";
 return A.errFa(e);}
function fdt(x){if(!x)return "—";try{var d=new Date(x);if(isNaN(d))return "—";return d.toLocaleString(isEn()?"en-GB":"fa-IR",{year:"numeric",month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"});}catch(e){return String(x);}}
function sb(){return Cloud.client();}

/* ---------------- styles ---------------- */
function injectCSS(){if($("ruCss"))return;var st=D.createElement("style");st.id="ruCss";st.textContent=[
 ".ru-f{display:flex;flex-direction:column;gap:var(--sp2,8px)}",
 ".ru-f label{display:flex;flex-direction:column;gap:4px;font-size:var(--fs-sm,13px)}",
 ".ru-f input,.ru-f select,.ru-f textarea{min-height:var(--tap,44px);background:var(--s2);color:var(--tx);border:1px solid var(--line);border-radius:var(--r-m,12px);padding:var(--sp2,8px) var(--sp3,12px);font:inherit;font-size:max(16px,var(--fs-body,15px));width:100%;box-sizing:border-box}",
 ".ru-f textarea{min-height:110px;resize:vertical;line-height:1.7}",
 ".ru-f input[aria-invalid=true],.ru-f textarea[aria-invalid=true]{border-color:var(--dn)}",
 ".ru-f input:focus-visible,.ru-f select:focus-visible,.ru-f textarea:focus-visible{outline:2px solid var(--acc);outline-offset:0}",
 ".ru-f input[readonly]{opacity:.7}",
 ".ru-row{display:grid;grid-template-columns:1fr;gap:var(--sp2,8px)}@media (min-width:520px){.ru-row{grid-template-columns:1fr 1fr}}",
 ".ru-msg{min-height:0;font-size:var(--fs-cap,12px);color:var(--dn)}.ru-msg.ok{color:var(--up)}.ru-msg.mut{color:var(--mut)}",
 ".ru-meter{height:6px;border-radius:3px;background:var(--s3,#333);overflow:hidden}.ru-meter i{display:block;height:100%;width:0;transition:width .2s,background .2s;background:var(--dn)}",
 ".ru-meter[data-s='2'] i{background:#eab308}.ru-meter[data-s='3'] i,.ru-meter[data-s='4'] i{background:var(--up)}",
 ".ru-note{background:var(--s2);border-radius:var(--r-m,12px);padding:var(--sp3,12px);font-size:var(--fs-sm,13px);line-height:1.9}",
 ".ru-note ol{margin:4px 0;padding-inline-start:20px}",
 ".ru-ov{position:fixed;inset:0;z-index:60;background:var(--scrim,rgba(0,0,0,.55));display:none}",
 ".ru-ov.on{display:block}",
 ".ru-ov .ru-in{position:absolute;inset:0;margin-inline:auto;max-width:760px;background:var(--s1);color:var(--tx);display:flex;flex-direction:column;overflow:hidden}",
 "@media (min-width:800px){.ru-ov .ru-in{inset:4vh 0;border:1px solid var(--line);border-radius:var(--r-xl,24px);box-shadow:var(--shadow-2)}}",
 ".ru-hd{display:flex;align-items:center;gap:var(--sp2,8px);padding:var(--sp3,12px) var(--pad,16px);border-bottom:1px solid var(--line);padding-top:calc(var(--sp3,12px) + env(safe-area-inset-top))}",
 ".ru-hd h3{margin:0;font-size:var(--fs-sec,18px);flex:1 1 auto;min-width:0}.ru-hd h3 small{display:block;font-weight:400;color:var(--mut);font-size:var(--fs-cap,12px)}",
 ".ru-hd button{background:var(--s2);color:var(--tx);border:1px solid var(--line);border-radius:var(--r-m,12px);min-height:var(--tap,44px);padding:0 var(--sp3,12px);cursor:pointer}",
 ".ru-tabs{display:flex;gap:4px;overflow-x:auto;padding:var(--sp2,8px) var(--pad,16px);border-bottom:1px solid var(--line);scrollbar-width:none}",
 ".ru-tabs button{flex:none;min-height:var(--tap,44px);padding:0 var(--sp3,12px);background:transparent;color:var(--mut);border:1px solid transparent;border-radius:var(--r-m,12px);cursor:pointer;font:inherit;font-size:var(--fs-sm,13px)}",
 ".ru-tabs button[aria-selected=true]{background:var(--s2);color:var(--tx);border-color:var(--line);font-weight:600}",
 ".ru-body{flex:1 1 auto;overflow-y:auto;padding:var(--sp4,16px) var(--pad,16px) calc(var(--sp4,16px) + env(safe-area-inset-bottom))}",
 ".ru-body h4{margin:var(--sp4,16px) 0 var(--sp2,8px);font-size:var(--fs-h3,16px)}.ru-body h4:first-child{margin-top:0}",
 ".ru-item{border:1px solid var(--line);border-radius:var(--r-m,12px);padding:var(--sp3,12px);margin:var(--sp2,8px) 0;background:var(--s1)}",
 ".ru-item .ru-meta{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:var(--fs-cap,12px);color:var(--mut)}",
 ".ru-item .ru-txt{white-space:pre-wrap;word-break:break-word;margin:6px 0;line-height:1.8;font-size:var(--fs-sm,13px)}",
 ".ru-item .ru-reply{background:var(--s2);border-radius:var(--r-m,12px);padding:var(--sp2,8px) var(--sp3,12px);font-size:var(--fs-sm,13px);white-space:pre-wrap}",
 ".ru-badge{display:inline-block;padding:1px 8px;border-radius:999px;font-size:var(--fs-cap,12px);background:var(--s2);color:var(--tx);border:1px solid var(--line)}",
 ".ru-badge.new{color:var(--acc)}.ru-badge.in_progress{color:#eab308}.ru-badge.done{color:var(--up)}.ru-badge.admin{color:var(--up)}",
 ".ru-tbl{width:100%;border-collapse:collapse;font-size:var(--fs-sm,13px)}.ru-tbl th,.ru-tbl td{text-align:start;padding:6px;border-bottom:1px solid var(--line);vertical-align:top}.ru-tblw{overflow-x:auto}",
 ".ru-kv{display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid var(--line);font-size:var(--fs-sm,13px)}.ru-kv:last-child{border-bottom:0}"
 ].join("\n");(D.head||D.documentElement).appendChild(st);}

/* ---------------- sign-up / forgot (inside the account sheet) ---------------- */
var draft={},touched={},uChk={u:"",st:"idle",p:null,seq:0},upBusy=false,upMsg="";
var R={mode:"in"};
R.setMode=function(m){R.mode=m||"in";upMsg="";A.paint();setTimeout(function(){var f=$(R.mode==="up"?"ruF":R.mode==="in"?"rsAcU":"");if(f)try{f.focus();}catch(e){}},30);};
function fld(id,key,label,type,attrs){var v=type==="password"?"":draft[key]||""; /* passwords are restored in afterPaint, never written into markup */return '<label for="'+id+'">'+label+'<input id="'+id+'" data-ru-f="'+key+'" type="'+(type||"text")+'" value="'+esc(v)+'" '+(attrs||"")+'></label><small class="ru-msg" data-ru-msg="'+key+'" aria-live="polite"></small>';}
R.authHTML=function(){
 if(R.mode==="forgot")return '<div class="ru-note" id="ruForgot"><b>فراموشی رمز</b><p>بازیابی رمز با ایمیل در این ابزار ممکن نیست: نشانی ورود حساب‌ها ساختگی است (<span dir="ltr">name@'+esc(DOMAIN)+'</span>) و هیچ ایمیلی برایت فرستاده نمی‌شود. ایمیل و تلفنی که هنگام ثبت‌نام دادی فقط برای این است که مدیر بتواند تو را بشناسد.</p>'+
  '<ol><li>اگر روی دستگاه دیگری هنوز وارد هستی: «پنل کاربری ← امنیت» و رمز را همان‌جا عوض کن.</li>'+
  '<li>در غیر این صورت به مدیر پیام بده: یک حساب موقت بساز و در «پنل کاربری ← بازخورد» با دسته «سایر» نام کاربری اصلی، ایمیل و شماره‌ای را که در آن ثبت کرده بودی بنویس. مدیر پس از تطبیق، رمز را دستی بازنشانی می‌کند و پاسخ را در همان بازخورد می‌بینی.</li></ol>'+
  '<div class="rs-acts"><button type="button" class="rs-btn" data-ru-act="mode-in">بازگشت به ورود</button><button type="button" class="rs-btn rs-ghost" data-ru-act="mode-up">ساخت حساب موقت</button></div></div>';
 return '<form class="ru-f" id="ruUp" novalidate autocomplete="on"><div class="ru-row"><div class="ru-f">'+fld("ruF","first","نام","text",'autocomplete="given-name" maxlength="50"')+'</div><div class="ru-f">'+fld("ruL","last","نام خانوادگی","text",'autocomplete="family-name" maxlength="50"')+'</div></div>'+
  fld("ruE","email","ایمیل","email",'dir="ltr" autocomplete="email" inputmode="email" autocapitalize="none" spellcheck="false" placeholder="name@gmail.com"')+
  fld("ruPh","phone","تلفن همراه","tel",'dir="ltr" autocomplete="tel" inputmode="tel" placeholder="09121234567"')+
  fld("ruU","user","نام کاربری","text",'dir="ltr" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="20" placeholder="romon_99"')+
  fld("ruP","pw","رمز عبور","password",'dir="ltr" autocomplete="new-password"')+'<div class="ru-meter" data-ru-meter aria-hidden="true"><i></i></div><small class="ru-msg mut" data-ru-pwl aria-live="polite"></small>'+
  fld("ruP2","pw2","تکرار رمز عبور","password",'dir="ltr" autocomplete="new-password"')+
  '<div class="rs-acts"><button type="submit" class="rs-btn" id="ruUpBtn">ساخت حساب</button><button type="button" class="rs-btn rs-ghost" data-ru-act="mode-in">حساب دارم؛ ورود</button></div>'+
  '<p class="mut" role="status" id="ruUpMsg">'+esc(upMsg)+'</p><small class="mut">نام کاربری: حروف کوچک انگلیسی، رقم و _ (۳ تا ۲۰ نویسه). ورود بعدی فقط با نام کاربری و رمز است؛ ایمیل و تلفن برای شناسایی تو نزد مدیر نگه داشته می‌شود.</small></form>';};
R.afterPaint=function(body){if(R.mode==="up"&&$("ruUp")){["pw","pw2"].forEach(function(k){var i=D.querySelector('#ruUp [data-ru-f="'+k+'"]');if(i&&draft[k])i.value=draft[k];});paintMeter(D.querySelector("#ruUp [data-ru-meter]"),D.querySelector("#ruUp [data-ru-pwl]"),draft.pw);Object.keys(touched).forEach(function(k){showErr(k);});paintUserState();}};
function fieldErr(k){return k==="pw2"?V.pw2(draft.pw2||"",draft.pw||""):V[k]?V[k](draft[k]||""):"";}
function showErr(k,force){if(k==="user"){paintUserState(force);return;}var m=D.querySelector('#ruUp [data-ru-msg="'+k+'"]'),inp=D.querySelector('#ruUp [data-ru-f="'+k+'"]');if(!m)return;
 var e=(touched[k]||force)?fieldErr(k):"";m.textContent=e;m.className="ru-msg";if(inp)inp.setAttribute("aria-invalid",e?"true":"false");}
function paintMeter(meter,lbl,pw){if(!meter)return;var s=strength(pw);meter.setAttribute("data-s",s.s);meter.firstChild.style.width=pw?((s.s+1)*20)+"%":"0";if(lbl)lbl.textContent=pw?"قدرت رمز: "+s.l+(s.s<3?" — حروف بزرگ و کوچک، رقم و نماد اضافه کن":""):"";}
function paintUserState(force){var m=D.querySelector('#ruUp [data-ru-msg="user"]'),inp=$("ruU");if(!m)return;var u=normUsername(draft.user||""),e=V.user(u);
 var t="",c="ru-msg";if(e){t=(touched.user||force)?e:"";}else if(uChk.u===u){if(uChk.st==="checking"){t="در حال بررسی…";c+=" mut";}else if(uChk.st==="ok"){t="✓ این نام کاربری آزاد است";c+=" ok";}else if(uChk.st==="taken"){t="این نام کاربری گرفته شده است.";}else if(uChk.st==="err"){t="بررسی آنلاین در دسترس نبود؛ هنگام ثبت بررسی می‌شود.";c+=" mut";}}
 m.textContent=t;m.className=c;if(inp)inp.setAttribute("aria-invalid",(e&&(touched.user||force))||(uChk.u===u&&uChk.st==="taken")?"true":"false");}
function checkUser(u){if(uChk.p&&uChk.pu===u&&uChk.st!=="err")return uChk.p;var seq=++uChk.seq;uChk.u=u;uChk.pu=u;uChk.st="checking";paintUserState();
 uChk.p=sb().then(function(c){return c.rpc("username_available",{u:u});}).then(function(r){if(seq!==uChk.seq)return;if(r&&r.error)throw r.error;uChk.st=r&&r.data===false?"taken":r&&r.data===true?"ok":"err";paintUserState();})
  .catch(function(){if(seq!==uChk.seq)return;uChk.st="err";paintUserState();});return uChk.p;}
var checkUserDeb=(function(){var t;return function(u){clearTimeout(t);t=setTimeout(function(){checkUser(u);},450);};})();
function submitUp(){if(upBusy)return;var keys=["first","last","email","phone","user","pw","pw2"],bad=null;
 keys.forEach(function(k){touched[k]=true;showErr(k,true);if(!bad&&fieldErr(k))bad=k;});
 var u=normUsername(draft.user||"");
 if(bad){setUpMsg("لطفاً خطاهای فرم را برطرف کن.");focusF(bad);return;}
 var wait=(uChk.u===u&&uChk.st==="ok"||uChk.st==="taken"&&uChk.u===u)?Promise.resolve():checkUser(u);
 upBusy=true;setUpMsg("در حال بررسی نام کاربری…");var btn=$("ruUpBtn");if(btn)btn.disabled=true;
 wait.then(function(){if(uChk.u===u&&uChk.st==="taken"){throw {message:"__taken"};}
  setUpMsg("در حال ساخت حساب…");
  var meta={username:u,first_name:cleanName(draft.first),last_name:cleanName(draft.last),contact_email:String(draft.email).trim().toLowerCase(),phone:normPhone(draft.phone)};
  return RS.signUp(u,draft.pw,meta);})
 .then(function(r){upBusy=false;if(r==="confirm"){upMsg="حساب ساخته شد ولی سرور تأیید ایمیل می‌خواهد؛ با مدیر تماس بگیر.";A.paint();return;}
  draft={};touched={};uChk={u:"",st:"idle",p:null,seq:0};R.mode="in";upMsg="";A.close();A.paint();TOAST("حساب ساخته شد و وارد شدی ✓");R.open("profile");})
 .catch(function(e){upBusy=false;var b=$("ruUpBtn");if(b)b.disabled=false;
  if(e&&e.message==="__taken"){setUpMsg("این نام کاربری گرفته شده است؛ نام دیگری انتخاب کن.");paintUserState(true);focusF("user");return;}
  if(/already registered|already exists|database error saving|duplicate/i.test(String(e&&e.message))){uChk.u=u;uChk.st="taken";paintUserState(true);}
  setUpMsg(errFa(e));});}
function setUpMsg(t){upMsg=t;var m=$("ruUpMsg");if(m)m.textContent=t;}
function focusF(k){var i=D.querySelector('#ruUp [data-ru-f="'+k+'"]');if(i)try{i.focus();}catch(e){}}

/* ---------------- user panel ---------------- */
var P=freshP(),tab="profile",fbDraft={c:"bug",s:"",b:""},admDraft={},admFilter="all",msgs={};
function freshP(){return {uid:null,profile:undefined,pErr:"",isAdmin:null,myFb:null,fbErr:"",allFb:null,admErr:"",users:null,usersErr:""};}
var TABS=[["profile","پروفایل"],["security","امنیت"],["data","داده‌های من"],["feedback","بازخورد"],["admin","مدیریت"]];
var CATS=[["bug","باگ"],["idea","پیشنهاد"],["question","سوال"],["other","سایر"]],STS=[["new","جدید"],["in_progress","در حال بررسی"],["done","انجام شد"]];
function catL(c){var x=CATS.find(function(k){return k[0]===c;});return x?x[1]:(c||"—");}
function stL(s){var x=STS.find(function(k){return k[0]===s;});return x?x[1]:(s||"—");}
function uname(){var p=P.profile;if(p&&p.username)return p.username;var e=Cloud.user&&Cloud.user.email||"";return e.replace("@"+DOMAIN,"");}
function ensureP(){var id=Cloud.user&&Cloud.user.id||null;if(P.uid!==id){P=freshP();P.uid=id;admDraft={};msgs={};}return id;}
function ensureDOM(){injectCSS();var o=$("ruPanel");if(o)return o;o=D.createElement("div");o.id="ruPanel";o.className="ru-ov";o.setAttribute("role","dialog");o.setAttribute("aria-modal","true");o.setAttribute("aria-labelledby","ruPT");
 o.innerHTML='<div class="ru-in"><div class="ru-hd"><h3 id="ruPT">پنل کاربری<small id="ruPSub"></small></h3><button type="button" data-ru-act="close">✕ بستن</button></div><nav class="ru-tabs" role="tablist" id="ruTabs" aria-label="بخش‌های پنل"></nav><div class="ru-body" id="ruBody" role="tabpanel"></div></div>';
 D.body.appendChild(o);return o;}
R.open=function(t){if(!Cloud.user){A.open();return;}ensureP();var o=ensureDOM();if(t)tab=t;if(tab==="admin"&&P.isAdmin===false)tab="profile";o.classList.add("on");
 try{D.documentElement.style.overflow="hidden";}catch(e){}paint();loadTab();checkAdmin();
 setTimeout(function(){var b=D.querySelector('#ruTabs [aria-selected="true"]');if(b)try{b.focus();}catch(e){}},30);};
R.close=function(){var o=$("ruPanel");if(o)o.classList.remove("on");try{D.documentElement.style.overflow="";}catch(e){}var b=$("rsAcctBtn");if(b)try{b.focus();}catch(e){}};
R.isOpen=function(){var o=$("ruPanel");return !!(o&&o.classList.contains("on"));};
function checkAdmin(){if(P.isAdmin!==null||P._admP)return;var uid=P.uid;P._admP=sb().then(function(c){return c.rpc("is_admin");}).then(function(r){if(P.uid!==uid)return;P.isAdmin=!!(r&&!r.error&&r.data===true);P._admP=null;paintTabs();})
 .catch(function(){if(P.uid===uid){P.isAdmin=false;P._admP=null;}});}
function paintTabs(){var n=$("ruTabs");if(!n)return;n.innerHTML=TABS.filter(function(t){return t[0]!=="admin"||P.isAdmin;}).map(function(t){var on=t[0]===tab;return '<button type="button" role="tab" data-ru-tab="'+t[0]+'" aria-selected="'+on+'" tabindex="'+(on?0:-1)+'">'+t[1]+"</button>";}).join("");
 var s=$("ruPSub");if(s){var p=P.profile,nm=p&&(cleanName((p.first_name||"")+" "+(p.last_name||"")));s.innerHTML=esc(nm?nm+" · ":"")+'<span dir="ltr">@'+esc(uname())+"</span>"+(P.isAdmin?' <span class="ru-badge admin">مدیر</span>':"");}}
function paint(){if(!$("ruPanel"))return;paintTabs();var b=$("ruBody");if(!b)return;
 var h=tab==="profile"?profileHTML():tab==="security"?securityHTML():tab==="data"?dataHTML():tab==="feedback"?feedbackHTML():tab==="admin"&&P.isAdmin?adminHTML():"";b.innerHTML=h;
 if(tab==="security")paintMeter(b.querySelector("[data-ru-meter]"),b.querySelector("[data-ru-pwl]"),"");}
function msgHTML(k){var m=msgs[k];return '<p class="ru-msg'+(m&&m.ok?" ok":"")+'" role="status" data-ru-m="'+k+'">'+esc(m?m.t:"")+"</p>";}
function setMsg(k,t,ok){msgs[k]={t:t,ok:!!ok};var e=D.querySelector('[data-ru-m="'+k+'"]');if(e){e.textContent=t;e.className="ru-msg"+(ok?" ok":"");}}
function loadTab(){var uid=P.uid;if(!uid)return;
 if(tab==="profile"&&P.profile===undefined)loadProfile();
 if(tab==="feedback"&&P.myFb===null){if(P.profile===undefined)loadProfile();loadMyFb();}
 if(tab==="admin"){if(P.allFb===null)loadAllFb();if(P.users===null)loadUsers();}}
function loadProfile(){var uid=P.uid;if(P._pP)return P._pP;P._pP=sb().then(function(c){return c.from("profiles").select("*").eq("user_id",uid).maybeSingle();}).then(function(r){P._pP=null;if(P.uid!==uid)return;
  if(r.error)throw r.error;P.profile=r.data||null;P.pErr="";if(tab==="profile")paint();else paintTabs();})
 .catch(function(e){P._pP=null;if(P.uid!==uid)return;P.profile=null;P.pErr=errFa(e);if(tab==="profile")paint();});return P._pP;}
function loadMyFb(){var uid=P.uid;sb().then(function(c){return c.from("feedback").select("*").eq("user_id",uid).order("created_at",{ascending:false}).limit(100);}).then(function(r){if(P.uid!==uid)return;if(r.error)throw r.error;P.myFb=r.data||[];P.fbErr="";if(tab==="feedback")paintFbList();})
 .catch(function(e){if(P.uid!==uid)return;P.myFb=[];P.fbErr=errFa(e);if(tab==="feedback")paintFbList();});}
function loadAllFb(){var uid=P.uid;sb().then(function(c){return c.from("feedback").select("*").order("created_at",{ascending:false}).limit(300);}).then(function(r){if(P.uid!==uid)return;if(r.error)throw r.error;P.allFb=r.data||[];P.admErr="";if(tab==="admin")paint();})
 .catch(function(e){if(P.uid!==uid)return;P.allFb=[];P.admErr=errFa(e);if(tab==="admin")paint();});}
function loadUsers(){var uid=P.uid;sb().then(function(c){return c.from("profiles").select("user_id,username,first_name,last_name,email,phone,role,created_at").order("created_at",{ascending:false}).limit(1000);}).then(function(r){if(P.uid!==uid)return;if(r.error)throw r.error;P.users=r.data||[];P.usersErr="";if(tab==="admin")paint();})
 .catch(function(e){if(P.uid!==uid)return;P.users=[];P.usersErr=errFa(e);if(tab==="admin")paint();});}

/* --- profile --- */
function profileHTML(){if(P.profile===undefined)return '<p class="mut">در حال بارگذاری پروفایل…</p>';var p=P.profile||{};
 var warn=P.pErr?'<div class="rs-st err">'+esc(P.pErr)+' <button type="button" class="rs-btn rs-ghost" data-ru-act="reload">تلاش دوباره</button></div>':!P.profile?'<div class="rs-st">هنوز پروفایلی برای این حساب ثبت نشده؛ با ذخیره ساخته می‌شود.</div>':"";
 return warn+'<form class="ru-f" id="ruProf" novalidate><label>نام کاربری<input value="'+esc(uname())+'" dir="ltr" readonly></label>'+
  '<div class="ru-row"><div class="ru-f"><label for="ruPfF">نام<input id="ruPfF" data-ru-pf="first" maxlength="50" autocomplete="given-name" value="'+esc(p.first_name||"")+'"></label><small class="ru-msg" data-ru-pfm="first"></small></div>'+
  '<div class="ru-f"><label for="ruPfL">نام خانوادگی<input id="ruPfL" data-ru-pf="last" maxlength="50" autocomplete="family-name" value="'+esc(p.last_name||"")+'"></label><small class="ru-msg" data-ru-pfm="last"></small></div></div>'+
  '<label for="ruPfE">ایمیل<input id="ruPfE" data-ru-pf="email" type="email" dir="ltr" autocomplete="email" value="'+esc(p.email||"")+'"></label><small class="ru-msg" data-ru-pfm="email"></small>'+
  '<label for="ruPfPh">تلفن همراه<input id="ruPfPh" data-ru-pf="phone" type="tel" dir="ltr" autocomplete="tel" value="'+esc(phoneLocal(p.phone||""))+'"></label><small class="ru-msg" data-ru-pfm="phone"></small>'+
  '<div class="rs-acts"><button type="submit" class="rs-btn" id="ruPfSave">ذخیره پروفایل</button></div>'+msgHTML("prof")+'</form>'+
  '<div class="ru-note" style="margin-top:12px"><div class="ru-kv"><span>نقش</span><b>'+(p.role==="admin"?"مدیر":"کاربر")+'</b></div><div class="ru-kv"><span>شناسه ورود</span><b dir="ltr">'+esc(Cloud.user&&Cloud.user.email||"")+'</b></div><div class="ru-kv"><span>عضویت از</span><span>'+fdt(p.created_at)+'</span></div></div>';}
function saveProfile(){var f={first:val("ruPfF"),last:val("ruPfL"),email:val("ruPfE"),phone:val("ruPfPh")},bad=null;
 ["first","last","email","phone"].forEach(function(k){var e=V[k](f[k]);var m=D.querySelector('[data-ru-pfm="'+k+'"]');if(m)m.textContent=e;var i=D.querySelector('[data-ru-pf="'+k+'"]');if(i)i.setAttribute("aria-invalid",e?"true":"false");if(e&&!bad)bad=k;});
 if(bad){setMsg("prof","لطفاً خطاهای فرم را برطرف کن.");return;}
 var uid=P.uid,patch={first_name:cleanName(f.first),last_name:cleanName(f.last),email:f.email.trim().toLowerCase(),phone:normPhone(f.phone),updated_at:new Date().toISOString()};
 var btn=$("ruPfSave");if(btn)btn.disabled=true;setMsg("prof","در حال ذخیره…",true);
 sb().then(function(c){
  var upd=function(){return c.from("profiles").update(patch).eq("user_id",uid).select().maybeSingle();};
  var ins=function(){return c.from("profiles").insert(Object.assign({user_id:uid,username:uname()},patch)).select().maybeSingle();};
  return (P.profile?upd():Promise.resolve({data:null})).then(function(r){if(r.error)throw r.error;if(r.data)return r;return ins().then(function(r2){if(r2.error)throw r2.error;return r2;});});})
 .then(function(r){if(P.uid!==uid)return;P.profile=r.data;P.pErr="";msgs.prof={t:"پروفایل ذخیره شد ✓",ok:true};paint();TOAST("پروفایل ذخیره شد ✓");})
 .catch(function(e){var b=$("ruPfSave");if(b)b.disabled=false;setMsg("prof",errFa(e));});}

/* --- security --- */
function securityHTML(){return '<h4>تغییر رمز عبور</h4><form class="ru-f" id="ruPw" novalidate><input type="text" autocomplete="username" value="'+esc(Cloud.user&&Cloud.user.email||"")+'" hidden readonly>'+
 '<label for="ruPwC">رمز فعلی<input id="ruPwC" type="password" dir="ltr" autocomplete="current-password"></label>'+
 '<label for="ruPwN">رمز جدید<input id="ruPwN" type="password" dir="ltr" autocomplete="new-password"></label><div class="ru-meter" data-ru-meter aria-hidden="true"><i></i></div><small class="ru-msg mut" data-ru-pwl></small>'+
 '<label for="ruPwN2">تکرار رمز جدید<input id="ruPwN2" type="password" dir="ltr" autocomplete="new-password"></label>'+
 '<div class="rs-acts"><button type="submit" class="rs-btn" id="ruPwBtn">تغییر رمز</button></div>'+msgHTML("pw")+'</form>'+
 '<h4>خروج</h4><div class="ru-note">خروج از این دستگاه داده‌های محلی را نگه می‌دارد. «خروج از همه دستگاه‌ها» همه نشست‌های این حساب را باطل می‌کند (روی دستگاه‌های دیگر حداکثر تا یک ساعت بعد، با پایان اعتبار توکن فعلی).</div>'+
 '<div class="rs-acts"><button type="button" class="rs-btn rs-ghost" data-ru-act="logout">خروج از این دستگاه</button><button type="button" class="rs-btn rs-ghost" data-ru-act="logout-all">خروج از همه دستگاه‌ها</button></div>';}
function changePw(){var cur=val("ruPwC"),n=val("ruPwN"),n2=val("ruPwN2");
 if(!cur){setMsg("pw","رمز فعلی را وارد کن.");return;}var e=V.pw(n)||V.pw2(n2,n);if(e){setMsg("pw",e);return;}if(n===cur){setMsg("pw","رمز جدید باید با رمز فعلی فرق کند.");return;}
 var btn=$("ruPwBtn");if(btn)btn.disabled=true;setMsg("pw","در حال بررسی رمز فعلی…",true);var email=Cloud.user.email;
 sb().then(function(c){return c.auth.signInWithPassword({email:email,password:cur}).then(function(r){if(r.error)throw {message:"__cur"};setMsg("pw","در حال تغییر رمز…",true);return c.auth.updateUser({password:n});});})
 .then(function(r){if(r&&r.error)throw r.error;["ruPwC","ruPwN","ruPwN2"].forEach(function(id){var i=$(id);if(i)i.value="";});paintMeter(D.querySelector("#ruPw [data-ru-meter]"),D.querySelector("#ruPw [data-ru-pwl]"),"");setMsg("pw","رمز عوض شد ✓",true);TOAST("رمز عوض شد ✓");})
 .catch(function(e){setMsg("pw",e&&e.message==="__cur"?"رمز فعلی اشتباه است.":errFa(e));}).then(function(){var b=$("ruPwBtn");if(b)b.disabled=false;});}

/* --- my data --- */
function dataHTML(){var all=RS.all(),keys=Object.keys(all).filter(function(k){return k!=="_ts";}),size=0;try{size=new Blob([JSON.stringify(all)]).size;}catch(e){size=JSON.stringify(all).length;}
 var wl=(all.watchlist||[]).length;
 return '<h4>همگام‌سازی ابری</h4>'+A.statusLine()+'<div class="ru-note"><div class="ru-kv"><span>آخرین همگام‌سازی</span><span data-ru-last>'+(Cloud.lastSync?fdt(Cloud.lastSync):"—")+'</span></div><div class="ru-kv"><span>آخرین تغییر محلی</span><span>'+(RS.updatedAt()?fdt(RS.updatedAt()):"—")+'</span></div>'+
 '<div class="ru-kv"><span>محل ذخیره روی دستگاه</span><span>'+esc(A.backendName())+'</span></div><div class="ru-kv"><span>کلیدها / نمادهای واچ‌لیست</span><span>'+faD(keys.length)+" / "+faD(wl)+'</span></div><div class="ru-kv"><span>حجم</span><span dir="ltr">'+faD((size/1024).toFixed(1))+' KB</span></div>'+
 (Cloud.status==="error"&&Cloud.err?'<div class="ru-kv"><span>خطا</span><small dir="ltr">'+esc(Cloud.err)+"</small></div>":"")+'</div>'+
 '<div class="rs-acts"><button type="button" class="rs-btn" data-ru-act="sync">↻ همگام‌سازی الان</button></div>'+
 '<h4>پشتیبان</h4><div class="rs-acts"><button type="button" class="rs-btn" data-ru-act="export">⬇ دریافت فایل JSON</button><button type="button" class="rs-btn rs-ghost" data-ru-act="import">⬆ بارگذاری فایل JSON</button><input type="file" id="ruImp" accept="application/json,.json" hidden></div>'+
 '<small class="mut">بارگذاری فایل، داده‌های این دستگاه را جایگزین می‌کند و (اگر وارد باشی) در ابر هم ذخیره می‌شود.</small>'+
 '<h4>پاک کردن</h4><div class="rs-acts"><button type="button" class="rs-btn rs-ghost" data-ru-act="clear">پاک کردن داده‌های این دستگاه</button></div><small class="mut">نسخه ابری پاک نمی‌شود؛ چون وارد هستی، پس از پاک کردن، نسخه ابری دوباره روی این دستگاه بارگذاری می‌شود.</small>'+msgHTML("data");}
function doExport(){var payload={app:"romon-toolbox",version:1,exported_at:new Date().toISOString(),user:uname(),data:RS.all()};var txt=JSON.stringify(payload,null,2);
 var name="romon-toolbox-"+new Date().toISOString().slice(0,10)+".json",a=D.createElement("a"),url=null;
 try{url=W.URL.createObjectURL(new Blob([txt],{type:"application/json"}));}catch(e){url=null;}
 a.href=url||"data:application/json;charset=utf-8,"+encodeURIComponent(txt);a.download=name;a.style.display="none";D.body.appendChild(a);try{a.click();}catch(e){}
 setTimeout(function(){a.remove();if(url)try{W.URL.revokeObjectURL(url);}catch(e){}},1000);setMsg("data","فایل "+name+" آماده شد ✓",true);R._lastExport=payload;return payload;}
function parseImport(txt){var o=JSON.parse(txt);if(o&&o.app==="romon-toolbox"&&o.data)o=o.data;if(!o||typeof o!=="object"||Array.isArray(o))throw new Error("bad");
 if(o.watchlist!=null&&!Array.isArray(o.watchlist))throw new Error("bad");if(o.capital!=null&&(typeof o.capital!=="object"||Array.isArray(o.capital)))throw new Error("bad");return o;}
function doImportText(txt){var o;try{o=parseImport(txt);}catch(e){setMsg("data","فایل معتبر نیست؛ فقط فایل JSON خروجی همین ابزار پذیرفته می‌شود.");return Promise.resolve(false);}
 var cf=typeof W.confirm==="function"?W.confirm("داده‌های این دستگاه با محتوای فایل جایگزین شود؟"):true;if(!cf)return Promise.resolve(false);
 return Promise.resolve(RS.replaceAll(o)).then(function(){msgs.data={t:"داده‌ها از فایل بارگذاری شد ✓ ("+faD(Object.keys(o).length)+" کلید)",ok:true};if(tab==="data")paint();TOAST("بارگذاری شد ✓");return true;});}
function doClear(){var cf=typeof W.confirm==="function"?W.confirm("همه داده‌های این دستگاه (واچ‌لیست، دارایی، تنظیمات) پاک شود؟"):true;if(!cf)return Promise.resolve(false);
 return RS.clearLocal().then(function(){msgs.data={t:Cloud.user?"داده‌های دستگاه پاک شد و نسخه ابری دوباره بارگذاری شد ✓":"داده‌های این دستگاه پاک شد ✓",ok:true};if(tab==="data")paint();return true;});}

/* --- feedback --- */
function feedbackHTML(){return '<h4>ارسال بازخورد</h4><form class="ru-f" id="ruFb" novalidate><label for="ruFbC">دسته<select id="ruFbC">'+CATS.map(function(c){return '<option value="'+c[0]+'"'+(fbDraft.c===c[0]?" selected":"")+">"+c[1]+"</option>";}).join("")+'</select></label>'+
 '<label for="ruFbS">موضوع<input id="ruFbS" maxlength="120" value="'+esc(fbDraft.s)+'" placeholder="خلاصه در یک خط"></label>'+
 '<label for="ruFbB">متن<textarea id="ruFbB" maxlength="4000" placeholder="چه اتفاقی افتاد یا چه پیشنهادی داری؟">'+esc(fbDraft.b)+'</textarea></label>'+
 '<div class="rs-acts"><button type="submit" class="rs-btn" id="ruFbBtn">ارسال</button></div>'+msgHTML("fb")+'</form><h4>بازخوردهای من</h4><div id="ruFbList">'+fbListHTML()+"</div>";}
function fbItem(f,admin){return '<div class="ru-item" data-ru-fb="'+esc(f.id)+'"><div class="ru-meta"><span class="ru-badge '+esc(f.status)+'">'+esc(stL(f.status))+'</span><span>'+esc(catL(f.category))+"</span>"+(admin?'<span dir="ltr">@'+esc(f.username||"?")+"</span>":"")+"<span>"+fdt(f.created_at)+'</span><span dir="ltr">#'+esc(f.id)+"</span></div>"+
 (f.subject?"<b>"+esc(f.subject)+"</b>":"")+'<div class="ru-txt">'+esc(f.body)+"</div>"+(!admin&&f.admin_reply?'<div class="ru-reply"><b>پاسخ مدیر:</b> '+esc(f.admin_reply)+"</div>":"")+(admin?admEditHTML(f):"")+"</div>";}
function fbListHTML(){if(P.myFb===null)return '<p class="mut">در حال بارگذاری…</p>';if(P.fbErr)return '<div class="rs-st err">'+esc(P.fbErr)+"</div>";if(!P.myFb.length)return '<small class="mut">هنوز بازخوردی نفرستاده‌ای.</small>';return P.myFb.map(function(f){return fbItem(f,false);}).join("");}
function paintFbList(){var l=$("ruFbList");if(l)l.innerHTML=fbListHTML();}
function sendFb(){var c=val("ruFbC")||"other",s=cleanName(val("ruFbS")),b=String(val("ruFbB")||"").trim();fbDraft={c:c,s:val("ruFbS"),b:val("ruFbB")};
 if(b.length<5){setMsg("fb","متن بازخورد را بنویس (دست‌کم ۵ نویسه).");return;}if(b.length>4000){setMsg("fb","متن حداکثر ۴۰۰۰ نویسه است.");return;}
 var btn=$("ruFbBtn");if(btn)btn.disabled=true;setMsg("fb","در حال ارسال…",true);var uid=P.uid;
 Promise.resolve(P.profile===undefined?loadProfile():null).catch(function(){}).then(function(){return sb();}).then(function(cl){return cl.from("feedback").insert({user_id:uid,username:uname(),category:c,subject:s||null,body:b}).select().single();})
 .then(function(r){if(r.error)throw r.error;if(P.uid!==uid)return;fbDraft={c:"bug",s:"",b:""};if(P.myFb)P.myFb.unshift(r.data);else P.myFb=[r.data];if(P.allFb)P.allFb.unshift(r.data);msgs.fb={t:"بازخورد ارسال شد ✓ ممنون!",ok:true};if(tab==="feedback")paint();TOAST("بازخورد ارسال شد ✓");})
 .catch(function(e){var b2=$("ruFbBtn");if(b2)b2.disabled=false;setMsg("fb",errFa(e));});}

/* --- admin --- */
function admEditHTML(f){var d=admDraft[f.id]||{st:f.status,r:f.admin_reply||""};return '<div class="ru-f" style="margin-top:8px"><label>وضعیت<select data-ru-ast="'+esc(f.id)+'">'+STS.map(function(s){return '<option value="'+s[0]+'"'+(d.st===s[0]?" selected":"")+">"+s[1]+"</option>";}).join("")+'</select></label>'+
 '<label>پاسخ به کاربر<textarea data-ru-arep="'+esc(f.id)+'" maxlength="4000" placeholder="پاسخ (کاربر در تب بازخورد می‌بیند)">'+esc(d.r)+'</textarea></label><div class="rs-acts"><button type="button" class="rs-btn" data-ru-asave="'+esc(f.id)+'">ذخیره</button>'+msgHTML("a"+f.id)+"</div></div>";}
function adminHTML(){var fb=P.allFb,us=P.users,cnt={all:0,new:0,in_progress:0,done:0};(fb||[]).forEach(function(f){cnt.all++;if(cnt[f.status]!=null)cnt[f.status]++;});
 var list=fb===null?'<p class="mut">در حال بارگذاری…</p>':P.admErr?'<div class="rs-st err">'+esc(P.admErr)+"</div>":(fb.filter(function(f){return admFilter==="all"||f.status===admFilter;}).map(function(f){return fbItem(f,true);}).join("")||'<small class="mut">موردی نیست.</small>');
 var users=us===null?'<p class="mut">در حال بارگذاری…</p>':P.usersErr?'<div class="rs-st err">'+esc(P.usersErr)+"</div>":'<p>تعداد کاربران: <b>'+faD(us.length)+'</b></p><div class="ru-tblw"><table class="ru-tbl"><thead><tr><th>نام کاربری</th><th>نام</th><th>ایمیل</th><th>تلفن</th><th>نقش</th><th>عضویت</th></tr></thead><tbody>'+
  us.map(function(u){return '<tr><td dir="ltr">'+esc(u.username)+"</td><td>"+esc(cleanName((u.first_name||"")+" "+(u.last_name||"")))+'</td><td dir="ltr">'+esc(u.email||"")+'</td><td dir="ltr">'+esc(phoneLocal(u.phone||""))+"</td><td>"+(u.role==="admin"?'<span class="ru-badge admin">مدیر</span>':"کاربر")+"</td><td>"+fdt(u.created_at)+"</td></tr>";}).join("")+"</tbody></table></div>";
 return '<h4>بازخوردها</h4><div class="ru-f"><label>فیلتر وضعیت<select id="ruAdmF"><option value="all"'+(admFilter==="all"?" selected":"")+">همه ("+faD(cnt.all)+")</option>"+STS.map(function(s){return '<option value="'+s[0]+'"'+(admFilter===s[0]?" selected":"")+">"+s[1]+" ("+faD(cnt[s[0]])+")</option>";}).join("")+'</select></label></div>'+
  '<div class="rs-acts"><button type="button" class="rs-btn rs-ghost" data-ru-act="adm-reload">↻ بارگذاری دوباره</button></div><div id="ruAdmList">'+list+'</div><h4>کاربران</h4>'+users+
  '<div class="ru-note" style="margin-top:12px">بازنشانی رمز کاربر از داخل این ابزار ممکن نیست (کلید مدیریتی سرور در مرورگر نگه داشته نمی‌شود)؛ از داشبورد Supabase ← Authentication ← Users انجام بده و نتیجه را در پاسخ بازخورد بنویس.</div>';}
function admSave(id){var f=(P.allFb||[]).find(function(x){return String(x.id)===String(id);});if(!f)return Promise.resolve();var d=admDraft[id]||{st:f.status,r:f.admin_reply||""};
 var patch={status:d.st,admin_reply:String(d.r||"").trim()||null,updated_at:new Date().toISOString()},uid=P.uid;setMsg("a"+id,"در حال ذخیره…",true);
 return sb().then(function(c){return c.from("feedback").update(patch).eq("id",f.id).select().maybeSingle();}).then(function(r){if(r.error)throw r.error;if(!r.data)throw {message:"permission denied"};if(P.uid!==uid)return;
  Object.assign(f,r.data);delete admDraft[id];if(P.myFb)P.myFb.forEach(function(m){if(String(m.id)===String(id))Object.assign(m,r.data);});msgs["a"+id]={t:"ذخیره شد ✓",ok:true};if(tab==="admin")paint();TOAST("ذخیره شد ✓");})
 .catch(function(e){setMsg("a"+id,errFa(e));});}

/* ---------------- events ---------------- */
D.addEventListener("click",function(e){var t=e.target&&e.target.closest?e.target:null;if(!t)return;var b;
 var ov=$("ruPanel");if(ov&&ov.classList.contains("on")&&t===ov){R.close();return;}
 if((b=t.closest("[data-ru-tab]"))){tab=b.getAttribute("data-ru-tab");paint();loadTab();return;}
 if((b=t.closest("[data-ru-asave]"))){admSave(b.getAttribute("data-ru-asave"));return;}
 if(!(b=t.closest("[data-ru-act]")))return;var a=b.getAttribute("data-ru-act");
 if(a==="mode-in")R.setMode("in");else if(a==="mode-up")R.setMode("up");
 else if(a==="close")R.close();
 else if(a==="reload"){P.profile=undefined;P.pErr="";paint();loadProfile();}
 else if(a==="logout"){R.close();RS.signOut().then(function(){TOAST("از حساب خارج شدی؛ داده‌ها روی دستگاه می‌مانند");});}
 else if(a==="logout-all"){var ok=typeof W.confirm==="function"?W.confirm("از همه دستگاه‌ها خارج شوی؟"):true;if(!ok)return;R.close();RS.signOut("global").then(function(){TOAST("از همه دستگاه‌ها خارج شدی");});}
 else if(a==="sync"){setMsg("data","در حال همگام‌سازی…",true);Cloud.pull().then(function(){msgs.data=Cloud.status==="synced"?{t:"همگام شد ✓",ok:true}:{t:"همگام‌سازی ناموفق: "+(Cloud.err||""),ok:false};if(tab==="data")paint();});}
 else if(a==="export")doExport();
 else if(a==="import"){var fi=$("ruImp");if(fi){fi.value="";fi.click();}}
 else if(a==="clear")doClear();
 else if(a==="adm-reload"){P.allFb=null;P.users=null;paint();loadTab();}
},false);
D.addEventListener("submit",function(e){var id=e.target&&e.target.id;if(id==="ruUp"){e.preventDefault();submitUp();}else if(id==="ruProf"){e.preventDefault();saveProfile();}else if(id==="ruPw"){e.preventDefault();changePw();}else if(id==="ruFb"){e.preventDefault();sendFb();}});
D.addEventListener("input",function(e){var t=e.target;if(!t||!t.getAttribute)return;var k=t.getAttribute("data-ru-f");
 if(k){draft[k]=t.value;
  if(k==="user"){var lo=normUsername(t.value).replace(/[^a-z0-9_]/g,"");if(lo!==t.value){var p=t.selectionStart;t.value=lo;draft.user=lo;try{t.setSelectionRange(Math.min(p,lo.length),Math.min(p,lo.length));}catch(x){}}
   if(lo.length>=3)touched.user=true;if(!V.user(lo)){if(uChk.pu!==lo){uChk.u=lo;uChk.pu=null;uChk.p=null;uChk.st="checking";uChk.seq++;}paintUserState();checkUserDeb(lo);}else paintUserState();return;}
  if(k==="pw"){paintMeter(D.querySelector("#ruUp [data-ru-meter]"),D.querySelector("#ruUp [data-ru-pwl]"),t.value);if(touched.pw2)showErr("pw2");}
  if(touched[k])showErr(k);return;}
 if(t.id==="ruPwN"){paintMeter(D.querySelector("#ruPw [data-ru-meter]"),D.querySelector("#ruPw [data-ru-pwl]"),t.value);return;}
 if(t.id==="ruFbS")fbDraft.s=t.value;else if(t.id==="ruFbB")fbDraft.b=t.value;
 var ar=t.getAttribute("data-ru-arep");if(ar){var f=(P.allFb||[]).find(function(x){return String(x.id)===ar;})||{};admDraft[ar]=admDraft[ar]||{st:f.status,r:f.admin_reply||""};admDraft[ar].r=t.value;}});
D.addEventListener("focusout",function(e){var t=e.target,k=t&&t.getAttribute&&t.getAttribute("data-ru-f");if(k&&String(t.value||"")){touched[k]=true;if(k==="phone"){var n=normPhone(t.value);if(n){t.value=phoneLocal(n);draft.phone=t.value;}}showErr(k);}});
D.addEventListener("change",function(e){var t=e.target;if(!t)return;
 if(t.id==="ruImp"&&t.files&&t.files[0]){var fr=new W.FileReader();fr.onload=function(){doImportText(String(fr.result||""));};fr.onerror=function(){setMsg("data","خواندن فایل ناموفق بود.");};fr.readAsText(t.files[0]);return;}
 if(t.id==="ruFbC"){fbDraft.c=t.value;return;}
 if(t.id==="ruAdmF"){admFilter=t.value;paint();return;}
 var as=t.getAttribute&&t.getAttribute("data-ru-ast");if(as){var f=(P.allFb||[]).find(function(x){return String(x.id)===as;})||{};admDraft[as]=admDraft[as]||{st:f.status,r:f.admin_reply||""};admDraft[as].st=t.value;}});
D.addEventListener("keydown",function(e){if(e.key==="Escape"&&R.isOpen()){R.close();return;}
 var t=e.target;if(t&&t.getAttribute&&t.getAttribute("role")==="tab"&&(e.key==="ArrowLeft"||e.key==="ArrowRight")){var bs=[].slice.call(D.querySelectorAll("#ruTabs [role=tab]")),i=bs.indexOf(t);if(i<0)return;e.preventDefault();
  var n=bs[(i+(e.key==="ArrowLeft"?1:-1)+bs.length)%bs.length];tab=n.getAttribute("data-ru-tab");paint();loadTab();var nb=D.querySelector('#ruTabs [data-ru-tab="'+tab+'"]');if(nb)try{nb.focus();}catch(x){}}});
D.addEventListener("rs-auth",function(){var id=Cloud.user&&Cloud.user.id||null;if(P.uid!==id){P=freshP();P.uid=id;admDraft={};msgs={};}if(!id){if(R.isOpen())R.close();tab="profile";}else if(R.isOpen()){paint();loadTab();checkAdmin();}});
RS.on(function(k){if(R.isOpen()&&tab==="data"){var ae=D.activeElement,b=$("ruBody");if(!(ae&&b&&b.contains(ae)&&/INPUT|TEXTAREA|SELECT/.test(ae.nodeName)))paint();}});

R.normPhone=normPhone;R.phoneLocal=phoneLocal;R.strength=strength;R.validUsername=validUsername;R.validEmail=validEmail;R._state=function(){return {P:P,tab:tab,draft:draft,uChk:uChk};};
R._doImportText=doImportText;R._doExport=doExport;
W.RUser=R;
injectCSS();
})();
