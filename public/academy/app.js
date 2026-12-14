const motion = !matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window;

// Buy buttons: Whop's checkout takes a few seconds to load, so react the instant they're tapped.
const buyButtons = document.querySelectorAll('a[href^="https://whop.com/"]');
buyButtons.forEach((a) => a.addEventListener("click", () => a.classList.add("loading")));
addEventListener("pageshow", () => buyButtons.forEach((a) => a.classList.remove("loading"))); // back button restores the page

// Sticky buy bar (phones): show once the main button scrolls away, hide again at the final call to action.
const sticky = document.querySelector(".sticky");
const buy = document.querySelector(".buy .cta"), last = document.querySelector(".final .cta");
// Watched with an observer instead of a scroll listener, so scrolling never forces a layout.
if ("IntersectionObserver" in window) {
  let pastBuy = false, beforeLast = true;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.target === buy) pastBuy = !e.isIntersecting && e.boundingClientRect.bottom < 0;
      else beforeLast = !e.isIntersecting && e.boundingClientRect.top > 0;
    });
    sticky.classList.toggle("show", pastBuy && beforeLast);
  });
  io.observe(buy); io.observe(last);
}

// Scroll reveals: each section's pieces fade up as they come into view, rows cascading one after another.
if (motion) {
  const reveal = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target;
    el.classList.add("in"); reveal.unobserve(el);
    // once its own rise finishes, hand transitions back to the element (buttons keep their hover motion)
    el.addEventListener("transitionend", function done(t) {
      if (t.target !== el || t.propertyName !== "transform") return;
      el.removeEventListener("transitionend", done);
      el.classList.remove("reveal", "in"); el.style.transitionDelay = "";
    });
  }), { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
  document.querySelectorAll(".stack > *:not(ul):not(.total):not(.sum), .ledger li, .block .eyebrow, .block h2, .dms-sub, .dm-cluster, .rows > *, .note, .wyatt > p, details, .final > *")
    .forEach((el) => {
      el.classList.add("reveal");
      el.style.transitionDelay = Math.min([...el.parentElement.children].indexOf(el), 6) * 80 + "ms";
      reveal.observe(el);
    });

  // Value stack: once it's in view, strike through each struck price one after another, then land the price.
  // (The waitlist version has no prices, so this only runs when the stack has a .total.)
  const stack = document.querySelector(".stack");
  if (stack?.querySelector(".total")) {
  const strikes = [...stack.querySelectorAll(".ledger s, .sum s")];
  stack.classList.add("armed");
  strikes.forEach((s, i) => s.style.setProperty("--d", 0.35 + i * 0.16 + "s"));
  stack.querySelector(".total b").style.setProperty("--d", 0.35 + strikes.length * 0.16 + 0.15 + "s");
  new IntersectionObserver(([e], io) => {
    if (e.isIntersecting) { stack.classList.add("go"); io.disconnect(); }
  }, { threshold: 0.35 }).observe(stack.querySelector(".ledger"));
  }
}

