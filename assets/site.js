// Dawnbringer site script. Sends old #beta and #download links to their pages; carries a link's origin
// (?s=, ?c=...) to the site's other pages; offers the visitor's language (never redirects); moves the home
// page's opening and plays its fight; opens the right "how to open it" after a download; shares or copies the demo's address;
// shows and copies a duel code; opens the QR codes beside the phone links; counts visits and clicks.
// tools/build.ts fills in LANGS (every locale's code and "read in this language" text).
(() => {
  const LANGS = [{"code":"en","go":"Read in English"},{"code":"pt-BR","go":"Ler em português"},{"code":"es","go":"Leer en español"},{"code":"fr","go":"Lire en français"},{"code":"de","go":"Auf Deutsch lesen"},{"code":"it","go":"Leggi in italiano"},{"code":"ru","go":"Читать на русском"},{"code":"uk","go":"Читати українською"},{"code":"pl","go":"Czytaj po polsku"},{"code":"tr","go":"Türkçe oku"},{"code":"ja","go":"日本語で読む"},{"code":"ko","go":"한국어로 보기"},{"code":"zh-CN","go":"阅读简体中文版"},{"code":"zh-TW","go":"閱讀繁體中文版"}];
  const KEY = "db-lang";
  const page = document.body.dataset.page;
  const here = document.documentElement.lang;

  // Where the visitor came from, as the link that brought them says (?s=network&c=post, utm_*). It goes
  // along in the address of the site's own links, so the click that matters still knows it. Nothing is
  // stored on the device.
  const query = new URLSearchParams(location.search);
  const origin = [...query].filter(([k, v]) => v && /^(s|m|c|w|who|utm_\w+)$/.test(k));
  const carry = (href) => {
    const u = new URL(href, location.href);
    if (u.origin !== location.origin || !/(\/|\.html)$/.test(u.pathname)) return href;
    for (const [k, v] of origin) if (!u.searchParams.has(k)) u.searchParams.set(k, v);
    return u.pathname + u.search + u.hash;
  };

  // Old links to the home page's #beta and #download sections (the game's update button, posts, the
  // README) go to the pages that hold them now.
  if (page === "" && (location.hash === "#beta" || location.hash === "#download")) {
    location.replace(carry(location.pathname.replace(/[^/]*$/, "") + location.hash.slice(1) + "/"));
    return;
  }
  if (origin.length) {
    for (const a of document.querySelectorAll("a[href]")) {
      const href = a.getAttribute("href");
      if (!href.startsWith("#")) a.setAttribute("href", carry(href));
    }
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

  // A language picked in the menu is remembered, so the page stops offering another.
  const langLinks = [...document.querySelectorAll("[data-lang]")];
  for (const a of langLinks) a.addEventListener("click", () => store(a.dataset.lang));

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

  // The offer is a link in the top bar's free space, so nothing on the page moves when it appears.
  const offer = document.getElementById("suggest");
  const want = best();
  if (offer && want && want.code !== here && !stored()) {
    offer.href = langLinks.find((a) => a.dataset.lang === want.code).getAttribute("href");
    offer.lang = offer.hreflang = want.code;
    offer.textContent = want.go;
    offer.addEventListener("click", () => store(want.code));
    offer.hidden = false;
    langLinks.push(offer);
  }

  // The opening's living painting (src/scene.js) comes after the page is ready and fades in over the still
  // one. Reduced motion or data saving keeps the still. The pause button holds everything that moves by itself.
  const art = document.getElementById("scene");
  if (art) {
    const calm = matchMedia("(prefers-reduced-motion: reduce)"), halt = document.querySelector(".halt");
    let run = null, asked = false, held = false;
    const go = () => {
      run?.go(!held && !calm.matches);
      halt.hidden = !run || calm.matches;
      halt.classList.toggle("is-paused", held);
      halt.setAttribute("aria-label", held ? halt.dataset.play : halt.dataset.pause);
    };
    const start = async () => {
      if (asked || calm.matches || navigator.connection?.saveData) return go();
      asked = true;
      try {
        const { scene } = await import(art.dataset.src);
        run = await scene(art, { light: innerWidth <= 480 });
        if (run) art.classList.add("on");
      } catch { /* the still picture stays */ }
      go();
    };
    halt.addEventListener("click", () => { held = !held; go(); });
    calm.addEventListener("change", start);
    if (document.readyState === "complete") start(); else addEventListener("load", start);
  }

  // The home page's fight (tools/home.ts, src/fight.json). A choice sets data-state on the section, which
  // shows that state's texts and buttons, and plays the recording of it while the sheets follow its beats
  // ([second, round, hunter's health, Landlord's health]). With reduced motion or data saving nothing plays
  // by itself: a choice shows the outcome and its last picture, and the play button still runs the clip.
  const fight = document.getElementById("fight");
  if (fight) {
    const { max, attack, scenes, standoff } = JSON.parse(document.getElementById("fight-data").textContent);
    const $ = (s) => fight.querySelector(s);
    const idle = $("#idle"), act = $("#act"), pause = $("#pause"), round = $("#round"), forks = $(".forks");
    const saving = navigator.connection?.saveData === true;
    const still = saving || matchMedia("(prefers-reduced-motion: reduce)").matches;
    let name = ""; // the scene on stage: "" (the standoff), "loss", "win" or "paid"
    let told = false; // its outcome is on the page
    let held = false; // the visitor paused the video
    let turn = 0;

    const film = () => (name ? act : idle);
    const mark = () => {
      const stopped = film().paused;
      pause.classList.toggle("is-paused", stopped);
      pause.setAttribute("aria-label", stopped ? pause.dataset.play : pause.dataset.pause);
    };
    const setHealth = (id, now, full) => {
      const side = $(id);
      side.querySelector(".hp .now").textContent = now;
      side.querySelector(".hp").style.setProperty("--v", now / full);
      side.classList.toggle("fell", now === 0);
    };
    const sync = (t) => {
      const { beats } = scenes[name];
      const [, n, hunter, landlord, hits] = beats.findLast((b) => b[0] <= t + 0.02) || beats[0];
      round.hidden = !n;
      round.textContent = round.dataset.text.replace("{n}", n);
      setHealth("#hunter", hunter, max[fight.dataset.gear]);
      setHealth("#landlord", landlord, max.landlord);
      for (const b of fight.querySelectorAll("#hunter .hits")) b.textContent = hits ?? attack[fight.dataset.gear];
    };
    // The buttons of the old state go away: keyboard focus moves to the new state's last one.
    const setState = (state) => {
      const had = forks.contains(document.activeElement);
      fight.dataset.state = state;
      if (had) [...forks.querySelectorAll(`[data-on="${state}"] button`)].at(-1).focus({ preventScroll: true });
    };
    const prefetch = (scene) => {
      if (saving || /2g|3g/.test(navigator.connection?.effectiveType ?? "")) return;
      document.head.append(Object.assign(document.createElement("link"), { rel: "prefetch", href: scenes[scene].src }));
    };
    const finish = () => {
      told = true;
      setState(name);
      $("#fight-status").textContent = [...$(`.say[data-on="${name}"]`).children].map((p) => p.textContent).join(" ");
      if (name !== "loss") return;
      const risen = document.getElementById("risen");
      risen.textContent = risen.dataset.lost;
      prefetch("win");
    };
    /** The outcome without the clip: its last picture and final numbers. */
    const showEnd = () => {
      act.poster = scenes[name].still;
      act.classList.add("on");
      sync(Infinity);
      if (!told) finish();
      mark();
    };
    const follow = () => {
      if (!name || act.paused) return;
      sync(act.currentTime);
      if (!told && act.currentTime >= scenes[name].verdict) finish();
      requestAnimationFrame(follow);
    };
    const choose = (next) => {
      name = next;
      told = held = false;
      $("#fight-status").textContent = "";
      const mine = ++turn;
      fight.dataset.gear = next === "win" ? "win" : "loss";
      idle.pause();
      act.classList.remove("on");
      act.removeAttribute("poster");
      act.src = scenes[next].src;
      if (still) return showEnd();
      act.currentTime = scenes[next].from;
      sync(scenes[next].from);
      if (scenes[next].verdict) setState("run"); else finish();
      act.play().catch(() => { if (mine === turn && act.paused && !act.ended) showEnd(); });
    };
    forks.addEventListener("click", (e) => {
      const go = e.target.closest("[data-go]")?.dataset.go;
      if (!go) return;
      if (go !== "skip") return choose(go);
      if (act.readyState < 2) { turn++; act.pause(); return showEnd(); }
      act.currentTime = scenes[name].verdict + 0.6;
      sync(scenes[name].verdict + 0.6); // a paused clip has no frame loop to do it
      if (!told) finish();
    });

    act.addEventListener("playing", () => { act.classList.add("on"); follow(); });
    act.addEventListener("ended", () => { sync(Infinity); if (!told) finish(); });
    idle.addEventListener("playing", () => idle.classList.add("on"));
    for (const v of [idle, act]) for (const e of ["play", "pause", "ended"]) v.addEventListener(e, mark);

    const playIdle = () => { if (!idle.src) idle.src = standoff; idle.play().catch(mark); };
    pause.addEventListener("click", () => {
      const v = film();
      held = !v.paused;
      if (held) return v.pause();
      if (v === idle) return playIdle();
      if (act.ended || !act.readyState) act.currentTime = scenes[name].from;
      act.play().catch(mark);
    });
    // Nothing plays while the stage is off the screen.
    let away = false;
    if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => {
      away = !e.isIntersecting;
      const v = film();
      if (away) v.pause();
      else if (!still && !held && v.src && !v.ended) v.play().catch(mark);
    }).observe($(".stage"));
    addEventListener("load", () => {
      if (still || name) return;
      if (!away) playIdle();
      prefetch("loss"); // the likely next clip, ready before the tap
    });
  }

  // After a click on a demo file: how to open it on that system, right under the button (or, on the
  // download page, in the list below).
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.("a[data-os]");
    if (!a) return;
    const os = `[data-os="${a.dataset.os}"]`;
    const how = a.closest(".get")?.querySelector(`.how${os}`);
    if (how) how.hidden = false;
    const more = document.querySelector(`details${os}`);
    if (more) more.open = true;
  });

  // "Send the PC demo to yourself": the device's own share sheet, or a copy of the address. The address
  // keeps the visit's origin and says it was sent.
  for (const b of document.querySelectorAll("[data-send]")) b.addEventListener("click", async () => {
    const u = new URL(b.dataset.send, location.href);
    for (const [k, v] of origin) if (k !== "m" && k !== "utm_medium") u.searchParams.set(k, v);
    if (u.searchParams.has("s") || u.searchParams.has("utm_source")) u.searchParams.set("m", "send");
    else u.searchParams.set("s", "send");
    const label = b.querySelector("b");
    if (navigator.share) {
      try { await navigator.share({ title: b.dataset.title, url: u.href }); return; }
      catch (e) { if (e.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(u.href); label.textContent = b.dataset.copied; }
    catch { label.textContent = u.href; }
  });

  if (page === "duelo/") {
    const ok = document.getElementById("duel-ok");
    const bad = document.getElementById("duel-bad");
    const box = document.getElementById("duel-code");
    const copy = document.getElementById("duel-copy");
    const status = document.getElementById("duel-status");
    // The language links in the top bar carry the code, so switching language keeps it.
    const plain = langLinks.map((a) => [a, a.getAttribute("href")]);
    const show = () => {
      const hash = duelHash();
      for (const [a, href] of plain) a.setAttribute("href", href + hash);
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
    const q = query;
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
