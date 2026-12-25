"use strict";
const { API_BASE, endpoints, fields: F } = window.CONFIG;
const MODELS = ["ChatGPT", "Claude", "Gemini", "DeepSeek"];
const STATUS = {
  approved: "تأیید", rejected: "رد", needs_review: "نیازمند بررسی", not_reviewed: "بررسی‌نشده",
};
const $ = (id) => document.getElementById(id);
const subject = $("subject"), chapter = $("chapter"), list = $("list"), statusBox = $("status");

// فرمول‌ها قبل از پردازش Markdown جدا می‌شوند تا _ و \ خراب نشوند.
const BLOCK = /^ {0,3}(?:\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\])[ \t]*(?:\n+|$)/;
const INLINE = /^(?:\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|\$(?!\s)((?:\\.|[^\\$\n])+?)(?<!\s)\$(?!\d))/;
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const mathHtml = (tex, display) =>
  `<span class="${display ? "math-block" : "math"}" data-tex="${esc(tex)}"></span>`;

marked.use({
  gfm: true,
  breaks: true,
  extensions: [
    {
      name: "mathBlock", level: "block",
      tokenizer(src) {
        const m = BLOCK.exec(src);
        if (m) return { type: "mathBlock", raw: m[0], tex: m[1] || m[2] };
      },
      renderer: (t) => mathHtml(t.tex, true),
    },
    {
      name: "mathInline", level: "inline",
      start(src) { const i = src.search(/\$|\\\(|\\\[/); return i < 0 ? undefined : i; },
      tokenizer(src) {
        const m = INLINE.exec(src);
        if (m) return { type: "mathInline", raw: m[0], tex: m[1] || m[2] || m[3] || m[4], display: !!(m[1] || m[2]) };
      },
      renderer: (t) => mathHtml(t.tex, t.display),
    },
  ],
});

function renderMarkdown(el, text) {
  el.innerHTML = DOMPurify.sanitize(marked.parse(String(text ?? "")), {
    FORBID_TAGS: ["style", "form", "input"], FORBID_ATTR: ["style"],
  });
  el.querySelectorAll("[data-tex]").forEach((n) =>
    katex.render(n.dataset.tex, n, { displayMode: n.className === "math-block", throwOnError: false }));
  el.querySelectorAll("table").forEach((t) => {
    const box = node("div", "scroll");
    t.replaceWith(box);
    box.append(t);
  });
  // جهت هر بند: اگر حرف فارسی دارد راست‌به‌چپ، وگرنه چپ‌به‌راست
  el.querySelectorAll("p,li,h1,h2,h3,h4,td,th").forEach((n) => {
    n.dir = /[\u0600-\u06FF]/.test(n.textContent) ? "rtl" : "ltr";
  });
}

function node(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text != null) el.textContent = text;
  return el;
}

function tags(reviews) {
  const wrap = node("div"), row = node("div", "tags"), note = node("div", "note");
  note.hidden = true;
  let open = null;
  for (const model of MODELS) {
    const r = (reviews || []).find((x) => String(x.model).toLowerCase() === model.toLowerCase()) || {};
    const status = Object.hasOwn(STATUS, r.status) ? r.status : "not_reviewed";
    const tag = node(r.note ? "button" : "span", `tag ${status}`, `${model}: ${STATUS[status]}`);
    if (r.note) {
      tag.type = "button";
      tag.title = r.note;
      tag.setAttribute("aria-expanded", "false");
      tag.onclick = () => {
        open?.setAttribute("aria-expanded", "false");
        open = open === tag ? null : tag;
        open?.setAttribute("aria-expanded", "true");
        note.hidden = !open;
        note.textContent = open ? `${model}: ${r.note}` : "";
      };
    }
    row.append(tag);
  }
  wrap.append(row, note);
  return wrap;
}

function card(q, i) {
  const el = node("article", "card"), body = node("div", "body");
  const number = q[F.number] ?? i + 1;
  el.append(node("h2", "", `سؤال ${fa(number)}`), tags(q[F.reviews]), body);
  renderMarkdown(body, q[F.body]);
  return el;
}

async function api(path, signal) {
  const res = await fetch(API_BASE.replace(/\/+$/, "") + path, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const rows = Array.isArray(data) ? data : data.results ?? data.data;
  if (!Array.isArray(rows)) throw new Error("ساختار پاسخ نامعتبر");
  return rows;
}

let current;
async function load(path, onRows) {
  current?.abort(); // پاسخ درخواست قبلی نباید روی انتخاب جدید بنشیند
  const ctl = (current = new AbortController());
  statusBox.textContent = "در حال دریافت…";
  try {
    const rows = await api(path, ctl.signal);
    if (ctl !== current) return;
    statusBox.textContent = rows.length ? "" : "موردی یافت نشد.";
    onRows(rows);
  } catch (err) {
    if (ctl !== current) return;
    console.error(err);
    const retry = node("button", "", "تلاش دوباره");
    retry.onclick = () => load(path, onRows);
    statusBox.replaceChildren("دریافت اطلاعات از سرور ممکن نشد. اتصال اینترنت را بررسی کنید. ", retry);
  }
}

const fa = (n) => Number(n).toLocaleString("fa-IR", { useGrouping: false });
const chapterLabel = (c) => (c[F.number] == null ? c[F.chapterName] : `فصل ${fa(c[F.number])} - ${c[F.chapterName]}`);
const fillChapters = (rows) =>
  fill(chapter, [...rows].sort((a, b) => a[F.number] - b[F.number]), chapterLabel, "انتخاب فصل");

function fill(select, rows, label, placeholder) {
  select.replaceChildren(new Option(placeholder, ""), ...rows.map((r) => new Option(typeof label === "function" ? label(r) : r[label], r[F.id])));
  select.disabled = !rows.length;
}

subject.onchange = () => {
  current?.abort();
  statusBox.textContent = "";
  list.replaceChildren();
  fill(chapter, [], F.chapterName, "انتخاب فصل");
  if (subject.value)
    load(endpoints.chapters(subject.value), fillChapters);
};

chapter.onchange = () => {
  current?.abort();
  statusBox.textContent = "";
  list.replaceChildren();
  if (chapter.value)
    load(endpoints.questions(chapter.value), (rows) => list.replaceChildren(...rows.map(card)));
};

fill(subject, [], F.subjectName, "انتخاب درس");
fill(chapter, [], F.chapterName, "انتخاب فصل");
if (API_BASE) load(endpoints.subjects(), (rows) => fill(subject, rows, F.subjectName, "انتخاب درس"));
else statusBox.textContent = "آدرس سرور تنظیم نشده است (API_BASE در config.js).";