// DM screenshots, v6: the floating cluster. Each card is a button; clicking one opens that screenshot large in a
// <dialog> lightbox (native focus trap, Esc, and focus returns to the card). The image grows out of the card's spot
// with the Web Animations API, which sets no style attributes (CSP: style-src 'self').
const pile = document.querySelector(".dm-pile");
const lb = document.querySelector(".dm-lb");
if (pile && lb && typeof lb.showModal === "function") {
  const cards = [...pile.querySelectorAll(".dm-card")];
  const stage = lb.querySelector(".dm-lb-stage"), big = lb.querySelector(".dm-lb-img"), count = lb.querySelector(".dm-lb-count");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const ease = "cubic-bezier(.16, 1, .3, 1)";
  let cur = 0, opener = null, busy = false, closing = false;

  const show = (i) => {
    cur = (i + cards.length) % cards.length;
    const src = cards[cur].querySelector("img");
    big.src = src.getAttribute("src");
    big.alt = src.alt.replace(/^Open screenshot \d+ of \d+: /, "");
    count.textContent = `${cur + 1} / ${cards.length}`;
  };

  // the transform that lays the big image exactly over its card (position, size, and the card's tilt)
  const fromCard = (i) => {
    const card = cards[i], a = card.getBoundingClientRect(), b = big.getBoundingClientRect();
    const dx = a.left + a.width / 2 - (b.left + b.width / 2), dy = a.top + a.height / 2 - (b.top + b.height / 2);
    const tilt = getComputedStyle(card.parentElement.parentElement).rotate;
    return `translate(${dx}px, ${dy}px) scale(${card.offsetWidth / b.width}, ${card.offsetHeight / b.height}) rotate(${tilt === "none" ? "0deg" : tilt})`;
  };
  const fadeBackdrop = (dir) => {
    if (!lb.animate) return;
    lb.animate([{ opacity: dir === "in" ? 0 : 1 }, { opacity: dir === "in" ? 1 : 0 }],
      { duration: dir === "in" ? 300 : 260, easing: "ease", pseudoElement: "::backdrop" });
  };

  const open = (i) => {
    opener = cards[i];
    show(i);
    lb.showModal();
    document.documentElement.classList.add("lb-open");
    fadeBackdrop("in");
    if (!big.animate) return;
    if (reduced.matches) { big.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 }); return; }
    big.animate([{ transform: fromCard(i), borderRadius: "12px" }, { transform: "none" }], { duration: 560, easing: ease });
  };

  const close = () => {
    if (!lb.open || closing) return;
    closing = true;
    const done = () => { closing = false; lb.close(); };
    fadeBackdrop("out");
    if (!big.animate) return done();
    const anim = reduced.matches
      ? big.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160 })
      : big.animate([{ transform: "none" }, { transform: fromCard(cur) }], { duration: 420, easing: ease, fill: "forwards" });
    anim.finished.then(done, done);
  };
  lb.addEventListener("close", () => {
    document.documentElement.classList.remove("lb-open");
    big.getAnimations().forEach((a) => a.cancel());
    if (opener) opener.focus({ preventScroll: true });
  });

  // next/previous: the new screenshot slides in from the side
  const step = (d) => {
    if (busy || closing) return;
    const swap = () => show(cur + d);
    if (!big.animate) return swap();
    busy = true;
    const out = reduced.matches
      ? big.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120 })
      : big.animate([{ transform: "none", opacity: 1 }, { transform: `translateX(${-40 * d}px)`, opacity: 0 }], { duration: 160, easing: "ease-in" });
    out.finished.then(() => {
      swap();
      const inn = reduced.matches
        ? big.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 })
        : big.animate([{ transform: `translateX(${60 * d}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 360, easing: ease });
      return inn.finished;
    }).then(() => { busy = false; }, () => { busy = false; });
  };

  cards.forEach((c, i) => c.addEventListener("click", () => open(i)));
  lb.querySelector(".dm-lb-close").addEventListener("click", close);
  lb.querySelector(".dm-lb-prev").addEventListener("click", () => step(-1));
  lb.querySelector(".dm-lb-next").addEventListener("click", () => step(1));
  lb.addEventListener("cancel", (e) => { e.preventDefault(); close(); }); // Esc: animate back into the card first
  // a click anywhere on the dimmed backdrop closes it: the dialog fills the screen, so that is the dialog itself,
  // the stage around the image or the empty part of the arrow bar (not the image or a button). A swipe isn't a click.
  let swiped = false;
  lb.addEventListener("click", (e) => {
    if (swiped) { swiped = false; return; }
    if (e.target === lb || e.target === stage || e.target === lb.querySelector(".dm-lb-bar") || e.target === count) close();
  });

  lb.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
  });
  // swipe sideways on touch screens
  let touch = null;
  stage.addEventListener("pointerdown", (e) => { swiped = false; if (e.pointerType !== "mouse") touch = [e.clientX, e.clientY]; });
  stage.addEventListener("pointerup", (e) => {
    if (!touch) return;
    const dx = e.clientX - touch[0], dy = e.clientY - touch[1]; touch = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { swiped = true; step(dx < 0 ? 1 : -1); }
  });
}
