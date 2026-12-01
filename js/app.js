/* ============================================================
   Anki UFF — SRS (SM-2) + progresso em JSON no localStorage
   ============================================================ */

const SUBJECTS = [GPMS, REDES, PROJETO];

// resumos em linguagem simples (aba "Resumos"): cada aula pode ter o seu
if (typeof RESUMOS_GPMS !== "undefined"){
  for (const l of GPMS.lessons) if (RESUMOS_GPMS[l.id]) l.resumo = RESUMOS_GPMS[l.id];
}
if (typeof RESUMOS_REDES !== "undefined"){
  for (const l of REDES.lessons) if (RESUMOS_REDES[l.id]) l.resumo = RESUMOS_REDES[l.id];
}
if (typeof RESUMOS_PROJETO !== "undefined"){
  for (const l of PROJETO.lessons) if (RESUMOS_PROJETO[l.id]) l.resumo = RESUMOS_PROJETO[l.id];
}
// múltipla escolha: algumas aulas de exercícios têm questões com alternativas
if (typeof QUIZ_REDES !== "undefined"){
  for (const l of REDES.lessons) if (QUIZ_REDES[l.id]) l.quiz = QUIZ_REDES[l.id];
}
const STORE_KEY = "ankiuff.progress.v1";
const CFG_KEY   = "ankiuff.config.v1";
const DAY = 86400000;

/* ---------- utilidades ---------- */
const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// id estável derivado do texto da pergunta (sobrevive a reordenações)
function hashId(str){
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
  return "c" + (h >>> 0).toString(36);
}
const today = () => { const d = new Date(); d.setHours(0,0,0,0); return d.getTime(); };
const dayKey = ts => new Date(ts).toISOString().slice(0,10);

/* ---------- índice de cartões ---------- */
const CARDS = {};        // id -> {id, q, a, t, lessonId, subjectId}
const LESSON = {};       // lessonId -> {..., subject, cardIds[]}
const SUBJ = {};         // subjectId -> subject

for (const s of SUBJECTS){
  SUBJ[s.id] = s;
  for (const l of s.lessons){
    l.subject = s;
    l.cardIds = [];
    LESSON[l.id] = l;
    for (const c of l.cards){
      const id = hashId(c.q);
      const card = { id, q:c.q, a:c.a, t:c.t || "", lessonId:l.id, subjectId:s.id };
      CARDS[id] = card;
      l.cardIds.push(id);
    }
  }
}

/* ---------- progresso ---------- */
let P = load();
let CFG = loadCfg();

function blank(){
  return { version:1, criado:new Date().toISOString(), atualizado:null, cards:{}, log:{} };
}
function load(){
  try{
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return blank();
    const o = JSON.parse(raw);
    if (!o.cards) o.cards = {};
    if (!o.log)   o.log = {};
    return o;
  }catch(e){ return blank(); }
}
function save(marcar){
  P.atualizado = new Date().toISOString();
  try{ localStorage.setItem(STORE_KEY, JSON.stringify(P)); }
  catch(e){ toast("Não foi possível salvar o progresso"); }
  if (marcar !== false && typeof SYNC !== "undefined") SYNC.marcarSujo();
}
function loadCfg(){
  try{ return Object.assign({novosPorDia:20, tema:"claro"}, JSON.parse(localStorage.getItem(CFG_KEY) || "{}")); }
  catch(e){ return {novosPorDia:20, tema:"claro"}; }
}
function saveCfg(){ localStorage.setItem(CFG_KEY, JSON.stringify(CFG)); }

/* estado de um cartão:
   undefined                 -> novo
   {rep, ef, iv, due, lapses}-> em aprendizado (rep 0 e passos) ou revisão  */
function st(id){ return P.cards[id]; }
function isNew(id){ return !P.cards[id]; }
function isDue(id, now = Date.now()){
  const s = P.cards[id];
  return !!s && s.due <= now;
}
function isLearning(id){ const s = P.cards[id]; return !!s && s.rep === 0; }

/* ---------- SM-2 adaptado (Anki-like) ---------- */
// grade: 1 Errei · 2 Difícil · 3 Bom · 4 Fácil
const LEARN_STEPS = [1, 10];   // minutos

// "Difícil" durante o aprendizado: entre o passo atual e o próximo
function hardMin(step){
  const cur = LEARN_STEPS[Math.min(step, LEARN_STEPS.length-1)];
  const nxt = LEARN_STEPS[Math.min(step+1, LEARN_STEPS.length-1)];
  return Math.max(cur, Math.round((cur + nxt) / 2));
}

function preview(id, grade){
  const s = st(id);
  if (!s || s.rep === 0){
    const step = s ? (s.step || 0) : 0;
    if (grade === 1) return fmtMin(LEARN_STEPS[0]);
    if (grade === 2) return fmtMin(hardMin(step));
    if (grade === 3){
      const nx = step + 1;
      return nx >= LEARN_STEPS.length ? "1 d" : fmtMin(LEARN_STEPS[nx]);
    }
    return "4 d";
  }
  const n = schedule(s, grade, true);
  return fmtDays(n.iv);
}
function fmtMin(m){ return m < 60 ? m + " min" : Math.round(m/60) + " h"; }
function fmtDays(d){
  if (d < 1) return Math.max(1, Math.round(d*24)) + " h";
  if (d < 30) return Math.round(d) + " d";
  if (d < 365) return (d/30).toFixed(d < 60 ? 1 : 0).replace(".0","") + " mes";
  return (d/365).toFixed(1).replace(".0","") + " a";
}

function schedule(s, grade, dry){
  const o = { ef:s.ef, iv:s.iv, rep:s.rep, lapses:s.lapses||0 };
  if (grade === 1){
    o.rep = 0; o.step = 0; o.lapses = o.lapses + 1;
    o.ef = Math.max(1.3, o.ef - 0.2);
    o.iv = LEARN_STEPS[0] / 1440;
    return o;
  }
  // SM-2
  const q = grade === 2 ? 3 : grade === 3 ? 4 : 5;
  o.ef = Math.max(1.3, o.ef + (0.1 - (5-q) * (0.08 + (5-q) * 0.02)));
  o.rep = s.rep + 1;
  if (o.rep === 1)      o.iv = 1;
  else if (o.rep === 2) o.iv = 6;
  else                  o.iv = s.iv * o.ef;
  if (grade === 2) o.iv = Math.max(1, o.iv * 0.7);
  if (grade === 4) o.iv = o.iv * 1.25;
  o.iv = Math.min(o.iv, 365 * 3);
  return o;
}

