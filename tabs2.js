/* Tabs: TSE, IME, risk, macro + app wiring */
function swing(cl){const k=cl.map((c,i)=>({h:c,l:c,c,o:cl[i-1]||c,v:1,t:i}));const p=I.pivots(k,2),last=cl[cl.length-1];const sup=p.lo.filter(x=>x<last).sort((a,b)=>b-a)[0]||Math.min(...cl.slice(-10));const res=p.hi.filter(x=>x>last).sort((a,b)=>a-b)[0];return {entry:last,stop:Math.round(sup*0.98),t1:Math.round(res||last*1.12),t2:Math.round(last*1.25)};}
R.tse=()=>{const B=BAKED;return card("شاخص‌ها "+bakedB(),[["شاخص کل",B.tse.total],["هم‌وزن",B.tse.eq],["فرابورس",B.tse.fara]].map(x=>`<div class="kv"><span>${x[0]}</span><b>${nf(x[1][0],0)}</b><span class="${cls(x[1][1])}">${x[1][1]>=0?"+":""}${nf(x[1][1],0)} (${pct(x[1][2])})</span></div>`).join(""))+
 `<h2 class="sec">۵ سهم مستعد رشد امروز</h2>`+B.picks.map(p=>{const s=swing(p.cl);return `<section class="card pick"><div class="ph"><b class="big">${p.s}</b><small>${p.n}</small><span class="up">${pct(p.ch,1)}</span></div>
 <div class="kv"><span>قیمت</span><b>${nf(p.p,0)} ریال</b>${spark(p.cl,120,30)}</div><div class="pxkind mut" data-pxk="${escH(p.s)}">پایانی ذخیره‌شده · ${BAKED.asOf} · TSETMC</div>
 <div class="chips">${["بنیادی","کدال","روند","حجم","تابلو"].map((c,i)=>`<span class="chip ${i===1&&p.g==="—"?"":"on"}">${i===1&&p.g==="—"?"✕":"✓"} ${c}</span>`).join("")}</div>
 <div class="grid2 tight"><div>P/E: <b>${fa(p.pe)}</b> (گروه ${fa(p.spe)})</div><div>رشد سود کدال: <b>${p.g}</b></div><div>حجم نسبی: <b>${fa(p.v)}×</b></div><div>ورود پول حقیقی: <b class="up">${fa(p.inf)} میلیارد ت</b></div><div>قدرت خریدار: <b>${fa(p.bp)}</b></div><div>صف خرید: <b>${p.q?"دارد":"ندارد"}</b></div></div>
 <div class="grid2 tight lv"><div>ورود: <b>${nf(s.entry,0)}</b></div><div>حد ضرر: <b class="dn">${nf(s.stop,0)}</b></div><div>تارگت ۱: <b class="up">${nf(s.t1,0)}</b></div><div>تارگت ۲ (سوئینگ): <b class="up">${nf(s.t2,0)}</b></div></div>
 <div class="bp"><span>قدرت خریدار</span><div class="pbar"><i style="width:${Math.min(p.bp/5*100,100)}%;background:${p.bp>=2?"var(--up)":p.bp>=1?"var(--warn)":"var(--dn)"}"></i></div></div>
 ${p.inv?`<small>شرکت سرمایه‌گذاری: NAV را در ماشین‌حساب زیر بسنج.</small>`:""}
 <div class="acts"><a href="${p.link}" target="_blank" rel="noopener">تابلو در TSETMC</a>${askBtn(`سهم ${p.s} را بنیادی و تکنیکال ارزیابی کن و بگو برای سوئینگ چند ده درصدی مناسب است یا نه`)}<button class="ghost" data-watch="${p.s}">+ واچ‌لیست</button></div></section>`}).join("")+
 card("نتیجه پیک‌های دیروز (۱۴ آذر)",B.yesterday.map(y=>`<div class="kv"><span>${y[0]}</span><b class="${cls(y[1])}">${pct(y[1],1)}</b><small>${y[2]}</small></div>`).join("")+`<div class="kv"><span>میانگین</span><b class="up">▴ ۲٫۷٪</b></div>`)+
 card("کارنامه سیگنال‌ها",`<div class="grid2 tight"><div>بورس: <b>${fa(B.track.stock[0])}</b> سیگنال، موفقیت <b class="up">${fa(B.track.stock[1])}٪</b>، میانگین <b class="up">▴ ${fa(B.track.stock[2])}٪</b></div><div>کریپتو: <b>${fa(B.track.crypto[0])}</b> سیگنال، موفقیت <b class="dn">${fa(B.track.crypto[1])}٪</b>، میانگین <b class="dn">▾ ${fa(Math.abs(B.track.crypto[2]))}٪</b></div><div>فیوچرز: ${fa(B.track.fut[0])} تارگت، ${fa(B.track.fut[1])} حد ضرر، ${fa(B.track.fut[2])} منقضی (${fa(B.track.fut[3])}٪)</div></div><h4>درس‌ها</h4><ul>${B.lessons.map(l=>`<li>${l}</li>`).join("")}</ul>`)+
 card("ماشین‌حساب سوئینگ با سقف دامنه ۳٪",`<div class="form"><input id="swB" type="number" placeholder="قیمت خرید"><input id="swT" type="number" placeholder="تارگت ٪" value="30"><input id="swS" type="number" placeholder="حد ضرر ٪" value="8"><button id="swGo">حساب کن</button></div><div id="swOut"></div>`)+
 card("ارزش‌گذاری P/E",`<div class="form"><input id="peE" type="number" placeholder="EPS (ریال)"><input id="peP" type="number" placeholder="P/E هدف" value="7"><input id="peN" type="number" placeholder="قیمت فعلی"><button id="peGo">حساب کن</button></div><div id="peOut"></div>`)+
 card("NAV شرکت سرمایه‌گذاری",`<div class="form"><input id="nvN" type="number" placeholder="NAV هر سهم"><input id="nvP" type="number" placeholder="قیمت تابلو"><button id="nvGo">حساب کن</button></div><div id="nvOut"></div>`)+
 card("پول حقیقی و قدرت خریدار",`<p>ورود پول حقیقی = (خرید حقیقی − فروش حقیقی) × قیمت. قدرت خریدار = سرانه خرید حقیقی ÷ سرانه فروش حقیقی. بالای ۲ قوی، ۱ تا ۲ متوسط، زیر ۱ ضعیف. صف خرید + ورود پول + قدرت بالای ۲ در کارنامه ما بیشترین موفقیت را داشته است.</p>`)+
 "";};
R.ime=()=>{const m=BAKED.ime,c=BAKED.cement;return card("بورس کالا — فلزات (۱۴ آذر) "+bakedB(),[["شمش فولاد",m.billet,"تومان/کیلو"],["میلگرد",m.rebar,"تومان/کیلو"],["ورق گرم",m.hrc,"تومان/کیلو"],["مس کاتد",m.cu,"تومان/کیلو"]].map(x=>`<div class="kv"><span>${x[0]}</span><b>${nf(x[1],0)}</b><small>${x[2]}</small></div>`).join(""))+
 card("حجم و ارزش",`<div class="kv"><span>هفته منتهی به ۱۳ آذر</span><b>${nf(m.weekT,0)} تن</b><small>${fa(m.weekHemat)} همت</small></div><div class="kv"><span>سیمان همان هفته</span><b>${nf(m.cementWeekT,0)} تن</b><small>${fa(m.cementWeekHemat)} همت</small></div><div class="kv"><span>عرضه امروز ۱۵ آذر</span><b>${nf(m.todayT,0)} تن</b><small>تالار سیمان ${nf(m.todayCement,0)} تن</small></div><div class="kv"><span>تالار صادراتی کیش</span><b>${nf(m.kish,0)} تن</b></div>`)+
 `<h2 class="sec">داشبورد سیمان</h2>`+
 `<div class="grid2">${card("تقاضا به عرضه (هفته تا ۸ آذر)",gauge(c.demand/c.offer*50,100,`${fa((c.demand/c.offer).toFixed(2))}× · تقاضا ${fa(c.demand)}M تن`),"c")}${card("پوزولانی / مرکب (۱۰ آذر)",gauge(Math.min(c.pozz[2],2),2,"تقاضا/عرضه پوزولانی",fa(c.pozz[2])+"×")+gauge(Math.min(c.blend[2],2),2,"تقاضا/عرضه مرکب",fa(c.blend[2])+"×"),"c")}</div>`+
 card("قیمت سیمان",`<table><tr><th>نوع</th><th>پایه</th><th>پایانی</th><th>تغییر</th><th>سالانه</th></tr><tr><td>تیپ ۲ فله</td><td>${fa(c.bulkBase)}م</td><td>${fa(c.bulk)}م</td><td class="up">▴ ${fa(c.bulkW)}٪</td><td class="up">▴ ${fa(c.bulkY)}٪</td></tr><tr><td>تیپ ۲ پاکتی</td><td>${fa(c.bagBase)}م</td><td>${fa(c.bag)}م</td><td class="up">▴ ${fa(c.bagW)}٪</td><td class="up">▴ ${fa(c.bagY)}٪</td></tr><tr><td>پوزولانی</td><td>—</td><td>${nf(c.pozz[0]/1e6,2)}م</td><td class="up">▴ ${fa(c.pozz[1])}٪</td><td>—</td></tr><tr><td>مرکب/سرباره</td><td>—</td><td>${nf(c.blend[0]/1e6,2)}م</td><td class="up">▴ ${fa(c.blend[1])}٪</td><td class="up">▴ ${fa(c.blend[4])}٪</td></tr></table><small>میلیون تومان بر تن</small>`)+
 card("رشد عرضه و تقاضا",`<div class="kv"><span>عرضه از ابتدای سال</span><b>${fa(c.ytd)}M تن</b><span class="up">▴ ${fa(c.ytdCh)}٪</span></div><div class="kv"><span>تقاضای هفتگی</span><span class="up">▴ ${fa(c.demandCh)}٪</span></div><div class="kv"><span>عرضه هفتگی</span><span class="dn">▾ ${fa(Math.abs(c.offerCh))}٪</span></div><h4>بیشترین رقابت</h4>${c.lead.map(l=>`<div class="kv"><span>${l[0]}</span><small>${l[1]}</small><b class="up">+${fa(l[2])}٪</b></div>`).join("")}`)+
 card("اثر روی سهام سیمانی",`<p>تقاضای بیشتر از عرضه (${fa((c.demand/c.offer).toFixed(2))}×)، رقابت بالای قیمت پایه و رشد سالانه قیمت بالای ۹۰٪ یعنی فروش ریالی کارخانه‌ها در گزارش‌های ماهانه کدال احتمالاً رشد قوی نشان می‌دهد. سیمانی‌هایی که رقابت بالاتری می‌گیرند (مثل ممتازان و فارس) در اولویت بررسی‌اند. ریسک: افزایش عرضه، محدودیت برق زمستانی و سقف قیمت.</p>${askBtn("فروش ماهانه کارخانه‌های سیمان در کدال و اثر عرضه‌های بورس کالا را بررسی کن و بهترین سهم‌های سیمانی را بگو")}`)+
 card("ماشین‌حساب حباب گواهی سپرده",`<div class="form"><select id="cdT"><option value="coin">گواهی سکه امامی</option><option value="g">گواهی شمش (هر گرم ۲۴ عیار)</option></select><input id="cdP" type="number" placeholder="قیمت گواهی (تومان)"><button id="cdGo">حساب کن</button></div><div id="cdOut"></div>`)+
 card("هزینه معامله گواهی",`<div class="form"><input id="ccA" type="number" placeholder="مبلغ (تومان)"><input id="ccF" type="number" step="0.01" value="0.24" placeholder="کارمزد هر طرف ٪"><input id="ccS" type="number" placeholder="روز نگهداری" value="30"><input id="ccR" type="number" step="0.001" value="0.002" placeholder="انبارداری روزانه ٪"><button id="ccGo">حساب کن</button></div><div id="ccOut"></div>`)+askBtn("گواهی سپرده سکه و گواهی‌های بورس کالا را الان بخرم یا نه؟ حباب و روند را بررسی کن");};
/* ---------- risk ---------- */
R.risk=()=>{const P=S.port,tot=P.crypto+P.stock+P.gold+P.ime,cols={crypto:"#f59e0b",stock:"#3b82f6",gold:"#eab308",ime:"#14b8a6"},nm={crypto:"کریپتو",stock:"بورس",gold:"طلا",ime:"بورس کالا"};
 const J=S.journal,closed=J.filter(t=>t.exit),pnl=t=>(t.side==="long"?t.exit-t.entry:t.entry-t.exit)*t.size,rr=t=>t.stop?(pnl(t)/(Math.abs(t.entry-t.stop)*t.size)):null;
 const wins=closed.filter(t=>pnl(t)>0),loss=closed.filter(t=>pnl(t)<=0),gw=wins.reduce((a,t)=>a+pnl(t),0),gl=-loss.reduce((a,t)=>a+pnl(t),0);
 const wr=closed.length?wins.length/closed.length:0,exp=closed.length?(gw-gl)/closed.length:0,pf=gl?gw/gl:null;let eq=[0],pk=0,dd=0;closed.forEach(t=>{const v=eq[eq.length-1]+pnl(t);eq.push(v);pk=Math.max(pk,v);dd=Math.max(dd,pk-v);});
 const byM={};closed.forEach(t=>{byM[t.m]=(byM[t.m]||0)+pnl(t);});const avgR=closed.map(rr).filter(x=>x!=null);
 const lock=S.dayLoss.today>=S.dayLoss.limit;
 return (lock?`<div class="lock">⛔ حد ضرر روزانه (${fa(S.dayLoss.limit)}٪) پر شد. امروز معامله جدید باز نکن.</div>`:"")+
 card("کل دارایی (تومان)",`<div class="form">${Object.keys(P).map(k=>`<label>${nm[k]}<input type="number" data-port="${k}" value="${P[k]||""}"></label>`).join("")}</div><div class="donutw">${donut(Object.keys(P).map(k=>({v:P[k],c:cols[k]})))}<div>${Object.keys(P).map(k=>`<div class="kv"><span><i class="dot" style="background:${cols[k]}"></i>${nm[k]}</span><b>${nf(tot?P[k]/tot*100:0,1)}٪</b><small>هدف ${fa(S.target[k])}٪ · انحراف ${nf(tot?P[k]/tot*100-S.target[k]:0,1)}٪</small></div>`).join("")}<div class="kv"><span>جمع</span><b>${nf(tot,0)} ت</b><small>$${nf(tot/usdT(),0)}</small></div></div></div><h4>تخصیص هدف</h4><div class="form">${Object.keys(S.target).map(k=>`<label>${nm[k]} ٪<input type="number" data-tgt="${k}" value="${S.target[k]}"></label>`).join("")}</div>`)+
 card("اندازه پوزیشن",`<div class="form"><input id="psA" type="number" placeholder="سرمایه"><input id="psR" type="number" value="1" placeholder="ریسک ٪"><input id="psE" type="number" placeholder="ورود"><input id="psS" type="number" placeholder="حد ضرر"><button id="psGo">حساب کن</button></div><div id="psOut"></div>`)+
 card("ماشین‌حساب ریسک فیوچرز",`<div class="form"><input id="fuM" type="number" placeholder="مارجین $"><input id="fuL" type="number" value="5" placeholder="اهرم"><input id="fuE" type="number" placeholder="ورود"><input id="fuS" type="number" placeholder="حد ضرر"><input id="fuT" type="number" placeholder="تارگت"><select id="fuD"><option value="l">لانگ</option><option value="s">شورت</option></select><button id="fuGo">حساب کن</button></div><div id="fuOut"></div>`)+
 card("کلی و ریسک ورشکستگی",`<div class="form"><input id="kW" type="number" value="45" placeholder="وین‌ریت ٪"><input id="kR" type="number" value="2" placeholder="میانگین R"><input id="kP" type="number" value="1" placeholder="ریسک هر معامله ٪"><button id="kGo">حساب کن</button></div><div id="kOut"></div>`)+
 card("حد ضرر روزانه",`<div class="form"><label>حد ٪<input id="dlL" type="number" value="${S.dayLoss.limit}"></label><label>ضرر امروز ٪<input id="dlT" type="number" value="${S.dayLoss.today}"></label><button id="dlGo">ثبت</button></div>`)+
 card("ژورنال معاملات",`<div class="form"><input id="jD" type="date"><select id="jM"><option>کریپتو</option><option>بورس</option><option>طلا</option><option>بورس کالا</option></select><input id="jS" placeholder="نماد"><select id="jSd"><option value="long">خرید</option><option value="short">فروش</option></select><input id="jE" type="number" placeholder="ورود"><input id="jSt" type="number" placeholder="حد ضرر"><input id="jX" type="number" placeholder="خروج"><input id="jZ" type="number" placeholder="حجم"><input id="jWhy" placeholder="دلیل ورود"><select id="jEm"><option>آرام</option><option>هیجانی</option><option>ترس</option><option>طمع</option><option>انتقام</option></select><input id="jNote" placeholder="یادداشت تصویر/چارت"><button id="jAdd">ثبت معامله</button></div>
 <div class="grid2 tight"><div>تعداد: <b>${fa(closed.length)}</b></div><div>وین‌ریت: <b>${fa(Math.round(wr*100))}٪</b></div><div>امید ریاضی: <b class="${cls(exp)}">${nf(exp,2)}</b></div><div>پرافیت فاکتور: <b>${pf?fa(pf.toFixed(2)):"—"}</b></div><div>میانگین R: <b>${avgR.length?fa((avgR.reduce((a,b)=>a+b,0)/avgR.length).toFixed(2)):"—"}</b></div><div>حداکثر افت: <b class="dn">${nf(dd,2)}</b></div><div>بهترین: <b class="up">${closed.length?nf(Math.max(...closed.map(pnl)),2):"—"}</b></div><div>بدترین: <b class="dn">${closed.length?nf(Math.min(...closed.map(pnl)),2):"—"}</b></div></div>
 ${Object.entries(byM).map(([k,v])=>`<div class="kv"><span>${k}</span><b class="${cls(v)}">${nf(v,2)}</b></div>`).join("")}
 <canvas id="cvEq" class="cv sub"></canvas>
 <div class="scroll"><table><tr><th>تاریخ</th><th>بازار</th><th>نماد</th><th>جهت</th><th>سود</th><th>احساس</th><th></th></tr>${J.map((t,i)=>`<tr><td>${fa(t.d||"")}</td><td>${t.m}</td><td>${t.s}</td><td>${t.side==="long"?"خرید":"فروش"}</td><td class="${cls(t.exit?pnl(t):0)}">${t.exit?nf(pnl(t),2):"باز"}</td><td>${t.em}</td><td><button class="x" data-delj="${i}">✕</button></td></tr>`).join("")}</table></div>`)+
 card("خروجی و ورودی داده‌ها",`<small>این صفحه حافظه مرورگر ندارد؛ قبل از بستن، خروجی بگیر و بعداً بچسبان.</small><div class="acts"><button id="exGo">خروجی</button><button id="imGo">ورودی</button></div><textarea id="exT" rows="4"></textarea>`);};
