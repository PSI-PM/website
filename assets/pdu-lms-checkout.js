/* PSI PM website: PDU course and study guide purchases go through the LMS.

   What it does
   - A "Buy now" or "Enroll" link for one of the eight self-paced PDU courses opens a short form
     (name and email) instead of the website's own checkout.
   - The form asks the LMS "pdu-checkout" function for a Stripe payment page and sends the visitor there.
     The LMS sets the price from its own courses table, so the price can never be changed in the browser.
   - Once Stripe confirms the payment, the LMS "stripe-webhook" function opens the course:
       new buyer          -> an LMS account in the PDU Courses area and an email to set a password
       existing student   -> the course appears on the Home page of every program they're in
   - Nothing is granted by this file. It only starts the payment.

   It handles links to  checkout.html?program=<key>  where <key> is one of the PDU course keys below,
   and a visit straight to checkout.html with such a key (for example an old bookmark).

   Settings go in config.js as  window.PSI.lmsPdu = { ... }  :
     courses: { "pdu-wbs": "<LMS course id>", ... }   REQUIRED. Paste the block that
                                                       supabase/lms_pdu_course_ids.sql prints.
     functionsUrl: "https://kxpjubgxqnsursqdpezc.supabase.co/functions/v1"   (the default)
     anonKey: "<Supabase anon public key>"            optional; supabaseKey from config.js is used if empty
     enabled: false                                    turns the handoff off (the old links work again)
   A key with no LMS course id is left alone, so the website's own checkout still handles it.
*/
(function () {
  "use strict";
  var C = window.PSI || {};
  var L = C.lmsPdu || {};
  if (L.enabled === false) return;

  var NAMES = {
    "pdu-wbs": "Work Breakdown Structure",
    "pdu-business-analysis": "Introduction to Business Analysis",
    "pdu-evm": "Earned Value Management",
    "pdu-network": "Advanced Project Network Diagramming and Schedule",
    "pdu-ccpm": "Mastering Critical Chain Project Management",
    "toc": "Theory of Constraints",
    "adv-scrum": "Advanced Scrum Mastery and Evidence-Based Management",
    "psm": "Professional Scrum Master Fundamentals",
    /* study guides (digital books, read in the LMS) */
    "book-capm-visual": "A Visual Study Guide for the CAPM Exam",
    "book-pmp-study": "PMP Exam Study Book",
    "book-pmp-visual": "The Complete PMP Visual System",
    "book-pmp-bundle": "PMP eBook Bundle"
  };
  function isBook(key) { return key.indexOf("book-") === 0; }
  var ALIASES = { "pdu-toc": "toc", "pdu-adv-scrum": "adv-scrum", "pdu-psm": "psm" };
  var COURSES = L.courses || {};
  var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var FUNCTIONS = String(L.functionsUrl || "https://kxpjubgxqnsursqdpezc.supabase.co/functions/v1").replace(/\/+$/, "");
  var KEY = L.anonKey || C.supabaseKey || "";

  /* leaving for Stripe; the tests swap this out, since a simulated browser can't leave the page */
  function go(u) {
    if (typeof window.__psiLmsPduGo === "function") window.__psiLmsPduGo(u);
    else window.location.assign(u);
  }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function handled(key) { return has(NAMES, key) && has(COURSES, key) && UUID.test(String(COURSES[key])); }

  /* the program key in a link such as "checkout.html?program=pdu-wbs" */
  function keyFromUrl(u) {
    if (!u || u.indexOf("checkout.html") === -1) return "";
    var q = u.split("#")[0].split("?")[1] || "";
    var m = /(?:^|&)program=([^&]*)/.exec(q);
    if (!m) return "";
    var k;
    try { k = decodeURIComponent(m[1]); } catch (e) { return ""; }
    /* earlier builds named three courses differently; treat those names as the current ones */
    return has(ALIASES, k) ? ALIASES[k] : k;
  }

  function priceFor(key) {
    var p = (C.prices || {})[key];
    return typeof p === "string" ? p : "";
  }

  /* ---------- styles (uses the site's own colors where they exist) ---------- */
  var CSS =
    ".lp-back{position:fixed;inset:0;z-index:90;background:rgba(3,6,15,.78);display:flex;align-items:center;justify-content:center;padding:20px}" +
    ".lp-box{position:relative;width:100%;max-width:480px;max-height:calc(100vh - 40px);overflow:auto;background:var(--surface,#0B1325);color:var(--text,#F2F6FF);border:1px solid var(--line-2,#1B2A4A);border-top:3px solid var(--accent,#2563EB);padding:32px 28px;font-family:var(--body,system-ui,sans-serif)}" +
    ".lp-box h2{font-family:var(--heading,system-ui,sans-serif);font-weight:700;font-size:26px;line-height:1.15;margin:0 36px 6px 0}" +
    ".lp-sub{margin:0 0 22px;color:var(--muted,#B4C3E0);font-size:15px}" +
    ".lp-box form{display:flex;flex-direction:column;gap:16px}" +
    ".lp-box label{display:block;font-weight:600;font-size:15px;margin-bottom:6px}" +
    ".lp-box input{width:100%;box-sizing:border-box}" +
    ".lp-note{margin:0;font-size:14px;color:var(--muted-2,#9FB0CF)}" +
    ".lp-msg{margin:0;font-size:15px;min-height:1.4em;color:#FFB4B4}" +
    ".lp-x{position:absolute;top:10px;right:10px;width:44px;height:44px;border:0;background:none;color:inherit;font-size:26px;line-height:1;cursor:pointer}" +
    ".lp-x:focus-visible{outline:2px solid var(--link,#8DB4FF)}";

  function addStyles() {
    if (document.getElementById("lp-css")) return;
    var s = document.createElement("style");
    s.id = "lp-css";
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ---------- the form ---------- */
  var openBox = null, lastFocus = null;

  function close(onCheckoutPage) {
    if (!openBox) return;
    openBox.parentNode.removeChild(openBox);
    openBox = null;
    document.removeEventListener("keydown", onKey, true);
    if (onCheckoutPage) { go("pdu.html"); return; }
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function onKey(e) {
    if (!openBox) return;
    if (e.key === "Escape") { e.preventDefault(); close(openBox.getAttribute("data-checkout") === "1"); return; }
    if (e.key !== "Tab") return;
    var f = openBox.querySelectorAll("button,input,a[href]");
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    for (var k in attrs) if (has(attrs, k)) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    return n;
  }

  function open(key, onCheckoutPage) {
    if (openBox) return;
    addStyles();
    lastFocus = document.activeElement;
    var name = NAMES[key], price = priceFor(key);

    var back = el("div", { "class": "lp-back", "data-checkout": onCheckoutPage ? "1" : "0" });
    var box = el("div", { "class": "lp-box", role: "dialog", "aria-modal": "true", "aria-labelledby": "lp-title" });
    var x = el("button", { type: "button", "class": "lp-x", "aria-label": "Close" }, "×");
    var h = el("h2", { id: "lp-title" }, name);
    var sub = el("p", { "class": "lp-sub" }, (price ? price + ". " : "") + (key === "book-pmp-bundle" ? "PMP Exam Study Book + The Complete PMP Visual System, both read online in the PSI PM LMS." : isBook(key) ? "Digital study guide, read online in the PSI PM LMS." : "Self-paced online, with a certificate on completion."));
    var form = el("form", { novalidate: "" });

    var f1 = el("div"), l1 = el("label", { "for": "lp-name" }, "Full name");
    var i1 = el("input", { id: "lp-name", name: "name", type: "text", autocomplete: "name", required: "", maxlength: "120" });
    f1.appendChild(l1); f1.appendChild(i1);
    var f2 = el("div"), l2 = el("label", { "for": "lp-email" }, "Email");
    var i2 = el("input", { id: "lp-email", name: "email", type: "email", autocomplete: "email", required: "", maxlength: "254" });
    f2.appendChild(l2); f2.appendChild(i2);

    var note = el("p", { "class": "lp-note" },
      "Already a PSI PM LMS student? Use the email you sign in with and the " + (key === "book-pmp-bundle" ? "books are" : isBook(key) ? "book is" : "course is") + " added to your Home page. " +
      "New to the LMS? We email you a link to set your password.");
    var msg = el("p", { "class": "lp-msg", role: "alert" });
    var btn = el("button", { type: "submit", "class": "btn btn-primary btn-block" }, "Continue to secure payment");

    form.appendChild(f1); form.appendChild(f2); form.appendChild(note); form.appendChild(msg); form.appendChild(btn);
    box.appendChild(x); box.appendChild(h); box.appendChild(sub); box.appendChild(form);
    back.appendChild(box);
    document.body.appendChild(back);
    openBox = back;

    x.addEventListener("click", function () { close(onCheckoutPage); });
    back.addEventListener("click", function (e) { if (e.target === back) close(onCheckoutPage); });
    document.addEventListener("keydown", onKey, true);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      pay(key, i1, i2, msg, btn);
    });
    i1.focus();
  }

  function pay(key, nameInput, emailInput, msg, btn) {
    var name = String(nameInput.value || "").trim();
    var email = String(emailInput.value || "").trim().toLowerCase();
    msg.textContent = "";
    if (name.length < 2) { msg.textContent = "Enter your full name."; nameInput.focus(); return; }
    if (!EMAIL.test(email)) { msg.textContent = "Enter a valid email address."; emailInput.focus(); return; }

    btn.disabled = true;
    var label = btn.textContent;
    btn.textContent = "Opening the payment page…";
    var headers = { "Content-Type": "application/json" };
    if (KEY) { headers.apikey = KEY; headers.Authorization = "Bearer " + KEY; }
    var body = {
      course_id: String(COURSES[key]),
      name: name,
      email: email,
      source: "psi-website",
      cancel_url: window.location.href.split("#")[0]
    };

    function fail(text) {
      msg.textContent = text || "The payment page could not be opened. Please try again, or contact us for an invoice.";
      btn.disabled = false;
      btn.textContent = label;
    }
    var req;
    try {
      req = window.fetch(FUNCTIONS + "/pdu-checkout", { method: "POST", headers: headers, body: JSON.stringify(body) });
    } catch (e) { fail(); return; }
    req.then(function (r) {
      return r.json().then(function (j) { return { ok: r.ok, j: j }; }, function () { return { ok: false, j: {} }; });
    }).then(function (res) {
      var u = res.j && res.j.url;
      if (res.ok && typeof u === "string" && /^https:\/\/checkout\.stripe\.com\//.test(u)) {
        go(u);
        return;
      }
      fail(res.j && typeof res.j.message === "string" ? res.j.message : "");
    }, function () { fail("Could not reach the payment service. Please check your connection and try again."); });
  }

  /* ---------- hook the links ---------- */
  function linkKey(a) {
    return keyFromUrl(a.getAttribute("data-href") || "") || keyFromUrl(a.getAttribute("href") || "");
  }
  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest ? e.target.closest("a") : null;
    if (!a) return;
    var key = linkKey(a);
    if (!handled(key)) return;
    e.preventDefault();
    e.stopPropagation();
    open(key, false);
  }, true);

  /* a visit straight to checkout.html?program=<PDU key> */
  function onCheckout() {
    var page = (document.body && document.body.getAttribute("data-page")) || "";
    var here = String(window.location.pathname || "");
    if (page !== "checkout" && !/checkout\.html$/.test(here)) return;
    var key = keyFromUrl("checkout.html" + (window.location.search || ""));
    if (handled(key)) open(key, true);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", onCheckout);
  else onCheckout();

  /* for the tests */
  window.__psiLmsPdu = { keyFromUrl: keyFromUrl, handled: handled, names: NAMES };
})();