function answer(id, grade){
  const now = Date.now();
  let s = st(id);

  if (!s || s.rep === 0){                       // novo ou em aprendizado
    let step = s ? (s.step || 0) : 0;
    const ef = s ? s.ef : 2.5;
    const lapses = s ? (s.lapses || 0) : 0;
    if (grade === 1){
      s = { rep:0, step:0, ef:Math.max(1.3, ef - 0.2), iv:0, due:now + LEARN_STEPS[0]*60000, lapses:lapses+1 };
    } else if (grade === 2){
      s = { rep:0, step, ef, iv:0, due:now + hardMin(step)*60000, lapses };
    } else if (grade === 3){
      const nx = step + 1;
      if (nx >= LEARN_STEPS.length) s = { rep:1, step:0, ef, iv:1, due:today() + DAY, lapses };
      else s = { rep:0, step:nx, ef, iv:0, due:now + LEARN_STEPS[nx]*60000, lapses };
    } else {
      s = { rep:1, step:0, ef:ef + 0.1, iv:4, due:today() + 4*DAY, lapses };
    }
  } else {                                      // revisão
    const n = schedule(s, grade, false);
    s = { rep:n.rep, step:0, ef:n.ef, iv:n.iv, due:today() + Math.round(n.iv)*DAY, lapses:n.lapses };
  }

  s.visto = now;
  P.cards[id] = s;

  const k = dayKey(now);
  P.log[k] = (P.log[k] || 0) + 1;
  save();
}

/* ---------- contagens ---------- */
function countsFor(cardIds){
  const now = Date.now();
  let novos = 0, revisar = 0, aprendidos = 0, maduros = 0;
  for (const id of cardIds){
    const s = st(id);
    if (!s){ novos++; continue; }
    if (s.due <= now) revisar++;
    if (s.rep >= 1){ aprendidos++; if (s.iv >= 21) maduros++; }
  }
  return { total:cardIds.length, novos, revisar, aprendidos, maduros,
           pct: cardIds.length ? Math.round(aprendidos / cardIds.length * 100) : 0 };
}
const allIds = () => Object.keys(CARDS);
function subjIds(sid){ return SUBJ[sid].lessons.flatMap(l => l.cardIds); }

/* ---------- fila de estudo ---------- */
let Q = { ids:[], i:0, revealed:false, origem:null, feitos:0, inicio:0, acertos:0 };

function buildQueue(cardIds, modo){
  const now = Date.now();
  const learn = [], rev = [], novos = [];
  for (const id of cardIds){
    const s = st(id);
    if (!s) novos.push(id);
    else if (s.due <= now){ (s.rep === 0 ? learn : rev).push(id); }
  }
  if (modo === "tudo"){
    const resto = cardIds.filter(id => st(id) && st(id).due > now);
    return shuffle([...learn, ...rev, ...novos, ...resto]);
  }
  rev.sort((a,b) => st(a).due - st(b).due);
  const lim = CFG.novosPorDia > 0 ? novos.slice(0, CFG.novosPorDia) : novos;
  return [...learn, ...shuffle([...rev, ...lim])];
}
function shuffle(a){
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--){ const j = (Math.random()*(i+1))|0; [a[i],a[j]] = [a[j],a[i]]; }
  return a;
}

/* ============================================================
   RENDER
   ============================================================ */
let VIEW = "home";

/* helpers de animação --------------------------------------- */
const raf = fn => (typeof requestAnimationFrame === "function" ? requestAnimationFrame(fn) : setTimeout(fn, 16));
const reduced = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
function buzz(ms){ try{ navigator.vibrate && navigator.vibrate(ms); }catch(e){} }

/* profundidade das telas, para saber se a transição vai ou volta */
const DEPTH = { home:0, subject:1, study:2, read:2, quiz:2 };

function go(view, opts){
  const back = DEPTH[view] < DEPTH[VIEW];
  VIEW = view;
  $$(".view").forEach(v => v.classList.remove("on", "nav-fwd", "nav-back"));
  const el = $("#v-" + view);
  el.classList.add("on");
  window.scrollTo(0, 0);
  if (view === "home")    renderHome();
  if (view === "subject") renderSubject(opts.sid);
  if (view === "study")   startStudy(opts);
  if (view === "read")    renderRead(opts.id);
  if (view === "quiz")    startQuiz(opts);
  el.classList.add(back ? "nav-back" : "nav-fwd");
}

/* números que sobem de 0 até o valor final */
function countUp(el, to, ms){
  if (!el || reduced() || to <= 0){ if (el) el.textContent = to; return; }
  const t0 = Date.now();
  (function tick(){
    const p = Math.min(1, (Date.now() - t0) / ms);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(to * eased);
    if (p < 1) raf(tick);
  })();
}
function animateNumbers(scope){
  $$("[data-count]", scope).forEach((el, i) => {
    const to = +el.dataset.count;
    el.textContent = "0";
    setTimeout(() => countUp(el, to, 620), 90 + i * 55);
  });
}

/* ---------- saudação ---------- */
function saudacao(){
  const hora = new Date().getHours();
  if (hora < 5)  return "Boa madrugada";
  if (hora < 12) return "Bom dia";
  if (hora < 18) return "Boa tarde";
  return "Boa noite";
}