/* ---------- macro ---------- */
R.macro=()=>{const f=BAKED.fx,b=S.tk.BTCUSDT||{};const brief=mood();
 return card("کلان امروز",`<div class="kv"><span>دلار آزاد</span><b>${nf(f.usd,0)} ت</b><small>ذخیره‌شده</small></div><div class="kv"><span>تتر</span><b>${nf(usdT(),0)} ت</b>${badge("bitpin",S.last.irt)}</div><div class="kv"><span>یورو</span><b>${nf(f.eur,0)} ت</b></div><div class="kv"><span>انس طلا</span><b>$${nf(S.xau,2)}</b></div><div class="kv"><span>بیت‌کوین</span><b>$${nf(b.c,0)}</b><span class="${cls(b.ch)}">${pct(b.ch)}</span></div><div class="kv"><span>ترس و طمع</span><b>${S.fng?fa(S.fng.value):"—"}</b></div>`)+
 card("بازده واقعی (بعد از تورم)",`<div class="form"><input id="irN" type="number" placeholder="بازده اسمی ٪"><input id="irI" type="number" placeholder="تورم ٪" value="40"><button id="irGo">حساب کن</button></div><div id="irOut"></div>`)+
 card("بازده دلاری",`<div class="form"><input id="drR" type="number" placeholder="بازده تومانی ٪"><input id="drU0" type="number" placeholder="دلار زمان خرید"><input id="drU1" type="number" placeholder="دلار الان" value="${Math.round(usdT())}"><button id="drGo">حساب کن</button></div><div id="drOut"></div>`)+
 card("صنایع",[["سیمان",`تقاضا ${fa((BAKED.cement.demand/BAKED.cement.offer).toFixed(2))}× عرضه، قیمت فله ▴${fa(BAKED.cement.bulkW)}٪ هفتگی`],["فولاد",`شمش ${nf(BAKED.ime.billet,0)} و میلگرد ${nf(BAKED.ime.rebar,0)} تومان/کیلو`],["پتروشیمی",`بوعلی در پیک‌های امروز، ▴۲٫۳٪ با صف خرید`],["بانک",`وپارس دیروز ▴۲٫۷٪ با ورود ۶۷ میلیارد ت`],["طلا",`انس ${S.xau?"$"+nf(S.xau,0):"—"}، حباب سکه ${nf(bub(f.emami,coinIn()),1)}٪`]].map(x=>`<div class="kv"><span>${x[0]}</span><small>${x[1]}</small></div>`).join(""))+
 card("سناریوساز",`<div class="form"><label>دلار ٪<input id="scU" type="number" value="10"></label><label>طلا ٪<input id="scG" type="number" value="5"></label><label>BTC ٪<input id="scB" type="number" value="-20"></label><label>بورس ٪<input id="scT" type="number" value="0"></label><button id="scGo">اثر روی سبد</button></div><div id="scOut"></div><small>سبد از تب مدیریت سرمایه خوانده می‌شود.</small>`)+
 card("بریفینگ روزانه",`<p>${brief.txt}</p><p>بورس: ${BAKED.picks.length} سهم با صف خرید، صدرنشین ${BAKED.picks[0].s}. سیمان: تقاضا بالاتر از عرضه. طلا: حباب سکه ${nf(bub(f.emami,coinIn()),1)}٪.</p>${askBtn("بریفینگ صبح امروز و گزارش بعد از بسته‌شدن بازار را برایم بنویس")}`)+
 card("مشاور",`<textarea id="advQ" rows="3" placeholder="سوالت را بنویس…"></textarea><button id="advGo" class="ask">✦ تحلیل با هوش مصنوعی اوپن‌سورس</button><div class="chips">${["سیگنال BTC ۵ دقیقه","بهترین سهم امروز","گواهی سکه بخرم؟","وضعیت سیمان","تقسیم سرمایه بین ۴ بازار"].map(q=>`<button class="chip on" data-ask="مشاور بازار: ${q}">${q}</button>`).join("")}</div>`);};
/* ---------- features list ---------- */
const FEAT=["نوار قیمت زنده","وضعیت باز/بسته بازارها با شمارش","ساعت تهران، UTC و نیویورک","خلاصه حال بازار","شاخص ترس و طمع با نمودار ۳۰ روزه","دامیننس و مارکت‌کپ","نقشه حرارتی ۳۰ ارز","برترین رشد و افت","انس طلای زنده","دلار و تتر تومانی زنده","حباب طلای ۱۸","حباب سکه امامی","شاخص‌های بورس تهران","پیک‌های امروز بورس","سنج ریسک","تقویم اقتصادی قابل ویرایش","دکمه بپرس از هوش مصنوعی اوپن‌سورس","جستجوی نماد بایننس","قیمت زنده با وب‌سوکت","نمودار شمعی ۶ تایم‌فریم","EMA 9/21/50/200","باند بولینگر","VWAP روزانه","RSI","MACD","StochRSI","ATR","حمایت و مقاومت خودکار","پروفایل حجم POC","عدم توازن دفتر سفارش","فاندینگ و اوپن اینترست","امتیاز چند تایم‌فریمی","موتور سیگنال با ورود، حد ضرر، دو تارگت","فیلتر جهت بیت‌کوین","فیلتر ضد پامپ","حذف استیبل‌کوین","اسکنر ۵۰ ارز","هشدار شکست سطوح با صدا و لرزش","هشدار قیمت","محاسبه لیکوئید","سیگنال از هوش مصنوعی اوپن‌سورس","جدول ۱۰۰ ارز با مرتب‌سازی","رادار پروژه‌ها","کارت امتیاز پروژه","ردیاب روایت‌ها","برنامه DCA","بک‌تست DCA","فاصله از سقف تاریخی","سبد هولد زنده","پیشنهاد متعادل‌سازی","تحلیل پروژه با هوش مصنوعی اوپن‌سورس","کارت شاخص‌ها","۵ سهم با نمودار و معیارها","چیپ معیارهای قبول/رد","ورود، حد ضرر و تارگت سهم","ماشین‌حساب سوئینگ","پلکان تارگت با دامنه ۳٪","ارزش‌گذاری P/E","NAV شرکت‌های سرمایه‌گذاری","سنج قدرت خریدار","نتیجه پیک‌های دیروز","کارنامه سیگنال‌ها","درس‌های غربالگر","واچ‌لیست سهام","ارزیابی سهم با هوش مصنوعی اوپن‌سورس","قیمت فولاد و مس بورس کالا","حجم و ارزش هفتگی","سنج تقاضا به عرضه سیمان","جدول قیمت سیمان","رشد سالانه سیمان","رقابت کارخانه‌ها","اثر روی سهام سیمانی","حباب گواهی سپرده","هزینه معامله گواهی","تحلیل گواهی با هوش مصنوعی اوپن‌سورس","انس زنده هر ۲ ثانیه با نمودار تیک","طلای ۱۸ ذاتی و بازار","جدول حباب سکه‌ها","نسبت طلا به نقره","تکنیکال طلا (PAXG)","سطوح پیوت روزانه طلا","پوزیشن بلندمدت طلا","مقایسه طلا، دلار و بیت‌کوین","تحلیل طلا با هوش مصنوعی اوپن‌سورس","کل دارایی چهار بازار","نمودار دونات تخصیص","انحراف از تخصیص هدف","اندازه پوزیشن","ریسک فیوچرز","معیار کلی","حد ضرر روزانه با قفل","حداکثر افت سرمایه","ژورنال معاملات","آمار ژورنال","منحنی سرمایه","ریسک ورشکستگی","خروجی/ورودی JSON","پنل کلان","بازده واقعی بعد از تورم","بازده دلاری","وضعیت صنایع","سناریوساز","بریفینگ روزانه","مشاور با هوش مصنوعی اوپن‌سورس","سوال‌های آماده","جستجوی سراسری","اعداد فارسی/انگلیسی","تم تیره/روشن","اندازه فونت","حالت آفلاین و اتصال خودکار","واچ‌لیست سهام و توکن","جستجوی سهم","نمودار تعاملی با حمایت/مقاومت","برترین فناوری‌های بلاکچین","ورود و همگام‌سازی ابری","منابع داخلی","عرضه‌کنندگان سیمان"];
/* ---------- app wiring ---------- */
function render(){const t=S.tab||"dash";const v=$("#view");const y=window.scrollY;v.innerHTML=R[t]();bindView(t);if(S._keep)window.scrollTo(0,y);S._keep=false;}
function ticker(){const items=[["BTC",S.tk.BTCUSDT],["ETH",S.tk.ETHUSDT],["SOL",S.tk.SOLUSDT],["طلا",S.xau?{c:S.xau}:null],["تتر",S.usdtIrt?{c:S.usdtIrt,ch:S.irt.USDT_IRT&&S.irt.USDT_IRT.ch}:null],["۱۸ عیار",g18In()?{c:g18In()}:null],["شاخص",{c:BAKED.tse.total[0],ch:BAKED.tse.total[2]}]];
 $("#ticker").innerHTML=`<span class="dotl ${S.ws==="live"?"live":navigator.onLine?"poll":"off"}"></span>`+items.map(i=>`<span class="ti"><small>${i[0]}</small> <b>${i[1]?nf(i[1].c,i[0]==="تتر"||i[0]==="۱۸ عیار"||i[0]==="شاخص"?0:undefined):"…"}</b> ${i[1]&&i[1].ch!=null?`<em class="${cls(i[1].ch)}">${pct(i[1].ch,1)}</em>`:""}</span>`).join("")+`<span class="ti"><small>بروزرسانی</small> ${ago(Math.max(S.last.bin||0,S.last.gold||0))}</span>`;}
function softUpdate(){ticker();const t=S.tab;if(t==="trade"){if($("#scanAt"))$("#scanAt").textContent=T.scanAt?ago(T.scanAt):"";return;}
 if(document.activeElement&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))return;
 if(t==="gold"&&$("#cvTick")){S._keep=true;render();drawTick();return;}
 if(["dash","hold","macro"].includes(t)){S._keep=true;render();}}
