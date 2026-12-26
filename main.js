// ---------- Footer year ----------
document.getElementById("year").textContent = new Date().getFullYear();

// "Last updated" in the footer. On GitHub Pages this is when the site was last published.
{
  const el = document.getElementById("updated");
  const date = new Date(document.lastModified);
  if (el && !isNaN(date)) {
    el.dateTime = date.toISOString().slice(0, 10);
    el.textContent = date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
    el.parentElement.hidden = false;
  }
}

// ---------- Toast message + clipboard helpers ----------
const toast = document.createElement("div");
toast.className = "toast";
toast.setAttribute("role", "status");
toast.setAttribute("aria-live", "polite");
let toastTimer;
const showToast = (message) => {
  // Inside an open pop-up the toast has to live in the dialog, or the dialog would cover it.
  (document.querySelector("dialog[open]") || document.body).append(toast);
  toast.textContent = message;
  requestAnimationFrame(() => toast.classList.add("is-visible"));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2600);
};

const copyText = async (text) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers / non-https pages
    const ta = Object.assign(document.createElement("textarea"), { value: text });
    ta.style.cssText = "position:fixed;opacity:0";
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
};

// ---------- Copy email on click ----------
// Email links still open the mail app; the address is also copied, for visitors without one.
document.querySelectorAll('a[href^="mailto:"]').forEach((link) => {
  link.addEventListener("click", async () => {
    const email = link.getAttribute("href").slice("mailto:".length).split("?")[0];
    if (await copyText(email)) showToast(`Copied ${email} to your clipboard`);
  });
});

// ---------- Nav: shadow on scroll ----------
const nav = document.getElementById("nav");
const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 10);
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

// ---------- Mobile menu ----------
const toggle = document.getElementById("navToggle");
const links = document.getElementById("navLinks");

// The menu is a slide-in panel on every screen size. The page behind it dims.
const backdrop = document.createElement("div");
backdrop.className = "nav__backdrop";
backdrop.setAttribute("aria-hidden", "true");
document.body.append(backdrop);
[...links.children].forEach((li, i) => li.style.setProperty("--i", i)); // staggered slide-in

const setMenu = (open) => {
  const wasOpen = links.classList.contains("is-open");
  links.classList.toggle("is-open", open);
  backdrop.classList.toggle("is-open", open);
  toggle.setAttribute("aria-expanded", String(open));
  toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  document.body.style.overflow = open ? "hidden" : "";
  if (open && !wasOpen) setTimeout(() => links.querySelector("a")?.focus({ preventScroll: true }), 150);
  if (!open && wasOpen && links.contains(document.activeElement)) toggle.focus({ preventScroll: true });
};

toggle.addEventListener("click", () => setMenu(!links.classList.contains("is-open")));
backdrop.addEventListener("click", () => setMenu(false));
links.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

// ---------- Logos + header collages ----------
// Logos with a light-mode version: <img src="x-dark.svg" data-src-light="x-light.svg">.
// src is the dark-mode file; the light file is swapped in when the theme changes (copies too).
const syncThemedLogos = () => {
  const light = document.documentElement.dataset.theme === "light";
  document.querySelectorAll("img[data-src-light]").forEach((img) => {
    if (!img.dataset.srcDark) img.dataset.srcDark = img.getAttribute("src");
    const want = light ? img.dataset.srcLight : img.dataset.srcDark;
    if (img.getAttribute("src") !== want) img.setAttribute("src", want);
  });
};
syncThemedLogos();
new MutationObserver(syncThemedLogos).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
new MutationObserver(() => { if (document.documentElement.dataset.theme === "light") syncThemedLogos(); })
  .observe(document.body, { childList: true, subtree: true }); // pop-up and collage copies

// Muted gray / blue-gray tints for logos that have no image yet (initials badge).
const LOGO_TINTS = ["#7a8fa6", "#8a9bb0", "#6f8299", "#9aa6b3", "#8796a8", "#a3b1c2"];
const tintFor = (text) =>
  LOGO_TINTS[[...text].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % LOGO_TINTS.length];

// Shows the image if it loads; otherwise falls back to the data-initials text.
const initLogo = (logo) => {
  const initials = logo.dataset.initials || "?";
  logo.style.setProperty("--logo-tint", tintFor(initials));
  const img = logo.querySelector("img");
  const fallback = () => {
    logo.classList.add("logo--fallback");
    logo.textContent = initials;
  };
  if (!img) return fallback();
  if (img.complete && img.naturalWidth === 0) fallback();
  else img.addEventListener("error", fallback, { once: true });
};

// Each .logo-collage copies every logo matched by its data-collage-from selector.
// Clicking a logo in the collage scrolls to that project or experience item.
document.querySelectorAll(".logo-collage").forEach((collage) => {
  document.querySelectorAll(collage.dataset.collageFrom).forEach((source) => {
    const clone = source.cloneNode(true);
    const target = source.closest("article, li");
    clone.addEventListener("click", () => {
      target.scrollIntoView({ behavior: "smooth", block: "center" });
      target.classList.remove("is-highlighted");
      void target.offsetWidth; // restart the animation
      target.classList.add("is-highlighted");
    });
    collage.appendChild(clone);
  });
});

document.querySelectorAll(".logo").forEach(initLogo);