/* ---------- HOME ---------- */
function renderHome(){
  setTop({ title:"Meus baralhos", sub:"UFF · Instituto de Computação", back:false });

  const ids = allIds();
  const c = countsFor(ids);
  const hoje = P.log[dayKey(Date.now())] || 0;

  let h = `
  <div class="hero">
    <div class="masthead">Anki UFF</div>
    <div class="dateline">
      <span>GPMS</span><span>Redes</span><span>Projeto</span><span>UFF</span>
    </div>
    <h1>${saudacao()}</h1>
    <p>${c.total} cartões · ${c.aprendidos} já aprendidos</p>
  </div>
  <div class="duebar">
    <div class="duechip new"><b data-count="${c.novos}">${c.novos}</b><span>Novos</span></div>
    <div class="duechip rev"><b data-count="${c.revisar}">${c.revisar}</b><span>A revisar</span></div>
    <div class="duechip done"><b data-count="${hoje}">${hoje}</b><span>Hoje</span></div>
  </div>`;

  if (c.novos + c.revisar > 0){
    h += `<div style="margin:16px 0 4px"><button class="btn primary" data-act="studyall">Estudar hoje (${c.revisar + Math.min(c.novos, CFG.novosPorDia || c.novos)})</button></div>`;
  }

  h += `<div class="sectitle">Matérias</div>`;
  SUBJECTS.forEach((s, i) => {
    const sc = countsFor(subjIds(s.id));
    h += `
    <button class="subj rise" data-sid="${s.id}"
      style="--c1:${s.cor};--c2:${s.cor2};animation-delay:${170 + i*70}ms">
      <div class="subj-top">
        <div class="subj-ico">${s.icone}</div>
        <div style="min-width:0">
          <div class="subj-name">${s.nomeLongo}</div>
          <div class="subj-meta">${s.codigo} · ${s.lessons.length} aulas · ${sc.total} cartões</div>
        </div>
        <div class="subj-arrow">›</div>
      </div>
      <div class="subj-foot">
        <div class="bar"><i style="width:${sc.pct}%"></i></div>
        <div class="pct">${sc.pct}%</div>
      </div>
      <div class="badges">
        ${sc.novos   ? `<span class="badge new">${sc.novos} novos</span>` : ""}
        ${sc.revisar ? `<span class="badge rev">${sc.revisar} a revisar</span>` : ""}
        ${!sc.novos && !sc.revisar ? `<span class="badge">em dia</span>` : ""}
        <span class="badge">${sc.maduros} maduros</span>
      </div>
    </button>`;
  });
  const root = $("#v-home");
  root.innerHTML = h;
  animateNumbers(root);
  growBars(root);
}

/* barras crescem de 0 até o valor ao entrar na tela */
function growBars(scope){
  const bars = $$(".bar > i", scope);
  if (!bars.length) return;
  if (reduced()) return;
  bars.forEach(b => { b.dataset.w = b.style.width; b.style.width = "0%"; });
  setTimeout(() => bars.forEach(b => { b.style.width = b.dataset.w; }), 120);
}

/* ---------- MATÉRIA ---------- */
let SUBJ_ATUAL = null;
let SUBJ_TAB = "baralhos";          // "baralhos" | "resumos"
let READ_ID = null;

/* tempo de leitura estimado do resumo de uma aula (~190 palavras/min) */
function readMin(l){
  const palavras = l.resumo.html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(palavras / 190));
}

function renderSubject(sid){
  SUBJ_ATUAL = sid;
  const s = SUBJ[sid];
  setTop({ title:s.nome, sub:s.nomeLongo, back:"home" });
  const sc = countsFor(subjIds(sid));
  const temResumos = s.lessons.some(l => l.resumo);
  if (!temResumos) SUBJ_TAB = "baralhos";

  let h = `<div class="hero">
    <div class="dateline"><span>${s.codigo}</span><span>${s.lessons.length} aulas</span></div>
    <h1>${s.nomeLongo}</h1>
    <p>${s.prof}</p>
  </div>
  <div class="duebar">
    <div class="duechip new"><b data-count="${sc.novos}">${sc.novos}</b><span>Novos</span></div>
    <div class="duechip rev"><b data-count="${sc.revisar}">${sc.revisar}</b><span>A revisar</span></div>
    <div class="duechip done"><b>${sc.pct}%</b><span>Aprendido</span></div>
  </div>`;

  if (sc.novos + sc.revisar > 0){
    h += `<div style="margin:16px 0 4px"><button class="btn primary" style="--c1:${s.cor};--c2:${s.cor2}"
      data-act="study" data-scope="subject" data-id="${sid}">Estudar a matéria toda</button></div>`;
  }

  const nQuiz = s.lessons.reduce((n, l) => n + (l.quiz ? l.quiz.length : 0), 0);
  if (nQuiz){
    h += `<div style="margin:10px 0 4px"><button class="btn" data-act="quiz" data-scope="subject" data-id="${sid}">
      🎯 Múltipla escolha · todos os exercícios (${nQuiz})</button></div>`;
  }

  // abas: só aparecem quando a matéria tem pelo menos um resumo escrito
  if (temResumos){
    h += `
    <div class="tabs" role="tablist" style="--c1:${s.cor}">
      <button role="tab" data-act="tab" data-tab="baralhos" class="${SUBJ_TAB === "baralhos" ? "on" : ""}"
        aria-selected="${SUBJ_TAB === "baralhos"}">Baralhos</button>
      <button role="tab" data-act="tab" data-tab="resumos" class="${SUBJ_TAB === "resumos" ? "on" : ""}"
        aria-selected="${SUBJ_TAB === "resumos"}">Resumos</button>
    </div>`;
  }
  h += `<div id="subj-body"></div>`;

  const root = $("#v-subject");
  root.innerHTML = h;
  renderSubjBody(s);
  animateNumbers(root);
}

/* conteúdo da aba ativa da matéria */
function renderSubjBody(s){
  const el = $("#subj-body");
  if (!el) return;
  el.innerHTML = SUBJ_TAB === "resumos" ? resumosList(s) : lessonsList(s);
  growBars(el);
}

/* aba Baralhos: uma ficha por aula, com cartões e botões de estudo */
function lessonsList(s){
  let h = `<div class="sectitle">Aulas</div>`;
  s.lessons.forEach((l, i) => {
    const lc = countsFor(l.cardIds);
    const pend = lc.novos + lc.revisar;
    h += `
    <div class="lesson rise ${pend ? "" : "done"}"
      style="--c1:${s.cor};--c2:${s.cor2};animation-delay:${60 + i*45}ms">
      <div class="lsn-top">
        <span class="lsn-tag">${l.nome}</span>
        <span class="lsn-title">${l.titulo}</span>
        ${pend ? "" : `<span class="lsn-check">✓</span>`}
      </div>
      <div class="lsn-foot">
        <div class="bar"><i style="width:${lc.pct}%"></i></div>
        <div class="pct">${lc.pct}%</div>
      </div>
      <div class="badges" style="margin-bottom:13px">
        <span class="badge">${lc.total} cartões</span>
        ${lc.novos   ? `<span class="badge new">${lc.novos} novos</span>` : ""}
        ${lc.revisar ? `<span class="badge rev">${lc.revisar} a revisar</span>` : ""}
        ${!pend ? `<span class="badge">em dia</span>` : ""}
      </div>
      ${l.resumo ? `<button class="btn small" style="margin-bottom:10px" data-act="read" data-id="${l.id}">📖 Ler o resumo · ${readMin(l)} min</button>` : ""}
      ${l.quiz ? `<button class="btn small" style="margin-bottom:10px" data-act="quiz" data-scope="lesson" data-id="${l.id}">🎯 Múltipla escolha · ${l.quiz.length} questões</button>` : ""}
      <div class="btnrow">
        <button class="btn small ${pend ? "primary" : ""}" style="--c1:${s.cor};--c2:${s.cor2}"
          data-act="study" data-scope="lesson" data-id="${l.id}">${pend ? "Estudar ("+pend+")" : "Estudar"}</button>
        <button class="btn small" data-act="study" data-scope="lesson" data-id="${l.id}" data-modo="tudo">Revisar tudo</button>
      </div>
    </div>`;
  });
  return h;
}

