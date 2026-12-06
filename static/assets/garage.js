/* My Garage + installable app. Saved sleds live in this browser only (localStorage). */
(function () {
  var KEY = "ss_garage_v1", CACHE = "ss-garage";
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function save(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {} }
  function has(url) { return load().some(function (x) { return x.url === url; }); }
  function esc(t) { var d = document.createElement("div"); d.textContent = t || ""; return d.innerHTML; }
  function cachePage(url, add) {
    if (!("caches" in window)) return;
    caches.open(CACHE).then(function (c) { return add ? c.add(url) : c.delete(url); }).catch(function () {});
  }

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("/sw.js").catch(function () {}); });
  }

  // Save button on sled pages
  document.querySelectorAll("[data-garage]").forEach(function (btn) {
    var d = JSON.parse(btn.getAttribute("data-garage"));
    function paint() {
      var on = has(d.url);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.textContent = on ? "In My Garage ✓" : "Save to My Garage";
    }
    btn.addEventListener("click", function () {
      var list = load(), on = has(d.url);
      list = list.filter(function (x) { return x.url !== d.url; });
      if (!on) { d.saved = new Date().toISOString().slice(0, 10); list.unshift(d); }
      save(list); cachePage(d.url, !on); paint();
    });
    paint();
  });

  function card(x, removable) {
    var bits = [x.engine, x.track, x.belt ? "belt " + x.belt : ""].filter(Boolean).join(", ");
    return '<li><a href="' + esc(x.url) + '"><span class="cy">' + esc(x.year + " " + x.brand) + "</span><b>" + esc(x.model) +
      '</b><span class="cd">' + esc(bits) + "</span></a>" +
      (removable ? '<button class="gremove" type="button" data-remove="' + esc(x.url) + '" aria-label="Remove ' + esc(x.year + " " + x.brand + " " + x.model) + '">Remove</button>' : "") + "</li>";
  }

  // Homepage strip
  var strip = document.getElementById("myGarage");
  if (strip) {
    var g = load();
    if (g.length) {
      strip.querySelector(".cards").innerHTML = g.slice(0, 6).map(function (x) { return card(x, false); }).join("");
      strip.hidden = false;
    }
  }

  // /garage/ page
  var gl = document.getElementById("garageList");
  if (gl) {
    var render = function () {
      var g = load();
      gl.innerHTML = g.map(function (x) { return card(x, true); }).join("");
      document.getElementById("garageEmpty").hidden = g.length > 0;
    };
    gl.addEventListener("click", function (ev) {
      var u = ev.target.getAttribute && ev.target.getAttribute("data-remove");
      if (!u) return;
      save(load().filter(function (x) { return x.url !== u; })); cachePage(u, false); render();
    });
    render();
  }

  // Install button (Android/Chrome) and iPhone hint
  var deferred = null, ib = document.getElementById("installBtn"), ios = document.getElementById("iosHint");
  var standalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone;
  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  window.addEventListener("beforeinstallprompt", function (ev) { ev.preventDefault(); deferred = ev; if (ib && !standalone) ib.hidden = false; });
  if (ib) ib.addEventListener("click", function () {
    if (deferred) { deferred.prompt(); deferred = null; ib.hidden = true; return; }
    if (ios) { ios.hidden = false; ios.classList.add("flash"); ios.scrollIntoView({ behavior: "smooth", block: "center" }); }
  });
  // iPhone/iPad can't be prompted by a website: the button shows the Add to Home Screen steps instead.
  if (isIOS && !standalone && ib) { ib.hidden = false; ib.textContent = "How to install on iPhone"; }
  if (standalone && ib) ib.hidden = true;
})();
