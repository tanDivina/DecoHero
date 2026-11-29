// DecoHero landing: the before/after comparison that plays through the samples, the phone that plays the
// three steps, the Christmas tree viewer, scroll reveals, the room picker and the Android waitlist form
// (Hero Inbox). No library, no tracking. The page works without this file: every part has a static form.
(function () {
  "use strict";

  var root = document.documentElement;
  var calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };
  // Runs fn(true) while el is on screen and fn(false) when it leaves, so nothing animates out of sight.
  var whileVisible = function (el, fn) {
    if (!("IntersectionObserver" in window)) { fn(true); return; }
    new IntersectionObserver(function (entries) {
      fn(entries[entries.length - 1].isIntersecting);
    }, { threshold: 0.35 }).observe(el);
  };
  var load = function (src) {
    return new Promise(function (resolve) {
      var im = new Image();
      im.onload = im.onerror = resolve;
      im.src = src;
    });
  };

  // ---- before/after comparison. Without this script the two pictures simply sit side by side. ----
  // A native range input does the work, so dragging, touch and the arrow keys all behave as usual.
  // Left alone, the divider wipes back to the photo and then across to the next design, on a loop.
  // Dragging, the dots or the pause button stop the loop; it also rests while off screen or in a hidden tab.
  var compare = document.getElementById("compare");
  if (compare) {
    var stage = compare.querySelector(".ba-stage");
    var range = compare.querySelector(".ba-range");
    var handle = compare.querySelector(".ba-handle");
    var bar = compare.querySelector(".ba-bar");
    var dotsBox = compare.querySelector(".ba-dots");
    var playBtn = compare.querySelector(".ba-play");
    var imgs = compare.querySelectorAll(".ba-pane img");
    var afterTag = compare.querySelector(".ba-tag-after");
    var buttons = compare.querySelectorAll(".ba-toggle button");
    var samples = JSON.parse(compare.dataset.samples);
    var pairName = compare.dataset.start === "rooms" ? "rooms" : "xmas";
    var wanted = pairName;
    var pair = samples[pairName];
    var index = 0;
    var pos = pair.start;
    var auto = !calm;      // the visitor has not stopped the loop
    var seen = false;      // the stage is on screen
    var run = 0;           // id of the running loop; raising it cancels every pending step
    var looping = false;
    var dots = [];

    var paint = function (value) {
      pos = Math.max(0, Math.min(100, value));
      stage.style.setProperty("--pos", pos.toFixed(2) + "%");
      range.value = Math.round(pos);
      range.setAttribute("aria-valuetext", Math.round(pos) + "%");
    };
    var tween = function (to, ms, id, done) {
      var from = pos, t0 = null;
      var frame = function (now) {
        if (id !== run) return;
        if (t0 === null) t0 = now;
        var k = Math.min(1, (now - t0) / ms);
        var eased = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        paint(from + (to - from) * eased);
        if (k < 1) requestAnimationFrame(frame); else if (done) done();
      };
      requestAnimationFrame(frame);
    };
    var later = function (ms, id, fn) { setTimeout(function () { if (id === run) fn(); }, ms); };

    var mark = function () {
      each(dots, function (d, i) { d.setAttribute("aria-pressed", String(i === index)); });
    };
    // Puts design i in the "after" pane once it has loaded, so the stage never shows a half-loaded picture.
    var showItem = function (i, then) {
      var name = pairName, item = pair.items[i];
      load(item.src).then(function () {
        if (name !== pairName) return;
        index = i;
        imgs[1].src = item.src; imgs[1].alt = item.alt;
        afterTag.textContent = item.tag;
        mark();
        if (then) then();
      });
    };
    var halt = function () { run++; looping = false; };
    var setAuto = function (on) {
      auto = on;
      compare.classList.toggle("ba-paused", !on);
      playBtn.setAttribute("aria-label", on ? compare.dataset.pause : compare.dataset.play);
    };
    var stop = function () { halt(); setAuto(false); };
    var buildDots = function () {
      dotsBox.textContent = "";
      dots = pair.items.map(function (item, i) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "ba-dot";
        b.setAttribute("aria-label", item.name);
        b.appendChild(document.createElement("span"));
        b.addEventListener("click", function () {
          stop();
          var id = run;
          showItem(i, function () {
            if (id !== run) return;
            if (calm) paint(pair.rest); else tween(pair.rest, 700, id);
          });
        });
        dotsBox.appendChild(b);
        return b;
      });
      mark();
    };

    // One turn: back to the photo, (swap in the next design while it is covered), across to the design, rest.
    var turn = function (id, advance) {
      tween(100, 1300, id, function () {
        var reveal = function () {
          later(450, id, function () {
            tween(pair.rest, 1800, id, function () {
              later(3000, id, function () { turn(id, true); });
            });
          });
        };
        if (advance) showItem((index + 1) % pair.items.length, reveal); else reveal();
      });
    };
    var play = function (first) {
      if (!auto || !seen || document.hidden || looping) return;
      looping = true;
      var id = ++run;
      later(first ? 1600 : 700, id, function () { turn(id, !first); });
    };

    compare.classList.add("ba-on");
    range.hidden = false;
    handle.hidden = false;
    bar.hidden = false;
    playBtn.hidden = calm;
    buildDots();
    paint(pos);
    setAuto(auto);

    var fromVisitor = function () { stop(); paint(Number(range.value)); };
    range.addEventListener("input", fromVisitor);
    range.addEventListener("change", fromVisitor);
    range.addEventListener("pointerdown", stop);
    playBtn.addEventListener("click", function () {
      if (auto) { stop(); return; }
      setAuto(true);
      play(false);
    });
    var started = false;
    whileVisible(stage, function (on) {
      seen = on;
      if (on) { play(!started); started = true; } else halt();
    });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) halt(); else play(false);
    });

    // ---- Rooms / Christmas: swaps the sample in the comparison. The stage keeps its size. ----
    var other = pairName === "xmas" ? "rooms" : "xmas";
    var warm = function () { load(samples[other].before); load(samples[other].items[0].src); };
    var show = function (name) {
      if (!samples[name] || name === wanted) return;
      wanted = name;
      var next = samples[name];
      each(buttons, function (b) { b.setAttribute("aria-pressed", String(b.dataset.pair === name)); });
      halt();
      // Swap only once both pictures are in, so the stage never shows half a pair.
      Promise.all([load(next.before), load(next.items[0].src)]).then(function () {
        if (wanted !== name) return;
        halt();
        pairName = name; pair = next; index = 0;
        imgs[0].src = pair.before; imgs[0].alt = pair.beforeAlt;
        imgs[1].src = pair.items[0].src; imgs[1].alt = pair.items[0].alt;
        afterTag.textContent = pair.items[0].tag;
        compare.classList.toggle("ba-xmas", name === "xmas");
        buildDots();
        // The tree stands mid-picture, so start the divider left of it; the room pairs start in the middle.
        paint(pair.start);
        play(true);
      });
    };
    each(buttons, function (b) {
      b.addEventListener("click", function () { show(b.dataset.pair); });
      if (b.dataset.pair === other) {
        b.addEventListener("pointerenter", warm, { once: true });
        b.addEventListener("focus", warm, { once: true });
      }
    });
  }

  // ---- cycler: one of several panes shown at a time, picked by its button, moving on by itself ----
  // The timer is the CSS animation of the active item's .cyc-bar: when it ends, the next item is shown.
  // So with reduced motion (no animations) nothing advances, and off screen the animation is paused.
  var cycler = function (box, items, panes, onShow) {
    var at = -1;
    var showAt = function (i) {
      at = i;
      each(items, function (el, n) {
        el.classList.toggle("is-active", n === i);
        var b = el.querySelector("button");
        if (b) b.setAttribute("aria-pressed", String(n === i));
      });
      each(panes, function (el, n) { el.classList.toggle("is-active", n === i); });
      if (onShow) onShow(i);
    };
    each(items, function (el, n) {
      el.addEventListener("click", function () {
        box.classList.add("cyc-manual");
        showAt(n);
      });
    });
    box.addEventListener("animationend", function (ev) {
      if (ev.animationName !== "cyc-fill" || box.classList.contains("cyc-manual")) return;
      showAt((at + 1) % items.length);
    });
    whileVisible(box, function (on) { box.classList.toggle("cyc-playing", on); });
    showAt(0);
  };

  // ---- how it works: the three app screens play in one phone ----
  var flow = document.getElementById("flow");
  if (flow) {
    var phone = flow.querySelector(".flow-phone");
    phone.hidden = false;
    flow.classList.add("flow-on");
    cycler(flow, flow.querySelectorAll(".step"), phone.querySelectorAll("img"));
  }

  // ---- Christmas: one large picture of the sample room, the tree styles take turns in it ----
  var treeShow = document.getElementById("tree-show");
  if (treeShow) {
    var view = treeShow.querySelector(".tree-view");
    var viewTag = view.querySelector(".tree-view-tag");
    var tiles = treeShow.querySelectorAll(".tree");
    // The tiles become small thumbnails: ask for the small files before the lazy pictures load.
    each(tiles, function (t) { t.querySelector("img").sizes = "80px"; });
    view.hidden = false;
    treeShow.classList.add("on");
    cycler(treeShow, tiles, view.querySelectorAll("img"), function (i) {
      var tag = tiles[i].querySelector(".ba-tag");
      viewTag.textContent = tag.textContent;
      viewTag.classList.toggle("ba-tag-after", tag.classList.contains("ba-tag-after"));
    });
  }

  // ---- Christmas room gallery: cards in a row you can swipe. Each card shows the photo first and wipes to
  // the tree design the first time it is in view; a tap flips it back and forth. Without this script (and
  // with reduced motion) every card simply shows the design. ----
  var gallery = document.getElementById("xmas-gallery");
  if (gallery) {
    var track = gallery.querySelector(".xg-track");
    var cards = gallery.querySelectorAll(".xg-card");
    var nav = gallery.querySelector(".xg-nav");
    var prev = gallery.querySelector(".xg-prev");
    var next = gallery.querySelector(".xg-next");
    var setCard = function (card, after) {
      card.classList.toggle("is-after", after);
      card.querySelector(".xg-flip").setAttribute("aria-pressed", String(after));
    };
    // The white divider line shows only while a card is wiping.
    var wipe = function (card, after) {
      card.classList.add("wiping");
      clearTimeout(card.wipeTimer);
      card.wipeTimer = setTimeout(function () { card.classList.remove("wiping"); }, 1350);
      setCard(card, after);
    };
    gallery.classList.add("xg-on");
    var wipeIn = !calm && "IntersectionObserver" in window;
    var inView = wipeIn ? new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var card = e.target;
        inView.unobserve(card);
        setTimeout(function () { if (!card.dataset.touched) wipe(card, true); }, 550);
      });
    }, { threshold: 0.6 }) : null;
    each(cards, function (card) {
      setCard(card, !wipeIn);
      if (inView) inView.observe(card);
      card.querySelector(".xg-flip").addEventListener("click", function () {
        card.dataset.touched = "1";
        wipe(card, !card.classList.contains("is-after"));
      });
    });
    var ends = function () {
      prev.disabled = track.scrollLeft < 8;
      next.disabled = track.scrollLeft > track.scrollWidth - track.clientWidth - 8;
    };
    var slide = function (dir) {
      track.scrollBy({ left: dir * Math.max(260, track.clientWidth * 0.7), behavior: calm ? "auto" : "smooth" });
    };
    prev.addEventListener("click", function () { slide(-1); });
    next.addEventListener("click", function () { slide(1); });
    track.addEventListener("scroll", ends, { passive: true });
    window.addEventListener("resize", ends);
    nav.hidden = false;
    gallery.querySelector(".xg-hint").hidden = false;
    ends();
  }

  // ---- reveal on scroll: parts fade up once, the first time they come into view ----
  var reveals = document.querySelectorAll(".reveal");
  if (reveals.length && !calm && "IntersectionObserver" in window) {
    root.classList.add("reveal-on");
    var seenOnce = new IntersectionObserver(function (entries) {
      var n = 0;
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target, delay = n++ * 70;
        el.style.transitionDelay = delay + "ms";
        el.classList.add("in");
        seenOnce.unobserve(el);
        // The stagger is for the entrance only: clear it so later hover transitions start at once.
        setTimeout(function () { el.style.transitionDelay = ""; }, delay + 1000);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    each(reveals, function (el) { seenOnce.observe(el); });
  }

  // ---- styles: show all 12 styles on another sample room ----
  var rooms = document.getElementById("rooms");
  var grid = document.getElementById("style-grid");
  if (rooms && grid) {
    var chips = rooms.querySelectorAll(".room-chip");
    var pics = grid.querySelectorAll("img[data-style]");
    var current = 0;
    // Tiles fade back in one after another (the delay is read by the stylesheet).
    for (var s = 0; s < pics.length; s++) pics[s].style.setProperty("--i", String(s));
    var pick = function (chip) {
      var room = chip.dataset.room;
      var turn = ++current;
      for (var i = 0; i < chips.length; i++) chips[i].setAttribute("aria-pressed", String(chips[i] === chip));
      grid.classList.add("swapping");
      // Load the new room's 12 pictures first, so tiles never flash empty, then swap them in together.
      var left = pics.length;
      var swap = function () {
        if (--left > 0 || turn !== current) return;
        for (var k = 0; k < pics.length; k++) {
          var img = pics[k];
          img.src = "/img/rooms/thumb-" + room + "-" + img.dataset.style + ".webp";
          img.alt = grid.dataset.alt.replace("{room}", chip.dataset.alt).replace("{style}", img.dataset.name);
        }
        grid.classList.remove("swapping");
      };
      for (var n = 0; n < pics.length; n++) {
        var pre = new Image();
        pre.onload = pre.onerror = swap;
        pre.src = "/img/rooms/thumb-" + room + "-" + pics[n].dataset.style + ".webp";
      }
    };
    for (var c = 0; c < chips.length; c++) {
      chips[c].addEventListener("click", function () { pick(this); });
    }
    rooms.hidden = false;
  }

  // ---- Android waitlist -> Hero Inbox ----
  var form = document.getElementById("waitlist");
  var thanks = document.getElementById("waitlist-thanks");
  if (!form || !thanks) return;
  var msg = document.getElementById("wl-msg");
  var button = form.querySelector("button[type=submit]");
  var buttonText = button.textContent;

  function done() {
    form.hidden = true;
    thanks.hidden = false;
    thanks.focus();
  }

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    msg.textContent = "";
    // Honeypot: people never see this field. Bots that fill it get the thank-you and nothing is sent.
    if (form.elements.company.value) { done(); return; }
    var email = form.elements.email.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      msg.textContent = form.dataset.invalid;
      form.elements.email.focus();
      return;
    }
    if (!window.HeroInbox) { msg.textContent = form.dataset.error; return; }
    button.disabled = true;
    button.textContent = form.dataset.sending;
    window.HeroInbox.submit({
      site: "deco.hero-apps.com",
      form: "android-waitlist",
      email: email,
      lang: form.dataset.lang
    }).then(function (ok) {
      if (ok) { done(); return; }
      throw new Error("not stored");
    }).catch(function () {
      button.disabled = false;
      button.textContent = buttonText;
      msg.textContent = form.dataset.error;
    });
  });
})();
