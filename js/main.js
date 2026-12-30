/* ============================================================
   NEW SOFA CLEAN — Interações do site (main.js)
   Depende de: js/config.js (window.NSC_CONFIG)
   ============================================================ */
(function () {
  "use strict";

  var CFG = window.NSC_CONFIG || {};
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Utilidades ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function money(n) {
    return "R$ " + Number(n || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function icon(id, cls) {
    return '<svg class="ico' + (cls ? " " + cls : "") + '" aria-hidden="true"><use href="#' + id + '"/></svg>';
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function waLink(text) {
    var phone = String(CFG.whatsapp || "").replace(/\D/g, "");
    var msg = text || "Olá! Vim pelo site da NEW SOFA CLEAN e gostaria de tirar uma dúvida sobre lavagem de estofados.";
    return "https://wa.me/" + phone + "?text=" + encodeURIComponent(msg);
  }

  /* ---------- Toasts ---------- */
  function toast(message, iconId) {
    var wrap = $("#toastWrap");
    if (!wrap) return;
    var el = document.createElement("div");
    el.className = "toast";
    el.setAttribute("role", "status");
    el.innerHTML = icon(iconId || "i-check") + "<span>" + esc(message) + "</span>";
    wrap.appendChild(el);
    setTimeout(function () {
      el.classList.add("out");
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 350);
    }, 3600);
  }

  /* ---------- Modais ---------- */
  var lastFocus = null;
  function openModal(modal) {
    if (!modal) return;
    lastFocus = document.activeElement;
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("no-scroll");
    var focusable = modal.querySelector("[data-close-modal], button, a, input");
    if (focusable) setTimeout(function () { try { focusable.focus({ preventScroll: true }); } catch (e) { focusable.focus(); } }, 60);
  }
  function closeModal(modal) {
    if (!modal) return;
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
    if (!$(".modal.open")) document.body.classList.remove("no-scroll");
    if (lastFocus && typeof lastFocus.focus === "function") {
      try { lastFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    }
  }

  document.addEventListener("click", function (e) {
    var closer = e.target.closest ? e.target.closest("[data-close-modal]") : null;
    if (closer) {
      closeModal(closer.closest(".modal"));
      return;
    }
    if (e.target.classList && e.target.classList.contains("modal")) closeModal(e.target);
  });

  /* ---------- Config → DOM ---------- */
  function applyConfig() {
    $$("[data-cfg]").forEach(function (el) {
      var key = el.getAttribute("data-cfg");
      if (CFG[key] != null && CFG[key] !== "") el.textContent = CFG[key];
    });
    $$("[data-wa-link]").forEach(function (a) { a.setAttribute("href", waLink()); });
    $$("[data-cfg-mail]").forEach(function (a) {
      if (CFG.email) a.setAttribute("href", "mailto:" + CFG.email);
    });
    $$("[data-instagram-link]").forEach(function (a) {
      var handle = String(CFG.instagram || "").replace(/^@/, "");
      if (handle) a.setAttribute("href", "https://www.instagram.com/" + handle);
    });
    var year = $("#year");
    if (year) year.textContent = new Date().getFullYear();
  }

  /* ---------- Header ---------- */
  function initHeader() {
    var header = $("#siteHeader");
    if (!header) return;
    function onScroll() {
      header.classList.toggle("is-scrolled", window.scrollY > 24);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------- Menu mobile ---------- */
  function initMobileNav() {
    var toggle = $("#navToggle");
    var nav = $("#mobileNav");
    if (!toggle || !nav) return;
    function setOpen(open) {
      nav.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
      document.body.classList.toggle("no-scroll", open);
    }
    toggle.addEventListener("click", function () {
      setOpen(!nav.classList.contains("is-open"));
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) setOpen(false);
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 960 && nav.classList.contains("is-open")) setOpen(false);
    });
    window.NSC_closeMobileNav = function () { setOpen(false); };
  }

  /* ---------- Serviços (cards + footer) ---------- */
  function renderServices() {
    var grid = $("#servicesGrid");
    var services = CFG.services || [];
    if (grid) {
      var html = "";
      services.forEach(function (s, i) {
        var parts = Number(s.price || 0).toFixed(2).split(".");
        var tag = s.tag ? '<span class="tag">' + icon("i-star", "ico--fill") + " " + esc(s.tag) + "</span>" : "";
        html +=
          '<article class="service-card" data-reveal style="--d:' + Math.min(i * 70, 420) + 'ms">' +
            '<div class="service-top">' +
              '<span class="service-icon">' + icon("i-" + (s.icon || "sparkles")) + "</span>" +
              tag +
            "</div>" +
            "<h3>" + esc(s.name) + "</h3>" +
            "<p>" + esc(s.desc) + "</p>" +
            '<div class="service-foot">' +
              '<div class="price"><small>A partir de</small><strong>R$ ' + esc(parts[0]) + "<span>," + parts[1] + "</span></strong></div>" +
              '<a class="service-cta" href="#agendar" data-pick-service="' + esc(s.id) + '" aria-label="Agendar ' + esc(s.name) + '">Agendar ' + icon("i-arrow-right") + "</a>" +
            "</div>" +
          "</article>";
      });
      grid.innerHTML = html;
    }

    var footerList = $("#footerServices");
    if (footerList) {
      footerList.innerHTML = services.map(function (s) {
        return '<a href="#servicos">' + esc(s.name) + "</a>";
      }).join("");
    }
  }

  /* ---------- Comparador antes/depois ---------- */
  function initCompare() {
    $$(".ba[data-ba]").forEach(function (ba) {
      var range = ba.querySelector(".ba-range");
      if (!range) return;
      function update() {
        ba.style.setProperty("--pos", range.value + "%");
        range.setAttribute("aria-valuetext", Math.round(range.value) + "% do antes visível");
      }
      range.addEventListener("input", update);
      update();
    });
  }

  /* ---------- Reveal on scroll ---------- */
  function initReveal() {
    var items = $$("[data-reveal]");
    if (reduceMotion || !("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -36px 0px" });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Contadores animados ---------- */
  function initCounters() {
    var items = $$("[data-counter]");
    if (!items.length) return;
    function format(el, value) {
      var dec = parseInt(el.getAttribute("data-decimals") || "0", 10);
      var suffix = el.getAttribute("data-suffix") || "";
      var txt = value.toLocaleString("pt-BR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
      return txt + suffix;
    }
    function run(el) {
      var target = parseFloat(el.getAttribute("data-target") || "0");
      if (reduceMotion) { el.textContent = format(el, target); return; }
      var start = null, dur = 1500;
      function frame(ts) {
        if (start === null) start = ts;
        var p = Math.min((ts - start) / dur, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = format(el, target * eased);
        if (p < 1) requestAnimationFrame(frame);
        else el.textContent = format(el, target);
      }
      requestAnimationFrame(frame);
    }
    if (!("IntersectionObserver" in window)) { items.forEach(run); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          run(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------- FAQ ---------- */
  function initFaq() {
    $$(".faq-item").forEach(function (item) {
      var btn = item.querySelector(".faq-q");
      if (!btn) return;
      btn.addEventListener("click", function () {
        var isOpen = item.classList.contains("open");
        // fecha os demais para manter o acordeão limpo
        $$(".faq-item.open").forEach(function (other) {
          if (other !== item) {
            other.classList.remove("open");
            var ob = other.querySelector(".faq-q");
            if (ob) ob.setAttribute("aria-expanded", "false");
          }
        });
        item.classList.toggle("open", !isOpen);
        btn.setAttribute("aria-expanded", !isOpen ? "true" : "false");
      });
    });
  }

  /* ---------- Especialidades (abas acessíveis) ---------- */
  function initSpecs() {
    var root = $("#especialidades");
    if (!root) return;
    var tabs = $$(".spec-tab", root);
    var panels = $$(".spec-panel", root);
    var stage = $(".spec-stage", root);
    if (!tabs.length || !panels.length) return;

    var current = tabs.filter(function (t) { return t.classList.contains("active"); })[0] || tabs[0];
    var heightTimer = null;

    function panelFor(key) {
      return panels.filter(function (p) { return p.getAttribute("data-spec-panel") === key; })[0];
    }

    function activate(tab, focus) {
      var next = panelFor(tab.getAttribute("data-spec"));
      if (!next) return;
      var changed = tab !== current;

      tabs.forEach(function (t) {
        var on = t === tab;
        t.classList.toggle("active", on);
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.setAttribute("tabindex", on ? "0" : "-1");
      });

      if (stage && changed && !reduceMotion) {
        if (heightTimer) { clearTimeout(heightTimer); heightTimer = null; }
        stage.style.height = stage.offsetHeight + "px";
        panels.forEach(function (p) { p.classList.toggle("active", p === next); });
        var target = next.offsetHeight;
        requestAnimationFrame(function () {
          stage.style.height = target + "px";
        });
        heightTimer = setTimeout(function () {
          stage.style.height = "";
          heightTimer = null;
        }, 460);
      } else {
        panels.forEach(function (p) { p.classList.toggle("active", p === next); });
      }

      current = tab;
      if (focus) {
        try { tab.focus({ preventScroll: true }); } catch (e) { tab.focus(); }
      }
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () { activate(tab, false); });
      tab.addEventListener("keydown", function (e) {
        var next = null;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") next = tabs[(i + 1) % tabs.length];
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (e.key === "Home") next = tabs[0];
        else if (e.key === "End") next = tabs[tabs.length - 1];
        if (next) {
          e.preventDefault();
          activate(next, true);
        }
      });
    });
  }

  /* ---------- Galeria de registros + lightbox ---------- */
  function initGallery() {
    var grid = $("#recordsGrid");
    var lightbox = $("#lightbox");
    var imgEl = $("#lightboxImg");
    var capEl = $("#lightboxCaption");
    if (!grid || !lightbox || !imgEl || !capEl) return;

    var tabs = $$(".gallery-tab");
    var current = [];
    var index = 0;

    function visibleRecords() {
      return $$(".record", grid).filter(function (r) { return !r.classList.contains("hide"); });
    }

    function show(i, animate) {
      current = visibleRecords();
      if (!current.length) return;
      index = (i + current.length) % current.length;
      var rec = current[index];
      imgEl.style.opacity = animate ? "0.2" : "1";
      imgEl.src = rec.getAttribute("data-full") || (rec.querySelector("img") || {}).src || "";
      var inner = rec.querySelector("img");
      imgEl.alt = inner ? inner.alt : "";
      capEl.textContent = (rec.getAttribute("data-caption") || "") + "  •  " + (index + 1) + " de " + current.length;
      setTimeout(function () { imgEl.style.opacity = "1"; }, 40);
    }

    grid.addEventListener("click", function (e) {
      var rec = e.target.closest(".record");
      if (!rec) return;
      current = visibleRecords();
      var i = current.indexOf(rec);
      openModal(lightbox);
      show(i < 0 ? 0 : i, false);
    });

    var prev = $("#lightboxPrev"), next = $("#lightboxNext");
    if (prev) prev.addEventListener("click", function () { show(index - 1, true); });
    if (next) next.addEventListener("click", function () { show(index + 1, true); });

    document.addEventListener("keydown", function (e) {
      if (!lightbox.classList.contains("open")) return;
      if (e.key === "ArrowLeft") show(index - 1, true);
      if (e.key === "ArrowRight") show(index + 1, true);
      if (e.key === "Escape") closeModal(lightbox);
    });

    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        var filter = tab.getAttribute("data-filter");
        tabs.forEach(function (t) {
          var active = t === tab;
          t.classList.toggle("active", active);
          t.setAttribute("aria-selected", active ? "true" : "false");
        });
        $$(".record", grid).forEach(function (rec) {
          var showIt = filter === "todos" || rec.getAttribute("data-cat") === filter;
          rec.classList.toggle("hide", !showIt);
        });
      });
    });
  }

  /* ---------- Vídeos: pausa os outros ao dar play ---------- */
  function initVideos() {
    var vids = $$(".video-card video");
    vids.forEach(function (v) {
      v.addEventListener("play", function () {
        vids.forEach(function (other) { if (other !== v && !other.paused) other.pause(); });
      });
    });
  }

  /* ---------- API pública para o booking.js / admin ---------- */
  window.NSC_UI = {
    money: money,
    esc: esc,
    icon: icon,
    waLink: waLink,
    toast: toast,
    openModal: openModal,
    closeModal: closeModal
  };

  /* ---------- Init ---------- */
  function init() {
    applyConfig();
    renderServices();
    initHeader();
    initMobileNav();
    initCompare();
    initReveal();
    initCounters();
    initFaq();
    initSpecs();
    initGallery();
    initVideos();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