// ---------- Photo shuffle deck ----------
const deck = document.getElementById("photoDeck");
if (deck) {
  const counter = document.getElementById("photoCount");
  const total = deck.children.length;
  // Offset and tilt for each position in the stack (0 = top card).
  const SPREAD = [
    { x: 0, y: 0, rot: 0 },
    { x: 10, y: 8, rot: 5 },
    { x: -10, y: 12, rot: -6 },
    { x: 14, y: 16, rot: 9 },
  ];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  [...deck.children].forEach((card, i) => {
    card.dataset.index = i + 1;
    const img = card.querySelector("img");
    const fallback = () => {
      card.classList.add("photo-card--fallback");
      card.innerHTML = `<strong>IW</strong><span>${card.dataset.label || "Photo"}</span>`;
    };
    if (!img || (img.complete && img.naturalWidth === 0)) fallback();
    else img.addEventListener("error", fallback, { once: true });
  });

  const layout = () => {
    [...deck.children].forEach((card, pos) => {
      const s = SPREAD[Math.min(pos, SPREAD.length - 1)];
      card.style.setProperty("--x", `${s.x}px`);
      card.style.setProperty("--y", `${s.y}px`);
      card.style.setProperty("--rot", `${s.rot}deg`);
      card.style.zIndex = total - pos;
      card.classList.toggle("is-top", pos === 0);
      card.setAttribute("aria-hidden", String(pos !== 0));
    });
    if (counter) counter.textContent = `${deck.firstElementChild.dataset.index} / ${total}`;
  };

  let busy = false;
  const shuffle = () => {
    if (busy || total < 2) return;
    busy = true;
    const top = deck.firstElementChild;
    top.classList.add("is-leaving");
    setTimeout(() => {
      deck.appendChild(top); // move to the back of the stack
      top.classList.remove("is-leaving");
      layout();
      busy = false;
    }, reducedMotion ? 0 : 350);
  };

  // Auto-shuffle every few seconds. It pauses while the deck is hovered or focused,
  // off-screen, or the tab is hidden, and is off if the visitor prefers reduced motion.
  const AUTO_MS = 4000;
  let timer = null;
  let hovered = false;
  let onScreen = true;
  const canAuto = () => !reducedMotion && !hovered && onScreen && !document.hidden &&
    !deck.matches(":focus-visible"); // keyboard focus pauses it; a mouse click doesn't
  const restartAuto = () => {
    clearInterval(timer);
    timer = canAuto() ? setInterval(shuffle, AUTO_MS) : null;
  };

  deck.addEventListener("mouseenter", () => { hovered = true; restartAuto(); });
  deck.addEventListener("mouseleave", () => { hovered = false; restartAuto(); });
  deck.addEventListener("focus", restartAuto);
  deck.addEventListener("blur", restartAuto);
  document.addEventListener("visibilitychange", restartAuto);
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    restartAuto();
  }).observe(deck);

  deck.addEventListener("click", () => { shuffle(); restartAuto(); });
  deck.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      shuffle();
    }
  });
  layout();
  restartAuto();
}

