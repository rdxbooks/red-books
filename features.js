"use strict";
(() => {
const CFG = window.RDX_CONFIG || {firebase:{}};
const SDK = "https://www.gstatic.com/firebasejs/13.5.1/";
const h = (tag, props = {}, ...kids) => { const el = Object.assign(document.createElement(tag), props); el.append(...kids.filter(Boolean)); return el; };
const btn = (text, onclick, cls = "") => h("button", {type:"button", className:"btn " + cls, textContent:text, onclick});
const json = (k, d) => { try { return JSON.parse(store.get(k)) ?? d; } catch { return d; } };
const toast = h("div", {id:"toast", hidden:true, role:"status"}); document.body.append(toast);
let timer; const say = m => { toast.textContent = m; toast.hidden = false; clearTimeout(timer); timer = setTimeout(() => toast.hidden = true, 3500); };

/* ===== ألوان القراءة ===== */
const reader = $("#reader"), head = reader.querySelector("header");
const palette = h("div", {id:"palette", hidden:true});
const COLORS = [["تلقائي",""],["أبيض","#ffffff"],["ورقي","#f4ecd8"],["أخضر هادئ","#dcead9"],["وردي","#f8e1e4"],["أزرق ليلي","#111a2e"],["أسود","#000000"]];
function paint(c){
  const vars = ["--bg","--text","--card","--line","--muted"];
  vars.forEach(v => reader.style.removeProperty(v));
  if(/^#[0-9a-f]{6}$/i.test(c)){
    const [r,g,b] = [1,3,5].map(i => parseInt(c.slice(i,i+2),16) / 255).map(x => x <= .03928 ? x/12.92 : ((x+.055)/1.055) ** 2.4);
    const light = .2126*r + .7152*g + .0722*b > .18;
    const set = light ? [c,"#141110","#ffffff","#00000025","#3f3936"] : [c,"#f2eeea","#222222","#ffffff30","#cfc8c3"];
    vars.forEach((v,i) => reader.style.setProperty(v, set[i]));
  }
  store.set("readerBg", c);
}
COLORS.forEach(([name,c]) => { const d = h("button",{type:"button",className:"dot",title:name,ariaLabel:name,onclick:()=>paint(c)}); d.style.background = c || "linear-gradient(135deg,#fff 50%,#222 50%)"; palette.append(d); });
palette.append(h("input",{type:"color",ariaLabel:"لون مخصص",oninput:e=>paint(e.target.value)}));
palette.append(btn("تباعد الأسطر", () => spacing(true)), btn("نوع الخط", () => font(true)));
const art = $("#content");
function spacing(next){ const all=["2","2.4","1.7"]; let i=+store.get("spacing")||0; if(next) i=(i+1)%3; store.set("spacing",i); art.style.lineHeight=all[i]; }
function font(next){ const all=['"Amiri","Noto Naskh Arabic",serif',"system-ui,sans-serif",'Tahoma,sans-serif']; let i=+store.get("font")||0; if(next) i=(i+1)%3; store.set("font",i); art.style.fontFamily=all[i]; }
const progress = h("div",{id:"progress"});
head.append(palette, progress);
head.querySelector(".actions").prepend(h("button",{type:"button",className:"icon",textContent:"🎨",ariaLabel:"لون الخلفية",onclick:()=>palette.hidden=!palette.hidden}));
paint(store.get("readerBg") || ""); spacing(); font();
$("#scroll").addEventListener("scroll", e => { const s=e.target; progress.style.width = 100*s.scrollTop/Math.max(1,s.scrollHeight-s.clientHeight)+"%"; });

/* ===== استئناف القراءة ===== */
const original = window.showChapter;
let opening = true;
window.showChapter = n => {
  const key = "pos_" + book.title;
  if(opening){ opening = false; const saved = +store.get(key) || 0; if(saved > 0 && saved < book.chapters.length){ n = saved; say("تابعنا من حيث توقفت"); } }
  original(n); store.set(key, n); progress.style.width = 0;
};
$("#list").addEventListener("click", e => {
  const hit = e.target.closest(".read"); if(!hit) return;
  opening = true; const b = BOOKS[hit.dataset.id]; store.set("seen_" + (b.id || encodeURIComponent(b.title)), b.chapters.length);
}, true);

/* ===== المفضلة ===== */
let onlyFav = false;
function decorate(){
  const favs = json("favs", []);
  document.querySelectorAll("#list .book").forEach(card => {
    const title = card.querySelector("h2").textContent;
    let b = card.querySelector(".fav");
    if(!b){ b = h("button",{type:"button",className:"fav",ariaLabel:"المفضلة",onclick:()=>{ const f=json("favs",[]); store.set("favs", JSON.stringify(f.includes(title)?f.filter(x=>x!==title):[...f,title])); decorate(); }}); card.querySelector(".info").prepend(b); }
    const on = favs.includes(title), mark = on ? "❤️" : "🤍";
    if(b.textContent !== mark) b.textContent = mark;
    card.toggleAttribute("data-hide", onlyFav && !on);
  });
}
new MutationObserver(decorate).observe($("#list"), {childList:true}); decorate();
$("#favBtn").onclick = e => { onlyFav = !onlyFav; e.currentTarget.textContent = onlyFav ? "❤️" : "🤍"; decorate(); };

/* ===== Firebase: الدخول والنشر ===== */
let fb = null, user = null;
const isAdmin = () => !!(user && CFG.adminEmail && user.emailVerified && user.email === CFG.adminEmail);
const needSetup = "لم يتم إعداد Firebase بعد. أضف الإعدادات في firebase-config.js";
const ready = (async () => {
  if(!CFG.firebase.apiKey) return;
  const [a, au, fs] = await Promise.all(["app","auth","firestore"].map(n => import(SDK + "firebase-" + n + ".js")));
  const app = a.initializeApp(CFG.firebase);
  fb = {au, fs, auth: au.getAuth(app), db: fs.getFirestore(app)};
  au.onAuthStateChanged(fb.auth, u => { user = u; $("#loginBtn").textContent = u ? "خروج" : "دخول Google"; if(!studio.hidden) home(); social(); });
  try{ await loadPublished(); }catch{}
  social(); feature();
})().catch(() => say("تعذر الاتصال بخدمة الحسابات"));
const clean = d => ({
  title:String(d.title||""), author:String(d.author||""), summary:String(d.summary||""), cat:String(d.cat||"أدب"),
  ongoing: d.ongoing === true,
  cover: /^data:image\/(jpeg|png|webp);base64,/.test(d.cover) ? d.cover : "",
  chapters:(Array.isArray(d.chapters)?d.chapters:[]).map(c => ({title:String(c?.title||""), text:String(c?.text||"")}))
});
const readable = d => { const c = clean(d); return {...c, chapters:c.chapters.map(x => ({title:x.title, paragraphs:x.text.split("\n").map(p=>p.trim()).filter(Boolean)}))}; };
const fetchWhere = async (field, value) => (await fb.fs.getDocs(fb.fs.query(fb.fs.collection(fb.db,"books"), fb.fs.where(field,"==",value)))).docs.map(d => ({id:d.id, ...d.data()}));
async function loadPublished(){
  const rows = await fetchWhere("status","published");
  rows.forEach(d => { const b = {...readable(d), id:d.id, uid:d.uid}; if(b.chapters.length) BOOKS.push(b); });
  render();
}
async function login(){
  await ready;
  if(!fb) return say(needSetup);
  try{
    if(user) await fb.au.signOut(fb.auth);
    else await fb.au.signInWithPopup(fb.auth, new fb.au.GoogleAuthProvider());
  }catch(e){ say("تعذر تسجيل الدخول: " + (e.code || e.message)); }
}
$("#loginBtn").onclick = login;

/* ===== الإعجاب وعدد القراء ===== */
const statKey = b => b.id || encodeURIComponent(b.title);
const cache = new Map();   // key -> {reads, likes, mine}
async function fetchStats(key){
  const [stat, total, own, rating] = await Promise.all([
    fb.fs.getDoc(fb.fs.doc(fb.db,"stats",key)),
    fb.fs.getCountFromServer(fb.fs.collection(fb.db,"stats",key,"likes")),
    user ? fb.fs.getDoc(fb.fs.doc(fb.db,"stats",key,"likes",user.uid)) : null,
    fetchRating(key).catch(() => null)
  ]);
  return {reads:stat.exists() ? stat.data().reads : 0, likes:total.data().count, mine:!!own?.exists(), rating};
}
function social(){
  document.querySelectorAll("#list .book").forEach(async card => {
    const b = BOOKS[card.querySelector(".read").dataset.id], key = statKey(b);
    let row = card.querySelector(".social");
    if(!row){
      row = h("div",{className:"row social"}, h("button",{type:"button",className:"btn like",onclick:()=>like(b)}), h("span",{className:"muted reads"}));
      card.querySelector(".read").before(row);
    }
    const draw = () => {
      const v = cache.get(key);
      row.firstChild.textContent = `👍 ${v ? v.likes : ""}`;
      row.firstChild.classList.toggle("main", !!v?.mine);
      row.firstChild.setAttribute("aria-pressed", !!v?.mine);
      row.lastChild.textContent = v ? `👁 ${v.reads} قارئ${v.rating?.n ? ` · ⭐ ${v.rating.avg}` : ""}` : "";
    };
    let badge = card.querySelector(".badge");
    if(!badge){ badge = h("span",{className:"badge"}); card.querySelector(".info h2").after(badge); }
    const seen = +store.get("seen_" + key);
    badge.textContent = seen && b.chapters.length > seen ? "🆕 فصل جديد" : b.ongoing ? "✍️ مستمرة" : "";
    badge.hidden = !badge.textContent;
    draw();
    if(fb){ try{ cache.set(key, await fetchStats(key)); draw(); }catch{} }
  });
}
const busy = new Set();
async function like(b){
  await ready;
  if(!fb) return say(needSetup);
  if(!user) return login();
  const key = statKey(b);
  if(busy.has(key)) return;
  busy.add(key);
  try{
    const ref = fb.fs.doc(fb.db,"stats",key,"likes",user.uid);
    if((await fb.fs.getDoc(ref)).exists()) await fb.fs.deleteDoc(ref);
    else await fb.fs.setDoc(ref, {at:fb.fs.serverTimestamp()});
    social();
  }catch{ say("تعذر تسجيل الإعجاب"); }
  busy.delete(key);
}
// يحتسب القارئ مرة واحدة لكل جهاز، بعد 20 ثانية من القراءة
let readTimer;
$("#list").addEventListener("click", e => {
  const open = e.target.closest(".read"); if(!open) return;
  const b = BOOKS[open.dataset.id], key = statKey(b);
  clearTimeout(readTimer);
  readTimer = setTimeout(async () => {
    await ready;
    if(!fb || $("#reader").hidden || book !== b || store.get("read_" + key)) return;
    try{
      await fb.fs.setDoc(fb.fs.doc(fb.db,"stats",key), {reads:fb.fs.increment(1)}, {merge:true});
      store.set("read_" + key, "1"); social();
    }catch{}
  }, 20000);
});
new MutationObserver(social).observe($("#list"), {childList:true}); social();

/* ===== الملف الشخصي (محفوظ في هذا المتصفح) ===== */
const profileBody = h("div",{className:"wrap"});
const profile = h("div",{className:"sheet",hidden:true,role:"dialog",ariaLabel:"ملفي الشخصي"},
  h("header",{},h("div",{className:"wrap bar"}, h("h2",{textContent:"ملفي الشخصي"}), btn("إغلاق", () => closeProfile()))), profileBody);
document.body.append(profile);
function closeProfile(){ profile.hidden = true; document.body.classList.remove("reading"); }
function applyName(){ const p = json("profile", {}); if(p.name && !$("#commentName").value) $("#commentName").value = p.name.slice(0,40); }
function showProfile(){
  const p = json("profile", {});
  const photo = h("img",{className:"avatar", alt:"صورتي", hidden:!p.photo}); if(p.photo) photo.src = p.photo;
  const file = h("input",{type:"file", accept:"image/*", ariaLabel:"صورة الملف الشخصي", onchange:async e => {
    try{ p.photo = await shrink(e.target.files[0]); photo.src = p.photo; photo.hidden = false; }catch{ say("تعذر قراءة الصورة"); }
  }});
  const name = h("input",{value:p.name || user?.displayName || "", placeholder:"اسمك", maxLength:80});
  const bio = h("textarea",{value:p.bio || "", placeholder:"نبذة عنك", maxLength:300, rows:3});
  const save = btn("حفظ", () => {
    Object.assign(p, {name:name.value.trim(), bio:bio.value.trim()});
    const text = JSON.stringify(p); store.set("profile", text);
    say(store.get("profile") === text ? "حُفظ ملفك ✓" : "⚠️ تعذر الحفظ");
    $("#commentName").value = ""; applyName();
  }, "main");
  const section = (title, books, empty) => [h("h3",{textContent:`${title} (${books.length})`}),
    ...(books.length ? books.map(b => h("div",{className:"work"}, h("b",{textContent:b.title}), btn("اقرأ", () => {
      closeProfile(); document.querySelector(`#list .read[data-id="${BOOKS.indexOf(b)}"]`)?.click();
    }))) : [h("p",{className:"muted",textContent:empty})])];
  const favs = json("favs", []);
  profileBody.replaceChildren(photo, h("label",{textContent:"صورتي"}), file, name, bio, save,
    h("p",{className:"muted",textContent:`${user ? user.email + " · " : ""}مسوداتي: ${json("drafts", []).length}`}),
    ...section("📖 قرأتها", BOOKS.filter(b => store.get("pos_" + b.title) !== null), "لم تبدأ أي رواية بعد"),
    ...section("🔔 كتّاب أتابعهم: رواياتهم", BOOKS.filter(b => json("following", []).includes(authorKey(b))), "تابع كاتبا من صفحة روايته"),
    ...section("❤️ المفضلة", BOOKS.filter(b => favs.includes(b.title)), "أضف رواية بالضغط على القلب"));
  // البطاقات المفلترة تبقى في الصفحة، لذلك يعمل زر «اقرأ» حتى مع البحث بعد مسحه
  $("#search").value = ""; cat = CATS[0]; renderChips(); render();
  profile.hidden = false; document.body.classList.add("reading");
}
$("#writeBtn").before(h("button",{type:"button",className:"icon",textContent:"👤",ariaLabel:"ملفي الشخصي",onclick:showProfile}));
applyName();

/* ===== صفحة الرواية والمشاركة ===== */
const pageBody = h("div",{className:"wrap"});
const page = h("div",{className:"sheet",hidden:true,role:"dialog",ariaLabel:"صفحة الرواية"},
  h("header",{},h("div",{className:"wrap bar"}, h("h2",{textContent:"عن الرواية"}), btn("إغلاق", () => closePage()))), pageBody);
document.body.append(page);
function closePage(){ page.hidden = true; document.body.classList.remove("reading"); }
async function share(b){
  const url = location.href.split(/[?#]/)[0] + "?book=" + encodeURIComponent(b.id || b.title);
  try{
    if(navigator.share) await navigator.share({title:b.title, text:`اقرأ رواية «${b.title}» على rdx books`, url});
    else { await navigator.clipboard.writeText(url); say("نُسخ الرابط ✓"); }
  }catch(e){ if(e.name !== "AbortError") say(url); }
}
function read(b, n){
  closePage(); $("#search").value = ""; cat = CATS[0]; renderChips(); render();
  if(n !== undefined) store.set("pos_" + b.title, n);
  document.querySelector(`#list .read[data-id="${BOOKS.indexOf(b)}"]`)?.click();
}
function showBook(b){
  store.set("seen_" + statKey(b), b.chapters.length); social();
  const pos = store.get("pos_" + b.title);
  pageBody.replaceChildren(...[
    h("img",{className:"big-cover", src:b.cover, alt:"غلاف " + b.title}),
    h("h2",{className:"center", textContent:b.title}),
    h("p",{className:"center muted", textContent:`${b.author} · ${b.cat} · ${b.chapters.length} فصول`}),
    h("p",{textContent:b.summary}),
    b.ongoing && h("p",{className:"muted center",textContent:"✍️ رواية مستمرة، تابع الكاتب لتعرف بالفصول الجديدة"}),
    followBox(b), isAdmin() && btn("⭐ اجعلها الرواية المميزة", () => setFeatured(b)),
    h("div",{className:"row"}, btn(+pos > 0 ? "متابعة القراءة" : "ابدأ القراءة", () => read(b), "main"), btn("🔗 مشاركة", () => share(b))),
    rateBox(b), btn("🚩 إبلاغ عن الرواية", () => report(b)),
    h("h3",{textContent:"الفصول"}),
    ...b.chapters.map((c,i) => btn(c.title || `الفصل ${i+1}`, () => read(b, i)))].filter(Boolean));
  page.hidden = false; page.scrollTop = 0; document.body.classList.add("reading");
}
$("#list").addEventListener("click", e => {
  const hit = e.target.closest(".cover, .info h2"); if(!hit) return;
  showBook(BOOKS[hit.closest(".book").querySelector(".read").dataset.id]);
});
// فتح الرواية مباشرة من رابط المشاركة
ready.finally(() => {
  const wanted = new URLSearchParams(location.search).get("book"); if(!wanted) return;
  const b = BOOKS.find(x => x.id === wanted || x.title === wanted);
  if(b) showBook(b); else say("هذه الرواية غير متاحة");
});

/* ===== الاستماع ===== */
const voice = window.speechSynthesis;
if(voice){
  let playing = false, run = 0;
  const listen = h("button",{type:"button",className:"icon",textContent:"🔊",ariaLabel:"استماع"});
  const stop = () => { playing = false; run++; voice.cancel(); listen.textContent = "🔊"; };
  listen.onclick = () => {
    if(playing) return stop();
    const parts = [...art.querySelectorAll("h2,p")].map(p => p.textContent).filter(t => t.trim());
    const list = voice.getVoices(), arabic = list.find(v => v.lang.toLowerCase().startsWith("ar"));
    if(list.length && !arabic) return say("لا يوجد صوت عربي في هاتفك، أضفه من إعدادات تحويل النص إلى كلام");
    playing = true; listen.textContent = "⏹"; const mine = ++run;
    const next = i => {
      if(mine !== run) return;
      if(i >= parts.length) return stop();
      const u = new SpeechSynthesisUtterance(parts[i]); u.lang = "ar"; if(arabic) u.voice = arabic;
      u.onend = () => next(i+1); u.onerror = () => { if(mine === run){ stop(); say("تعذر تشغيل الصوت"); } };
      voice.speak(u);
    };
    voice.cancel(); next(0);
  };
  head.querySelector(".actions").prepend(listen);
  new MutationObserver(stop).observe(art, {childList:true});
  new MutationObserver(() => { if(reader.hidden) stop(); }).observe(reader, {attributes:true, attributeFilter:["hidden"]});
}

/* ===== الاقتباسات كصورة ===== */
let quote = "";
const quoteBtn = h("button",{type:"button",className:"btn main",id:"quoteBtn",textContent:"🖼 شارك الاقتباس",hidden:true,onclick:()=>makeQuote(quote)});
reader.append(quoteBtn);
document.addEventListener("selectionchange", () => {
  const sel = getSelection(), text = sel.toString().trim();
  if(text && art.contains(sel.anchorNode)){ quote = text; quoteBtn.hidden = false; }
  else setTimeout(() => { if(!getSelection().toString().trim()) quoteBtn.hidden = true; }, 300);
});
async function makeQuote(text){
  if(text.length > 320) return say("اختر اقتباسا أقصر");
  const c = h("canvas",{width:1080,height:1350}), x = c.getContext("2d");
  await document.fonts.load('52px "Amiri"').catch(()=>{});
  x.fillStyle = "#141112"; x.fillRect(0,0,1080,1350);
  x.strokeStyle = "#c9a45c"; x.lineWidth = 4; x.strokeRect(50,50,980,1250);
  x.direction = "rtl"; x.textAlign = "center"; x.fillStyle = "#f4ecd8"; x.font = '52px "Amiri", serif';
  const lines = [""];
  text.split(/\s+/).forEach(w => { const i = lines.length-1, t = lines[i] ? lines[i] + " " + w : w; if(x.measureText(t).width > 860 && lines[i]) lines.push(w); else lines[i] = t; });
  lines.forEach((l,i) => x.fillText(l, 540, 620 - lines.length*45 + i*95));
  x.fillStyle = "#c9a45c"; x.font = '40px "Amiri", serif';
  x.fillText(`«${book.title}» — ${book.author}`, 540, 1160); x.fillText("rdx books", 540, 1240);
  c.toBlob(async blob => {
    const file = new File([blob], "quote.png", {type:"image/png"});
    if(navigator.canShare?.({files:[file]})){ try{ await navigator.share({files:[file]}); return; }catch(e){ if(e.name === "AbortError") return; } }
    const url = URL.createObjectURL(blob); h("a",{href:url,download:"quote.png"}).click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
}

/* ===== دون إنترنت + الخصوصية ===== */
if("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(()=>{});
$("main").append(h("p",{className:"center"}, h("a",{href:"privacy.html",className:"muted",textContent:"سياسة الخصوصية وشروط النشر"})));

/* ===== التقييم ===== */
const sub = (key, name) => fb.fs.collection(fb.db,"stats",key,name);
async function fetchRating(key){
  const docs = (await fb.fs.getDocs(sub(key,"ratings"))).docs;
  const sum = docs.reduce((n,d) => n + d.data().stars, 0);
  return {n:docs.length, avg:docs.length ? (sum/docs.length).toFixed(1) : 0, mine:docs.find(d => d.id === user?.uid)?.data().stars || 0};
}
function rateBox(b){
  const info = h("p",{className:"muted center"});
  const stars = h("div",{className:"stars"}, ...[1,2,3,4,5].map(n => h("button",{type:"button",textContent:"☆",ariaLabel:`${n} من 5`,onclick:async () => {
    await ready;
    if(!fb) return say(needSetup);
    if(!user) return login();
    try{ await fb.fs.setDoc(fb.fs.doc(fb.db,"stats",statKey(b),"ratings",user.uid), {stars:n}); await draw(); social(); }catch{ say("تعذر حفظ التقييم"); }
  }})));
  const draw = async () => {
    await ready; if(!fb) return;
    try{
      const r = await fetchRating(statKey(b));
      [...stars.children].forEach((s,i) => s.textContent = i < r.mine ? "★" : "☆");
      info.textContent = r.n ? `المعدل ${r.avg} من 5 (${r.n} تقييم)` : "كن أول من يقيّم هذه الرواية";
    }catch{}
  };
  draw();
  return h("div",{}, stars, info);
}

/* ===== الإبلاغ ===== */
async function report(b, comment){
  await ready;
  if(!fb) return say(needSetup);
  if(!user) return login();
  const reason = prompt("سبب الإبلاغ:")?.trim(); if(!reason) return;
  try{
    await fb.fs.addDoc(fb.fs.collection(fb.db,"reports"), {uid:user.uid, book:statKey(b), title:b.title.slice(0,120), reason:reason.slice(0,300), comment:comment?.id || "", text:(comment?.text || "").slice(0,600), at:fb.fs.serverTimestamp()});
    say("وصل بلاغك إلى الإدارة ✓");
  }catch{ say("تعذر إرسال البلاغ"); }
}

/* ===== التعليقات المشتركة ===== */
const localComments = window.renderComments;
window.renderComments = async () => {
  if(!fb){ localComments(); return; }
  const box = $("#commentsBox"), list = $("#commentList"), current = book;
  box.hidden = chapter !== current.chapters.length - 1;
  if(box.hidden) return;
  $("#commentName").hidden = !!user;
  list.replaceChildren(h("p",{className:"muted",textContent:"جار تحميل التعليقات…"}));
  try{
    const rows = (await fb.fs.getDocs(sub(statKey(current),"comments"))).docs.map(d => ({id:d.id, ...d.data()}));
    if(book !== current) return;
    rows.sort((a,b) => (b.at?.seconds || 0) - (a.at?.seconds || 0));
    list.replaceChildren(...(rows.length ? rows.map(c => h("div",{className:"work comment"},
      h("div",{}, h("b",{textContent:String(c.name || "قارئ")}), h("p",{textContent:String(c.text || "")})),
      (isAdmin() || c.uid === user?.uid)
        ? btn("حذف", async () => { if(!confirm("حذف التعليق؟")) return; try{ await fb.fs.deleteDoc(fb.fs.doc(fb.db,"stats",statKey(current),"comments",c.id)); window.renderComments(); }catch{ say("تعذر الحذف"); } })
        : btn("🚩", () => report(current, c)))) : [h("p",{className:"muted",textContent:"لا توجد تعليقات بعد. كن أول من يشارك رأيه."})]));
  }catch{ list.replaceChildren(h("p",{className:"muted",textContent:"تعذر تحميل التعليقات"})); }
};
let sending = false;
$("#commentsBox").addEventListener("submit", async e => {
  if(!fb) return;                       // دون Firebase يبقى التعليق محليا
  e.preventDefault(); e.stopPropagation();
  if(!user) return login();
  const text = $("#commentText").value.trim(); if(!text || sending) return;
  sending = true;
  try{
    const name = (json("profile", {}).name || user.displayName || "قارئ").slice(0,80);
    await fb.fs.addDoc(sub(statKey(book),"comments"), {uid:user.uid, name, text:text.slice(0,600), at:fb.fs.serverTimestamp()});
    $("#commentText").value = ""; window.renderComments();
  }catch{ say("تعذر نشر التعليق"); }
  sending = false;
}, true);

/* ===== لوحة المدير ===== */
async function dashboard(){
  heading.textContent = "لوحة المدير";
  body.replaceChildren(btn("→ رجوع", home), h("p",{textContent:"جار التحميل…"}));
  try{
    const all = async name => (await fb.fs.getDocs(fb.fs.collection(fb.db,name))).docs.map(d => ({id:d.id, ...d.data()}));
    const [stats, reports, updates, published, pending] = await Promise.all([all("stats"), all("reports"), all("updates"), fetchWhere("status","published"), fetchWhere("status","pending")]);
    const number = (label, n) => h("div",{className:"work"}, h("b",{textContent:label}), h("span",{textContent:String(n)}));
    body.replaceChildren(btn("→ رجوع", home),
      number("👁 مجموع القراءات", stats.reduce((n,x) => n + (x.reads || 0), 0)),
      number("📚 روايات الكتّاب المنشورة", published.length),
      number("⏳ بانتظار المراجعة (في صفحة الكاتب)", pending.length),
      h("h3",{textContent:`📝 تحديثات بانتظار المراجعة (${updates.length})`}),
      ...updates.map(u => {
        const act = async approve => { try{
          if(approve) await fb.fs.updateDoc(fb.fs.doc(fb.db,"books",u.id), {...clean(u), author:String(u.author), status:"published"});
          await fb.fs.deleteDoc(fb.fs.doc(fb.db,"updates",u.id));
          if(approve){ const b = BOOKS.find(x => x.id === u.id); if(b) Object.assign(b, readable(u)); render(); }
          dashboard();
        }catch{ say("تعذر تنفيذ العملية"); } };
        return workRow(u.title, btn("قراءة",()=>preview(readable(u))), btn("نشر",()=>act(true),"main"), btn("رفض",()=>confirm("رفض التحديث؟") && act(false)));
      }),
      h("h3",{textContent:`🚩 البلاغات (${reports.length})`}),
      ...reports.map(r => {
        const act = async (...refs) => { try{ for(const path of refs) await fb.fs.deleteDoc(fb.fs.doc(fb.db,...path)); dashboard(); }catch{ say("تعذر تنفيذ العملية"); } };
        const b = BOOKS.find(x => statKey(x) === r.book);
        return h("div",{className:"work report"},
          h("div",{}, h("b",{textContent:String(r.title || "")}), h("p",{textContent:"السبب: " + String(r.reason || "")}), r.text && h("p",{className:"muted",textContent:"التعليق: " + String(r.text)})),
          b && btn("عرض", () => { studio.hidden = true; showBook(b); }),
          r.comment && btn("حذف التعليق", () => confirm("حذف التعليق؟") && act(["stats",r.book,"comments",r.comment], ["reports",r.id])),
          b?.id && !r.comment && btn("حذف الرواية", () => confirm("حذف الرواية نهائيا؟") && act(["books",b.id], ["reports",r.id])),
          btn("تجاهل", () => act(["reports",r.id])));
      }));
  }catch{ body.replaceChildren(btn("→ رجوع", home), h("p",{textContent:"تعذر التحميل. تأكد من نشر القواعد الجديدة في Firebase."})); }
}

/* ===== متابعة الكاتب ===== */
const authorKey = b => b.uid || encodeURIComponent(b.author);
const followers = key => fb.fs.collection(fb.db,"follows",key,"by");
function followBox(b){
  const key = authorKey(b);
  const button = btn("➕ متابعة الكاتب", async () => {
    await ready;
    if(!fb) return say(needSetup);
    if(!user) return login();
    button.disabled = true;
    try{
      const ref = fb.fs.doc(fb.db,"follows",key,"by",user.uid), on = (await fb.fs.getDoc(ref)).exists();
      if(on) await fb.fs.deleteDoc(ref); else await fb.fs.setDoc(ref, {at:fb.fs.serverTimestamp()});
      const list = json("following", []).filter(k => k !== key); if(!on) list.push(key);
      store.set("following", JSON.stringify(list));
      await draw();
    }catch{ say("تعذرت المتابعة"); }
    button.disabled = false;
  });
  const draw = async () => {
    await ready; if(!fb) return;
    try{
      const [count, own] = await Promise.all([fb.fs.getCountFromServer(followers(key)), user ? fb.fs.getDoc(fb.fs.doc(fb.db,"follows",key,"by",user.uid)) : null]);
      button.textContent = `${own?.exists() ? "✓ تتابع" : "➕ متابعة"} ${b.author} · ${count.data().count}`;
    }catch{}
  };
  draw();
  return button;
}

/* ===== إحصاءات الكاتب ===== */
async function authorStats(r){
  heading.textContent = "إحصاءات الرواية";
  body.replaceChildren(btn("→ رجوع", home), h("p",{textContent:"جار التحميل…"}));
  try{
    const [s, rating, comments, fans] = await Promise.all([fetchStats(r.id), fetchRating(r.id), fb.fs.getCountFromServer(sub(r.id,"comments")), fb.fs.getCountFromServer(followers(r.uid))]);
    const number = (label, n) => h("div",{className:"work"}, h("b",{textContent:label}), h("span",{textContent:String(n)}));
    body.replaceChildren(btn("→ رجوع", home), h("h3",{textContent:String(r.title)}),
      number("👁 القرّاء", s.reads), number("👍 الإعجابات", s.likes), number("⭐ التقييم", rating.n ? `${rating.avg} (${rating.n})` : "لا يوجد بعد"),
      number("💬 التعليقات", comments.data().count), number("🔔 متابعوك", fans.data().count));
  }catch{ body.replaceChildren(btn("→ رجوع", home), h("p",{textContent:"تعذر التحميل"})); }
}

/* ===== الرواية المميزة ===== */
const hero = h("section",{id:"hero",hidden:true});
$("#list").before(hero);
async function feature(){
  if(!fb) return;
  try{
    const chosen = await fb.fs.getDoc(fb.fs.doc(fb.db,"settings","featured")).catch(() => null);
    let b = chosen?.exists() && BOOKS.find(x => statKey(x) === chosen.data().book);
    let label = "⭐ رواية مميزة";
    if(!b){
      const top = (await fb.fs.getDocs(fb.fs.collection(fb.db,"stats"))).docs.sort((x,y) => (y.data().reads||0) - (x.data().reads||0));
      b = top.map(d => BOOKS.find(x => statKey(x) === d.id)).find(Boolean); label = "🔥 الأكثر قراءة";
    }
    hero.hidden = !b; if(!b) return;
    hero.replaceChildren(h("img",{src:b.cover, alt:""}),
      h("div",{}, h("small",{textContent:label}), h("h2",{textContent:b.title}), h("p",{textContent:b.summary}), btn("اكتشفها", () => showBook(b), "main")));
  }catch{}
}
async function setFeatured(b){
  try{ await fb.fs.setDoc(fb.fs.doc(fb.db,"settings","featured"), {book:statKey(b)}); say("صارت الرواية المميزة ✓"); feature(); }catch{ say("تعذر الحفظ"); }
}

/* ===== مساحة الكاتب ===== */
const body = h("div",{className:"wrap"});
const heading = h("h2",{textContent:"مساحة الكاتب"});
const studio = h("div",{className:"sheet",hidden:true,role:"dialog",ariaLabel:"مساحة الكاتب"},
  h("header",{},h("div",{className:"wrap bar"}, heading, btn("إغلاق", () => { studio.hidden = true; document.body.classList.remove("reading"); }))), body);
document.body.append(studio);
const drafts = () => json("drafts", []);
function keep(d){
  const all = drafts().filter(x => x.key !== d.key); all.unshift(d);
  const text = JSON.stringify(all); store.set("drafts", text);
  return store.get("drafts") === text;
}
const newDraft = () => ({ongoing:false, key:Date.now().toString(36), title:"", author:json("profile", {}).name||user?.displayName||"", summary:"", cat:CATS[1], cover:"", chapters:[{title:"الفصل الأول",text:""}]});
const workRow = (title, ...buttons) => h("div",{className:"work"}, h("b",{textContent:title||"بلا عنوان"}), ...buttons);
function home(){
  heading.textContent = "مساحة الكاتب";
  body.replaceChildren(btn("+ رواية جديدة", () => edit(newDraft()), "main"), h("h3",{textContent:"مسوداتي (محفوظة في هذا الجهاز)"}));
  if(isAdmin()) body.prepend(btn("🛠 لوحة المدير", dashboard));
  drafts().forEach(d => body.append(workRow(d.title, btn("تعديل",()=>edit(d)), btn("حذف",()=>{ if(confirm("حذف المسودة نهائيا؟")){ store.set("drafts",JSON.stringify(drafts().filter(x=>x.key!==d.key))); home(); } }))));
  if(user){ remote("رواياتي المرسلة", "uid", user.uid, false); if(isAdmin()) remote("بانتظار المراجعة", "status", "pending", true); }
  else body.append(h("p",{className:"muted",textContent:"سجّل الدخول بحساب Google لإرسال روايتك للنشر."}), btn("دخول Google", login));
}
async function remote(label, field, value, review){
  const box = h("div",{className:"wrap"}); body.append(box);
  try{
    const rows = await fetchWhere(field, value);
    box.append(h("h3",{textContent:label}));
    rows.forEach(r => {
      const act = async fn => { try{ await fn(fb.fs.doc(fb.db,"books",r.id)); home(); }catch{ say("تعذر تنفيذ العملية"); } };
      box.append(workRow(r.title + (r.status==="published" ? " ✅" : " ⏳"),
        review ? btn("قراءة",()=>preview(readable(r))) : btn("تعديل", async () => {
          let latest = r;
          try{ const u = await fb.fs.getDoc(fb.fs.doc(fb.db,"updates",r.id)); if(u.exists()) latest = u.data(); }catch{}
          edit({...clean(latest), key:r.id, remoteId:r.id});
        }),
        !review && r.status === "published" && btn("📊", () => authorStats(r)),
        review && btn("نشر",()=>act(ref=>fb.fs.updateDoc(ref,{status:"published"})),"main"),
        btn(review?"رفض":"حذف",()=>confirm("تأكيد الحذف؟") && act(ref=>fb.fs.deleteDoc(ref)))));
    });
  }catch{ box.append(h("p",{textContent:"تعذر تحميل: " + label})); }
}
function preview(b){
  if(!b.chapters.length) return;
  book = b; opening = false;
  $("#rTitle").textContent = b.title;
  $("#chapters").replaceChildren(...b.chapters.map((c,i)=>h("option",{value:i,textContent:c.title})));
  studio.hidden = true; setOpen(true); setSize(size); original(0);
  history.pushState({reader:true},"");
  addEventListener("popstate", () => { studio.hidden = false; document.body.classList.add("reading"); }, {once:true});
}
function shrink(file){
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const w = Math.min(360, img.width), c = h("canvas",{width:w, height:Math.round(img.height*w/img.width)}); c.getContext("2d").drawImage(img,0,0,c.width,c.height); URL.revokeObjectURL(url); res(c.toDataURL("image/jpeg",.75)); };
    img.onerror = rej; img.src = url;
  });
}
function edit(d){
  heading.textContent = "المحرر";
  let i = 0, undo = null;
  const status = h("p",{className:"muted"});
  const count = t => t.split(/\s+/).filter(Boolean).length;
  const save = () => {
    status.textContent = `كلمات الفصل: ${count(area.value)} · كل الرواية: ${d.chapters.reduce((n,c)=>n+count(c.text),0)} · ` + (keep(d) ? "حُفظ تلقائيا ✓" : "⚠️ تعذر الحفظ: مساحة الجهاز ممتلئة");
  };
  const input = (key, placeholder, max) => h("input",{value:d[key], placeholder, maxLength:max, oninput:e=>{ d[key]=e.target.value; save(); }});
  const summary = h("textarea",{value:d.summary, placeholder:"ملخص الرواية", maxLength:600, rows:3, oninput:e=>{ d.summary=e.target.value; save(); }});
  const cat = h("select",{ariaLabel:"التصنيف", onchange:e=>{ d.cat=e.target.value; save(); }}, ...CATS.slice(1).map(c=>h("option",{textContent:c})));
  cat.value = d.cat;
  const serial = h("input",{type:"checkbox", checked:!!d.ongoing, onchange:e=>{ d.ongoing=e.target.checked; save(); }});
  const img = h("img",{className:"cover-preview", alt:"الغلاف", hidden:!d.cover}); if(d.cover) img.src = d.cover;
  const cover = h("input",{type:"file", accept:"image/*", ariaLabel:"صورة الغلاف", onchange:async e=>{ try{ d.cover = await shrink(e.target.files[0]); img.src=d.cover; img.hidden=false; save(); }catch{ say("تعذر قراءة الصورة"); } }});
  const list = h("select",{ariaLabel:"الفصل", onchange:e=>show(+e.target.value)});
  const name = h("input",{placeholder:"عنوان الفصل", maxLength:120, oninput:e=>{ d.chapters[i].title=e.target.value; list.options[i].textContent=e.target.value; save(); }});
  const area = h("textarea",{className:"body", dir:"auto", placeholder:"اكتب هنا… كل سطر يصبح فقرة", oninput:()=>{ d.chapters[i].text=area.value; save(); }});
  function show(n){ i=n; undo=null; list.replaceChildren(...d.chapters.map((c,k)=>h("option",{value:k,textContent:c.title||`الفصل ${k+1}`}))); list.value=n; name.value=d.chapters[n].title; area.value=d.chapters[n].text; save(); }
  const change = v => { undo = area.value; area.value = v; d.chapters[i].text = v; save(); };
  const insert = (a, b="") => { const s=area.selectionStart, e=area.selectionEnd; change(area.value.slice(0,s)+a+area.value.slice(s,e)+b+area.value.slice(e)); area.focus(); area.setSelectionRange(s+a.length, e+a.length); };
  const move = step => { const j=i+step; if(j<0||j>=d.chapters.length) return; [d.chapters[i],d.chapters[j]]=[d.chapters[j],d.chapters[i]]; show(j); };
  const tools = h("div",{className:"row"},
    btn("« »",()=>insert("«","»")), btn("—",()=>insert("— ")), btn("؟",()=>insert("؟")), btn("،",()=>insert("،")), btn("***",()=>insert("\n* * *\n")),
    btn("تنظيف المسافات",()=>change(area.value.replace(/[ \t]+/g," ").replace(/ ([،؛؟!.:])/g,"$1").replace(/\n{3,}/g,"\n\n").trim())),
    btn("بحث واستبدال",()=>{ const a=prompt("ابحث عن:"); if(!a) return; const b=prompt("استبدله بـ:"); if(b===null) return; const n=area.value.split(a).length-1; if(n) change(area.value.split(a).join(b)); say(`تم استبدال ${n}`); }),
    btn("تراجع",()=>{ if(undo!==null){ const u=undo; change(u); } }),
    btn("استيراد ملف نصي",()=>h("input",{type:"file",accept:".txt,text/plain",onchange:async e=>change((area.value?area.value+"\n":"")+await e.target.files[0].text())}).click()),
    btn("تصدير الرواية",()=>{ const url=URL.createObjectURL(new Blob([d.title+"\n\n"+d.chapters.map(c=>c.title+"\n\n"+c.text).join("\n\n")],{type:"text/plain"})); h("a",{href:url,download:(d.title||"novel")+".txt"}).click(); setTimeout(()=>URL.revokeObjectURL(url),1000); }));
  const send = btn("إرسال للنشر", async () => {
    await ready;
    if(!fb) return say(needSetup);
    if(!user) return login();
    if(!d.title.trim() || d.chapters.some(c=>!c.text.trim())) return say("أدخل العنوان ونص كل فصل");
    const data = {...clean(d), uid:user.uid, author:(d.author.trim()||user.displayName||"كاتب").slice(0,80), status:"pending", updatedAt:fb.fs.serverTimestamp()};
    if(new TextEncoder().encode(JSON.stringify(data)).length > 950000) return say("الرواية كبيرة جدا، قسّمها إلى جزأين");
    send.disabled = true;
    try{
      if(d.remoteId){
        const current = await fb.fs.getDoc(fb.fs.doc(fb.db,"books",d.remoteId));
        // المنشورة تبقى ظاهرة، والتعديل ينتظر المراجعة على حدة
        const place = current.exists() && current.data().status === "published" ? "updates" : "books";
        await fb.fs.setDoc(fb.fs.doc(fb.db,place,d.remoteId), data);
      }
      else d.remoteId = (await fb.fs.addDoc(fb.fs.collection(fb.db,"books"), data)).id;
      keep(d); say("أُرسلت روايتك للمراجعة ✓");
    }catch{ say("تعذر الإرسال، حاول لاحقا"); }
    send.disabled = false;
  }, "main");
  body.replaceChildren(btn("→ رجوع", home), input("title","عنوان الرواية",120), input("author","اسم الكاتب",80), summary, cat, h("label",{className:"check"}, serial, " رواية على حلقات (مستمرة)"), h("label",{textContent:"صورة الغلاف"}), cover, img,
    h("div",{className:"row"}, list, btn("+ فصل",()=>{ d.chapters.push({title:`الفصل ${d.chapters.length+1}`,text:""}); show(d.chapters.length-1); }), btn("▲",()=>move(-1)), btn("▼",()=>move(1)), btn("حذف الفصل",()=>{ if(d.chapters.length>1 && confirm("حذف هذا الفصل؟")){ d.chapters.splice(i,1); show(Math.max(0,i-1)); } })),
    name, tools, area, status,
    h("div",{className:"row"}, btn("معاينة",()=>preview(readable(d))), send));
  show(0);
}
$("#writeBtn").textContent = "✍️";
$("#writeBtn").onclick = () => { studio.hidden = false; document.body.classList.add("reading"); home(); };
})();