/* aba Resumos: as aulas que têm explicação escrita */
function resumosList(s){
  const com = s.lessons.filter(l => l.resumo);
  const sem = s.lessons.length - com.length;
  let h = `<div class="sectitle">Resumos das aulas</div>`;
  com.forEach((l, i) => {
    h += `
    <button class="lesson rise" data-act="read" data-id="${l.id}"
      style="--c1:${s.cor};--c2:${s.cor2};animation-delay:${60 + i*55}ms">
      <div class="lsn-top">
        <span class="lsn-tag">${l.nome}</span>
        <span class="lsn-title">${l.titulo}</span>
      </div>
      <p class="lsn-sum">${l.resumo.resumo}</p>
      <div class="badges">
        <span class="badge">📖 ${readMin(l)} min de leitura</span>
        <span class="badge">${l.cardIds.length} cartões</span>
      </div>
    </button>`;
  });
  if (sem > 0){
    h += `<p class="empty">As outras ${sem} ${sem === 1 ? "aula ainda não tem" : "aulas ainda não têm"} resumo escrito — por enquanto só os cartões.</p>`;
  }
  return h;
}

/* ---------- LEITURA (resumo de uma aula) ---------- */
function renderRead(id){
  READ_ID = id;
  const l = LESSON[id], s = l.subject;
  const lc = countsFor(l.cardIds);
  const pend = lc.novos + lc.revisar;
  setTop({ title:s.nome + " · " + l.nome, sub:"Resumo da aula", back:"read-close" });
  $("#v-read").innerHTML = `
  <div style="--c1:${s.cor};--c2:${s.cor2}">
    <div class="hero">
      <div class="dateline"><span>${s.codigo}</span><span>${l.nome}</span><span>${readMin(l)} min de leitura</span></div>
      <h1>${l.titulo}</h1>
    </div>
    <article class="read">${l.resumo.html}</article>
    <button class="btn primary" data-act="study" data-scope="lesson" data-id="${l.id}"
      ${pend ? "" : `data-modo="tudo"`}>${pend ? "Estudar os cartões desta aula (" + pend + ")" : "Revisar os cartões desta aula"}</button>
  </div>`;
}
function closeRead(){
  const l = LESSON[READ_ID];
  go("subject", { sid: l ? l.subject.id : SUBJ_ATUAL });
}

/* ---------- ESTUDO ---------- */
function startStudy(o){
  let ids, titulo, sub, cor = "var(--accent)", cor2 = "var(--accent-2)";
  if (o.scope === "lesson"){
    const l = LESSON[o.id];
    ids = l.cardIds; titulo = l.subject.nome + " · " + l.nome; sub = l.titulo;
    cor = l.subject.cor; cor2 = l.subject.cor2; Q.origem = { view:"subject", sid:l.subject.id };
  } else if (o.scope === "subject"){
    const s = SUBJ[o.id];
    ids = subjIds(o.id); titulo = s.nome; sub = "Todas as aulas";
    cor = s.cor; cor2 = s.cor2; Q.origem = { view:"subject", sid:o.id };
  } else {
    ids = allIds(); titulo = "Revisão geral"; sub = "Todas as matérias";
    Q.origem = { view:"home" };
  }
  Q.ids = buildQueue(ids, o.modo);
  Q.i = 0; Q.revealed = false; Q.feitos = 0; Q.acertos = 0; Q.inicio = Date.now();
  Q.total = Q.ids.length; Q.cor = cor; Q.cor2 = cor2;
  Q.shell = false;
  setTop({ title:titulo, sub, back:"close" });
  drawStudy(true);
}

/* estrutura fixa da sessão — desenhada uma vez, para que a barra
   de progresso e os contadores possam transicionar em vez de piscar */
function studyShell(){
  $("#v-study").innerHTML = `
  <div class="studywrap" style="--c1:${Q.cor};--c2:${Q.cor2}">
    <div class="progline">
      <div class="bar"><i id="s-bar" style="width:0%"></i></div>
      <div class="counts" id="s-counts">
        <i class="c-new">0</i><i class="c-lrn">0</i><i class="c-rev">0</i>
      </div>
    </div>
    <div id="s-card"></div>
    <div class="answers" id="s-ans"></div>
    <div class="studyfoot">
      <button class="linkbtn" data-act="skip">Pular →</button>
      <button class="linkbtn" data-act="reset-card">Zerar este cartão</button>
    </div>
  </div>`;
  Q.shell = true;
}

function drawStudy(animar){
  if (Q.i >= Q.ids.length){ drawDone(); return; }
  if (!Q.shell) studyShell();

  const id = Q.ids[Q.i];
  const c = CARDS[id];
  const s = st(id);
  const estado = !s ? ["state-new","Novo"] : s.rep === 0 ? ["state-lrn","Aprendendo"] : ["state-rev","Revisão"];

  $("#s-card").innerHTML = `
    <div class="card${animar ? " in" : ""}">
      <div class="card-head">
        <span class="chip ${estado[0]}">${estado[1]}</span>
        <span class="chip">${LESSON[c.lessonId].nome}</span>
        ${c.t ? `<span class="chip topic">${c.t}</span>` : ""}
      </div>
      <div class="qa">
        <div class="q">${c.q}</div>
        ${figHTML(c.lessonId, c.t)}
        ${Q.revealed ? `<div class="divider"></div><div class="a">${c.a}</div>` : ""}
      </div>
    </div>`;

  $("#s-ans").innerHTML = Q.revealed ? gradeButtons(id)
    : `<button class="btn primary" data-act="reveal">Mostrar resposta</button>`;

  updateProgress();
}