// ---------- Project pop-up ----------
// Clicking a project card opens a dialog with an image gallery and the card's details.
// Images come from the card's data-images attribute (comma-separated paths).
const modal = document.getElementById("projectModal");
if (modal && typeof modal.showModal === "function") {
  const $ = (id) => document.getElementById(id);
  const stage = $("modalStage");
  const img = $("modalImg");
  const missing = $("modalMissing");
  const thumbs = $("modalThumbs");
  const counter = $("modalCounter");
  let images = [];
  let current = 0;
  const imageWord = "Screenshot";
  const failed = new Set();

  const showImage = (i) => {
    if (!images.length) return;
    current = (i + images.length) % images.length;
    const src = images[current];
    const label = document.createElement("strong");
    label.textContent = `${imageWord} ${current + 1}`;
    const hint = document.createElement("span");
    hint.textContent = `add ${src}`;
    missing.replaceChildren(label, hint);
    // Remember failed images: re-setting the same src doesn't fire "error" again.
    stage.classList.toggle("is-missing", failed.has(src));
    img.onerror = () => { failed.add(src); if (images[current] === src) stage.classList.add("is-missing"); };
    if (!failed.has(src)) img.src = src;
    img.alt = `${$("modalTitle").textContent} ${imageWord.toLowerCase()} ${current + 1}`;
    counter.textContent = `${current + 1} / ${images.length}`;
    [...thumbs.children].forEach((t, ti) => t.classList.toggle("is-active", ti === current));
    if (!zoom.hidden) updateZoom();
  };

  // ----- Full-size view -----
  const zoom = $("modalZoom");
  const zoomImg = $("zoomImg");
  const updateZoom = () => {
    if (failed.has(images[current])) return closeZoom(); // nothing to show for a missing image
    zoomImg.src = images[current];
    zoomImg.alt = img.alt;
    $("zoomCounter").textContent = images.length > 1 ? `${current + 1} / ${images.length}` : "";
  };
  const openZoom = () => {
    if (stage.classList.contains("is-missing")) return;
    zoom.hidden = false;
    updateZoom();
    $("zoomClose").focus({ preventScroll: true });
  };
  const closeZoom = () => {
    if (zoom.hidden) return;
    zoom.hidden = true;
    img.focus?.({ preventScroll: true });
  };

  // ----- Swipe left/right on touch screens -----
  let swiped = false;
  const addSwipe = (el) => {
    let startX = 0, startY = 0, tracking = false;
    el.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse") return;
      tracking = true; swiped = false; startX = e.clientX; startY = e.clientY;
    });
    el.addEventListener("pointerup", (e) => {
      if (!tracking) return;
      tracking = false;
      const dx = e.clientX - startX, dy = e.clientY - startY;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5 && images.length > 1) {
        swiped = true; // stops the tap that ends a swipe from also zooming
        showImage(current + (dx < 0 ? 1 : -1));
      }
    });
    el.addEventListener("pointercancel", () => { tracking = false; });
  };
  addSwipe(stage);
  addSwipe(zoom);

  img.addEventListener("click", () => { if (!swiped) openZoom(); swiped = false; });
  zoom.addEventListener("click", (e) => {
    if (swiped) { swiped = false; return; }
    if (e.target.closest("#zoomClose") || e.target === zoom || e.target === zoomImg) closeZoom();
  });
  // Esc closes the full-size view first, then the pop-up
  modal.addEventListener("cancel", (e) => { if (!zoom.hidden) { e.preventDefault(); closeZoom(); } });

  const buildThumbs = () => {
    thumbs.replaceChildren(
      ...images.map((src, i) => {
        const b = document.createElement("button");
        b.className = "modal__thumb";
        b.setAttribute("aria-label", `Show image ${i + 1}`);
        const t = document.createElement("img");
        t.src = src;
        t.alt = "";
        t.onerror = () => { t.remove(); b.textContent = i + 1; };
        b.append(t);
        b.addEventListener("click", () => showImage(i));
        return b;
      })
    );
  };

  const linkButton = (anchor, label) => {
    const a = document.createElement("a");
    a.href = anchor.href;
    a.target = "_blank";
    a.rel = "noopener";
    a.className = "btn btn--small btn--outline";
    a.append(anchor.querySelector("svg").cloneNode(true), label);
    return a;
  };

  const clones = (...els) => els.filter(Boolean).map((el) => el.cloneNode(true));

  // Fills the shared pop-up. Any part left empty is hidden.
  const openModal = ({ item, title, award = null, collab = null, desc = "", more = [], tech = null, links = [] }) => {
    $("modalTitle").textContent = title;
    $("modalLogo").replaceChildren(...clones(item.querySelector(".logo")));

    $("modalAward").replaceChildren();
    $("modalAward").hidden = !award && !collab;
    const addPill = (source, text) => {
      const pill = document.createElement("span");
      pill.className = "modal__award";
      pill.append(source.querySelector("svg").cloneNode(true), text);
      $("modalAward").append(pill);
    };
    if (collab) addPill(collab, collab.dataset.collab);
    // One pill per competition (put each on its own line in data-award, separated by &#10;)
    if (award) award.dataset.award.split("\n").map((t) => t.trim()).filter(Boolean).forEach((t) => addPill(award, t));

    $("modalDesc").textContent = desc;
    $("modalDesc").hidden = !desc;
    $("modalMore").replaceChildren(...more);
    $("modalMore").hidden = !more.length;
    $("modalTech").innerHTML = tech ? tech.innerHTML : "";
    $("modalTech").hidden = !tech;
    $("modalLinks").replaceChildren(...links);
    $("modalLinks").hidden = !links.length;

    images = (item.dataset.images || "").split(",").map((s) => s.trim()).filter(Boolean);
    modal.classList.toggle("modal--no-images", !images.length); // text only, narrower
    stage.hidden = !images.length;
    thumbs.hidden = images.length < 2;
    stage.classList.toggle("is-single", images.length < 2);
    buildThumbs();
    showImage(0);

    // Shareable link: the address bar shows e.g. #project-two while the pop-up is open.
    openId = item.id;
    if (openId) history.replaceState(null, "", `#${openId}`);
    $("modalShare").hidden = !openId;

    if (!modal.open) modal.showModal();
    document.body.style.overflow = "hidden";
  };

  let openId = "";

  const openProject = (card) => {
    const links = [];
    const gh = card.querySelector('a[aria-label="GitHub repository"]');
    const site = card.querySelector('a[aria-label="Live website"]');
    if (gh) links.push(linkButton(gh, "View code"));
    if (site) links.push(linkButton(site, "Live website"));
    // A link to a related entry on this page (e.g. the job a project was built for) closes the pop-up and scrolls there
    const related = card.querySelector(".related-link");
    if (related) {
      const a = document.createElement("a");
      a.href = related.getAttribute("href");
      a.className = "btn btn--small";
      a.textContent = (related.dataset.label || related.textContent.replace("→", "").trim()) + " →";
      links.push(a);
    }
    openModal({
      item: card,
      title: card.querySelector(".project__title").textContent.trim(),
      award: card.querySelector(".project__award"),
      collab: card.querySelector(".project__collab"),
      desc: card.querySelector(".project__desc").textContent.trim(),
      more: clones(card.querySelector(".project__team"), card.querySelector(".project__stats"), ...(card.querySelector(".project__more")?.children || [])),
      tech: card.querySelector(".project__tech"),
      links,
    });
  };

  // Clicking the item opens the pop-up; its title becomes a real button so the keyboard works too.
  const makeOpenable = (item, titleEl, open) => {
    const btn = document.createElement("button");
    btn.className = "item__open";
    btn.append(...titleEl.childNodes);
    titleEl.replaceChildren(btn);
    item.classList.add("is-openable");
    item.openPopup = () => open(item); // used by shareable #links
    item.addEventListener("click", (e) => {
      if (e.target.closest("a, .project__award, .project__collab")) return; // let icon links work normally
      open(item);
    });
  };

  document.querySelectorAll(".project").forEach((card) =>
    makeOpenable(card, card.querySelector(".project__title"), openProject)
  );

  $("modalPrev").addEventListener("click", () => showImage(current - 1));
  $("modalNext").addEventListener("click", () => showImage(current + 1));
  $("modalClose").addEventListener("click", () => modal.close());
  modal.addEventListener("click", (e) => { if (e.target === modal) modal.close(); }); // backdrop
  modal.addEventListener("close", () => {
    zoom.hidden = true;
    document.body.style.overflow = "";
    if (openId && location.hash === `#${openId}`) history.replaceState(null, "", location.pathname + location.search);
    openId = "";
  });

  $("modalShare").addEventListener("click", async () => {
    const url = `${location.href.split("#")[0]}#${openId}`;
    if (await copyText(url)) showToast("Link copied: anyone who opens it lands right here");
  });

  // Opening the site with a link like yoursite/#project-two opens that pop-up.
  const openFromHash = () => {
    const id = decodeURIComponent(location.hash.slice(1));
    const el = id && document.getElementById(id);
    if (el && el.openPopup) el.openPopup();
    else if (el && modal.open) { modal.close(); el.scrollIntoView(); } // e.g. from a project to the job it was built for
  };
  window.addEventListener("hashchange", openFromHash);
  openFromHash();
  modal.addEventListener("keydown", (e) => {
    if (images.length < 2) return;
    if (e.key === "ArrowLeft") showImage(current - 1);
    if (e.key === "ArrowRight") showImage(current + 1);
  });
}

