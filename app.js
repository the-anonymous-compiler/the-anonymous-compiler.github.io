/* CHFI v11 Study Materials — free practice tests runner.
   Vanilla JS, no dependencies. */

/* ---- Download links: fill these in once hosting is live (Stage 3) ----
   Leave a value as "" and its button shows "link coming soon". */
const DOWNLOADS = {
  archive:    "https://archive.org/download/the-anonymous-compiler-study-materials/CHFI_v11_Study_Materials_v1.0_06Dec2026.pdf",
  github:     "https://the-anonymous-compiler.github.io/CHFI_v11_Study_Materials_v1.0_06Dec2026.pdf",
  cloudflare: "https://the-anonymous-compiler.pages.dev/CHFI_v11_Study_Materials_v1.0_06Dec2026.pdf"
};
const DL_LABELS = {
  archive:    ["Internet Archive", "archive.org — permanent copy"],
  github:     ["GitHub (main site)", "the-anonymous-compiler.github.io"],
  cloudflare: ["Cloudflare (mirror)", "the-anonymous-compiler.pages.dev"]
};

const $ = (id) => document.getElementById(id);
let DATA = [];            // parts
let QUEUE = [];           // current question list (each: {..., _part})
let idx = 0, score = 0, answered = 0;
let record = [];          // {q, chosen, correct, part}

/* ---------- load ---------- */
fetch("questions.json")
  .then(r => r.json())
  .then(d => { DATA = d; renderDownloads(); renderParts(); })
  .catch(() => {
    $("parts").innerHTML =
      '<p class="note">Could not load the questions file. If you are opening this ' +
      'page directly from disk, open it through a web address instead.</p>';
  });

/* ---------- downloads ---------- */
function renderDownloads() {
  const box = $("downloads");
  let anyLive = false;
  box.innerHTML = "";
  for (const key of ["archive", "github", "cloudflare"]) {
    const url = DOWNLOADS[key], [name, desc] = DL_LABELS[key];
    const a = document.createElement("a");
    if (url) {
      anyLive = true;
      a.href = url; a.innerHTML = name + "<small>" + desc + "</small>";
    } else {
      a.href = "#"; a.setAttribute("aria-disabled", "true");
      a.addEventListener("click", e => e.preventDefault());
      a.innerHTML = name + "<small>link coming soon</small>";
    }
    box.appendChild(a);
  }
  $("dl-note").textContent = anyLive
    ? "All three links give the same file. If one is blocked on your network, try another."
    : "Download links are added here once the site goes live.";
}

/* ---------- part picker ---------- */
function renderParts() {
  const g = $("parts");
  g.innerHTML = "";
  DATA.forEach(p => {
    const b = document.createElement("button");
    b.className = "part";
    b.innerHTML = '<span class="pname">' + esc(p.short) + '</span>' +
                  '<span class="pcount">' + p.questions.length + ' questions</span>';
    b.addEventListener("click", () => startQuiz(p.slug));
    g.appendChild(b);
  });
}

/* ---------- navigation between views ---------- */
function show(view) {
  ["home", "practice", "quiz", "results"].forEach(v => $(v).classList.toggle("hidden", v !== view));
  window.scrollTo({ top: 0, behavior: "smooth" });
}
$("go-practice").addEventListener("click", e => { e.preventDefault(); show("practice"); });
$("all-parts").addEventListener("click", () => startQuiz("ALL"));

/* ---------- quiz ---------- */
function startQuiz(slug) {
  let list, topic;
  if (slug === "ALL") {
    list = []; DATA.forEach(p => p.questions.forEach(q => list.push(withPart(q, p.short))));
    topic = "All topics";
  } else {
    const p = DATA.find(x => x.slug === slug);
    list = p.questions.map(q => withPart(q, p.short));
    topic = p.title;
  }
  if ($("shuffle").checked) shuffle(list);
  QUEUE = list; idx = 0; score = 0; answered = 0; record = [];
  $("q-topic").textContent = topic;
  show("quiz");
  renderQuestion();
}
function withPart(q, part) { const c = Object.assign({}, q); c._part = part; return c; }