function drawTick(){const c=$("#cvTick");if(!c||S.xauHist.length<2)return;drawChart(c,S.xauHist.map(x=>({o:x[1],h:x[1],l:x[1],c:x[1]})),{line:1});}
function v(id){const e=$("#"+id);return e?parseFloat(e.value):NaN;}
function out(id,h){const e=$("#"+id);if(e)e.innerHTML=h;}
function bindView(t){
 $$("[data-ask]").forEach(b=>b.onclick=()=>aiAsk(b.dataset.ask));
 if(t==="dash"){$("#calAdd")&&($("#calAdd").onclick=()=>{S.cal.push([$("#calT").value,$("#calE").value]);render();});$$("[data-delcal]").forEach(b=>b.onclick=()=>{S.cal.splice(+b.dataset.delcal,1);render();});}
 if(t==="trade"){pairs().then(p=>{const d=$("#symList");if(d)d.innerHTML=p.slice(0,600).map(s=>`<option value="${s}">`).join("");}).catch(()=>{});
  $("#symGo").onclick=()=>{T.sym=$("#symQ").value.trim().toUpperCase();if(!T.sym.endsWith("USDT"))T.sym+="USDT";render();};
  $$("[data-tf]").forEach(b=>b.onclick=()=>{T.tf=b.dataset.tf;render();});$("#scanGo").onclick=scan;renderScan();
  $("#alAdd").onclick=()=>{const s=$("#alS").value.toUpperCase();S.alerts.push({s,d:$("#alD").value,p:v("alP")});addSym(s);renderAl();};renderAl();
  $("#lqGo").onclick=()=>{const e=v("lqE"),l=v("lqL"),s=$("#lqS").value;const liq=s==="l"?e*(1-1/l+0.005):e*(1+1/l-0.005);out("lqOut",`قیمت لیکوئید تقریبی: <b class="dn">${nf(liq)}</b> (فاصله ${nf(Math.abs(liq/e-1)*100,2)}٪، با فرض مارجین ایزوله و ۰٫۵٪ نگهداری)`);};
  $$("#scanOut [data-sym]").forEach(r=>r.onclick=()=>{T.sym=r.dataset.sym;render();});loadTrade();}
 if(t==="hold"){$$("[data-hsort]").forEach(b=>b.onclick=()=>{S.hSort=b.dataset.hsort;render();});const sc=()=>out("scOut",`امتیاز: ${fa($$(".sc").reduce((a,x)=>a+ +x.value,0))} از ۱۰۰`);$$(".sc").forEach(r=>r.oninput=sc);sc();
  $("#hAdd").onclick=()=>{const s=$("#hS").value.toUpperCase();S.hold.push({s,q:v("hQ"),c:v("hC")});addSym(s);render();};$$("[data-delh]").forEach(b=>b.onclick=()=>{S.hold.splice(+b.dataset.delh,1);render();});
  $("#dcGo").onclick=async()=>{const s=$("#dcS").value.toUpperCase(),amt=v("dcA"),iv=+$("#dcI").value,days=Math.min(v("dcD"),1000);out("dcOut","…");try{const k=await klines(s,"1d",days);let q=0,inv=0;k.forEach((c,i)=>{if(i%iv===0){q+=amt/c.c;inv+=amt;}});const val=q*k[k.length-1].c;out("dcOut",`سرمایه‌گذاری: <b>$${nf(inv,0)}</b> · ارزش الان: <b>$${nf(val,0)}</b> · بازده: <b class="${cls(val-inv)}">${pct((val/inv-1)*100)}</b> · میانگین خرید: <b>${nf(inv/q)}</b>`);}catch(e){out("dcOut","خطا");}};}
 if(t==="gold"){drawTick();goldTech();$("#gSave").onclick=()=>{S.gold={g:v("gG"),cost:v("gC")};render();};}
 if(t==="tse"){$("#swGo").onclick=()=>{const b=v("swB"),tp=v("swT"),sp=v("swS");const days=Math.ceil(Math.log(1+tp/100)/Math.log(1.03));out("swOut",`تارگت: <b class="up">${nf(b*(1+tp/100),0)}</b> · حد ضرر: <b class="dn">${nf(b*(1-sp/100),0)}</b> · ریسک به ریوارد ۱:${fa((tp/sp).toFixed(1))} · حداقل ${fa(days)} روز معاملاتی با سقف ۳٪<br>پلکان: ${[1,2,3,5,days].filter((x,i,a)=>a.indexOf(x)===i).map(d=>`روز ${fa(d)}: ${nf(b*1.03**d,0)}`).join(" · ")}`);};
  $("#peGo").onclick=()=>{const fv=v("peE")*v("peP"),p=v("peN");out("peOut",`ارزش منصفانه: <b>${nf(fv,0)}</b> ریال${p?` · پتانسیل: <b class="${cls(fv-p)}">${pct((fv/p-1)*100)}</b>`:""}`);};
  $("#nvGo").onclick=()=>{const n=v("nvN"),p=v("nvP");out("nvOut",`P/NAV: <b>${fa((p/n).toFixed(2))}</b> · ${p<n?`<span class="up">تخفیف ${nf((1-p/n)*100,1)}٪</span>`:`<span class="dn">صرف ${nf((p/n-1)*100,1)}٪</span>`}`);};
  if($("#wAdd"))$("#wAdd").onclick=()=>{S.watch.push({s:$("#wS").value,n:$("#wN").value});render();};$$("[data-watch]").forEach(b=>b.onclick=()=>{S.watch.push({s:b.dataset.watch});toast("به واچ‌لیست اضافه شد");});$$("[data-delw]").forEach(b=>b.onclick=()=>{S.watch.splice(+b.dataset.delw,1);render();});}
 if(t==="ime"){$("#cdGo").onclick=()=>{const p=v("cdP"),ty=$("#cdT").value;const i=ty==="coin"?coinIn():(S.xau/31.1035*usdT());out("cdOut",`ارزش ذاتی زنده: <b>${nf(i,0)}</b> ت · حباب: <b class="${cls(-bub(p,i))}">${nf(bub(p,i),2)}٪</b>`);};
  $("#ccGo").onclick=()=>{const a=v("ccA"),f=v("ccF"),d=v("ccS"),r=v("ccR");const c=a*f/100*2+a*r/100*d;out("ccOut",`هزینه کل: <b>${nf(c,0)}</b> ت (${nf(c/a*100,2)}٪) · نقطه سربه‌سر: رشد <b>${nf(c/a*100,2)}٪</b>`);};}
 if(t==="risk"){$$("[data-port]").forEach(i=>i.onchange=()=>{S.port[i.dataset.port]=+i.value||0;render();});$$("[data-tgt]").forEach(i=>i.onchange=()=>{S.target[i.dataset.tgt]=+i.value||0;render();});
  $("#psGo").onclick=()=>{const a=v("psA"),r=v("psR"),e=v("psE"),s=v("psS");const risk=a*r/100,q=risk/Math.abs(e-s);out("psOut",`ریسک: <b>${nf(risk,2)}</b> · حجم: <b>${nf(q,4)}</b> واحد · ارزش پوزیشن: <b>${nf(q*e,2)}</b>`);};
  $("#fuGo").onclick=()=>{const m=v("fuM"),l=v("fuL"),e=v("fuE"),s=v("fuS"),tp=v("fuT"),d=$("#fuD").value,sz=m*l/e,dir=d==="l"?1:-1;const liq=d==="l"?e*(1-1/l+0.005):e*(1+1/l-0.005);out("fuOut",`حجم: <b>${nf(sz,4)}</b> · لیکوئید: <b class="dn">${nf(liq)}</b><br>در حد ضرر: <b class="dn">$${nf((s-e)*dir*sz,2)}</b> (${nf((s-e)*dir*sz/m*100,1)}٪ مارجین) · در تارگت: <b class="up">$${nf((tp-e)*dir*sz,2)}</b>${(d==="l"?s<=liq:s>=liq)?'<div class="warn">⚠ حد ضرر بعد از لیکوئید است!</div>':""}`);};
  $("#kGo").onclick=()=>{const w=v("kW")/100,r=v("kR"),p=v("kP")/100;const k=w-(1-w)/r;const edge=w*r-(1-w);const ror=edge<=0?1:Math.pow((1-edge)/(1+edge),1/p/10);out("kOut",`کلی: <b>${nf(k*100,1)}٪</b> (نیم‌کلی ${nf(k*50,1)}٪) · امید هر معامله: <b class="${cls(edge)}">${nf(edge,2)}R</b> · ریسک ورشکستگی تقریبی: <b>${nf(Math.min(ror,1)*100,2)}٪</b>`);};
  $("#dlGo").onclick=()=>{S.dayLoss={limit:v("dlL"),today:v("dlT")};render();};
  $("#jAdd").onclick=()=>{S.journal.push({d:$("#jD").value,m:$("#jM").value,s:$("#jS").value,side:$("#jSd").value,entry:v("jE"),stop:v("jSt"),exit:v("jX")||null,size:v("jZ")||1,why:$("#jWhy").value,em:$("#jEm").value,note:$("#jNote").value});render();};
  $$("[data-delj]").forEach(b=>b.onclick=()=>{S.journal.splice(+b.dataset.delj,1);render();});
  const cl=S.journal.filter(t=>t.exit);if(cl.length&&$("#cvEq")){let e=0;const pts=[0,...cl.map(t=>e+=(t.side==="long"?t.exit-t.entry:t.entry-t.exit)*t.size)];drawSub($("#cvEq"),[{d:pts,c:"#3b82f6"}],{ref:[0],label:"منحنی سرمایه"});}
  $("#exGo").onclick=()=>{$("#exT").value=JSON.stringify({alerts:S.alerts,journal:S.journal,hold:S.hold,gold:S.gold,watch:S.watch,port:S.port,target:S.target,dayLoss:S.dayLoss,cal:S.cal});$("#exT").select();toast("کپی کن و نگه دار");};
  $("#imGo").onclick=()=>{try{Object.assign(S,JSON.parse($("#exT").value));render();toast("بارگذاری شد");}catch(e){toast("JSON نامعتبر");}};}
 if(t==="macro"){$("#irGo").onclick=()=>{const n=v("irN")/100,i=v("irI")/100;out("irOut",`بازده واقعی: <b class="${cls(n-i)}">${pct(((1+n)/(1+i)-1)*100)}</b>`);};
  $("#drGo").onclick=()=>{const r=v("drR")/100,a=v("drU0"),b=v("drU1");out("drOut",`بازده دلاری: <b class="${cls((1+r)*a/b-1)}">${pct(((1+r)*a/b-1)*100)}</b>`);};
  $("#scGo").onclick=()=>{const P=S.port,u=v("scU")/100,g=v("scG")/100,bt=v("scB")/100,ts=v("scT")/100;const tot=P.crypto+P.stock+P.gold+P.ime;const d=P.crypto*((1+bt)*(1+u)-1)+P.gold*((1+g)*(1+u)-1)+P.stock*ts+P.ime*u*0.5;out("scOut",tot?`تغییر سبد: <b class="${cls(d)}">${nf(d,0)} ت (${pct(d/tot*100)})</b>`:"اول در تب مدیریت سرمایه دارایی‌ها را وارد کن.");};
  $("#advGo").onclick=()=>{const q=$("#advQ").value.trim();if(q)aiAsk(q);};}
}
function renderAl(){out("alList",S.alerts.map((a,i)=>`<div class="kv"><span>${a.s}</span><b>${a.d==="up"?"بالای":"زیر"} ${nf(a.p)}</b><small>${a.done?"✓ فعال شد":"منتظر"}</small></div>`).join(""));}
function boot(){document.documentElement.dir="rtl";document.documentElement.lang="fa";
 $("#tabs").innerHTML=TABS.map(t=>`<button data-tab="${t[0]}">${t[1]}</button>`).join("");
 $$("#tabs [data-tab]").forEach(b=>b.onclick=()=>{S.tab=b.dataset.tab;$$("#tabs button").forEach(x=>x.classList.toggle("on",x===b));window.scrollTo(0,0);render();});
 $("#tabs button").classList.add("on");
 $("#themeBtn").onclick=()=>{S.theme=S.theme==="dark"?"light":"dark";document.body.className=S.theme;render();};
 $("#numBtn").onclick=()=>{S.en=!S.en;render();};
 $("#fsBtn").onclick=()=>{S.fs=S.fs>=19?14:S.fs+1;document.documentElement.style.fontSize=S.fs+"px";};
 $("#menuBtn").onclick=()=>{$("#sheet").classList.toggle("on");$("#featList").innerHTML=FEAT.map((f,i)=>`<li><b>${fa(i+1)}</b> ${f}</li>`).join("");};
 $("#sheetClose").onclick=()=>$("#sheet").classList.remove("on");
 $("#search").oninput=e=>{const q=e.target.value.trim();const o=$("#searchOut");if(!q){o.innerHTML="";return;}const tabsM=TABS.filter(t=>t[1].includes(q)).map(t=>`<button data-go="${t[0]}">تب ${t[1]}</button>`);const fM=FEAT.map((f,i)=>[f,i]).filter(x=>x[0].includes(q)).slice(0,6).map(x=>`<div>${fa(x[1]+1)}. ${x[0]}</div>`);const sM=(allPairs||[]).filter(s=>s.startsWith(q.toUpperCase())).slice(0,6).map(s=>`<button data-sym="${s}">${s}</button>`);const tM=BAKED.picks.filter(p=>p.s.includes(q)).map(p=>`<button data-go="tse">${p.s}</button>`);o.innerHTML=[...tabsM,...tM,...sM,...fM].join("")||"<small>چیزی پیدا نشد</small>";
  $$("#searchOut [data-go]").forEach(b=>b.onclick=()=>{$(`#tabs [data-tab="${b.dataset.go}"]`).click();o.innerHTML="";});$$("#searchOut [data-sym]").forEach(b=>b.onclick=()=>{T.sym=b.dataset.sym;$('#tabs [data-tab="trade"]').click();o.innerHTML="";});};
 pairs().catch(()=>{});document.body.className=S.theme;$("#foot").innerHTML=`منابع: ${BAKED.sources}<br>تحلیل‌ها و سیگنال‌ها خودکار و آموزشی‌اند و توصیه سرمایه‌گذاری نیستند.`;
 S.tab="dash";render();startFeeds();document.addEventListener("tick",()=>softUpdate());}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();

/* ================= v3: index charts, in-page AI, motion ================= */
/* ---- Tehran index charts ---- */
const IX={k:"total",r:"3m"};const IXN={total:"شاخص کل",eq:"شاخص هم‌وزن",fara:"شاخص فرابورس"};const IXR=[["1d","امروز"],["1m","۱ ماه"],["3m","۳ ماه"],["6m","۶ ماه"],["1y","۱ سال"],["2y","۲ سال"]];
function jd(n){try{const s=String(n);return new Intl.DateTimeFormat("fa-IR-u-ca-persian",{month:"short",day:"numeric",year:"2-digit"}).format(new Date(+s.slice(0,4),+s.slice(4,6)-1,+s.slice(6,8)));}catch(e){return String(n);}}
function hm(n){const s=String(n).padStart(6,"0");return fa(s.slice(0,2)+":"+s.slice(2,4));}
function idxPts(){const H=window.TSEH||{};if(IX.r==="1d"){if(IX.k!=="total")return null;return (H.intra||[]).filter(x=>x[0]>=84500&&x[0]<=124500).map(x=>({t:x[0],c:x[1],lab:hm(x[0])}));}
 const n={"1m":22,"3m":66,"6m":130,"1y":250,"2y":500}[IX.r];return (H[IX.k]||[]).slice(-n).map(x=>({t:x[0],c:x[1],h:x[2]||x[1],l:x[3]||x[1],lab:jd(x[0])}));}
function drawIdx(cv,P){if(!cv||!P||P.length<2)return;const dpr=devicePixelRatio||1,W=cv.clientWidth,H=cv.clientHeight;cv.width=W*dpr;cv.height=H*dpr;const x=cv.getContext("2d");x.scale(dpr,dpr);x.clearRect(0,0,W,H);
 const css=getComputedStyle(document.body),UP=css.getPropertyValue("--up").trim(),DN=css.getPropertyValue("--dn").trim(),TX=css.getPropertyValue("--mut").trim(),GR=css.getPropertyValue("--line").trim(),AC=css.getPropertyValue("--acc").trim();
 const c=P.map(p=>p.c),m20=IX.r==="1d"?[]:I.sma(c,20),m50=IX.r==="1d"?[]:I.sma(c,50);let lo=Math.min(...c),hi=Math.max(...c);[...m20,...m50].forEach(v=>{if(v!=null){lo=Math.min(lo,v);hi=Math.max(hi,v);}});
 const pad=(hi-lo)*.08||1;lo-=pad;hi+=pad;const R=58,B=18,n=P.length,X=i=>i/(n-1)*(W-R),Y=v=>(H-B)-((v-lo)/(hi-lo))*(H-B);const col=c[n-1]>=c[0]?UP:DN;
 x.font="10px Vazirmatn,Tahoma,sans-serif";x.fillStyle=TX;for(let i=0;i<=4;i++){const v=lo+(hi-lo)*i/4,y=Y(v);x.strokeStyle=GR;x.globalAlpha=.35;x.beginPath();x.moveTo(0,y);x.lineTo(W-R,y);x.stroke();x.globalAlpha=1;x.fillText(nf(v,0),W-R+4,y+3);}
 [0,Math.floor(n/2),n-1].forEach((i,j)=>{const t=P[i].lab;const w=x.measureText(t).width;x.fillText(t,Math.min(Math.max(X(i)-w/2,0),W-R-w),H-4);});
 const g=x.createLinearGradient(0,0,0,H-B);g.addColorStop(0,col+"55");g.addColorStop(1,col+"00");x.beginPath();P.forEach((p,i)=>i?x.lineTo(X(i),Y(p.c)):x.moveTo(X(i),Y(p.c)));x.lineTo(X(n-1),H-B);x.lineTo(0,H-B);x.closePath();x.fillStyle=g;x.fill();
 x.strokeStyle=col;x.lineWidth=2;x.lineJoin="round";x.beginPath();P.forEach((p,i)=>i?x.lineTo(X(i),Y(p.c)):x.moveTo(X(i),Y(p.c)));x.stroke();
 [[m20,"#f59e0b"],[m50,AC]].forEach(([d,cc])=>{x.strokeStyle=cc;x.lineWidth=1.2;x.beginPath();let s=false;d.forEach((v,i)=>{if(v==null)return;s?x.lineTo(X(i),Y(v)):(x.moveTo(X(i),Y(v)),s=true);});x.stroke();});
 const iMax=c.indexOf(Math.max(...c)),iMin=c.indexOf(Math.min(...c));[[iMax,UP,-6],[iMin,DN,12]].forEach(([i,cc,dy])=>{x.fillStyle=cc;x.beginPath();x.arc(X(i),Y(c[i]),3,0,7);x.fill();const t=nf(c[i],0),w=x.measureText(t).width;x.fillText(t,Math.min(Math.max(X(i)-w/2,0),W-R-w),Y(c[i])+dy);});
 x.fillStyle=col;x.beginPath();x.arc(X(n-1),Y(c[n-1]),4,0,7);x.fill();
 const hv=cv._hover;if(hv!=null&&P[hv]){const px=X(hv),py=Y(P[hv].c);x.strokeStyle=TX;x.setLineDash([3,3]);x.beginPath();x.moveTo(px,0);x.lineTo(px,H-B);x.stroke();x.setLineDash([]);x.fillStyle=AC;x.beginPath();x.arc(px,py,4,0,7);x.fill();
  const t1=P[hv].lab,t2=nf(P[hv].c,0)+"  ("+pct((P[hv].c/c[0]-1)*100)+")";x.font="11px Vazirmatn,Tahoma,sans-serif";const w=Math.max(x.measureText(t1).width,x.measureText(t2).width)+14;const bx=Math.min(Math.max(px-w/2,0),W-R-w);x.fillStyle=css.getPropertyValue("--card2").trim();x.globalAlpha=.95;x.fillRect(bx,4,w,36);x.globalAlpha=1;x.fillStyle=css.getPropertyValue("--tx").trim();x.fillText(t1,bx+7,18);x.fillText(t2,bx+7,34);}
 cv._P=P;cv._X={R,n};}