// ---------- Skill filter ----------
// Clicking a skill highlights the projects whose tech tags include it.
// "HTML/CSS" matches a project tagged HTML or CSS.
{
  const cards = [...document.querySelectorAll(".project")];
  const skills = [...document.querySelectorAll(".skill")];
  const bar = document.getElementById("filterBar");
  const barText = document.getElementById("filterText");
  const norm = (s) => s.toLowerCase().replace(/\s+/g, "");
  const techOf = (card) => [...card.querySelectorAll(".project__tech li")].map((li) => norm(li.textContent));
  const usesSkill = (card, name) => {
    const names = name.split("/").map(norm);
    return techOf(card).some((t) => names.includes(t));
  };
  let active = null;

  const clearFilter = () => {
    active = null;
    cards.forEach((c) => c.classList.remove("is-dimmed", "is-match"));
    skills.forEach((s) => s.setAttribute("aria-pressed", "false"));
    bar.hidden = true;
  };

  const setFilter = (skill) => {
    if (active === skill) return clearFilter();
    active = skill;
    document.querySelector('#projectTabs [data-tag="all"]')?.click(); // show every category first
    const name = skill.dataset.skill;
    let count = 0;
    cards.forEach((c) => {
      const match = usesSkill(c, name);
      count += match;
      c.classList.toggle("is-match", match);
      c.classList.toggle("is-dimmed", !match);
    });
    skills.forEach((s) => s.setAttribute("aria-pressed", String(s === skill)));
    barText.replaceChildren(
      count ? `${count} project${count > 1 ? "s" : ""} using ` : "No projects use ",
      Object.assign(document.createElement("strong"), { textContent: name }),
      count ? "" : " yet"
    );
    bar.hidden = false;
    document.getElementById("projects").scrollIntoView({ behavior: "smooth" });
  };

  skills.forEach((skill) => {
    // The skill's name is its own text (not the logo's fallback initials).
    const name = [...skill.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE)
      .map((n) => n.textContent).join("").trim();
    skill.dataset.skill = name;
    const count = cards.filter((c) => usesSkill(c, name)).length;
    skill.tabIndex = 0;
    skill.setAttribute("role", "button");
    skill.setAttribute("aria-pressed", "false");
    skill.setAttribute("aria-label",
      `${name}: show the ${count} project${count === 1 ? "" : "s"} that use it`);
    skill.addEventListener("click", () => setFilter(skill));
    skill.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setFilter(skill); }
    });
  });

  document.getElementById("filterClear").addEventListener("click", clearFilter);
}

// ---------- Live GitHub stats on project cards ----------
// Reads stars and last-update date from the public GitHub API (no login needed).
// Skipped while links still say YOUR-USERNAME. Cached per browser tab to stay under GitHub's rate limit.
{
  const relative = (date) => {
    const days = Math.round((Date.now() - new Date(date)) / 86400000);
    const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
    if (days < 30) return rtf.format(-days, "day");
    if (days < 365) return rtf.format(-Math.round(days / 30), "month");
    return rtf.format(-Math.round(days / 365), "year");
  };
  const STAR = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/></svg>';
  const CLOCK = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>';

  document.querySelectorAll(".project").forEach(async (card) => {
    const link = card.querySelector('a[aria-label="GitHub repository"]');
    const m = link && link.href.match(/github\.com\/([^/]+)\/([^/#?]+)/);
    if (!m || m[1] === "YOUR-USERNAME") return;
    const key = `gh:${m[1]}/${m[2]}`;
    let data = JSON.parse(sessionStorage.getItem(key) || "null");
    if (!data) {
      try {
        const res = await fetch(`https://api.github.com/repos/${m[1]}/${m[2]}`);
        if (!res.ok) return;
        const repo = await res.json();
        data = { stars: repo.stargazers_count, pushed: repo.pushed_at };
        sessionStorage.setItem(key, JSON.stringify(data));
      } catch {
        return; // offline or rate-limited: just show nothing
      }
    }
    const stats = document.createElement("p");
    stats.className = "project__stats mono";
    stats.innerHTML =
      `<span title="GitHub stars">${STAR}${Number(data.stars)}</span>` +
      `<span title="Last commit">${CLOCK}Updated ${relative(data.pushed)}</span>`;
    card.querySelector(".project__tech").after(stats);
  });
}

// ---------- Cursor spotlight ----------
// A soft blue-gray glow follows the mouse (mouse/trackpad only, not touch).
if (window.matchMedia("(pointer: fine)").matches) {
  const spot = document.createElement("div");
  spot.className = "spotlight";
  spot.setAttribute("aria-hidden", "true");
  document.body.append(spot);
  let frame = 0;
  window.addEventListener("pointermove", (e) => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      spot.style.setProperty("--mx", `${e.clientX}px`);
      spot.style.setProperty("--my", `${e.clientY}px`);
      spot.classList.add("is-on");
    });
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => spot.classList.remove("is-on"));
}

// ---------- Counting stats ----------
// Each number counts the items its data-count-from selector matches, so it updates itself
// when you add projects, jobs or skills. It counts up when it scrolls into view.
{
  const nums = document.querySelectorAll("[data-count-from]");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const countUp = (el) => {
    const found = [...document.querySelectorAll(el.dataset.countFrom)];
    // data-count-lines="award" counts every line of data-award (one project can have several competitions)
    const key = el.dataset.countLines;
    const target = key ? found.reduce((n, f) => n + (f.dataset[key] || "").split("\n").filter((t) => t.trim()).length, 0) : found.length;
    if (reduced) { el.textContent = target; return; }
    const start = performance.now();
    const duration = 1200;
    const tick = (now) => {
      const t = Math.min((now - start) / duration, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - t, 3))); // ease-out
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      countUp(entry.target);
      counterObserver.unobserve(entry.target);
    });
  }, { threshold: 0.6 });
  nums.forEach((el) => counterObserver.observe(el));
}

