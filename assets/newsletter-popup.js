/* PSI PM website: newsletter pop-up (10% off a first course for joining the newsletter).

   How it behaves
   - Opens after 30 seconds on the site. The time is counted across pages, so moving from
     Home to PMP keeps the clock going. Only time with the page in view counts.
   - Never opens on the checkout or confirmation pages, and never while someone is typing in
     a form (for example the enrollment form on a course page). It waits until they leave the field.
   - Closed with the X, Esc, a click outside, or "No thanks": hidden for 30 days on that browser.
   - Signed up: never shown again on that browser.
   - "I'm already signed up" (a checkbox in the pop-up): closes it and it is never shown again on that browser.
   - An email that is already on the list gets "This email is already signed up" and no second code.
   - The email goes to the Supabase function "newsletter-signup", which saves it, adds it to the
     newsletter list, and emails the visitor a one-time 10% Stripe promotion code.

   Settings (optional) go in config.js as  window.PSI.newsletter = { ... }  :
     enabled: false        turns the pop-up off everywhere
     delaySeconds: 30      seconds on the site before it opens
     snoozeDays: 30        how long "No thanks" hides it
     skipPages: [...]      data-page values where it never opens (default checkout, welcome)
   It uses supabaseUrl and supabaseKey from config.js, like the rest of the site.
*/
(function () {
  "use strict";
  var C = window.PSI || {};
  var N = C.newsletter || {};
  if (N.enabled === false) return;

  var DELAY = Math.max(0, Number(N.delaySeconds == null ? 30 : N.delaySeconds)) * 1000;
  var SNOOZE = Math.max(1, Number(N.snoozeDays || 30)) * 864e5;
  var SKIP = N.skipPages || ["checkout", "welcome"];
  var KEY = "psi_newsletter";
  var TICK = 1000;

  var page = (document.body && document.body.getAttribute("data-page")) || "";
  if (SKIP.indexOf(page) !== -1) return;

  /* ---------- saved state: { ms: active time, state: "joined" | "closed", until: time } ---------- */
  var memory = {};
  function load() {
    try { return JSON.parse(window.localStorage.getItem(KEY)) || {}; } catch (e) { return memory; }
  }
  function save(s) {
    memory = s;
    try { window.localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* private mode: keep in memory */ }
  }
  var st = load();
  if (st.state === "joined") return;
  if (st.state === "closed" && Date.now() < Number(st.until || 0)) return;
  if (st.state === "closed") { st = { ms: DELAY }; save(st); } // snooze over: show again soon

  /* ---------- where this script lives, to build links to other pages ---------- */
  var me = document.currentScript;
  if (!me || !me.getAttribute("src")) me = document.querySelector('script[src*="newsletter-popup.js"]');
  var src = me ? me.getAttribute("src") || "" : "";
  var root = /assets\/newsletter-popup\.js/.test(src) ? src.replace(/assets\/newsletter-popup\.js.*$/, "") : "";

  function functionsUrl() { return String(C.supabaseUrl || "").replace(/\/+$/, "") + "/functions/v1"; }
  function headers() {
    var h = { "Content-Type": "application/json" };
    if (C.supabaseKey) { h.apikey = C.supabaseKey; h.Authorization = "Bearer " + C.supabaseKey; }
    return h;
  }
  function validEmail(s) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s || "").trim()); }

  /* ---------- styles (kept here so the pop-up is one file) ---------- */
  var CSS = [
    ".nlp-backdrop{position:fixed;inset:0;z-index:1000;background:rgba(3,6,15,.72);display:flex;align-items:center;justify-content:center;padding:20px;opacity:0;transition:opacity .2s ease}",
    ".nlp-backdrop.nlp-in{opacity:1}",
    ".nlp{position:relative;width:100%;max-width:520px;max-height:calc(100vh - 40px);overflow:auto;background:linear-gradient(180deg,#0B1325,#0A1122);border:1px solid #24365E;border-top:3px solid #2563EB;border-radius:4px;box-shadow:0 24px 64px rgba(0,0,0,.55);padding:36px 40px 28px;color:#F2F6FF;font-family:'Public Sans',system-ui,sans-serif;line-height:1.55;transform:translateY(12px);transition:transform .25s ease}",
    ".nlp-in .nlp{transform:none}",
    ".nlp-x{position:absolute;top:14px;right:14px;width:40px;height:40px;border-radius:50%;border:1px solid #3A4F7A;background:transparent;color:#F2F6FF;font-size:22px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center}",
    ".nlp-x:hover{border-color:#8DB4FF}",
    ".nlp-top{display:flex;align-items:center;gap:20px;margin:0 40px 22px 0}",
    ".nlp-hex{flex:0 0 auto;width:78px;height:88px;clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%);background:linear-gradient(160deg,#38BDF8,#2563EB 70%);display:flex;align-items:center;justify-content:center;font-family:'Saira',system-ui,sans-serif;font-weight:700;font-size:26px;color:#fff}",
    ".nlp-hex svg{width:38px;height:38px}",
    ".nlp-kicker{margin:0 0 4px;font-size:13px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:#38BDF8}",
    ".nlp-sub{margin:0;font-size:15px;color:#B4C3E0}",
    ".nlp h2{font-family:'Saira',system-ui,sans-serif;font-weight:700;font-size:32px;line-height:1.15;margin:0 0 12px}",
    ".nlp p.nlp-body{margin:0 0 22px;font-size:17px;color:#C9D6F0}",
    ".nlp form{display:flex;flex-direction:column;gap:12px;margin:0}",
    ".nlp label{font-weight:600;font-size:15px}",
    ".nlp input[type=email]{background:#050914;border:1px solid #3A4F7A;border-radius:4px;color:#F2F6FF;font-size:16px;padding:12px 14px;font-family:inherit;width:100%;min-height:48px;box-sizing:border-box}",
    ".nlp input[type=email]:focus-visible{outline:2px solid #8DB4FF;outline-offset:2px}",
    ".nlp .nlp-go{display:block;width:100%;background:#2563EB;color:#fff;border:0;border-radius:4px;font:600 17px/1.4 'Public Sans',system-ui,sans-serif;padding:14px 20px;cursor:pointer;text-align:center;text-decoration:none}",
    ".nlp .nlp-go:hover{background:#1D4ED8;color:#fff}",
    ".nlp .nlp-go[disabled]{opacity:.6;cursor:wait}",
    ".nlp-hp{position:absolute!important;left:-9999px!important;width:1px;height:1px;overflow:hidden}",
    ".nlp-msg{margin:0;min-height:1.4em;font-size:15px;color:#FFB4B4}",
    ".nlp-fine{margin:6px 0 0;font-size:14px;color:#9FB0CF;text-align:center}",
    ".nlp-no{display:block;margin:10px auto 0;background:none;border:0;color:#8DB4FF;font:600 15px 'Public Sans',system-ui,sans-serif;padding:13px 16px;min-height:44px;cursor:pointer}",
    ".nlp-no:hover{color:#C3D7FF;text-decoration:underline}",
    ".nlp-have{display:flex;align-items:center;justify-content:center;gap:10px;margin:14px 0 0;padding:6px 0;font-size:15px;font-weight:400;color:#C9D6F0;cursor:pointer}",
    ".nlp-have input{width:20px;height:20px;margin:0;accent-color:#2563EB;cursor:pointer}",
    ".nlp-code{margin:0 0 18px;padding:14px 16px;background:#050914;border:1px dashed #38BDF8;border-radius:4px;font-family:'Saira',system-ui,sans-serif;font-weight:700;font-size:26px;letter-spacing:.06em;text-align:center;color:#fff;user-select:all}",
    ".nlp :focus-visible{outline:2px solid #8DB4FF;outline-offset:3px}",
    "@media (max-width:640px){",
    ".nlp-backdrop{align-items:flex-end;padding:0}",
    ".nlp{max-width:none;border-radius:16px 16px 0 0;border-bottom:0;padding:30px 22px 22px;max-height:92vh;transform:translateY(100%)}",
    ".nlp::before{content:'';display:block;width:44px;height:4px;border-radius:2px;background:#3A4F7A;margin:-16px auto 16px}",
    ".nlp-top{gap:14px;margin-bottom:16px}",
    ".nlp-hex{width:56px;height:64px;font-size:19px}",
    ".nlp-hex svg{width:28px;height:28px}",
    ".nlp h2{font-size:26px}",
    ".nlp p.nlp-body{font-size:16px;margin-bottom:16px}",
    ".nlp .nlp-sub{display:none}",
    "}",
    "@media (prefers-reduced-motion:reduce){.nlp-backdrop,.nlp{transition:none}}"
  ].join("\n");

  var CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /* ---------- the pop-up ---------- */
  var open = false, shown = false, backdrop, box, lastFocus, timer;

  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) e.setAttribute(k, attrs[k]);
    if (html != null) e.innerHTML = html;
    return e;
  }

  function build() {
    if (!document.getElementById("nlp-style")) {
      var s = el("style", { id: "nlp-style" }); s.textContent = CSS; document.head.appendChild(s);
    }
    backdrop = el("div", { "class": "nlp-backdrop", "data-nlp": "backdrop" });
    box = el("div", { "class": "nlp", role: "dialog", "aria-modal": "true", "aria-labelledby": "nlp-title", "aria-describedby": "nlp-desc" });
    backdrop.appendChild(box);
    offerView();
    backdrop.addEventListener("mousedown", function (e) { if (e.target === backdrop) dismiss(); });
    document.addEventListener("keydown", onKey, true);
    document.body.appendChild(backdrop);
  }

  function offerView() {
    box.innerHTML =
      '<button type="button" class="nlp-x" aria-label="Close">&times;</button>' +
      '<div class="nlp-top"><div class="nlp-hex" aria-hidden="true">10%</div>' +
      '<div><p class="nlp-kicker">Bonus unlocked</p><p class="nlp-sub">Thanks for exploring PSI PM</p></div></div>' +
      '<h2 id="nlp-title">Take 10% off your first course</h2>' +
      '<p class="nlp-body" id="nlp-desc">Join our newsletter for exam tips, new class dates and PMI news. We\'ll email your code right away.</p>' +
      '<form novalidate>' +
      '<label for="nlp-email">Email address</label>' +
      '<input id="nlp-email" name="email" type="email" autocomplete="email" inputmode="email" placeholder="you@example.com" required>' +
      '<div class="nlp-hp" aria-hidden="true"><label for="nlp-web">Leave this empty</label><input id="nlp-web" name="website" type="text" tabindex="-1" autocomplete="off"></div>' +
      '<p class="nlp-msg" role="alert" aria-live="assertive"></p>' +
      '<button type="submit" class="nlp-go">Email me my 10% code</button>' +
      '</form>' +
      '<p class="nlp-fine">One code per person, for course tuition. Unsubscribe anytime.</p>' +
      '<label class="nlp-have" for="nlp-have"><input type="checkbox" id="nlp-have"> I\'m already signed up</label>' +
      '<button type="button" class="nlp-no">No thanks</button>';
    box.querySelector(".nlp-x").addEventListener("click", dismiss);
    box.querySelector(".nlp-no").addEventListener("click", dismiss);
    box.querySelector("#nlp-have").addEventListener("change", function (e) {
      if (!e.target.checked) return;
      st = { state: "joined", how: "said_signed_up" }; save(st);   // never shown again on this browser
      close(null);
    });
    box.querySelector("form").addEventListener("submit", submit);
  }

  function doneView(code) {
    var courses = root + "courses.html";
    box.innerHTML =
      '<button type="button" class="nlp-x" aria-label="Close">&times;</button>' +
      '<div class="nlp-top"><div class="nlp-hex" aria-hidden="true">' + CHECK + '</div>' +
      '<div><h2 id="nlp-title" style="margin:0" tabindex="-1">' + (code ? "Here's your code" : "Check your inbox") + '</h2>' +
      '<p class="nlp-sub" style="display:block">' + (code ? "Your 10% code is ready." : "Your 10% code is on its way.") + '</p></div></div>' +
      (code ? '<p class="nlp-code" id="nlp-code"></p>' : "") +
      '<p class="nlp-body" id="nlp-desc">' + (code
        ? "Enter it in the promotion code box when you pay for any open course. It's good for 3 months."
        : "Use it at checkout on any open course. It's good for 3 months. Not there? Check your spam folder.") + '</p>' +
      '<a class="nlp-go" href="' + courses + '">Browse courses</a>';
    if (code) box.querySelector("#nlp-code").textContent = code;
    box.querySelector(".nlp-x").addEventListener("click", dismiss);
    box.querySelector("#nlp-title").focus();
  }

  function alreadyView() {
    box.innerHTML =
      '<button type="button" class="nlp-x" aria-label="Close">&times;</button>' +
      '<div class="nlp-top"><div class="nlp-hex" aria-hidden="true">' + CHECK + '</div>' +
      '<div><h2 id="nlp-title" style="margin:0" tabindex="-1">You\'re already signed up</h2>' +
      '<p class="nlp-sub" style="display:block">Thanks for being on our list.</p></div></div>' +
      '<p class="nlp-body" id="nlp-desc">This email is already signed up for our newsletter, and its 10% code was sent when you joined. ' +
      'Can\'t find it? <a href="' + root + 'contact.html" style="color:#8DB4FF">Contact us</a>.</p>' +
      '<a class="nlp-go" href="' + root + 'courses.html">Browse courses</a>';
    box.querySelector(".nlp-x").addEventListener("click", dismiss);
    box.querySelector("#nlp-title").focus();
  }

  function focusables() {
    return Array.prototype.filter.call(
      box.querySelectorAll('a[href],button:not([disabled]),input:not([tabindex="-1"]),[tabindex="0"]'),
      function (e) { return !e.closest(".nlp-hp"); });
  }

  function onKey(e) {
    if (!open) return;
    if (e.key === "Escape" || e.key === "Esc") { e.preventDefault(); dismiss(); return; }
    if (e.key === "Tab") {
      var f = focusables(); if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      else if (!box.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    }
  }

  function show() {
    if (shown) return;
    shown = true; open = true;
    stop();
    lastFocus = document.activeElement;
    build();
    // let the browser paint once so the fade and slide run
    window.requestAnimationFrame(function () { window.requestAnimationFrame(function () { backdrop.classList.add("nlp-in"); }); });
    var input = box.querySelector("#nlp-email");
    if (input) input.focus();
  }

  function close(newState) {
    if (!open) return;
    open = false;
    if (newState === "closed") { st = { state: "closed", until: Date.now() + SNOOZE }; save(st); }
    document.removeEventListener("keydown", onKey, true);
    if (backdrop && backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
    if (lastFocus && typeof lastFocus.focus === "function" && document.contains(lastFocus)) lastFocus.focus();
  }

  // Closing before signing up snoozes it; closing the thank-you view changes nothing.
  function dismiss() { close(st.state === "joined" ? null : "closed"); }

  function submit(e) {
    e.preventDefault();
    var form = e.target, input = form.querySelector("#nlp-email"), msg = form.querySelector(".nlp-msg"), btn = form.querySelector(".nlp-go");
    var email = input.value.trim();
    if (!validEmail(email)) { msg.textContent = "Enter a valid email address."; input.setAttribute("aria-invalid", "true"); input.focus(); return; }
    input.removeAttribute("aria-invalid");
    msg.textContent = ""; btn.disabled = true; btn.textContent = "Sending your code...";
    fetch(functionsUrl() + "/newsletter-signup", {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ email: email, website: form.querySelector("#nlp-web").value, page: page || window.location.pathname })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, body: j }; });
    }).then(function (res) {
      if (res.ok && res.body && res.body.ok) {
        st = { state: "joined" }; save(st);
        if (res.body.already) { alreadyView(); return; }
        doneView(res.body.code || "");
        return;
      }
      throw new Error((res.body && res.body.message) || "We could not sign you up just now.");
    }).catch(function (err) {
      btn.disabled = false; btn.textContent = "Email me my 10% code";
      msg.textContent = (err && err.message ? err.message : "We could not sign you up just now.") + " Please try again.";
    });
  }

  /* ---------- the 30-second clock ---------- */
  function typing() {
    var a = document.activeElement;
    return !!a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) || !!(a && a.isContentEditable);
  }
  function tick() {
    if (shown) return;
    if (document.visibilityState && document.visibilityState !== "visible") return;
    st.ms = Number(st.ms || 0) + TICK;
    save(st);
    if (st.ms >= DELAY && !typing()) show();
  }
  function start() { if (!timer && !shown) timer = window.setInterval(tick, TICK); }
  function stop() { if (timer) { window.clearInterval(timer); timer = null; } }

  // Test hook (used by the automated tests only).
  window.PSI_NEWSLETTER = { show: show, close: close, state: function () { return load(); } };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