function renderQuestion() {
  const q = QUEUE[idx];
  $("q-pos").textContent = "Question " + (idx + 1) + " of " + QUEUE.length;
  $("q-score").textContent = score;
  $("q-prog").style.width = Math.round((idx / QUEUE.length) * 100) + "%";
  $("q-text").textContent = q.q;
  $("q-sub").textContent = q._part + " · Our own practice question, not a real exam question.";
  $("q-feedback").classList.add("hidden");
  $("q-next").classList.add("hidden");
  const box = $("q-answers");
  box.innerHTML = "";
  ["A", "B", "C", "D"].forEach(L => {
    if (!(L in q.options)) return;
    const btn = document.createElement("button");
    btn.className = "ans"; btn.dataset.letter = L;
    btn.innerHTML = '<span class="k">' + L + '</span><span>' + esc(q.options[L]) + '</span>';
    btn.addEventListener("click", () => choose(L));
    box.appendChild(btn);
  });
}

function choose(letter) {
  const q = QUEUE[idx];
  const buttons = [...document.querySelectorAll("#q-answers .ans")];
  buttons.forEach(b => {
    b.disabled = true;
    const L = b.dataset.letter;
    if (L === q.answer) b.classList.add("correct");
    if (L === letter && letter !== q.answer) b.classList.add("wrong");
  });
  const ok = letter === q.answer;
  if (ok) score++;
  answered++;
  record.push({ q: q.q, chosen: letter, correct: q.answer, part: q._part, ok: ok });
  const v = $("q-verdict");
  v.textContent = ok ? "Correct." : "Not quite — the correct answer is " + q.answer + ".";
  v.className = "verdict " + (ok ? "ok" : "bad");
  $("q-explain").textContent = q.explanation;
  $("q-feedback").classList.remove("hidden");
  $("q-score").textContent = score;
  $("q-next").textContent = (idx + 1 < QUEUE.length) ? "Next question →" : "See results →";
  $("q-next").classList.remove("hidden");
  $("q-next").focus();
}

$("q-next").addEventListener("click", () => {
  if (idx + 1 < QUEUE.length) { idx++; renderQuestion(); }
  else showResults();
});
$("q-end").addEventListener("click", showResults);

/* keyboard: A/B/C/D to answer, Enter/space for Next */
document.addEventListener("keydown", e => {
  if ($("quiz").classList.contains("hidden")) return;
  const k = e.key.toUpperCase();
  if (["A", "B", "C", "D"].includes(k) && $("q-feedback").classList.contains("hidden")) {
    const b = document.querySelector('#q-answers .ans[data-letter="' + k + '"]');
    if (b) b.click();
  } else if (e.key === "Enter" && !$("q-next").classList.contains("hidden")) {
    $("q-next").click();
  }
});

/* ---------- results ---------- */
function showResults() {
  show("results");
  const pct = answered ? Math.round((score / answered) * 100) : 0;
  $("r-head").textContent = "Well done for practising";
  $("r-score").textContent = score + " / " + answered + "  (" + pct + "%)";
  $("r-line").textContent = answered < QUEUE.length
    ? "You stopped early — you answered " + answered + " of " + QUEUE.length + " questions."
    : "You answered all " + QUEUE.length + " questions in this test.";
  const rev = $("r-review"); rev.innerHTML = "";
  record.forEach((r, i) => {
    const d = document.createElement("div");
    d.className = "rev";
    const mark = r.ok ? '<span class="tag-ok">Correct</span>'
                      : '<span class="tag-bad">You chose ' + r.chosen + '</span>';
    d.innerHTML = '<div class="rq">' + (i + 1) + '. ' + esc(r.q) + '</div>' +
      '<div class="ra">' + mark + ' · Correct answer: ' + r.correct + '</div>';
    rev.appendChild(d);
  });
  if (!record.length) rev.innerHTML = '<p class="note">No questions answered.</p>';
}
$("r-again").addEventListener("click", () => {
  idx = 0; score = 0; answered = 0; record = [];
  show("quiz"); renderQuestion();
});
$("r-other").addEventListener("click", () => show("practice"));

/* ---------- helpers ---------- */
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } }
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