// ---------- Light / dark theme ----------
// The saved choice is applied early by a small script in <head>; this wires up the button.
{
  const btn = document.getElementById("themeToggle");
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="theme-color"]');
  const apply = (light) => {
    if (light) root.dataset.theme = "light";
    else delete root.dataset.theme;
    const label = light ? "Switch to dark mode" : "Switch to light mode";
    btn.setAttribute("aria-label", label);
    btn.title = label;
    meta.content = light ? "#f2f3f5" : "#1e2125";
    window.dispatchEvent(new Event("themechange"));
  };
  apply(root.dataset.theme === "light");
  // The new theme spreads out as a circle from the button (where the browser supports it).
  btn.addEventListener("click", () => {
    const light = root.dataset.theme !== "light";
    try { localStorage.setItem("theme", light ? "light" : "dark"); } catch {}
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || reduced) { apply(light); return; }
    const r = btn.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    root.classList.add("theme-switching"); // no color fades inside the circle
    const t = document.startViewTransition(() => apply(light));
    t.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 550, easing: "cubic-bezier(0.4, 0, 0.2, 1)", pseudoElement: "::view-transition-new(root)" }
      );
    });
    t.finished.finally(() => root.classList.remove("theme-switching"));
  });
}

// ---------- Time-of-day greeting ----------
{
  const hour = new Date().getHours();
  const greeting =
    hour < 5 ? "Up late? My name is" :
    hour < 12 ? "Good morning! My name is" :
    hour < 17 ? "Good afternoon! My name is" :
    hour < 22 ? "Good evening! My name is" :
    "Up late? My name is";
  document.getElementById("heroGreeting").textContent = greeting;
}

// ---------- Resume preview pop-up ----------
// Resume links open the PDF in a pop-up on computers. Phones open the PDF normally,
// since most phone browsers can't show a PDF inside a page.
{
  const dialog = document.getElementById("resumeModal");
  const frame = document.getElementById("resumeFrame");
  const bigScreen = window.matchMedia("(min-width: 761px) and (pointer: fine)");

  document.querySelectorAll('a[href$="resume.pdf"]:not(#resumeDownload):not(#resumeNewTab)').forEach((link) => {
    link.addEventListener("click", async (e) => {
      if (!bigScreen.matches || typeof dialog.showModal !== "function") return;
      e.preventDefault();
      const url = link.getAttribute("href");
      try {
        const res = await fetch(url, { method: "HEAD" });
        if (!res.ok) { showToast("Resume coming soon!"); return; }
      } catch {
        // Opened as a local file: the check isn't possible, so just try to show it.
      }
      if (frame.getAttribute("src") !== url) frame.src = url;
      dialog.showModal();
      document.body.style.overflow = "hidden";
    });
  });
  document.getElementById("resumeClose").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener("close", () => { document.body.style.overflow = ""; });
}

