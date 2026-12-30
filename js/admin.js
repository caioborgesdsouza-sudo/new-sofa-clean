/* ============================================================
   NEW SOFA CLEAN — Painel administrativo local (admin.js)
   Lê os agendamentos salvos em localStorage (nsc_bookings_v1)
   ============================================================ */
(function () {
  "use strict";

  var CFG = window.NSC_CONFIG || {};
  var STORAGE_KEY = "nsc_bookings_v1";
  var STATUS = ["pendente", "confirmado", "concluido", "cancelado"];
  var STATUS_LABEL = { pendente: "Pendente", confirmado: "Confirmado", concluido: "Concluído", cancelado: "Cancelado" };
  var FILTER_LABEL = { todos: "Todos", pendente: "Pendentes", confirmado: "Confirmados", concluido: "Concluídos", cancelado: "Cancelados" };

  var view = { filter: "todos", query: "" };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function digits(s) { return String(s == null ? "" : s).replace(/\D/g, ""); }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function money(n) {
    return "R$ " + Number(n || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function moneyPlain(n) { return Number(n || 0).toFixed(2).replace(".", ","); }

  function parseISO(iso) {
    var p = String(iso || "").split("-");
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }
  function dateShort(iso) {
    var d = parseISO(iso);
    if (isNaN(d.getTime())) return iso || "";
    return pad2(d.getDate()) + "/" + pad2(d.getMonth() + 1) + "/" + d.getFullYear();
  }
  function weekdayLong(iso) {
    return parseISO(iso).toLocaleDateString("pt-BR", { weekday: "long" });
  }
  function dateTimeShort(isoTs) {
    var d = new Date(isoTs);
    if (isNaN(d.getTime())) return "";
    return pad2(d.getDate()) + "/" + pad2(d.getMonth() + 1) + "/" + d.getFullYear() + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }

  function toast(msg, iconId) {
    var wrap = $("#toastWrap");
    if (!wrap) return;
    var el = document.createElement("div");
    el.className = "toast";
    el.setAttribute("role", "status");
    el.innerHTML = '<svg class="ico" aria-hidden="true"><use href="#' + (iconId || "i-check") + '"/></svg><span>' + esc(msg) + "</span>";
    wrap.appendChild(el);
    setTimeout(function () {
      el.classList.add("out");
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 350);
    }, 3600);
  }

  /* ---------- Armazenamento ---------- */
  function loadBookings() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr.filter(Boolean) : [];
    } catch (e) { return []; }
  }
  function saveBookings(list) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      return true;
    } catch (e) { return false; }
  }
  function sorted(list) {
    return list.slice().sort(function (a, b) {
      return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
    });
  }

  /* ---------- Helpers de conteúdo ---------- */
  function itemsText(b) {
    return (b.items || []).map(function (it) { return it.name + " × " + it.qty; }).join(" | ");
  }
  function itemsHtml(b) {
    return (b.items || []).map(function (it) {
      return esc(it.name) + " <strong>× " + esc(it.qty) + "</strong>";
    }).join("<br>");
  }
  function addressLines(a) {
    if (!a) return [];
    var line1 = [a.street, a.number].filter(Boolean).join(", ");
    if (a.comp) line1 += " - " + a.comp;
    var line2 = [a.district, [a.city, a.state].filter(Boolean).join(" - ")].filter(Boolean).join(", ");
    var lines = [line1, line2];
    if (a.cep) lines.push("CEP " + a.cep);
    return lines.filter(Boolean);
  }
  function addressHtml(a) {
    return addressLines(a).map(esc).join("<br>");
  }

  function clientWaUrl(b) {
    var c = b.customer || {};
    var phone = digits(c.phone);
    if (phone.length !== 10 && phone.length !== 11) return "";
    var msg =
      "Olá, " + (c.name ? c.name.split(" ")[0] : "") + "! Aqui é da " + (CFG.brand || "NEW SOFA CLEAN") + ".\n" +
      "Estamos entrando em contato sobre o seu agendamento " + (b.protocol || b.id) + " para " + dateShort(b.date) + " às " + b.slot + ".\n" +
      "Serviços: " + itemsText(b) + "\n" +
      "Total estimado: " + money(b.total) + "\n\n" +
      "Podemos confirmar o atendimento?";
    return "https://wa.me/55" + phone + "?text=" + encodeURIComponent(msg);
  }

  /* ---------- Filtro ---------- */
  function normalize(s) {
    return String(s == null ? "" : s)
      .normalize ? String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase() : String(s).toLowerCase();
  }
  function matchesQuery(b, q) {
    if (!q) return true;
    var c = b.customer || {}, a = b.address || {};
    var hay = normalize([
      b.protocol, b.id, c.name, c.email, c.phone, c.phoneDisplay, c.notes,
      a.street, a.district, a.city, a.state, a.cep, b.date, b.slot, itemsText(b)
    ].join(" "));
    var hayDigits = digits(hay);
    var terms = normalize(q).split(/\s+/).filter(Boolean);
    return terms.every(function (t) {
      if (/^[\d\s().-]+$/.test(t)) return hayDigits.indexOf(digits(t)) !== -1;
      return hay.indexOf(t) !== -1;
    });
  }
  function filtered(list) {
    return list.filter(function (b) {
      var statusOk = view.filter === "todos" || (b.status || "pendente") === view.filter;
      return statusOk && matchesQuery(b, view.query);
    });
  }

  /* ---------- Estatísticas ---------- */
  function renderStats(list) {
    var total = list.length;
    var pending = list.filter(function (b) { return (b.status || "pendente") === "pendente"; }).length;
    var done = list.filter(function (b) { return b.status === "concluido"; }).length;
    var value = list.reduce(function (sum, b) { return b.status === "cancelado" ? sum : sum + Number(b.total || 0); }, 0);
    var elT = $("#statTotal"), elP = $("#statPending"), elD = $("#statDone"), elV = $("#statValue");
    if (elT) elT.textContent = total;
    if (elP) elP.textContent = pending;
    if (elD) elD.textContent = done;
    if (elV) elV.textContent = money(value);
  }

  function renderFilterCounts(list) {
    var counts = { todos: list.length, pendente: 0, confirmado: 0, concluido: 0, cancelado: 0 };
    list.forEach(function (b) {
      var st = STATUS.indexOf(b.status) !== -1 ? b.status : "pendente";
      counts[st]++;
    });
    $$(".admin-filter").forEach(function (btn) {
      var f = btn.getAttribute("data-filter");
      var base = FILTER_LABEL[f] || "Todos";
      btn.textContent = base + " (" + (counts[f] || 0) + ")";
      btn.classList.toggle("active", f === view.filter);
    });
  }

  /* ---------- Tabela ---------- */
  function renderTable(all) {
    var tbody = $("#adminTbody");
    var empty = $("#adminEmpty");
    var emptyText = $("#adminEmptyText");
    var table = $("#adminTable");
    if (!tbody) return;

    var rows = filtered(sorted(all));
    tbody.innerHTML = rows.map(function (b) {
      var c = b.customer || {};
      var st = STATUS.indexOf(b.status) !== -1 ? b.status : "pendente";
      var options = STATUS.map(function (s) {
        return '<option value="' + s + '"' + (s === st ? " selected" : "") + ">" + STATUS_LABEL[s] + "</option>";
      }).join("");
      var wa = clientWaUrl(b);
      var discountLine = b.discount > 0 ? '<div class="muted">Desconto: - ' + money(b.discount) + "</div>" : "";
      return (
        "<tr>" +
          "<td><strong>" + esc(b.protocol || b.id) + '</strong><div class="muted">' + esc(dateTimeShort(b.createdAt)) + "</div></td>" +
          "<td><strong>" + esc(c.name || "—") + "</strong>" +
            '<div class="muted">' + esc(c.phoneDisplay || c.phone || "") + "</div>" +
            (c.email ? '<div class="muted">' + esc(c.email) + "</div>" : "") +
            (c.notes ? '<div class="cell-wrap muted" style="margin-top:4px"><em>Obs.: ' + esc(c.notes) + "</em></div>" : "") +
          "</td>" +
          '<td><div class="cell-wrap">' + itemsHtml(b) + "</div></td>" +
          "<td><strong>" + esc(dateShort(b.date)) + "</strong> às " + esc(b.slot) + '<div class="muted" style="text-transform:capitalize">' + esc(weekdayLong(b.date)) + "</div></td>" +
          '<td><div class="cell-wrap">' + addressHtml(b.address) + "</div></td>" +
          "<td><strong>" + money(b.total) + "</strong>" + discountLine + "</td>" +
          "<td>" +
            '<select class="status-select st-' + st + '" data-id="' + esc(b.id) + '" aria-label="Status do agendamento ' + esc(b.protocol || b.id) + '">' + options + "</select>" +
          "</td>" +
          '<td><div class="admin-row-actions">' +
            (wa ? '<a class="admin-icon-btn admin-icon-btn--wa" href="' + esc(wa) + '" target="_blank" rel="noopener" title="Chamar cliente no WhatsApp" aria-label="Chamar ' + esc(c.name || "cliente") + ' no WhatsApp"><svg class="ico ico--fill"><use href="#i-whatsapp"/></svg></a>' : "") +
            '<button type="button" class="admin-icon-btn admin-icon-btn--danger" data-del="' + esc(b.id) + '" title="Excluir agendamento" aria-label="Excluir agendamento ' + esc(b.protocol || b.id) + '"><svg class="ico"><use href="#i-trash"/></svg></button>' +
          "</div></td>" +
        "</tr>"
      );
    }).join("");

    var hasRows = rows.length > 0;
    if (table) table.style.display = hasRows ? "table" : "none";
    if (empty) empty.hidden = hasRows;
    if (emptyText && !hasRows) {
      emptyText.textContent = all.length === 0
        ? "Ainda não há agendamentos salvos neste navegador. Faça um agendamento de teste pelo site para ver o painel funcionando."
        : "Nenhum agendamento encontrado com os filtros ou a busca atuais.";
      var cta = empty.querySelector("a.btn");
      if (cta) cta.style.display = all.length === 0 ? "inline-flex" : "none";
    }
  }

  function renderAll() {
    var all = loadBookings();
    renderStats(all);
    renderFilterCounts(all);
    renderTable(all);
  }

  /* ---------- Ações ---------- */
  function deleteBooking(id) {
    var all = loadBookings();
    var b = null;
    for (var i = 0; i < all.length; i++) if (all[i] && all[i].id === id) { b = all[i]; break; }
    if (!b) return;
    if (!window.confirm("Excluir o agendamento " + (b.protocol || b.id) + " de " + (b.customer && b.customer.name ? b.customer.name : "cliente") + "?\nEssa ação não pode ser desfeita.")) return;
    all = all.filter(function (x) { return x.id !== id; });
    if (saveBookings(all)) {
      renderAll();
      toast("Agendamento excluído.", "i-trash");
    } else {
      toast("Não foi possível salvar a alteração neste navegador.", "i-info");
    }
  }

  function changeStatus(id, newStatus, selectEl) {
    if (STATUS.indexOf(newStatus) === -1) return;
    var all = loadBookings();
    var b = null;
    for (var i = 0; i < all.length; i++) if (all[i] && all[i].id === id) { b = all[i]; break; }
    if (!b) return;
    b.status = newStatus;
    b.updatedAt = new Date().toISOString();
    if (saveBookings(all)) {
      renderAll();
      toast("Status de " + (b.protocol || b.id) + " atualizado para " + STATUS_LABEL[newStatus] + ".", "i-check");
    } else {
      toast("Não foi possível salvar a alteração neste navegador.", "i-info");
      if (selectEl) selectEl.value = b.status || "pendente";
    }
  }

  /* ---------- Exportar CSV ---------- */
  function csvCell(v) {
    var s = String(v == null ? "" : v);
    if (/[";\r\n]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
    return s;
  }
  function exportCsv() {
    var all = loadBookings();
    var rows = filtered(sorted(all));
    if (!rows.length) {
      toast("Não há agendamentos para exportar com os filtros atuais.", "i-info");
      return;
    }
    var header = [
      "Protocolo", "Criado em", "Status", "Cliente", "WhatsApp", "E-mail",
      "Serviços", "Subtotal", "Desconto", "Total estimado",
      "Data", "Horário", "CEP", "Rua", "Número", "Complemento", "Bairro", "Cidade", "UF", "Observações"
    ];
    var lines = [header.join(";")];
    rows.forEach(function (b) {
      var c = b.customer || {}, a = b.address || {};
      lines.push([
        b.protocol || b.id,
        dateTimeShort(b.createdAt),
        STATUS_LABEL[b.status] || b.status || "Pendente",
        c.name || "",
        c.phoneDisplay || c.phone || "",
        c.email || "",
        itemsText(b),
        moneyPlain(b.subtotal),
        moneyPlain(b.discount),
        moneyPlain(b.total),
        dateShort(b.date),
        b.slot || "",
        a.cep || "",
        a.street || "",
        a.number || "",
        a.comp || "",
        a.district || "",
        a.city || "",
        a.state || "",
        c.notes || ""
      ].map(csvCell).join(";"));
    });
    var csv = "\uFEFF" + lines.join("\r\n") + "\r\n";
    var blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    var d = new Date();
    var fname = "new-sofa-clean-agendamentos-" + d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + ".csv";
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = fname;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    toast(rows.length + (rows.length === 1 ? " agendamento exportado" : " agendamentos exportados") + " para CSV.", "i-download");
  }

  /* ---------- Init ---------- */
  function init() {
    renderAll();

    var tbody = $("#adminTbody");
    if (tbody) {
      tbody.addEventListener("change", function (e) {
        var sel = e.target.closest ? e.target.closest(".status-select") : null;
        if (!sel) return;
        changeStatus(sel.getAttribute("data-id"), sel.value, sel);
      });
      tbody.addEventListener("click", function (e) {
        var btn = e.target.closest ? e.target.closest("[data-del]") : null;
        if (!btn) return;
        deleteBooking(btn.getAttribute("data-del"));
      });
    }

    $$(".admin-filter").forEach(function (btn) {
      btn.addEventListener("click", function () {
        view.filter = btn.getAttribute("data-filter") || "todos";
        renderAll();
      });
    });

    var search = $("#adminSearch");
    if (search) {
      search.addEventListener("input", function () {
        view.query = search.value.trim();
        renderTable(loadBookings());
      });
    }

    var refresh = $("#refreshBtn");
    if (refresh) {
      refresh.addEventListener("click", function () {
        renderAll();
        toast("Dados atualizados.", "i-refresh");
      });
    }

    var exportBtn = $("#exportCsvBtn");
    if (exportBtn) exportBtn.addEventListener("click", exportCsv);

    window.addEventListener("storage", function (e) {
      if (e.key === STORAGE_KEY) renderAll();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
