// GA4, loaded only when scripts/build-site.mjs has a GA4_ID (the ID comes in data-ga). Google signals and
// ad personalisation are off, so no advertising features are used. Besides page views it sends three events,
// all by event delegation on the existing links and buttons, so the page markup needs no hooks:
//   play_click   a link to play.google.com            { page, page_lang, link_url }
//   app_click    a link into the web app at /app      { page, page_lang }
//   hero_toggle  the Christmas / Rooms hero switch    { mode: "xmas" | "rooms", page, page_lang }
// page and page_lang are registered as custom dimensions in the GA4 property (DecoHero web).
(function () {
  "use strict";
  var me = document.currentScript;
  var id = me && me.getAttribute("data-ga");
  if (!id) return;
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag("js", new Date());
  gtag("config", id, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });

  function base() {
    var lang = (document.documentElement.getAttribute("lang") || "").slice(0, 2).toLowerCase();
    return { page: location.pathname, page_lang: lang === "es" ? "es" : "en" };
  }
  function send(name, extra) {
    var p = base();
    for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) p[k] = extra[k];
    gtag("event", name, p);
  }

  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var toggle = t.closest(".ba-toggle [data-pair], [data-hero-mode]");
    if (toggle) {
      var mode = toggle.getAttribute("data-pair") || toggle.getAttribute("data-hero-mode");
      // Count real switches only, not a tap on the mode that is already showing.
      if (toggle.getAttribute("aria-pressed") !== "true") send("hero_toggle", { mode: mode });
      return;
    }
    var a = t.closest("a[href]");
    if (!a) return;
    if (a.hostname === "play.google.com") {
      send("play_click", { link_url: a.href });
    } else if (a.hostname === location.hostname && /^\/app(\/|$)/.test(a.pathname)) {
      send("app_click", {});
    }
  }, true);
})();