// ---------- Project category tabs ----------
// Tabs are made from the words in each card's data-tags. Cards rearrange with a short animation.
{
  const tabs = document.getElementById("projectTabs");
  const cards = [...document.querySelectorAll(".project")];
  const tagsOf = (card) => (card.dataset.tags || "").split(/\s+/).filter(Boolean);
  const tags = [...new Set(cards.flatMap(tagsOf))]
    .sort((a, b) => ["winner", "team"].indexOf(a) - ["winner", "team"].indexOf(b)); // "Competitions" then "Team" always last
  const LABELS = { all: "All", winner: "Competitions", team: "Team", ai: "AI" };
  const label = (t) => LABELS[t] || t[0].toUpperCase() + t.slice(1);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const select = (tag) => {
    [...tabs.children].forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tag === tag)));
    const before = new Map(cards.map((c) => [c, c.getBoundingClientRect()]));
    cards.forEach((c) => c.classList.toggle("is-filtered-out", tag !== "all" && !tagsOf(c).includes(tag)));
    if (reduced) return;
    // FLIP animation: slide moved cards from their old spot, fade in newly shown ones.
    cards.forEach((c) => {
      if (c.classList.contains("is-filtered-out")) return;
      const a = before.get(c);
      const b = c.getBoundingClientRect();
      if (a.width === 0) {
        c.animate([{ opacity: 0, transform: "scale(0.96)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "ease-out" });
      } else if (a.left !== b.left || a.top !== b.top) {
        c.animate(
          [{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: "none" }],
          { duration: 380, easing: "cubic-bezier(0.4, 0, 0.2, 1)" }
        );
      }
    });
  };

  if (tags.length) {
    ["all", ...tags].forEach((tag) => {
      const b = document.createElement("button");
      b.className = "project-tab";
      b.dataset.tag = tag;
      b.textContent = label(tag);
      b.setAttribute("aria-pressed", String(tag === "all"));
      b.addEventListener("click", () => select(tag));
      tabs.append(b);
    });
  } else {
    tabs.hidden = true;
  }
}

// ---------- Timeline progress line ----------
// The Experience and Education lines fill in with the accent color as you scroll past them.
{
  const timelines = [...document.querySelectorAll(".timeline")];
  timelines.forEach((tl) => {
    const badge = document.createElement("span");
    badge.className = "timeline__year mono";
    badge.setAttribute("aria-hidden", "true");
    tl.append(badge);
  });
  let ticking = false;
  const update = () => {
    ticking = false;
    const mark = window.innerHeight * 0.6;
    timelines.forEach((tl) => {
      const r = tl.getBoundingClientRect();
      const progress = Math.min(Math.max((mark - r.top) / r.height, 0), 1);
      tl.style.setProperty("--progress", progress.toFixed(3));
      let current = null;
      tl.querySelectorAll(":scope > .timeline__item").forEach((item) => {
        const passed = item.getBoundingClientRect().top + 8 < mark;
        item.classList.toggle("is-passed", passed);
        if (passed) current = item;
      });
      // Year marker riding the tip of the line: the start year of the entry being read.
      const badge = tl.querySelector(":scope > .timeline__year");
      const year = current?.querySelector(".timeline__date")?.textContent.match(/\d{4}/)?.[0];
      if (year && badge.textContent !== year) badge.textContent = year;
      badge.classList.toggle("is-visible", Boolean(year) && progress > 0 && progress < 1);
    });
  };
  const onScrollTimeline = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  window.addEventListener("scroll", onScrollTimeline, { passive: true });
  window.addEventListener("resize", onScrollTimeline);
  update();
}

// Muted colors shared by the background dots and the "Say hello" confetti.
const DOT_COLORS = [
  [104, 168, 160], // teal
  [196, 164, 114], // amber
  [194, 128, 128], // coral
  [150, 136, 194], // violet
  [126, 170, 124], // green
  [188, 130, 168], // pink
  [114, 156, 194], // sky blue
];

// ---------- Ambient dots (whole page) ----------
// Slowly drifting dots joined by faint lines, in the accent color. Each layer pauses when it
// can't be seen or the tab is hidden, and stays still if the visitor prefers reduced motion.
const ambientDots = (canvas, box, opts) => {
  const ctx = canvas.getContext("2d");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const LINK = 130; // max distance for a connecting line, in px
  // The canvas is screen-sized and stays put, but the dots live in page coordinates across
  // the whole page (w × pageH): only the ones on screen are drawn, shifted by the scroll,
  // so they move with the page as it scrolls.
  let dots = [], w = 0, h = 0, pageH = 0, dpr = 1, rgb = [122, 143, 166], visible = true, paused = false, frame = 0;
  // Cursor: nearby dots drift away from it, and faint lines join it to them (mouse/trackpad only).
  const REACH = 100;
  let mouse = null; // in screen coordinates; add scrollY for page coordinates
  let rings = []; // expanding circles from click bursts (page coordinates)
  if (opts.pointerTarget && window.matchMedia("(pointer: fine)").matches) {
    opts.pointerTarget.addEventListener("pointermove", (e) => {
      mouse = { x: e.clientX, y: e.clientY };
    }, { passive: true });
    const leave = () => { mouse = null; };
    opts.pointerTarget.addEventListener("pointerleave", leave);
    document.documentElement.addEventListener("pointerleave", leave);
  }

  const readColor = () => {
    const hex = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim().replace("#", "");
    if (hex.length === 6) rgb = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  };

  // How colored each dot is right now: dots near the bottom of the page are the most
  // likely to be colored, fewer and fewer going up. Each dot fades smoothly as it drifts.
  const tint = (p) => {
    const share = (opts.colorShare || 0) * Math.pow(Math.min(Math.max(p.y / pageH, 0), 1), 1.6);
    p.amt = Math.min(Math.max((share - p.u) / 0.12, 0), 1);
    p.col = rgb.map((v, i) => Math.round(v + (p.pc[i] - v) * p.amt));
  };

  const draw = () => {
    const sy = window.scrollY;
    ctx.setTransform(dpr, 0, 0, dpr, 0, -sy * dpr); // draw in page coordinates
    ctx.clearRect(0, sy, w, h);
    const [r, g, b] = rgb;
    // Only the dots on screen (plus a margin, so lines into view aren't cut off).
    const onScreen = dots.filter((p) => p.y > sy - LINK && p.y < sy + h + LINK);
    onScreen.forEach(tint);
    const m = mouse && { x: mouse.x, y: mouse.y + sy };
    ctx.lineWidth = 1;
    for (let i = 0; i < onScreen.length; i++) {
      for (let k = i + 1; k < onScreen.length; k++) {
        const d = Math.hypot(onScreen[i].x - onScreen[k].x, onScreen[i].y - onScreen[k].y);
        if (d < LINK) {
          // A line takes the color of its more colored end.
          const [lr, lg, lb] = (onScreen[i].amt >= onScreen[k].amt ? onScreen[i] : onScreen[k]).col;
          ctx.strokeStyle = `rgba(${lr},${lg},${lb},${(1 - d / LINK) * opts.lineAlpha})`;
          ctx.beginPath();
          ctx.moveTo(onScreen[i].x, onScreen[i].y);
          ctx.lineTo(onScreen[k].x, onScreen[k].y);
          ctx.stroke();
        }
      }
    }
    if (m) {
      onScreen.forEach((p) => {
        const d = Math.hypot(p.x - m.x, p.y - m.y);
        if (d < REACH) {
          ctx.strokeStyle = `rgba(${r},${g},${b},${(1 - d / REACH) * opts.lineAlpha})`;
          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }
      });
    }
    rings.forEach((ring) => {
      const t = ring.t / 40;
      ctx.strokeStyle = `rgba(${r},${g},${b},${(1 - t) * 0.5})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(ring.x, ring.y, 8 + t * 150, 0, Math.PI * 2); ctx.stroke();
    });
    ctx.lineWidth = 1;
    // Colored dots are a bit bigger and get a soft halo so they stand out from the rest.
    onScreen.forEach((p) => {
      const [cr, cg, cb] = p.col;
      const size = p.r + p.amt * 0.6;
      if (p.amt > 0) {
        ctx.fillStyle = `rgba(${cr},${cg},${cb},${opts.dotAlpha * 0.12 * p.amt})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, size * 3.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = `rgba(${cr},${cg},${cb},${opts.dotAlpha})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, size, 0, Math.PI * 2); ctx.fill();
    });
  };

  const step = () => {
    const m = mouse && { x: mouse.x, y: mouse.y + window.scrollY };
    dots.forEach((p) => {
      p.x += p.vx + (p.bx || 0); p.y += p.vy + (p.by || 0);
      if (p.bx) { p.bx *= 0.93; p.by *= 0.93; if (Math.abs(p.bx) + Math.abs(p.by) < 0.02) p.bx = p.by = 0; }
      if (m) {
        const dx = p.x - m.x, dy = p.y - m.y;
        const d = Math.hypot(dx, dy);
        if (d > 0 && d < REACH * 0.6) { // gentle push away from the cursor
          const push = (1 - d / (REACH * 0.6)) * 0.4;
          p.x += (dx / d) * push; p.y += (dy / d) * push;
        }
      }
      if (p.x < -10) p.x = w + 10; else if (p.x > w + 10) p.x = -10;
      if (p.y < -10) p.y = pageH + 10; else if (p.y > pageH + 10) p.y = -10;
    });
    rings.forEach((g) => { g.t += 1; });
    rings = rings.filter((g) => g.t < 40);
    draw();
    frame = requestAnimationFrame(step);
  };

  const run = () => {
    cancelAnimationFrame(frame);
    if (!reduced && visible && !paused && !document.hidden) frame = requestAnimationFrame(step);
  };

  // Every dot has a color from DOT_COLORS (pc) that shows only where it is low enough on
  // the page (see tint); u decides how low that is for this dot.
  const newDot = () => ({
    x: Math.random() * w, y: Math.random() * pageH,
    vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3,
    r: opts.minSize + Math.random() * opts.sizeRange,
    pc: DOT_COLORS[Math.floor(Math.random() * DOT_COLORS.length)],
    u: Math.random(),
    amt: 0, col: [0, 0, 0],
  });

  // On resize (of the screen or the page), keep the existing dots, stretched to the new
  // size, so nothing jumps, e.g. when a phone's address bar slides away.
  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const newW = box.clientWidth, newH = box.clientHeight;
    const newPageH = Math.max(document.documentElement.scrollHeight, newH);
    if (newW === w && newH === h && newPageH === pageH) return;
    const oldW = w || newW, oldPageH = pageH || newPageH;
    w = newW; h = newH; pageH = newPageH;
    canvas.width = w * dpr; canvas.height = h * dpr;
    dots.forEach((p) => { p.x *= w / oldW; p.y *= pageH / oldPageH; });
    // maxDots is per screenful, so the whole page holds that many for each screen of height.
    const count = Math.round(Math.min(opts.maxDots * (pageH / h), (w * pageH) / opts.areaPerDot));
    while (dots.length < count) dots.push(newDot());
    dots.length = count;
    draw();
  };

  readColor();
  new ResizeObserver(resize).observe(box);
  new ResizeObserver(resize).observe(document.body); // page height changes too
  // Redraw on scroll when the dots aren't animating (reduced motion, paused).
  let scrollQueued = false;
  window.addEventListener("scroll", () => {
    if (!reduced && visible && !paused && !document.hidden) return; // the animation redraws anyway
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => { scrollQueued = false; draw(); });
  }, { passive: true });
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); }).observe(box);
  document.addEventListener("visibilitychange", run);
  window.addEventListener("themechange", () => { readColor(); draw(); });
  // Pushes dots near screen point (x, y) outward; they slow back down to their normal drift.
  const burst = (x, sy) => {
    const y = sy + window.scrollY;
    const RADIUS = 220;
    dots.forEach((p) => {
      const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy);
      if (d < RADIUS) {
        const force = (1 - d / RADIUS) * 9;
        const a = d > 0 ? Math.atan2(dy, dx) : Math.random() * Math.PI * 2;
        p.bx = (p.bx || 0) + Math.cos(a) * force;
        p.by = (p.by || 0) + Math.sin(a) * force;
      }
    });
    rings.push({ x, y, t: 0 });
  };
  return { setPaused: (p) => { paused = p; run(); }, burst };
};

// One layer fixed behind the whole page (hero included), so the dots run on without a seam.
// Cards and text sit on top. Tweak these to change the look.
{
  const canvas = document.createElement("canvas");
  canvas.className = "page-dots";
  canvas.setAttribute("aria-hidden", "true");
  document.body.prepend(canvas);
  const layer = ambientDots(canvas, canvas, {
    maxDots: 140,
    areaPerDot: 11000, // smaller = more dots (one dot per this many square px)
    dotAlpha: 0.55,
    lineAlpha: 0.22,
    minSize: 1.1, sizeRange: 1.4,
    colorShare: 0.9, // share of dots that are colored at the very bottom of the page; fewer going up (0 = none)
    pointerTarget: window, // dots react to the cursor
  });

  // Click empty background to scatter the nearby dots. Clicks on links, buttons, cards,
  // text and the like are left alone. Off if the visitor prefers reduced motion.
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const SKIP = "a, button, input, textarea, select, label, dialog, nav, .card, .skill, .timeline__item, .photo-deck, .stats, p, h1, h2, h3, h4, li, img, .intro-screen";
    document.addEventListener("click", (e) => {
      if (e.button !== 0 || e.target.closest(SKIP) || getSelection().toString()) return;
      layer.burst(e.clientX, e.clientY);
    });
  }
}

// ---------- Confetti on "Say hello" ----------
// A small burst of colored dots from the email button (the email still opens as normal).
if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const confetti = (el) => {
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
    for (let i = 0; i < 36; i++) {
      const bit = document.createElement("span");
      bit.className = "confetti";
      const c = DOT_COLORS[i % DOT_COLORS.length];
      bit.style.background = i % 4 === 0 ? accent : `rgb(${c.join(",")})`;
      bit.style.left = `${cx}px`; bit.style.top = `${cy}px`;
      const size = 5 + Math.random() * 5;
      bit.style.width = bit.style.height = `${size}px`;
      if (i % 3 === 0) bit.style.borderRadius = "2px"; // a few little squares among the dots
      document.body.append(bit);
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.4; // mostly upward
      const speed = 90 + Math.random() * 130;
      const dx = Math.cos(angle) * speed, dy = Math.sin(angle) * speed;
      const spin = (Math.random() - 0.5) * 720;
      bit.animate([
        { transform: "translate(-50%, -50%) scale(0.4)", opacity: 1 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${spin / 2}deg) scale(1)`, opacity: 1, offset: 0.45 },
        { transform: `translate(calc(-50% + ${dx * 1.25}px), calc(-50% + ${dy + 160}px)) rotate(${spin}deg) scale(0.8)`, opacity: 0 },
      ], { duration: 1100 + Math.random() * 500, easing: "cubic-bezier(0.2, 0.6, 0.4, 1)" })
        .onfinish = () => bit.remove();
    }
  };
  document.querySelectorAll('.section--contact a.btn[href^="mailto:"]').forEach((btn) =>
    btn.addEventListener("click", () => confetti(btn)));
}