function idxStats(P){if(!P||P.length<2)return "";const c=P.map(p=>p.c),last=c[c.length-1],ch=(last/c[0]-1)*100,hi=Math.max(...c),lo=Math.min(...c);
 const all=((window.TSEH||{})[IX.k]||[]).map(x=>x[1]);const r=all.length>20?I.rsi(all,14):[];const rs=r[r.length-1];const m20=all.length>=20?all.slice(-20).reduce((a,b)=>a+b,0)/20:null,m50=all.length>=50?all.slice(-50).reduce((a,b)=>a+b,0)/50:null,ath=Math.max(...all);
 const tr=m20&&m50?(last>m20&&m20>m50?["صعودی","up"]:last<m20&&m20<m50?["نزولی","dn"]:["خنثی",""]):["—",""];
 return `<div class="istat"><div><small>تغییر بازه</small><b class="${cls(ch)}">${pct(ch)}</b></div><div><small>بالاترین</small><b>${nf(hi,0)}</b></div><div><small>پایین‌ترین</small><b>${nf(lo,0)}</b></div>${IX.r==="1d"?"":`<div><small>روند (MA20/50)</small><b class="${tr[1]}">${tr[0]}</b></div><div><small>RSI ۱۴ روزه</small><b>${rs!=null?nf(rs,0):"—"}</b></div><div><small>فاصله از سقف ۲ ساله</small><b class="${cls((last/ath-1)*100)}">${last>=ath?"روی سقف":pct((last/ath-1)*100)}</b></div>`}</div>`;}
function idxCard(){const P=idxPts();const H=window.TSEH||{};
 return card("نمودار شاخص‌ها",`<div class="tfs">${Object.keys(IXN).map(k=>`<button class="tf ${IX.k===k?"on":""}" data-ixk="${k}">${IXN[k]}</button>`).join("")}</div><div class="tfs">${IXR.map(r=>`<button class="tf ${IX.r===r[0]?"on":""}" data-ixr="${r[0]}">${r[1]}</button>`).join("")}</div>`+
  (P&&P.length>1?`<canvas id="cvIdx" class="cv idx"></canvas><div class="legend"><span><i style="background:var(--up)"></i>${IXN[IX.k]}</span>${IX.r==="1d"?`<span>درون‌روز ${H.intraDay?jd(H.intraDay):""}</span>`:`<span><i style="background:#f59e0b"></i>MA20</span><span><i style="background:var(--acc)"></i>MA50</span>`}<span>انگشت را روی نمودار بکش</span></div>${idxStats(P)}`:`<div class="warn">${IX.r==="1d"&&IX.k!=="total"?"نمودار درون‌روز فقط برای شاخص کل موجود است.":"داده این بازه هنوز نیامده."}</div>`)+
  `<small class="mut">منبع: tsetmc.com · ${H.asOf?"بروزرسانی "+new Date(H.asOf).toLocaleString("fa-IR",{timeZone:"Asia/Tehran",hour:"2-digit",minute:"2-digit",day:"numeric",month:"short"}):""}</small>`);}
function bindIdx(){$$("[data-ixk]").forEach(b=>b.onclick=()=>{IX.k=b.dataset.ixk;S._keep=true;render();});$$("[data-ixr]").forEach(b=>b.onclick=()=>{IX.r=b.dataset.ixr;S._keep=true;render();});
 const cv=$("#cvIdx");if(!cv)return;const P=idxPts();drawIdx(cv,P);const mv=e=>{const r=cv.getBoundingClientRect(),p=(e.touches?e.touches[0]:e).clientX-r.left;const {R,n}=cv._X;cv._hover=Math.max(0,Math.min(n-1,Math.round(p/(r.width-R)*(n-1))));drawIdx(cv,P);};
 cv.addEventListener("pointermove",mv);cv.addEventListener("touchmove",e=>{mv(e);},{passive:true});cv.addEventListener("pointerleave",()=>{cv._hover=null;drawIdx(cv,P);});}
