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

// ---------- Nav: appears on the first scroll, with a shadow while scrolled ----------
const nav = document.getElementById("nav");
const onScroll = () => {
  const scrolled = window.scrollY > 10;
  nav.classList.toggle("is-scrolled", scrolled);
  if (scrolled) document.documentElement.classList.remove("nav-wait"); // stays from then on, even back at the top
};
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

// ---------- Menu ----------
const toggle = document.getElementById("navToggle");
const links = document.getElementById("navLinks");

// Wide screens show the links in the top bar. At 1000px and below they're a slide-in panel, and the page behind it dims.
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
window.matchMedia("(max-width: 1000px)").addEventListener("change", () => setMenu(false)); // e.g. rotating a tablet

// ---------- Logos ----------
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
  .observe(document.body, { childList: true, subtree: true }); // pop-up copies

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

document.querySelectorAll(".logo").forEach(initLogo);

// ---------- Photo shuffle decks ----------
// The About photos and the featured project's screenshots.
document.querySelectorAll(".photo-deck").forEach((deck) => {
  const wide = deck.classList.contains("photo-deck--wide"); // screenshots: smaller tilts so they stay inside the card
  const order = [...deck.children]; // front card first; the page itself stays in place so every move is animated
  const total = order.length;
  // Offset and tilt for each position in the stack (0 = top card).
  const SPREAD = wide ? [
    { x: 0, y: 0, rot: 0 },
    { x: 5, y: 6, rot: 1.6 },
    { x: -5, y: 8, rot: -1.8 },
  ] : [
    { x: 0, y: 0, rot: 0 },
    { x: 10, y: 8, rot: 5 },
    { x: -10, y: 12, rot: -6 },
    { x: 14, y: 16, rot: 9 },
  ];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  order.forEach((card, i) => {
    card.dataset.index = i + 1;
    const img = card.querySelector("img");
    const fallback = () => {
      card.classList.add("photo-card--fallback");
      card.innerHTML = `<strong>${wide ? "EC" : "IW"}</strong><span>${card.dataset.label || "Photo"}</span>`;
    };
    if (!img || (img.complete && img.naturalWidth === 0)) fallback();
    else img.addEventListener("error", fallback, { once: true });
  });

  const layout = () => {
    order.forEach((card, pos) => {
      const s = SPREAD[Math.min(pos, SPREAD.length - 1)];
      card.style.setProperty("--x", `${s.x}px`);
      card.style.setProperty("--y", `${s.y}px`);
      card.style.setProperty("--rot", `${s.rot}deg`);
      card.style.zIndex = total - pos;
      card.classList.toggle("is-top", pos === 0);
      card.setAttribute("aria-hidden", String(pos !== 0));
    });
  };

  let busy = false;
  const shuffle = () => {
    if (busy || total < 2) return;
    busy = true;
    const top = order[0];
    top.classList.add("is-leaving");
    setTimeout(() => {
      order.push(order.shift()); // now behind the others, so it slides back in underneath
      top.classList.remove("is-leaving");
      layout();
      busy = false;
    }, reducedMotion ? 0 : 380);
  };

  // Auto-shuffle every few seconds. It pauses while the deck is hovered or focused,
  // off-screen, behind an open pop-up, or the tab is hidden, and is off if the visitor prefers reduced motion.
  const AUTO_MS = 4000;
  let timer = null;
  let hovered = false;
  let onScreen = true;
  const popup = document.getElementById("projectModal");
  const canAuto = () => !reducedMotion && !hovered && onScreen && !popup?.open && !document.hidden &&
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
  if (popup) new MutationObserver(restartAuto).observe(popup, { attributes: true, attributeFilter: ["open"] });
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
});

