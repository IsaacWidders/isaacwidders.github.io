// Movement for the overlapping-cards look. Runs after main.js.
// Nothing here moves for visitors who prefer reduced motion; the cards still overlap.
{
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mouse = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const root = document.documentElement;
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

  // ---------- Opening animation ----------
  // Types out the nav logo, then fades away. Once per tab; the <head> script decides whether it runs.
  if (root.classList.contains("intro")) {
    const START = 120, PER_LETTER = 42, HOLD = 300; // milliseconds
    const screen = document.getElementById("intro");
    const text = document.getElementById("introText");
    const logo = document.querySelector(".nav__logo").textContent.trim();
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      try { sessionStorage.setItem("introSeen", "1"); } catch {}
      screen.classList.add("is-done");
      root.classList.add("intro-out"); // starts the entrance at the top of the page
      setTimeout(() => root.classList.remove("intro", "intro-out"), 400);
    };
    [...logo].forEach((_, n) => setTimeout(() => { if (!done) text.textContent = logo.slice(0, n + 1); }, START + n * PER_LETTER));
    setTimeout(finish, START + logo.length * PER_LETTER + HOLD);
    screen.addEventListener("click", finish);
    addEventListener("keydown", finish, { once: true });
  }

  // ---------- Experience bullet points ----------
  // Always open on laptops and bigger; dropdowns on phones and small tablets. Same width as the layout in cards.css.
  const wide = matchMedia("(min-width: 901px)");
  const duties = [...document.querySelectorAll("#experience .duties")];
  const setDuties = () => duties.forEach((d) => {
    d.open = wide.matches;
    d.querySelector("summary").tabIndex = wide.matches ? -1 : 0;
  });
  setDuties();
  wide.addEventListener("change", setDuties);

  // ---------- Tilt toward the cursor ----------
  document.querySelectorAll(".project, .skills__group, .about--cards .card, #experience .timeline__item, #education .timeline__item, .cert")
    .forEach((card) => {
      card.classList.add("tilt");
      if (reduced || !mouse) return;
      const most = card.offsetWidth > 700 ? 0.8 : 2; // degrees; big cards tilt less
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--ry", `${(((e.clientX - r.left) / r.width - 0.5) * 2 * most).toFixed(2)}deg`);
        card.style.setProperty("--rx", `${((0.5 - (e.clientY - r.top) / r.height) * 2 * most).toFixed(2)}deg`);
      });
      card.addEventListener("pointerleave", () => { card.style.removeProperty("--rx"); card.style.removeProperty("--ry"); });
    });

  // Browser bar color on phones, to match the background
  const barColor = () => { document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue("--bg").trim(); };
  addEventListener("themechange", barColor);
  barColor();

  // ---------- Top of the page: the pile shifts with the cursor ----------
  const hero = document.querySelector(".hero");
  const collage = document.querySelector(".collage");
  if (!reduced && mouse) hero.addEventListener("pointermove", (e) => {
    collage.style.setProperty("--px", (0.5 - e.clientX / innerWidth).toFixed(3));
    collage.style.setProperty("--py", (0.5 - e.clientY / innerHeight).toFixed(3));
  });

  const jobs = [...document.querySelectorAll("#experience .timeline > .timeline__item")];
  const jobsList = document.querySelector("#experience .timeline");

  const update = () => {
    // Jobs slide in from alternating sides
    if (!reduced) {
      const top = jobsList.getBoundingClientRect().top;
      jobs.forEach((job, i) => {
        const p = clamp((innerHeight - (top + job.offsetTop - jobsList.offsetTop)) / (innerHeight * 0.45), 0, 1);
        job.style.setProperty("--slide", `${((1 - p) ** 2 * (i % 2 ? 36 : -36)).toFixed(1)}px`);
      });
    }
  };
  let waiting = false;
  const refresh = () => { if (!waiting) { waiting = true; requestAnimationFrame(() => { waiting = false; update(); }); } };
  addEventListener("scroll", refresh, { passive: true });
  addEventListener("resize", refresh);
  update();
}
