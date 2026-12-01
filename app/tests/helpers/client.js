'use strict';

/**
 * client.js — a tiny "browser" for the tests, built on Node's own fetch.
 *
 * Each Client keeps its own cookies (session + trusted-device cookie), so two
 * Clients are two different browsers. It never follows redirects by itself:
 * tests want to SEE the 302/303 and where it points.
 *
 * Every request carries an X-Forwarded-For with this client's own made-up IP
 * (the tests set TRUST_PROXY=1, see env.js), so per-IP rate limits apply per
 * fake browser, like real phones on different networks.
 */

let ipCounter = 0;

/** A fresh private-range IP for each fake browser or request. */
function nextIp() {
  ipCounter += 1;
  return `10.${(ipCounter >> 16) & 255}.${(ipCounter >> 8) & 255}.${ipCounter & 255}`;
}

/** Pull the hidden _csrf value out of a server-rendered form. */
function csrfFromHtml(html) {
  const m = /name="_csrf" value="([^"]+)"/.exec(String(html || ''));
  return m ? m[1] : null;
}

/** Turn { a: 1, list: ['x', 'y'] } into form pairs (arrays become repeated keys). */
function toFormBody(fields) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(fields || {})) {
    if (value === undefined || value === null) continue;
    if (Array.isArray(value)) value.forEach((v) => params.append(key, String(v)));
    else params.append(key, String(value));
  }
  return params.toString();
}

class Client {
  constructor(baseUrl, { ip } = {}) {
    this.baseUrl = baseUrl;
    this.ip = ip || nextIp();
    this.cookies = new Map();
    this.csrfToken = null;
  }

  cookieHeader() {
    return [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; ');
  }

  /** The express-session id behind our signed srca.sid cookie ("s:<sid>.<signature>"). */
  sessionId() {
    const raw = this.cookies.get('srca.sid');
    if (!raw) return null;
    const value = decodeURIComponent(raw);
    const m = /^s:([^.]+)\./.exec(value);
    return m ? m[1] : null;
  }

  storeCookies(res) {
    const list = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
    for (const line of list) {
      const [pair, ...attrs] = line.split(';');
      const idx = pair.indexOf('=');
      if (idx < 1) continue;
      const name = pair.slice(0, idx).trim();
      const value = pair.slice(idx + 1).trim();
      // res.clearCookie() sends an Expires date in 1970: that means "delete it".
      const expired = attrs.some((a) => {
        const [k, v] = a.split('=').map((s) => s && s.trim());
        if (!k) return false;
        if (k.toLowerCase() === 'max-age') return Number(v) <= 0;
        if (k.toLowerCase() === 'expires') return new Date(v).getTime() < Date.now();
        return false;
      });
      if (expired || value === '') this.cookies.delete(name);
      else this.cookies.set(name, value);
    }
  }

  /**
   * Send one request.
   *   form:  object sent as a normal HTML form post
   *   json:  object sent as JSON (the field app and APIs)
   *   body:  anything fetch accepts (FormData for photo uploads)
   *   raw:   true to also return the body as a Buffer (photos)
   *   ip:    override this client's IP for just this request
   */
  async request(method, path, { form, json, body, headers = {}, raw = false, ip } = {}) {
    const h = { 'x-forwarded-for': ip || this.ip, ...headers };
    let payload;
    if (form !== undefined) {
      h['content-type'] = 'application/x-www-form-urlencoded';
      payload = toFormBody(form);
    } else if (json !== undefined) {
      h['content-type'] = 'application/json';
      if (!h.accept) h.accept = 'application/json';
      payload = JSON.stringify(json);
    } else if (body !== undefined) {
      payload = body;
    }
    if (this.cookies.size) h.cookie = this.cookieHeader();

    const res = await fetch(this.baseUrl + path, { method, headers: h, body: payload, redirect: 'manual' });
    this.storeCookies(res);

    const buffer = Buffer.from(await res.arrayBuffer());
    const text = buffer.toString('utf8');
    let parsed;
    return {
      status: res.status,
      headers: res.headers,
      location: res.headers.get('location'),
      text,
      buffer: raw ? buffer : undefined,
      json() {
        if (parsed === undefined) parsed = text ? JSON.parse(text) : null;
        return parsed;
      },
    };
  }

  get(path, opts) {
    return this.request('GET', path, opts);
  }

  /** Form post with this session's CSRF token added (like every admin form). */
  postForm(path, fields = {}, opts = {}) {
    const form = { ...fields };
    if (form._csrf === undefined && this.csrfToken) form._csrf = this.csrfToken;
    return this.request('POST', path, { ...opts, form });
  }

  postJson(path, json, opts = {}) {
    return this.request('POST', path, { ...opts, json });
  }

  putJson(path, json, opts = {}) {
    return this.request('PUT', path, { ...opts, json });
  }

  /** Ask the server for this session's CSRF token (the field app does the same). */
  async refreshCsrf() {
    const res = await this.get('/api/auth/me');
    this.csrfToken = res.status === 200 ? res.json().csrfToken : null;
    return this.csrfToken;
  }
}

module.exports = { Client, nextIp, csrfFromHtml, toFormBody };
