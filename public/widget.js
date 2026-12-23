/*!
 * Dalil embeddable chat widget.
 *
 *   <script src="https://YOUR-DALIL-HOST/widget.js" defer></script>
 *
 * Optional attributes on the script tag:
 *   data-lang="ar|en"         interface language (default: the page's <html lang>)
 *   data-position="left|right" side of the screen (default: right, left for RTL pages)
 *   data-label="..."          accessible name of the launcher button
 */
(function () {
  "use strict";
  if (window.__dalilWidget) return;
  window.__dalilWidget = true;

  var script = document.currentScript;
  if (!script || !script.src) return;

  var origin = new URL(script.src).origin;
  var pageLang = (document.documentElement.lang || "en").slice(0, 2).toLowerCase();
  var lang = script.dataset.lang || (pageLang === "ar" ? "ar" : "en");
  var rtl = lang === "ar";
  var position = script.dataset.position;
  var side = position === "left" || position === "right" ? position : rtl ? "left" : "right";
  var label = script.dataset.label || (rtl ? "افتح المحادثة مع المساعد" : "Open the support assistant");

  var css =
    ".dalil-launcher{position:fixed;bottom:20px;" + side + ":20px;z-index:2147483000;width:56px;height:56px;border:0;border-radius:14px;" +
    "background:#15171b;color:#f6f6f3;display:grid;place-items:center;cursor:pointer;box-shadow:0 10px 30px -10px rgba(0,0,0,.45);transition:transform .16s}" +
    ".dalil-launcher:hover{transform:translateY(-2px)}.dalil-launcher:focus-visible{outline:3px solid #39b38f;outline-offset:3px}" +
    ".dalil-frame{position:fixed;bottom:88px;" + side + ":20px;z-index:2147483000;width:min(400px,calc(100vw - 24px));height:min(640px,calc(100vh - 120px));" +
    "border:1px solid rgba(0,0,0,.12);border-radius:16px;background:#fff;box-shadow:0 24px 60px -20px rgba(0,0,0,.4);opacity:0;transform:translateY(8px);" +
    "pointer-events:none;transition:opacity .18s,transform .18s}" +
    ".dalil-frame[data-open]{opacity:1;transform:none;pointer-events:auto}" +
    "@media (max-width:480px){.dalil-frame{inset:0;width:100vw;height:100dvh;border-radius:0;bottom:0}}" +
    "@media (prefers-reduced-motion:reduce){.dalil-launcher,.dalil-frame{transition:none}}";

  var style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  var button = document.createElement("button");
  button.type = "button";
  button.className = "dalil-launcher";
  button.setAttribute("aria-label", label);
  button.setAttribute("aria-expanded", "false");
  button.innerHTML =
    '<svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><path d="M12.4 8.6l8.3 9.1c1.25 1.37.3 3.55-1.55 3.55H9.6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><rect x="20.6" y="7.6" width="4" height="4" rx="1" fill="#39b38f"/></svg>';

  var frame = null;

  function open() {
    if (!frame) {
      frame = document.createElement("iframe");
      frame.className = "dalil-frame";
      frame.title = rtl ? "مساعد خدمة العملاء" : "Support assistant";
      frame.src = origin + "/embed?lang=" + encodeURIComponent(lang);
      frame.setAttribute("allow", "clipboard-write");
      document.body.appendChild(frame);
      // Let the iframe paint before animating in.
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          frame.setAttribute("data-open", "");
        });
      });
    } else {
      frame.setAttribute("data-open", "");
    }
    button.setAttribute("aria-expanded", "true");
  }

  function close() {
    if (frame) frame.removeAttribute("data-open");
    button.setAttribute("aria-expanded", "false");
    button.focus();
  }

  button.addEventListener("click", function () {
    if (button.getAttribute("aria-expanded") === "true") close();
    else open();
  });

  window.addEventListener("message", function (event) {
    if (event.origin !== origin) return;
    if (event.data && event.data.type === "dalil:close") close();
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && button.getAttribute("aria-expanded") === "true") close();
  });

  document.body.appendChild(button);
})();