function gradeButtons(id){
  return `
  <div class="grade">
    <button class="gbtn g1" data-grade="1"><b>Errei</b><span>${preview(id,1)}</span></button>
    <button class="gbtn g2" data-grade="2"><b>Difícil</b><span>${preview(id,2)}</span></button>
    <button class="gbtn g3" data-grade="3"><b>Bom</b><span>${preview(id,3)}</span></button>
    <button class="gbtn g4" data-grade="4"><b>Fácil</b><span>${preview(id,4)}</span></button>
  </div>`;
}

/* atualiza barra e contadores no lugar, com pulso no que mudou */
function updateProgress(){
  let nNew = 0, nLrn = 0, nRev = 0;
  for (let k = Q.i; k < Q.ids.length; k++){
    const x = st(Q.ids[k]);
    if (!x) nNew++; else if (x.rep === 0) nLrn++; else nRev++;
  }
  const pct = Q.total ? Math.round(Q.i / Q.total * 100) : 0;

  const bar = $("#s-bar");
  if (bar){
    const antes = parseFloat(bar.style.width) || 0;
    bar.style.width = pct + "%";
    if (pct > antes){
      bar.classList.remove("shine");
      raf(() => raf(() => bar.classList.add("shine")));
    }
  }
  const box = $("#s-counts");
  if (box){
    [["c-new", nNew], ["c-lrn", nLrn], ["c-rev", nRev]].forEach(([cls, v]) => {
      const el = $("." + cls, box);
      if (!el) return;
      if (el.textContent !== String(v)){
        el.textContent = v;
        el.classList.remove("bump");
        raf(() => raf(() => el.classList.add("bump")));
      }
    });
  }
}

/* revela a resposta sem redesenhar o cartão inteiro */
function revealAnswer(){
  if (Q.revealed) return;
  Q.revealed = true;
  const id = Q.ids[Q.i];
  const qa = $(".qa", $("#s-card"));
  if (qa) qa.insertAdjacentHTML("beforeend",
    `<div class="divider"></div><div class="a">${CARDS[id].a}</div>`);
  $("#s-ans").innerHTML = gradeButtons(id);
  buzz(6);
}

/* anima a saída do cartão antes de avançar */
function slideOut(classe, depois){
  const card = $(".card", $("#s-card"));
  if (!card || reduced()){ depois(); return; }
  card.classList.add(classe);
  setTimeout(depois, classe === "out-left" ? 190 : 165);
}

function drawDone(){
  Q.shell = false;
  const min = Math.max(1, Math.round((Date.now() - Q.inicio) / 60000));
  const taxa = Q.feitos ? Math.round(Q.acertos / Q.feitos * 100) : 0;
  $("#v-study").innerHTML = `
  <div class="sessionend" style="--c1:${Q.cor};--c2:${Q.cor2}">
    <div class="em">${taxa >= 80 ? "🏆" : taxa >= 60 ? "🎖️" : "🔁"}</div>
    <h2>Sessão concluída</h2>
    <p>${taxa >= 80 ? "Placar excelente." : taxa >= 60 ? "Bom desempenho." : "Vale uma nova rodada."}
       ${Q.feitos} ${Q.feitos === 1 ? "cartão revisado" : "cartões revisados"}.</p>
    <div class="stats">
      <div class="stat"><b data-count="${Q.feitos}">${Q.feitos}</b><span>Cartões</span></div>
      <div class="stat"><b>${taxa}%</b><span>Acertos</span></div>
      <div class="stat"><b data-count="${min}">${min}</b><span>Minutos</span></div>
    </div>
    <button class="btn primary" data-act="finish">Voltar</button>
  </div>`;
  animateNumbers($("#v-study"));
  if (Q.feitos > 0 && taxa >= 60) confetti();
  buzz(taxa >= 80 ? [12, 60, 12] : 12);
  if (Q.feitos > 0 && typeof SYNC !== "undefined") SYNC.agora();   // commita a sessão
}

/* confete leve, só com DOM */
function confetti(){
  if (reduced() || typeof document.createElement !== "function") return;
  const cores = [Q.cor, Q.cor2, "#c9971f", "#2c7248", "#1e6f96"];   // recortes de revista
  const box = document.createElement("div");
  box.className = "confetti";
  for (let i = 0; i < 34; i++){
    const p = document.createElement("i");
    p.style.left = Math.random() * 100 + "vw";
    p.style.background = cores[i % cores.length];
    p.style.animationDuration = (1.5 + Math.random() * 1.3) + "s";
    p.style.animationDelay = (Math.random() * 0.4) + "s";
    p.style.setProperty("--rot", Math.round(360 + Math.random() * 720) + "deg");
    p.style.opacity = 0.55 + Math.random() * 0.45;
    box.appendChild(p);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 3600);
}

/* ---------- MÚLTIPLA ESCOLHA ----------
   Uma lista que vai passando e nunca acaba: ao terminar, embaralha de novo
   e começa outra rodada. Questão errada volta poucas questões depois. */
let MQ = null;
const LETRAS = ["A","B","C","D","E"];
const REVOLTA = 3;          // quantas questões depois uma errada reaparece

function startQuiz(o){
  let lessons, titulo, sub;
  if (o.scope === "lesson"){
    const l = LESSON[o.id];
    lessons = [l]; titulo = l.subject.nome + " · " + l.nome; sub = "Múltipla escolha";
  } else {
    const s = SUBJ[o.id];
    lessons = s.lessons.filter(l => l.quiz); titulo = s.nome; sub = "Múltipla escolha · todos os exercícios";
  }
  const s = lessons[0].subject;
  const itens = lessons.flatMap(l => l.quiz.map(x => Object.assign({ lessonId:l.id }, x)));
  MQ = { itens, fila:shuffle(itens.map((_, i) => i)), i:0, rodada:1,
         escolha:null, ops:null, acertos:0, erros:0, seq:0, melhorSeq:0, de:new Set(),
         cor:s.cor, cor2:s.cor2, origem:{ view:"subject", sid:s.id }, inicio:Date.now() };
  setTop({ title:titulo, sub, back:"quiz-close" });
  drawQuiz(true);
}

