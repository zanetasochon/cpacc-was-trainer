{
const DOM={CPACC:{I:"I. Disabilities, Challenges & AT",II:"II. Accessibility & Universal Design",III:"III. Standards, Laws & Management"},WAS:{I:"I. Creating Accessible Web Solutions",II:"II. Identify Accessibility Issues",III:"III. Remediating Issues"}};
const W={I:.4,II:.4,III:.2},LEN={CPACC:100,WAS:75},KEY="cw.v1";
let Q=[],exam="CPACC",st=load(),run=null,tick=null;
const $=s=>document.querySelector(s),app=$("#app");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function load(){try{return JSON.parse(localStorage.getItem(KEY))||{a:{},f:{}}}catch(e){return{a:{},f:{}}}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}}
function say(t){$("#sr").textContent=t}
const pool=()=>Q.filter(q=>q.exam===exam);
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
function record(q,ch){const r=st.a[q.id]||{n:0,w:0};r.n++;r.last=ch;r.ok=ch===q.answer;if(!r.ok)r.w++;st.a[q.id]=r;save()}

function home(){
  clearInterval(tick);run=null;
  const p=pool(),doms=Object.keys(DOM[exam]);
  const stat=d=>{const qs=p.filter(q=>q.domain===d),done=qs.filter(q=>st.a[q.id]),ok=done.filter(q=>st.a[q.id].ok);return{t:qs.length,d:done.length,o:ok.length}};
  const wrong=p.filter(q=>st.a[q.id]&&!st.a[q.id].ok).length,flag=p.filter(q=>st.f[q.id]).length;
  const secs=[...new Set(p.map(q=>q.section))].sort();
  app.innerHTML=`<h2>${exam}: ${p.length} pytań w banku</h2>
  
  <div class="grid">${doms.map(d=>{const s=stat(d);const pc=s.d?Math.round(100*s.o/s.d):0;return`<div class="box"><div class="muted">${esc(DOM[exam][d])} · ${W[d]*100}%</div><div class="big">${s.d?pc+"%":"–"}</div><div class="bar"><i style="width:${s.t?100*s.d/s.t:0}%"></i></div><div class="muted">przerobione ${s.d}/${s.t}, dobrze ${s.o}</div></div>`}).join("")}</div>
  <h2>Nauka z komentarzem</h2>
  <div class="box"><div class="row">
   <label for="fDom">Zakres</label><select id="fDom"><option value="">Wszystkie domeny</option>${doms.map(d=>`<option value="${d}">Domena ${d}</option>`).join("")}${secs.map(s=>`<option value="s:${esc(s)}">Sekcja ${esc(s)}</option>`).join("")}</select>
   <label for="fWhich">Pytania</label><select id="fWhich"><option value="new">Jeszcze nierobione</option><option value="all">Wszystkie</option><option value="wrong">Moje błędy (${wrong})</option><option value="flag">Oznaczone (${flag})</option></select>
  </div><button class="pri" id="bLearn">Zacznij naukę</button></div>
  <h2>Egzamin próbny</h2>
  <div class="box"><p>${LEN[exam]} pytań losowanych wg wag domen (40/40/20), bez podpowiedzi do końca. Wynik per domena jak w raporcie IAAP.</p>
  <label class="ck"><input type="checkbox" id="xTime" checked> +1 godzina (dostosowanie dla osób, dla których angielski nie jest pierwszym językiem)</label>
  <button class="pri" id="bExam">Start egzaminu</button></div>
  <h2>Historia</h2><div class="box"><p class="muted">Wyniki zapisują się tylko w tej przeglądarce.</p><button id="bReset">Wyczyść moje wyniki</button></div>`;
  $("#bLearn").onclick=startLearn;$("#bExam").onclick=startExam;
  $("#bReset").onclick=e=>{if(e.target.dataset.c){st={a:{},f:{}};save();home()}else{e.target.dataset.c=1;e.target.textContent="Kliknij ponownie, aby potwierdzić"}};
}

