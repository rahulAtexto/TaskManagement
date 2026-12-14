/*
  Whole-page translator.

  When Chinese is on, this watches the page and replaces any English text that is
  in the dictionary (zh.js) with Chinese: text, placeholders, tooltips, alerts and
  confirm boxes, and error messages from the server. When English is chosen again,
  the original text is put back.

  It never touches what people type (inputs, text areas, the notes editor), and
  skips anything inside an element marked translate="no".
*/
import zh from "./zh";

const ATTRS = ["placeholder", "title", "aria-label", "alt"];
const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "TEXTAREA", "INPUT", "CODE", "PRE", "NOSCRIPT"]);

// Characters allowed around a phrase, e.g. "← Back", "Total:", "Subtasks (", "✅ Done"
const EDGE = /^([\s:#(\-–—→←▲▼✅❌⚠️•*|/·.,]*)(.*?)([\s:#()\-–—→←•*|/·,]*)$/u;

function lookup(text) {
  if (zh[text]) return zh[text];
  const m = text.match(EDGE);
  if (m && m[2] && zh[m[2]]) return m[1] + zh[m[2]] + m[3];
  // core may end with "." or "!" that the dictionary leaves out (or the reverse)
  if (m && m[2]) {
    const core = m[2].replace(/[.!]+$/, "");
    if (core !== m[2] && zh[core]) return m[1] + zh[core] + m[2].slice(core.length) + m[3];
    if (zh[m[2] + "."]) return m[1] + zh[m[2] + "."] + m[3];
  }
  return null;
}

/** Translate one string. Returns null if nothing in it is known. */
export function translateText(raw) {
  if (!raw || !/[A-Za-z]/.test(raw)) return null;
  const lead = raw.match(/^\s*/)[0];
  const trail = raw.match(/\s*$/)[0];
  const text = raw.trim().replace(/\s+/g, " ");

  let out = lookup(text);
  if (out) return lead + out + trail;

  // Numbers inside: "4 tasks" → "{n} tasks"
  const nums = text.match(/\d+(?:[.,]\d+)*/g);
  if (nums) {
    const tpl = text.replace(/\d+(?:[.,]\d+)*/g, "{n}");
    const tr = lookup(tpl);
    if (tr) {
      let i = 0;
      return lead + tr.replace(/\{n\}/g, () => nums[i++] ?? "") + trail;
    }
  }

  // "Message: details" → translate each part that is known
  if (text.includes(": ")) {
    const parts = text.split(": ");
    const done = parts.map((p) => lookup(p) || p);
    if (done.some((p, i) => p !== parts[i])) return lead + done.join("：") + trail;
  }
  // "Sentence one. Sentence two."
  if (/[.!?] [A-Z]/.test(text)) {
    const parts = text.split(/(?<=[.!?]) (?=[A-Z])/);
    const done = parts.map((p) => lookup(p) || p);
    if (done.some((p, i) => p !== parts[i])) return lead + done.join("") + trail;
  }
  return null;
}

// ---------- page walking ----------
const textState = new WeakMap(); // Text node -> { orig, tr }
const attrState = new WeakMap(); // Element -> { [attr]: { orig, tr } }
let observer = null;
let active = false;

function skipped(el) {
  for (let e = el; e && e !== document.body; e = e.parentElement) {
    if (SKIP_TAGS.has(e.tagName)) return true;
    if (e.isContentEditable) return true;
    if (e.getAttribute && e.getAttribute("translate") === "no") return true;
  }
  return false;
}

function doText(node) {
  const value = node.nodeValue;
  const st = textState.get(node);
  if (st && value === st.tr) return;                 // our own change
  const tr = translateText(value);
  if (!tr) {
    if (st) textState.delete(node);
    return;
  }
  if (skipped(node.parentElement)) return;
  textState.set(node, { orig: value, tr });
  node.nodeValue = tr;
}

function doAttrs(el) {
  if (!el.getAttribute) return;
  for (const a of ATTRS) {
    const value = el.getAttribute(a);
    if (!value) continue;
    const st = (attrState.get(el) || {})[a];
    if (st && value === st.tr) continue;
    const tr = translateText(value);
    if (!tr) continue;
    const all = attrState.get(el) || {};
    all[a] = { orig: value, tr };
    attrState.set(el, all);
    el.setAttribute(a, tr);
  }
}

function walk(root) {
  if (root.nodeType === Node.TEXT_NODE) return doText(root);
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  if (SKIP_TAGS.has(root.tagName) && root.tagName !== "INPUT" && root.tagName !== "TEXTAREA") return;
  doAttrs(root);
  if (root.tagName === "INPUT" || root.tagName === "TEXTAREA") return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  let n = w.nextNode();
  while (n) {
    if (n.nodeType === Node.TEXT_NODE) doText(n);
    else doAttrs(n);
    n = w.nextNode();
  }
}

function restore(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  let n = w.nextNode();
  while (n) {
    if (n.nodeType === Node.TEXT_NODE) {
      const st = textState.get(n);
      if (st && n.nodeValue === st.tr) n.nodeValue = st.orig;
      textState.delete(n);
    } else {
      const all = attrState.get(n);
      if (all) {
        for (const [a, st] of Object.entries(all)) if (n.getAttribute(a) === st.tr) n.setAttribute(a, st.orig);
        attrState.delete(n);
      }
    }
    n = w.nextNode();
  }
}

export function startTranslating() {
  if (active) return;
  active = true;
  walk(document.body);
  observer = new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === "characterData") doText(m.target);
      else if (m.type === "attributes") doAttrs(m.target);
      else m.addedNodes.forEach(walk);
    }
  });
  observer.observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ATTRS,
  });
}

export function stopTranslating() {
  if (!active) return;
  active = false;
  if (observer) observer.disconnect();
  observer = null;
  restore(document.body);
}

// ---------- alert() and confirm() boxes ----------
let boxesPatched = false;
export function patchDialogs(getLang) {
  if (boxesPatched) return;
  boxesPatched = true;
  const origAlert = window.alert.bind(window);
  const origConfirm = window.confirm.bind(window);
  window.alert = (msg) => origAlert(getLang() === "zh" ? translateText(String(msg ?? "")) || msg : msg);
  window.confirm = (msg) => origConfirm(getLang() === "zh" ? translateText(String(msg ?? "")) || msg : msg);
}
