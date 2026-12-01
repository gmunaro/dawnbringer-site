// Dawnbringer site script: sends old #beta and #download links to their pages, suggests the visitor's
// language (never redirects), closes the language menu on an outside click or Escape, plays the
// gameplay clip only while it is on screen and opens the QR codes beside the phone links. On the duel page (duelo/) it shows the code in the link's
// fragment and copies it.
// tools/build.ts fills in LANGS (every locale's suggestion strings) and BASE.
(() => {
  const LANGS = [{"code":"en","dir":"","text":"This page is also available in English.","go":"Read in English","dismiss":"Close"},{"code":"pt-BR","dir":"pt-br/","text":"Esta página também está disponível em português.","go":"Ler em português","dismiss":"Fechar"},{"code":"es","dir":"es/","text":"Esta página también está disponible en español.","go":"Leer en español","dismiss":"Cerrar"},{"code":"fr","dir":"fr/","text":"Cette page est aussi disponible en français.","go":"Lire en français","dismiss":"Fermer"},{"code":"de","dir":"de/","text":"Diese Seite gibt es auch auf Deutsch.","go":"Auf Deutsch lesen","dismiss":"Schließen"},{"code":"it","dir":"it/","text":"Questa pagina è disponibile anche in italiano.","go":"Leggi in italiano","dismiss":"Chiudi"},{"code":"ru","dir":"ru/","text":"Эта страница есть и на русском.","go":"Читать на русском","dismiss":"Закрыть"},{"code":"uk","dir":"uk/","text":"Ця сторінка є й українською.","go":"Читати українською","dismiss":"Закрити"},{"code":"pl","dir":"pl/","text":"Ta strona jest dostępna także po polsku.","go":"Czytaj po polsku","dismiss":"Zamknij"},{"code":"tr","dir":"tr/","text":"Bu sayfa Türkçe olarak da mevcut.","go":"Türkçe oku","dismiss":"Kapat"},{"code":"ja","dir":"ja/","text":"このページは日本語でも読めます。","go":"日本語で読む","dismiss":"閉じる"},{"code":"ko","dir":"ko/","text":"이 페이지는 한국어로도 볼 수 있습니다.","go":"한국어로 보기","dismiss":"닫기"},{"code":"zh-CN","dir":"zh-cn/","text":"本页面也提供简体中文版。","go":"阅读简体中文版","dismiss":"关闭"},{"code":"zh-TW","dir":"zh-tw/","text":"本頁面也提供繁體中文版。","go":"閱讀繁體中文版","dismiss":"關閉"}];
  const BASE = "/";
  const KEY = "db-lang";
  const page = document.body.dataset.page;
  const here = document.documentElement.lang;

  // Old links to the home page's #beta and #download sections (the game's update button, posts, the
  // README) go to the pages that hold them now.
  if (page === "" && (location.hash === "#beta" || location.hash === "#download")) {
    location.replace(location.pathname.replace(/[^/]*$/, "") + location.hash.slice(1) + "/");
    return;
  }

  // Duel page: the game shares https://.../duelo/#DB1.<code>. The code stays in the fragment (browsers
  // never send it to a server); this script shows it and copies it, and never decodes or sends it.
  const DUEL_CODE = /^DB1\.[A-Za-z0-9_-]+$/;
  const DUEL_MAX = 8192;
  const duelCode = (hash) => {
    const code = hash.startsWith("#") ? hash.slice(1) : hash;
    return code.length <= DUEL_MAX && DUEL_CODE.test(code) ? code : null;
  };
  // "#<code>" of the current URL when it holds a valid code, else "": what a link to this page in another language carries.
  const duelHash = () => { const code = duelCode(location.hash); return code ? "#" + code : ""; };

  const store = (code) => { try { localStorage.setItem(KEY, code); } catch { /* storage off */ } };
  const stored = () => { try { return localStorage.getItem(KEY); } catch { return null; } };

  // A language picked in the switcher (or a dismissed suggestion) is remembered, so we stop asking.
  for (const a of document.querySelectorAll("[data-lang]")) a.addEventListener("click", () => store(a.dataset.lang));

  // The site language closest to the browser's: exact match, then Chinese script, then base language.
  function best() {
    for (const raw of navigator.languages || [navigator.language || ""]) {
      const n = raw.toLowerCase();
      const exact = LANGS.find((l) => l.code.toLowerCase() === n);
      if (exact) return exact;
      if (n.startsWith("zh")) return LANGS.find((l) => l.code === (/hant|^zh-(tw|hk|mo)$/.test(n) ? "zh-TW" : "zh-CN"));
      const base = LANGS.find((l) => l.code.toLowerCase().split("-")[0] === n.split("-")[0]);
      if (base) return base;
    }
    return null;
  }

  const bar = document.getElementById("suggest");
  const want = best();
  if (bar && (page === "" || page === "presskit/" || page === "changelog/" || page === "duelo/") && want && want.code !== here && !stored()) {
    const p = document.createElement("p");
    p.lang = want.code;
    p.textContent = want.text + " ";
    const go = document.createElement("a");
    go.href = BASE + want.dir + page + (page === "duelo/" ? duelHash() : "");
    go.hreflang = want.code;
    go.textContent = want.go;
    go.addEventListener("click", () => store(want.code));
    const close = document.createElement("button");
    close.type = "button";
    close.lang = want.code;
    close.textContent = want.dismiss;
    close.addEventListener("click", () => { store(here); bar.hidden = true; });
    p.append(go);
    bar.append(p, close);
    bar.hidden = false;
  }

  if (page === "duelo/") {
    const ok = document.getElementById("duel-ok");
    const bad = document.getElementById("duel-bad");
    const box = document.getElementById("duel-code");
    const copy = document.getElementById("duel-copy");
    const status = document.getElementById("duel-status");
    // The language links in the top bar carry the code, so switching language keeps it.
    const langLinks = [...document.querySelectorAll("[data-lang]")].map((a) => [a, a.getAttribute("href")]);
    const show = () => {
      const hash = duelHash();
      for (const [a, href] of langLinks) a.setAttribute("href", href + hash);
      ok.hidden = !hash;
      bad.hidden = !!hash;
      box.value = hash.slice(1);
      status.textContent = "";
    };
    show();
    addEventListener("hashchange", show);
    box.addEventListener("focus", () => box.select());
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(box.value);
        status.textContent = copy.dataset.copied;
        return;
      } catch { /* no clipboard API or permission: select the text and try the old way */ }
      box.focus();
      box.setSelectionRange(0, box.value.length);
      let done = false;
      try { done = document.execCommand("copy"); } catch { /* blocked */ }
      status.textContent = done ? copy.dataset.copied : copy.dataset.failed;
    });
  }

  const menu = document.querySelector("details.lang");
  if (menu) {
    document.addEventListener("click", (e) => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && menu.open) { menu.open = false; menu.querySelector("summary").focus(); }
    });
  }

  // The clip plays muted while at least 40% visible, unless the visitor asked for less motion or
  // paused it; the controls stay, so it can always be paused or played by hand.
  const video = document.querySelector(".clip video");
  if (video && "IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    let auto = false;
    let userPaused = false;
    video.addEventListener("pause", () => { if (!auto) userPaused = true; auto = false; });
    video.addEventListener("play", () => { userPaused = false; });
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { if (!userPaused) video.play().catch(() => {}); }
      else if (!video.paused) { auto = true; video.pause(); }
    }, { threshold: 0.4 }).observe(video);
  }

  // QR buttons beside links that open on a phone (tools/qr.ts; site.css shows them only with a mouse
  // or trackpad). Hovering shows the QR through CSS, keyboard focus shows it ("peek"), and a click pins
  // it open until a second click, Escape or a click outside. A QR that would leave the window opens on
  // the button's left.
  const qrs = [...document.querySelectorAll(".qr")];
  if (qrs.length) {
    const pin = (q, on) => {
      q.classList.toggle("pin", on);
      q.querySelector(".qr-btn").setAttribute("aria-expanded", String(on));
    };
    // Closes q; "shut" keeps it closed while the pointer is still on it.
    const close = (q) => { pin(q, false); q.classList.remove("peek"); if (q.matches(":hover")) q.classList.add("shut"); };
    const place = (q) => {
      const room = document.documentElement.clientWidth - q.getBoundingClientRect().right;
      q.classList.toggle("qr-flip", room < q.querySelector(".qr-pop").offsetWidth + 24);
    };
    for (const q of qrs) {
      const btn = q.querySelector(".qr-btn");
      q.addEventListener("mouseenter", () => place(q));
      q.addEventListener("mouseleave", () => q.classList.remove("shut"));
      btn.addEventListener("focus", () => { place(q); if (btn.matches(":focus-visible")) q.classList.add("peek"); });
      btn.addEventListener("blur", () => q.classList.remove("peek"));
      btn.addEventListener("click", () => {
        if (q.classList.contains("pin")) { close(q); return; }
        for (const o of qrs) if (o !== q) close(o);
        q.classList.remove("shut");
        pin(q, true);
        place(q);
      });
    }
    document.addEventListener("click", (e) => { for (const q of qrs) if (!q.contains(e.target) && q.classList.contains("pin")) close(q); });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") for (const q of qrs) if (q.matches(".pin, .peek, :hover")) close(q);
    });
  }

  // Cookieless, IP-free aggregate visit and link-click counter (HTTPS only, never reads URL hash).
  if (location.protocol === "https:" && "sendBeacon" in navigator) {
    const PULSE = "https://dawnbringer-pulse.dawnbringer.workers.dev/e";
    const q = new URLSearchParams(location.search);
    const base = {
      page: location.pathname,
      lang: here,
      ref: document.referrer || "",
      utm_source: q.get("utm_source") || q.get("s") || "",
      utm_medium: q.get("utm_medium") || q.get("m") || "",
      utm_campaign: q.get("utm_campaign") || q.get("c") || "",
      who: q.get("who") || q.get("w") || "",
    };
    const send = (extra) => {
      try { navigator.sendBeacon(PULSE, new Blob([JSON.stringify({ ...base, ...extra })], { type: "text/plain" })); } catch { /* ignore */ }
    };
    const classify = (href) => {
      let u;
      try { u = new URL(href, location.href); } catch { return null; }
      if (!/^https?:$/.test(u.protocol)) return null;
      const h = u.hostname.toLowerCase().replace(/^www\./, "");
      const p = u.pathname.toLowerCase();
      if (h === location.hostname.toLowerCase().replace(/^www\./, "")) {
        if (p.endsWith(".zip")) return "presskit_zip";
        if (p.endsWith("/beta/")) return "nav_beta";
        if (p.endsWith("/download/")) return "nav_download";
        if (p.endsWith("/presskit/")) return "nav_presskit";
        if (p.endsWith("/changelog/")) return "nav_changelog";
        return null;
      }
      if (h === "github.com" && p.includes("/releases")) {
        if (p.includes("win")) return "demo_windows";
        if (p.includes("linux")) return "demo_linux";
        if (p.includes("mac") || p.includes("osx")) return "demo_mac";
        if (p.endsWith(".apk")) return "demo_apk";
        return "demo_release";
      }
      if (h === "groups.google.com") return "beta_group";
      if (h === "play.google.com") return p.includes("/apps/testing") ? "play_testing" : "play_store";
      if (h === "discord.gg" || h === "discord.com") return "discord";
      if (h === "youtube.com" || h === "youtu.be") return "youtube";
      if (h === "bsky.app") return "bluesky";
      if (h === "mastodon.gamedev.place") return "mastodon";
      if (h === "instagram.com") return "instagram";
      if (h === "threads.com" || h === "threads.net") return "threads";
      if (h === "reddit.com") return "reddit";
      if (h === "x.com" || h === "twitter.com") return "x";
      if (h === "tiktok.com") return "tiktok";
      if (h === "facebook.com") return "facebook";
      return "ext:" + h.slice(0, 40);
    };
    send({ kind: "pageview" });
    document.addEventListener("click", (e) => {
      const a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
      if (!a) return;
      const target = classify(a.getAttribute("href"));
      if (target) send({ kind: "click", target });
    });
  }
})();