function drawQuiz(animar){
  if (MQ.i >= MQ.fila.length){                 // fim da lista: nova rodada
    MQ.rodada++;
    MQ.fila = shuffle(MQ.itens.map((_, i) => i));
    MQ.i = 0; MQ.de.clear();
    toast("Rodada " + MQ.rodada + " · embaralhado de novo");
  }
  const k = MQ.fila[MQ.i];
  const x = MQ.itens[k];
  MQ.escolha = null;
  MQ.ops = shuffle([{ txt:x.ok, certa:true }, ...x.no.map(t => ({ txt:t, certa:false }))]);
  const deNovo = MQ.de.has(MQ.i);
  const total = MQ.acertos + MQ.erros;
  const pct = MQ.fila.length ? Math.round(MQ.i / MQ.fila.length * 100) : 0;

  $("#v-quiz").innerHTML = `
  <div class="studywrap quiz" style="--c1:${MQ.cor};--c2:${MQ.cor2}">
    <div class="progline">
      <div class="bar"><i style="width:${pct}%"></i></div>
      <div class="counts">
        <i class="c-ok" title="acertos">✓ ${MQ.acertos}</i><i class="c-err" title="erros">✗ ${MQ.erros}</i>
      </div>
    </div>
    <div class="quizmeta">Rodada ${MQ.rodada} · questão ${MQ.i + 1} de ${MQ.fila.length}
      ${total ? ` · ${Math.round(MQ.acertos / total * 100)}% de acerto` : ""}
      ${MQ.seq >= 3 ? ` · 🔥 ${MQ.seq} seguidas` : ""}</div>
    <div class="card${animar ? " in" : ""}">
      <div class="card-head">
        ${deNovo ? `<span class="chip state-lrn">De novo</span>` : ""}
        <span class="chip">${LESSON[x.lessonId].nome}</span>
        <span class="chip topic">${x.t || ""}</span>
      </div>
      <div class="qa">
        <div class="q">${x.q}</div>
        ${figHTML(x.lessonId, x.t)}
        <div class="opts">
          ${MQ.ops.map((o, i) => `<button class="opt" data-act="opt" data-i="${i}">
            <b>${LETRAS[i]}</b><span>${o.txt}</span></button>`).join("")}
        </div>
        <div id="q-exp"></div>
      </div>
    </div>
    <div class="answers" id="q-ans"></div>
    <div class="studyfoot">
      <button class="linkbtn" data-act="quiz-skip">Pular →</button>
      <button class="linkbtn" data-act="quiz-end">Encerrar</button>
    </div>
  </div>`;
}

function escolher(i){
  if (!MQ || MQ.escolha !== null || !MQ.ops[i]) return;
  MQ.escolha = i;
  const x = MQ.itens[MQ.fila[MQ.i]];
  const certa = MQ.ops.findIndex(o => o.certa);
  const acertou = i === certa;
  $$(".opt", $("#v-quiz")).forEach((b, j) => {
    b.disabled = true;
    if (j === certa) b.classList.add("ok");
    else if (j === i) b.classList.add("err");
    else b.classList.add("dim");
  });
  if (acertou){ MQ.acertos++; MQ.seq++; MQ.melhorSeq = Math.max(MQ.melhorSeq, MQ.seq); }
  else {
    MQ.erros++; MQ.seq = 0;
    // volta daqui a pouco, para fixar
    const pos = Math.min(MQ.fila.length, MQ.i + 1 + REVOLTA);
    MQ.fila.splice(pos, 0, MQ.fila[MQ.i]);
    MQ.de = new Set([...MQ.de].map(p => p >= pos ? p + 1 : p));
    MQ.de.add(pos);
  }
  $("#q-exp").innerHTML = `<div class="divider"></div>
    <div class="veredito ${acertou ? "ok" : "err"}">${acertou ? "✓ Certo!" : "✗ Errado — a certa é a " + LETRAS[certa]}</div>
    <div class="a">${x.ex}</div>`;
  $("#q-ans").innerHTML = `<button class="btn primary" data-act="quiz-next">Próxima →</button>`;
  const c = $(".counts", $("#v-quiz"));
  if (c) c.innerHTML = `<i class="c-ok">✓ ${MQ.acertos}</i><i class="c-err">✗ ${MQ.erros}</i>`;
  buzz(acertou ? 8 : [8, 40, 8]);
  const exp = $("#q-exp");
  if (exp && exp.scrollIntoView) exp.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block:"nearest" });
}

function proximaQuiz(){
  const card = $(".card", $("#v-quiz"));
  const ir = () => { MQ.i++; drawQuiz(true); window.scrollTo(0, 0); };
  if (!card || reduced()){ ir(); return; }
  card.classList.add("out-up");
  setTimeout(ir, 165);
}

function fimQuiz(){
  const total = MQ.acertos + MQ.erros;
  const taxa = total ? Math.round(MQ.acertos / total * 100) : 0;
  const min = Math.max(1, Math.round((Date.now() - MQ.inicio) / 60000));
  $("#v-quiz").innerHTML = `
  <div class="sessionend" style="--c1:${MQ.cor};--c2:${MQ.cor2}">
    <div class="em">${taxa >= 80 ? "🏆" : taxa >= 60 ? "🎖️" : "🔁"}</div>
    <h2>Múltipla escolha</h2>
    <p>${total} ${total === 1 ? "questão respondida" : "questões respondidas"} · melhor sequência: ${MQ.melhorSeq}</p>
    <div class="stats">
      <div class="stat"><b>${MQ.acertos}</b><span>Acertos</span></div>
      <div class="stat"><b>${taxa}%</b><span>Taxa</span></div>
      <div class="stat"><b>${min}</b><span>Minutos</span></div>
    </div>
    <div class="btnrow">
      <button class="btn" data-act="quiz-continue">Continuar</button>
      <button class="btn primary" data-act="quiz-close">Voltar</button>
    </div>
  </div>`;
  if (total > 0 && taxa >= 60) confetti();
}
function fecharQuiz(){
  const o = (MQ && MQ.origem) || { view:"home" };
  go(o.view, { sid:o.sid });
}

/* ---------- topbar ---------- */
function setTop({ title, sub, back }){
  const tt = $("#tb-title");
  tt.innerHTML = title + (sub ? `<span class="tb-sub">${sub}</span>` : "");
  tt.classList.remove("swap");
  raf(() => raf(() => tt.classList.add("swap")));
  const b = $("#tb-back");
  if (!back){ b.style.visibility = "hidden"; b.dataset.to = ""; }
  else { b.style.visibility = "visible"; b.dataset.to = back; b.textContent = back === "close" ? "✕" : "‹"; }
}

