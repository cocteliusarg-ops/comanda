/* Comanda: tus gastos llegan como comandas y tú las despachas al final del día. */
(function () {
  "use strict";

  // ---------------- Categorías ----------------
  const CATS = [
    { id: "super", n: "Súper", c: "#A9D3EE" },
    { id: "comida", n: "Comida", c: "#F2BFA4" },
    { id: "compras", n: "Compras online", c: "#F0DC9E" },
    { id: "transporte", n: "Transporte", c: "#CFC3EE" },
    { id: "servicios", n: "Servicios", c: "#A8DDD3" },
    { id: "salud", n: "Salud", c: "#F2B8C6" },
    { id: "hogar", n: "Hogar", c: "#E3CCB4" },
    { id: "ocio", n: "Salidas", c: "#C6E2A6" },
    { id: "transferencias", n: "Transferencias", c: "#C5CBDA" },
    { id: "otros", n: "Otros", c: "#D8CEC1" },
    { id: "ingresos", n: "Ingresos", c: "#9ED9B8", ing: true },
    { id: "propinas", n: "Propinas", c: "#E9C77E", ing: true },
  ];
  const CUENTAS_BASE = [
    { id: "efectivo", n: "Efectivo", initial: 0, since: 0, set: false },
    { id: "mp", n: "Mercado Pago", initial: 0, since: 0, set: false },
    { id: "banco", n: "Banco", initial: 0, since: 0, set: false },
  ];
  const CAT = Object.fromEntries(CATS.map((c) => [c.id, c]));
  const cat = (id) => CAT[id] || CAT.otros;

  // ---------------- Puente con el teléfono (o simulación en el navegador) ----------------
  const A = window.Android || mockBridge();
  const api = {
    list: (from, to) => JSON.parse(A.list(from, to)),
    pending: () => JSON.parse(A.pending()),
    add: (o) => A.add(JSON.stringify(o)),
    update: (o) => A.update(JSON.stringify(o)),
    setStatus: (ids, st) => A.setStatus(JSON.stringify(ids), st),
    remove: (id) => A.remove(id),
    apps: () => JSON.parse(A.apps() || "{}"),
    saveApps: (o) => A.saveApps(JSON.stringify(o)),
    settings: () => {
      const s = Object.assign({ reminder: true, reminderTime: "22:00", budget: 0, readAll: false, lock: true, secure: false, guia: 0 }, JSON.parse(A.settings() || "{}"));
      if (!Array.isArray(s.accounts) || !s.accounts.length) s.accounts = CUENTAS_BASE.map((c) => Object.assign({}, c));
      return s;
    },
    saveSettings: (o) => A.saveSettings(JSON.stringify(o)),
  };

  // ---------------- Utilidades ----------------
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtARS0 = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", minimumFractionDigits: 0, maximumFractionDigits: 0 });
  const fmtARS2 = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtNum0 = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });
  const fmtNum2 = new Intl.NumberFormat("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const entero = (v) => Math.abs(v - Math.round(v)) < 0.005;
  const money = (v, cur) => (cur === "USD" ? "U$S " + (entero(v) ? fmtNum0 : fmtNum2).format(v) : (entero(v) ? fmtARS0 : fmtARS2).format(v));
  const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const hora = (ts) => new Date(ts).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false });
  const dayStart = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime(); };
  const DAY = 86400000;
  const addDays = (ts, n) => { const d = new Date(ts); d.setDate(d.getDate() + n); return d.getTime(); };
  const monthStart = (y, m) => new Date(y, m, 1).getTime();
  const fechaLarga = (ts) => new Date(ts).toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" });
  const vib = (ms) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
  const giro = (id) => ((((id * 2654435761) >>> 0) % 13) - 6) / 10; // -0.6° a 0.6°, siempre igual para cada comanda

  function toast(msg, actionLabel, action) {
    const t = $("#toast");
    t.innerHTML = esc(msg) + (actionLabel ? ` <button type="button">${esc(actionLabel)}</button>` : "");
    if (actionLabel) $("button", t).onclick = () => { t.classList.remove("on"); action(); };
    t.classList.add("on");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove("on"), actionLabel ? 5000 : 2600);
  }

  // número que sube con animación
  function animarNumero(el, to, cur) {
    const from = Number(el.dataset.v || 0);
    el.dataset.v = to;
    to = Math.round(to);
    if (from === to || matchMedia("(prefers-reduced-motion: reduce)").matches) { el.textContent = money(to, cur); return; }
    const t0 = performance.now(), dur = 700;
    const paso = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = money(Math.round(from + (to - from) * e), cur);
      if (k < 1) requestAnimationFrame(paso); else el.textContent = money(to, cur);
    };
    requestAnimationFrame(paso);
  }

  function saldos() {
    const set = api.settings();
    const desde = Math.min(...set.accounts.map((c) => c.since || 0));
    const movs = api.list(desde, Date.now() + 3650 * DAY).filter((m) => m.status === "approved" && m.currency === "ARS");
    return set.accounts.map((c) => {
      let v = Number(c.initial) || 0;
      movs.forEach((m) => {
        if ((m.account || "") !== c.id || m.ts < (c.since || 0)) return;
        v += m.type === "ingreso" ? m.amount : -m.amount;
      });
      return Object.assign({}, c, { saldo: Math.round(v * 100) / 100 });
    });
  }
  const nombreCuenta = (id) => { const c = api.settings().accounts.find((x) => x.id === id); return c ? c.n : ""; };

  const sumar = (movs, type, cur = "ARS") => movs.filter((m) => m.type === type && m.currency === cur && m.status !== "discarded").reduce((s, m) => s + m.amount, 0);

  // ---------------- Estado ----------------
  const st = { tab: "hoy", mesY: new Date().getFullYear(), mesM: new Date().getMonth(), diaSel: null, editing: null };

  // ---------------- Navegación ----------------
  document.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => ir(b.dataset.tab)));
  $("#fab").addEventListener("click", () => abrirEditor(null));
  $("#scrim").addEventListener("click", cerrarEditor);

  function ir(tab) {
    st.tab = tab;
    document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
    $("#screen").scrollTop = 0;
    render();
  }

  function render() {
    const s = $("#screen");
    if (st.tab === "hoy") s.innerHTML = vistaHoy();
    else if (st.tab === "mes") s.innerHTML = vistaMes();
    else if (st.tab === "apps") s.innerHTML = vistaApps();
    else s.innerHTML = vistaAjustes();
    enlazar();
  }

  // ---------------- HOY ----------------
  function vistaHoy() {
    const hoy = dayStart(Date.now());
    const movs = api.list(hoy, hoy + DAY);
    const pend = api.pending();
    const set = api.settings();
    const gastoHoy = sumar(movs, "gasto");
    const usdHoy = sumar(movs, "gasto", "USD");
    const ingHoy = sumar(movs, "ingreso");
    const pendGasto = pend.filter((m) => m.type === "gasto" && m.currency === "ARS").reduce((s, m) => s + m.amount, 0);
    const aprobHoy = movs.filter((m) => m.status === "approved");
    const sinPermiso = !(A.listenerEnabled ? A.listenerEnabled() : true);

    let presu = "";
    if (set.budget > 0) {
      const pct = Math.min(100, (gastoHoy / set.budget) * 100);
      const resta = set.budget - gastoHoy;
      presu = `<div class="presu">
        <div class="presu-bar ${resta < 0 ? "pasado" : ""}"><i style="width:${pct}%"></i></div>
        <p>${resta >= 0 ? `Te quedan <b>${money(resta)}</b> de tus ${money(set.budget)} del día` : `Pasaste tu tope del día por <b>${money(-resta)}</b>`}</p>
      </div>`;
    }

    const cs = saldos();
    const algunSaldo = cs.some((c) => c.set);
    const totalSaldo = cs.filter((c) => c.set).reduce((a, c) => a + c.saldo, 0);
    const saldoHTML = algunSaldo
      ? `<section class="saldo"><div class="saldo-top"><small>Saldo disponible</small><strong>${money(totalSaldo)}</strong></div>
          <div class="cuentas">${cs.filter((c) => c.set).map((c) => `<span class="cuenta">${esc(c.n)} <b class="${c.saldo < 0 ? "neg" : ""}">${money(c.saldo)}</b></span>`).join("")}</div></section>`
      : `<section class="saldo"><div class="saldo-top"><small>Saldo disponible</small></div>
          <p style="margin:6px 0 0;color:var(--tinta-suave);font-size:14px">Dime cuánto tienes hoy en efectivo, Mercado Pago y el banco, y lo llevo al día con cada gasto.</p>
          <button class="btn chico fuego" data-act="saldo">Cargar mi saldo</button></section>`;
    let html = (window.Android ? "" : `<p class="demo">Vista previa con datos de ejemplo. En el teléfono verás tus pagos reales.</p>`) + `<header class="hoy-head">
      <button class="guia-btn" data-act="guia" aria-label="Preguntarle a Comandita">${CARA}</button>
      <div class="fecha">${esc(capital(fechaLarga(Date.now())))}</div>
      <div class="total-hoy">
        <span class="lbl">Gastos de hoy</span>
        <span class="big" id="totalHoy" data-v="${st._ultimoTotal || 0}">${money(Math.round(st._ultimoTotal || 0))}</span>
        ${usdHoy > 0 ? `<span class="usd">y ${money(usdHoy, "USD")}</span>` : ""}
      </div>
      ${presu}
      <div class="chips-hoy">
        <span class="chip-dato">${pend.length ? `<b>${pend.length}</b> por despachar${pendGasto ? ` <b>${money(pendGasto)}</b>` : ""}` : "Nada por despachar"}</span>
        ${ingHoy ? `<span class="chip-dato verde">Entraron <b>${money(ingHoy)}</b></span>` : ""}
      </div>
      ${saldoHTML}
    </header>`;
    st._totalPendiente = gastoHoy;

    if (sinPermiso) {
      html += `<section class="permiso">
        <h3>Déjame leer tus avisos de pago</h3>
        <p>Así anoto solo lo que pagas con Mercado Pago, tu banco o tu tarjeta. Los datos se quedan en este teléfono.</p>
        <ol>
          <li>Toca <b>Dar permiso</b>, busca <b>Comanda</b> en la lista y actívala.</li>
          <li>Si Android dice <b>Ajuste restringido</b>, toca <b>Abrir ficha de la app</b>, luego los tres puntos de arriba y <b>Permitir ajustes restringidos</b>. Después repite el paso 1.</li>
        </ol>
        <div class="fila">
          <button class="btn fuego" data-act="permiso">Dar permiso</button>
          <button class="btn chico" data-act="ficha">Abrir ficha de la app</button>
        </div>
      </section>`;
    }

    html += `<div class="seccion-t col"><h2>Comandas</h2>${pend.length ? `<span>Desliza a la derecha para despachar o a la izquierda para descartar</span>` : ""}</div>`;
    if (!pend.length) {
      html += `<div class="vacio-riel"><b>Riel limpio</b>${aprobHoy.length ? "Ya despachaste todo lo de hoy." : "Cuando pagues algo, la comanda aparece aquí."}</div>`;
    } else {
      html += `<section class="riel" id="riel">`;
      let grupo = null, primera = false;
      pend.forEach((m) => {
        const g = dayStart(m.ts) === hoy ? "Hoy" : dayStart(m.ts) === addDays(hoy, -1) ? "Ayer" : new Date(m.ts).toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "short" });
        if (g !== grupo && !(g === "Hoy" && grupo === null)) html += `<div class="grupo-dia">De ${esc(g.toLowerCase())}</div>`;
        grupo = g;
        html += ticketHTML(m, false, !primera);
        primera = true;
      });
      html += `</section>
      <div class="despachar-todo"><button class="btn fuego" data-act="todo">Despachar todas (${pend.length})</button></div>`;
    }

    html += `<div class="seccion-t bloque"><h2>Cierre de caja</h2><span>Lo aprobado hoy</span></div>`;
    if (!aprobHoy.length) {
      html += `<div class="recibo"><div class="vacio-lista">Todavía no despachas nada hoy.</div></div>`;
    } else {
      html += `<div class="recibo">`;
      aprobHoy.forEach((m) => {
        html += `<button class="linea-r" style="width:100%;text-align:left" data-edit="${m.id}">
          <span class="h">${hora(m.ts)}</span><span class="n">${esc(m.merchant || cat(m.category).n)}</span><span class="pts"></span>
          <span class="m ${m.type === "ingreso" ? "mas" : ""}">${m.type === "ingreso" ? "+" : ""}${money(m.amount, m.currency)}</span></button>`;
      });
      const g = sumar(aprobHoy, "gasto");
      html += `<div class="tot"><span>Total despachado</span><span>${money(g)}</span></div></div>`;
    }
    return html;
  }

  function ticketHTML(m, nuevo, conClip) {
    const c = cat(m.category);
    return `<article class="ticket ${m.type === "ingreso" ? "ingreso" : ""} ${nuevo ? "entra" : ""}" data-id="${m.id}" style="--giro:${giro(m.id)}deg">
      ${conClip ? `<div class="clip"></div>` : ""}
      <div class="pista der">Despachar</div><div class="pista izq">Descartar</div>
      <div class="t-head"><span class="app">${esc(m.app_name || (m.source === "manual" ? "A mano" : m.source))}</span><span>${hora(m.ts)}</span></div>
      <div class="t-amount">${money(m.amount, m.currency)}</div>
      <div class="t-merchant ${m.merchant ? "" : "vacio"}">${esc(m.merchant || (m.type === "ingreso" ? "Dinero que entró" : "Toca para ponerle nombre"))}</div>
      ${m.doubtful ? `<div class="duda">No dice si es un pago. Revísalo.</div>` : ""}
      <div class="t-raya"></div>
      <div class="t-foot">
        <span class="cat" style="--c:${c.c}">${esc(c.n)}</span>
        <span class="acciones">
          <button class="accion no" data-no="${m.id}" aria-label="Descartar"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
          <button class="accion si" data-si="${m.id}" aria-label="Despachar"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7"/></svg></button>
        </span>
      </div>
      <div class="stamp ok">DESPACHADO</div><div class="stamp fuera" hidden>DESCARTADO</div>
    </article>`;
  }

  // sellar y sacar del riel una comanda
  function despachar(id, status, silencio) {
    const el = document.querySelector(`.ticket[data-id="${id}"]`);
    api.setStatus([id], status);
    vib(status === "approved" ? 18 : 8);
    if (!el) { render(); return Promise.resolve(); }
    return new Promise((res) => {
      if (status === "discarded") { $(".stamp.ok", el).hidden = true; $(".stamp.fuera", el).hidden = false; }
      el.classList.remove("arrastra");
      el.classList.add("sellado");
      setTimeout(() => {
        el.classList.add(status === "approved" ? "vuela-der" : "vuela-izq");
        setTimeout(() => {
          el.classList.add("cierra");
          setTimeout(() => {
            res();
            if (!silencio) {
              refrescarHoy();
              toast(status === "approved" ? "Despachada" : "Descartada", "Deshacer", () => { api.setStatus([id], "pending"); refrescarHoy(); });
            }
          }, 320);
        }, 260);
      }, 380);
    });
  }

  async function despacharTodas() {
    const ids = Array.from(document.querySelectorAll(".ticket")).map((t) => Number(t.dataset.id));
    if (!ids.length) return;
    const btn = $('[data-act="todo"]');
    if (btn) btn.disabled = true;
    const ps = ids.map((id, i) => new Promise((r) => setTimeout(() => despachar(id, "approved", true).then(r), i * 90)));
    await Promise.all(ps);
    vib([20, 40, 30]);
    refrescarHoy();
    toast(ids.length === 1 ? "Despachaste 1 comanda" : `Despachaste ${ids.length} comandas`, "Deshacer", () => { api.setStatus(ids, "pending"); refrescarHoy(); });
  }

  function refrescarHoy() {
    if (st.tab !== "hoy") return render();
    const y = $("#screen").scrollTop;
    render();
    $("#screen").scrollTop = y;
  }

  // deslizar comandas
  function enlazarDeslizar(el) {
    let x0 = 0, y0 = 0, dx = 0, activo = false, decidido = false, id = Number(el.dataset.id);
    const der = $(".pista.der", el), izq = $(".pista.izq", el);
    el.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button")) return;
      x0 = e.clientX; y0 = e.clientY; dx = 0; activo = true; decidido = false;
    });
    el.addEventListener("pointermove", (e) => {
      if (!activo) return;
      const mx = e.clientX - x0, my = e.clientY - y0;
      if (!decidido) {
        if (Math.abs(my) > 10 && Math.abs(my) > Math.abs(mx)) { activo = false; return; }
        if (Math.abs(mx) < 10) return;
        decidido = true; el.classList.add("arrastra");
        try { el.setPointerCapture(e.pointerId); } catch (_) {}
      }
      dx = mx;
      el.style.transform = `translateX(${dx}px) rotate(${giro(id) + dx / 40}deg)`;
      der.style.opacity = Math.max(0, Math.min(1, dx / 90));
      izq.style.opacity = Math.max(0, Math.min(1, -dx / 90));
    });
    const fin = () => {
      if (!activo) return;
      activo = false;
      if (!decidido) return;
      el.classList.remove("arrastra");
      if (dx > 90) despachar(id, "approved");
      else if (dx < -90) despachar(id, "discarded");
      else { el.style.transform = ""; der.style.opacity = 0; izq.style.opacity = 0; }
      setTimeout(() => (el._movido = false), 50);
      el._movido = Math.abs(dx) > 6;
    };
    el.addEventListener("pointerup", fin);
    el.addEventListener("pointercancel", fin);
    el.addEventListener("click", (e) => {
      if (e.target.closest("button") || el._movido) return;
      abrirEditor(id);
    });
  }

  // ---------------- MES ----------------
  function vistaMes() {
    const ini = monthStart(st.mesY, st.mesM), fin = monthStart(st.mesY, st.mesM + 1);
    const movs = api.list(ini, fin);
    const ok = movs.filter((m) => m.status === "approved");
    const pend = movs.filter((m) => m.status === "pending");
    const gasto = sumar(ok, "gasto"), ing = sumar(ok, "ingreso"), usd = sumar(ok, "gasto", "USD");
    const pendG = sumar(pend, "gasto");
    const nombreMes = new Date(ini).toLocaleDateString("es-AR", { month: "long", year: "numeric" });
    const esActual = dayStart(Date.now()) >= ini && dayStart(Date.now()) < fin;
    const diasCorridos = esActual ? new Date().getDate() : new Date(st.mesY, st.mesM + 1, 0).getDate();

    // gasto por día
    const dias = new Date(st.mesY, st.mesM + 1, 0).getDate();
    const porDia = new Array(dias + 1).fill(0);
    ok.forEach((m) => { if (m.type === "gasto" && m.currency === "ARS") porDia[new Date(m.ts).getDate()] += m.amount; });
    const max = Math.max(1, ...porDia);
    const primero = (new Date(ini).getDay() + 6) % 7; // lunes primero
    const hoy = dayStart(Date.now());

    let grid = "";
    for (let i = 0; i < primero; i++) grid += `<span class="dia fuera"></span>`;
    for (let d = 1; d <= dias; d++) {
      const ts = new Date(st.mesY, st.mesM, d).getTime();
      const v = porDia[d], k = v / max;
      const fondo = v > 0 ? `background:${calorColor(k)};color:${k > 0.75 ? "#171315" : "#F7F2EA"}` : "";
      const tienePend = pend.some((m) => new Date(m.ts).getDate() === d);
      grid += `<button class="dia ${ts > hoy ? "futuro" : ""} ${ts === hoy ? "hoy" : ""} ${st.diaSel === d ? "sel" : ""}" data-dia="${d}" style="${fondo}" aria-label="Día ${d}: ${money(v)}">${d}${tienePend ? "<i></i>" : ""}</button>`;
    }

    // categorías
    const porCat = {};
    ok.filter((m) => m.type === "gasto" && m.currency === "ARS").forEach((m) => (porCat[m.category] = (porCat[m.category] || 0) + m.amount));
    const cats = Object.entries(porCat).sort((a, b) => b[1] - a[1]);
    const topCat = cats.length ? cats[0][1] : 1;

    // comercios
    const porCom = {};
    ok.filter((m) => m.type === "gasto" && m.currency === "ARS" && m.merchant).forEach((m) => {
      const k = m.merchant.trim();
      porCom[k] = porCom[k] || { n: k, v: 0, veces: 0, c: m.category };
      porCom[k].v += m.amount; porCom[k].veces++;
    });
    const coms = Object.values(porCom).sort((a, b) => b.v - a.v).slice(0, 5);

    let html = `<header class="mes-head">
      <div class="mes-nav">
        <button class="flecha" data-mes="-1" aria-label="Mes anterior"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
        <h1>${esc(capital(nombreMes))}</h1>
        <button class="flecha" data-mes="1" aria-label="Mes siguiente" ${esActual ? "disabled" : ""}><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
      </div>
      <div class="cifras">
        <div class="cifra grande"><small class="prom">Promedio por día<br><b>${money(Math.round(gasto / Math.max(1, diasCorridos)))}</b></small><small>Gastaste</small><strong>${money(gasto)}</strong>${usd ? `<small>y ${money(usd, "USD")}</small>` : ""}</div>
        <div class="cifra"><small>Entró</small><strong class="verde">${money(ing)}</strong></div>
        <div class="cifra"><small>Balance</small><strong class="${ing - gasto >= 0 ? "verde" : "rojo"}">${money(ing - gasto)}</strong></div>
      </div>
      ${pendG ? `<p class="nota-pend">Faltan por despachar ${pend.length} comandas por ${money(pendG)}. No entran en estas cuentas hasta que las apruebes.</p>` : ""}
    </header>

    <div class="seccion-t bloque"><h2>Calor del mes</h2><span>Más dorado, más gasto</span></div>
    <div class="calor">
      <div class="calor-sem"><span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span><span>D</span></div>
      <div class="calor-grid">${grid}</div>
      <div class="leyenda">Poco <span style="background:${calorColor(0.15)}"></span><span style="background:${calorColor(0.5)}"></span><span style="background:${calorColor(0.9)}"></span> Mucho</div>
    </div>`;

    if (st.diaSel) {
      const d0 = new Date(st.mesY, st.mesM, st.diaSel).getTime();
      const delDia = movs.filter((m) => m.ts >= d0 && m.ts < addDays(d0, 1) && m.status !== "discarded");
      html += `<div class="seccion-t bloque"><h2>${esc(capital(new Date(d0).toLocaleDateString("es-AR", { weekday: "long", day: "numeric" })))}</h2><span>${money(sumar(delDia.filter((m) => m.status === "approved"), "gasto"))}</span></div>
      <div class="lista">${delDia.length ? delDia.map(movHTML).join("") : `<div class="vacio-lista">Sin movimientos ese día.</div>`}</div>`;
    }

    html += `<div class="seccion-t bloque"><h2>En qué se fue</h2></div>`;
    if (!cats.length) html += `<div class="lista"><div class="vacio-lista">Cuando despaches comandas, aquí verás en qué gastas.</div></div>`;
    else {
      html += `<div class="barras">` + cats.map(([id, v]) => {
        const c = cat(id);
        return `<div class="barra-cat" style="--c:${c.c}"><span class="nom">${esc(c.n)}</span><span class="val">${money(v)}<small>${Math.round((v / gasto) * 100)}%</small></span><div class="riel-b"><i style="width:${(v / topCat) * 100}%"></i></div></div>`;
      }).join("") + `</div>`;
    }

    if (coms.length) {
      html += `<div class="seccion-t bloque"><h2>Dónde más gastas</h2></div><div class="lista">` + coms.map((x) => `
        <div class="mov" style="--c:${cat(x.c).c}"><span class="pt"></span><span class="tx"><b>${esc(x.n)}</b><small>${x.veces === 1 ? "1 vez" : x.veces + " veces"}</small></span><span class="mn">${money(x.v)}</span></div>`).join("") + `</div>`;
    }

    html += `<div class="pad bloque"><button class="btn ancho" data-act="csv">Guardar el mes en Excel (CSV)</button></div>`;
    return html;
  }

  function calorColor(k) {
    // de violeta noche a brasa amarilla pasando por fuego
    const stops = [[52, 44, 50], [168, 44, 41], [222, 186, 112]];
    const t = Math.max(0.08, Math.min(1, k));
    const [a, b, f] = t < 0.6 ? [stops[0], stops[1], t / 0.6] : [stops[1], stops[2], (t - 0.6) / 0.4];
    const mix = a.map((v, i) => Math.round(v + (b[i] - v) * f));
    return `rgb(${mix.join(",")})`;
  }

  function movHTML(m) {
    const c = cat(m.category);
    return `<button class="mov ${m.status === "pending" ? "pend" : ""}" style="--c:${c.c}" data-edit="${m.id}">
      <span class="pt"></span>
      <span class="tx"><b>${esc(m.merchant || c.n)}</b><small>${hora(m.ts)}${m.account ? ", " + esc(nombreCuenta(m.account)) : ""}${m.status === "pending" ? ", por despachar" : ""}</small></span>
      <span class="mn ${m.type === "ingreso" ? "mas" : ""}">${m.type === "ingreso" ? "+" : ""}${money(m.amount, m.currency)}</span>
    </button>`;
  }

  // ---------------- APPS ----------------
  function vistaApps() {
    const apps = api.apps();
    const set = api.settings();
    const lista = Object.entries(apps).sort((a, b) => (b[1].enabled - a[1].enabled) || (b[1].count || 0) - (a[1].count || 0));
    const colores = ["#F0DC9E", "#F2BFA4", "#CFC3EE", "#A8DDD3", "#F2B8C6", "#A9D3EE", "#C6E2A6"];
    let html = `<div class="titulo-pag" style="position:relative"><h1>Apps que leo</h1><p>Aquí aparece cada app que te mandó un aviso con un monto. Activa las que usas para pagar o cobrar, y elige a qué cuenta van.</p>
      <button class="guia-btn titulo" data-act="guia" aria-label="Preguntarle a Comandita">${CARA}</button></div>
    <div class="grupo"><h3>Apps que mandaron montos</h3>`;
    if (!lista.length) html += `<div class="fila-a"><div class="tx"><b>Todavía ninguna</b><small>Cuando llegue el primer aviso de pago, la app aparece aquí sola.</small></div></div>`;
    lista.forEach(([pkg, a], i) => {
      const nombre = a.label || pkg;
      html += `<div class="fila-a">
        <span class="inicial" style="--c:${colores[i % colores.length]}">${esc(nombre.trim().charAt(0).toUpperCase())}</span>
        <div class="tx"><b>${esc(nombre)}</b><small>${a.count || 0} ${a.count === 1 ? "aviso con monto" : "avisos con monto"}${a.financial ? ", app de pagos" : ""}</small>
          <select class="select" style="margin-top:8px" data-appcta="${esc(pkg)}" aria-label="Cuenta de ${esc(nombre)}">${set.accounts.map((c) => `<option value="${esc(c.id)}" ${(a.account || defCuenta(pkg)) === c.id ? "selected" : ""}>Va a ${esc(c.n)}</option>`).join("")}</select></div>
        <label class="switch"><input type="checkbox" data-app="${esc(pkg)}" ${a.enabled ? "checked" : ""} aria-label="Leer ${esc(nombre)}"><i></i></label>
      </div>`;
    });
    html += `</div>
    <div class="grupo">
      <div class="fila-a"><div class="tx"><b>Leer todas las apps</b><small>Anota cualquier aviso que diga “pagaste”, “compraste” o “transferiste” con un monto, venga de donde venga.</small></div>
      <label class="switch"><input type="checkbox" data-set="readAll" ${set.readAll ? "checked" : ""} aria-label="Leer todas las apps"><i></i></label></div>
    </div>
    <div class="grupo"><h3>Probar el lector</h3><div class="dentro">
      <textarea class="campo" id="prueba" placeholder="Pega aquí el texto de un aviso, por ejemplo: Pagaste $ 4.500 en Carrefour"></textarea>
      <div class="prueba-res" id="pruebaRes">El resultado aparece aquí. No se guarda nada.</div>
    </div></div>
    <p class="ayuda">Nunca leo códigos, claves ni promociones. Solo guardo el texto de los avisos con monto, y todo queda en este teléfono.</p>`;
    return html;
  }

  // ---------------- AJUSTES ----------------
  function vistaAjustes() {
    const set = api.settings();
    const permiso = A.listenerEnabled ? A.listenerEnabled() : true;
    const notif = A.canNotify ? A.canNotify() : true;
    const cs = saldos();
    return `<div class="titulo-pag" style="position:relative"><h1>Ajustes</h1><button class="guia-btn titulo" data-act="guia" aria-label="Preguntarle a Comandita">${CARA}</button></div>
    <div class="grupo"><h3>Seguridad</h3>
      <div class="fila-a"><div class="tx"><b>Bloquear con huella o PIN</b><small>${A.hasScreenLock && !A.hasScreenLock() ? "Tu teléfono no tiene bloqueo de pantalla. Actívalo en Ajustes del teléfono para usar esto." : "Te pide la huella, la cara o el PIN del teléfono al abrir Comanda."}</small></div>
        <label class="switch"><input type="checkbox" data-set="lock" ${set.lock ? "checked" : ""} aria-label="Bloquear con huella o PIN"><i></i></label></div>
      <div class="fila-a"><div class="tx"><b>Ocultar en recientes</b><small>Tapa la app en la lista de apps abiertas y no deja hacer capturas de pantalla.</small></div>
        <label class="switch"><input type="checkbox" data-set="secure" ${set.secure ? "checked" : ""} aria-label="Ocultar en recientes"><i></i></label></div>
    </div>
    <div class="grupo"><h3>Cuentas y saldo</h3>
      ${cs.map((c) => `<div class="fila-a"><div class="tx"><b>${esc(c.n)}</b><small>${c.set ? "Saldo " + money(c.saldo) : "Sin saldo cargado"}</small></div></div>`).join("")}
      <div class="fila-a"><div class="tx"><b>Ajustar saldos</b><small>Escribe cuánto tienes hoy en cada cuenta. Desde ahí sumo y resto solo.</small></div>
        <button class="btn chico fuego" data-act="saldo">Ajustar</button></div>
    </div>
    <div class="grupo"><h3>Permisos</h3>
      <div class="fila-a"><div class="tx"><b>Leer avisos de pago</b><small>Sin esto no puedo anotar nada solo.</small></div>
        ${permiso ? `<span class="estado ok">Activo</span>` : `<button class="btn chico fuego" data-act="permiso">Activar</button>`}</div>
      <div class="fila-a"><div class="tx"><b>Mandarte el aviso de la noche</b><small>Android pide permiso para que la app te notifique.</small></div>
        ${notif ? `<span class="estado ok">Activo</span>` : `<button class="btn chico fuego" data-act="notif">Activar</button>`}</div>
    </div>

    <div class="grupo"><h3>Cierre del día</h3>
      <div class="fila-a"><div class="tx"><b>Recordarme despachar</b><small>Te aviso cuántas comandas quedan y cuánto suman.</small></div>
        <label class="switch"><input type="checkbox" data-set="reminder" ${set.reminder ? "checked" : ""} aria-label="Recordarme despachar"><i></i></label></div>
      <div class="fila-a"><div class="tx"><b>Hora del aviso</b></div>
        <input class="campo" type="time" data-set="reminderTime" value="${esc(set.reminderTime)}"></div>
      <div class="fila-a"><div class="tx"><b>Probar el aviso ahora</b><small>Solo sale si tienes comandas por despachar.</small></div>
        <button class="btn chico" data-act="probarAviso">Probar</button></div>
    </div>

    <div class="grupo"><h3>Tope diario</h3>
      <div class="fila-a"><div class="tx"><b>Cuánto quieres gastar por día</b><small>Déjalo en 0 si no quieres tope. Se ve como una barra en Hoy.</small></div>
        <input class="campo campo-chico" inputmode="numeric" data-set="budget" value="${set.budget || ""}" placeholder="0"></div>
    </div>

    <div class="grupo"><h3>Respaldo</h3>
      <div class="fila-a"><div class="tx"><b>Guardar respaldo</b><small>Queda en Descargas, carpeta Comanda. El archivo no va cifrado: guárdalo en un lugar seguro.</small></div>
        <button class="btn chico" data-act="respaldo">Guardar</button></div>
      <div class="fila-a"><div class="tx"><b>Cargar respaldo</b><small>Reemplaza lo que hay ahora por lo del archivo.</small></div>
        <button class="btn chico" data-act="cargar">Cargar</button></div>
      <div class="fila-a"><div class="tx"><b>Borrar todos los movimientos</b><small>No se puede deshacer.</small></div>
        <button class="btn chico peligro" data-act="borrarTodo">Borrar</button></div>
    </div>

    <p class="ayuda">En los Xiaomi y Poco conviene activar <b>Inicio automático</b> y poner la batería de Comanda en <b>Sin restricciones</b>, para que no deje de leer avisos.</p>
    <div class="pad" style="margin-top:12px"><button class="btn ancho" data-act="ficha">Abrir ficha de la app</button></div>
    <p class="ayuda">Comanda ${esc(A.version ? A.version() : "vista previa")}</p>`;
  }

  // ---------------- Editor ----------------
  function cerrarGuia() { const g = $("#guia"); if (g && g.classList.contains("on")) st.guiaAbierta && st.guiaAbierta(); }

  function abrirEditor(id) {
    cerrarGuia();
    let m;
    if (id) {
      const all = api.list(0, Date.now() + 365 * DAY);
      m = all.find((x) => x.id === id);
      if (!m) return;
      m = Object.assign({}, m);
    } else {
      m = { id: null, ts: Date.now(), amount: 0, currency: "ARS", type: "gasto", status: "approved", category: "otros", merchant: "", note: "", source: "manual", app_name: "", account: "efectivo" };
    }
    st.editing = m;
    pintarEditor();
    $("#scrim").classList.add("on");
    $("#sheet").classList.add("on");
    if (!id) setTimeout(() => $("#monto").focus(), 320);
  }

  function pintarEditor() {
    const m = st.editing;
    const d = new Date(m.ts);
    const fecha = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const hh = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
    const cats = CATS.filter((c) => (m.type === "ingreso" ? c.ing : !c.ing));
    const cuentas = api.settings().accounts;
    const montoTxt = m.amount ? (entero(m.amount) ? fmtNum0 : fmtNum2).format(m.amount) : "";
    $("#sheet").innerHTML = `<div class="asa"></div>
      <h2>${m.id ? (m.status === "pending" ? "Revisar comanda" : "Editar movimiento") : "Anotar a mano"}</h2>
      ${m.id ? "" : `<div class="rapidas">${RAPIDAS.map((r) => `<button type="button" data-rap="${r.id}" class="${m._rap === r.id ? "on" : ""}">${esc(r.n)}</button>`).join("")}</div>`}
      <div class="monto-in"><span>${m.currency === "USD" ? "U$S" : "$"}</span><input id="monto" inputmode="decimal" placeholder="0" value="${esc(montoTxt)}" aria-label="Monto"></div>
      <div class="segm" role="group" aria-label="Tipo">
        <button type="button" data-tipo="gasto" class="${m.type === "gasto" ? "on" : ""}">Gasto</button>
        <button type="button" data-tipo="ingreso" class="${m.type === "ingreso" ? "on" : ""}">Ingreso</button>
        <button type="button" data-moneda class="">${m.currency === "USD" ? "Dólares" : "Pesos"}</button>
      </div>
      <div class="grupo-campo"><label class="lbl-campo" for="comercio">Dónde o a quién</label>
        <input class="campo" id="comercio" value="${esc(m.merchant)}" placeholder="Ej.: Carrefour, Juan, alquiler"></div>
      <div class="grupo-campo"><span class="lbl-campo">Categoría</span><div class="cats">
        ${cats.map((c) => `<button type="button" data-cat="${c.id}" class="${m.category === c.id ? "on" : ""}" style="--c:${c.c}">${esc(c.n)}</button>`).join("")}
      </div></div>
      <div class="grupo-campo"><span class="lbl-campo">Cuenta</span><div class="cats">
        ${cuentas.map((c) => `<button type="button" data-cta="${esc(c.id)}" class="${m.account === c.id ? "on" : ""}" style="--c:var(--fuego)">${esc(c.n)}</button>`).join("")}
      </div></div>
      <div class="grupo-campo dos">
        <div><label class="lbl-campo" for="fecha">Día</label><input class="campo" type="date" id="fecha" value="${fecha}" style="color-scheme:dark"></div>
        <div><label class="lbl-campo" for="horaIn">Hora</label><input class="campo" type="time" id="horaIn" value="${hh}" style="color-scheme:dark"></div>
      </div>
      <div class="grupo-campo"><label class="lbl-campo" for="nota">Nota</label><input class="campo" id="nota" value="${esc(m.note)}" placeholder="Opcional"></div>
      ${m.raw ? `<div class="grupo-campo"><span class="lbl-campo">Aviso original de ${esc(m.app_name || "la app")}</span><div class="original">${esc(m.raw)}</div></div>` : ""}
      <div class="botones">
        ${m.id && m.status === "pending"
          ? `<button class="btn" data-guardar="discarded">Descartar</button><button class="btn verde" data-guardar="approved">Despachar</button><button class="btn ancho2" data-guardar="pending">Guardar sin despachar</button>`
          : `<button class="btn" data-cerrar>Cancelar</button><button class="btn fuego" data-guardar="${m.id ? m.status : "approved"}">Guardar</button>`}
      </div>
      ${m.id ? `<button class="borrar" data-borrar>Borrar este movimiento</button>` : ""}`;

    const sh = $("#sheet");
    sh.querySelectorAll("[data-tipo]").forEach((b) => b.onclick = () => {
      leerCampos(); m.type = b.dataset.tipo;
      if (m.type === "ingreso") { if (!cat(m.category).ing) m.category = "ingresos"; } else if (cat(m.category).ing) m.category = "otros";
      pintarEditor();
    });
    $("[data-moneda]", sh).onclick = () => { leerCampos(); m.currency = m.currency === "USD" ? "ARS" : "USD"; pintarEditor(); };
    sh.querySelectorAll("[data-cat]").forEach((b) => b.onclick = () => { leerCampos(); m.category = b.dataset.cat; pintarEditor(); });
    sh.querySelectorAll("[data-cta]").forEach((b) => b.onclick = () => { leerCampos(); m.account = b.dataset.cta; pintarEditor(); });
    sh.querySelectorAll("[data-rap]").forEach((b) => b.onclick = () => {
      leerCampos();
      const r = RAPIDAS.find((x) => x.id === b.dataset.rap);
      Object.assign(m, r.set, { _rap: r.id });
      if (r.set.merchant === undefined && m._autoMerchant) m.merchant = "";
      pintarEditor();
      setTimeout(() => $("#monto").focus(), 50);
    });
    sh.querySelectorAll("[data-guardar]").forEach((b) => b.onclick = () => guardarEditor(b.dataset.guardar));
    const c = $("[data-cerrar]", sh); if (c) c.onclick = cerrarEditor;
    const br = $("[data-borrar]", sh); if (br) br.onclick = () => {
      const copia = Object.assign({}, m);
      api.remove(m.id); cerrarEditor(); render();
      toast("Movimiento borrado", "Deshacer", () => { delete copia.id; api.add(copia); render(); });
    };
  }

  function leerCampos() {
    const m = st.editing;
    const v = $("#monto").value.trim().replace(/\./g, "").replace(",", ".");
    m.amount = Math.round((parseFloat(v) || 0) * 100) / 100;
    m.merchant = $("#comercio").value.trim();
    m.note = $("#nota").value.trim();
    const f = $("#fecha").value, h = $("#horaIn").value;
    if (f) {
      const [y, mo, d] = f.split("-").map(Number);
      const [hh, mm] = (h || "12:00").split(":").map(Number);
      m.ts = new Date(y, mo - 1, d, hh, mm).getTime();
    }
  }

  function guardarEditor(status) {
    leerCampos();
    const m = st.editing;
    if (!m.amount) { toast("Escribe el monto"); $("#monto").focus(); return; }
    m.status = status;
    m.doubtful = false;
    delete m._rap;
    if (m.id) api.update(m); else api.add(m);
    cerrarEditor();
    vib(14);
    toast(status === "approved" ? (m.id ? "Guardado y despachado" : "Anotado") : status === "discarded" ? "Descartada" : "Guardado");
    render();
  }

  function cerrarEditor() {
    st.editing = null;
    $("#scrim").classList.remove("on");
    $("#sheet").classList.remove("on");
    document.activeElement && document.activeElement.blur && document.activeElement.blur();
  }

  // ---------------- Eventos de cada vista ----------------
  function enlazar() {
    const s = $("#screen");
    if (st.tab === "hoy") {
      const el = $("#totalHoy");
      if (el) { animarNumero(el, st._totalPendiente, "ARS"); st._ultimoTotal = st._totalPendiente; }
      s.querySelectorAll(".ticket").forEach(enlazarDeslizar);
      s.querySelectorAll("[data-si]").forEach((b) => b.onclick = () => despachar(Number(b.dataset.si), "approved"));
      s.querySelectorAll("[data-no]").forEach((b) => b.onclick = () => despachar(Number(b.dataset.no), "discarded"));
    }
    s.querySelectorAll("[data-edit]").forEach((b) => b.onclick = () => abrirEditor(Number(b.dataset.edit)));
    s.querySelectorAll("[data-mes]").forEach((b) => b.onclick = () => {
      st.mesM += Number(b.dataset.mes);
      if (st.mesM < 0) { st.mesM = 11; st.mesY--; } else if (st.mesM > 11) { st.mesM = 0; st.mesY++; }
      st.diaSel = null; render();
    });
    s.querySelectorAll("[data-dia]").forEach((b) => b.onclick = () => {
      const d = Number(b.dataset.dia); st.diaSel = st.diaSel === d ? null : d;
      const y = s.scrollTop; render(); s.scrollTop = y;
    });
    s.querySelectorAll("[data-appcta]").forEach((i) => i.onchange = () => {
      const a = api.apps(); if (a[i.dataset.appcta]) { a[i.dataset.appcta].account = i.value; api.saveApps(a); }
      toast("Sus pagos van a " + nombreCuenta(i.value));
    });
    s.querySelectorAll("[data-app]").forEach((i) => i.onchange = () => {
      const a = api.apps(); if (a[i.dataset.app]) { a[i.dataset.app].enabled = i.checked; api.saveApps(a); }
      toast(i.checked ? "Leo esta app" : "Dejo de leer esta app");
    });
    s.querySelectorAll("[data-set]").forEach((i) => {
      const ev = i.type === "checkbox" ? "change" : "change";
      i.addEventListener(ev, () => {
        const set = api.settings();
        const k = i.dataset.set;
        if (i.type === "checkbox") set[k] = i.checked;
        else if (k === "budget") set[k] = Number(String(i.value).replace(/\D/g, "")) || 0;
        else set[k] = i.value;
        api.saveSettings(set);
        toast("Guardado");
      });
    });
    const pr = $("#prueba");
    if (pr) pr.oninput = () => {
      const r = A.tryParse ? JSON.parse(A.tryParse(pr.value)) : mockParse(pr.value);
      $("#pruebaRes").innerHTML = !pr.value.trim() ? "El resultado aparece aquí. No se guarda nada." : r
        ? `Lo anotaría como <b>${r.type}</b> de <b>${money(r.amount, r.currency)}</b>${r.merchant ? ` en <b>${esc(r.merchant)}</b>` : ""}, categoría <b>${esc(cat(r.category).n)}</b>.${r.doubtful ? " Lo marcaría para revisar." : ""}`
        : "Este aviso no lo anotaría: no veo un pago con monto, o parece promoción o código.";
    };
    s.querySelectorAll("[data-act]").forEach((b) => b.onclick = () => accion(b.dataset.act));
  }

  function accion(a) {
    if (a === "todo") despacharTodas();
    else if (a === "permiso") A.openListenerSettings && A.openListenerSettings();
    else if (a === "ficha") A.openAppInfo && A.openAppInfo();
    else if (a === "notif") A.askNotify && A.askNotify();
    else if (a === "probarAviso") { A.testReminder && A.testReminder(); toast(api.pending().length ? "Te mandé el aviso" : "No tienes comandas por despachar"); }
    else if (a === "respaldo") { const r = A.exportBackup(); toast(r ? "Respaldo guardado en " + r : "No pude guardar el respaldo"); }
    else if (a === "cargar") A.pickBackup();
    else if (a === "csv") exportarCSV();
    else if (a === "saldo") abrirSaldo();
    else if (a === "guia") guia(st.tab);
    else if (a === "borrarTodo") {
      confirmar("¿Borrar todos los movimientos?", "No se puede deshacer. Te sugiero guardar un respaldo antes.", "Borrar todo", () => { A.wipe(); toast("Borré todos los movimientos"); render(); });
    }
  }

  const RAPIDAS = [
    { id: "efectivo", n: "Gasto en efectivo", set: { type: "gasto", category: "otros", account: "efectivo" } },
    { id: "propina", n: "Propina", set: { type: "ingreso", category: "propinas", account: "efectivo", merchant: "Propina" } },
    { id: "ml", n: "Mercado Libre", set: { type: "gasto", category: "compras", account: "mp", merchant: "Mercado Libre" } },
    { id: "extra", n: "Ingreso extra", set: { type: "ingreso", category: "ingresos", account: "efectivo" } },
    { id: "super", n: "Súper", set: { type: "gasto", category: "super", account: "efectivo" } },
  ];
  const defCuenta = (pkg) => (/^com\.mercado(pago|libre)/.test(pkg) ? "mp" : "banco");

  function abrirSaldo() {
    cerrarGuia();
    const set = api.settings();
    const cs = saldos();
    st.editing = { saldo: true };
    $("#sheet").innerHTML = `<div class="asa"></div><h2>¿Cuánto tienes hoy?</h2>
      <p style="margin:-6px 0 16px;color:var(--tinta-suave);font-size:14px">Escribe el saldo que ves ahora en cada lugar. Desde este momento sumo lo que entra y resto lo que despachas.</p>
      ${cs.map((c) => `<div class="fila-saldo"><input class="campo" data-cn="${esc(c.id)}" value="${esc(c.n)}" aria-label="Nombre de la cuenta"><input class="campo" inputmode="decimal" data-cv="${esc(c.id)}" value="${c.set ? esc((entero(c.saldo) ? fmtNum0 : fmtNum2).format(c.saldo)) : ""}" placeholder="$ 0" aria-label="Saldo de ${esc(c.n)}"></div>`).join("")}
      <div class="fila-saldo"><input class="campo" id="nuevaCta" placeholder="Otra cuenta, por ejemplo Ualá" aria-label="Nueva cuenta"><input class="campo" id="nuevaCtaV" inputmode="decimal" placeholder="$ 0" aria-label="Saldo de la nueva cuenta"></div>
      <div class="botones"><button class="btn" data-c="no">Cancelar</button><button class="btn fuego" data-c="si">Guardar saldos</button></div>`;
    const num = (v) => { const t = String(v || "").trim(); if (!t) return null; return Math.round((parseFloat(t.replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", ".")) || 0) * 100) / 100; };
    $('[data-c="no"]').onclick = cerrarEditor;
    $('[data-c="si"]').onclick = () => {
      const now = Date.now();
      set.accounts = set.accounts.map((c) => {
        const nombre = ($(`[data-cn="${c.id}"]`).value || "").trim() || c.n;
        const v = num($(`[data-cv="${c.id}"]`).value);
        const actual = cs.find((x) => x.id === c.id);
        const cambia = v !== null && (!c.set || Math.abs(v - actual.saldo) > 0.004);
        return Object.assign({}, c, { n: nombre }, cambia ? { initial: v, since: now, set: true } : {});
      });
      const nn = ($("#nuevaCta").value || "").trim();
      if (nn) {
        const id = nn.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "") || "cuenta" + set.accounts.length;
        const v = num($("#nuevaCtaV").value);
        if (!set.accounts.some((c) => c.id === id)) set.accounts.push({ id, n: nn, initial: v || 0, since: now, set: v !== null });
      }
      api.saveSettings(set);
      cerrarEditor();
      toast("Saldos guardados");
      render();
    };
    $("#scrim").classList.add("on");
    $("#sheet").classList.add("on");
  }

  // ---------------- Comandita, la guía ----------------
  const CARA = `<svg viewBox="0 0 48 48" aria-hidden="true">
    <path d="M14 9c0-3 3-5 6-4 1-2 3-3 4-3s3 1 4 3c3-1 6 1 6 4 2 0 4 2 4 4s-2 4-4 4H14c-2 0-4-2-4-4s2-4 4-4z" fill="#FBF7F0"/>
    <rect x="13" y="16" width="22" height="3" fill="#D8B46A"/>
    <path d="M12 19h24v20l-2 2-2-2-2 2-2-2-2 2-2-2-2 2-2-2-2 2-2-2-2 2-2-2z" fill="#FBF7F0"/>
    <circle cx="19.5" cy="27" r="2.2" fill="#171315"/><circle cx="28.5" cy="27" r="2.2" fill="#171315"/>
    <circle cx="20.2" cy="26.3" r=".7" fill="#fff"/><circle cx="29.2" cy="26.3" r=".7" fill="#fff"/>
    <path d="M20.5 31.5c2 2 5 2 7 0" stroke="#171315" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <circle cx="16.5" cy="31" r="1.8" fill="#F2B8C6"/><circle cx="31.5" cy="31" r="1.8" fill="#F2B8C6"/>
    <path d="M24 35l-3-1.6v3.2zM24 35l3-1.6v3.2z" fill="#C9302C"/></svg>`;

  const GUIA = {
    inicio: [
      { t: "¡Hola! Soy Comandita", p: "Te ayudo a llevar tus gastos sin anotar casi nada. Te muestro lo básico en un minuto." },
      { t: "Leo tus avisos de pago", p: "Cuando pagas con Mercado Pago, tu banco o tu tarjeta, el aviso trae el monto y yo lo anoto solo. Nunca leo códigos ni claves.", si: () => !(A.listenerEnabled ? A.listenerEnabled() : true), b: "Dar permiso", act: "permiso" },
      { t: "Cada pago es una comanda", p: "Deslízala a la derecha para despacharla o a la izquierda si no va. Si la tocas, puedes cambiar el monto, el lugar o la categoría." },
      { t: "Lo que no avisa, lo anotas tú", p: "Efectivo, propinas o una compra de Mercado Libre: toca el botón dorado + y elige el atajo." },
      { t: "Tu saldo al día", p: "Dime cuánto tienes hoy en cada cuenta y lo voy ajustando con cada gasto que despachas.", b: "Cargar mi saldo", act: "saldo" },
      { t: "Cierre de caja", p: "Cada noche te aviso cuántas comandas quedan por despachar. La hora la cambias en Ajustes." },
    ],
    hoy: [{ t: "Tu día", p: "Arriba ves lo que gastaste hoy y tu saldo. Abajo, las comandas por despachar y el cierre de caja con lo que ya aprobaste." },
          { t: "¿Una comanda rara?", p: "Si dice que no sabe si es un pago, tócala y revisa el aviso original antes de despacharla." }],
    mes: [{ t: "El calor del mes", p: "Cuanto más dorado el día, más gastaste. Toca un día para ver qué pagaste." },
          { t: "Para Excel", p: "Al final de esta pantalla puedes guardar el mes en un archivo que abre Excel o Google Sheets." }],
    apps: [{ t: "Tus apps de pago", p: "Activa las apps con las que pagas o cobras, y elige a qué cuenta van sus pagos." },
           { t: "Sin repetir", p: "Si Mercado Libre y Mercado Pago avisan la misma compra, la cuento una sola vez." }],
    ajustes: [{ t: "Tu app, bajo llave", p: "Con el bloqueo activo, nadie abre Comanda sin tu huella o tu PIN. Los avisos originales y tus notas se guardan cifrados en el teléfono." },
              { t: "Respaldo", p: "Antes de cambiar de teléfono, guarda un respaldo. Comanda no usa internet, así que nada sale de tu teléfono si no lo mueves tú." }],
  };

  function guia(clave) {
    const pasos = (GUIA[clave] || GUIA.hoy).filter((x) => !x.si || x.si());
    let i = 0;
    let g = $("#guia");
    if (!g) { g = document.createElement("div"); g.id = "guia"; g.className = "guia"; g.setAttribute("role", "dialog"); $("#app").appendChild(g); }
    const pintar = () => {
      const x = pasos[i], ult = i === pasos.length - 1;
      g.innerHTML = `<button class="cerrar-g" aria-label="Cerrar">×</button>
        <div class="guia-fila"><div class="guia-cara">${CARA}</div><div class="guia-tx"><b>${esc(x.t)}</b><p>${esc(x.p)}</p></div></div>
        <div class="guia-pie"><span class="puntos">${pasos.length > 1 ? pasos.map((_, k) => `<i class="${k === i ? "on" : ""}"></i>`).join("") : ""}</span>
        <span style="display:flex;gap:8px">${x.b ? `<button class="btn claro" data-g="act">${esc(x.b)}</button>` : ""}<button class="btn osc" data-g="sig">${ult ? "Entendido" : "Siguiente"}</button></span></div>`;
      $(".cerrar-g", g).onclick = cerrar;
      $('[data-g="sig"]', g).onclick = () => { if (ult) cerrar(); else { i++; pintar(); } };
      const ab = $('[data-g="act"]', g); if (ab) ab.onclick = () => { cerrar(); accion(x.act); };
    };
    const cerrar = () => {
      g.classList.remove("on");
      if (clave === "inicio") { const s = api.settings(); s.guia = 1; api.saveSettings(s); }
    };
    st.guiaAbierta = cerrar;
    pintar();
    requestAnimationFrame(() => g.classList.add("on"));
  }

  function confirmar(titulo, texto, boton, si) {
    cerrarGuia();
    st.editing = { confirm: true };
    $("#sheet").innerHTML = `<div class="asa"></div><div class="confirmar"><h2>${esc(titulo)}</h2><p>${esc(texto)}</p></div>
      <div class="botones"><button class="btn" data-c="no">Cancelar</button><button class="btn peligro" data-c="si">${esc(boton)}</button></div>`;
    $('[data-c="no"]').onclick = cerrarEditor;
    $('[data-c="si"]').onclick = () => { cerrarEditor(); si(); };
    $("#scrim").classList.add("on");
    $("#sheet").classList.add("on");
  }

  function exportarCSV() {
    const ini = monthStart(st.mesY, st.mesM), fin = monthStart(st.mesY, st.mesM + 1);
    const movs = api.list(ini, fin).filter((m) => m.status === "approved").sort((a, b) => a.ts - b.ts);
    const q = (s) => `"${String(s == null ? "" : s).replace(/"/g, '""')}"`;
    const filas = [["Fecha", "Hora", "Tipo", "Monto", "Moneda", "Dónde", "Categoría", "Cuenta", "Nota", "App"].join(";")];
    movs.forEach((m) => {
      const d = new Date(m.ts);
      filas.push([d.toLocaleDateString("es-AR"), hora(m.ts), m.type, String(m.amount).replace(".", ","), m.currency, q(m.merchant), q(cat(m.category).n), q(nombreCuenta(m.account)), q(m.note), q(m.app_name)].join(";"));
    });
    const nombre = `comanda-${st.mesY}-${String(st.mesM + 1).padStart(2, "0")}.csv`;
    const r = A.exportCsv ? A.exportCsv(nombre, filas.join("\n")) : "";
    toast(r ? "Guardado en " + r : "No pude guardar el archivo");
  }

  // ---------------- Avisos desde Android ----------------
  window.__onNew = () => {
    if (st.tab !== "hoy" || st.editing) return;
    const antes = new Set(Array.from(document.querySelectorAll(".ticket")).map((t) => t.dataset.id));
    refrescarHoy();
    document.querySelectorAll(".ticket").forEach((t) => { if (!antes.has(t.dataset.id)) t.classList.add("entra"); });
    vib(10);
  };
  window.__onResume = () => { if (!st.editing) refrescarHoy(); };
  window.__onImported = () => render();
  window.__back = () => {
    const g = $("#guia");
    if (g && g.classList.contains("on")) { st.guiaAbierta && st.guiaAbierta(); return true; }
    if (st.editing) { cerrarEditor(); return true; }
    if (st.tab !== "hoy") { ir("hoy"); return true; }
    return false;
  };

  // ---------------- Simulación para probar en el navegador ----------------
  function mockParse(t) {
    const m = /(U\$S|USD|\$)\s?(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?/.exec(t || "");
    if (!m) return null;
    const amount = Number(m[2].replace(/\./g, "")) + (m[3] ? Number(m[3]) / 100 : 0);
    const income = /recibiste|te transfirieron|acredit/i.test(t);
    const mer = /\b(?:en|a|de)\s+([A-ZÁÉÍÓÚ][^.,]{1,30})/.exec(t.slice(m.index + m[0].length));
    return { amount, currency: m[1] === "$" ? "ARS" : "USD", type: income ? "ingreso" : "gasto", merchant: mer ? mer[1].trim() : "", category: income ? "ingresos" : "otros", doubtful: false };
  }

  function mockBridge() {
    const KEY = "comanda-demo-v1";
    const ls = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
    let db = JSON.parse(ls.get(KEY) || "null");
    if (!db) {
      db = { seq: 1, movs: [], apps: {}, settings: { budget: 30000 } };
      const hace = (d) => { const x = new Date(now); x.setDate(1); x.setHours(0, 0, 0, 0); return x.getTime(); };
      const now = new Date();
      const at = (dOff, h, mi) => { const d = new Date(now); d.setDate(d.getDate() + dOff); d.setHours(h, mi, 0, 0); return d.getTime(); };
      const add = (o) => db.movs.push(Object.assign({ id: db.seq++, currency: "ARS", type: "gasto", status: "approved", note: "", doubtful: false, raw: "", account: /mercado/.test(o.source || "") ? "mp" : o.source === "manual" ? "efectivo" : "banco" }, o));
      db.settings.accounts = [
        { id: "efectivo", n: "Efectivo", initial: 85000, since: hace(), set: true },
        { id: "mp", n: "Mercado Pago", initial: 1350000, since: hace(), set: true },
        { id: "banco", n: "Banco", initial: 900000, since: hace(), set: true },
      ];
      add({ ts: at(0, 9, 12), amount: 2300, merchant: "Kiosco Lo de Tito", category: "super", source: "ar.com.bancar.uala", app_name: "Ualá", raw: "Compra de $ 2.300 en Kiosco Lo de Tito", status: "approved" });
      add({ ts: at(0, 13, 40), amount: 4560, merchant: "Uber", category: "transporte", source: "com.ubercab", app_name: "Uber", raw: "Tu viaje costó $ 4.560", status: "approved" });
      add({ ts: at(0, 14, 32), amount: 12345.5, merchant: "Rappi", category: "comida", source: "com.mercadopago.wallet", app_name: "Mercado Pago", raw: "Pagaste $ 12.345,50 a Rappi", status: "pending" });
      add({ ts: at(0, 16, 5), amount: 8900, merchant: "Farmacity", category: "salud", source: "com.galicia", app_name: "Galicia", raw: "Tu compra de $ 8.900,00 en FARMACITY fue aprobada.", status: "pending" });
      add({ ts: at(0, 18, 20), amount: 5000, merchant: "Juan Pérez", category: "ingresos", type: "ingreso", source: "com.mercadopago.wallet", app_name: "Mercado Pago", raw: "Recibiste $ 5.000 de Juan Pérez", status: "pending" });
      add({ ts: at(0, 19, 47), amount: 3150, merchant: "", category: "otros", source: "com.brubank", app_name: "Brubank", raw: "Movimiento por $ 3.150 en tu cuenta", status: "pending", doubtful: true });
      add({ ts: at(0, 11, 5), amount: 24990, merchant: "Mercado Libre", category: "compras", source: "com.mercadolibre", app_name: "Mercado Libre", raw: "¡Listo! Compraste Sartén de hierro. Pagaste $ 24.990", status: "pending" });
      add({ ts: at(0, 1, 30), amount: 12000, type: "ingreso", merchant: "Propina", category: "propinas", source: "manual", app_name: "", status: "approved" });
      add({ ts: at(-1, 21, 10), amount: 18200, merchant: "Edenor", category: "servicios", source: "com.galicia", app_name: "Galicia", raw: "Se debitó $ 18.200 de Edenor", status: "pending" });
      const lugares = [["Carrefour", "super"], ["Coto", "super"], ["PedidosYa", "comida"], ["YPF", "transporte"], ["SUBE", "transporte"], ["Farmacity", "salud"], ["Netflix", "servicios"], ["Mercado Libre", "compras"], ["Parrilla Don Julio", "comida"], ["Cine Hoyts", "ocio"]];
      for (let d = 1; d < now.getDate(); d++) {
        const n = (d * 7) % 4;
        for (let k = 0; k <= n; k++) {
          const [mer, c] = lugares[(d * 3 + k * 5) % lugares.length];
          add({ ts: at(-(now.getDate() - d), 10 + k * 3, 15), amount: 1500 + ((d * 937 + k * 4111) % 28000), merchant: mer, category: c, source: "com.mercadopago.wallet", app_name: "Mercado Pago", status: d === now.getDate() - 1 && k === 0 ? "pending" : "approved" });
        }
        if (d === 5) add({ ts: at(-(now.getDate() - d), 9, 0), amount: 650000, type: "ingreso", merchant: "Sueldo", category: "ingresos", source: "com.galicia", app_name: "Galicia", status: "approved" });
      }
      db.apps = {
        "com.mercadopago.wallet": { label: "Mercado Pago", enabled: true, financial: true, count: 41 },
        "com.galicia": { label: "Galicia", enabled: true, financial: true, count: 12 },
        "ar.com.bancar.uala": { label: "Ualá", enabled: true, financial: true, count: 6 },
        "com.brubank": { label: "Brubank", enabled: true, financial: true, count: 2 },
        "com.ubercab": { label: "Uber", enabled: true, financial: false, count: 3 },
        "com.whatsapp": { label: "WhatsApp", enabled: false, financial: false, count: 1 },
      };
      ls.set(KEY, JSON.stringify(db));
    }
    const save = () => ls.set(KEY, JSON.stringify(db));
    return {
      list: (f, t) => JSON.stringify(db.movs.filter((m) => m.ts >= f && m.ts < t).sort((a, b) => b.ts - a.ts)),
      pending: () => JSON.stringify(db.movs.filter((m) => m.status === "pending").sort((a, b) => b.ts - a.ts)),
      add: (j) => { const o = JSON.parse(j); o.id = db.seq++; db.movs.push(o); save(); return o.id; },
      update: (j) => { const o = JSON.parse(j); const i = db.movs.findIndex((m) => m.id === o.id); if (i >= 0) db.movs[i] = Object.assign(db.movs[i], o); save(); },
      setStatus: (j, s) => { JSON.parse(j).forEach((id) => { const m = db.movs.find((x) => x.id === id); if (m) m.status = s; }); save(); },
      remove: (id) => { db.movs = db.movs.filter((m) => m.id !== id); save(); },
      apps: () => JSON.stringify(db.apps),
      saveApps: (j) => { db.apps = JSON.parse(j); save(); },
      settings: () => JSON.stringify(db.settings),
      saveSettings: (j) => { db.settings = JSON.parse(j); save(); },
      listenerEnabled: () => !location.hash.includes("sinpermiso"),
      canNotify: () => true,
      exportBackup: () => "Descargas/Comanda/comanda-respaldo.json",
      exportCsv: (n) => "Descargas/Comanda/" + n,
      pickBackup: () => toast("En el teléfono se abre el selector de archivos"),
      wipe: () => { db.movs = []; save(); },
      version: () => "vista previa",
    };
  }

  ir("hoy");
  if (!api.settings().guia) setTimeout(() => guia("inicio"), 700);
})();
