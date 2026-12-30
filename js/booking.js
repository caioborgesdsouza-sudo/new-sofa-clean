/* ============================================================
   NEW SOFA CLEAN — Sistema de agendamento (booking.js)
   - Assistente em 3 passos: serviços → data/horário/endereço → dados
   - Estimativa com desconto combo (js/config.js)
   - CEP com preenchimento automático via ViaCEP
   - Salva no localStorage (nsc_bookings_v1) e envia resumo no WhatsApp
   Depende de: js/config.js e js/main.js (window.NSC_UI)
   ============================================================ */
(function () {
  "use strict";

  var CFG = window.NSC_CONFIG || {};
  var UI = window.NSC_UI || {};
  var STORAGE_KEY = "nsc_bookings_v1";
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Helpers básicos ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function digits(v) { return String(v == null ? "" : v).replace(/\D/g, ""); }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function moneyBR(n) {
    if (UI.money) return UI.money(n);
    return "R$ " + Number(n || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function iconSvg(id, cls) {
    if (UI.icon) return UI.icon(id, cls);
    return '<svg class="ico' + (cls ? " " + cls : "") + '" aria-hidden="true"><use href="#' + id + '"/></svg>';
  }
  function toast(msg, iconId) {
    if (UI.toast) UI.toast(msg, iconId);
    else if (window.console) console.log("[NSC]", msg);
  }
  function openModalEl(el) {
    if (UI.openModal) UI.openModal(el);
    else { el.classList.add("open"); el.setAttribute("aria-hidden", "false"); }
  }

  /* ---------- Datas ---------- */
  function todayISO() {
    var d = new Date();
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }
  function parseISO(iso) {
    var p = String(iso || "").split("-");
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }
  function dateLong(iso) {
    var s = parseISO(iso).toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long", year: "numeric" });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function dateShort(iso) {
    return parseISO(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
  }
  function slotToMin(slot) {
    var p = String(slot || "0:0").split(":");
    return Number(p[0]) * 60 + Number(p[1] || 0);
  }
  function nowMin() {
    var d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  }
  function isSunday(iso) { return parseISO(iso).getDay() === 0; }

  /* ---------- Máscaras ---------- */
  function maskCep(v) {
    var d = digits(v).slice(0, 8);
    return d.length > 5 ? d.slice(0, 5) + "-" + d.slice(5) : d;
  }
  function maskPhone(v) {
    var d = digits(v).slice(0, 11);
    if (d.length <= 2) return d.length ? "(" + d : "";
    if (d.length <= 6) return "(" + d.slice(0, 2) + ") " + d.slice(2);
    if (d.length <= 10) return "(" + d.slice(0, 2) + ") " + d.slice(2, 6) + "-" + d.slice(6);
    return "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7);
  }
  function formatCep(v) {
    var d = digits(v);
    return d.length === 8 ? d.slice(0, 5) + "-" + d.slice(5) : d;
  }

  /* ---------- Armazenamento local ---------- */
  function loadBookings() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function saveBookings(list) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      return true;
    } catch (e) { return false; }
  }

  /* ---------- Estado ---------- */
  var state = {
    step: 1,
    items: {},      // id do serviço → quantidade
    date: "",
    slot: "",
    submitting: false
  };

  var SERVICES = Array.isArray(CFG.services) ? CFG.services : [];
  function serviceById(id) {
    for (var i = 0; i < SERVICES.length; i++) if (SERVICES[i].id === id) return SERVICES[i];
    return null;
  }
  function comboRule() {
    var min = Number(CFG.comboMinItems || 2);
    var pct = Number(CFG.comboDiscount || 0);
    return { min: min, pct: pct, pctLabel: Math.round(pct * 100) + "%" };
  }
  function selectedItems() {
    return SERVICES.filter(function (s) { return (state.items[s.id] || 0) > 0; })
      .map(function (s) { return { id: s.id, name: s.name, price: Number(s.price), qty: state.items[s.id] }; });
  }
  function calcTotals(items) {
    var list = items || selectedItems();
    var units = 0, subtotal = 0;
    list.forEach(function (it) { units += it.qty; subtotal += it.qty * it.price; });
    var rule = comboRule();
    var discount = units >= rule.min ? Math.round(subtotal * rule.pct * 100) / 100 : 0;
    return { units: units, subtotal: subtotal, discount: discount, total: Math.round((subtotal - discount) * 100) / 100 };
  }

  /* ---------- Validação de horários ---------- */
  function slotTakenLocally(dateISO, slot) {
    return loadBookings().some(function (b) {
      return b && b.date === dateISO && b.slot === slot && b.status !== "cancelado";
    });
  }
  function slotUnavailable(dateISO, slot) {
    if (!dateISO || !slot) return true;
    if (isSunday(dateISO)) return true;
    if (dateISO === todayISO() && slotToMin(slot) <= nowMin() + 20) return true;
    return slotTakenLocally(dateISO, slot);
  }

  /* ---------- Mensagens de WhatsApp ---------- */
  function formatAddress(a, multiline) {
    if (!a) return "";
    var line1 = [a.street, a.number].filter(Boolean).join(", ");
    if (a.comp) line1 += " - " + a.comp;
    var line3 = [a.city, a.state].filter(Boolean).join(" - ");
    var parts = [line1, a.district, line3, a.cep ? "CEP " + a.cep : ""].filter(Boolean);
    return parts.join(multiline ? "\n" : ", ");
  }

  function waPhone() { return digits(CFG.whatsapp); }

  function bookingMessage(b, resend) {
    var L = [];
    L.push(resend ? "*Reenvio de agendamento — NEW SOFA CLEAN*" : "*NOVO AGENDAMENTO — NEW SOFA CLEAN*");
    L.push("Protocolo: " + (b.protocol || b.id));
    L.push("");
    L.push("*Serviços:*");
    (b.items || []).forEach(function (it) {
      L.push("• " + it.name + " ×" + it.qty + " — " + moneyBR(it.price * it.qty));
    });
    L.push("Subtotal: " + moneyBR(b.subtotal));
    if (b.discount > 0) {
      var rule = comboRule();
      L.push("Desconto combo (" + rule.pctLabel + "): - " + moneyBR(b.discount));
    }
    L.push("*Total estimado: " + moneyBR(b.total) + "*");
    L.push("");
    L.push("*Data:* " + dateLong(b.date) + " (" + dateShort(b.date) + ")");
    L.push("*Horário:* " + b.slot);
    L.push("");
    L.push("*Endereço:*");
    L.push(formatAddress(b.address, true));
    L.push("");
    L.push("*Cliente:*");
    L.push("Nome: " + b.customer.name);
    L.push("WhatsApp: " + b.customer.phoneDisplay);
    if (b.customer.email) L.push("E-mail: " + b.customer.email);
    if (b.customer.notes) L.push("Observações: " + b.customer.notes);
    L.push("");
    L.push(resend ? "Estou reenviando o resumo do meu agendamento. Aguardo a confirmação, obrigado(a)!" : "Aguardo a confirmação do agendamento. Obrigado(a)!");
    return L.join("\n");
  }

  function waUrlForBooking(b, resend) {
    return "https://wa.me/" + waPhone() + "?text=" + encodeURIComponent(bookingMessage(b, resend));
  }

  /* ---------- Erros de formulário ---------- */
  var ERRS = {
    bkDate: { input: "bkDate", msg: "Escolha uma data válida." },
    bkCep: { input: "bkCep", msg: "Informe um CEP válido." },
    bkStreet: { input: "bkStreet", msg: "Informe o endereço." },
    bkNumber: { input: "bkNumber", msg: "Informe o número." },
    bkDistrict: { input: "bkDistrict", msg: "Informe o bairro." },
    bkCity: { input: "bkCity", msg: "Informe a cidade." },
    bkState: { input: "bkState", msg: "Informe a UF." },
    bkName: { input: "bkName", msg: "Informe seu nome completo." },
    bkPhone: { input: "bkPhone", msg: "Informe um WhatsApp válido com DDD." },
    bkEmail: { input: "bkEmail", msg: "Informe um e-mail válido." },
    bkConsent: { input: "bkConsent", msg: "É necessário aceitar para continuar." },
    slot: { input: null, msg: "Escolha um horário para o atendimento." }
  };
  var INPUT_TO_ERR = {};
  Object.keys(ERRS).forEach(function (k) { if (ERRS[k].input) INPUT_TO_ERR[ERRS[k].input] = k; });

  function setError(key, show, msg) {
    var def = ERRS[key];
    if (!def) return;
    var errEl = $('[data-err="' + key + '"]');
    if (errEl) {
      if (show) errEl.textContent = msg || def.msg;
      errEl.classList.toggle("show", !!show);
    }
    if (def.input) {
      var input = document.getElementById(def.input);
      if (input) input.classList.toggle("invalid", !!show);
    }
  }
  function clearAllErrors() {
    Object.keys(ERRS).forEach(function (k) { setError(k, false); });
  }

  /* ============================================================
     PASSO 1 — SERVIÇOS
     ============================================================ */
  function renderPickList() {
    var wrap = $("#pickList");
    if (!wrap) return;
    wrap.innerHTML = SERVICES.map(function (s) {
      return (
        '<div class="pick-row" data-id="' + escHtml(s.id) + '">' +
          '<span class="pick-icon">' + iconSvg("i-" + (s.icon || "sparkles")) + "</span>" +
          '<div class="pick-info">' +
            "<strong>" + escHtml(s.name) + (s.tag ? ' <span style="color:var(--blue-600);font-size:.72rem;font-weight:700">• ' + escHtml(s.tag) + "</span>" : "") + "</strong>" +
            "<small>" + escHtml(s.desc) + "</small>" +
          "</div>" +
          '<span class="pick-price">' + moneyBR(s.price) + "</span>" +
          '<div class="stepper">' +
            '<button type="button" data-act="dec" aria-label="Diminuir ' + escHtml(s.name) + '">−</button>' +
            '<output aria-live="polite">' + (state.items[s.id] || 0) + "</output>" +
            '<button type="button" data-act="inc" aria-label="Aumentar ' + escHtml(s.name) + '">+</button>' +
          "</div>" +
        "</div>"
      );
    }).join("");
    syncPickList();
  }

  function syncPickList() {
    $$("#pickList .pick-row").forEach(function (row) {
      var id = row.getAttribute("data-id");
      var qty = state.items[id] || 0;
      row.classList.toggle("is-picked", qty > 0);
      var out = row.querySelector("output");
      if (out) out.textContent = qty;
    });
    updateEstimate();
  }

  function updateEstimate() {
    var t = calcTotals();
    var rule = comboRule();
    var sub = $("#estSubtotal"), disc = $("#estDiscount"), discRow = $("#estDiscountRow"), tot = $("#estTotal"), hint = $("#estHint");
    if (sub) sub.textContent = moneyBR(t.subtotal);
    if (disc) disc.textContent = "- " + moneyBR(t.discount);
    if (discRow) discRow.classList.toggle("show", t.discount > 0);
    if (tot) tot.textContent = moneyBR(t.total);
    if (hint) {
      if (t.units === 0) {
        hint.textContent = "Selecione pelo menos um item para continuar. O valor final é confirmado após avaliação, sem compromisso.";
      } else if (t.units >= rule.min) {
        hint.textContent = "Desconto combo de " + rule.pctLabel + " aplicado! Estimativa para " + t.units + (t.units === 1 ? " item" : " itens") + ". O valor final é confirmado após avaliação, sem compromisso.";
      } else if (rule.min - t.units === 1 && rule.pct > 0) {
        hint.textContent = "Dica: adicione mais 1 item e ganhe " + rule.pctLabel + " de desconto no pedido!";
      } else {
        hint.textContent = "Estimativa inicial. O valor final é confirmado após avaliação, sem compromisso.";
      }
    }
  }

  function changeQty(id, delta) {
    if (!serviceById(id)) return;
    var qty = (state.items[id] || 0) + delta;
    if (qty <= 0) delete state.items[id];
    else state.items[id] = Math.min(qty, 20);
    syncPickList();
  }

  /* ============================================================
     NAVEGAÇÃO ENTRE PASSOS
     ============================================================ */
  function scrollCardIntoView() {
    var card = $("#wizardCard");
    if (!card) return;
    var r = card.getBoundingClientRect();
    if (r.top < 70 || r.top > window.innerHeight * 0.55) {
      card.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    }
  }

  function setStepsVisual(step, allDone) {
    $$(".wstep").forEach(function (s) {
      var i = Number(s.getAttribute("data-step-ind"));
      s.classList.toggle("active", !allDone && i === step);
      s.classList.toggle("done", allDone || i < step);
    });
    var bar = $("#wizardBar");
    if (bar) bar.style.width = (allDone ? 100 : (step / 3) * 100) + "%";
  }

  function goStep(n, skipScroll) {
    state.step = n;
    $$(".wizard-panel").forEach(function (p) {
      p.classList.toggle("active", Number(p.getAttribute("data-step")) === n);
    });
    setStepsVisual(n, false);
    if (n === 2) renderSlots();
    if (n === 3) renderReview();
    if (!skipScroll) scrollCardIntoView();
  }

  function next1() {
    if (calcTotals().units === 0) {
      toast("Escolha pelo menos um serviço para continuar.", "i-info");
      var list = $("#pickList");
      if (list) {
        list.style.transition = "box-shadow .3s";
        list.style.boxShadow = "0 0 0 3px rgba(229,72,77,.35)";
        setTimeout(function () { list.style.boxShadow = "none"; }, 900);
      }
      return;
    }
    goStep(2);
  }

  /* ============================================================
     PASSO 2 — DATA, HORÁRIO E ENDEREÇO
     ============================================================ */
  function renderSlots() {
    var grid = $("#slotGrid"), hint = $("#slotsHint"), empty = $("#slotsEmpty");
    if (!grid) return;
    var slots = Array.isArray(CFG.timeSlots) ? CFG.timeSlots : [];
    grid.innerHTML = "";
    var openMsg = "";

    if (!state.date) {
      grid.style.display = "none";
      empty.textContent = "Escolha uma data para ver os horários disponíveis.";
      empty.classList.add("show");
      hint.textContent = "Escolha uma data primeiro";
      return;
    }
    if (isSunday(state.date)) {
      grid.style.display = "none";
      empty.textContent = "Não atendemos aos domingos. Escolha outra data, por favor.";
      empty.classList.add("show");
      hint.textContent = "Fechado aos domingos";
      state.slot = "";
      return;
    }
    if (state.date < todayISO()) {
      grid.style.display = "none";
      empty.textContent = "Essa data já passou. Escolha uma data a partir de hoje.";
      empty.classList.add("show");
      hint.textContent = "Data inválida";
      state.slot = "";
      return;
    }

    var anyDisabled = false, anyEnabled = false;
    var html = slots.map(function (slot) {
      var unavailable = slotUnavailable(state.date, slot);
      var isPast = state.date === todayISO() && slotToMin(slot) <= nowMin() + 20;
      var taken = slotTakenLocally(state.date, slot);
      var title = unavailable ? (taken ? "Horário já reservado" : (isPast ? "Horário já passou" : "Indisponível")) : "";
      if (unavailable) anyDisabled = true; else anyEnabled = true;
      if (unavailable && state.slot === slot) state.slot = "";
      var selected = !unavailable && state.slot === slot;
      return (
        '<button type="button" class="slot-chip' + (selected ? " selected" : "") + '" data-slot="' + escHtml(slot) + '"' +
        (unavailable ? " disabled" : "") + ' title="' + escHtml(title) + '" aria-pressed="' + (selected ? "true" : "false") + '">' +
        escHtml(slot) + "</button>"
      );
    }).join("");

    grid.style.display = slots.length ? "flex" : "none";
    grid.innerHTML = html;

    if (!anyEnabled) {
      empty.textContent = "Todos os horários deste dia já estão reservados ou indisponíveis. Escolha outra data.";
      empty.classList.add("show");
      hint.textContent = "Sem horários livres neste dia";
    } else {
      empty.classList.remove("show");
      hint.textContent = anyDisabled ? "Horários riscados já estão indisponíveis" : "Horários disponíveis para o dia escolhido";
    }
  }

  var lastCepLookup = "";
  function lookupCep(cepDigits) {
    var wrap = $("#cepWrap");
    if (!/^\d{8}$/.test(cepDigits)) return;
    if (lastCepLookup === cepDigits) return;
    lastCepLookup = cepDigits;
    if (wrap) wrap.classList.add("loading");
    fetch("https://viacep.com.br/ws/" + cepDigits + "/json/")
      .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
      .then(function (data) {
        if (wrap) wrap.classList.remove("loading");
        if (data && data.erro) {
          lastCepLookup = "";
          setError("bkCep", true, "CEP não encontrado — preencha o endereço manualmente.");
          return;
        }
        var street = $("#bkStreet"), district = $("#bkDistrict"), city = $("#bkCity"), uf = $("#bkState");
        if (street && data.logradouro) street.value = data.logradouro;
        if (district && data.bairro) district.value = data.bairro;
        if (city && data.localidade) city.value = data.localidade;
        if (uf && data.uf) uf.value = String(data.uf).toUpperCase();
        setError("bkCep", false);
        ["bkStreet", "bkDistrict", "bkCity", "bkState"].forEach(function (k) { setError(k, false); });
        toast("Endereço preenchido automaticamente pelo CEP.", "i-pin");
      })
      .catch(function () {
        if (wrap) wrap.classList.remove("loading");
        lastCepLookup = "";
        toast("Não foi possível consultar o CEP agora. Preencha o endereço manualmente.", "i-info");
      });
  }

  var stateAbbr = { AC: "Acre", AL: "Alagoas", AP: "Amapá", AM: "Amazonas", BA: "Bahia", CE: "Ceará", DF: "Distrito Federal", ES: "Espírito Santo", GO: "Goiás", MA: "Maranhão", MT: "Mato Grosso", MS: "Mato Grosso do Sul", MG: "Minas Gerais", PA: "Pará", PB: "Paraíba", PR: "Paraná", PE: "Pernambuco", PI: "Piauí", RJ: "Rio de Janeiro", RN: "Rio Grande do Norte", RS: "Rio Grande do Sul", RO: "Rondônia", RR: "Roraima", SC: "Santa Catarina", SP: "São Paulo", SE: "Sergipe", TO: "Tocantins" };

  function readAddressForm() {
    var uf = ($("#bkState").value || "").trim().toUpperCase();
    return {
      cep: formatCep($("#bkCep").value),
      street: ($("#bkStreet").value || "").trim(),
      number: ($("#bkNumber").value || "").trim(),
      comp: ($("#bkComp").value || "").trim(),
      district: ($("#bkDistrict").value || "").trim(),
      city: ($("#bkCity").value || "").trim(),
      state: uf
    };
  }

  function next2() {
    clearAllErrors();
    var ok = true, firstFocus = null;
    function fail(key, msg) {
      setError(key, true, msg);
      ok = false;
      if (!firstFocus) firstFocus = ERRS[key].input ? document.getElementById(ERRS[key].input) : null;
    }

    // Data
    var dateVal = $("#bkDate").value;
    state.date = dateVal || "";
    if (!dateVal) fail("bkDate");
    else if (dateVal < todayISO()) fail("bkDate", "Escolha uma data a partir de hoje.");
    else if (isSunday(dateVal)) fail("bkDate", "Não atendemos aos domingos. Escolha outra data.");

    // Horário
    if (!state.slot) {
      fail("slot");
    } else if (slotUnavailable(state.date, state.slot)) {
      fail("slot", "Esse horário não está mais disponível. Escolha outro.");
    }

    // CEP e endereço
    var addr = readAddressForm();
    if (digits(addr.cep).length !== 8) fail("bkCep");
    if (!addr.street) fail("bkStreet");
    if (!addr.number) fail("bkNumber");
    if (!addr.district) fail("bkDistrict");
    if (!addr.city) fail("bkCity");
    if (!/^[A-Z]{2}$/.test(addr.state) || !stateAbbr[addr.state]) fail("bkState", "Informe uma UF válida (ex.: RJ).");

    if (!ok) {
      renderSlots(); // mantém os chips coerentes com a data atual
      toast("Confira os campos destacados para continuar.", "i-info");
      if (firstFocus) { try { firstFocus.focus(); } catch (e) { /* ignore */ } }
      else { var chip = $("#slotGrid .slot-chip:not(:disabled)"); if (chip) chip.focus(); }
      return;
    }
    goStep(3);
  }

  /* ============================================================
     PASSO 3 — REVISÃO, DADOS E ENVIO
     ============================================================ */
  function renderReview() {
    var box = $("#reviewBox");
    if (!box) return;
    var t = calcTotals();
    var rule = comboRule();
    var rows = selectedItems().map(function (it) {
      return "<li><span>" + escHtml(it.name) + " × " + it.qty + "</span><span>" + moneyBR(it.price * it.qty) + "</span></li>";
    }).join("");
    if (t.discount > 0) {
      rows += '<li style="color:var(--green-dark);font-weight:600"><span>Desconto combo (' + rule.pctLabel + ')</span><span>- ' + moneyBR(t.discount) + "</span></li>";
    }
    var addr = readAddressForm();
    box.innerHTML =
      "<h4>Resumo do pedido</h4>" +
      '<ul class="review-list">' + rows + "</ul>" +
      '<div class="review-meta">' +
        "<div><strong>Total estimado:</strong> " + moneyBR(t.total) + "</div>" +
        "<div><strong>Data:</strong> " + escHtml(dateLong(state.date)) + " às " + escHtml(state.slot) + "</div>" +
        "<div><strong>Endereço:</strong> " + escHtml(formatAddress(addr, false)) + "</div>" +
      "</div>";
  }

  function makeProtocol(now, existing) {
    var base = "NSC-" + now.getFullYear() + pad2(now.getMonth() + 1) + pad2(now.getDate()) + "-";
    var code, tries = 0;
    do {
      code = base + String(Math.floor(1000 + Math.random() * 9000));
      tries++;
    } while (tries < 30 && existing.some(function (b) { return b && (b.id === code || b.protocol === code); }));
    return code;
  }

  function validateStep3() {
    clearAllErrors();
    var ok = true, firstFocus = null;
    function fail(key, msg) {
      setError(key, true, msg);
      ok = false;
      if (!firstFocus) firstFocus = document.getElementById(ERRS[key].input);
    }
    var name = ($("#bkName").value || "").trim().replace(/\s+/g, " ");
    if (name.split(" ").length < 2 || name.length < 5) fail("bkName");

    var phoneDigits = digits($("#bkPhone").value);
    var ddd = Number(phoneDigits.slice(0, 2));
    var phoneOk = (phoneDigits.length === 10 || phoneDigits.length === 11) && ddd >= 11 && ddd <= 99;
    if (!phoneOk) fail("bkPhone");

    var email = ($("#bkEmail").value || "").trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) fail("bkEmail");

    if (!$("#bkConsent").checked) fail("bkConsent");

    if (!ok) {
      toast("Confira os campos destacados para finalizar.", "i-info");
      if (firstFocus) { try { firstFocus.focus(); } catch (e) { /* ignore */ } }
      return false;
    }
    return true;
  }

  function buildBooking() {
    var existing = loadBookings();
    var now = new Date();
    var items = selectedItems().map(function (it) { return { id: it.id, name: it.name, price: it.price, qty: it.qty }; });
    var t = calcTotals(items);
    var protocol = makeProtocol(now, existing);
    var phoneDigits = digits($("#bkPhone").value);
    return {
      id: protocol,
      protocol: protocol,
      createdAt: now.toISOString(),
      status: "pendente",
      items: items,
      units: t.units,
      subtotal: t.subtotal,
      discount: t.discount,
      total: t.total,
      date: state.date,
      slot: state.slot,
      address: readAddressForm(),
      customer: {
        name: ($("#bkName").value || "").trim().replace(/\s+/g, " "),
        phone: phoneDigits,
        phoneDisplay: maskPhone(phoneDigits),
        email: ($("#bkEmail").value || "").trim(),
        notes: ($("#bkNotes").value || "").trim()
      }
    };
  }

  function showSuccess(booking, saved) {
    var form = $("#bookingForm"), box = $("#successBox");
    if (form) form.hidden = true;
    if (box) box.hidden = false;
    setStepsVisual(3, true);

    var proto = $("#successProtocol");
    if (proto) proto.textContent = "Protocolo " + booking.protocol;

    var summary = $("#successSummary");
    if (summary) {
      var itemsTxt = booking.items.map(function (it) { return it.name + " ×" + it.qty; }).join(", ");
      summary.innerHTML =
        "<li><span>Serviços</span><span>" + escHtml(itemsTxt) + "</span></li>" +
        "<li><span>Data</span><span>" + escHtml(dateLong(booking.date)) + "</span></li>" +
        "<li><span>Horário</span><span>" + escHtml(booking.slot) + "</span></li>" +
        "<li><span>Endereço</span><span>" + escHtml(formatAddress(booking.address, false)) + "</span></li>" +
        "<li><span>Total estimado</span><span>" + moneyBR(booking.total) + "</span></li>" +
        "<li><span>WhatsApp</span><span>" + escHtml(booking.customer.phoneDisplay) + "</span></li>";
    }

    var waBtn = $("#successWa");
    var url = waUrlForBooking(booking, false);
    if (waBtn) waBtn.setAttribute("href", url);

    if (!saved) toast("Não foi possível salvar neste navegador. Envie o resumo pelo WhatsApp!", "i-info");

    scrollCardIntoView();
  }

  function submitBooking() {
    if (state.submitting) return;
    if (!validateStep3()) return;
    state.submitting = true;

    var booking = buildBooking();
    var list = loadBookings();
    list.unshift(booking);
    var saved = saveBookings(list);

    // Abre o WhatsApp já com o resumo (nova aba). Se o navegador bloquear, o botão fica disponível na tela de sucesso.
    var url = waUrlForBooking(booking, false);
    var win = null;
    try { win = window.open(url, "_blank"); } catch (e) { win = null; }
    if (win) { try { win.opener = null; } catch (e) { /* ignore */ } }

    showSuccess(booking, saved);
    refreshCount();
    renderSlots();
    state.submitting = false;
  }

  function resetWizard() {
    var form = $("#bookingForm"), box = $("#successBox");
    if (form) form.hidden = false;
    if (box) box.hidden = true;
    state.items = {};
    state.slot = "";
    clearAllErrors();
    // limpa data e endereço, mantém contato para agilizar um novo pedido
    ["bkDate", "bkCep", "bkStreet", "bkNumber", "bkComp", "bkDistrict", "bkCity", "bkState", "bkNotes"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.value = "";
    });
    var consent = $("#bkConsent");
    if (consent) consent.checked = false;
    var dateEl = $("#bkDate");
    if (dateEl) state.date = dateEl.value || "";
    lastCepLookup = "";
    renderPickList();
    goStep(1);
  }

  /* ============================================================
     MEUS AGENDAMENTOS (modal)
     ============================================================ */
  var STATUS_LABEL = {
    pendente: "Aguardando confirmação",
    confirmado: "Confirmado",
    concluido: "Concluído",
    cancelado: "Cancelado"
  };

  function refreshCount() {
    var badge = $("#myBookingsCount");
    if (!badge) return;
    var active = loadBookings().filter(function (b) { return b && b.status !== "cancelado"; }).length;
    badge.textContent = active;
  }

  function renderMyBookings() {
    var wrap = $("#myBookingsList");
    if (!wrap) return;
    var list = loadBookings();
    if (!list.length) {
      wrap.innerHTML = '<div class="mb-empty">' + iconSvg("i-archive") + "Você ainda não tem agendamentos salvos neste navegador.<br>Faça seu primeiro agendamento acima!</div>";
      return;
    }
    wrap.innerHTML = list.map(function (b) {
      var status = b.status || "pendente";
      var label = STATUS_LABEL[status] || status;
      var itemsTxt = (b.items || []).map(function (it) { return escHtml(it.name) + " × " + it.qty; }).join("<br>");
      var address = formatAddress(b.address || {}, false);
      var cand = status === "pendente" || status === "confirmado";
      var removable = status === "cancelado" || status === "concluido";
      return (
        '<div class="mb-item" data-id="' + escHtml(b.id) + '">' +
          '<div class="mb-top"><strong>' + escHtml(b.protocol || b.id) + '</strong><span class="status-pill st-' + escHtml(status) + '">' + escHtml(label) + "</span></div>" +
          "<p><strong>" + escHtml(dateLong(b.date)) + "</strong> às " + escHtml(b.slot) + "</p>" +
          "<p>" + itemsTxt + "</p>" +
          "<p><strong>Total estimado:</strong> " + moneyBR(b.total) + "</p>" +
          "<p>" + escHtml(address) + "</p>" +
          '<div class="mb-actions">' +
            (status !== "cancelado" ? '<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="' + escHtml(waUrlForBooking(b, true)) + '">' + iconSvg("i-whatsapp", "ico--fill") + " Reenviar no WhatsApp</a>" : "") +
            (cand ? '<button type="button" class="btn btn-outline btn-sm" data-act="cancel" data-id="' + escHtml(b.id) + '">Cancelar</button>' : "") +
            (removable ? '<button type="button" class="btn btn-ghost btn-sm" data-act="delete" data-id="' + escHtml(b.id) + '">Excluir</button>' : "") +
          "</div>" +
        "</div>"
      );
    }).join("");
  }

  function handleBookingAction(e) {
    var btn = e.target.closest ? e.target.closest("[data-act]") : null;
    if (!btn) return;
    var act = btn.getAttribute("data-act");
    var id = btn.getAttribute("data-id");
    var list = loadBookings();
    var idx = -1;
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id) { idx = i; break; }
    if (idx < 0) return;
    var b = list[idx];

    if (act === "cancel") {
      if (!window.confirm("Cancelar o agendamento " + (b.protocol || b.id) + "?\nO horário voltará a ficar disponível.")) return;
      b.status = "cancelado";
      b.canceledAt = new Date().toISOString();
      saveBookings(list);
      renderMyBookings();
      refreshCount();
      renderSlots();
      toast("Agendamento cancelado. O horário foi liberado.", "i-check");
    } else if (act === "delete") {
      if (!window.confirm("Excluir o agendamento " + (b.protocol || b.id) + " do histórico?")) return;
      list.splice(idx, 1);
      saveBookings(list);
      renderMyBookings();
      refreshCount();
      renderSlots();
      toast("Agendamento excluído do histórico.", "i-check");
    }
  }

  /* ============================================================
     INICIALIZAÇÃO
     ============================================================ */
  function init() {
    var form = $("#bookingForm");
    if (!form) return;

    renderPickList();
    refreshCount();

    // Garante o span de erro do e-mail (opcional)
    var emailInput = $("#bkEmail");
    if (emailInput && !$('[data-err="bkEmail"]')) {
      var span = document.createElement("span");
      span.className = "field-error";
      span.setAttribute("data-err", "bkEmail");
      span.textContent = ERRS.bkEmail.msg;
      emailInput.insertAdjacentElement("afterend", span);
    }

    // Data mínima/máxima
    var dateEl = $("#bkDate");
    if (dateEl) {
      dateEl.min = todayISO();
      var max = new Date();
      max.setDate(max.getDate() + 120);
      dateEl.max = max.getFullYear() + "-" + pad2(max.getMonth() + 1) + "-" + pad2(max.getDate());
      dateEl.addEventListener("change", function () {
        state.date = dateEl.value || "";
        state.slot = "";
        setError("bkDate", false);
        setError("slot", false);
        renderSlots();
      });
    }

    // Steppers (delegação)
    var pickList = $("#pickList");
    if (pickList) {
      pickList.addEventListener("click", function (e) {
        var btn = e.target.closest ? e.target.closest("button[data-act]") : null;
        if (!btn) return;
        var row = btn.closest(".pick-row");
        if (!row) return;
        var id = row.getAttribute("data-id");
        changeQty(id, btn.getAttribute("data-act") === "inc" ? 1 : -1);
      });
    }

    // Horários (delegação)
    var slotGrid = $("#slotGrid");
    if (slotGrid) {
      slotGrid.addEventListener("click", function (e) {
        var chip = e.target.closest ? e.target.closest(".slot-chip") : null;
        if (!chip || chip.disabled) return;
        state.slot = chip.getAttribute("data-slot");
        $$(".slot-chip", slotGrid).forEach(function (c) {
          var sel = c === chip;
          c.classList.toggle("selected", sel);
          c.setAttribute("aria-pressed", sel ? "true" : "false");
        });
        setError("slot", false);
      });
    }

    // CEP
    var cepInput = $("#bkCep");
    if (cepInput) {
      cepInput.addEventListener("input", function () {
        cepInput.value = maskCep(cepInput.value);
        var d = digits(cepInput.value);
        if (d.length < 8) lastCepLookup = "";
        if (d.length === 8) lookupCep(d);
      });
      cepInput.addEventListener("blur", function () {
        var d = digits(cepInput.value);
        if (d.length === 8) lookupCep(d);
      });
    }

    // WhatsApp
    var phoneInput = $("#bkPhone");
    if (phoneInput) {
      phoneInput.addEventListener("input", function () { phoneInput.value = maskPhone(phoneInput.value); });
    }

    // UF
    var ufInput = $("#bkState");
    if (ufInput) {
      ufInput.addEventListener("input", function () {
        ufInput.value = ufInput.value.replace(/[^a-zA-Z]/g, "").toUpperCase().slice(0, 2);
      });
    }

    // Limpa erros ao digitar / marcar
    form.addEventListener("input", function (e) {
      var t = e.target;
      if (t && t.id && INPUT_TO_ERR[t.id]) setError(INPUT_TO_ERR[t.id], false);
    });
    form.addEventListener("change", function (e) {
      var t = e.target;
      if (t && t.id && INPUT_TO_ERR[t.id]) setError(INPUT_TO_ERR[t.id], false);
    });

    // Botões
    var n1 = $("#next1"), b2 = $("#back2"), n2 = $("#next2"), b3 = $("#back3");
    if (n1) n1.addEventListener("click", next1);
    if (b2) b2.addEventListener("click", function () { goStep(1); });
    if (n2) n2.addEventListener("click", next2);
    if (b3) b3.addEventListener("click", function () { goStep(2); });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var successBox = $("#successBox");
      if (successBox && !successBox.hidden) return;
      if (state.step === 1) next1();
      else if (state.step === 2) next2();
      else submitBooking();
    });

    // Novo agendamento
    var newBtn = $("#newBookingBtn");
    if (newBtn) {
      newBtn.addEventListener("click", function () {
        resetWizard();
        toast("Pronto! Monte um novo agendamento.", "i-sparkles");
      });
    }

    // Meus agendamentos
    var openBtn = $("#openBookingsBtn");
    if (openBtn) {
      openBtn.addEventListener("click", function () {
        renderMyBookings();
        openModalEl($("#bookingsModal"));
      });
    }
    var listWrap = $("#myBookingsList");
    if (listWrap) listWrap.addEventListener("click", handleBookingAction);

    // Atalho: "Agendar" nos cards de serviço adiciona o item ao pedido
    document.addEventListener("click", function (e) {
      var trigger = e.target.closest ? e.target.closest("[data-pick-service]") : null;
      if (!trigger) return;
      var id = trigger.getAttribute("data-pick-service");
      var svc = serviceById(id);
      if (!svc) return;
      e.preventDefault();
      var successBox = $("#successBox");
      if (successBox && !successBox.hidden) resetWizard();
      if (state.step !== 1) goStep(1, true);
      changeQty(id, 1);
      toast(svc.name + " adicionado ao agendamento.", "i-sparkles");
      scrollCardIntoView();
    });

    // Mantém a contagem sincronizada se o admin alterar algo em outra aba
    window.addEventListener("storage", function (e) {
      if (e.key === STORAGE_KEY) {
        refreshCount();
        if ($("#bookingsModal") && $("#bookingsModal").classList.contains("open")) renderMyBookings();
        if (state.step === 2) renderSlots();
      }
    });

    if (dateEl) state.date = dateEl.value || "";
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  /* API pública (útil para testes e integrações) */
  window.NSCBooking = {
    getState: function () { return JSON.parse(JSON.stringify(state)); },
    addService: function (id) { changeQty(id, 1); },
    loadBookings: loadBookings,
    storageKey: STORAGE_KEY
  };
})();