/* ============================================================
   EVENTOS
   ============================================================ */
document.addEventListener("click", e => {
  const t = e.target.closest("[data-act],[data-sid],[data-grade],#tb-back,#tb-cfg");
  if (!t) return;

  if (t.id === "tb-back"){
    const to = t.dataset.to;
    if (to === "close") finishStudy();
    else if (to === "read-close") closeRead();
    else if (to === "quiz-close") fecharQuiz();
    else go(to);
    return;
  }
  if (t.id === "tb-cfg"){ openSheet(); return; }

  if (t.dataset.sid && !t.dataset.act){ SUBJ_TAB = "baralhos"; go("subject", { sid:t.dataset.sid }); return; }

  const g = t.dataset.grade;
  if (g){ doGrade(+g); return; }

  switch (t.dataset.act){
    case "studyall": go("study", { scope:"all" }); break;
    case "study":    go("study", { scope:t.dataset.scope, id:t.dataset.id, modo:t.dataset.modo }); break;
    case "tab":
      SUBJ_TAB = t.dataset.tab;
      $$(".tabs button").forEach(b => {
        const on = b.dataset.tab === SUBJ_TAB;
        b.classList.toggle("on", on);
        b.setAttribute("aria-selected", String(on));
      });
      renderSubjBody(SUBJ[SUBJ_ATUAL]);
      break;
    case "read":     go("read", { id:t.dataset.id }); break;
    case "quiz":     go("quiz", { scope:t.dataset.scope, id:t.dataset.id }); break;
    case "opt":      escolher(+t.dataset.i); break;
    case "quiz-next": proximaQuiz(); break;
    case "quiz-skip": proximaQuiz(); break;
    case "quiz-end":  fimQuiz(); break;
    case "quiz-continue": if (MQ.escolha !== null) MQ.i++; drawQuiz(true); break;
    case "quiz-close": fecharQuiz(); break;
    case "reveal":   revealAnswer(); break;
    case "skip":
      slideOut("out-up", () => { Q.i++; Q.revealed = false; drawStudy(true); });
      break;
    case "reset-card": {
      const id = Q.ids[Q.i];
      delete P.cards[id]; save(); Q.revealed = false; drawStudy(true); toast("Cartão zerado");
      break;
    }
    case "finish":   finishStudy(); break;
    case "close-sheet": closeSheet(); break;
    case "export":   doExport(); break;
    case "import":   $("#file").click(); break;
    case "reset-all": doResetAll(); break;
    case "sync-save": {
      SYNC.configurar({
        repo:    $("#sy-repo").value,
        token:   $("#sy-token").value,
        branch:  $("#sy-branch").value,
        caminho: $("#sy-path").value
      });
      const e2 = SYNC.estado();
      if (!e2.repo || !e2.token){ toast("Informe o repositório e o token"); break; }
      if (!/^[\w.-]+\/[\w.-]+$/.test(e2.repo)){ toast("Repositório deve ser usuario/repositorio"); break; }
      toast("Enviando…");
      SYNC.empurrar().then(() => openSheet());
      break;
    }
    case "sync-pull": toast("Baixando…"); SYNC.puxar().then(() => openSheet()); break;
    case "sync-off":  SYNC.esquecer(); openSheet(); toast("Sincronização desligada"); break;
  }
});