// ---------- Back to top ----------
// Appears after scrolling down; the ring around it fills as you get closer to the bottom.
{
  const btn = document.getElementById("toTop");
  const bar = document.getElementById("toTopBar");
  const LENGTH = 2 * Math.PI * 21; // circle radius in the SVG
  bar.style.strokeDasharray = LENGTH;
  let ticking = false;
  const update = () => {
    ticking = false;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? Math.min(window.scrollY / max, 1) : 0;
    bar.style.strokeDashoffset = LENGTH * (1 - progress);
    btn.classList.toggle("is-visible", window.scrollY > 600);
    btn.classList.toggle("is-bottom", progress > 0.995); // glows once you reach the end
  };
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener("resize", update);
  update();
  btn.addEventListener("click", () => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    document.querySelector(".nav__logo").focus({ preventScroll: true }); // keyboard users land at the top too
  });
}

// ---------- Rotating hero word ----------
// "I build things for ___": types each word from data-words, pauses, deletes it, types the next.
{
  const el = document.getElementById("heroWord");
  const words = (el?.dataset.words || "").split(",").map((s) => s.trim()).filter(Boolean);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (el && words.length > 1 && !reduced) {
    const TYPE_MS = 75, DELETE_MS = 40, HOLD_MS = 2200;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    // Waits while the tab is hidden, so it doesn't race through words in the background.
    const whenVisible = () => document.hidden
      ? new Promise((r) => document.addEventListener("visibilitychange", r, { once: true }))
      : null;
    (async () => {
      let i = 0;
      await wait(HOLD_MS + 800); // let the first word sit after the page loads
      for (;;) {
        await whenVisible();
        el.parentElement.classList.add("is-typing");
        for (let n = el.textContent.length; n >= 0; n--) { el.textContent = words[i].slice(0, n); await wait(DELETE_MS); }
        i = (i + 1) % words.length;
        await wait(250);
        for (let n = 1; n <= words[i].length; n++) { el.textContent = words[i].slice(0, n); await wait(TYPE_MS); }
        el.parentElement.classList.remove("is-typing");
        await wait(HOLD_MS);
      }
    })();
  }
}

