'use strict';
// A tiny fake DOM for running field-app/js/form.js under node:test (shared by the field form tests).

function makeDomStub() {
  class El {
    constructor(tag) {
      this.tagName = tag.toUpperCase();
      this.children = [];
      this.attributes = {};
      this.listeners = {};
      this.style = {};
      this.dataset = {};
      this.classList = {
        _set: new Set(),
        add: (...c) => c.forEach((x) => this.classList._set.add(x)),
        remove: (...c) => c.forEach((x) => this.classList._set.delete(x)),
        contains: (c) => this.classList._set.has(c),
        toggle: (c, f) => (f === undefined ? (this.classList._set.has(c) ? this.classList._set.delete(c) : this.classList._set.add(c)) : (f ? this.classList._set.add(c) : this.classList._set.delete(c))),
      };
      this.hidden = false;
      this.disabled = false;
      this.checked = false;
      this.value = '';
      this._text = '';
      this.files = [];
    }
    get textContent() {
      if (this.children.length) return this.children.map((c) => c.textContent ?? String(c)).join('');
      return this._text;
    }
    set textContent(v) { this.children = []; this._text = String(v ?? ''); }
    set innerHTML(v) { this._html = v; }
    get className() { return [...this.classList._set].join(' '); }
    set className(v) { this.classList._set = new Set(String(v).split(/\s+/).filter(Boolean)); }
    setAttribute(k, v) {
      this.attributes[k] = String(v);
      if (k === 'type' || k === 'name' || k === 'value' || k === 'capture') this[k] = v;
    }
    getAttribute(k) { return this.attributes[k] ?? null; }
    append(...nodes) {
      for (const n of nodes) {
        if (n == null) continue;
        this.children.push(typeof n === 'string' ? { textContent: n, children: [], nodeType: 3 } : n);
      }
    }
    replaceChildren(...nodes) { this.children = []; this.append(...nodes); }
    addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
    async dispatch(type, ev = {}) {
      const event = { type, target: this, currentTarget: this, preventDefault() {}, stopPropagation() {}, ...ev };
      for (const fn of this.listeners[type] || []) await fn(event);
      if (typeof this[`on${type}`] === 'function') await this[`on${type}`](event);
    }
    click() { return this.dispatch('click'); }
    focus() {}
    scrollIntoView() {}
    querySelectorAll(sel) {
      const out = [];
      const walk = (el) => {
        for (const c of el.children || []) {
          if (matches(c, sel)) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  }

  function matches(el, sel) {
    if (!el || !el.tagName) return false;
    if (sel.includes(',')) return sel.split(',').some((s) => matches(el, s.trim()));
    if (sel.startsWith('.')) return el.classList && el.classList.contains(sel.slice(1));
    if (sel.startsWith('[')) {
      const m = sel.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/);
      if (!m) return false;
      const val = el[m[1]] ?? el.attributes[m[1]];
      return m[2] === undefined ? val !== undefined : String(val) === m[2];
    }
    return el.tagName === sel.toUpperCase();
  }

  const doc = {
    createElement(tag) {
      if (tag === 'canvas') {
        return {
          width: 0, height: 0,
          getContext: () => ({ imageSmoothingQuality: 'high', drawImage() {} }),
          toBlob: (cb) => cb(new Blob(['fake-jpeg'], { type: 'image/jpeg' })),
          toDataURL: () => 'data:image/jpeg;base64,ZmFrZQ==',
        };
      }
      return new El(tag);
    },
    createTextNode(t) { return { textContent: String(t), children: [], nodeType: 3 }; },
  };
  return { doc, El };
}

module.exports = { makeDomStub };
