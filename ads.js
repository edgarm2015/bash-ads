/*! bash-ads — free picture, animated and video ads for Bash projects. https://github.com/edgarm2015/bash-ads
 *
 * Usage:
 *   <script src="https://cdn.jsdelivr.net/gh/edgarm2015/bash-ads@main/ads.js" defer></script>
 *   <div data-bash-ad="square"></div>   (1:1 cube ad)
 *   <div data-bash-ad="banner"></div>   (wide rectangle ad, 728x90 shape)
 *   <div data-bash-ad="tower"></div>    (tall rectangle ad, 160x600 shape)
 *
 * Ads can move. They play silently, only while on screen. Add data-still to the
 * script tag or to one placeholder to show still pictures only.
 */
(function () {
  "use strict";
  if (window.__bashAdsLoaded) return;
  window.__bashAdsLoaded = true;

  var script = document.currentScript;
  var base = script && script.src ? script.src.replace(/[^/]*(\?.*)?$/, "") : "https://cdn.jsdelivr.net/gh/edgarm2015/bash-ads@main/";
  var SERVER = "https://3000-03hgjoeawy55m0g4x7mjx271o.proxy.onbash.tv";
  var cdnList = base + "ads.json";
  // Live list from the review server (new ads show instantly), with the CDN copy as backup.
  var listUrl = (script && script.getAttribute("data-list")) || SERVER + "/api/ads";
  var statsUrl = (script && script.getAttribute("data-stats")) || SERVER + "/api/hit";

  // Anonymous counts: how often each ad is seen and clicked. Nothing about the visitor is sent.
  function beacon(data) {
    if (statsUrl === "off") return;
    try {
      var body = JSON.stringify(data);
      if (navigator.sendBeacon && navigator.sendBeacon(statsUrl, body)) return;
      fetch(statsUrl, { method: "POST", body: body, keepalive: true, mode: "no-cors" }).catch(function () {});
    } catch (e) {}
  }
  var viewQueue = [], viewTimer = null, seen = {};
  function queueView(id) {
    if (seen[id]) return;
    seen[id] = true;
    viewQueue.push(id);
    if (!viewTimer) viewTimer = setTimeout(function () { viewTimer = null; var v = viewQueue; viewQueue = []; beacon({ views: v }); }, 1000);
  }
  var io = window.IntersectionObserver ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { queueView(e.target.getAttribute("data-ad-id")); io.unobserve(e.target); }
    });
  }, { threshold: 0.5 }) : null;

  var reduced = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)").matches : false;
  var saveData = !!(navigator.connection && navigator.connection.saveData);
  var noMotion = !!(script && script.hasAttribute("data-still"));
  var visible = [], players = [];

  function play(v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  function sync(v) {
    if (visible.indexOf(v) >= 0 && !document.hidden && v._auto) play(v);
    else { v.pause(); if (!v.muted && !document.hidden) { v.muted = true; v._label(); } }
  }
  var motionIo = window.IntersectionObserver ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var v = e.target, i = visible.indexOf(v);
      if (e.isIntersecting && i < 0) visible.push(v);
      if (!e.isIntersecting && i >= 0) visible.splice(i, 1);
      sync(v);
    });
  }, { threshold: 0.5 }) : null;
  document.addEventListener("visibilitychange", function () { visible.slice().forEach(sync); });

  var ICONS = {
    play: '<path d="M8 5v14l11-7z"/>',
    muted: '<path d="M4 9v6h4l5 5V4L8 9zM16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="2"/>',
    on: '<path d="M4 9v6h4l5 5V4L8 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2"/>'
  };

  // Lays the moving version over the still picture, so the picture is what's left if it can't play.
  function addMotion(box, link, ad) {
    if (!motionIo) return;
    var isVideo = ad.kind === "video", wait = reduced || saveData;
    if (wait && !isVideo) return;
    var v = document.createElement("video");
    v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true;
    v.setAttribute("muted", ""); v.setAttribute("playsinline", "");
    v.preload = "none";
    v.setAttribute("aria-hidden", "true");
    v.disablePictureInPicture = true;
    v._auto = !wait;
    v._label = function () {};
    v.src = /^https?:/.test(ad.video) ? ad.video : SERVER + "/ad-video/" + ad.id + ".mp4";
    v.style.opacity = "0";
    v.addEventListener("playing", function () { v.style.opacity = "1"; });
    link.appendChild(v);
    if (isVideo && (ad.sound || wait)) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "bash-ad-btn";
      v._label = function () {
        var mode = !v._auto ? "play" : v.muted ? "muted" : "on";
        b.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">' + ICONS[mode] + "</svg>";
        b.setAttribute("aria-label", mode === "play" ? "Play ad" : mode === "muted" ? "Turn ad sound on" : "Turn ad sound off");
        b.style.display = mode === "play" || ad.sound ? "" : "none";
      };
      b.addEventListener("click", function () {
        if (!v._auto) v._auto = true;
        else {
          v.muted = !v.muted;
          if (!v.muted) players.forEach(function (o) { if (o !== v && !o.muted) { o.muted = true; o._label(); } });
        }
        play(v);
        v._label();
      });
      v.addEventListener("error", function () { b.remove(); });
      v._label();
      box.appendChild(b);
    }
    v.addEventListener("error", function () { motionIo.unobserve(v); v.remove(); });
    players.push(v);
    motionIo.observe(v);
  }

  var SHAPES = {
    square: { ratio: "1 / 1", maxWidth: "300px" },
    banner: { ratio: "728 / 90", maxWidth: "728px" },
    tower: { ratio: "160 / 600", maxWidth: "160px" }
  };

  var css =
    ".bash-ad{position:relative;display:block;width:100%;margin:0 auto;overflow:hidden;border-radius:8px;" +
    "background:#0001;line-height:0;text-decoration:none;box-sizing:border-box}" +
    ".bash-ad>a{display:block;width:100%;height:100%;text-decoration:none}" +
    ".bash-ad video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;pointer-events:none}" +
    ".bash-ad-btn{position:absolute;left:4px;bottom:4px;width:32px;height:32px;padding:0;margin:0;border:0;border-radius:50%;" +
    "display:flex;align-items:center;justify-content:center;color:#fff;background:#000a;cursor:pointer}" +
    ".bash-ad img{width:100%;height:100%;object-fit:cover;display:block;border:0}" +
    ".bash-ad-tag{position:absolute;top:4px;right:4px;font:600 10px/1 system-ui,sans-serif;letter-spacing:.04em;" +
    "color:#fff;background:#000a;padding:3px 5px;border-radius:4px;pointer-events:none}";

  function addStyle() {
    if (document.getElementById("bash-ads-style")) return;
    var s = document.createElement("style");
    s.id = "bash-ads-style";
    s.textContent = css;
    (document.head || document.documentElement).appendChild(s);
  }

  var listPromise = null;
  function getList() {
    if (!listPromise) {
      var load = function (u) {
        return fetch(u, { cache: "no-cache" })
          .then(function (r) { if (!r.ok) throw 0; return r.json(); })
          .then(function (d) { if (!Array.isArray(d.ads)) throw 0; return d.ads; });
      };
      listPromise = load(listUrl)
        .catch(function () { return listUrl === cdnList ? [] : load(cdnList); })
        .catch(function () { return []; });
    }
    return listPromise;
  }

  function norm(u) {
    return String(u || "").replace(/^https?:\/\//, "").replace(/\/+$/, "").toLowerCase();
  }

  function ownLink() {
    try { return window.bash && window.bash.space && window.bash.space.publicUrl; } catch (e) { return null; }
  }

  var shown = {};
  function pick(ads, shape) {
    var mine = norm(ownLink());
    var pool = ads.filter(function (a) { return a.shape === shape && (!mine || norm(a.link) !== mine); });
    var fresh = pool.filter(function (a) { return !shown[a.id]; });
    var from = fresh.length ? fresh : pool;
    if (!from.length) return null;
    var ad = from[Math.floor(Math.random() * from.length)];
    shown[ad.id] = true;
    return ad;
  }

  function render(el, ads) {
    var shape = (el.getAttribute("data-bash-ad") || "square").toLowerCase();
    if (!SHAPES[shape]) shape = "square";
    var ad = pick(ads, shape);
    el.setAttribute("data-bash-ad-filled", "1");
    if (!ad) { el.style.display = "none"; return; }
    var spec = SHAPES[shape];
    var box = document.createElement("div");
    box.className = "bash-ad bash-ad-" + shape;
    var a = document.createElement("a");
    a.href = ad.link;
    a.target = "_blank";
    a.rel = "noopener sponsored";
    a.title = ad.title || "Bash project";
    box.style.aspectRatio = spec.ratio;
    box.style.maxWidth = el.getAttribute("data-max-width") || spec.maxWidth;
    var img = document.createElement("img");
    img.src = /^https?:/.test(ad.image) ? ad.image : base + ad.image;
    img.alt = ad.title || "Ad for a Bash project";
    img.loading = "lazy";
    img.decoding = "async";
    var tag = document.createElement("span");
    tag.className = "bash-ad-tag";
    tag.textContent = "AD";
    a.appendChild(img);
    box.appendChild(a);
    if (ad.video && !noMotion && !el.hasAttribute("data-still")) addMotion(box, a, ad);
    box.appendChild(tag);
    box.setAttribute("data-ad-id", ad.id);
    a.addEventListener("click", function () { beacon({ click: ad.id }); });
    el.innerHTML = "";
    el.appendChild(box);
    if (io) io.observe(box); else queueView(ad.id);
  }

  function fill(root) {
    var els = (root || document).querySelectorAll("[data-bash-ad]:not([data-bash-ad-filled])");
    if (!els.length) return;
    addStyle();
    getList().then(function (ads) {
      for (var i = 0; i < els.length; i++) {
        if (!els[i].getAttribute("data-bash-ad-filled")) render(els[i], ads);
      }
    });
  }

  window.BashAds = { fill: fill };

  function start() {
    fill();
    if (window.MutationObserver) {
      new MutationObserver(function () { fill(); }).observe(document.documentElement, { childList: true, subtree: true });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