// ---------- "Come back!" tab title ----------
{
  const original = document.title;
  document.addEventListener("visibilitychange", () => {
    document.title = document.hidden ? "Come back!" : original;
  });
}

// ---------- First-visit intro ----------
// Types out the nav logo, then fades away. The <head> script decides whether it runs.
{
  const root = document.documentElement;
  const screen = document.getElementById("intro");
  if (screen && root.classList.contains("intro")) {
    const text = document.getElementById("introText");
    const logo = document.querySelector(".nav__logo").textContent.trim();
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      try { localStorage.setItem("introSeen", "1"); } catch {}
      screen.classList.add("is-done");
      root.classList.add("intro-out"); // starts the hero entrance (style.css)
      setTimeout(() => root.classList.remove("intro", "intro-out"), 550);
    };
    [...logo].forEach((_, n) => setTimeout(() => { if (!done) text.textContent = logo.slice(0, n + 1); }, 250 + n * 65));
    setTimeout(finish, 250 + logo.length * 65 + 550);
    screen.addEventListener("click", finish);
    window.addEventListener("keydown", finish, { once: true });
  }
}

// ---------- Animations (all skipped if the visitor prefers reduced motion) ----------
{
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Staggered card entrances: cards rise in one after another as they come into view.
  if (!reduced) {
    const cards = document.querySelectorAll(
      ".skills__group, .project, .timeline > .timeline__item, .cert");
    const staggerObserver = new IntersectionObserver((entries) => {
      let n = 0; // cards appearing together get increasing delays
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.style.setProperty("--d", `${Math.min(n++, 6) * 90}ms`);
        entry.target.classList.add("is-in");
        staggerObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    cards.forEach((card) => { card.classList.add("stagger"); staggerObserver.observe(card); });
  }

  // Section numbers ("01." etc.) flicker through random digits, then settle. Again on hover.
  const scramble = (el) => {
    if (reduced || el.dataset.scrambling) return;
    const final = el.dataset.final || (el.dataset.final = el.textContent);
    el.dataset.scrambling = "1";
    let frame = 0;
    const timer = setInterval(() => {
      frame++;
      el.textContent = [...final].map((ch, i) =>
        /\d/.test(ch) && frame < 8 + i * 3 ? Math.floor(Math.random() * 10) : ch).join("");
      if (frame >= 8 + final.length * 3) {
        clearInterval(timer);
        el.textContent = final;
        delete el.dataset.scrambling;
      }
    }, 45);
  };
  const numbers = document.querySelectorAll(".section__title > .mono");
  const numberObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      scramble(entry.target);
      numberObserver.unobserve(entry.target);
    });
  }, { threshold: 1 });
  numbers.forEach((num) => {
    numberObserver.observe(num);
    num.parentElement.addEventListener("mouseenter", () => scramble(num));
  });

  // Parallax: the About photo stack drifts a little slower than the page.
  const photo = document.querySelector(".about__photo");
  if (photo && !reduced) {
    let ticking = false;
    const update = () => {
      ticking = false;
      const r = photo.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const offset = (r.top + r.height / 2 - innerHeight / 2) * -0.12;
      photo.style.translate = `0 ${offset.toFixed(1)}px`;
    };
    window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }
}

// ---------- Scroll reveal ----------
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);
document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

// ---------- Highlight active nav link ----------
const navLinks = [...document.querySelectorAll('.nav__links a[href^="#"]')];
const sectionObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((a) =>
        a.classList.toggle("is-active", a.getAttribute("href") === `#${entry.target.id}`)
      );
    });
  },
  { rootMargin: "-45% 0px -50% 0px" }
);
document.querySelectorAll("main section[id]").forEach((s) => sectionObserver.observe(s));