// ---------- Project pop-up ----------
// Clicking a project card opens a dialog with an image gallery and the card's details.
// Images come from the card's screenshot deck if it has one, otherwise from its
// data-images attribute (comma-separated paths).
const modal = document.getElementById("projectModal");
if (modal && typeof modal.showModal === "function") {
  const $ = (id) => document.getElementById(id);
  const stage = $("modalStage");
  const img = $("modalImg");
  const missing = $("modalMissing");
  const thumbs = $("modalThumbs");
  const counter = $("modalCounter");
  let images = [];
  let alts = []; // descriptions, when the images come from a deck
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
    img.alt = alts[current] || `${$("modalTitle").textContent} ${imageWord.toLowerCase()} ${current + 1}`;
    counter.textContent = `${current + 1} / ${images.length}`;
    [...thumbs.children].forEach((t, ti) => t.classList.toggle("is-active", ti === current));
    const active = thumbs.children[current]?.getBoundingClientRect(); // keep the small picture in view
    const row = thumbs.getBoundingClientRect();
    if (active) thumbs.scrollBy({ left: active.left + active.width / 2 - row.left - row.width / 2 });
    if (!zoom.hidden) updateZoom();
    restartSlides();
  };

  // ----- Pictures change on their own while the mouse is on them -----
  // Still the rest of the time, so nothing moves while someone reads. Also stops in the full-size view or on
  // another tab; off if the visitor prefers reduced motion. Changing the picture by hand restarts the wait.
  const SLIDE_MS = 4000;
  const FIRST_SLIDE_MS = 1500; // the first change after the mouse arrives comes sooner
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  let slideTimer = null;
  let onPicture = false;
  const restartSlides = (wait = SLIDE_MS) => {
    clearTimeout(slideTimer);
    if (!modal.open || images.length < 2 || !onPicture || !zoom.hidden || document.hidden || calm.matches) return;
    slideTimer = setTimeout(() => {
      showImage(current + 1);
      img.animate({ opacity: [0.3, 1] }, 350);
    }, wait);
  };
  stage.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { onPicture = true; restartSlides(FIRST_SLIDE_MS); } });
  stage.addEventListener("pointerleave", () => { onPicture = false; restartSlides(); });
  document.addEventListener("visibilitychange", () => restartSlides());

  // ----- Full-size view -----
  const zoom = $("modalZoom");
  const zoomImg = $("zoomImg");
  const updateZoom = () => {
    if (failed.has(images[current])) return closeZoom(); // nothing to show for a missing image
    zoomImg.src = images[current];
    zoomImg.alt = img.alt;
    $("zoomPrev").hidden = $("zoomNext").hidden = images.length < 2;
    resetZoom();
    $("zoomCounter").textContent = images.length > 1 ? `${current + 1} / ${images.length}` : "";
  };
  const openZoom = () => {
    if (stage.classList.contains("is-missing")) return;
    zoom.hidden = false;
    updateZoom();
    restartSlides();
    $("zoomClose").focus({ preventScroll: true });
  };
  const closeZoom = () => {
    if (zoom.hidden) return;
    zoom.hidden = true;
    img.focus?.({ preventScroll: true });
    restartSlides();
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

  img.addEventListener("click", () => { if (!swiped) openZoom(); swiped = false; });

  // ----- Zooming in the full-size view -----
  // Click/tap, pinch, mouse wheel, the - / + buttons or the - + 0 keys. Drag to move around.
  const MAX_ZOOM = 5;
  const panButtons = [...$("zoomPan").children].map((btn) => {
    const [x, y] = btn.dataset.pan.split(" ").map(Number);
    return { btn, x, y };
  });
  let scale = 1, tx = 0, ty = 0; // zoom level and how far the picture has been moved
  const applyZoom = (animate) => {
    // Keep the picture's edges from being dragged past the screen's edges
    const roomX = Math.max(0, (zoomImg.offsetWidth * scale - zoom.clientWidth) / 2);
    const roomY = Math.max(0, (zoomImg.offsetHeight * scale - zoom.clientHeight) / 2);
    tx = Math.min(roomX, Math.max(-roomX, tx));
    ty = Math.min(roomY, Math.max(-roomY, ty));
    zoomImg.classList.toggle("is-smooth", animate);
    zoomImg.style.transform = scale === 1 ? "" : `translate(${tx}px, ${ty}px) scale(${scale})`;
    zoom.classList.toggle("is-zoomed", scale > 1);
    $("zoomLevel").textContent = `${Math.round(scale * 100)}%`;
    $("zoomLevel").setAttribute("aria-label", `Zoom ${Math.round(scale * 100)}%. Reset zoom`);
    $("zoomOut").disabled = scale <= 1;
    $("zoomIn").disabled = scale >= MAX_ZOOM;
    // Arrow buttons turn off when that edge of the picture is reached
    panButtons.forEach(({ btn, x, y }) => {
      btn.disabled = x ? tx * -x > roomX - 1 : ty * -y > roomY - 1;
    });
  };
  // Zooms while keeping the screen point (x, y) in place; the middle of the screen by default
  const zoomTo = (next, x = zoom.clientWidth / 2, y = zoom.clientHeight / 2, animate = true) => {
    next = Math.min(MAX_ZOOM, Math.max(1, next));
    const cx = x - zoom.clientWidth / 2, cy = y - zoom.clientHeight / 2;
    tx = cx - (cx - tx) * (next / scale);
    ty = cy - (cy - ty) * (next / scale);
    scale = next;
    applyZoom(animate);
  };
  const resetZoom = () => { scale = 1; tx = ty = 0; applyZoom(false); };

  // Each press moves about a third of the screen
  panButtons.forEach(({ btn, x, y }) => btn.addEventListener("click", () => {
    tx -= x * zoom.clientWidth * 0.35;
    ty -= y * zoom.clientHeight * 0.35;
    applyZoom(true);
  }));
  $("zoomPrev").addEventListener("click", () => showImage(current - 1));
  $("zoomNext").addEventListener("click", () => showImage(current + 1));
  $("zoomIn").addEventListener("click", () => zoomTo(scale * 1.5));
  $("zoomOut").addEventListener("click", () => zoomTo(scale / 1.5));
  $("zoomLevel").addEventListener("click", () => zoomTo(1));
  zoom.addEventListener("wheel", (e) => {
    e.preventDefault();
    const px = e.deltaY * (e.deltaMode === 1 ? 16 : 1); // some mice report lines instead of pixels
    zoomTo(scale * Math.exp(-Math.max(-150, Math.min(150, px)) * (e.ctrlKey ? 0.01 : 0.002)), e.clientX, e.clientY, false);
  }, { passive: false });
  modal.addEventListener("keydown", (e) => {
    if (zoom.hidden || e.ctrlKey || e.metaKey) return;
    if (e.key === "+" || e.key === "=") zoomTo(scale * 1.5);
    if (e.key === "-") zoomTo(scale / 1.5);
    if (e.key === "0") zoomTo(1);
  });
  window.addEventListener("resize", () => { if (!zoom.hidden) resetZoom(); });

  // One finger (or the mouse) drags a zoomed picture, or swipes to the next one at 100%. Two fingers pinch.
  const fingers = new Map();
  let start = null, moved = false, pinched = false;
  zoom.addEventListener("pointerdown", (e) => {
    if (!fingers.size) { moved = pinched = false; start = { x: e.clientX, y: e.clientY }; }
    if (e.target.closest("button") || e.button) return;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size > 1) moved = pinched = true;
  });
  zoom.addEventListener("pointermove", (e) => {
    const last = fingers.get(e.pointerId);
    if (!last) return;
    const now = { x: e.clientX, y: e.clientY };
    if (fingers.size === 2) {
      const other = [...fingers].find(([id]) => id !== e.pointerId)[1];
      const gap = (p) => Math.hypot(p.x - other.x, p.y - other.y) || 1;
      tx += (now.x - last.x) / 2; ty += (now.y - last.y) / 2; // follow the fingers' midpoint
      zoomTo(scale * (gap(now) / gap(last)), (now.x + other.x) / 2, (now.y + other.y) / 2, false);
    } else {
      if (!moved && Math.hypot(now.x - start.x, now.y - start.y) < 6) return; // still a tap
      if (!moved) { moved = true; zoom.setPointerCapture(e.pointerId); }
      if (scale > 1) { tx += now.x - last.x; ty += now.y - last.y; applyZoom(false); }
    }
    fingers.set(e.pointerId, now);
  });
  const lift = (e) => {
    if (!fingers.delete(e.pointerId) || e.type === "pointercancel" || fingers.size || pinched) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (scale === 1 && e.pointerType !== "mouse" && images.length > 1 && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5)
      showImage(current + (dx < 0 ? 1 : -1));
  };
  zoom.addEventListener("pointerup", lift);
  zoom.addEventListener("pointercancel", lift);

  zoom.addEventListener("click", (e) => {
    if (e.target.closest("#zoomClose")) return closeZoom();
    if (e.target.closest("#zoomControls, button")) return;
    if (moved) { moved = false; return; } // the end of a drag, not a click
    if (e.target === zoomImg) zoomTo(scale > 1 ? 1 : 2.5, e.clientX, e.clientY);
    else closeZoom();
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

  // Label under an icon by the name: centered on the icon, nudged sideways if it would leave the pop-up.
  const centerTip = (icon) => {
    const half = parseFloat(getComputedStyle(icon, "::after").width) / 2;
    const box = modal.getBoundingClientRect();
    const r = icon.getBoundingClientRect();
    const middle = r.left + r.width / 2;
    const fits = Math.max(box.left + 12 + half, Math.min(box.right - 12 - half, middle));
    icon.style.setProperty("--tip-x", `${Math.round(fits - middle)}px`);
  };
  const withTip = (el, tip) => {
    el.classList.add("icon-pill");
    el.dataset.tip = tip;
    el.setAttribute("aria-label", tip.replace("\n", ": "));
    el.addEventListener("pointerenter", () => centerTip(el));
    el.addEventListener("focus", () => centerTip(el));
    return el;
  };
  const linkIcon = (anchor, label) => {
    const a = document.createElement("a");
    a.href = anchor.getAttribute("href");
    if (anchor.target) { a.target = anchor.target; a.rel = "noopener"; } // links to this page stay in this tab
    a.className = "icon-pill--link";
    a.append(anchor.firstElementChild.cloneNode(true));
    return withTip(a, label);
  };

  const clones = (...els) => els.filter(Boolean).map((el) => el.cloneNode(true));

  // Fills the shared pop-up. Any part left empty is hidden.
  const openModal = ({ item, title, award = null, collab = null, desc = "", more = [], tech = null, icons = [] }) => {
    $("modalTitle").textContent = title;
    $("modalLogo").replaceChildren(...clones(item.querySelector(".logo")));

    $("modalAward").replaceChildren();
    $("modalAward").hidden = !award && !collab && !icons.length;
    const addIcon = (source, tip, text = "") => {
      const pill = document.createElement("span");
      pill.append(source.querySelector("svg").cloneNode(true), text);
      pill.tabIndex = 0;
      pill.setAttribute("role", "img");
      $("modalAward").append(withTip(pill, tip));
    };
    if (collab) addIcon(collab, collab.dataset.collab);
    // One trophy per competition (put each on its own line in data-award, separated by &#10;).
    // "Event · 2nd Place" shows "2nd" by the trophy, and the place and event on hover; without a place it says "Competition".
    if (award) award.dataset.award.split("\n").map((t) => t.trim()).filter(Boolean).forEach((t) => {
      const [event, place = "Competition"] = t.split(" · ");
      addIcon(award, `${place}\n${event}`, place.match(/^\d+\w+/)?.[0]);
    });
    $("modalAward").append(...icons);

    $("modalDesc").textContent = desc;
    $("modalDesc").hidden = !desc;
    $("modalMore").replaceChildren(...more);
    $("modalMore").hidden = !more.length;
    $("modalTech").innerHTML = tech ? tech.innerHTML : "";
    $("modalTech").hidden = !tech;
    const flow = item.querySelector(".project__flow");
    $("modalFlow").replaceChildren(...clones(...(flow?.children || [])));
    $("modalFlow").hidden = !flow;

    // Deck cards get reordered as they shuffle, so sort them back; start on the one showing now.
    const slides = [...item.querySelectorAll(".photo-card")].sort((a, b) => a.dataset.index - b.dataset.index);
    const shots = slides.map((c) => c.querySelector("img")).filter(Boolean);
    const showing = item.querySelector(".photo-card.is-top img");
    images = shots.length
      ? shots.map((i) => i.getAttribute("src")) // already the light or dark version, to match the theme
      : (item.dataset.images || "").split(",").map((s) => s.trim()).filter(Boolean);
    alts = shots.map((i) => i.alt);
    stage.classList.toggle("is-screens", shots.length > 0);
    modal.classList.toggle("modal--no-images", !images.length); // text only, narrower
    stage.hidden = !images.length;
    thumbs.hidden = images.length < 2;
    stage.classList.toggle("is-single", images.length < 2);
    buildThumbs();
    showImage(Math.max(shots.indexOf(showing), 0));

    // Shareable link: the address bar shows e.g. #project-two while the pop-up is open.
    openId = item.id;
    if (openId) history.replaceState(null, "", `#${openId}`);
    $("modalShare").hidden = !openId;

    onPicture = false;
    if (!modal.open) modal.showModal();
    document.body.style.overflow = "hidden";
  };

  let openId = "";

  const openProject = (card) => {
    const icons = []; // links, shown by the name
    const gh = card.querySelector('a[aria-label="GitHub repository"]');
    const site = card.querySelector('a[aria-label="Live website"]');
    if (gh) icons.push(linkIcon(gh, "View code"));
    if (site) icons.push(linkIcon(site, "Live website"));
    // A project built for a job: its logo closes the pop-up and scrolls to that job
    const job = card.querySelector(".project__job");
    if (job) icons.push(linkIcon(job, job.dataset.tip));
    openModal({
      item: card,
      title: card.querySelector(".project__title").textContent.trim(),
      award: card.querySelector(".project__award"),
      collab: card.querySelector(".project__collab"),
      desc: (card.querySelector(".project__full") || card.querySelector(".project__desc")).textContent.trim(),
      more: clones(...(card.querySelector(".project__more")?.children || []), card.querySelector(".project__team"), card.querySelector(".project__stats")),
      tech: card.querySelector(".project__tech"),
      icons,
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
      if (e.target.closest("a, .project__award, .project__collab, .photo-deck")) return; // let icon links and the screenshots work normally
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
    clearTimeout(slideTimer);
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

  // Section links (#projects, #about...) leave their name in the address, so opening it again would start there
  // instead of at the top. Clear it once the page has moved; an open pop-up keeps its shareable link.
  const clearHash = () => setTimeout(() => {
    if (location.hash && !modal.open) history.replaceState(null, "", location.pathname + location.search);
  }, 100);
  window.addEventListener("hashchange", clearHash);
  if (document.readyState === "complete") clearHash(); else window.addEventListener("load", clearHash);

  // A link on this page to a project (e.g. the R.A.T. logo in Experience): scroll there first, then open its pop-up.
  document.querySelectorAll('main a[href^="#project-"]').forEach((link) => {
    const card = document.querySelector(link.getAttribute("href"));
    if (!card?.openPopup) return;
    link.addEventListener("click", (e) => {
      e.preventDefault();
      if (!card.offsetParent) document.querySelector(".project-tab").click(); // hidden by a category tab: show all
      card.scrollIntoView({ block: "center" });
      let lastY = scrollY, since = performance.now();
      const wait = (now) => {
        if (scrollY !== lastY) { lastY = scrollY; since = now; }
        if (now - since < 200) return requestAnimationFrame(wait); // still moving
        card.querySelector(".item__open").focus({ preventScroll: true }); // closing the pop-up leaves you at the card
        card.openPopup();
      };
      requestAnimationFrame(wait);
    });
  });
  openFromHash();
  modal.addEventListener("keydown", (e) => {
    if (images.length < 2) return;
    if (e.key === "ArrowLeft") showImage(current - 1);
    if (e.key === "ArrowRight") showImage(current + 1);
  });
}

// ---------- Project filters ----------
// Only one filter is on at a time, a category tab or a skill. The two parts below use this to turn each other off.
const projectFilter = { clearSkill() {}, selectTab() {}, showSkill() {} };

// ---------- Skill filter ----------
// Clicking a skill highlights the projects whose tech tags or data-skills include it.
// "HTML/CSS" matches a project tagged HTML or CSS.
const SKILL_FILTER = true; // change to false to turn it off
if (SKILL_FILTER) {
  const cards = [...document.querySelectorAll(".project")];
  const skills = [...document.querySelectorAll(".skill")];
  const norm = (s) => s.toLowerCase().replace(/\s+/g, "");
  const techOf = (card) => [
    ...[...card.querySelectorAll(".project__tech li")].map((li) => li.textContent),
    ...(card.dataset.skills || "").split(","), // extra matches that the pop-up doesn't list
  ].map(norm);
  const usesSkill = (card, name) => {
    const names = name.split("/").map(norm);
    if (names.includes("sql")) names.push("mysql", "sqlite"); // both are kinds of SQL
    if (names.includes("mysqlworkbench")) names.push("mysql"); // the app for MySQL
    return techOf(card).some((t) => names.includes(t));
  };
  let active = null;

  projectFilter.clearSkill = () => {
    active = null;
    cards.forEach((c) => c.classList.remove("is-dimmed", "is-match"));
    skills.forEach((s) => s.setAttribute("aria-pressed", "false"));
  };

  const setFilter = (skill) => {
    const again = active === skill;
    projectFilter.selectTab("all"); // turns off any other filter
    if (again) return;
    active = skill;
    const name = skill.dataset.skill;
    cards.forEach((c) => {
      const match = usesSkill(c, name);
      c.classList.toggle("is-match", match);
      c.classList.toggle("is-dimmed", !match);
    });
    skills.forEach((s) => s.setAttribute("aria-pressed", String(s === skill)));
    projectFilter.showSkill(name);
    document.getElementById("projects").scrollIntoView({ behavior: "smooth" });
  };

  skills.forEach((skill) => {
    // The skill's name is its own text (not the logo's fallback initials).
    const name = [...skill.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE)
      .map((n) => n.textContent).join("").trim();
    skill.dataset.skill = name;
    const count = cards.filter((c) => usesSkill(c, name)).length;
    if (!count) return; // no projects yet: not clickable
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
}

// ---------- Live GitHub stats on project cards ----------
// Reads stars and last-update date from the public GitHub API (no login needed).
// Cached per browser tab to stay under GitHub's rate limit.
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
    if (!m) return;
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
// Links with data-tab (the numbers at the top) pick that tab on their way down to the projects.
// Tabs are made from the words in each card's data-tags. Cards rearrange with a short animation.
{
  const tabs = document.getElementById("projectTabs");
  const cards = [...document.querySelectorAll(".project")];
  const tagsOf = (card) => (card.dataset.tags || "").split(/\s+/).filter(Boolean);
  const tags = [...new Set(cards.flatMap(tagsOf))]
    .sort((a, b) => ["winner", "team"].indexOf(a) - ["winner", "team"].indexOf(b)); // "Competitions" then "Team" always last
  const LABELS = { all: "All", winner: "Competitions" };
  const label = (t) => LABELS[t] || t[0].toUpperCase() + t.slice(1);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // "Clear filter", after the last tab: only there while a tab or a skill is picked
  const clear = document.createElement("button");
  clear.className = "project-tab project-tab--clear";
  clear.hidden = true;
  const press = (tag) => tabs.querySelectorAll("[data-tag]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.tag === tag)));

  const select = (tag) => {
    projectFilter.clearSkill();
    press(tag);
    clear.textContent = "Clear filter";
    clear.hidden = tag === "all";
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

  // After a click, bring the top of the section back into view (the page gets shorter when cards are hidden)
  const recenter = () => document.getElementById("projects").scrollIntoView({ behavior: reduced ? "auto" : "smooth" });

  if (tags.length) {
    ["all", ...tags].forEach((tag) => {
      const b = document.createElement("button");
      b.className = "project-tab";
      b.dataset.tag = tag;
      b.textContent = label(tag);
      b.setAttribute("aria-pressed", String(tag === "all"));
      b.addEventListener("click", () => { select(tag); recenter(); });
      tabs.append(b);
    });
    tabs.append(clear);
    clear.addEventListener("click", () => { select("all"); tabs.firstElementChild.focus({ preventScroll: true }); recenter(); });
    projectFilter.selectTab = select;
    projectFilter.showSkill = (name) => { press(null); clear.textContent = `Clear filter: ${name}`; clear.hidden = false; };
    document.querySelectorAll("a[data-tab]").forEach((a) => a.addEventListener("click", () => select(a.dataset.tab)));
  } else {
    tabs.hidden = true;
  }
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
    vx: (Math.random() - 0.5) * 0.15, vy: (Math.random() - 0.5) * 0.15,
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
    maxDots: 65,
    areaPerDot: 22000, // smaller = more dots (one dot per this many square px)
    dotAlpha: 0.35,
    lineAlpha: 0.08,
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

// ---------- Rotating hero word ----------
// "I build things for ___": types each word from data-words, pauses, deletes it, types the next.
{
  const el = document.getElementById("heroWord");
  const words = (el?.dataset.words || "").split(",").map((s) => s.trim()).filter(Boolean);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (el && words.length > 1 && !reduced) {
    const title = el.closest(".hero__title");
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
        title.classList.add("is-typing");
        for (let n = el.textContent.length; n >= 0; n--) { el.textContent = words[i].slice(0, n); await wait(DELETE_MS); }
        i = (i + 1) % words.length;
        await wait(250);
        for (let n = 1; n <= words[i].length; n++) { el.textContent = words[i].slice(0, n); await wait(TYPE_MS); }
        title.classList.remove("is-typing");
        await wait(HOLD_MS);
      }
    })();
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
const navList = document.querySelector(".nav__links");
let navIndex = -1; // which link is active (-1 = the top of the page)
let navTimer;
const sectionObserver = new IntersectionObserver(
  (entries) => {
    const current = entries.filter((entry) => entry.isIntersecting).pop();
    if (!current) return;
    const next = navLinks.findIndex((a) => a.getAttribute("href") === `#${current.target.id}`);
    if (next === navIndex) return;
    // Going up the page, the line moves right to left instead of left to right
    navList.classList.toggle("is-back", next < navIndex);
    clearTimeout(navTimer);
    navTimer = setTimeout(() => navList.classList.remove("is-back"), 400);
    navLinks.forEach((a, i) => a.classList.toggle("is-active", i === next));
    navIndex = next;
  },
  { rootMargin: "-45% 0px -50% 0px" }
);
document.querySelectorAll("main section[id]").forEach((s) => sectionObserver.observe(s));

