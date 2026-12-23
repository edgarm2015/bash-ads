/*! bash-ads full-screen video ads, like the ones in mobile games. https://github.com/edgarm2015/bash-ads
 *
 *   <script src="https://cdn.jsdelivr.net/gh/edgarm2015/bash-ads@main/video-ads.js" defer></script>
 *
 *   // Between levels. Can be closed after 5 seconds. At most one every 2 minutes.
 *   await BashVideoAds.show();
 *
 *   // Watch to earn. Only when the player chose it. Name the reward: closing early asks
 *   // "If you leave now, you won't get an extra life."
 *   const r = await BashVideoAds.show({ reward: "an extra life" });
 *   if (r.completed) giveReward();
 *
 * Always resolves, never rejects: { shown, completed, clicked }. shown is false when there is no ad to play.
 */
(function () {
  "use strict";
  if (window.BashVideoAds) return;
  var script = document.currentScript;
  var base = script && script.src ? script.src.replace(/[^/]*(\?.*)?$/, "") : "https://cdn.jsdelivr.net/gh/edgarm2015/bash-ads@main/";
  var SERVER = (script && script.getAttribute("data-server")) || "https://3000-03hgjoeawy55m0g4x7mjx271o.proxy.onbash.tv";
  var noStats = !!script && script.getAttribute("data-stats") === "off";
  var CLOSE_AFTER = 5, GAP = 120, LOAD_LIMIT = 8000;
  var busy = false, lastShown = 0, lastId = null;

  function beacon(data) {
    if (noStats) return;
    try {
      var body = JSON.stringify(data);
      if (navigator.sendBeacon && navigator.sendBeacon(SERVER + "/api/hit", body)) return;
      fetch(SERVER + "/api/hit", { method: "POST", body: body, keepalive: true, mode: "no-cors" }).catch(function () {});
    } catch (e) {}
  }
  function norm(u) { return String(u || "").replace(/^https?:\/\//, "").replace(/\/+$/, "").toLowerCase(); }
  function own() { try { return norm(window.bash.space.publicUrl); } catch (e) { return ""; } }

  function getAd() {
    var ctl = window.AbortController ? new AbortController() : null;
    var t = setTimeout(function () { if (ctl) ctl.abort(); }, 5000);
    return fetch(SERVER + "/api/ads", { cache: "no-cache", signal: ctl ? ctl.signal : undefined }).then(function (r) { return r.json(); }).then(function (d) {
      clearTimeout(t);
      var mine = own();
      var pool = d.ads.filter(function (a) { return a.shape === "fullscreen" && a.video && (!mine || norm(a.link) !== mine); });
      var fresh = pool.filter(function (a) { return a.id !== lastId; });
      if (fresh.length) pool = fresh;
      return pool[Math.floor(Math.random() * pool.length)] || null;
    }).catch(function () { clearTimeout(t); return null; });
  }

  var CSS =
    ".bva{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#000;color:#fff;overflow:hidden;font:600 15px/1.2 system-ui,-apple-system,sans-serif}" +
    ".bva::backdrop{background:#000}.bva *{box-sizing:border-box}" +
    ".bva video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#000}" +
    ".bva-top,.bva-bot{position:absolute;left:0;right:0;display:flex;align-items:center;gap:8px;" +
    "padding:12px max(12px,var(--bash-safe-area-right,0px)) 12px max(12px,var(--bash-safe-area-left,0px))}" +
    ".bva-top{top:0;padding-top:max(12px,var(--bash-safe-area-top,0px));justify-content:space-between}" +
    ".bva-bot{bottom:0;padding-bottom:max(16px,var(--bash-safe-area-bottom,0px));background:linear-gradient(transparent,#000c);padding-top:40px}" +
    ".bva-tag,.bva-time{background:#000a;border-radius:99px;padding:8px 12px;font-size:13px}" +
    ".bva-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:17px}" +
    ".bva-go{background:#ffcc33;color:#111;text-decoration:none;border-radius:99px;padding:14px 22px;font-weight:700;flex:none}" +
    ".bva button{appearance:none;border:0;margin:0;padding:0;width:44px;height:44px;border-radius:50%;background:#000a;color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;flex:none}" +
    ".bva-right{display:flex;align-items:center;gap:8px}.bva [hidden]{display:none!important}" +
    ".bva .bva-play{position:absolute;left:50%;top:50%;width:76px;height:76px;margin:-38px 0 0 -38px}" +
    ".bva-ask{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:24px;background:#000b}" +
    ".bva-card{width:100%;max-width:320px;background:#1b1e26;border-radius:18px;padding:22px;text-align:center}" +
    ".bva-card p{margin:0 0 18px;font-size:18px;line-height:1.35;overflow-wrap:anywhere;color:#fff}" +
    ".bva .bva-card button{width:100%;height:48px;border-radius:99px;font:700 16px/1 system-ui,-apple-system,sans-serif}" +
    ".bva .bva-stay{background:#ffcc33;color:#111}.bva .bva-leave{background:transparent;color:#c3c9d4;margin-top:6px}" +
    ".bva :focus-visible{outline:3px solid #fff;outline-offset:2px}";
  function icon(d) { return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true">' + d + "</svg>"; }
  var SPEAKER = '<path fill="currentColor" stroke="none" d="M4 9v6h4l5 5V4L8 9z"/>';
  var OFF = icon(SPEAKER + '<path d="M16.5 9.5l5 5M21.5 9.5l-5 5"/>'), ON = icon(SPEAKER + '<path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/>');

  function playAd(ad, reward) {
    return new Promise(function (resolve) {
      var result = { shown: false, completed: false, clicked: false };
      var d = document.createElement("dialog");
      d.className = "bva";
      d.setAttribute("aria-label", "Video ad");
      d.innerHTML = "<style>" + CSS + '</style><video playsinline muted></video>' +
        '<button type="button" class="bva-play" aria-label="Play ad" hidden>' + icon('<path fill="currentColor" d="M8 5v14l11-7z"/>') + "</button>" +
        '<div class="bva-top"><span class="bva-tag">AD</span><span class="bva-right"><span class="bva-time"></span>' +
        '<button type="button" class="bva-sound"></button><button type="button" class="bva-x" aria-label="Close ad">' + icon('<path d="M6 6l12 12M18 6L6 18"/>') + "</button></span></div>" +
        '<div class="bva-bot"><span class="bva-name"></span><a class="bva-go" target="_blank" rel="noopener sponsored">Visit</a></div>' +
        '<div class="bva-ask" role="alertdialog" aria-label="Leave the ad?" hidden><div class="bva-card"><p></p>' +
        '<button type="button" class="bva-stay">Keep watching</button><button type="button" class="bva-leave">Leave</button></div></div>';
      var q = function (s) { return d.querySelector(s); };
      var v = q("video"), x = q(".bva-x"), time = q(".bva-time"), snd = q(".bva-sound"), go = q(".bva-go"), big = q(".bva-play");
      var before = document.activeElement, open = 0, closable = false, done = false;
      q(".bva-name").textContent = ad.title || "";
      go.href = ad.link;
      snd.hidden = !ad.sound;
      var ask = q(".bva-ask");
      q(".bva-ask p").textContent = "If you leave now, you won't get " + (typeof reward === "string" ? reward : "your reward") + ".";
      function tryClose() {
        if (!closable) return;
        if (!reward || result.completed || !result.shown) return finish();
        v.pause(); ask.hidden = false; q(".bva-stay").focus();
      }
      function stay() { ask.hidden = true; play(); }
      function sound(on) { v.muted = !on; snd.innerHTML = on ? ON : OFF; snd.setAttribute("aria-label", on ? "Turn sound off" : "Turn sound on"); }
      sound(!!(reward && ad.sound)); // the player just tapped to watch, so sound is expected
      v.poster = base + ad.image;
      v.src = SERVER + "/ad-video/" + ad.id + ".mp4";

      function play() { var p = v.play(); if (p && p.catch) p.catch(function (e) { 
        if (done || !e || e.name !== "NotAllowedError") return;
        if (!v.muted) { sound(false); play(); } // sound blocked: play silently instead
        else big.hidden = false;
      }); }
      function finish() {
        if (done) return;
        done = true;
        clearInterval(tick); clearTimeout(loadTimer);
        document.removeEventListener("visibilitychange", vis);
        v.pause(); v.removeAttribute("src"); v.load();
        if (d.open) d.close();
        d.remove();
        try { if (before && before.focus) before.focus({ preventScroll: true }); } catch (e) {}
        resolve(result);
      }
      function draw() {
        var left = Math.ceil(((v.duration || 0) - v.currentTime) || 0);
        // Counts time on screen, not playback, so a stalled video can always be closed.
        closable = reward || result.completed || open >= CLOSE_AFTER;
        x.hidden = !closable;
        time.hidden = result.completed && !reward;
        time.textContent = reward ? (result.completed ? "Reward earned" : "Reward in " + left + "s") : closable ? left + "s" : "Close in " + Math.ceil(CLOSE_AFTER - open) + "s";
      }
      function vis() { if (document.hidden) v.pause(); else if (!v.ended && big.hidden && ask.hidden) play(); }
      var tick = setInterval(function () { if (!document.hidden) open += 0.25; draw(); }, 250);
      var loadTimer = setTimeout(function () { if (!result.shown && big.hidden) finish(); }, LOAD_LIMIT);

      v.addEventListener("playing", function () {
        big.hidden = true;
        if (result.shown) return;
        result.shown = true; lastShown = Date.now(); lastId = ad.id;
        beacon({ views: [ad.id] });
      });
      v.addEventListener("ended", function () { result.completed = true; draw(); });
      v.addEventListener("error", function () { if (!done) finish(); });
      x.addEventListener("click", tryClose);
      q(".bva-stay").addEventListener("click", stay);
      q(".bva-leave").addEventListener("click", finish);
      big.addEventListener("click", play);
      snd.addEventListener("click", function () { sound(v.muted); });
      go.addEventListener("click", function () { result.clicked = true; beacon({ click: ad.id }); });
      d.addEventListener("cancel", function (e) { e.preventDefault(); if (ask.hidden) tryClose(); else stay(); });
      d.addEventListener("close", finish);
      // Keep taps and keys away from the game underneath.
      ["keydown", "keyup", "pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend", "click", "wheel"].forEach(function (t) {
        d.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true });
      });
      document.addEventListener("visibilitychange", vis);
      document.body.appendChild(d);
      draw();
      d.showModal();
      play();
    });
  }

  window.BashVideoAds = {
    show: function (opts) {
      var reward = (opts && opts.reward) || false, none = { shown: false, completed: false, clicked: false };
      if (typeof reward === "string") reward = reward.trim().slice(0, 60) || true;
      if (busy || (!reward && lastShown && Date.now() - lastShown < GAP * 1000)) return Promise.resolve(none);
      busy = true;
      return getAd().then(function (ad) { return ad ? playAd(ad, reward) : none; })
        .catch(function () { return none; })
        .then(function (r) { busy = false; return r; });
    }
  };
})();
