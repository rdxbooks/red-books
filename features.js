"use strict";
(() => {
if(!CATS.includes("أطفال")) CATS.push("أطفال");
const ICONS = {
  heart:'<path d="M12 20s-8-4.6-8-10.5A4.5 4.5 0 0 1 12 7a4.500 4.500 0 0 1 8 2.500C20 15.400 12 20 12 20z"/>',
  eye:'<path d="M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  star:'<path d="m12 3 2.700 5.700 6.300.800-4.600 4.300 1.200 6.200-5.600-3.100L6.400 20l1.200-6.200L3 9.500l6.300-.800z"/>',
  bookmark:'<path d="M6 4h12v17l-6-4-6 4z"/>',
  tag:'<path d="M3 3h8l10 10-8 8L3 11z"/><circle cx="7.500" cy="7.500" r="1"/>',
  write:'<path d="M12 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-7"/><path d="M18 3l3 3-9 9H9v-3z"/>',
  chat:'<path d="M14 9a2 2 0 0 1-2 2H7l-4 3V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2z"/><path d="M18 9h1a2 2 0 0 1 2 2v10l-4-3h-5a2 2 0 0 1-2-2v-1"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500 19 19M5 19l1.500-1.500M17.500 6.500 19 5"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  books:'<path d="M4 4h4v16H4zM10 4h4v16h-4z"/><path d="m16 5 3.500-1 3 15-3.500 1z"/>',
  bell:'<path d="M6 9a6 6 0 0 1 12 0c0 6 2 8 2 8H4s2-2 2-8"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  send:'<path d="M21 3 3 10l7 3 3 7z"/><path d="m10 13 4-4"/>'
};
const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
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
    if(!card.querySelector(".foot")) return;
    const title = card.querySelector("h2").textContent;
    let b = card.querySelector(".fav");
    if(!b){ b = h("button",{type:"button",className:"fav",ariaLabel:"المفضلة",onclick:()=>{ const f=json("favs",[]); store.set("favs", JSON.stringify(f.includes(title)?f.filter(x=>x!==title):[...f,title])); decorate(); }}); card.querySelector(".foot").append(b); }
    const on = favs.includes(title);
    if(b.getAttribute("aria-pressed") !== String(on)){ b.innerHTML = icon("bookmark"); b.setAttribute("aria-pressed", on); }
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
  au.onAuthStateChanged(fb.auth, u => { user = u; $("#loginBtn").textContent = u ? "خروج" : "دخول"; if(!studio.hidden) home(); social(); if(u) setTimeout(checkNews, 500); });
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
    if(!card.querySelector(".foot")) return;
    const b = BOOKS[card.querySelector(".read").dataset.id], key = statKey(b);
    let row = card.querySelector(".social");
    if(!row){
      row = h("div",{className:"row social"}, h("button",{type:"button",className:"btn like",onclick:()=>like(b)}), h("span",{className:"muted reads"}));
      card.querySelector(".stats").append(row);
    }
    const draw = () => {
      const v = cache.get(key);
      row.firstChild.innerHTML = `${icon("heart")}<b>${v ? Number(v.likes) : ""}</b><span>إعجاب</span>`;
      row.firstChild.classList.toggle("main", !!v?.mine);
      row.firstChild.setAttribute("aria-pressed", !!v?.mine);
      row.lastChild.innerHTML = v ? `${icon("eye")}<b>${Number(v.reads)}</b><span>قراء</span>` + (v.rating?.n ? `${icon("star")}<b>${Number(v.rating.avg)}</b>` : "") : "";
      if(v) card.style.order = -v.reads;
    };
    let badge = card.querySelector(".badge");
    if(!badge){ badge = h("span",{className:"badge"}); card.querySelector(".state").append(badge); }
    const seen = +store.get("seen_" + key);
    badge.textContent = seen && b.chapters.length > seen ? "فصل جديد" : "";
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
    h("p",{className:"center muted", textContent:`${b.author} · ${b.cat} · ${b.pics ? b.pics + " صفحة" : b.chapters.length + " فصول"}`}),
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
  if(b) showBook(b); else if(!classics.some(c => c[1] === wanted)) say("هذه الرواية غير متاحة");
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

/* ===== قصص الأطفال المصورة (StoryWeaver، رخصة CC BY 4.0) ===== */
[["fish", 19, "مغامرة السمكة لطيفة", "Nguon Sakal", "سمكة صغيرة تتشوق للسباحة في المياه العميقة، فهل هي مستعدة لذلك؟ #أطفال #مغامرة", "مُغَامَرَةُ السَّمَكَةِ لَطِيفَةَ (Arabic), translated by أبوالحجاج بشير Abolhajjaj Bashir, published by Education Above All (EAA) (© Education Above All (EAA), 2021) based on the original story ត្រីតូចប្លិកប្លក់ (Khmer), written by Nguon Sakal, illustrated by Seng Visal, published by Room to Read (© Room to Read, 2013) under a CC BY 4.0 license on StoryWeaver. Read, create and translate stories for free on www.storyweaver.org.in"], ["feel", 12, "كيف أشعر؟", "Varsha Seshan", "قلبي يدق، أصرخ، أضحك، أعبس… هل يمكن أن تخبرني كيف أشعر؟ قصة تساعد الطفل على تسمية مشاعره. #أطفال #مشاعر", "كَيْفَ أَشْعُرُ؟ (Arabic), translated by Habiba  Mohamed , published by Education Above All (EAA) (© Education Above All (EAA), 2021) based on the original story How I Feel (English), written by Varsha Seshan, illustrated by Gitanjali Iyer, published by Pratham Books (© Pratham Books, 2020) under a CC BY 4.0 license on StoryWeaver. Read, create and translate stories for free on www.storyweaver.org.in"]].forEach(([key, pages, title, author, summary, credit]) => {
  if(BOOKS.some(b => b.title === title)) return;
  const images = Array.from({length:pages}, (_, i) => `kids-${key}-${String(i+1).padStart(2,"0")}.jpg`);
  BOOKS.push({title, author, cat:"أطفال", summary, cover:`kids-${key}-cover.jpg`, pics:pages, credit,
    chapters:[{title:"القصة", paragraphs:[], images}]});
});
/* ===== كتب من الملك العام: الفهرس هنا، والنص يُحمّل من book-*.json عند فتح الكتاب ===== */
const classics = [
  ["ghassan","فتاة غسان","جرجي زيدان","أدب","رواية تاريخية عن هند الغسانية وحماد، في زمن ظهور الإسلام والصراع بين الروم والفرس. #تاريخ #مغامرة",["الفصل الأول: ملوك غسَّان","الفصل الثاني: فتاة غسَّان","الفصل الثالث: السباق","الفصل الرابع: هند في غرفتها","الفصل الخامس: حمَّاد","الفصل السادس: مدينة بصرى","الفصل السابع: دير بحيراء","الفصل الثامن: الراهب بحيراء","الفصل التاسع: لقاء الحبيبين","الفصل العاشر: النجاة","الفصل الحادي عشر: مسبعة الزرقاء","الفصل الثاني عشر: عبد الله في السجن","الفصل الثالث عشر: هرقل","الفصل الرابع عشر: دعوة الملوك إلى الاسلام","الفصل الخامس عشر: أبو سفيان","الفصل السادس عشر: سيرة صاحب الشريعة الإسلامية","الفصل السابع عشر: عود عبد الله","الفصل الثامن عشر: جواد حمَّاد","الفصل التاسع عشر: عماَّن","الفصل العشرون: غزوة مؤْتة","الفصل الحادي والعشرون: حمَّاد وسلمان","الفصل الثاني والعشرون: عوامل الغيرة","الفصل الثالث والعشرون: هند وأُمها","الفصل الرابع والعشرون: منادي دير نجران","الفصل الخامس والعشرون: التفتيش عن عبد الله","الفصل السادس والعشرون: الخطبة","الفصل السابع والعشرون: كشف السرَّ","الفصل الثامن والعشرون: موقف هائل","الفصل التاسع والعشرون: الاستغراب","الفصل الثلاثون: اليأس من وجود عبد الله","الفصل الحادي والثلاثون: حمَّاد في خيمته","الفصل الثاني والثلاثون: سلمان وأَخبارهُ","الفصل الثالث والثلاثون: وعند جهينة الخبر اليقين","الفصل الرابع والثلاثون: ثعلبة","الفصل الخامس والثلاثون: جبلة والحارث","الفصل السادس والثلاثون: قرطا مارية","الفصل السابع والثلاثون: حمَّاد وآمالهُ","الفصل الثامن والثلاثون: ساعة اللقاء","الفصل التاسع والثلاثون: الوداع","الفصل الأربعون: السفر إلى الحجاز","الفصل الحادي والأربعون: البحيرة","الفصل الثاني والأربعون: آبار بدر","الفصل الثالث والأربعون: سبب الغزوات","الفصل الرابع والأربعون: غزوة بدر الكبرى","الفصل الخامس والأربعون: بكر وخزاعة","الفصل السادس والأربعون: مكة المكرَّمة","الفصل السابع والأربعون: فتح مكة","الفصل الثامن والأربعون: اليأس","مقدمة الجزء الثاني من فتاة غسان","الفصل التاسع والأربعون: المناجاة","الفصل الخمسون: حسَّان بن ثابت الأنصاري","الفصل الحادي والخمسون: اللقاء","الفصل الثاني والخمسون: واقعة مؤْتة","الفصل الثالث والخمسون: يوم الشعانين","الفصل الرابع والخمسون: هند في صرح الغدير","الفصل الخامس والخمسون: هند والقمر","الفصل السادس والخمسون: البشارة","الفصل السابع والخمسون: حمَّاد وهند","الفصل الثامن والخمسون: جبلة","الفصل التاسع والخمسون: قصُّ الشعر","الفصل الستون: كشف السرّ","الفصل الحادي والستون: ملوك الحيرة","الفصل الثاني والستون: مقتل النعمان بن المنذر","الفصل الثالث والستون: السرّ","الفصل الرابع والستون: وقعة ذي فار","الفصل الخامس والستون: دولة الفرس","الفصل السادس والستون: المدائن","الفصل السابع والستون: إيوان كسرى","الفصل الثامن والستون: انس أَم جان","الفصل التاسع والستون: ناسك حوران","الفصل السبعون: انذر القاتل بالقتل","الفصل الحادي والسبعون: البرد والخاتم","الفصل الثاني والسبعون: كل سرّ جاوز الاثنين شاع","الفصل الثالث والسبعون: إن الله مع الصابرين","الفصل الرابع والسبعون: حصون بصرى","الفصل الخامس والسبعون: رومانوس وتراجان","الفصل السادس والسبعون: فتح بصرى","الفصل السابع والسبعون: فتح الحيرة","الفصل الثامن والسبعون: وقعة اليرموك","الفصل التاسع والسبعون: خبر مفاجئ","الفصل الثمانون: هند في دمشق","الفصل الحادي والثمانون: حصار دمشق","الفصل الثاني والثمانون: داخلية دمشق وحال الروم فيها","الفصل الثالث والثمانون: كنيسة ماري يوحنا","الفصل الرابع والثمانون: باب الفرج","الفصل الخامس والثمانون: صلح الشام","الفصل السادس والثمانون: خصام أبي عبيدة وخالد","الفصل السابع والثمانون: الاستطلاع","الفصل الثامن والثمانون: مهمة خطرة","الفصل التاسع والثمانون: خيبة المسعى","الفصل التسعون: سلمان","الفصل الحادي والتسعون: حصار بيت المقدس","الفصل الثاني والتسعون: صلح بيت المقدس","الفصل الثالث والتسعون: الإمام عمر بن الخطاب","الفصل الرابع والتسعون: جبلة بن الايهم","الفصل الخامس والتسعون: مشورة وذكرى","الفصل السادس والتسعون: وقعة القادسية","الفصل السابع والتسعون: ويأتيك بالأخبار من لا تسائلهُ","الفصل الثامن والتسعون: هند في دير هند","الفصل التاسع والتسعون: وادي الفرات","الفصل المائة: الفشل","الفصل الحادي والمائة: فتح المدائن","الفصل الثاني والمائة: أين هند","الفصل الثالث والمائة: أين الشجي من الخلي","الفصل الرابع والمائة: المناجاة","الفصل الخامس والمائة: لقاء هائل","الفصل السادس والمائة: دير هند الصغرى","الفصل السابع والمائة: قران سعيد"]],
  ["majdulin","ماجدولين","ألفونس كار، تعريب المنفلوطي","أدب","قصة حب بين استيفن وماجدولين تُروى في رسائل، بأسلوب المنفلوطي الشهير. #رومانسية #رسائل",["(1) من ماجدولين إلى سوزان","(2) من ماجدولين إلى سوزان","(3) من إدوار إلى استيفن","(4) خواطر استيفن","(5) الحب","(6) الدعوة","(7) الزيارة","(8) المرأة","(9) الحيرة","(10) من سوزان إلى ماجدولين","(11) المكاشفة","(12) النشوة","(13) من استيفن إلى ماجدولين","(14) العهد","(15) من استيفن إلى ماجدولين","(16) البحيرة","(17) من ماجدولين إلى استيفن","(18) من استيفن إلى ماجدولين","(19) من ماجدولين إلى استيفن","(20) من مولر إلى استيفن","(21) حديث","(22) الخبر","(23) الوداع","(24) السفر","(25) من ماجدولين إلى استيفن","(26) من ماجدولين إلى استيفن","(27) من ماجدولين إلى استيفن","(28) من استيفن إلى ماجدولين","(29) حفلة رقص","(30) النفس العالية","(31) النفس الشعرية","(32) من ماجدولين إلى استيفن","(33) من استيفن إلى ماجدولين","(34) الحظ","(35) من ماجدولين إلى استيفن","(36) من استيفن إلى ماجدولين","(37) من أوجين إلى استيفن","(38) من استيفن إلى ماجدولين","(39) من إدوار إلى استيفن","(40) من استيفن إلى إدوار","(41) غرفة استيفن","(42) الطارق الجديد","(43) التضحية","(44) الصداقة","(45) من استيفن إلى ماجدولين","(46) من ماجدولين إلى استيفن","(47) من ماجدولين إلى استيفن","(48) الحياة الجديدة","(49) الفتنة","(50) الملعب","(51) الرجل والمرأة","(52) من استيفن إلى ماجدولين","(53) الدسيسة","(54) من أوجين إلى استيفن","(55) العرس","(56) المريض","(57) الموت","(58) إدوار","(59) سريرة المرأة","(60) الجريدة العسكرية","(61) البيت الجديد","(62) بروتس","(63) من استيفن إلى ماجدولين","(64) من استيفن إلى ماجدولين","(65) من استيفن إلى ماجدولين","(66) من استيفن إلى ماجدولين","(67) من ماجدولين إلى استيفن","(68) من استيفن إلى ماجدولين","(69) الزفاف","(70) الهذيان","(71) اليأس","(72) السعادة","(73) الهدوء","(74) من ماجدولين إلى سوزان","(75) من ماجدولين إلى سوزان","(76) من ماجدولين إلى سوزان","(77) من سوزان إلى ماجدولين","(78) من ماجدولين إلى سوزان","(79) من ماجدولين إلى سوزان","(80) الوحدة النفسية","(81) من سوزان إلى ماجدولين","(82) من ماجدولين إلى سوزان","(83) قلب استيفن","(84) قلب ماجدولين","(85) من ماجدولين إلى سوزان","(86) الغرفة الزرقاء","(87) من ماجدولين إلى سوزان","(88) من ماجدولين إلى سوزان","(89) من ماجدولين إلى سوزان","(90) من فردريك إلى ماجدولين","(91) الجزاء","(92) الدموع الأخيرة","(93) قلب استيفن","(94) الكارثة","(95) من ماجدولين إلى استيفن","(96) المقبرة","(97) بيتهوفن","(98) لحن الموت","(99) النهاية"]],
  ["ajaib","عجائب المخلوقات","جرجي زيدان","أدب","ليست رواية: مقالات مبسطة عن غرائب الإنسان والحيوان والنبات، كُتبت سنة 1912 ومعلوماتها قديمة. #علوم #طبيعة",["الإنسان","القردة","الحيوانات","الميلودون","الزحافات","النمل","الحشرات","الطيور","النبات","متفرقات"]],
  ["fear","الخوف يطارد القرية","إثيل لينا وايت","أدب","رواية غموض وتشويق: رسائل مجهولة تزرع الخوف في قرية هادئة. ترجمة أسماء الطيفي. #غموض #تشويق",["الفصل الأول: الستائر المُسدلة","الفصل الثاني: بيكربونات الصوديوم","الفصل الثالث: النذير","الفصل الرابع: مجهول الهوية","الفصل الخامس: الخوف يطرق الأبواب","الفصل السادس: نزهة في القرية","الفصل السابع: الضيف الإضافي","الفصل الثامن: تسديد الفاتورة","الفصل التاسع: كوفنتري","الفصل العاشر: الخطاب الثاني","الفصل الحادي عشر: التحقيق","الفصل الثاني عشر: تحت الأرض","الفصل الثالث عشر: زهور الكتمان المريضة","الفصل الرابع عشر: اهتزاز الغصن","الفصل الخامس عشر: روميو من لندن","الفصل السادس عشر: الحرف الأول المفقود","الفصل السابع عشر: ساعي البريد يطرق الباب","الفصل الثامن عشر: الفخ","الفصل التاسع عشر: ذيل الحيَّة","الفصل العشرون: لوائح مكتب البريد","الفصل الحادي والعشرون: أيام سعيدة","الفصل الثاني والعشرون: حياة وموت","الفصل الثالث والعشرون: المحامي يكشف الستار","الفصل الرابع والعشرون: رأس الحية","الفصل الخامس والعشرون: مشهد ليلي","الفصل السادس والعشرون: الإنذار الأخير","الفصل السابع والعشرون: طابع البريد","الفصل الثامن والعشرون: الرفقة","الفصل التاسع والعشرون: السخي","الفصل الثلاثون: الظرف","الفصل الحادي والثلاثون: المَخرج","الفصل الثاني والثلاثون: زيارتان","الفصل الثالث والثلاثون: تفسير إيجناتيوس"]],
  ["candide","كنديد","فولتير","أدب","رواية ساخرة عن شاب متفائل تلاحقه المصائب حول العالم. ترجمة عادل زعيتر. #سخرية #فلسفة #كلاسيكيات",["مقدمة المترجم","الجزء الأول - الفصل الأول: كيف نُشِّئ كَنْدِيد في قصرٍ جميل، وطُرِد منه؟","الجزء الأول - الفصل الثاني: ما حدث لكَنْدِيد بين البُلغار","الجزء الأول - الفصل الثالث: كيف نجا كَنْدِيد من البلغار وما وقع له","الجزء الأول - الفصل الرابع: كيف لاقى كَنْدِيد معلِّمه القديم في الفلسفة: الدكتور بنْغلُوس وما وقع له","الجزء الأول - الفصل الخامس: عاصفةٌ وغرقٌ وزلزلةٌ، وما وقع للدكتور بَنْغَلُوس وكَنْدِيد والتعميدي: جاك","الجزء الأول - الفصل السادس: كيف صدر حكم تفتيشيٌّ رائع لمنع الزلازل وكيف جُلِد كَنْدِيد على أَلْيَيْه","الجزء الأول - الفصل السابع: كيف عُنِيَتْ عجوزٌ بكَنْدِيد وكيف وَجَدَ من كان يحبُّ","الجزء الأول - الفصل الثامن: قصة كُونِيغُونْد","الجزء الأول - الفصل التاسع: ما وقَعَ لكُونِيغُونْد وكَنْدِيد وقاضي التفتيش الأكبر ولليهودي","الجزء الأول - الفصل العاشر: كيف وصل كَنْدِيد وكُونِيغُونْد والعجوز إلى قادس في كربٍ شديد، وكيف أبْحَروا","الجزء الأول - الفصل الحادي عشر: قصة العجوز","الجزء الأول - الفصل الثاني عشر: تكملة مصائب العجوز","الجزء الأول - الفصل الثالث عشر: كيف اضْطُرَّ كَنْدِيد إلى الانفصال عن كُونِيغُونْد الحسناء وعن العجوز","الجزء الأول - الفصل الرابع عشر: كيف قُبِل كَنْدِيد وكَكَنْبُو من قِبَل يسوعيِّي البراغْواي","الجزء الأول - الفصل الخامس عشر: كيف قَتل كَنْدِيد أخا كُونِيغُونْد العزيزة؟","الجزء الأول - الفصل السادس عشر: ما وقع للسائحين مع فتاتين وقردين، والمتوحِّشِين الذين يُدعَون الأورِيُّون","الجزء الأول - الفصل السابع عشر: وصول كَنْدِيد وخادمه إلى بلد إلْدُورادو، وما شاهدا فيه","الجزء الأول - الفصل الثامن عشر: ما شاهداه في بلد إلْدُورادُو","الجزء الأول - الفصل التاسع عشر: ما وقعَ لهما في سورينام وكيف تعرَّف كَنْدِيد بمارْتِن؟","الجزء الأول - الفصل العشرون: ما وقع لكَنْدِيد ومارْتِن في البحر","الجزء الأول - الفصل الحادي والعشرون: يدنو كَنْدِيد ومارْتِن من شواطئ فرنسة ويتحاوران","الجزء الأول - الفصل الثاني والعشرون: ما وقعَ لكَنْدِيد ومارْتِن في فرنسة","الجزء الأول - الفصل الثالث والعشرون: ذهاب كَنْدِيد ومارْتِن إلى شواطئ إنكلترة وما رأَيَا هنالك","الجزء الأول - الفصل الرابع والعشرون: باكِت والراهب جيرُفْلِه","الجزء الأول - الفصل الخامس والعشرون: زيارة الشريف البندقي السنيور بوكوكورنته","الجزء الأول - الفصل السادس والعشرون: عشاء كَنْدِيد ومارتن مع ستة من الأجانب، ومن كان هؤلاء؟","الجزء الأول - الفصل السابع والعشرون: سفر كَنْدِيد إلى الآستانة","الجزء الأول - الفصل الثامن والعشرون: ما وقع لكَنْدِيد وكُونِيغُونْد وبَنْغَلُوس ومارتن ... إلخ","الجزء الأول - الفصل التاسع والعشرون: كيف لقي كَنْدِيد كُونِيغُونْد والعجوز؟","الجزء الأول - الفصل الثلاثون: الخاتمة","الجزء الثاني - الفصل الأول: كيف انفصل كَنْدِيد عن زمرته؟ وما نشأ عن ذلك","الجزء الثاني - الفصل الثاني: ما وقع لكَنْدِيد في ذلك المنزل، وكيف خرج منه؟","الجزء الثاني - الفصل الثالث: قبول كَنْدِيد في البلاط، وما عقَبَ ذلك","الجزء الثاني - الفصل الرابع: ما ناله كَنْدِيد من حُظُوات جديدة، ارتقاؤه","الجزء الثاني - الفصل الخامس: كيف كان كَنْدِيد أميرًا كبيرًا، ولكن مع عدم رضاه عن هذا","الجزء الثاني - الفصل السادس: ملاذُّ كَنْدِيد","الجزء الثاني - الفصل السابع: قصة زِيرْزا","الجزء الثاني - الفصل الثامن: اشمئزاز كَنْدِيد، لقاءٌ غير مُنتظَر","الجزء الثاني - الفصل التاسع: كَنْدِيد يفقِد حُظوته، رِحلاتٌ، مغامراتٌ","الجزء الثاني - الفصل العاشر: وصول كَنْدِيد وبَنْغَلُوس إلى شاطئ بحر مرمرة، ما رأيا وما وقع لهما","الجزء الثاني - الفصل الحادي عشر: يُداوِم كَنْدِيد على رحلته، وبأية صفة","الجزء الثاني - الفصل الثاني عشر: يداوِم كَنْدِيد على أسفاره، مغامراتٌ جديدة","الجزء الثاني - الفصل الثالث عشر: قصة زِنوئيد، كيف صار كَنْدِيد عاشقًا لها، ونتائج ذلك","الجزء الثاني - الفصل الرابع عشر: دَوَام غرام كَنْدِيد","الجزء الثاني - الفصل الخامس عشر: وصول فُلهُل، سفرٌ إلى كوبنهاغ","الجزء الثاني - الفصل السادس عشر: كيف وجد كَنْدِيد زوجته مرة أخرى، وكيف خسر خليلته","الجزء الثاني - الفصل السابع عشر: كيف حاول كَنْدِيد أن يقتُل نفسَه من غير أن يفعل وما حدث له في إحدى الحانات","الجزء الثاني - الفصل الثامن عشر: اعتزال كَنْدِيد وكَكَنْبُو في مَلْجٍأ. ما لَقِيا فيه","الجزء الثاني - الفصل التاسع عشر: مُصادَفاتٌ جديدة","الجزء الثاني - الفصل العشرون: بقية مصائب كَنْدِيد، كيف لقي خليلته ثانيةً وماذا كانت النتيجة"]],
  ["fadila","الفضيلة","برناردين دي سان بيير، تعريب المنفلوطي","أدب","رواية «بول وفرجيني» بأسلوب المنفلوطي: طفولة وحب في جزيرة موريس. #رومانسية #كلاسيكيات",["إهداء الرواية","ترجمة المؤلف بقلم محمود خيرت","الفصل الأول: جزيرة موريس","الفصل الثاني: الشيخ","الفصل الثالث: مدام دي لاتور","الفصل الرابع: مرغريت","الفصل الخامس: الحياة الطبيعية","الفصل السادس: حياة الطفولة","الفصل السابع: العزاء","الفصل الثامن: الاستعمار الأوروبي","الفصل التاسع: السعادة","الفصل العاشر: العمل","الفصل الحادي عشر: التاريخ","الفصل الثاني عشر: مِخْدَع فرجيني","الفصل الثالث عشر: ليالي الشتاء","الفصل الرابع عشر: آدم وحواء","الفصل الخامس عشر: الخفقة الأولى","الفصل السادس عشر: الرسالة","الفصل السابع عشر: الوداع","الفصل الثامن عشر: السفر","الفصل التاسع عشر: أوروبا","الفصل العشرون: الطبيعة","الفصل الحادي والعشرون: الحديث","الفصل الثاني والعشرون: السفينة","الفصل الثالث والعشرون: العاصفة","الفصل الرابع والعشرون: الكارثة","الفصل الخامس والعشرون: أحزان بول","الفصل السادس والعشرون: الموت","الفصل السابع والعشرون: الإيمان","الفصل الثامن والعشرون: النهاية","بول وفرجيني"]],
  ["abarat","العبرات","مصطفى لطفي المنفلوطي","أدب","قصص قصيرة حزينة، بعضها من تأليف المنفلوطي وبعضها معرّب. #قصص #كلاسيكيات",["إهداء","اليتيم","الشهداء","الحجاب","الذكرى","الهاوية","الجزاء","العقاب","الضحية"]],
  ["nazarat","النظرات","مصطفى لطفي المنفلوطي","أدب","مقالات في الأدب والأخلاق والمجتمع، في ثلاثة أجزاء. #مقالات #كلاسيكيات",["المقدمة","الغد","الكأس الأولى","الدَّفِينُ الصَّغِير","مناجاة القمر","أين الفضيلة؟","الغَنيُّ والفقير","مدينة السعادة","أيها المحزون","إلى الدَّيْر","الرحمة","رسالة الغفران","عبرة الدهر","أفسدك قومُك","الصدق والكذب","النظَّامون","الحرية","عِبرةُ الهجرة","الإنصاف","المدنية الغربية","يوم الحساب","الشعرة البيضاء","الصياد","الانتحار","الجمال","الكذب","غرفة الأحزان","الشرف","الحب والزواج","الإسلام والمسيحية","أهناءٌ أم عزاء؟","الزوجتان","في سبيل الإحسان","أدب المناظرة","الإحسان في الزواج","لا همجيَّةَ في الإسلام","البخيل","البعوض والإنسان","الجزع","الاتحاد","النبوغ","البائسات","البيان","السريرة","زيدٌ وعمرو","أبو الشمقمق","دورة الفلك","تأبين فولتير","العلماء والجهلاء","الرجل والمرأة","الدعوة","الحياة الذاتية","العَبرَات","دمعة على الإسلام","السياسة","خِدَاعُ العناوين","الإغراق","اللقيطة","الصندوق","الغناء العربي","التوبة","الحسد","الوفاء","خبايا الزوايا","الجامعة الإسلامية","القِمار","الأوصياء","العام الجديد","سحر البيان","الكبرياء","الانتحار","الحياة الشعرية","رباعيات الخيام","إلى تولستوي","مقدمة «مختارات المنفلوطي»","وا رحمتاه!","خطبة الحرب","الإنسانية العامة","أدوار الشعر العربي","حوانيت الأعراض","الرثاء","الشعر","الشهيدتان","الدعاء","ليلة في التمثيل","الكوخ والقصر","على سرير الموت","غدر المرأة","الضاد","سياحة في كتاب","دمعة على الأدب","الصحافة","التماثيل","مدرسة الغرام","أمس واليوم","المرقص","البعث","الرسائل","الكلمات","البيان","الناشئ الفقير","قتيلة الجوع","الأدب الكاذب","إيفون الصغيرة","الملاعب الهزلية","الشيخ علي يوسف","العظمة","الانتقاد","يوم العيد","من الشيوخ إلى الشبان","الموتى","الزهرة الذابلة","الوجهاء","جرجي زيدان","احترام المرأة","الانتقام","الخطبة الصامتة","اللفظ والمعنى","الآداب العامة","المؤتمر الإسلامي","في أكواخ الفقراء","الضمير","الماضي والحاضر","الشيخوخة المتمردة","عجائز بوشنج","الأجواء","الفتاة والبيت","الأربعون"]],
  ["metamorphosis","المسخ","فرانز كافكا","أدب","ذات صباح يستيقظ غريغور سامسا ليجد نفسه قد تحوّل إلى حشرة هائلة. ترجمة آلية عن الأصل الألماني، قيد المراجعة والإتمام.",["الفصل الأول"]]
];
classics.forEach(([file, title, author, cat, summary, titles]) => {
  if(BOOKS.some(b => b.title === title)) return;
  BOOKS.push({title, author, cat, summary, file, cover:`book-${file}.jpg`, chapters:titles.map(t => ({title:t, paragraphs:[]}))});
});
render();
const plainChapter = window.showChapter;
window.showChapter = n => {
  plainChapter(n);
  const b = book; if(!b.file || b.loaded) return;
  const note = h("p",{className:"muted center",textContent:"جار تحميل النص…"});
  art.append(note);
  b.loading ||= fetch(`book-${b.file}.json`).then(r => { if(!r.ok) throw new Error(r.status); return r.json(); })
    .then(all => { b.chapters.forEach((c,i) => c.paragraphs = all[i]?.paragraphs || []); b.loaded = true; })
    .finally(() => b.loading = null);
  b.loading.then(() => { if(book === b && !reader.hidden) window.showChapter(chapter); },
                 () => { note.textContent = "تعذر تحميل النص. تحقق من الاتصال ثم أعد فتح الفصل."; });
};

const textChapter = window.showChapter;
window.showChapter = n => {
  textChapter(n);
  head.querySelectorAll(".actions button").forEach(x => { if(x.textContent === "🔊" || x.textContent === "⏹") x.style.display = book.pics ? "none" : ""; });
  if(!book.pics) return;
  const credit = h("div",{dir:"ltr"},
    h("p",{dir:"ltr",textContent:book.credit}),
    h("p",{dir:"rtl",textContent:"التغيير: حُوّلت صفحات القصة إلى صور للعرض داخل التطبيق."}),
    h("a",{href:"https://creativecommons.org/licenses/by/4.0/",target:"_blank",rel:"noopener",textContent:"CC BY 4.0"}));
  credit.style.cssText = "font-size:13px;line-height:1.6;opacity:.75;margin-top:24px;overflow-wrap:anywhere";
  art.append(h("p",{className:"muted center",textContent:"👆 اضغط على الصورة لتكبيرها، واسحبها يمينا ويسارا"}), ...book.chapters[n].images.map((src,i) => {
    const img = h("img",{src, alt:`${book.title}، صفحة ${i+1}`, loading:"lazy", width:1200, height:848});
    img.style.cssText = "display:block;width:100%;height:auto;margin:0 0 12px;border-radius:10px;background:#fff";
    const frame = h("div",{dir:"ltr"}, img);
    frame.style.overflowX = "auto";
    img.onclick = () => { const big = img.style.width === "100%"; img.style.width = big ? "230%" : "100%"; img.style.maxWidth = big ? "none" : "100%"; };
    return frame;
  }), credit);
};

/* ===== صانع بطاقات الاقتباس ===== */
let quote = "";
const Q = {
  themes:[
    ["بنفسجي كلاسيك","#1a1426","#110d1a","#c084fc","#f3f0f7","#a89bb9"],
    ["ذهبي داكن","#241c0e","#0f0c07","#d4af6a","#f7ecd2","#b9a77f"],
    ["ليل هادئ","#142238","#090f1c","#7fb0e8","#e8f0fb","#93a7c4"],
    ["ورق قديم","#f4e8cb","#e3cfa4","#8a5a2b","#2e2318","#6f5b43"]],
  theme:+store.get("quoteTheme") || 0, size:+store.get("quoteSize") || 56, blob:null, cover:null, run:0
};
const qCanvas = h("canvas",{id:"qCard",width:1080,height:1350,role:"img"});
const qText = h("textarea",{id:"qText",maxLength:400,rows:4,placeholder:"اكتب الاقتباس أو الصقه هنا…",ariaLabel:"نص الاقتباس",oninput:()=>drawQuote()});
const qThemes = h("div",{className:"q-themes"}, ...Q.themes.map((t,i) => {
  const d = h("button",{type:"button",className:"q-theme",textContent:t[0],onclick:()=>{ Q.theme = i; store.set("quoteTheme",i); drawQuote(); }});
  d.style.setProperty("--sw", `linear-gradient(135deg,${t[1]},${t[2]})`); d.style.setProperty("--sa", t[3]); return d;
}));
const resize = step => { Q.size = Math.min(80, Math.max(34, Q.size + step)); store.set("quoteSize",Q.size); drawQuote(); };
const qSheet = h("div",{className:"sheet",id:"quoteSheet",hidden:true,role:"dialog",ariaLabel:"صنع بطاقة اقتباس"},
  h("header",{},h("div",{className:"wrap bar"}, h("h2",{textContent:"صنع بطاقة اقتباس"}), btn("إغلاق", () => qSheet.hidden = true))),
  h("div",{className:"wrap"}, qCanvas, qThemes,
    h("div",{className:"row q-size"}, btn("A-", () => resize(-4)), btn("A+", () => resize(4))),
    qText,
    btn("تحميل ومشاركة البطاقة", () => sendQuote(), "main q-send"),
    btn("نسخ النص فقط", async () => {
      const t = qText.value.trim(); if(!t) return say("اكتب اقتباسا أولا");
      try{ await navigator.clipboard.writeText(`«${t}»\n${book.title} • ${book.author}`); say("نُسخ النص ✓"); }catch{ qText.select(); say("تعذر النسخ، حدد النص وانسخه يدويا"); }
    })));
document.body.append(qSheet);

function wrapLines(x, text, max){
  const out = [];
  text.split("\n").forEach(part => {
    let line = "";
    part.split(/\s+/).filter(Boolean).forEach(w => {
      const t = line ? line + " " + w : w;
      if(x.measureText(t).width <= max) return void (line = t);
      if(line) out.push(line);
      line = w;
      while(x.measureText(line).width > max){ let n = line.length; while(n > 1 && x.measureText(line.slice(0,n)).width > max) n--; out.push(line.slice(0,n)); line = line.slice(n); }
    });
    if(line) out.push(line);
  });
  return out;
}
function box(x, l, t, w, ht, r){ x.beginPath(); x.moveTo(l+r,t); x.arcTo(l+w,t,l+w,t+ht,r); x.arcTo(l+w,t+ht,l,t+ht,r); x.arcTo(l,t+ht,l,t,r); x.arcTo(l,t,l+w,t,r); x.closePath(); }
function drawQuote(){
  const [,from,to,accent,ink,muted] = Q.themes[Q.theme], x = qCanvas.getContext("2d"), font = '"Amiri","Noto Naskh Arabic",serif';
  [...qThemes.children].forEach((d,i) => d.setAttribute("aria-pressed", i === Q.theme));
  const g = x.createLinearGradient(0,0,1080,1350); g.addColorStop(0,from); g.addColorStop(1,to);
  x.fillStyle = g; x.fillRect(0,0,1080,1350);
  // زخارف ناعمة
  x.save(); x.fillStyle = accent; x.globalAlpha = .07;
  [[1040,60,300],[40,1290,340]].forEach(([cx,cy,r]) => { x.beginPath(); x.arc(cx,cy,r,0,7); x.fill(); });
  x.strokeStyle = accent; x.lineWidth = 3; x.globalAlpha = .55; box(x,44,44,992,1262,40); x.stroke();
  x.globalAlpha = .22; box(x,62,62,956,1226,28); x.stroke(); x.restore();
  // الشعار
  x.direction = "ltr"; x.textAlign = "left"; x.font = "800 44px system-ui,sans-serif";
  const a = x.measureText("rdx").width, b = x.measureText(" books").width, left = 540 - (a+b)/2;
  x.fillStyle = accent; x.fillText("rdx", left, 150); x.fillStyle = ink; x.fillText(" books", left+a, 150);
  // علامات الاقتباس
  x.direction = "rtl"; x.textAlign = "center"; x.fillStyle = accent; x.font = `700 200px ${font}`;
  x.fillText("”", 890, 330); x.fillText("“", 190, 1070);
  // النص: يصغر تلقائيا إذا لم تتسع له البطاقة
  const text = qText.value.trim();
  let size = Q.size, lines;
  do { x.font = `${size}px ${font}`; lines = wrapLines(x, text || "اقتباسك يظهر هنا", 840); } while(lines.length * size * 1.75 > 610 && (size -= 2) > 22);
  x.fillStyle = text ? ink : muted;
  const lh = size * 1.75, top = 620 - (lines.length * lh)/2 + lh*.68, shown = lines.slice(0, Math.floor(630/lh));
  shown.forEach((l,i) => x.fillText(l, 540, top + i*lh));
  // الغلاف واسم الرواية
  x.fillStyle = accent; x.globalAlpha = .6; x.fillRect(100,1075,880,2); x.globalAlpha = 1;
  const img = Q.cover, textRight = img ? 830 : 960;
  if(img){
    x.save(); box(x,860,1105,116,174,14); x.clip();
    const s = Math.max(116/img.width, 174/img.height);
    x.drawImage(img, 860 + (116-img.width*s)/2, 1105 + (174-img.height*s)/2, img.width*s, img.height*s); x.restore();
  }
  x.textAlign = img ? "right" : "center"; const tx = img ? textRight : 540;
  x.fillStyle = ink; x.font = `700 46px ${font}`; x.fillText(book.title, tx, 1180, 700);
  x.fillStyle = muted; x.font = `36px ${font}`; x.fillText(book.author, tx, 1245, 700);
  qCanvas.setAttribute("aria-label", `${text} — ${book.title} • ${book.author}`);
  // تجهيز الصورة مسبقا حتى تعمل المشاركة من أول ضغطة
  const mine = ++Q.run; Q.blob = null;
  try{ qCanvas.toBlob(blob => { if(mine === Q.run) Q.blob = blob; }, "image/png"); }catch{}
}
async function sendQuote(){
  if(!qText.value.trim()) return say("اكتب اقتباسا أولا");
  if(!Q.blob) return say("جار تجهيز البطاقة، اضغط مرة أخرى");
  const file = new File([Q.blob], "rdx-quote.png", {type:"image/png"});
  const url = URL.createObjectURL(Q.blob); h("a",{href:url,download:file.name}).click(); setTimeout(()=>URL.revokeObjectURL(url), 2000);
  if(navigator.canShare?.({files:[file]})){ try{ await navigator.share({files:[file]}); }catch(e){ if(e.name !== "AbortError") say("حُفظت الصورة، شاركها من التنزيلات"); } }
  else say("حُفظت الصورة ✓");
}
async function openQuote(text){
  qText.value = text.slice(0,400); Q.cover = null; qSheet.hidden = false; qSheet.scrollTop = 0; drawQuote();
  const b = book;
  if(b.cover){ const img = new Image(); img.onload = () => { if(b === book){ Q.cover = img; drawQuote(); } }; img.src = b.cover; }
  try{ await document.fonts.load('56px "Amiri"', "ابجد"); await document.fonts.load('700 56px "Amiri"', "ابجد"); drawQuote(); }catch{}
}
const quoteBtn = h("button",{type:"button",className:"btn main",id:"quoteBtn",textContent:"❝ صنع بطاقة اقتباس",hidden:true,onclick:()=>{ quoteBtn.hidden = true; openQuote(quote); }});
reader.append(quoteBtn);
head.querySelector(".actions").prepend(h("button",{type:"button",className:"icon",id:"quoteOpen",textContent:"❝",title:"صنع بطاقة اقتباس",ariaLabel:"صنع بطاقة اقتباس",onclick:()=>openQuote(quote)}));
document.addEventListener("selectionchange", () => {
  const sel = getSelection(), text = sel.toString().trim();
  if(text && art.contains(sel.anchorNode)){ quote = text; quoteBtn.hidden = false; }
  else setTimeout(() => { if(!getSelection().toString().trim()) quoteBtn.hidden = true; }, 300);
});
new MutationObserver(() => { quote = ""; quoteBtn.hidden = true; }).observe(art, {childList:true});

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
          r.comment && btn("حذف التعليق", () => confirm("حذف التعليق؟") && act(r.book === "chat" ? ["chat",r.comment] : ["stats",r.book,"comments",r.comment], ["reports",r.id])),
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
  const cat = h("select",{ariaLabel:"التصنيف", onchange:e=>{ d.cat=e.target.value; save(); }}, ...CATS.slice(1).map(c=>h("option",{textContent:c, value:c})));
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
  body.replaceChildren(btn("→ رجوع", home), input("title","عنوان الرواية",120), input("author","اسم الكاتب",80), summary, cat, h("p",{className:"muted",textContent:"للوسوم: اكتبها داخل الملخص، مثل #رعب #رومانسي"}), h("label",{className:"check"}, serial, " رواية على حلقات (مستمرة)"), h("label",{textContent:"صورة الغلاف"}), cover, img,
    h("div",{className:"row"}, list, btn("+ فصل",()=>{ d.chapters.push({title:`الفصل ${d.chapters.length+1}`,text:""}); show(d.chapters.length-1); }), btn("▲",()=>move(-1)), btn("▼",()=>move(1)), btn("حذف الفصل",()=>{ if(d.chapters.length>1 && confirm("حذف هذا الفصل؟")){ d.chapters.splice(i,1); show(Math.max(0,i-1)); } })),
    name, tools, area, status,
    h("div",{className:"row"}, btn("معاينة",()=>preview(readable(d))), send));
  show(0);
}
$("#writeBtn").textContent = "✍️";
$("#writeBtn").onclick = () => { studio.hidden = false; document.body.classList.add("reading"); home(); };

/* ===================== الواجهة الجديدة ===================== */
/* بطاقات Key-Value */
window.renderChips = () => {
  const el = $("#chips");
  el.replaceChildren(...CATS.map(c => { const b = h("button",{type:"button",className:"chip",textContent:c}); b.dataset.cat = c; b.setAttribute("aria-pressed", c === cat); return b; }));
  el.onclick = e => {
    const chip = e.target.closest(".chip"); if(!chip) return;
    cat = chip.dataset.cat;
    el.querySelectorAll(".chip").forEach(x => x.setAttribute("aria-pressed", x === chip));
    render();
  };
  // قسم الأطفال: رابط فقط إلى مكتبة خارجية، دون نسخ محتواها
  let box = $("#kidsBox");
  if(!box){ box = h("p",{id:"kidsBox"}, h("a",{className:"btn",style:"display:block;text-align:center;text-decoration:none",href:"https://www.booktime.org",target:"_blank",rel:"noopener",textContent:"📚 قصص للأطفال في موقع Booktime"})); el.after(box); }
  const show = () => box.hidden = cat !== "أطفال";
  show(); el.addEventListener("click", show);
};
window.render = () => {
  const q = norm($("#search").value);
  const found = BOOKS.map((b,i) => [b,i]).filter(([b]) => (cat === CATS[0] || b.cat === cat) && norm(b.title + " " + b.author + " " + tagsOf(b).join(" ")).includes(q.replace(/^#/, "")));
  const row = (label, value, cls = "") => `<div class="kv"><dt>${label}</dt><dd class="${cls}">${value}</dd></div>`;
  $("#list").innerHTML = found.map(([b,i]) => `
    <div class="book">
      <div class="cover"><img src="${esc(b.cover)}" alt="${esc(b.title)}" loading="lazy"></div>
      <div class="info">
        <h2 dir="auto">${esc(b.title)}</h2>
        <dl>
          ${row("الكاتب", `<bdi>${esc(b.author)}</bdi>`)}
          ${b.pics ? row("الصفحات", b.pics) : row("الفصول", b.chapters.length)}
          ${row("الحالة", `<span class="pill ${b.ongoing ? "on" : ""}">${b.ongoing ? "مستمرة" : "مكتملة"}</span>`, "state")}
          ${row("التصنيف", `${icon("tag")}<span>${esc(b.cat)}</span>`)}
          ${tagsOf(b).length ? row("الوسوم", tagsOf(b).slice(0,2).map(t => `<span class="tagchip">#${esc(t)}</span>`).join("")) : ""}
        </dl>
      </div>
      <p class="summary" dir="auto">${esc(b.summary)}</p>
      <div class="foot">
        <button type="button" class="discover">اكتشفها</button>
        <div class="stats"></div>
        <button type="button" class="read" data-id="${i}" hidden></button>
      </div>
    </div>`).join("") || `<p class="empty">لا توجد نتائج مطابقة.</p>`;
  requestAnimationFrame(() => document.querySelectorAll("#list .summary").forEach(p => p.classList.toggle("more", p.scrollHeight > p.clientHeight + 2)));
};
$("#search").oninput = () => render();
$("#list").addEventListener("click", e => {
  const b = e.target.closest(".discover"); if(b) showBook(BOOKS[b.closest(".book").querySelector(".read").dataset.id]);
});
const heading2 = h("h2",{className:"section",textContent:"الأكثر قراءة"});
$("#list").before(heading2);

/* هيكل التحميل */
const skeleton = h("div",{id:"skeleton",ariaHidden:"true"});
skeleton.innerHTML = '<div class="sk"><i></i><div><b></b><b></b><b></b><b></b></div></div>'.repeat(2);
$("#list").before(skeleton);
document.body.classList.add("loading");
const loaded = () => document.body.classList.remove("loading");
ready.finally(loaded); setTimeout(loaded, 4000);

/* الدردشة الجماعية */
const messages = h("div",{id:"messages",ariaLive:"polite"});
const chatInput = h("input",{placeholder:"اكتب رسالة…",maxLength:500,autocomplete:"off"});
const chatForm = h("form",{id:"chatForm"}, chatInput, h("button",{type:"submit",className:"btn main",ariaLabel:"إرسال"}));
chatForm.lastChild.innerHTML = icon("send");
const chat = h("div",{className:"sheet",id:"chat",hidden:true,role:"dialog",ariaLabel:"الدردشة الجماعية"},
  h("header",{},h("div",{className:"wrap bar"}, h("h2",{textContent:"الدردشة الجماعية"}), btn("إغلاق", () => closeSheets()))), messages, chatForm);
document.body.append(chat);
let unsubscribe = null, lastSent = 0;
const notice = (text, action) => messages.replaceChildren(h("div",{className:"notice"}, h("p",{textContent:text}), action));
async function openChat(){
  chat.hidden = false; document.body.classList.add("reading");
  notice("جار التحميل…");
  await ready;
  unsubscribe?.(); unsubscribe = null;
  if(chat.hidden) return;
  chatForm.hidden = !user;
  if(!fb) return notice(needSetup);
  if(!user) return notice("سجّل الدخول للمشاركة في الدردشة", btn("دخول Google", async () => { await login(); if(user) openChat(); }, "main"));
  const q = fb.fs.query(fb.fs.collection(fb.db,"chat"), fb.fs.orderBy("at","desc"), fb.fs.limit(100));
  unsubscribe = fb.fs.onSnapshot(q, snap => {
    const rows = snap.docs.map(d => ({id:d.id, ...d.data()})).reverse();
    if(!rows.length) return notice("لا توجد رسائل بعد. ابدأ الحديث!");
    messages.replaceChildren(...rows.map(m => {
      const mine = m.uid === user?.uid;
      const time = m.at?.toDate ? m.at.toDate().toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"}) : "";
      return h("div",{className:"msg" + (mine ? " mine" : "")},
        h("b",{textContent:String(m.name || "قارئ")}), h("p",{textContent:String(m.text || ""),dir:"auto"}),
        h("div",{className:"meta"}, h("small",{textContent:time}),
          (mine || isAdmin()) && h("button",{type:"button",textContent:"حذف",onclick:async () => { if(confirm("حذف الرسالة؟")) try{ await fb.fs.deleteDoc(fb.fs.doc(fb.db,"chat",m.id)); }catch{ say("تعذر الحذف"); } }}),
          !mine && h("button",{type:"button",textContent:"إبلاغ",onclick:() => report({id:"chat",title:"الدردشة الجماعية"}, m)})));
    }));
    messages.scrollTop = messages.scrollHeight;
  }, () => notice("تعذر تحميل الدردشة. تأكد من نشر القواعد الجديدة."));
}
chatForm.onsubmit = async e => {
  e.preventDefault();
  const text = chatInput.value.trim(); if(!text || !user || Date.now() - lastSent < 2000) return;
  lastSent = Date.now(); chatInput.value = "";
  try{ await fb.fs.addDoc(fb.fs.collection(fb.db,"chat"), {uid:user.uid, name:(json("profile",{}).name || user.displayName || "قارئ").slice(0,80), text:text.slice(0,500), at:fb.fs.serverTimestamp()}); }
  catch{ chatInput.value = text; say("تعذر إرسال الرسالة"); }
};
new MutationObserver(() => { if(chat.hidden){ unsubscribe?.(); unsubscribe = null; } }).observe(chat, {attributes:true, attributeFilter:["hidden"]});

/* الوسوم: للروايات الأصلية وسوم ثابتة، وللكتّاب ما يكتبونه في الملخص مثل #رعب */
function tagsOf(b){
  const base = {"1000009145.jpg":["نفسي","رومانسي","دراما"], "1000009223.jpg":["رعب","مغامرة","غموض"], "1000009242.png":["رعب","غموض"],
    "1000009255-clean.jpg":["رعب","نفسي","إثارة"], "1000009257.jpg":["خيال_علمي","وجودي","دراما"]}[b.cover] || [];
  const written = (String(b.summary).match(/#[\p{L}\p{M}\p{N}_]+/gu) || []).map(t => t.slice(1));
  return [...new Set([...base, ...written])].slice(0,6);
}

/* المكتبة: كل الكتب */
const grid = h("div",{id:"grid"}), tagBar = h("div",{id:"tagBar"});
const libSearch = h("input",{type:"search",placeholder:"ابحث في المكتبة…",oninput:() => fill()});
const sorter = h("select",{ariaLabel:"الترتيب",onchange:() => fill()},
  ...[["new","الأحدث"],["name","أبجديا"],["read","الأكثر قراءة"]].map(([value,textContent]) => h("option",{value,textContent})));
const libCount = h("p",{className:"muted"});
const library = h("div",{className:"sheet",id:"library",hidden:true,role:"dialog",ariaLabel:"المكتبة"},
  h("header",{},h("div",{className:"wrap bar"}, h("h2",{textContent:"المكتبة"}), btn("إغلاق", () => closeSheets()))),
  h("div",{className:"wrap"}, libSearch, tagBar, sorter, libCount, grid));
document.body.append(library);
let chosenTag = "";
function fill(){
  const q = norm(libSearch.value).replace(/^#/, "");
  const reads = b => cache.get(statKey(b))?.reads || 0;
  const books = BOOKS.filter(b => (!chosenTag || tagsOf(b).includes(chosenTag)) && norm([b.title,b.author,b.cat,...tagsOf(b)].join(" ")).includes(q));
  if(sorter.value === "new") books.reverse();
  else books.sort((a,b) => sorter.value === "name" ? a.title.localeCompare(b.title,"ar") : reads(b) - reads(a));
  libCount.replaceChildren(h("b",{textContent:String(books.length)}), h("span",{textContent:" رواية"}));
  grid.replaceChildren(...books.map(b => h("button",{type:"button",className:"tile",onclick:() => { closeSheets(); showBook(b); }},
    h("img",{src:b.cover,alt:"",loading:"lazy"}), h("b",{textContent:b.title}), h("small",{textContent:b.author}))));
}
function openLibrary(){
  const all = [...new Set(BOOKS.flatMap(tagsOf))];
  tagBar.replaceChildren(...["", ...all].map(t => {
    const c = h("button",{type:"button",className:"chip",textContent:t ? "#" + t : "الكل",onclick:() => { chosenTag = t; openLibrary(); }});
    c.setAttribute("aria-pressed", t === chosenTag); return c;
  }));
  fill(); library.hidden = false; document.body.classList.add("reading");
}

/* الهدف اليومي */
const day = (offset = 0) => new Date(Date.now() - offset*864e5).toLocaleDateString("en-CA");
function goalData(){
  const g = {goal:10, date:day(), secs:0, streak:0, last:"", ...json("goal", {})};
  if(g.date !== day()){ g.date = day(); g.secs = 0; }
  if(g.last !== day() && g.last !== day(1)) g.streak = 0;
  return g;
}
const goalBar = h("i"), goalDone = h("b"), goalTarget = h("b"), streak = h("b");
const goalPick = h("select",{ariaLabel:"الهدف بالدقائق",onchange:e => { const g = goalData(); g.goal = +e.target.value; store.set("goal", JSON.stringify(g)); drawGoal(); }},
  ...[5,10,20,30,60].map(n => h("option",{value:n,textContent:String(n)})));
const goalCard = h("section",{id:"goal"},
  h("div",{className:"row"}, h("strong",{textContent:"🎯 هدف اليوم"}), goalPick, h("span",{textContent:"دقيقة"})),
  h("div",{className:"meter"}, goalBar),
  h("div",{className:"row muted"}, h("span",{textContent:"قرأت:"}), goalDone, h("span",{textContent:"/"}), goalTarget, h("span",{className:"gap"}), h("span",{textContent:"🔥 أيام متتالية:"}), streak));
heading2.before(goalCard);
function drawGoal(){
  const g = goalData(), minutes = Math.floor(g.secs/60);
  goalPick.value = g.goal; goalDone.textContent = minutes; goalTarget.textContent = g.goal; streak.textContent = g.streak;
  goalBar.style.width = Math.min(100, g.secs/(g.goal*60)*100) + "%";
}
setInterval(() => {
  if(reader.hidden || document.visibilityState !== "visible") return;
  const g = goalData(); g.secs += 10;
  if(g.secs >= g.goal*60 && g.last !== g.date){ g.streak = g.last === day(1) ? g.streak + 1 : 1; g.last = g.date; say("🎉 أحسنت! حققت هدف اليوم"); }
  store.set("goal", JSON.stringify(g)); drawGoal();
}, 10000);
drawGoal();

/* ===== الإشعارات ===== */
const newsData = () => ({items:[], books:null, own:{}, admin:{}, ...json("news", {})});
const newsList = h("div",{className:"wrap"});
const newsPage = h("div",{className:"sheet",id:"news",hidden:true,role:"dialog",ariaLabel:"الإشعارات"},
  h("header",{},h("div",{className:"wrap bar"}, h("h2",{textContent:"الإشعارات"}), btn("إغلاق", () => closeSheets()))), newsList);
document.body.append(newsPage);
const count = h("b",{id:"newsCount",hidden:true});
const bell = h("button",{type:"button",id:"bell",ariaLabel:"الإشعارات",onclick:() => { const open = !newsPage.hidden; closeSheets(); if(!open) openNews(); }});
bell.innerHTML = icon("bell"); bell.append(count);
document.querySelector("body>header .bar").append(bell);
function badge(){ const n = newsData().items.filter(x => !x.read).length; count.textContent = n; count.hidden = !n; }
function openNews(){
  const d = newsData();
  const allow = "Notification" in window && Notification.permission === "default" &&
    btn("🔔 تفعيل إشعارات الهاتف", async () => { await Notification.requestPermission(); openNews(); }, "main");
  newsList.replaceChildren(...[allow,
    ...(d.items.length ? d.items.map(x => h("button",{type:"button",className:"work news" + (x.read ? "" : " fresh"),onclick:() => {
      const b = BOOKS.find(y => statKey(y) === x.book); if(b){ closeSheets(); showBook(b); }
    }}, h("b",{textContent:x.text}), h("small",{className:"muted",textContent:new Date(x.at).toLocaleDateString("ar-DZ")})))
      : [h("p",{className:"muted",textContent:"لا توجد إشعارات بعد. تابع كاتبا لتعرف بجديده."})])].filter(Boolean));
  d.items.forEach(x => x.read = true); store.set("news", JSON.stringify(d)); badge();
  newsPage.hidden = false; document.body.classList.add("reading");
}
let checking = false;
async function checkNews(){
  if(checking) return; checking = true;
  try{
    await ready;
    const d = newsData(), fresh = [];
    const add = (text, book = "") => fresh.push({text, book, at:Date.now(), read:false});
    // القرّاء: فصول وروايات جديدة
    const following = json("following", []), favs = json("favs", []), first = !d.books;
    d.books ||= {};
    BOOKS.forEach(b => {
      const key = statKey(b), known = d.books[key], fan = following.includes(authorKey(b));
      if(!first && known === undefined && fan) add(`رواية جديدة من ${b.author}: «${b.title}»`, key);
      else if(known < b.chapters.length && (fan || favs.includes(b.title) || store.get("pos_" + b.title) !== null)) add(`فصل جديد في «${b.title}»`, key);
      d.books[key] = b.chapters.length;
    });
    // الكتّاب: الموافقة والإعجابات والتعليقات
    if(fb && user){
      try{
        const before = d.own[user.uid], now = {};
        for(const r of await fetchWhere("uid", user.uid)){
          const old = before?.[r.id], item = {title:String(r.title), status:r.status, likes:0, comments:0, waiting:false};
          if(r.status === "published"){
            const [likes, comments, update] = await Promise.all([
              fb.fs.getCountFromServer(sub(r.id,"likes")), fb.fs.getCountFromServer(sub(r.id,"comments")),
              fb.fs.getDoc(fb.fs.doc(fb.db,"updates",r.id)).catch(() => null)]);
            Object.assign(item, {likes:likes.data().count, comments:comments.data().count, waiting:!!update?.exists()});
            if(old?.status === "pending") add(`✅ نُشرت روايتك «${item.title}»`, r.id);
            else if(old){
              if(item.likes > old.likes) add(`👍 إعجاب جديد بروايتك «${item.title}»`, r.id);
              if(item.comments > old.comments) add(`💬 تعليق جديد على «${item.title}»`, r.id);
              if(old.waiting && !item.waiting) add(`📝 تمت مراجعة تحديث «${item.title}»`, r.id);
            }
          }
          now[r.id] = item;
        }
        for(const id in before || {}) if(!now[id]) add(`لم تعد روايتك «${before[id].title}» موجودة (رُفضت أو حُذفت)`);
        d.own[user.uid] = now;
        if(isAdmin()){
          const size = async name => (await fb.fs.getDocs(fb.fs.collection(fb.db,name))).docs.length;
          const totals = {pending:(await fetchWhere("status","pending")).length, updates:await size("updates"), reports:await size("reports")};
          if(totals.pending > (d.admin.pending || 0)) add("⏳ رواية جديدة بانتظار موافقتك");
          if(totals.updates > (d.admin.updates || 0)) add("📝 تحديث جديد بانتظار موافقتك");
          if(totals.reports > (d.admin.reports || 0)) add("🚩 بلاغ جديد");
          d.admin = totals;
        }
      }catch{}
    }
    d.items = [...fresh, ...newsData().items].slice(0,50);
    store.set("news", JSON.stringify(d)); badge();
    if(fresh.length && "Notification" in window && Notification.permission === "granted" && "serviceWorker" in navigator){
      const worker = await navigator.serviceWorker.getRegistration();
      worker?.showNotification("rdx books", {body:fresh.length > 1 ? `${fresh[0].text} (+${fresh.length-1})` : fresh[0].text, icon:"icon-192.png", dir:"rtl", tag:"rdx"});
    }
  } finally { checking = false; }
}
ready.finally(() => { setTimeout(checkNews, 1500); setInterval(checkNews, 180000); });
badge();

/* الشريط السفلي */
const sheets = [studio, profile, page, chat, library, newsPage];
function closeSheets(){ sheets.forEach(x => x.hidden = true); document.body.classList.remove("reading"); }
const tab = (name, label, onclick) => { const b = h("button",{type:"button",className:"tab",onclick}); b.innerHTML = `${icon(name)}<span>${label}</span>`; return b; };
const themeBtn = document.querySelector("body>header .theme");
const tabs = {
  library: tab("books","المكتبة", () => { const open = !library.hidden; closeSheets(); if(!open) openLibrary(); }),
  write: tab("write","اكتب", () => { const open = !studio.hidden; closeSheets(); if(!open) $("#writeBtn").click(); }),
  chat: tab("chat","الدردشة الجماعية", () => { const open = !chat.hidden; closeSheets(); if(!open) openChat(); }),
  fav: tab("heart","المفضلة", () => { closeSheets(); $("#favBtn").click(); mark(); scrollTo(0,0); }),
  theme: tab("sun","المظهر", () => themeBtn.click())
};
document.body.append(h("nav",{id:"nav"}, ...Object.values(tabs)));
function mark(){
  tabs.library.classList.toggle("active", !library.hidden);
  tabs.write.classList.toggle("active", !studio.hidden);
  tabs.chat.classList.toggle("active", !chat.hidden);
  tabs.fav.classList.toggle("active", onlyFav && sheets.every(x => x.hidden));
}
sheets.forEach(x => new MutationObserver(mark).observe(x, {attributes:true, attributeFilter:["hidden"]}));

/* الهيدر */
const me = document.querySelector('[aria-label="ملفي الشخصي"]');
me.id = "meBtn"; me.innerHTML = `${icon("user")}<span>ملفي</span>`;
me.onclick = () => { closeSheets(); showProfile(); };
const lang = store.get("lang") || "ar";
const picker = h("select",{id:"lang",ariaLabel:"اللغة",onchange:e => { store.set("lang", e.target.value); location.reload(); }},
  ...[["ar","AR"],["fr","FR"],["en","EN"]].map(([value,textContent]) => h("option",{value,textContent})));
picker.value = lang;
if(!user) $("#loginBtn").textContent = "دخول";
document.querySelector("body>header .bar").append(me, picker);

/* لون شريط المتصفح */
const baseTheme = window.setTheme;
const barColor = () => { if(document.documentElement.dataset.theme === "dark") $('meta[name="theme-color"]').content = "#110d1a"; };
window.setTheme = t => { baseTheme(t); barColor(); };
barColor();

/* تسمية حقول النماذج */
const labelFields = root => new MutationObserver(() => root.querySelectorAll(":scope>input:not([type=file]), :scope>select, :scope>textarea").forEach(f => {
  if(f.previousElementSibling?.className === "key") return;
  f.before(h("span",{className:"key",textContent:f.getAttribute("aria-label") || f.placeholder.split("…")[0]}));
})).observe(root, {childList:true});
labelFields(body); labelFields(profileBody);

/* الترجمة: تترجم نصوص الواجهة فقط، ولا تمس نصوص الروايات والرسائل */
const T = `ملفي|Profil|Profile
خروج|Quitter|Log out
دخول|Connexion|Sign in
دخول Google|Connexion|Sign in
ابحث عن رواية أو كاتب...|Chercher un roman ou un auteur…|Search a novel or author…
ابحث عن رواية أو كاتب…|Chercher un roman ou un auteur…|Search a novel or author…
الكل|Tout|All
صنع بطاقة اقتباس|Créer une carte citation|Make a quote card
❝ صنع بطاقة اقتباس|❝ Créer une carte citation|❝ Make a quote card
بنفسجي كلاسيك|Violet classique|Classic purple
ذهبي داكن|Or sombre|Dark gold
ليل هادئ|Nuit calme|Calm night
ورق قديم|Vieux papier|Old paper
تحميل ومشاركة البطاقة|Télécharger et partager|Download & share
نسخ النص فقط|Copier le texte|Copy text only
غموض|Mystère|Mystery
خيال علمي|Science-fiction|Sci-fi
إثارة|Thriller|Thriller
أدب|Littérature|Literature
أطفال|Enfants|Kids
📚 قصص للأطفال في موقع Booktime|📚 Histoires pour enfants sur Booktime|📚 Children's stories on Booktime
الأكثر قراءة|Les plus lus|Most read
الكاتب|Auteur|Author
الفصول|Chapitres|Chapters
الحالة|Statut|Status
التصنيف|Catégorie|Category
مكتملة|Terminé|Complete
مستمرة|En cours|Ongoing
فصل جديد|Nouveau chapitre|New chapter
اكتشفها|Découvrir|Discover
إعجاب|J’aime|Likes
قراء|lecteurs|readers
اكتب|Écrire|Write
الدردشة الجماعية|Discussion|Group chat
المفضلة|Favoris|Favorites
المظهر|Thème|Theme
تثبيت|Installer|Install
إغلاق|Fermer|Close
عن الرواية|À propos du roman|About the novel
ابدأ القراءة|Commencer|Start reading
متابعة القراءة|Continuer|Continue reading
🔗 مشاركة|🔗 Partager|🔗 Share
🚩 إبلاغ عن الرواية|🚩 Signaler le roman|🚩 Report novel
كن أول من يقيّم هذه الرواية|Soyez le premier à noter|Be the first to rate
⭐ رواية مميزة|⭐ À la une|⭐ Featured
⭐ اجعلها الرواية المميزة|⭐ Mettre à la une|⭐ Feature this novel
اكتب رسالة…|Écrire un message…|Write a message…
سجّل الدخول للمشاركة في الدردشة|Connectez-vous pour discuter|Sign in to chat
لا توجد رسائل بعد. ابدأ الحديث!|Aucun message. Lancez la discussion !|No messages yet. Say hello!
حذف|Supprimer|Delete
إبلاغ|Signaler|Report
جار التحميل…|Chargement…|Loading…
لا توجد نتائج مطابقة.|Aucun résultat.|No results.
مساحة الكاتب|Espace auteur|Writer space
المحرر|Éditeur|Editor
+ رواية جديدة|+ Nouveau roman|+ New novel
مسوداتي (محفوظة في هذا الجهاز)|Mes brouillons (sur cet appareil)|My drafts (on this device)
سجّل الدخول بحساب Google لإرسال روايتك للنشر.|Connectez-vous avec Google pour publier.|Sign in with Google to publish.
رواياتي المرسلة|Mes romans envoyés|My submissions
بانتظار المراجعة|En attente de validation|Pending review
تعديل|Modifier|Edit
قراءة|Lire|Read
نشر|Publier|Publish
رفض|Refuser|Reject
🛠 لوحة المدير|🛠 Administration|🛠 Admin panel
→ رجوع|← Retour|← Back
عنوان الرواية|Titre du roman|Novel title
اسم الكاتب|Nom de l’auteur|Author name
ملخص الرواية|Résumé|Summary
الفصل|Chapitre|Chapter
عنوان الفصل|Titre du chapitre|Chapter title
اكتب هنا… كل سطر يصبح فقرة|Écrivez ici… une ligne = un paragraphe|Write here… one line per paragraph
رواية على حلقات (مستمرة)|Roman en épisodes (en cours)|Serialized novel (ongoing)
صورة الغلاف|Couverture|Cover image
+ فصل|+ Chapitre|+ Chapter
حذف الفصل|Supprimer le chapitre|Delete chapter
معاينة|Aperçu|Preview
إرسال للنشر|Envoyer|Submit
تنظيف المسافات|Nettoyer les espaces|Clean spacing
بحث واستبدال|Rechercher / remplacer|Find & replace
تراجع|Annuler|Undo
استيراد ملف نصي|Importer un texte|Import text
تصدير الرواية|Exporter|Export
ملفي الشخصي|Mon profil|My profile
صورتي|Ma photo|My photo
اسمك|Votre nom|Your name
نبذة عنك|À propos de vous|About you
حفظ|Enregistrer|Save
اقرأ|Lire|Read
سياسة الخصوصية وشروط النشر|Confidentialité et conditions|Privacy and publishing terms
تعليقات القراء على الرواية|Commentaires des lecteurs|Reader comments
نشر التعليق|Publier|Post comment
المكتبة|Bibliothèque|Library
الوسوم|Mots-clés|Tags
ابحث في المكتبة…|Chercher dans la bibliothèque…|Search the library…
الأحدث|Les plus récents|Newest
أبجديا|Alphabétique|A–Z
رواية|romans|novels
🎯 هدف اليوم|🎯 Objectif du jour|🎯 Daily goal
دقيقة|minutes|minutes
قرأت:|Lu :|Read:
🔥 أيام متتالية:|🔥 Série :|🔥 Streak:
الإشعارات|Notifications|Notifications
🔔 تفعيل إشعارات الهاتف|🔔 Activer les notifications|🔔 Enable notifications
لا توجد إشعارات بعد. تابع كاتبا لتعرف بجديده.|Aucune notification. Suivez un auteur.|No notifications yet. Follow a writer.
الصفحات|Pages|Pages
السابق|Précédent|Previous
التالي|Suivant|Next`;
if(lang !== "ar"){
  const k = lang === "fr" ? 1 : 2;
  const dict = new Map(T.split("\n").map(l => l.split("|")).map(p => [p[0], p[k]]));
  const tr = v => { const key = v.trim(); return dict.has(key) ? v.replace(key, () => dict.get(key)) : v; };
  const skip = "#content,#chapters,.msg p,.msg b,.comment p,.summary,#lang,script,style,textarea";
  const walk = node => {
    if(node.nodeType === 3){ if(!node.parentElement?.closest(skip)){ const v = tr(node.data); if(v !== node.data) node.data = v; } return; }
    if(node.nodeType !== 1) return;
    for(const attr of ["placeholder","aria-label"]){ const old = node.getAttribute(attr); if(old && tr(old) !== old) node.setAttribute(attr, tr(old)); }
    if(!node.matches(skip)) node.childNodes.forEach(walk);
  };
  Object.assign(document.documentElement, {dir:"ltr", lang});
  document.querySelectorAll("#content,#commentsBox").forEach(x => x.dir = "rtl");
  walk(document.body);
  new MutationObserver(list => list.forEach(m => m.type === "childList" ? m.addedNodes.forEach(walk) : walk(m.target)))
    .observe(document.body, {childList:true, subtree:true, characterData:true});
}
renderChips(); render();
})();