const esc = s => String(s || "").replace(/&/g,"&amp;").replace(/</g,"&lt;")
                                .replace(/>/g,"&gt;").replace(/"/g,"&quot;");

function doGrade(g){
  if (Q.travado) return;             // evita duplo toque durante a animação
  Q.travado = true;
  const id = Q.ids[Q.i];
  answer(id, g);
  Q.feitos++;
  if (g >= 3) Q.acertos++;
  if (g === 1) Q.ids.push(id);       // reapresenta no fim da sessão
  buzz(g === 1 ? [8, 40, 8] : 8);
  slideOut(g === 1 ? "out-left" : "out-up", () => {
    Q.i++; Q.revealed = false;
    drawStudy(true);
    Q.travado = false;
  });
}
function finishStudy(){
  const o = Q.origem || { view:"home" };
  go(o.view, { sid:o.sid });
}

/* teclado (desktop) */
document.addEventListener("keydown", e => {
  if ($("#sheet").classList.contains("on")) return;
  if (VIEW === "read" && e.key === "Escape"){ closeRead(); return; }
  if (VIEW === "quiz" && MQ){
    if (!$(".opts", $("#v-quiz"))){ if (e.key === "Escape") fecharQuiz(); return; }   // tela de resumo
    const k = e.key.toLowerCase();
    const n = "1234".indexOf(k) >= 0 ? +k - 1 : "abcd".indexOf(k);
    if (MQ.escolha === null && n >= 0) escolher(n);
    else if (MQ.escolha !== null && (e.key === "Enter" || e.key === " ")){ e.preventDefault(); proximaQuiz(); }
    if (e.key === "Escape") fimQuiz();
    return;
  }
  if (VIEW !== "study") return;
  if (e.key === " " || e.key === "Enter"){
    e.preventDefault();
    if (!Q.revealed) revealAnswer(); else doGrade(3);
  }
  if (Q.revealed && ["1","2","3","4"].includes(e.key)) doGrade(+e.key);
  if (e.key === "Escape") finishStudy();
});

/* ---------- sheet de configurações ---------- */
function openSheet(){
  const c = countsFor(allIds());
  const sy = typeof SYNC !== "undefined" ? SYNC.estado() : null;
  const quando = sy && sy.ultimo
    ? new Date(sy.ultimo).toLocaleString("pt-BR", { dateStyle:"short", timeStyle:"short" })
    : "nunca";

  $("#sheet-body").innerHTML = `
    <h3>Ajustes</h3>
    <p class="hint">O progresso fica em JSON no <b>localStorage</b> deste navegador. Para que ele
       acompanhe você em <b>qualquer navegador</b>, ligue a sincronização abaixo: o app grava o
       arquivo <code>${sy ? sy.caminho : "dados/progresso.json"}</code> no seu repositório,
       via API do GitHub.</p>

    <div class="row">
      <div><div class="lbl">Novos por dia</div>
      <div class="sub">Limite de cartões inéditos por sessão</div></div>
      <div class="seg" id="seg-novos">
        ${[10,20,40,0].map(n => `<button data-n="${n}" class="${CFG.novosPorDia===n?"on":""}">${n||"∞"}</button>`).join("")}
      </div>
    </div>

    <div class="row">
      <div><div class="lbl">Tema</div><div class="sub">Papel claro ou noturno</div></div>
      <div class="seg" id="seg-tema">
        <button data-t="claro"  class="${CFG.tema==="claro"?"on":""}">Claro</button>
        <button data-t="escuro" class="${CFG.tema==="escuro"?"on":""}">Escuro</button>
      </div>
    </div>

    <div class="row">
      <div><div class="lbl">Resumo</div>
      <div class="sub">${c.total} cartões · ${c.aprendidos} aprendidos · ${c.maduros} maduros (intervalo ≥ 21 d)</div></div>
    </div>

    <div class="sectitle" style="margin:24px 0 12px">Sincronizar</div>
    <div class="synced ${sy && sy.ativo ? "ativo" : ""}">
      <span class="dot"></span>
      ${sy && sy.ativo ? `Ligado · última sincronização: <b>${quando}</b>`
                       : "Desligado — o progresso fica só neste navegador"}
    </div>

    <div class="field">
      <label for="sy-repo">Repositório</label>
      <input id="sy-repo" type="text" spellcheck="false" autocapitalize="off"
             placeholder="seu-usuario/anki-uff" value="${sy ? esc(sy.repo) : ""}">
    </div>
    <div class="field">
      <label for="sy-token">Token de acesso</label>
      <input id="sy-token" type="password" spellcheck="false" autocomplete="off"
             placeholder="github_pat_…" value="${sy ? esc(sy.token) : ""}">
      <small>Token <b>fine-grained</b>, só neste repositório, com permissão
             <b>Contents: Read and write</b>. Fica salvo apenas neste navegador —
             nunca vai para os arquivos publicados.</small>
    </div>
    <div class="field2">
      <div class="field">
        <label for="sy-branch">Branch</label>
        <input id="sy-branch" type="text" spellcheck="false" value="${sy ? esc(sy.branch) : "main"}">
      </div>
      <div class="field">
        <label for="sy-path">Caminho do JSON</label>
        <input id="sy-path" type="text" spellcheck="false" value="${sy ? esc(sy.caminho) : "dados/progresso.json"}">
      </div>
    </div>

    <div class="btnrow" style="margin-top:12px">
      <button class="btn small primary" data-act="sync-save">Salvar e enviar</button>
      <button class="btn small" data-act="sync-pull">Baixar agora</button>
    </div>
    ${sy && sy.ativo ? `<div style="margin-top:9px">
      <button class="btn small danger" data-act="sync-off">Desligar sincronização</button></div>` : ""}

    <div class="sectitle" style="margin:24px 0 12px">Arquivo local</div>
    <div class="btnrow">
      <button class="btn small" data-act="export">⬇️ Exportar JSON</button>
      <button class="btn small" data-act="import">⬆️ Importar JSON</button>
    </div>
    <div style="margin-top:9px">
      <button class="btn small danger" data-act="reset-all">Apagar todo o progresso</button>
    </div>`;

  $("#seg-novos").onclick = e => {
    const b = e.target.closest("[data-n]"); if (!b) return;
    CFG.novosPorDia = +b.dataset.n; saveCfg(); openSheet();
  };
  $("#seg-tema").onclick = e => {
    const b = e.target.closest("[data-t]"); if (!b) return;
    CFG.tema = b.dataset.t; saveCfg(); applyTheme(); openSheet();
  };
  $("#sheet").classList.add("on");
}
function closeSheet(){ $("#sheet").classList.remove("on"); refresh(); }
function refresh(){ if (VIEW === "home") renderHome(); }

function applyTheme(){
  document.documentElement.setAttribute("data-theme", CFG.tema === "claro" ? "light" : "dark");
  // a barra superior é sticky — vive numa camada composta própria e nem sempre
  // repinta sozinha quando os tokens de cor mudam. Força a repintura.
  const tb = $(".topbar");
  if (tb && tb.style){ tb.style.display = "none"; void tb.offsetHeight; tb.style.display = ""; }
}

/* ---------- export / import / reset ---------- */
function doExport(){
  const data = JSON.stringify(P, null, 2);
  const blob = new Blob([data], { type:"application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `anki-uff-progresso-${dayKey(Date.now())}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  toast("Progresso exportado");
}
$("#file").addEventListener("change", ev => {
  const f = ev.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try{
      const o = JSON.parse(r.result);
      if (!o || typeof o !== "object" || !o.cards) throw 0;
      P = { version:1, criado:o.criado || new Date().toISOString(), atualizado:null,
            cards:o.cards, log:o.log || {} };
      save(); closeSheet(); go("home"); toast("Progresso importado");
    }catch(e){ toast("Arquivo inválido"); }
  };
  r.readAsText(f);
  ev.target.value = "";
});
function doResetAll(){
  if (!confirm("Apagar TODO o progresso de estudo? Esta ação não pode ser desfeita.")) return;
  P = blank(); save(); closeSheet(); go("home"); toast("Progresso apagado");
}

/* ---------- toast ---------- */
let toastT;
function toast(msg){
  const el = $("#toast");
  el.textContent = msg; el.classList.add("on");
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove("on"), 2200);
}

/* ---------- ondulação no toque ---------- */
document.addEventListener("pointerdown", e => {
  const el = e.target.closest && e.target.closest(".btn, .gbtn, .subj, .lesson");
  if (!el || reduced()) return;
  const r = el.getBoundingClientRect();
  const d = Math.max(r.width, r.height);
  const ink = document.createElement("span");
  ink.className = "ripple";
  ink.style.width = ink.style.height = d + "px";
  ink.style.left = (e.clientX - r.left - d/2) + "px";
  ink.style.top  = (e.clientY - r.top  - d/2) + "px";
  el.appendChild(ink);
  setTimeout(() => ink.remove(), 620);
}, { passive:true });

/* ---------- init ---------- */
$("#sheet-bg").addEventListener("click", closeSheet);
applyTheme();
go("home");

if (typeof SYNC !== "undefined"){
  SYNC.init({
    get: () => P,
    replace: novo => { P = novo; save(false); },
    onChange: () => { if (VIEW === "home") renderHome();
                      else if (VIEW === "subject") renderSubject(SUBJ_ATUAL); },
    aviso: toast
  });
}
