/* ============================================================
   LawVriksh — sub-page choreography (Product / Enterprise)
   A lean subset of the home page's GSAP setup: no hero demo,
   no PAS stage, no marquee — just nav, reveals, steps and craft.
   ============================================================ */
(function () {
  "use strict";

  document.documentElement.classList.add("js");

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.scrollTo(0, 0);

  var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasGSAP = typeof window.gsap !== "undefined";

  function splitWords(el) {
    if (el.dataset.split) return;
    el.dataset.split = "1";
    var text = el.textContent.trim();
    el.textContent = "";
    text.split(/\s+/).forEach(function (word) {
      var outer = document.createElement("span");
      outer.className = "w";
      var inner = document.createElement("span");
      inner.className = "wi";
      inner.textContent = word;
      outer.appendChild(inner);
      el.appendChild(outer);
      el.appendChild(document.createTextNode(" "));
    });
  }

  /* ---------- nav ---------- */
  var nav = document.getElementById("nav");
  if (nav) {
    var onScroll = function () { nav.classList.toggle("is-scrolled", window.scrollY > 12); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  var burger = document.getElementById("navBurger");
  var menu = document.getElementById("mobileMenu");
  function closeMenu() {
    burger.classList.remove("is-open");
    menu.classList.remove("is-open");
    burger.setAttribute("aria-expanded", "false");
    menu.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }
  if (burger && menu) {
    burger.addEventListener("click", function () {
      var open = !menu.classList.contains("is-open");
      burger.classList.toggle("is-open", open);
      menu.classList.toggle("is-open", open);
      burger.setAttribute("aria-expanded", String(open));
      menu.setAttribute("aria-hidden", String(!open));
      document.body.style.overflow = open ? "hidden" : "";
    });
    menu.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", closeMenu); });
  }

  /* placeholder links */
  document.querySelectorAll('a[href="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) { e.preventDefault(); });
  });

  /* ---------- no GSAP / reduced motion fallback ---------- */
  if (!hasGSAP || prefersReduced) {
    document.documentElement.classList.remove("js");
    var pre = document.getElementById("preloader");
    if (pre) pre.style.display = "none";
    return;
  }

  gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

  /* smooth in-page anchor scrolling */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      var id = a.getAttribute("href");
      if (id.length < 2) return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      gsap.to(window, { scrollTo: { y: target, offsetY: 70 }, duration: 1, ease: "power3.inOut" });
    });
  });

  document.querySelectorAll(".split-words").forEach(splitWords);

  /* ---------- preloader + hero intro ---------- */
  setTimeout(function () {
    var p = document.getElementById("preloader");
    if (p) {
      p.style.transition = "opacity 0.4s ease";
      p.style.opacity = "0";
      setTimeout(function () { if (p.parentNode) p.remove(); }, 450);
    }
  }, 3800);

  var intro = gsap.timeline({ defaults: { ease: "power3.out" } });
  intro
    .from(".preloader-logo", { y: 18, opacity: 0, duration: 0.5 })
    .from(".preloader-word", { y: 14, opacity: 0, duration: 0.45 }, "-=0.25")
    .to(".preloader-inner", { opacity: 0, y: -16, duration: 0.4, delay: 0.3 })
    .to("#preloader", {
      yPercent: -100, duration: 0.7, ease: "power4.inOut",
      onComplete: function () { var p = document.getElementById("preloader"); if (p) p.remove(); }
    })
    .from(".nav-inner", { y: -22, opacity: 0, duration: 0.6 }, "-=0.35")
    .from(".subhero-eyebrow", { y: 18, opacity: 0, duration: 0.5 }, "-=0.4")
    .from(".subhero-headline .wi", { yPercent: 115, duration: 0.85, stagger: 0.04, ease: "power4.out" }, "-=0.3")
    .from(".subhero-support", { y: 18, opacity: 0, duration: 0.5 }, "-=0.4")
    .from(".subhero-sub", { y: 22, opacity: 0, duration: 0.6 }, "-=0.35")
    .from(".subhero-actions", { y: 20, opacity: 0, duration: 0.55 }, "-=0.4")
    .from(".subhero-visual", { y: 40, opacity: 0, duration: 0.9, ease: "power3.out" }, "-=0.7");

  /* ---------- generic reveals (skip items inside a stagger group) ---------- */
  gsap.utils.toArray("[data-reveal]").forEach(function (el) {
    if (el.closest("[data-reveal-group]")) return;
    gsap.to(el, {
      opacity: 1, y: 0, duration: 0.9, ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 86%" }
    });
  });

  /* ---------- grouped cascade reveals (cards / ledgers) ---------- */
  gsap.utils.toArray("[data-reveal-group]").forEach(function (group) {
    var items = group.querySelectorAll("[data-reveal]");
    gsap.to(items, {
      opacity: 1, y: 0, duration: 0.85, ease: "power3.out",
      stagger: { each: 0.08, from: "start" },
      scrollTrigger: {
        trigger: group, start: "top 84%",
        onEnter: function () { group.classList.add("is-in"); }
      }
    });
  });

  /* ---------- split headline scroll reveals ---------- */
  gsap.utils.toArray(".section-headline, .subhero-headline").forEach(function (el) {
    if (el.closest(".subhero")) return; /* hero handled by intro */
    gsap.from(el.querySelectorAll(".wi"), {
      yPercent: 110, duration: 0.8, stagger: 0.03, ease: "power4.out",
      scrollTrigger: { trigger: el, start: "top 85%" }
    });
  });

  /* ---------- workflow steps — rail fill + active step ---------- */
  var stepsEl = document.querySelector(".steps");
  if (stepsEl) {
    var fill = document.getElementById("stepsFill");
    if (fill) {
      gsap.to(fill, {
        height: "100%", ease: "none",
        scrollTrigger: { trigger: stepsEl, start: "top 60%", end: "bottom 75%", scrub: 0.5 }
      });
    }
    gsap.utils.toArray(".step").forEach(function (step) {
      ScrollTrigger.create({
        trigger: step, start: "top 60%", end: "bottom 60%",
        onToggle: function (self) { step.classList.toggle("is-active", self.isActive); }
      });
    });
  }

  /* ---------- magnetic buttons (fine pointers only) ---------- */
  if (window.matchMedia("(pointer: fine)").matches) {
    document.querySelectorAll("[data-magnetic]").forEach(function (btn) {
      var qx = gsap.quickTo(btn, "x", { duration: 0.35, ease: "power3.out" });
      var qy = gsap.quickTo(btn, "y", { duration: 0.35, ease: "power3.out" });
      btn.addEventListener("mousemove", function (e) {
        var r = btn.getBoundingClientRect();
        qx((e.clientX - (r.left + r.width / 2)) * 0.22);
        qy((e.clientY - (r.top + r.height / 2)) * 0.22);
      });
      btn.addEventListener("mouseleave", function () { qx(0); qy(0); });
    });
  }

  window.addEventListener("load", function () { ScrollTrigger.refresh(); });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  }
})();