const _Rtse=R.tse;R.tse=()=>idxCard()+_Rtse();
const _Rdash=R.dash;R.dash=()=>{let h=_Rdash();const H=window.TSEH||{};const sp=k=>spark((H[k]||[]).slice(-30).map(x=>x[1]),90,24);
 return h.replace(/(<span>(شاخص کل|هم‌وزن|فرابورس)<\/span><b>[^<]*<\/b><span class="[^"]*">[^<]*<\/span>)/g,(m,a,b)=>a+sp({"شاخص کل":"total","هم‌وزن":"eq","فرابورس":"fara"}[b]));};

/* ---- In-page AI analyst (open models, multi-provider fallback) ---- */
const AIP={pollinations:{n:"Pollinations · رایگان و بدون کلید",url:"https://text.pollinations.ai/openai",model:"openai",key:false},
 openrouter:{n:"OpenRouter (کلید رایگان)",url:"https://openrouter.ai/api/v1/chat/completions",model:"",key:true},
 groq:{n:"Groq (کلید رایگان)",url:"https://api.groq.com/openai/v1/chat/completions",model:"llama-3.3-70b-versatile",key:true},
 ollama:{n:"Ollama روی کامپیوتر خودت",url:"http://localhost:11434/v1/chat/completions",model:"llama3.1",key:false},
 custom:{n:"سفارشی (سازگار با OpenAI)",url:"",model:"",key:true}};
const AI={prov:"pollinations",url:"",model:"",key:"",msgs:[],busy:false,src:""};
function aiCtx(){const t=k=>S.tk[k]||{},f=BAKED.fx,b=BAKED,lines=[];
 lines.push(`زمان: ${new Date().toLocaleString("fa-IR",{timeZone:"Asia/Tehran"})} تهران`);
 ["BTCUSDT","ETHUSDT","SOLUSDT","BNBUSDT","XRPUSDT"].forEach(s=>{const k=t(s);if(k.c)lines.push(`${s.replace("USDT","")}: ${k.c} دلار، ۲۴س ${k.ch!=null?k.ch.toFixed(2):"?"}٪، سقف ${k.h} کف ${k.l}`);});
 if(S.fng)lines.push(`ترس و طمع کریپتو: ${S.fng.value} (${S.fng.value_classification})`);
 if(S.global&&S.global.market_cap_percentage)lines.push(`دامیننس BTC: ${(+S.global.market_cap_percentage.btc).toFixed(1)}٪`);
 if(S.okx&&S.okx.BTC)lines.push(`فاندینگ BTC: ${S.okx.BTC.fr.toFixed(4)}٪`);
 if(!(S.tk.BTCUSDT&&S.tk.BTCUSDT.c))lines.push("کریپتو: داده موجود نیست");else lines.push(`(قیمت‌های کریپتو از ${S.src.ws||S.src.price||"منبع زنده"}، ساعت ${daT(S.last.bin)} تهران)`);if(S.xau)lines.push(`انس طلا: ${S.xau.toFixed(1)} دلار (${S.src.gold||""}${S.xauProxy?"، پروکسی توکن طلا":""}، ساعت ${daT((S.okAt||{}).gold)} تهران)`);else lines.push("انس طلا: داده موجود نیست");{const U=window.USDAVG;lines.push(`تتر (رمزارز، جدا از دلار): ${Math.round(usdT())} تومان؛ دلار آزاد (اسکناس): ${U&&U.value?U.value+" تومان، "+(U.manual?"ورودی دستی کاربر":U.live?"میانگین منابع زنده":"ذخیره‌شده"):f.usd+" تومان (ذخیره‌شده "+b.asOf+")"}`);}
 const g=g18In(),ci=coinIn();if(g)lines.push(`ارزش ذاتی طلای ۱۸: ${Math.round(g)} ت/گرم، سکه امامی بازار ${f.emami} ت، حباب سکه ${bub(f.emami,ci).toFixed(1)}٪`);
 lines.push(`بورس تهران (${b.asOf}): شاخص کل ${b.tse.total[0]} (${b.tse.total[2]}٪)، هم‌وزن ${b.tse.eq[2]}٪، فرابورس ${b.tse.fara[2]}٪، ارزش معاملات ${b.tse.valueHemat} همت`);
 const H=window.TSEH||{};if(H.total&&H.total.length>60){const a=H.total.map(x=>x[1]),l=a[a.length-1];lines.push(`شاخص کل: تغییر ۱ ماه ${((l/a[a.length-22]-1)*100).toFixed(1)}٪، ۳ ماه ${((l/a[a.length-66]-1)*100).toFixed(1)}٪`);}
 lines.push("سهم‌های منتخب غربالگر: "+b.picks.map(p=>`${p.s} ${p.p} ریال (${p.ch}٪، P/E ${p.pe} در برابر صنعت ${p.spe}، ورود پول حقیقی ${p.inf} میلیارد)`).join("؛ "));
 try{lines.push(`بورس کالا: شمش ${b.ime.billet}، میلگرد ${b.ime.rebar} ت/کیلو؛ سیمان: عرضه ${b.cement.offer} تقاضا ${b.cement.demand}`);}catch(e){}
 if(S.tab==="trade"&&typeof T!=="undefined"&&T.last&&T.last.r){const r=T.last.r;lines.push(`سیگنال موتور تکنیکال ${T.sym} ${T.tf}: ${r.side} امتیاز ${r.score}`);}
 return lines.join("\n");}
const AISYS="تو «تحلیلگر بازار رومون» هستی؛ یک تحلیلگر حرفه‌ای کریپتو (اسپات و فیوچرز)، بورس تهران، بورس کالا (سیمان، گواهی سکه) و طلا. همیشه فارسی، کوتاه و دقیق جواب بده. فقط از داده‌های زنده‌ای که می‌دهم استفاده کن و عدد نساز؛ اگر داده نداری بگو. ساختار: جمع‌بندی یک‌خطی، سپس نکات با عدد (سطح ورود، حد ضرر، تارگت، درصد سرمایه)، سپس ریسک اصلی. آخر بنویس: این توصیه سرمایه‌گذاری نیست.";
async function aiPost(url,model,key,msgs){const c=new AbortController(),tm=setTimeout(()=>c.abort(),45000);try{const h={"Content-Type":"application/json"};if(key)h.Authorization="Bearer "+key;
 const r=await fetch(url,{method:"POST",headers:h,body:JSON.stringify({model,messages:msgs,temperature:.4}),signal:c.signal});if(!r.ok)throw new Error("HTTP "+r.status);const d=await r.json();const t=d.choices&&d.choices[0]&&d.choices[0].message&&d.choices[0].message.content;if(!t)throw new Error("پاسخ خالی");return t;}finally{clearTimeout(tm);}}
function aiOffline(q){const m=mood(),b=S.tk.BTCUSDT||{},f=+((S.fng||{}).value||50),B=BAKED,best=B.picks[0];const tl=[];
 tl.push(`**جمع‌بندی:** ${m.txt}`);
 tl.push(`- کریپتو: ${f<25?"ترس شدید؛ فقط خرید پله‌ای BTC/ETH، لوریج پایین.":f>75?"طمع شدید؛ سود بگیر و حد ضرر را نزدیک کن.":"بازار متعادل؛ طبق سیگنال تکنیکال و با حد ضرر معامله کن."} بیت‌کوین ${b.c?nf(b.c,0):"—"} (${b.ch!=null?pct(b.ch):"—"}).`);
 tl.push(`- طلا: انس ${S.xau?"$"+nf(S.xau,0):"—"}، حباب سکه ${nf(bub(B.fx.emami,coinIn()),1)}٪ ${bub(B.fx.emami,coinIn())>8?"(حباب بالا؛ سکه نخر، گواهی یا آبشده بهتر است)":"(حباب معقول)"}.`);
 tl.push(`- بورس تهران: شاخص کل ${pct(B.tse.total[2])}، هم‌وزن ${pct(B.tse.eq[2])}. صدرنشین غربالگر: ${best.s} (${nf(best.p,0)} ریال، P/E ${fa(best.pe)}).`);
 tl.push(`- دلار: تتر ${nf(usdT(),0)} تومان.`);tl.push("_تحلیل آفلاین با قواعد جعبه ابزار؛ این توصیه سرمایه‌گذاری نیست._");return tl.join("\n");}
async function aiRun(q){const cfg=AIP[AI.prov];const sys={role:"system",content:AISYS+"\n\nداده‌های زنده:\n"+aiCtx()};const hist=AI.msgs.filter(m=>m.role!=="note").slice(-6).map(m=>({role:m.role,content:m.content}));const msgs=[sys,...hist,{role:"user",content:q}];
 const chain=[];if(AI.prov!=="pollinations"){const url=AI.url||cfg.url,model=AI.model||cfg.model;if(url&&model)chain.push([cfg.n,()=>aiPost(url,model,AI.key,msgs)]);}
 chain.push(["Pollinations",()=>aiPost("https://text.pollinations.ai/openai","openai",null,msgs)]);
 chain.push(["Pollinations (GET)",async()=>{const c=new AbortController(),tm=setTimeout(()=>c.abort(),45000);try{const r=await fetch("https://text.pollinations.ai/"+encodeURIComponent(q+"\n\n"+aiCtx().slice(0,1500))+"?model=openai&system="+encodeURIComponent(AISYS),{signal:c.signal});if(!r.ok)throw new Error(r.status);const t=await r.text();if(!t.trim())throw new Error("خالی");return t;}finally{clearTimeout(tm);}}]);
 const errs=[];for(const [n,fn] of chain){try{const t=await fn();AI.src=n;return t;}catch(e){errs.push(n+": "+(e.name==="AbortError"?"زمان تمام شد":e.message));}}
 AI.src="آفلاین";AI.err=errs.join(" · ");return aiOffline(q);}
function mdLite(t){return String(t).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/(^|\n)_(.+?)_(?=\n|$)/g,"$1<i>$2</i>").replace(/(^|\n)#{1,4}\s*(.+)/g,"$1<b>$2</b>").replace(/(^|\n)\s*[-•*]\s+/g,"$1• ").replace(/\n/g,"<br>");}
function aiSheet(){let s=$("#aiSheet");if(s)return s;s=el(`<div id="aiSheet"><div class="in"><div class="aih"><b>✦ تحلیلگر هوش مصنوعی</b><span id="aiSrc" class="bdg baked"></span><button class="x" id="aiClose">✕</button></div><div id="aiLog"></div><div class="aibar"><textarea id="aiQ" rows="2" placeholder="سوالت را بنویس… (مثلاً: سیگنال ETH برای ۱۵ دقیقه)"></textarea><button id="aiGo">ارسال</button></div><div class="acts"><button class="ghost" id="aiCopy">کپی پاسخ</button><button class="ghost" id="aiNew">گفتگوی جدید</button></div></div></div>`);document.body.appendChild(s);
 $("#aiClose").onclick=()=>s.classList.remove("on");s.onclick=e=>{if(e.target===s)s.classList.remove("on");};
 $("#aiGo").onclick=()=>{const q=$("#aiQ").value.trim();if(q){$("#aiQ").value="";aiAsk(q);}};
 $("#aiQ").onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();$("#aiGo").click();}};
 $("#aiCopy").onclick=()=>{const a=[...AI.msgs].reverse().find(m=>m.role==="assistant");if(a&&navigator.clipboard)navigator.clipboard.writeText(a.content).then(()=>toast("کپی شد"),()=>toast("کپی ممکن نشد"));};
 $("#aiNew").onclick=()=>{AI.msgs=[];aiDraw();};return s;}
function aiDraw(){const L=$("#aiLog");if(!L)return;L.innerHTML=AI.msgs.length?AI.msgs.map(m=>`<div class="aim ${m.role}">${m.role==="user"?mdLite(m.content):mdLite(m.content)}</div>`).join("")+(AI.busy?`<div class="aim assistant typing"><i></i><i></i><i></i></div>`:""):`<div class="mut">هر سوالی درباره کریپتو، بورس، طلا، سیمان یا مدیریت سرمایه بپرس. داده‌های زنده همین صفحه خودکار به مدل داده می‌شود.</div>`;
 $("#aiSrc").textContent=AI.src?("منبع: "+AI.src):AIP[AI.prov].n;L.scrollTop=L.scrollHeight;}
async function aiAsk(q){const s=aiSheet();s.classList.add("on");q=String(q).replace(/^مشاور بازار:\s*/,"");if(AI.busy)return;AI.msgs.push({role:"user",content:q});AI.busy=true;aiDraw();
 const a=await aiRun(q);AI.busy=false;AI.msgs.push({role:"assistant",content:a});aiDraw();if(AI.src==="آفلاین")toast("سرویس‌های هوش مصنوعی جواب ندادند؛ تحلیل آفلاین نمایش داده شد");}
window.aiAsk=aiAsk;window.AI=AI;
function aiSettings(){return card("تنظیمات هوش مصنوعی",`<div class="form col"><label>سرویس<select id="aiProv">${Object.entries(AIP).map(([k,v])=>`<option value="${k}" ${AI.prov===k?"selected":""}>${v.n}</option>`).join("")}</select></label>
 ${AI.prov==="pollinations"?"":`<label>آدرس API<input id="aiUrl" value="${AI.url||AIP[AI.prov].url}" dir="ltr"></label><label>نام مدل<input id="aiModel" value="${AI.model||AIP[AI.prov].model}" placeholder="نام مدل را از سایت سرویس کپی کن" dir="ltr"></label>${AIP[AI.prov].key||AI.prov==="custom"?`<label>کلید API (فقط در همین صفحه نگه داشته می‌شود)<input id="aiKey" type="password" value="${AI.key}" dir="ltr"></label>`:""}`}
 <button id="aiSave">ذخیره و تست</button></div><div id="aiTest"></div><small class="mut">پیش‌فرض Pollinations است (پروژه متن‌باز، بدون کلید). اگر جواب نداد، خودکار سراغ مسیر بعدی و در آخر تحلیل آفلاین می‌رود. برای Ollama روی ویندوز قبل از اجرا OLLAMA_ORIGINS=* را تنظیم کن. با بستن صفحه کلید پاک می‌شود.</small>`);}
const _Rmacro=R.macro;R.macro=()=>_Rmacro()+aiSettings();
/* ---- rebinding + motion ---- */
const _bindView=bindView;bindView=function(t){_bindView(t);
 $$("[data-ask]").forEach(b=>b.onclick=()=>aiAsk(b.dataset.ask));
 if($("#advGo"))$("#advGo").onclick=()=>{const q=$("#advQ").value.trim();if(q)aiAsk(q);};
 
 if(t==="tse")bindIdx();
 if(t==="macro"&&$("#aiProv")){$("#aiProv").onchange=()=>{AI.prov=$("#aiProv").value;AI.url="";AI.model="";render();};
  $("#aiSave").onclick=async()=>{AI.url=$("#aiUrl")?$("#aiUrl").value.trim():"";AI.model=$("#aiModel")?$("#aiModel").value.trim():"";AI.key=$("#aiKey")?$("#aiKey").value.trim():"";out("aiTest","در حال تست…");
   const cfg=AIP[AI.prov];try{const t=await aiPost(AI.url||cfg.url,AI.model||cfg.model,AI.key,[{role:"user",content:"فقط بنویس: وصل شد"}]);out("aiTest",`<span class="up">✓ وصل شد</span> <small>${mdLite(t).slice(0,80)}</small>`);}catch(e){out("aiTest",`<span class="dn">✕ وصل نشد: ${e.message}</span> <small>در صورت خطا، Pollinations و تحلیل آفلاین جایگزین می‌شوند.</small>`);}};}};
const _render=render;render=function(){const anim=!S._keep;_render();const v=$("#view");if(anim&&v){v.classList.remove("enter");void v.offsetWidth;v.classList.add("enter");}};
const _ticker=ticker;S._tp=S._tp||{};ticker=function(){_ticker();$$("#ticker .ti").forEach((e,i)=>{const b=e.querySelector("b");if(!b)return;const v=b.textContent;const k=(e.querySelector("small")||{}).textContent;const p=S._tp[k];if(p&&p!==v){const up=parseFloat(String(v).replace(/[^\d.۰-۹٫]/g,"").replace(/[۰-۹]/g,d=>"۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace("٫","."))>=parseFloat(String(p).replace(/[^\d.۰-۹٫]/g,"").replace(/[۰-۹]/g,d=>"۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace("٫","."));b.classList.remove("fu","fd");void b.offsetWidth;b.classList.add(up?"fu":"fd");}S._tp[k]=v;});};
(function(){const f=el(`<button id="aiFab" aria-label="هوش مصنوعی">✦</button>`);document.body.appendChild(f);f.onclick=()=>{aiSheet().classList.add("on");aiDraw();setTimeout(()=>$("#aiQ")&&$("#aiQ").focus(),200);};
 window.addEventListener("resize",()=>{if(S.tab==="tse"){const cv=$("#cvIdx");if(cv)drawIdx(cv,idxPts());}});})();

const escH=x=>String(x==null?"":x).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
/* ---- Top pick per section + 3d / 1w / 1m / 1y horizons ---- */
const HZ=[[3,"۳ روزه",10],[7,"۱ هفته",20],[30,"۱ ماهه",50],[365,"۱ ساله",200]];
function horizons(cl,price){price=price||cl[cl.length-1];const lr=cl.slice(1).map((v,i)=>Math.log(v/cl[i]));const vv=lr.slice(-60),m=vv.reduce((a,b)=>a+b,0)/vv.length;const vol=Math.sqrt(vv.reduce((a,b)=>a+(b-m)**2,0)/Math.max(1,vv.length-1))||0.01;
 const r=I.rsi(cl,14),rs=r[r.length-1];
 return HZ.map(([d,n,L])=>{if(cl.length<Math.min(L,cl.length>=30?L:30)+2&&d>=365)return {d,n,na:1};const LL=Math.min(L,cl.length-2);const mu=lr.slice(-LL).reduce((a,b)=>a+b,0)/LL*({3:.5,7:.5,30:.4,365:.25}[d]);
  let drift=mu*d;if(d<=7&&rs>72)drift-=vol*0.6;if(d<=7&&rs<28)drift+=vol*0.6;const sd=vol*Math.sqrt(d);const z=drift/sd;
  const c=price*Math.exp(drift);return {d,n,z,out:z>0.25?"up":z<-0.25?"dn":"flat",lo:c*Math.exp(-sd),hi:c*Math.exp(sd),tg:c,conf:Math.round(Math.min(75,50+Math.abs(z)*30)),few:cl.length<L};});}
function hzTable(h,dec){const ol={up:["صعودی","up"],dn:["نزولی","dn"],flat:["خنثی",""]};return `<div class="hz">${h.map(x=>x.na?`<div><small>${x.n}</small><b>—</b><span class="mut">داده کافی نیست</span></div>`:`<div><small>${x.n}</small><b class="${ol[x.out][1]}">${ol[x.out][0]}</b><span>بازه: ${nf(x.lo,dec)} تا ${nf(x.hi,dec)}</span><span>هدف: <b>${nf(x.tg,dec)}</b></span><span class="mut" title="z = بازده مورد انتظار ÷ انحراف معیار در این افق؛ احتمال یا درصد موفقیت نیست">شدت روند z: ${nf(x.z,2)}${x.few?" · داده محدود":""}</span></div>`).join("")}</div>`;}
function hzScore(h){const w={3:.15,7:.3,30:.35,365:.2};return h.reduce((a,x)=>a+(x.na?0:x.z*w[x.d]),0);}
const TPC={t:0,busy:false,crypto:null,gold:null};
async function tpLoad(){if(TPC.busy||Date.now()-TPC.t<300000)return;TPC.busy=true;try{
 const radar=(BAKED.radar||[]).map(x=>(Array.isArray(x)?x[0]:(x.s||x.symbol||x)).toString().toUpperCase().replace(/USDT$/,"")+"USDT").filter(s=>/^[A-Z0-9]+USDT$/.test(s));
 const syms=[...new Set(["BTCUSDT","ETHUSDT","SOLUSDT","BNBUSDT","XRPUSDT","ADAUSDT","TONUSDT",...radar])];
 const res=await Promise.all(syms.map(s=>klines(s,"1d",400).then(k=>({s,k})).catch(()=>null)));
 TPC.crypto=res.filter(x=>x&&x.k.length>60).map(({s,k})=>{const cl=k.map(c=>c.c),h=horizons(cl,S.px[s]||cl[cl.length-1]);const r=I.rsi(cl,14);const c30=(cl[cl.length-1]/cl[cl.length-31]-1);return {s,h,sc:hzScore(h)+Math.max(-1,Math.min(1,c30*2))-(r[r.length-1]>75?0.4:0),p:S.px[s]||cl[cl.length-1],rsi:r[r.length-1],ch30:(cl[cl.length-1]/cl[cl.length-31]-1)*100};}).sort((a,b)=>b.sc-a.sc);
 const g=await klines("PAXGUSDT","1d",400).catch(()=>null);if(g&&g.length>60){const cl=g.map(c=>c.c);TPC.gold={h:horizons(cl,S.xau||cl[cl.length-1]),cl};}
 TPC.t=Date.now();}finally{TPC.busy=false;}const c=$("#view .card.tp");if(c&&["trade","hold","gold","ime","macro","risk"].includes(S.tab)){const h=tpCard(S.tab),n=h?el(h):null;if(n&&n.nodeType===1){c.replaceWith(n);$$("[data-ask]",n).forEach(b=>{b.onclick=()=>aiAsk(b.dataset.ask);});}else c.remove();}}
function tsePxLine(p){let live=null;try{const q=window.RMarket&&RMarket.quoteNow(p.s);if(q&&q.live&&q.price)live=q;}catch(e){}
 const base=`<div class="pxkind"><span>قیمت پایانی ذخیره‌شده: <b>${nf(p.p,0)} ریال</b></span> <span class="bdg baked">ذخیره‌شده · ${BAKED.asOf} · TSETMC</span></div>`;
 return base+(live?`<div class="pxkind"><span>آخرین معامله: <b>${nf(live.price,0)} ریال</b></span> <span class="bdg live">زنده · ${new Date(live.at).toLocaleTimeString("fa-IR",{hour:"2-digit",minute:"2-digit",timeZone:"Asia/Tehran"})} · TSETMC</span></div><small class="mut">افق‌ها و ارزش منصفانه با قیمت پایانی ذخیره‌شده محاسبه شده‌اند، نه آخرین معامله.</small>`:"");}
function tseTop(){const P=BAKED.picks.map(p=>{const h=horizons(p.cl,p.p);const fair=p.pe&&p.spe?p.p/p.pe*Math.min(p.spe,p.pe*1.6):null;const up=fair?(fair/p.p-1)*100:null;
  h[3]=fair?{d:365,n:"۱ ساله",z:up>15?1:up<-10?-1:0,out:up>15?"up":up<-10?"dn":"flat",lo:Math.min(p.p,fair)*0.9,hi:Math.max(p.p,fair)*1.05,tg:fair,conf:Math.round(Math.min(70,45+Math.abs(up)/4)),few:1}:{d:365,n:"۱ ساله",na:1};
  return {p,h,sc:hzScore(h)+(up||0)/100+p.inf/200,up};}).sort((a,b)=>b.sc-a.sc);return P;}
function tpCard(sec){const fmt=(x,d)=>x;let title="",body="",why="",pxl="";
 if(sec==="trade"||sec==="hold"){const C=TPC.crypto;if(!C){tpLoad();return card("رتبهٔ اول مدل روند","در حال محاسبه از کندل‌های روزانه…","tp");}
  const L=sec==="hold"?C.filter(x=>["BTCUSDT","ETHUSDT","SOLUSDT","BNBUSDT","XRPUSDT","ADAUSDT","TONUSDT"].includes(x.s)):C;const b=L[0];if(!b)return "";
  title=`${b.s.replace("USDT","")} · $${nf(b.p)}`;pxl=`<div class="pxkind mut">قیمت دلاری ${S.px[b.s]?"زنده از جریان قیمت کریپتو":"پایانی آخرین کندل روزانه"} · افق‌ها از کندل‌های روزانه</div>`;why=`بالاترین امتیاز روند چندافقی بین ${fa(L.length)} ${sec==="hold"?"ارز بزرگ":"ارز (بزرگ‌ها و رادار)"}؛ RSI ${nf(b.rsi,0)}، بازده ۳۰ روز ${pct(b.ch30)}. رتبه بعدی: ${L.slice(1,3).map(x=>x.s.replace("USDT","")).join("، ")}.`;body=(b.rsi>72?`<div class="warn">RSI بالای ۷۰ (اشباع خرید)؛ برای ورود منتظر پولبک به محدوده پایین بازه ۳ روزه بمان.</div>`:"")+(b.sc<0?`<div class="warn">فعلاً هیچ‌کدام امتیاز روند مثبت ندارند؛ این فقط کم‌منفی‌ترین امتیاز است، نه کم‌ریسک‌ترین گزینه.</div>`:"")+hzTable(b.h,b.p<1?4:b.p<100?2:0);}
 else if(sec==="gold"||sec==="ime"){const G=TPC.gold;if(!G){tpLoad();return card("رتبهٔ اول مدل روند","در حال محاسبه…","tp");}
  const f=BAKED.fx,cb=bub(f.emami,coinIn());if(sec==="gold"){const g18=g18In();title=cb>8?"طلای آب‌شده / ۱۸ عیار (به‌جای سکه)":"سکه امامی";why=`حباب سکه ${nf(cb,1)}٪؛ ${cb>8?"حباب بالاست، طلای ۱۸ عیار با ارزش ذاتی "+nf(g18,0)+" ت/گرم منطقی‌تر است.":"حباب سکه زیر ۸٪ است."} افق‌ها بر اساس انس جهانی (دلار):`;}
  else{const ratio=BAKED.cement.demand/BAKED.cement.offer;title=cb>8?"گواهی سپرده شمش طلا":"گواهی سپرده سکه";why=`حباب سکه ${nf(cb,1)}٪ → ${cb>8?"گواهی شمش (بدون حباب سکه)":"گواهی سکه"}. سیمان: تقاضا ${fa(ratio.toFixed(2))}× عرضه، ${ratio>1.2?"بازار فروشنده؛ سهم‌های سیمانی با فروش ماهانه رو به رشد در اولویت‌اند.":"فشار تقاضا معمولی است."} افق‌ها بر اساس انس:`;}
  body=hzTable(G.h,0);}
 else if(sec==="tse"){const T0=tseTop()[0];title=`${T0.p.s}`;pxl=tsePxLine(T0.p);why=`${T0.p.n}؛ P/E ${fa(T0.p.pe)} در برابر صنعت ${fa(T0.p.spe)}${T0.up!=null?`، ارزش منصفانه با P/E صنعت حدود ${nf(T0.h[3].tg,0)} (${pct(T0.up)})`:""}، ورود پول حقیقی ${fa(T0.p.inf)} میلیارد. افق ۱ ساله از ارزش‌گذاری P/E، بقیه از روند ۳۰ روزه:`;body=hzTable(T0.h,0);}
 else if(sec==="macro"||sec==="risk"){const C=TPC.crypto,G=TPC.gold;if(!C||!G){tpLoad();return card("رتبهٔ اول مدل روند","در حال محاسبه…","tp");}
  const T0=tseTop()[0];const H=window.TSEH||{};const ti=H.total&&H.total.length>60?horizons(H.total.map(x=>x[1])):null;
  const m=[["بورس تهران",ti?hzScore(ti):T0.sc],["طلا",hzScore(G.h)],["کریپتو",hzScore((C.find(x=>x.s==="BTCUSDT")||C[0]).h)]].sort((a,b)=>b[1]-a[1]);
  if(sec==="macro"){title=`بالاترین امتیاز روند: ${m[0][0]}`;why=`رتبه بازارها بر اساس روند چندافقی: ${m.map((x,i)=>`${fa(i+1)}. ${x[0]} (${nf(x[1],2)})`).join("، ")}. افق‌های شاخص کل:`;body=ti?hzTable(ti,0):"";}
  else{const pos=m.map(x=>[x[0],Math.max(0.35,x[1]+0.8)]);const s=pos.reduce((a,x)=>a+x[1],0);title="تقسیم نمونهٔ مدل (آموزشی)";why="سهم هر بازار متناسب با امتیاز روند همان بازار، با ۱۵٪ نقد ثابت؛ فرمول ساده است و ریسک شخصی شما را در نظر نمی‌گیرد:";body=`<div class="hz">${pos.map(x=>`<div><small>${x[0]}</small><b>${fa(Math.round(x[1]/s*85))}٪</b></div>`).join("")}<div><small>نقد</small><b>۱۵٪</b></div></div>`;}}
 else return "";
 return card("رتبهٔ اول مدل روند",`<div class="tph"><b class="big">${title}</b></div>${pxl}<p class="tpw">${why}</p>${body}<details class="tpdef"><summary>این رتبه چطور محاسبه می‌شود؟</summary><p>امتیاز = جمع وزنی شدت روند (z) در افق‌های ۳ روز، ۱ هفته، ۱ ماه و ۱ سال از بازده لگاریتمی روزانه؛ z بازده مورد انتظار تقسیم بر انحراف معیار همان افق است. «هدف» و «بازه» میانه و ±۱ انحراف معیار همین مدل‌اند. این عدد احتمال سود یا درصد موفقیت نیست و روی داده‌های گذشته اعتبارسنجی نشده است.</p></details><small class="mut">مدل آماری روند و نوسان، نه پیش‌بینی قطعی؛ توصیه سرمایه‌گذاری نیست.</small>${sec==="macro"||sec==="risk"?"":askBtn("برای «"+title+"» تحلیل ۳ روزه، ۱ هفته، ۱ ماهه و ۱ ساله با سطوح ورود و حد ضرر بده","تحلیل عمیق‌تر")}`,"tp");}
["trade","hold","tse","ime","gold","risk","macro"].forEach(k=>{const o=R[k];R[k]=()=>tpCard(k)+o();});
setInterval(()=>{if(Date.now()-TPC.t>300000)tpLoad();},60000);

/* ---- v3: fixed gauges ---- */
const FNGFA={"Extreme Fear":"ترس شدید","Fear":"ترس","Neutral":"خنثی","Greed":"طمع","Extreme Greed":"طمع شدید"};
gauge=function(v,max=100,label="",disp){const t=Math.min(Math.max(v/max,0),1),R=54,cx=70,cy=72;const pt=u=>[cx-R*Math.cos(Math.PI*u),cy-R*Math.sin(Math.PI*u)];const [x,y]=pt(t);
 const c=t<.25?"var(--dn)":t<.45?"var(--warn)":t<.55?"var(--mut)":"var(--up)";const [nx,ny]=[cx-(R-14)*Math.cos(Math.PI*t),cy-(R-14)*Math.sin(Math.PI*t)];
 const ticks=[0,.25,.5,.75,1].map(u=>{const a=pt(u),b=[cx-(R+8)*Math.cos(Math.PI*u),cy-(R+8)*Math.sin(Math.PI*u)];return `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" stroke="var(--mut)" stroke-width="1"/>`;}).join("");
 return `<div class="gauge"><svg width="140" height="84" viewBox="0 0 140 84"><path d="M16 72 A54 54 0 0 1 124 72" stroke="var(--line)" stroke-width="11" fill="none" stroke-linecap="round"/>${t>0.005?`<path d="M16 72 A54 54 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}" stroke="${c}" stroke-width="11" fill="none" stroke-linecap="round"/>`:""}${ticks}<line x1="${cx}" y1="${cy}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="4" fill="currentColor"/></svg><b class="gv" style="color:${c}">${disp!=null?disp:fa(Math.round(v))}</b><small>${label}</small></div>`;};
(()=>{const o=R.dash;R.dash=()=>{let h=o();if(S.fng){const v=+S.fng.value,cl=FNGFA[S.fng.value_classification]||S.fng.value_classification;const re=/<section class="card c"><h3>ترس و طمع<\/h3>[\s\S]*?<\/section>/;
  const H=S.fngHist||[];const y=H.length>1?H[H.length-2]:null,w=H.length>7?H[H.length-8]:null,m=H.length?H[0]:null;
  h=h.replace(re,card("ترس و طمع",gauge(v,100,cl)+`<div class="fngh"><span>دیروز <b>${y!=null?fa(y):"—"}</b></span><span>هفته قبل <b>${w!=null?fa(w):"—"}</b></span><span>۳۰ روز قبل <b>${m!=null?fa(m):"—"}</b></span></div>`+spark(H,180,34)+`<small class="mut">۰ ترس شدید · ۵۰ خنثی · ۱۰۰ طمع شدید</small>`,"c"));}return h;};})();
(()=>{const o=R.ime;R.ime=()=>{let h=o();const c=BAKED.cement;const g=(r,l)=>gauge(Math.min(r,2),2,l,fa(r.toFixed(2))+"×");
  h=h.replace(/<section class="card c"><h3>تقاضا به عرضه[^<]*<\/h3>[\s\S]*?<\/section>/,card("تقاضا به عرضه (هفته تا ۸ آذر)",g(c.demand/c.offer,`تقاضا ${fa(c.demand)} · عرضه ${fa(c.offer)} میلیون تن`)+`<small class="mut">بالای ۱× یعنی تقاضا بیشتر از عرضه</small>`,"c"));
  h=h.replace(/gauge-poz-placeholder/,"");return h;};})();

/* ---- v3: no-jump live updates (patch DOM instead of re-rendering) ---- */
function morph(a,b){if(a.nodeType!==b.nodeType||a.nodeName!==b.nodeName)return false;
 if(a.nodeType===3){if(a.nodeValue!==b.nodeValue)a.nodeValue=b.nodeValue;return true;}
 if(a.nodeType!==1)return true;if(a.nodeName==="CANVAS")return true;if(a.hasAttribute("data-keep")||a.hasAttribute("data-hook"))return true;if(a.id&&/(Out|Test|List)$/.test(a.id)&&!b.childNodes.length)return true;/* imperatively-filled result boxes keep their content */
 const isIn=/^(INPUT|SELECT|TEXTAREA)$/.test(a.nodeName);
 for(const at of [...b.attributes]){if(isIn&&at.name==="value")continue;if(a.getAttribute(at.name)!==at.value)a.setAttribute(at.name,at.value);}
 for(const at of [...a.attributes]){if(!b.hasAttribute(at.name)&&!(a.nodeName==="SECTION"&&at.name==="style"))a.removeAttribute(at.name);}
 if(isIn&&a.nodeName!=="SELECT")return true;
 const ac=[...a.childNodes],bc=[...b.childNodes];let ok=true;
 if(ac.length!==bc.length){a.replaceChildren(...bc);return "rep";}
 for(let i=0;i<ac.length;i++){const r=morph(ac[i],bc[i]);if(r===false){a.replaceChild(bc[i],ac[i]);ok="rep";}else if(r==="rep")ok="rep";}
 return ok;}
function patchView(){const t=S.tab||"dash",v=$("#view");if(!v)return;const tmp=document.createElement("div");tmp.innerHTML=R[t]();
 /* elements added by ROMON_HOOKS modules carry data-hook and are left alone by live patching */
 const ac=[...v.children].filter(e=>!e.hasAttribute("data-hook")),bc=[...tmp.children];let rep=false,full=false;
 if(ac.length!==bc.length){ac.forEach(e=>e.remove());const first=v.firstChild;bc.forEach(e=>v.insertBefore(e,first));rep=full=true;}else for(let i=0;i<ac.length;i++){if(ac[i].outerHTML===bc[i].outerHTML)continue;const r=morph(ac[i],bc[i]);if(r===false){v.replaceChild(bc[i],ac[i]);rep=true;}else if(r==="rep")rep=true;}
 if(rep){bindView(t);if(typeof aiRebind==="function")aiRebind();if(typeof romonHooks==="function")romonHooks(t,v);}}
softUpdate=function(){ticker();const t=S.tab;if(t==="trade"){if($("#scanAt"))$("#scanAt").textContent=T.scanAt?ago(T.scanAt):"";return;}
 if(t==="gold"&&$("#cvTick")){patchView();if(Date.now()-(S._dtk||0)>=5000){S._dtk=Date.now();drawTick();}return;}
 if(["dash","hold","macro","tse","ime","risk"].includes(t)){const ae=document.activeElement;if(ae&&/^(INPUT|SELECT|TEXTAREA)$/.test(ae.nodeName)&&$("#view").contains(ae))return;patchView();}};

/* ===== v4: IME deposit certificates tab ===== */
const BCERT={asOf:"۹ دی ۱۴۰۵، ۱۷:۵۹",asOfKind:"آخرین معامله",src:"چشم‌بورس",value:"۳٫۲ همت",realIn:"+۸۲٫۱ میلیارد تومان",list:[
 {k:"gold",id:"27501",s:"GoldBar",n:"شمش طلا",u:"۰٫۱ گرم",pc:3342000,up:33420000,ul:"هر گرم",kind:"last",last:3342000,ch:-0.28,c30:-1.91,val:"۲٫۱ همت",inv:332863097,invCh:311407,grp:"m"},
 {k:"silver",id:"35945",s:"SilverBar",n:"شمش نقره",u:"۱ گرم",pc:410794,up:410794,ul:"هر گرم",kind:"last",last:410794,ch:1.18,c30:-6.19,val:"۷۶۶ میلیارد",inv:169490174,invCh:808650,grp:"m"},
 {k:"coin",id:"32300",s:"GoldCoin",n:"سکه طلا",u:"۱/۱۰۰۰ سکه (از ۱۴ آذر ÷۱۰۰۰)",pc:252700,up:252700,ul:"هر گواهی",kind:"last",last:252700,ch:0.0,c30:-2.43,val:"۲۳۵ میلیارد",inv:479082000,invCh:159000,grp:"m"},
 {k:"copper",id:"44055",s:"CopperCthd",n:"مس کاتد",u:"۱ کیلوگرم",pc:2840000,up:2840000,ul:"هر کیلو",kind:"last",last:2840000,ch:0.06,c30:-5.96,val:"۵۷٫۴ میلیارد",inv:5981107,invCh:-212,grp:"b"},
 {k:"bitumen",id:"44056",s:"Bitumen",n:"قیر",u:"۱ کیلوگرم",pc:90465,up:90465,ul:"هر کیلو",kind:"last",last:90465,ch:-3.4,c30:-19.8,val:"۹٫۵ میلیارد",inv:24000000,invCh:10000000,grp:"i"},
 {k:"rebar",id:"44059",s:"SteelRebar",n:"میلگرد",u:"۱ کیلوگرم",pc:100083,up:100083,ul:"هر کیلو",kind:"last",last:100083,ch:-1.14,c30:-6.46,val:"۸٫۷ میلیارد",inv:29588513,invCh:0,grp:"i"},
 {k:"pista",id:"50956",s:"PistaCL",n:"پسته",u:"۱ کیلوگرم",pc:3000001,up:3000001,ul:"هر کیلو",kind:"last",last:3000001,ch:0.09,c30:-11.11,val:"۱۲٫۱ میلیارد",inv:154187,invCh:0,grp:"a"},
 {k:"zinc",id:"44060",s:"ZincIngot",n:"شمش روی",u:"۱ کیلوگرم",pc:763488,up:763488,ul:"هر کیلو",kind:"last",last:763488,ch:0.34,c30:1.8,val:"۶٫۲ میلیارد",inv:2300417,invCh:0,grp:"b"},
 {k:"pellet",id:"44058",s:"IronOrePlt",n:"گندله سنگ آهن",u:"۱ کیلوگرم",pc:18729,up:18729,ul:"هر کیلو",kind:"last",last:18729,ch:-2.29,c30:-4.49,val:"۴٫۱ میلیارد",inv:264722728,invCh:0,grp:"i"},
 {k:"cuco",id:"53798",s:"CopperCo",n:"کنسانتره مس",u:"۱ کیلوگرم",pc:609997,up:609997,ul:"هر کیلو",kind:"last",last:609997,ch:3.39,c30:-7.01,val:"۳۹۳ میلیون",inv:10000000,invCh:0,grp:"b"},
 {k:"lead",id:"49920",s:"LeadIngot",n:"شمش سرب",u:"۱ کیلوگرم",pc:446999,up:446999,ul:"هر کیلو",kind:"last",last:446999,ch:3.9,c30:-5.89,val:"۶۵۳ میلیون",inv:625834,invCh:0,grp:"b"},
 {k:"mox",id:"53797",s:"MOX",n:"اکسید مولیبدن",u:"۱ کیلوگرم",pc:11515000,up:11515000,ul:"هر کیلو",kind:"last",last:11515000,ch:0.12,c30:-6.31,val:"۳۹۱ میلیون",inv:150000,invCh:0,grp:"b"},
 {k:"fennel",id:"",s:"Fennel0609",n:"رازیانه",u:"۱ گواهی",pc:567989,up:567989,ul:"هر گواهی",kind:"last",last:567989,ch:-1.08,c30:null,val:"۱٫۳ میلیارد",inv:47580,invCh:6200,grp:"a"},
 {k:"saffron",id:"53304",s:"زعف0610پ08",n:"زعفران نگین",u:"۱ گرم",pc:280127,up:280127,ul:"هر گرم",kind:"close",last:280000,ch:-0.19,c30:null,val:"۹۴٫۴ میلیارد",inv:null,invCh:null,grp:"a"},
 {k:"kmc",id:"44057",s:"KMCT9",n:"وانت KMC تی۹",u:"۱/۱۰۰۰۰ دستگاه",pc:1157588,up:1157588,ul:"هر گواهی",kind:"close",last:1157588,ch:-1.0,c30:-20.19,val:"۵۶۳ میلیون",inv:null,invCh:null,grp:"i"}]};
window.BCERT=window.BCERT||BCERT;
const CL={};let certLog=[];
function tehNow4(){const p=new Intl.DateTimeFormat("en-US",{timeZone:"Asia/Tehran",weekday:"short",hour:"2-digit",minute:"2-digit",hour12:false}).formatToParts(new Date());const g=t=>(p.find(x=>x.type===t)||{}).value;return {wd:g("weekday"),m:(+g("hour"))*60+(+g("minute"))};}
/* IME certificate session (hobabcheck/IME): Sat–Wed 12:00–18:00, Thu 12:00–15:00 Tehran, Friday closed; same hours for every group */
function certOpen(grp){if(window.RCertPx)return RCertPx.session().open;const t=tehNow4();if(t.wd==="Fri")return false;return t.m>=720&&t.m<(t.wd==="Thu"?900:1080);}
/* live certificate prices: rahavard365 last-trade (via cert_px.js relays) → hobabcheck bulk → TGJU (gold/silver/coin, approximate).
   CL[k] = {pc: toman per certificate, up: toman per BCERT unit (ul), kind "last"|"close", kindFa, at (trade time ms), src, ch, hi, lo, ticks} */
function certUnitMul(k){return k==="gold"?10:1;}
async function pollCert(force){const P=window.RCertPx;if(!P){S.last.cert=Date.now();return;}
 try{const px=await P.poll(force);Object.keys(px||{}).forEach(k=>{const p=px[k];if(!p||!(p.price>0))return;const prev=CL[k],mul=certUnitMul(k);
   CL[k]={pc:p.price,up:p.price*mul,ch:p.ch,hi:p.hi,lo:p.lo,kind:p.kind,kindFa:p.kindFa,at:p.at,src:p.src,approx:!!p.approx,fallback:!!p.fallback,close:p.close,last:p.last,fetched:p.fetched||Date.now(),ticks:(prev&&prev.ticks)||[]};
   if(p.kind==="last"&&(!prev||prev.pc!==p.price||!CL[k].ticks.length)){CL[k].ticks.push(p.price);if(CL[k].ticks.length>240)CL[k].ticks.shift();}});
  S.last.cert=Date.now();}catch(e){}}
function certTime(at){if(!at||!isFinite(at))return"";try{return new Date(at).toLocaleString(S.en?"en-GB":"fa-IR",{timeZone:"Asia/Tehran",month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"});}catch(e){return"";}}
function certKindLbl(c){const L=CL[c.k];if(L)return `${L.kindFa}${L.at?" · "+certTime(L.at):""}${L.src?" · "+L.src:""}`;return `${c.kind==="last"?"آخرین معامله":"پایانی"} · ${BCERT.asOf} · ثبت‌شده`;}
function certAna(c){const L=CL[c.k],price=L?L.up:c.up,pc=L?L.pc:c.pc,ch=L?L.ch:c.ch;let intr=null,bb=null,why=[],sc=0;
 /* intrinsic value & bubble come from m_cert2.js (hobabcheck-style references) so both views agree */
 const R2=window.CERT2&&window.CERT2.byKey?window.CERT2.byKey(c.k):null;
 if(R2&&R2.I){const per=c.k==="coin"?1000:1;intr=R2.I/per;bb=R2.bi;const lbl=R2.Ilabel||"مرجع";sc+=-bb/4;why.push(`حباب ذاتی ${pct(bb)} نسبت به ${lbl}`);
  if(["gold","coin"].includes(c.k)&&S.xau){const base=c.k==="coin"?bub(BAKED.fx.emami/1000,intr):(bub(BAKED.fx.g18,g18In())||0);if(base!=null&&isFinite(base)){const rel=bb-base;sc+=-rel/3;why.push(`${c.k==="coin"?"سکه بازار":"طلای ۱۸ بازار"} ${pct(base)}؛ گواهی ${rel<-1?"ارزان‌تر":rel>1?"گران‌تر":"هم‌تراز"} (${pct(rel)})`);}}}
 if(c.c30!=null){if(c.c30<-6){sc+=0.6;why.push(`افت ${pct(c.c30)} در ۳۰ روز؛ نزدیک کف کوتاه‌مدت`);}else if(c.c30>8){sc-=0.5;why.push(`رشد ${pct(c.c30)} در ۳۰ روز؛ خطر اصلاح`);}}
 if(c.invCh&&c.inv){const r=c.invCh/c.inv*100;if(r>0.5){sc-=0.4;why.push(`موجودی انبار ${pct(r)} زیاد شد (فشار عرضه)`);}else if(r<-0.1){sc+=0.3;why.push(`موجودی انبار کم شد (خروج کالا/تقاضا)`);}}
 if(ch<-3){sc+=0.3;why.push(`افت روزانه ${pct(ch)}؛ احتمال برگشت کوتاه`);}
 if(["gold","silver","coin"].includes(c.k)&&TPC.gold){const h=TPC.gold.h;const z=h[1].z||0;sc+=z*0.6;why.push(`روند انس در افق ۱ هفته: ${h[1].out==="up"?"صعودی":h[1].out==="dn"?"نزولی":"خنثی"}`);}
 if(c.grp==="i"&&ch<-3&&c.c30!=null&&c.c30<-15){why.push("روند نزولی قوی؛ تا تثبیت قیمت وارد نشو");sc-=0.4;}
 const sig=sc>=1?"خرید":sc>=0.35?"خرید پله‌ای":sc<=-1?"فروش":sc<=-0.35?"کاهش سهم":"نگهداری/صبر";
 const vol=c.grp==="m"?0.012:0.025;const entry=[pc*(1-vol),pc*(1-vol/3)],stop=pc*(1-vol*2.5),tg=pc*(1+vol*(sc>0?3:1.5));
 return {pc,price,ch,intr,bb,sc,sig,why,entry,stop,tg,live:!!L,open:certOpen(c.grp)};}
function certHz(c,a){if(!TPC.gold||!["gold","silver","coin"].includes(c.k))return `<small class="mut">افق‌های بلندمدت فقط برای طلا، نقره و سکه (بر پایه انس) محاسبه می‌شود.</small>`;
 const g=TPC.gold.h,r=a.pc/(S.xau||g[0].tg);return hzTable(g.map(x=>x.na?x:{...x,lo:x.lo*r,hi:x.hi*r,tg:x.tg*r}),0);}
R.cert=()=>{if(!TPC.gold)tpLoad();const A=BCERT.list.map(c=>({c,a:certAna(c)}));const best=[...A].sort((x,y)=>y.a.sc-x.a.sc)[0];const sigC=s=>/خرید/.test(s)?"up":/فروش|کاهش/.test(s)?"dn":"";
 const open=certOpen("m");
 return card("بالاترین امتیاز قاعده‌محور گواهی",`<div class="tph"><b class="big">${best.c.n} · برچسب قاعده: ${best.a.sig}</b></div><div class="pxkind mut">قیمت: ${certKindLbl(best.c)}</div><p class="tpw">${best.a.why.slice(0,3).join("؛ ")}.</p><details class="tpdef"><summary>این امتیاز و سطوح چطور ساخته می‌شوند؟</summary><p>امتیاز جمع چند قاعدهٔ ساده است: حباب نسبت به ارزش ذاتی، تغییر ۳۰ روزه، تغییر موجودی انبار، تغییر روزانه و روند هفتگی انس. برچسب از آستانه‌های ثابت امتیاز می‌آید (≥۱ «خرید»، ≥۰٫۳۵ «خرید پله‌ای»، ≤−۰٫۳۵ «کاهش سهم»، ≤−۱ «فروش»). محدودهٔ ورود، حد ضرر و هدف فاصله‌های درصدی ثابت از قیمت‌اند (فلزات ۱٫۲٪ و بقیه ۲٫۵٪ ضرب در ضریب)، نه تحلیل سطح. روی داده‌های گذشته آزموده نشده و توصیه نیست.</p></details>
  <div class="kv"><span>قیمت هر گواهی</span><b>${nf(best.a.pc,0)} ت</b></div><div class="kv"><span>محدوده ورود</span><b>${nf(best.a.entry[0],0)} تا ${nf(best.a.entry[1],0)}</b></div><div class="kv"><span>حد ضرر / هدف</span><b><span class="dn">${nf(best.a.stop,0)}</span> / <span class="up">${nf(best.a.tg,0)}</span></b></div>${certHz(best.c,best.a)}
  <small class="mut">مدل آماری؛ توصیه سرمایه‌گذاری نیست.</small>${askBtn("گواهی سپرده "+best.c.n+" در بورس کالا را تحلیل کن: حباب، روند، ورود و حد ضرر","تحلیل عمیق‌تر")}`,"tp")+
 card("وضعیت بازار گواهی‌ها",`<div class="kv"><span>جلسه معاملاتی (شنبه–چهارشنبه ۱۲ تا ۱۸، پنجشنبه ۱۲ تا ۱۵)</span><b class="${open?"up":""}">${open?"باز · آخرین معامله":"بسته · قیمت پایانی"}</b></div><div class="kv"><span>ارزش معاملات آخرین روز</span><b>${BCERT.value}</b></div>${BCERT.realIn?`<div class="kv"><span>پول حقیقی</span><b class="up">${BCERT.realIn}</b></div>`:""}<small class="mut">قیمت هر گواهی از ره‌آورد ۳۶۵ (همان منبع حباب‌چک): در ساعت بازار «آخرین معامله»، بیرون از آن «پایانی». پشتیبان: حباب‌چک و برای طلا/نقره/سکه TGJU. ثبت‌شده: ${BCERT.asOf} (${BCERT.asOfKind}) ${badge("ره‌آورد",S.last.cert)}</small>`)+
 card("سیگنال‌های حین بازار",certLog.length?certLog.slice(-12).reverse().map(l=>`<div class="kv"><span>${l.t} · ${l.n}</span><b class="${sigC(l.s)}">${l.s}</b><small>${nf(l.p,0)} ت</small></div>`).join(""):`<p class="mut">${open?"منتظر اولین تغییر سیگنال…":"بازار بسته است؛ سیگنال‌ها از ساعت ۱۲:۰۰ روز کاری بعد ثبت می‌شوند."}</p>`)+
 A.map(({c,a})=>card(`${c.n} <small class="mut">${c.s}</small>`,`<div class="kv"><span>هر گواهی (${c.u})</span><b>${nf(a.pc,0)} ت</b><span class="${cls(a.ch)}">${pct(a.ch)}</span></div><small class="mut cert-kind" data-ck="${c.k}">${certKindLbl(c)}</small>
  ${c.ul!=="هر گواهی"?`<div class="kv"><span>${c.ul}</span><b>${nf(a.price,0)} ت</b></div>`:""}
  ${a.intr?`<div class="kv"><span>ارزش ذاتی ${c.ul}</span><b>${nf(c.k==="coin"?a.intr:a.intr,0)} ت</b><span class="${cls(-a.bb)}">حباب ${pct(a.bb)}</span></div>`:""}
  <div class="kv"><span>۳۰ روز</span><b class="${cls(c.c30)}">${c.c30!=null?pct(c.c30):"—"}</b><small>ارزش معامله ${c.val}</small></div>
  ${c.inv!=null?`<div class="kv"><span>موجودی انبار (ثبت‌شده)</span><b>${nf(c.inv,0)}</b><small class="${cls(-c.invCh)}">${c.invCh?(c.invCh>0?"+":"")+nf(c.invCh,0):"بدون تغییر"}</small></div>`:""}
  ${CL[c.k]&&CL[c.k].ticks.length>2?spark(CL[c.k].ticks,180,30):""}
  <div class="sigbox ${sigC(a.sig)}"><b>سیگنال: ${a.sig}</b><span>${a.sc<=-0.35?`اگر داری: خروج پله‌ای تا ${nf(a.pc*1.005,0)}؛ ورود دوباره فقط زیر ${nf(a.entry[0],0)}`:`ورود ${nf(a.entry[0],0)}–${nf(a.entry[1],0)} · حد ضرر ${nf(a.stop,0)} · هدف ${nf(a.tg,0)}`}</span></div>
  <p class="tpw">${a.why.join("؛ ")||"داده کافی برای نظر قطعی نیست؛ نگهداری."}</p>${c.k==="coin"?`<small class="mut">قیمت گواهی سکه از ۱۴ آذر در مقیاس جدید (÷۱۰۰۰) نمایش داده می‌شود.</small>`:""}`,a.live?"live":"")).join("");};
let certPrev={};
function certTick(){BCERT.list.forEach(c=>{if(!certOpen(c.grp))return;const a=certAna(c);if(certPrev[c.k]&&certPrev[c.k]!==a.sig){const t=new Date().toLocaleTimeString("fa-IR",{timeZone:"Asia/Tehran",hour:"2-digit",minute:"2-digit"});certLog.push({t,n:c.n,s:a.sig,p:a.pc});if(certLog.length>60)certLog.shift();toast&&toast(`سیگنال ${c.n}: ${a.sig}`);}certPrev[c.k]=a.sig;});}
every(async()=>{await pollCert();certTick();},30000);
if(!TABS.find(t=>t[0]==="cert"))TABS.splice(5,0,["cert","گواهی سپرده"]);
SRCNAMES.certs="گواهی سپرده (TGJU)";
const _su4=softUpdate;softUpdate=function(){if(S.tab==="cert"){ticker();const ae=document.activeElement;if(!(ae&&/^(INPUT|SELECT|TEXTAREA)$/.test(ae.nodeName)))patchView();return;}_su4();};
function ensureCertTab(){const bar=$("#tabs");if(!bar||bar.querySelector('[data-tab="cert"]'))return;const b=document.createElement("button");b.dataset.tab="cert";b.textContent="گواهی سپرده";const ref=bar.querySelector('[data-tab="gold"]');bar.insertBefore(b,ref);
 b.onclick=()=>{S.tab="cert";$$("#tabs button").forEach(x=>x.classList.toggle("on",x===b));window.scrollTo(0,0);render();};}

/* ===== v4: Phase-1 tool catalog (filters, sort, grid/list, bookmarks, recent, suggestions, voice, status) ===== */
const ST=(()=>{let mem={};const ok=(()=>{try{localStorage.setItem("_t","1");localStorage.removeItem("_t");return true;}catch(e){return false;}})();
 return {get:(k,d)=>{try{const v=ok?localStorage.getItem("rb."+k):mem[k];return v==null?d:JSON.parse(v);}catch(e){return d;}},set:(k,v)=>{const s=JSON.stringify(v);if(ok)try{localStorage.setItem("rb."+k,s);}catch(e){}mem[k]=s;},persist:ok};})();
const CAT=FEAT.map((f,i)=>{const has=r=>r.test(f);const market=has(/گواهی|کالا|سیمان|فولاد|میلگرد|مس|قیر/)?"ime":has(/طلا|سکه|نقره|انس|مثقال|گرم/)?"gold":has(/بورس|سهم|سهام|شاخص|کدال|P\/E|صف|حقیقی|تهران/)?"tse":has(/ارز|بیت|BTC|کریپتو|فاندینگ|دامیننس|آلت|ترید|لوریج|تتر|رمز|توکن|فیوچرز|کوین/)?"crypto":"gen";
 const type=has(/ماشین|محاسبه|حساب|ریسک|حجم پوزیشن|پورتفو|ژورنال|سود/)?"calc":has(/RSI|MACD|اندیکاتور|نمودار|کندل|الگو|فیبو|حمایت|مقاومت|میانگین|بولینگر|واگرایی|تکنیکال|تایم/)?"tech":has(/بنیادی|P\/E|EPS|ارزش|حباب|سود تقسیمی/)?"fund":"data";
 const level=has(/فیوچرز|لوریج|فاندینگ|OI|اختیار|واگرایی|چند تایم|عمق/)?"pro":has(/ساعت|نوار|خلاصه|بریفینگ|ترس|وضعیت|قیمت/)?"beg":"mid";
 const tab=type==="calc"?"risk":{ime:"ime",gold:"gold",tse:"tse",crypto:"trade",gen:"dash"}[market];const src={crypto:"price",gold:"gold",ime:"certs",tse:"tse",gen:"price"}[market];
 return {i,f,market,type,level,tab,src};});
const MK={all:"همه",crypto:"کریپتو",tse:"بورس",ime:"کالا",gold:"طلا",gen:"عمومی"},TY={all:"همه انواع",tech:"تکنیکال",fund:"بنیادی",calc:"محاسبه‌گر",data:"داده"},LV={all:"همه سطوح",beg:"مبتدی",mid:"متوسط",pro:"حرفه‌ای"},SO={pop:"محبوب‌ترین",new:"جدیدترین",alpha:"الفبا"};
const TC={q:"",m:"all",t:"all",l:"all",s:ST.get("sort","pop"),v:ST.get("view","list"),fav:false,bm:ST.get("bm",[]),rc:ST.get("rc",[]),use:ST.get("use",{})};
function srcOk(s){const v=(S.src||{})[s];return v!=="ناموفق";}
function catItem(x){const on=TC.bm.includes(x.i);return `<div class="cti" data-ci="${x.i}" title="${MK[x.market]} · ${TY[x.type]} · ${LV[x.level]} — با کلیک به تب ${(TABS.find(t=>t[0]===x.tab)||[0,""])[1]} می‌روی"><i class="sdot ${srcOk(x.src)?"on":"off"}"></i><button class="ctn" data-open="${x.i}"><b>${x.f}</b><small>${MK[x.market]} · ${TY[x.type]} · ${LV[x.level]}</small></button><button class="star ${on?"on":""}" data-bm="${x.i}" aria-label="نشان‌گذاری">★</button></div>`;}
function catRender(){const q=TC.q.trim();let L=CAT.filter(x=>(TC.m==="all"||x.market===TC.m)&&(TC.t==="all"||x.type===TC.t)&&(TC.l==="all"||x.level===TC.l)&&(!TC.fav||TC.bm.includes(x.i))&&(!q||x.f.includes(q)));
 L.sort(TC.s==="alpha"?(a,b)=>a.f.localeCompare(b.f,"fa"):TC.s==="new"?(a,b)=>b.i-a.i:(a,b)=>(TC.use[b.i]||0)-(TC.use[a.i]||0)||a.i-b.i);
 const rc=TC.rc.map(i=>CAT[i]).filter(Boolean);const mk=new Set(rc.map(x=>x.market)),ty=new Set(rc.map(x=>x.type));const sug=rc.length?CAT.filter(x=>!TC.rc.includes(x.i)&&(mk.has(x.market)||ty.has(x.type))).sort((a,b)=>(TC.use[b.i]||0)-(TC.use[a.i]||0)).slice(0,4):[];
 const sel=(id,o,v)=>`<select id="${id}">${Object.entries(o).map(([k,t])=>`<option value="${k}" ${k===v?"selected":""}>${t}</option>`).join("")}</select>`;
 $("#featList").outerHTML=`<div id="featList"><div class="ctbar"><input id="ctQ" placeholder="جستجو در ${fa(CAT.length)} ابزار…" value="${TC.q}"><button id="ctMic" aria-label="جستجوی صوتی">🎤</button></div>
 <div class="ctf">${sel("ctM",MK,TC.m)}${sel("ctT",TY,TC.t)}${sel("ctL",LV,TC.l)}${sel("ctS",SO,TC.s)}<button class="chip ${TC.fav?"on":""}" id="ctFav">★ نشان‌شده‌ها (${fa(TC.bm.length)})</button><button class="chip ${TC.v==="grid"?"on":""}" id="ctG">▦ گرید</button><button class="chip ${TC.v==="list"?"on":""}" id="ctL2">☰ لیست</button></div>
 ${rc.length&&!q?`<h4>اخیر</h4><div class="ctrow">${rc.map(x=>`<button class="chip" data-open="${x.i}">${x.f}</button>`).join("")}</div>`:""}
 ${sug.length&&!q?`<h4>پیشنهاد برای تو</h4><div class="ctrow">${sug.map(x=>`<button class="chip" data-open="${x.i}">${x.f}</button>`).join("")}</div>`:""}
 <h4>ابزارها (${fa(L.length)})${ST.persist?"":` <small class="mut">· نشان‌ها فقط تا بستن صفحه می‌مانند</small>`}</h4><div class="ctl ${TC.v}">${L.map(catItem).join("")||`<p class="mut">ابزاری پیدا نشد.</p>`}</div></div>`;
 const keepQ=()=>{const e=$("#ctQ");e.focus();e.setSelectionRange(e.value.length,e.value.length);};
 $("#ctQ").oninput=e=>{TC.q=e.target.value;catRender();keepQ();};
 [["ctM","m"],["ctT","t"],["ctL","l"]].forEach(([id,k])=>$("#"+id).onchange=e=>{TC[k]=e.target.value;catRender();});
 $("#ctS").onchange=e=>{TC.s=e.target.value;ST.set("sort",TC.s);catRender();};
 $("#ctFav").onclick=()=>{TC.fav=!TC.fav;catRender();};$("#ctG").onclick=()=>{TC.v="grid";ST.set("view","grid");catRender();};$("#ctL2").onclick=()=>{TC.v="list";ST.set("view","list");catRender();};
 $$("#featList [data-bm]").forEach(b=>b.onclick=e=>{e.stopPropagation();const i=+b.dataset.bm;TC.bm=TC.bm.includes(i)?TC.bm.filter(x=>x!==i):[i,...TC.bm];ST.set("bm",TC.bm);catRender();});
 $$("#featList [data-open]").forEach(b=>b.onclick=()=>{const x=CAT[+b.dataset.open];TC.rc=[x.i,...TC.rc.filter(i=>i!==x.i)].slice(0,8);TC.use[x.i]=(TC.use[x.i]||0)+1;ST.set("rc",TC.rc);ST.set("use",TC.use);$("#sheet").classList.remove("on");const tb=$(`#tabs [data-tab="${x.tab}"]`);tb&&tb.click();toast&&toast(x.f);});
 $("#ctMic").onclick=()=>voice(t=>{TC.q=t;catRender();});}
function voice(cb){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){toast&&toast("مرورگر از جستجوی صوتی پشتیبانی نمی‌کند");return;}const r=new SR();r.lang="fa-IR";r.onresult=e=>cb(e.results[0][0].transcript);r.onerror=()=>toast&&toast("صدا دریافت نشد");r.start();toast&&toast("بگو…");}
function postBoot4(){ensureCertTab();const mb=$("#menuBtn");if(mb){mb.textContent="☰ امکانات";mb.onclick=()=>{$("#sheet").classList.toggle("on");if($("#sheet").classList.contains("on"))catRender();};}
 const s=$("#search");if(s&&!$("#mainMic")){const b=document.createElement("button");b.id="mainMic";b.textContent="🎤";b.setAttribute("aria-label","جستجوی صوتی");s.insertAdjacentElement("afterend",b);b.onclick=()=>voice(t=>{s.value=t;s.dispatchEvent(new Event("input"));});}}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(postBoot4,0));else setTimeout(postBoot4,0);

/* v5: sheet close on outside tap / Escape, active tab into view */
document.addEventListener("keydown",e=>{if(e.key==="Escape"){const s=$("#sheet");s&&s.classList.remove("on");}});
document.addEventListener("click",e=>{const s=$("#sheet");if(s&&s.classList.contains("on")&&!s.contains(e.target)&&!e.target.closest("#menuBtn"))s.classList.remove("on");},true);
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("#tabs button");if(b)setTimeout(()=>b.scrollIntoView({inline:"center",block:"nearest",behavior:"smooth"}),0);});
/* ===== v6: tab order, open-source AI "today" card, module hooks ===== */
/* final visible tab order (same #tabs bar is the bottom bar on phones and the header row on desktop) */
const TAB_ORDER=["dash","tse","cert","ime","ta","trade","hold","gold","risk","macro"];
TABS.sort((a,b)=>{const x=TAB_ORDER.indexOf(a[0]),y=TAB_ORDER.indexOf(b[0]);return (x<0?99:x)-(y<0?99:y);});
function orderTabBar(){const bar=$("#tabs");if(!bar)return;TAB_ORDER.forEach(id=>{const b=bar.querySelector(`[data-tab="${id}"]`);if(b)bar.appendChild(b);});}
/* module hook contract: window.ROMON_HOOKS = [fn(tabId, el)], el = <main id="view"> */
function romonHooks(t,el){(window.ROMON_HOOKS||[]).forEach(h=>{try{h(t,el)}catch(e){console.error(e)}});}
window.romonHooks=romonHooks;
/* dashboard: "تحلیل امروز" answered inline by the open-source AI chain (30-min memory cache, offline fallback) */
const DA={txt:"",at:0,busy:false,src:"",inp:null,boot:Date.now(),wait:null,auto:0};
const DA_Q="با توجه به داده‌های زنده امروز (کریپتو، طلا، دلار و تتر، بورس تهران، بورس کالا) یک تحلیل کوتاه امروز بده: حال کلی بازار، یک اقدام مشخص برای هر بازار و ریسک اصلی. اگر برای بازاری داده‌ای در ورودی نیست، فقط بگو داده موجود نیست.";
/* the exact inputs the analysis is written from, each with value, source and time of the last successful fetch (shared with the summary strip) */
function daInputs(){const ok=S.okAt||{},b=S.tk&&S.tk.BTCUSDT,u=window.USDAVG;
 return {btc:b&&b.c?{v:b.c,unit:"دلار",src:S.ws==="live"?(S.src.ws||"WebSocket"):(S.src.price||""),at:S.ws==="live"?S.last.bin:(ok.price||S.last.bin||null)}:null,
  xau:S.xau?{v:S.xau,unit:"دلار/اونس",src:(S.src.gold||"")+(S.xauProxy?" (پروکسی توکن طلا)":""),at:ok.gold||null}:null,
  usdt:S.usdtIrt?{v:S.usdtIrt,unit:"تومان",src:S.src.toman||"",at:ok.toman||null}:null,
  usd:u&&u.value?{v:u.value,unit:"تومان",src:u.manual?"ورودی دستی شما":"میانگین منابع دلار آزاد",at:u.at||null,baked:!u.live&&!u.manual}:null,
  tse:{v:BAKED.tse.total[0],unit:"واحد",src:"TSETMC (ذخیره‌شده)",asOf:BAKED.asOf,baked:true}};}
const daT=t=>t?new Date(t).toLocaleTimeString(S.en?"en-GB":"fa-IR",{hour:"2-digit",minute:"2-digit",timeZone:"Asia/Tehran"}):"";
function daInpHTML(inp){const n={btc:"بیت‌کوین",xau:"انس طلا",usdt:"تتر",usd:"دلار آزاد",tse:"شاخص کل بورس"};
 return `<table class="dainp"><caption>ورودی‌های همین تحلیل</caption><tr><th>داده</th><th>مقدار</th><th>منبع</th><th>زمان</th></tr>${Object.keys(n).map(k=>{const x=inp&&inp[k];
  return x?`<tr><td>${n[k]}</td><td>${nf(x.v,k==="btc"||k==="xau"?2:0)} ${x.unit}</td><td>${escH(x.src)}</td><td>${x.asOf?escH(x.asOf)+" (ذخیره‌شده)":x.at?daT(x.at)+(x.baked?" (ذخیره‌شده)":""):"—"}</td></tr>`:`<tr><td>${n[k]}</td><td colspan="3" class="mut">داده موجود نیست (در زمان نوشتن تحلیل)</td></tr>`;}).join("")}</table>`;}
/* stale = the analysis was written without crypto/gold but they are available now */
function daStale(){const i=DA.inp;if(!i)return [];const now=daInputs(),m=[];if(!i.btc&&now.btc)m.push("کریپتو");if(!i.xau&&now.xau)m.push("طلا");return m;}
function daInner(){if(DA.busy&&!DA.txt)return `<div class="typing" aria-label="در حال تحلیل"><i></i><i></i><i></i></div>`;
 if(!DA.txt)return `<p class="mut">${DA.wait?"در انتظار رسیدن دادهٔ کریپتو و طلا…":"در حال آماده‌سازی…"}</p>`;
 const parts=DA.txt.split(/\n\s*\n|\n(?=\s*[•\-*]|\*\*)/).filter(x=>x.trim());const head=parts.slice(0,1).join("\n"),rest=parts.slice(1).join("\n\n");const st=daStale();
 return `${st.length?`<div class="warn" role="status">این تحلیل پیش از رسیدن دادهٔ ${st.join(" و ")} نوشته شده است؛ متن آن دربارهٔ این بازارها با اعداد فعلی صفحه هم‌زمان نیست. <button class="ghost" id="daRef2">به‌روزرسانی با دادهٔ فعلی</button></div>`:""}
 <div class="datxt">${mdLite(head)}</div><details class="damore"><summary>مشاهدهٔ بیشتر: تحلیل کامل، ورودی‌ها و محدودیت‌ها</summary><div class="datxt">${rest?mdLite(rest):""}</div>${daInpHTML(DA.inp)}
 <p class="mut">متن را ${DA.src==="آفلاین"?"قاعدهٔ آفلاین داخل صفحه":"مدل زبانی متن‌باز ("+escH(DA.src)+")"} فقط از ورودی‌های بالا نوشته است؛ ممکن است خطا داشته باشد. توصیه سرمایه‌گذاری نیست.</p></details>
 <div class="dafoot"><small class="mut">${DA.at?`${DA.src==="آفلاین"?"تحلیل آفلاین (سرویس‌ها پاسخ ندادند)":"منبع متن: "+escH(DA.src)} · نوشته‌شده ساعت ${daT(DA.at)}`:""}</small>${DA.busy?`<span class="typing"><i></i><i></i><i></i></span>`:`<button class="ghost" id="daRef">↻ به‌روزرسانی</button>`}</div>`;}
function daPaint(){const b=$("#daBox");if(b)b.innerHTML=daInner();}
async function daRun(force){if(DA.busy)return;if(!force&&DA.at&&Date.now()-DA.at<30*60000&&!daStale().length)return;
 const inp=daInputs();
 /* do not write the analysis before crypto & gold arrive (up to 20 s after load) — that was the source of «no live crypto/gold data» next to live BTC/ounce prices */
 if(!force&&(!inp.btc||!inp.xau)&&Date.now()-DA.boot<20000){if(!DA.wait){DA.wait=setTimeout(()=>{DA.wait=null;daRun(false);},2500);}daPaint();return;}
 if(!force&&DA.at&&daStale().length){if(DA.auto>=1)return;DA.auto++;}
 DA.busy=true;daPaint();
 const keep=AI.msgs;AI.msgs=[];let p;try{p=aiRun(DA_Q);}finally{AI.msgs=keep;}
 let txt;try{txt=await p;}catch(e){txt=aiOffline(DA_Q);AI.src="آفلاین";}
 DA.txt=txt;DA.inp=inp;DA.src=AI.src||"آفلاین";DA.at=Date.now();DA.busy=false;daPaint();}
window.daRun=daRun;window.daInputs=daInputs;
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("#daRef,#daRef2"))daRun(true);});
document.addEventListener("tick",()=>{if(S.tab==="dash"&&DA.at&&!DA.busy&&daStale().length&&DA.auto<1)daRun(false);});
(()=>{const o=R.dash;R.dash=()=>card("✦ تحلیل امروز",`<div id="daBox" class="dabox" data-keep>${daInner()}</div>`,"da")+o();})();
(()=>{const o=bindView;bindView=function(t){o(t);if(t==="dash")daRun(false);};})();
/* every render of tab t into #view notifies module hooks */
(()=>{const o=render;render=function(){o();romonHooks(S.tab||"dash",$("#view"));};})();
function postBoot6(){orderTabBar();const h=$("#sheet h3");if(h)h.textContent=`${fa(FEAT.length)} امکان جعبه ابزار`;setTimeout(()=>romonHooks("boot",$("#view")),0);}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(postBoot6,0));else setTimeout(postBoot6,0);
