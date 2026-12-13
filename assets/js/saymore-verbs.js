// Reader for /saymore/verbs/: one DAY of varied example sentences at a time.
// Data: assets/saymore/verbs.json, built from the 100verb-variation folder (see its build.py).
(() => {
  "use strict";
  const root = document.querySelector("[data-verbs]");
  if (!root) return;
  const src = document.currentScript?.dataset.src;
  const $ = name => root.querySelector(`[data-verbs-${name}]`);
  const KEY = "saymore.verbs.v1";

  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const save = state => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode */ } };
  const state = load();
  let days = [];

  const status = text => { $("status").textContent = text; };
  const speech = import("/saymore/cards/speech.mjs?v=5");
  speech.catch(() => {});

  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };
  // "{went} well" -> <mark>went</mark> well; text only, never HTML.
  function english(text) {
    const span = el("span", "sm-verbs-en"); span.lang = "en";
    text.split(/(\{[^}]*\})/).forEach(part => {
      if (part.startsWith("{") && part.endsWith("}")) span.append(el("mark", null, part.slice(1, -1)));
      else if (part) span.append(part);
    });
    return span;
  }
  // Speech skips the braces and the "A: " / "B: " of a two-line example.
  const plain = text => text.replace(/[{}]/g, "").replace(/^[A-Z]: /gm, "");

  function line(item) {
    const row = el("div", "sm-verbs-line");
    const play = el("button", "sm-verbs-play", "▶");
    play.type = "button"; play.setAttribute("aria-label", "영어 듣기");
    play.addEventListener("click", async event => {
      event.stopPropagation();
      try { (await speech).speakUS(plain(item.en), status); } catch { status("음성을 불러오지 못했어요"); }
    });
    const text = el("div", "sm-verbs-text");
    if (item.who) text.append(el("b", "sm-verbs-who", item.who));
    text.append(english(item.en));
    const ko = el("span", "sm-verbs-ko", item.ko);
    text.append(ko);
    if (item.gloss) text.append(el("small", "sm-verbs-gloss", item.gloss));
    // With Korean hidden, a tap on the line shows (or hides again) its Korean.
    row.addEventListener("click", () => row.classList.toggle("is-open"));
    row.append(play, text);
    return row;
  }

  function section(title, children) {
    const box = el("section", "sm-verbs-section");
    box.append(el("h2", null, title), ...children);
    return box;
  }

  function render(index, scroll = true) {
    const day = days[index];
    if (!day) return;
    state.day = day.day; save(state);
    $("day").value = String(index);
    $("prev").disabled = index === 0;
    $("next").disabled = index === days.length - 1;
    if (location.hash !== `#day-${day.day}`) history.replaceState(null, "", `#day-${day.day}`);

    const body = $("body");
    body.replaceChildren();
    const head = el("header", "sm-verbs-head");
    head.append(el("p", "sm-eyebrow", `DAY ${day.day}`), el("h2", "sm-verbs-verb", day.verb));
    if (day.point) head.append(el("p", "sm-verbs-point", day.point));
    const key = line(day.key); key.classList.add("sm-verbs-key");
    head.append(key);
    body.append(head);

    if (day.examples?.length) body.append(section("예문", day.examples.map(line)));
    if (day.dialogs?.length) {
      body.append(section("대화", day.dialogs.map((dialog, i) => {
        const box = el("div", "sm-verbs-dialog");
        box.append(el("p", "sm-verbs-num", `(${i + 1})`), ...dialog.map(line));
        return box;
      })));
    }
    const more = day.more;
    if (more && (more.items?.length || more.pattern || more.note)) {
      const parts = [];
      if (more.pattern) parts.push(el("p", "sm-verbs-pattern", more.pattern));
      if (more.note) parts.push(el("p", "sm-verbs-note", more.note));
      body.append(section("더 보기", [...parts, ...(more.items || []).map(line)]));
    }
    if (scroll) root.querySelector(".sm-verbs-bar").scrollIntoView({ block: "start" });
  }

  function fromHash() {
    const m = location.hash.match(/^#day-(\d+)$/);
    const want = m ? Number(m[1]) : state.day;
    const index = days.findIndex(d => d.day === want);
    return index >= 0 ? index : 0;
  }

  function hide(on) {
    root.classList.toggle("is-hidden-ko", on);
    $("hide").checked = on;
    state.hide = on; save(state);
  }

  async function start() {
    if (!src) return status("자료 주소가 없어요");
    try {
      const response = await fetch(src);
      if (!response.ok) throw new Error(response.status);
      days = (await response.json()).days;
    } catch {
      return status("예문을 불러오지 못했어요. 새로고침해 주세요.");
    }
    const select = $("day");
    select.replaceChildren(...days.map((d, i) => {
      const option = el("option", null, `DAY ${d.day} · ${d.verb}`);
      option.value = String(i);
      return option;
    }));
    select.disabled = false;
    select.addEventListener("change", () => render(Number(select.value)));
    $("prev").addEventListener("click", () => render(Number(select.value) - 1));
    $("next").addEventListener("click", () => render(Number(select.value) + 1));
    $("hide").addEventListener("change", event => hide(event.target.checked));
    window.addEventListener("hashchange", () => render(fromHash()));
    document.addEventListener("keydown", event => {
      if (event.target.closest("input, select, textarea") || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === "ArrowLeft" && !$("prev").disabled) render(Number(select.value) - 1);
      if (event.key === "ArrowRight" && !$("next").disabled) render(Number(select.value) + 1);
    });
    hide(Boolean(state.hide));
    render(fromHash(), false);
  }
  start();
})();
