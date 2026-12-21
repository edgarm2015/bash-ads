/*! bash-ads — free static ads for Bash projects. https://github.com/edgarm2015/bash-ads
 *
 * Usage:
 *   <script src="https://cdn.jsdelivr.net/gh/edgarm2015/bash-ads@main/ads.js" defer></script>
 *   <div data-bash-ad="square"></div>   (1:1 cube ad)
 *   <div data-bash-ad="banner"></div>   (wide rectangle ad, 728x90 shape)
 *   <div data-bash-ad="tower"></div>    (tall rectangle ad, 160x600 shape)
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

  var SHAPES = {
    square: { ratio: "1 / 1", maxWidth: "300px" },
    banner: { ratio: "728 / 90", maxWidth: "728px" },
    tower: { ratio: "160 / 600", maxWidth: "160px" }
  };

  var css =
    ".bash-ad{position:relative;display:block;width:100%;margin:0 auto;overflow:hidden;border-radius:8px;" +
    "background:#0001;line-height:0;text-decoration:none;box-sizing:border-box}" +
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
    var a = document.createElement("a");
    a.className = "bash-ad bash-ad-" + shape;
    a.href = ad.link;
    a.target = "_blank";
    a.rel = "noopener sponsored";
    a.title = ad.title || "Bash project";
    a.style.aspectRatio = spec.ratio;
    a.style.maxWidth = el.getAttribute("data-max-width") || spec.maxWidth;
    var img = document.createElement("img");
    img.src = /^https?:/.test(ad.image) ? ad.image : base + ad.image;
    img.alt = ad.title || "Ad for a Bash project";
    img.loading = "lazy";
    img.decoding = "async";
    var tag = document.createElement("span");
    tag.className = "bash-ad-tag";
    tag.textContent = "AD";
    a.appendChild(img);
    a.appendChild(tag);
    a.setAttribute("data-ad-id", ad.id);
    a.addEventListener("click", function () { beacon({ click: ad.id }); });
    el.innerHTML = "";
    el.appendChild(a);
    if (io) io.observe(a); else queueView(ad.id);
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
