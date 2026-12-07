/* m_cement.js — جدول کامل عرضه‌کنندگان سیمان بورس کالا (داده: cement_data.js) */
(function(){
  var D=window.CEMENT; if(!D) return;
  var faD=function(s){return String(s).replace(/\d/g,function(d){return "۰۱۲۳۴۵۶۷۸۹"[d]})};
  var N=function(x,dg){if(x==null||isNaN(x))return "—";return faD(Number(x).toLocaleString("en-US",{maximumFractionDigits:dg||0})).replace(/,/g,"٬")};
  var P=function(p){return p?N(p/1e6,2)+"م":"—"}; // میلیون تومان بر تن
  var pct=function(a,b){return b?N(a/b*100,0)+"٪":"—"};
  var st={q:"",sort:1,dir:-1,view:"t",idx:-1,open:{}};
  var weeks=(D.c[0]&&D.c[0].w||[]).map(function(w){return w[0]});
  var allWeeks={},allMonths={};
  D.c.forEach(function(c){c.w.forEach(function(w){allWeeks[w[0]]=1});c.m.forEach(function(m){allMonths[m[0]]=1});});
  allWeeks=Object.keys(allWeeks).sort(); allMonths=Object.keys(allMonths);
  var mOrder=["مهر","آبان","آذر","دی","بهمن","اسفند"]; allMonths.sort(function(a,b){return mOrder.indexOf(a.split(" ")[0])-mOrder.indexOf(b.split(" ")[0])});
  function vals(c){ // [offer,sold,demand,avgPrice]
    if(st.view==="t") return c.t;
    var arr=st.view==="w"?c.w:c.m, lab=(st.view==="w"?allWeeks:allMonths)[st.idx];
    for(var i=0;i<arr.length;i++) if(arr[i][0]===lab) return arr[i].slice(1);
    return [0,0,0,0];
  }
  function mean(arr,k){var v=arr.map(function(x){return x[k]}).filter(function(x){return x>0});return v.length?v.reduce(function(a,b){return a+b},0)/v.length:0}
  function tableHTML(){
    var rows=D.c.filter(function(c){return !st.q||c.n.indexOf(st.q)>=0||(c.s&&c.s.indexOf(st.q)>=0)}).map(function(c){return {c:c,v:vals(c)}});
    var k=st.sort; rows.sort(function(a,b){
      var A=k<4?a.v[k]:(k===4?(a.v[0]?a.v[1]/a.v[0]:0):(a.v[0]?a.v[2]/a.v[0]:0));
      var B=k<4?b.v[k]:(k===4?(b.v[0]?b.v[1]/b.v[0]:0):(b.v[0]?b.v[2]/b.v[0]:0));
      return (A-B)*st.dir});
    var tot=[0,0,0];rows.forEach(function(r){tot[0]+=r.v[0];tot[1]+=r.v[1];tot[2]+=r.v[2]});
    var th=function(i,t){return '<th data-cs="'+i+'" style="cursor:pointer;white-space:nowrap">'+t+(st.sort===i?(st.dir<0?" ▾":" ▴"):"")+'</th>'};
    var h='<div class="mut" style="margin:4px 0">'+faD(rows.length)+' شرکت · عرضه '+N(tot[0])+' تن · فروش '+N(tot[1])+' تن ('+pct(tot[1],tot[0])+') · تقاضا '+N(tot[2])+' تن</div>';
    h+='<div style="overflow-x:auto;-webkit-overflow-scrolling:touch"><table class="cem-t" style="min-width:640px"><tr><th>#</th><th>شرکت</th>'+th(0,"عرضه (تن)")+th(1,"فروش (تن)")+th(2,"تقاضا (تن)")+th(4,"فروش/عرضه")+th(5,"تقاضا/عرضه")+th(3,"میانگین قیمت")+'</tr>';
    rows.forEach(function(r,i){var c=r.c,v=r.v,on=st.open[c.n];
      var ds=v[0]?v[2]/v[0]:0;
      h+='<tr data-cn="'+c.n+'" style="cursor:pointer"><td>'+faD(i+1)+'</td><td style="white-space:nowrap"><b>'+c.n.replace("سیمان ","")+'</b>'+(c.s?' <small class="mut">'+c.s+'</small>':'')+' <small>'+(on?"▴":"▾")+'</small></td><td>'+N(v[0])+'</td><td>'+N(v[1])+'</td><td>'+N(v[2])+'</td><td>'+pct(v[1],v[0])+'</td><td class="'+(ds>1.2?"up":ds&&ds<0.9?"dn":"")+'">'+(v[0]?N(ds,2)+"×":"—")+'</td><td>'+P(v[3])+'</td></tr>';
      if(on) h+='<tr><td colspan="8">'+detail(c)+'</td></tr>';
    });
    return h+'</table></div>';
  }
  function sub(title,arr,cols){
    var h='<div style="margin:6px 0"><b>'+title+'</b><div style="overflow-x:auto"><table style="min-width:520px"><tr>'+cols.map(function(c){return '<th>'+c+'</th>'}).join("")+'</tr>';
    arr.forEach(function(x){h+='<tr><td style="white-space:nowrap">'+faD(x[0])+'</td><td>'+N(x[1])+'</td><td>'+N(x[2])+'</td><td>'+N(x[3])+'</td><td>'+pct(x[2],x[1])+'</td><td>'+P(x[4])+'</td></tr>'});
    return h+'<tr class="mut"><td>میانگین</td><td>'+N(mean(arr,1))+'</td><td>'+N(mean(arr,2))+'</td><td>'+N(mean(arr,3))+'</td><td>'+pct(mean(arr,2),mean(arr,1))+'</td><td>'+P(mean(arr,4))+'</td></tr></table></div></div>';
  }
  function detail(c){
    var cols=["دوره","عرضه","فروش","تقاضا","فروش/عرضه","میانگین قیمت"];
    var h=sub("هفتگی",c.w,cols)+sub("ماهانه",c.m,cols);
    h+='<div style="margin:6px 0"><b>آخرین عرضه‌ها</b><div style="overflow-x:auto"><table style="min-width:560px"><tr><th>تاریخ</th><th>محصول</th><th>عرضه</th><th>تقاضا</th><th>فروش</th><th>پایه</th><th>پایانی</th></tr>';
    c.r.slice().reverse().forEach(function(r){h+='<tr><td>'+faD(r[0])+'</td><td style="white-space:nowrap">'+r[1]+'</td><td>'+N(r[2])+'</td><td>'+N(r[3])+'</td><td>'+N(r[4])+'</td><td>'+P(r[5])+'</td><td>'+P(r[6])+'</td></tr>'});
    return h+'</table></div></div>';
  }
  function periodOpts(){
    if(st.view==="t") return "";
    var L=st.view==="w"?allWeeks:allMonths;
    return '<select id="cemIdx" style="min-height:40px">'+L.map(function(l,i){return '<option value="'+i+'"'+(i===st.idx?" selected":"")+'>'+faD(l)+'</option>'}).join("")+'</select>';
  }
  function cardHTML(){
    return '<div class="card" data-hook="cement" id="cemCard" style="grid-column:1/-1"><h3>عرضه‌کنندگان سیمان بورس کالا</h3>'+
      '<div class="mut" style="font-size:.85em">'+faD(D.c.length)+' شرکت · از '+faD(D.period.from_jalali)+' تا '+faD(D.period.to_jalali)+' · تن و میلیون تومان بر تن · منبع: '+D.src.join("، ")+' (بازنشر معاملات بورس کالا)</div>'+
      '<div style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0;align-items:center">'+
      '<input id="cemQ" placeholder="جستجوی شرکت یا نماد…" value="'+st.q+'" style="flex:1;min-width:140px;min-height:40px">'+
      ['t','w','m'].map(function(v){return '<button class="chip'+(st.view===v?" on":"")+'" data-cv="'+v+'" style="min-height:40px">'+({t:"کل دوره",w:"هفتگی",m:"ماهانه"})[v]+'</button>'}).join("")+
      '<span id="cemP">'+periodOpts()+'</span></div><div id="cemTbl">'+tableHTML()+'</div>'+
      '<div class="mut" style="font-size:.8em;margin-top:6px">روی هر شرکت بزنید تا جزئیات هفتگی، ماهانه، میانگین‌ها و آخرین عرضه‌ها را ببینید. جلسات تکمیلی ۱۱ و ۱۶ آذر (حدود ۲ هزار تن) در داده نیست.</div></div>';
  }
  function redraw(){var c=document.getElementById("cemCard");if(!c)return;var y=window.scrollY;c.outerHTML=cardHTML();window.scrollTo(0,y);}
  document.addEventListener("click",function(e){
    var t=e.target.closest&&e.target.closest("#cemCard [data-cs],#cemCard [data-cv],#cemCard [data-cn]");if(!t)return;
    if(t.dataset.cs!=null){var k=+t.dataset.cs;if(st.sort===k)st.dir*=-1;else{st.sort=k;st.dir=-1}}
    else if(t.dataset.cv){st.view=t.dataset.cv;st.idx=st.view==="w"?allWeeks.length-1:st.view==="m"?allMonths.length-1:-1}
    else if(t.dataset.cn){st.open[t.dataset.cn]=!st.open[t.dataset.cn]}
    redraw();
  });
  document.addEventListener("change",function(e){if(e.target&&e.target.id==="cemIdx"){st.idx=+e.target.value;redraw()}});
  var qT;document.addEventListener("input",function(e){if(e.target&&e.target.id==="cemQ"){st.q=e.target.value.trim();clearTimeout(qT);qT=setTimeout(function(){var b=document.getElementById("cemTbl");if(b)b.innerHTML=tableHTML()},200)}});
  (window.ROMON_HOOKS=window.ROMON_HOOKS||[]).push(function(tab,el){
    if(tab!=="ime"||!el||el.querySelector("#cemCard"))return;
    var h=[].slice.call(el.querySelectorAll("h2.sec")).filter(function(x){return /سیمان/.test(x.textContent)})[0];
    var w=document.createElement("div");w.innerHTML=cardHTML();var node=w.firstChild;
    var grid=h&&h.nextElementSibling; if(grid&&grid.parentNode){grid.parentNode.insertBefore(node,grid.nextSibling)}else el.appendChild(node);
  });
})();