function startLearn(){
  const f=$("#fDom").value,w=$("#fWhich").value;let qs=pool();
  if(f.startsWith("s:"))qs=qs.filter(q=>q.section===f.slice(2));else if(f)qs=qs.filter(q=>q.domain===f);
  if(w==="new")qs=qs.filter(q=>!st.a[q.id]);if(w==="wrong")qs=qs.filter(q=>st.a[q.id]&&!st.a[q.id].ok);if(w==="flag")qs=qs.filter(q=>st.f[q.id]);
  if(!qs.length){say("Brak pytań w tym zakresie");app.insertAdjacentHTML("afterbegin",`<p class="box pink" role="alert">Brak pytań dla tego wyboru.</p>`);return}
  run={mode:"learn",qs:shuffle(qs),i:0,ok:0,done:0};showLearn();
}
function optsHtml(q,name,chosen){return Object.entries(q.options).map(([k,v])=>`<label class="opt${chosen===k?" sel":""}" data-k="${k}"><input type="radio" name="${name}" value="${k}"${chosen===k?" checked":""}><b>${k}.</b><span>${esc(v)}</span></label>`).join("")}
function stem(q){return esc(q.stem).replace(/`([^`]+)`/g,"<code>$1</code>")}
function fbHtml(q,ch){
  const ok=ch===q.answer;
  return `<div class="fb box" tabindex="-1" id="fb"><div class="verdict ${ok?"ok":"no"}">${ok?"Dobrze":"Źle"}${ok?"":`: poprawna odpowiedź to ${q.answer}`}</div>
  <h3>Explanation</h3><p>${esc(q.explanation_en)}</p>
  <h3>Wyjaśnienie</h3><p>${esc(q.explanation_pl)}</p>
  <h3>Pułapki</h3><p>${esc(q.traps_pl)}</p>
  ${abbrHtml(q)}
  ${q.glossary?.length?`<h3>Słowniczek</h3><p>${q.glossary.map(g=>`<b>${esc(g.en)}</b> – ${esc(g.pl)}`).join("<br>")}</p>`:""}
  <p class="muted">Źródło: BoK s. ${esc(q.source?.bok_page)} ${(q.source?.urls||[]).filter(u=>/^https:\/\//.test(u)).map(u=>`· <a href="${esc(u)}">${esc(new URL(u).hostname)}</a>`).join(" ")}</p></div>`;
}
function abbrHtml(q){return q.abbr?.length?`<h3>Skróty</h3><ul class="abbr">${q.abbr.map(x=>`<li><b lang="en">${esc(x.a)}</b> = <span lang="en">${esc(x.en)}</span>: ${esc(x.pl)}</li>`).join("")}</ul>`:""}
function head(q,n,t){return `<div class="row"><span class="tag">${esc(q.id)}</span><span class="tag">${esc(q.topic||"")}</span><span class="muted">Pytanie ${n} z ${t}</span></div>`}
function flagBtn(q){return `<button type="button" id="bFlag" aria-pressed="${!!st.f[q.id]}">${st.f[q.id]?"Oznaczone":"Oznacz do powtórki"}</button>`}
function bindFlag(q,re){$("#bFlag").onclick=()=>{st.f[q.id]?delete st.f[q.id]:st.f[q.id]=1;save();re()}}
function showLearn(){
  const q=run.qs[run.i];
  app.innerHTML=`${head(q,run.i+1,run.qs.length)}<p class="muted">Wynik w tej sesji: ${run.ok}/${run.done}</p>
  <form id="fq"><fieldset><legend>${stem(q)}</legend>${optsHtml(q,"o")}</fieldset>
  <div class="row"><button class="pri" id="bCheck">Sprawdź</button>${q.hint_en||q.hint_pl||q.abbr?.length?`<button type="button" id="bHint" aria-expanded="false" aria-controls="hint">Podpowiedź</button>`:""}${flagBtn(q)}<button type="button" id="bHome">Koniec sesji</button></div></form>
  <div id="hint" class="box" hidden>${q.hint_en?`<h3>Hint</h3><p lang="en">${esc(q.hint_en)}</p>`:""}${q.hint_pl?`<h3>Podpowiedź</h3><p>${esc(q.hint_pl)}</p>`:""}${abbrHtml(q)}</div><div id="out"></div>`;
  if($("#bHint"))$("#bHint").onclick=()=>{const h=$("#hint"),o=h.hidden;h.hidden=!o;$("#bHint").setAttribute("aria-expanded",o);};
  $("#bHome").onclick=home;bindFlag(q,()=>{$("#bFlag").setAttribute("aria-pressed",!!st.f[q.id]);$("#bFlag").textContent=st.f[q.id]?"Oznaczone":"Oznacz do powtórki"});
  $("#fq").onsubmit=e=>{e.preventDefault();const c=new FormData(e.target).get("o");if(!c){say("Wybierz odpowiedź");return}
    record(q,c);run.done++;if(c===q.answer)run.ok++;
    document.querySelectorAll(".opt").forEach(l=>{l.classList.toggle("ok",l.dataset.k===q.answer);l.classList.toggle("no",l.dataset.k===c&&c!==q.answer);l.querySelector("input").disabled=true});
    $("#bCheck").remove();
    $("#out").innerHTML=fbHtml(q,c)+`<div class="row"><button class="pri" id="bNext">${run.i+1<run.qs.length?"Następne pytanie":"Podsumowanie"}</button></div>`;
    $("#fb").focus();say(c===q.answer?"Dobrze":"Źle, poprawna "+q.answer);
    $("#bNext").onclick=()=>{run.i++;run.i<run.qs.length?showLearn():learnEnd()};};
  app.focus();
}
function learnEnd(){app.innerHTML=`<h2>Koniec sesji: ${run.ok}/${run.done}</h2><p>${run.done?Math.round(100*run.ok/run.done):0}% poprawnych.</p><button class="pri" id="bH">Wróć</button>`;$("#bH").onclick=home;app.focus()}

function startExam(){
  const p=pool(),n=LEN[exam];let qs=[];
  for(const d of ["I","II","III"])qs=qs.concat(shuffle(p.filter(q=>q.domain===d)).slice(0,Math.round(n*W[d])));
  if(qs.length<n)qs=qs.concat(shuffle(p.filter(q=>!qs.includes(q))).slice(0,n-qs.length));
  run={mode:"exam",qs:shuffle(qs),i:0,ans:{},end:Date.now()+($("#xTime").checked?180:120)*60000};
  tick=setInterval(()=>{const t=$("#tm");if(!t)return;const s=Math.max(0,(run.end-Date.now())/1000|0);t.textContent=`${s/3600|0}:${String((s%3600)/60|0).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`;if(s<=0)finish()},1000);
  showExam();
}
function showExam(){
  const q=run.qs[run.i],c=run.ans[q.id];
  app.innerHTML=`<div class="row"><span class="timer" id="tm" role="timer" aria-label="Pozostały czas"></span><span class="muted">Odpowiedziano ${Object.keys(run.ans).length}/${run.qs.length}</span></div>
  ${head(q,run.i+1,run.qs.length)}<fieldset><legend>${stem(q)}</legend>${optsHtml(q,"o",c)}</fieldset>
  <div class="row"><button id="bPrev"${run.i?"":" disabled"}>Poprzednie</button><button class="pri" id="bNx">${run.i+1<run.qs.length?"Następne":"Przegląd"}</button>${flagBtn(q)}<button id="bFin">Zakończ egzamin</button></div>
  <details><summary>Mapa pytań</summary><div class="nav">${run.qs.map((x,i)=>`<button data-i="${i}" class="${run.ans[x.id]?"a ":""}${st.f[x.id]?"f ":""}${i===run.i?"cur":""}" aria-label="Pytanie ${i+1}${run.ans[x.id]?", odpowiedziane":""}${st.f[x.id]?", oznaczone":""}">${i+1}</button>`).join("")}</div></details>`;
  app.querySelectorAll("input[name=o]").forEach(r=>r.onchange=()=>{run.ans[q.id]=r.value;app.querySelectorAll(".opt").forEach(l=>l.classList.toggle("sel",l.dataset.k===r.value))});
  $("#bPrev").onclick=()=>{run.i--;showExam()};$("#bNx").onclick=()=>{run.i+1<run.qs.length?(run.i++,showExam()):finish(true)};
  $("#bFin").onclick=e=>{if(e.target.dataset.c)finish();else{e.target.dataset.c=1;e.target.textContent=`Na pewno? Bez odpowiedzi: ${run.qs.length-Object.keys(run.ans).length}`}};
  bindFlag(q,showExam);app.querySelectorAll(".nav button").forEach(b=>b.onclick=()=>{run.i=+b.dataset.i;showExam()});
  app.focus();
}
function finish(ask){
  if(ask){const left=run.qs.length-Object.keys(run.ans).length;if(left){app.insertAdjacentHTML("afterbegin",`<p class="box pink" role="alert">Masz ${left} pytań bez odpowiedzi. Użyj mapy pytań albo „Zakończ egzamin”.</p>`);return}}
  clearInterval(tick);
  run.qs.forEach(q=>{if(run.ans[q.id])record(q,run.ans[q.id])});
  const doms=["I","II","III"],res=doms.map(d=>{const qs=run.qs.filter(q=>q.domain===d),ok=qs.filter(q=>run.ans[q.id]===q.answer).length;return{d,t:qs.length,ok}});
  const tot=res.reduce((a,r)=>a+r.ok,0),pc=Math.round(100*tot/run.qs.length);
  const lvl=p=>p>=75?"powyżej standardu":p>=60?"blisko standardu":"poniżej standardu";
  app.innerHTML=`<h2>Wynik: ${tot}/${run.qs.length} (${pc}%)</h2>
  <p class="box pink">IAAP nie publikuje progu procentowego (skala 200–800, zaliczenie od 600). Progi poniżej (75% / 60%) to moje robocze założenie do treningu, nie oficjalna przeliczka.</p>
  <table><thead><tr><th>Domena</th><th>Wynik</th><th>Ocena</th></tr></thead><tbody>${res.map(r=>{const p=r.t?Math.round(100*r.ok/r.t):0;return`<tr><td>${esc(DOM[exam][r.d])}</td><td>${r.ok}/${r.t} (${p}%)</td><td>${lvl(p)}</td></tr>`}).join("")}</tbody></table>
  <h2>Przegląd odpowiedzi</h2>${run.qs.map((q,i)=>{const c=run.ans[q.id],ok=c===q.answer;return`<details><summary>${ok?"✓":"✗"} ${i+1}. ${esc(q.stem.slice(0,110))}${q.stem.length>110?"…":""}</summary><p style="white-space:pre-wrap">${stem(q)}</p>${Object.entries(q.options).map(([k,v])=>`<div class="opt ${k===q.answer?"ok":k===c?"no":""}"><b>${k}.</b><span>${esc(v)}</span></div>`).join("")}<p>Twoja odpowiedź: ${esc(c||"brak")}</p>${fbHtml(q,c)}</details>`}).join("")}
  <div class="row"><button class="pri" id="bH">Wróć</button></div>`;
  $("#bH").onclick=home;app.focus();say(`Wynik ${pc} procent`);
}
function setExam(e){exam=e;$("#tCPACC").setAttribute("aria-pressed",e==="CPACC");$("#tWAS").setAttribute("aria-pressed",e==="WAS");home()}
$("#tCPACC").onclick=()=>setExam("CPACC");$("#tWAS").onclick=()=>setExam("WAS");
fetch("questions.json").then(r=>r.json()).then(d=>{Q=d;home()}).catch(()=>{app.innerHTML=`<p role="alert">Nie udało się wczytać pytań. Odśwież stronę.</p>`});
}
