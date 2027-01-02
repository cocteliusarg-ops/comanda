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
    { id: "familia", n: "Familia y envíos", c: "#E7C3D9" },
    { id: "transferencias", n: "Transferencias", c: "#C5CBDA" },
    { id: "otros", n: "Otros", c: "#D8CEC1" },
    { id: "ingresos", n: "Ingresos", c: "#9ED9B8", ing: true },
    { id: "propinas", n: "Propinas", c: "#E9C77E", ing: true },
  ];
  // Bancos, billeteras y cripto de Argentina (dic. 2026). HSBC pasó a Galicia Más; Itaú pasó a Macro.
  // Si falta alguno, la persona lo agrega con "¿Otra que no está?".
  const B = (id, n, g, k, cur) => ({ id, n, g, k, cur: cur || "ARS" });
  const BANCOS = [
    B("efectivo", "Efectivo", "efectivo", []),
    B("mp", "Mercado Pago", "billetera", ["mercadopago", "mercado pago", "mercadolibre", "mercado libre"]),
    B("uala", "Ualá", "billetera", ["uala", "bancar"]),
    B("brubank", "Brubank", "billetera", ["brubank"]),
    B("naranjax", "Naranja X", "billetera", ["naranja"]),
    B("personalpay", "Personal Pay", "billetera", ["personalpay", "personal pay"]),
    B("prex", "Prex", "billetera", ["prex"]),
    B("clarope", "Claro Pay", "billetera", ["claro pay", "claropay"]),
    B("astropay", "AstroPay", "billetera", ["astropay"]),
    B("cuentadni", "Cuenta DNI", "billetera", ["cuenta dni"]),
    B("openbank", "Openbank", "billetera", ["openbank"]),
    B("wilobank", "Wilobank", "billetera", ["wilobank"]),
    B("reba", "Reba", "billetera", ["reba"]),
    B("voii", "Voii", "billetera", ["voii"]),
    B("binance", "Binance", "cripto", ["binance"], "USDT"),
    B("lemon", "Lemon", "cripto", ["lemon"]),
    B("belo", "Belo", "cripto", ["belo"]),
    B("ripio", "Ripio", "cripto", ["ripio"]),
    B("buenbit", "Buenbit", "cripto", ["buenbit"]),
    B("fiwind", "Fiwind", "cripto", ["fiwind"]),
    B("cocos", "Cocos", "cripto", ["cocos"]),
    B("galicia", "Galicia", "banco", ["galicia"]),
    B("galiciamas", "Galicia Más (ex HSBC)", "banco", ["galicia mas", "galiciamas", "hsbc"]),
    B("santander", "Santander", "banco", ["santander"]),
    B("bbva", "BBVA", "banco", ["bbva", "frances"]),
    B("macro", "Macro", "banco", ["macro"]),
    B("nacion", "Banco Nación", "banco", ["nacion", "bna"]),
    B("provincia", "Banco Provincia", "banco", ["provincia", "bapro"]),
    B("ciudad", "Banco Ciudad", "banco", ["bancociudad", "banco ciudad"]),
    B("patagonia", "Banco Patagonia", "banco", ["patagonia"]),
    B("icbc", "ICBC", "banco", ["icbc"]),
    B("credicoop", "Credicoop", "banco", ["credicoop"]),
    B("supervielle", "Supervielle", "banco", ["supervielle"]),
    B("comafi", "Comafi", "banco", ["comafi"]),
    B("hipotecario", "Hipotecario", "banco", ["hipotecario"]),
    B("bind", "BIND Banco Industrial", "banco", ["bind", "industrial"]),
    B("columbia", "Banco Columbia", "banco", ["columbia"]),
    B("delsol", "Banco del Sol", "banco", ["banco del sol", "bancodelsol"]),
    B("bancor", "Bancor (Córdoba)", "banco", ["bancor", "cordoba"]),
    B("santafe", "Banco de Santa Fe", "banco", ["bancosantafe", "banco santa fe"]),
    B("entrerios", "Banco de Entre Ríos", "banco", ["entre rios", "bersa"]),
    B("municipal", "Banco Municipal de Rosario", "banco", ["municipal"]),
    B("bpn", "BPN (Neuquén)", "banco", ["bpn", "neuquen"]),
    B("chubut", "Banco del Chubut", "banco", ["chubut"]),
    B("sanjuan", "Banco San Juan", "banco", ["san juan"]),
    B("santacruz", "Banco Santa Cruz", "banco", ["santa cruz"]),
    B("tdf", "Banco Tierra del Fuego", "banco", ["tierra del fuego", "bancotdf"]),
    B("lapampa", "Banco de La Pampa", "banco", ["pampa"]),
    B("corrientes", "Banco de Corrientes", "banco", ["corrientes"]),
    B("chaco", "Nuevo Banco del Chaco", "banco", ["chaco"]),
    B("formosa", "Banco de Formosa", "banco", ["formosa"]),
    B("rioja", "Banco Rioja", "banco", ["rioja"]),
  ];
  const BANCO = Object.fromEntries(BANCOS.map((b) => [b.id, b]));
  const TINTES = [
    "linear-gradient(135deg,#3A1618 0%,#160D0F 100%)",
    "linear-gradient(135deg,#3B3020 0%,#15110C 100%)",
    "linear-gradient(135deg,#2B2833 0%,#100F14 100%)",
    "linear-gradient(135deg,#1F2E27 0%,#0E1311 100%)",
    "linear-gradient(135deg,#33242D 0%,#120D11 100%)",
    "linear-gradient(135deg,#232A36 0%,#0D1015 100%)",
  ];
  const nueva = (id, n) => ({ id, n: n || (BANCO[id] ? BANCO[id].n : id), cur: BANCO[id] ? BANCO[id].cur : "ARS", initial: 0, since: 0, set: false });
  const curDe = (id) => { const c = api.settings().accounts.find((x) => x.id === id); return (c && c.cur) || (BANCO[id] ? BANCO[id].cur : "ARS"); };
  const CUENTAS_BASE = ["efectivo", "mp", "brubank", "galicia", "patagonia"].map((id) => nueva(id));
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
      const s = Object.assign({ reminder: true, reminderTime: "22:00", budget: 0, readAll: false, lock: true, secure: false, guia: 0, fijos: [], pagos: {}, metas: [], topes: {}, reglas: {}, subsNo: [], nombre: "", avisoFijos: true, avisoDias: 3, dolar: "blue" }, JSON.parse(A.settings() || "{}"));
      if (!Array.isArray(s.accounts) || !s.accounts.length) s.accounts = CUENTAS_BASE.map((c) => Object.assign({}, c));
      s.accounts = s.accounts.filter((c) => !(c.id === "banco" && !c.set)); // la cuenta genérica vieja, si no se usó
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
  const money = (v, cur) => (cur === "USD" ? "U$S " + (entero(v) ? fmtNum0 : fmtNum2).format(v)
    : cur === "USDT" ? "USDT " + (entero(v) ? fmtNum0 : fmtNum2).format(v)
    : (entero(v) ? fmtARS0 : fmtARS2).format(v));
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
    const movs = api.list(desde, Date.now() + 3650 * DAY).filter((m) => m.status === "approved");
    return set.accounts.map((c) => {
      let v = Number(c.initial) || 0;
      const cur = c.cur || (BANCO[c.id] ? BANCO[c.id].cur : "ARS");
      c = Object.assign({}, c, { cur });
      movs.forEach((m) => {
        if ((m.account || "") !== c.id || m.ts < (c.since || 0) || m.currency !== cur) return;
        v += m.type === "ingreso" ? m.amount : -m.amount;
      });
      return Object.assign({}, c, { saldo: Math.round(v * 100) / 100 });
    });
  }
  const nombreCuenta = (id) => { const c = api.settings().accounts.find((x) => x.id === id); return c ? c.n : ""; };

  const valor = (m, cur) => (cur === "ARS" ? (m.currency === "ARS" ? m.amount : m.ars || 0) : m.currency === cur && !m.ars ? m.amount : 0);
  const sumar = (movs, type, cur = "ARS") => movs.filter((m) => m.type === type && m.status !== "discarded" && m.category !== "traspaso").reduce((s, m) => s + valor(m, cur), 0);

  // Une las dos patas de un traspaso en un solo elemento
  function agrupar(movs) {
    const out = [], vistos = {};
    movs.forEach((m) => {
      if (!m.pair) { out.push(m); return; }
      if (vistos[m.pair]) {
        const t = vistos[m.pair];
        t._ids.push(m.id);
        if (m.type === "gasto") { t._desde = m.account; t.amount = m.amount; t.currency = m.currency; } else t._hacia = m.account;
        const ing = m.type === "ingreso" ? m : null;
        if (ing && ing.currency !== t.currency) t._entra = money(ing.amount, ing.currency);
        if (!ing && t._ing && t._ing.currency !== m.currency) t._entra = money(t._ing.amount, t._ing.currency);
        return;
      }
      const t = Object.assign({}, m, { _ids: [m.id], _tras: true, _ing: m.type === "ingreso" ? m : null, _desde: m.type === "gasto" ? m.account : "", _hacia: m.type === "ingreso" ? m.account : "" });
      vistos[m.pair] = t;
      out.push(t);
    });
    return out;
  }
  const rutaTraspaso = (t) => `${nombreCuenta(t._desde) || "Otra cuenta"} → ${nombreCuenta(t._hacia) || "otra cuenta"}${t._entra ? " (" + t._entra + ")" : ""}`;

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
    else if (st.tab === "bancos") s.innerHTML = vistaBancos();
    else s.innerHTML = vistaAjustes();
    enlazar();
  }

  // ---------------- HOY ----------------
  function vistaHoy() {
    marcarPagosSolos();
    const hoy = dayStart(Date.now());
    const movs = api.list(hoy, hoy + DAY);
    const pend = api.pending();
    const set = api.settings();
    const gastoHoy = sumar(movs, "gasto");
    const usdHoy = sumar(movs, "gasto", "USD");
    const ingHoy = sumar(movs, "ingreso");
    const pendGasto = pend.filter((m) => m.type === "gasto" && m.currency === "ARS" && m.category !== "traspaso").reduce((s, m) => s + m.amount, 0);
    const pendItems = agrupar(pend);
    const aprobHoy = movs.filter((m) => m.status === "approved");
    const sinPermiso = !(A.listenerEnabled ? A.listenerEnabled() : true);
    if (!set.completa) return vistaHoySimple({ hoy, pend, pendItems, aprobHoy, sinPermiso, set });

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
    const totalSaldo = cs.filter((c) => c.cur === "ARS").reduce((a, c) => a + c.saldo, 0);
    const totalUsdt = cs.filter((c) => c.cur === "USDT").reduce((a, c) => a + c.saldo, 0);
    const saldoHTML = algunSaldo
      ? `<section class="saldo"><div class="saldo-top"><small>Saldo disponible</small><strong>${money(totalSaldo)}</strong></div>
          ${totalUsdt ? `<div class="ahorro-usdt">Ahorro en cripto <b>${money(totalUsdt, "USDT")}</b></div>` : ""}
          ${mazoHTML(cs, "hoy", true)}</section>`
      : `<section class="saldo"><div class="saldo-top"><small>Saldo disponible</small></div>
          <p style="margin:6px 0 0;color:var(--tinta-suave);font-size:14px">Dime cuánto tienes hoy en cada banco y billetera, y lo llevo al día con cada movimiento.</p>
          <button class="btn chico fuego" data-act="saldo">Cargar mi saldo</button></section>`;
    const apk = st.apkNueva ? `<section class="aviso-act"><div><b>Hay una versión nueva de Comanda</b><small>Versión ${esc(st.apkNueva)}. Se instala encima y no borra nada.</small></div><button class="btn chico fuego" data-act="instalar">Instalar</button></section>` : "";
    const ven = vencenPronto();
    const venHTML = pendientesHTML();
    const tc = topesCerca();
    const topeHTML = tc.length ? `<section class="vence tope ${tc[0].pct >= 100 ? "pasado" : ""}">
      <div><b>${esc(cat(tc[0].id).n)}: ${tc[0].pct >= 100 ? "pasaste el tope del mes" : `llevas el ${Math.floor(tc[0].pct)}% del tope`}</b><small>${money(Math.round(tc[0].v))} de ${money(tc[0].t)}${tc.length > 1 ? `, y ${tc.length - 1} ${tc.length === 2 ? "categoría más" : "categorías más"} cerca del tope` : ""}</small></div>
      <button class="btn chico" data-act="verMes">Ver</button>
    </section>` : "";
    let html = (window.Android ? "" : `<p class="demo">Vista previa con datos de ejemplo. En el teléfono verás tus pagos reales.</p>`) + `<header class="hoy-head">
      <button class="guia-btn" data-act="guia" aria-label="Preguntarle a Comandita">${CARA}</button>
      <div class="saludo">${esc(saludo())}${set.nombre ? "" : ` <button class="link" data-act="nombre">¿Cómo te llamo?</button>`}</div>
      <div class="fecha">${esc(capital(fechaLarga(Date.now())))}</div>
      <div class="total-hoy">
        <span class="lbl">Gastos de hoy</span>
        <span class="big" id="totalHoy" data-v="${st._ultimoTotal || 0}">${money(Math.round(st._ultimoTotal || 0))}</span>
        ${usdHoy > 0 ? `<span class="usd">y ${money(usdHoy, "USD")}</span>` : ""}
      </div>
      ${presu}
      <div class="chips-hoy">
        <span class="chip-dato">${pend.length ? `<b>${pendItems.length}</b> por despachar${pendGasto ? ` <b>${money(pendGasto)}</b>` : ""}` : "Nada por despachar"}</span>
        ${ingHoy ? `<span class="chip-dato verde">Entraron <b>${money(ingHoy)}</b></span>` : ""}
      </div>
      ${saldoHTML}
    </header>${apk}${venHTML}${topeHTML}`;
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

    html += rielHTML(pend, pendItems, hoy, aprobHoy);

    html += `<div class="seccion-t bloque"><h2>Cierre de caja</h2><span>Lo aprobado hoy</span></div>`;
    if (!aprobHoy.length) {
      html += `<div class="recibo"><div class="vacio-lista">Todavía no despachas nada hoy.</div></div>`;
    } else {
      html += `<div class="recibo">`;
      agrupar(aprobHoy).forEach((m) => {
        if (m._tras) {
          html += `<button class="linea-r" style="width:100%;text-align:left" data-tras="${m._ids.join(",")}">
          <span class="h">${hora(m.ts)}</span><span class="n">${esc(rutaTraspaso(m))}</span><span class="pts"></span>
          <span class="m tras">${money(m.amount, m.currency)}</span></button>`;
          return;
        }
        html += `<button class="linea-r" style="width:100%;text-align:left" data-edit="${m.id}">
          <span class="h">${hora(m.ts)}</span><span class="n">${esc(m.merchant || cat(m.category).n)}</span><span class="pts"></span>
          <span class="m ${m.type === "ingreso" ? "mas" : ""}">${m.type === "ingreso" ? "+" : ""}${money(m.amount, m.currency)}</span></button>`;
      });
      const g = sumar(aprobHoy, "gasto");
      html += `<div class="tot"><span>Total despachado</span><span>${money(g)}</span></div></div>`;
    }
    return html;
  }

  function rielHTML(pend, pendItems, hoy, aprobHoy, titulo) {
    let html = "";
    html += `<div class="seccion-t col"><h2>${titulo || "Comandas"}</h2>${pend.length ? `<span>Desliza a la derecha para despachar o a la izquierda para descartar</span>` : ""}</div>`;
    if (!pend.length) {
      html += `<div class="vacio-riel"><b>Riel limpio</b>${aprobHoy.length ? "Ya despachaste todo lo de hoy." : "Cuando pagues algo, la comanda aparece aquí."}</div>`;
    } else {
      html += `<section class="riel" id="riel">`;
      let grupo = null, primera = false;
      pendItems.forEach((m) => {
        const g = dayStart(m.ts) === hoy ? "Hoy" : dayStart(m.ts) === addDays(hoy, -1) ? "Ayer" : new Date(m.ts).toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "short" });
        if (g !== grupo && !(g === "Hoy" && grupo === null)) html += `<div class="grupo-dia">De ${esc(g.toLowerCase())}</div>`;
        grupo = g;
        html += m._tras ? traspasoHTML(m, !primera) : ticketHTML(m, false, !primera);
        primera = true;
      });
      html += `</section>
      <div class="despachar-todo"><button class="btn fuego" data-act="todo">Despachar todas (${pendItems.length})</button></div>`;
    }

    return html;
  }

  // Hoy simple: saldo, dónde está la plata y la lista de movimientos
  function vistaHoySimple({ hoy, pend, pendItems, aprobHoy, sinPermiso, set }) {
    const cs = saldos();
    const ids = new Set(cs.map((c) => c.id));
    const d = new Date(), ini = monthStart(d.getFullYear(), d.getMonth());
    const todos = api.list(0, Date.now() + 3650 * DAY).filter((m) => m.status === "approved");
    const sinCta = todos.filter((m) => !ids.has(m.account || "") && m.currency === "ARS" && m.category !== "traspaso")
      .reduce((a, m) => a + (m.type === "ingreso" ? m.amount : -m.amount), 0);
    const pesos = cs.filter((c) => c.cur === "ARS").reduce((a, c) => a + c.saldo, 0) + sinCta;
    const otras = cs.filter((c) => c.cur !== "ARS" && c.saldo);
    const enPesosOtras = otras.reduce((a, c) => a + aPesos(c.saldo, c.cur), 0);
    const delMesOk = todos.filter((m) => m.ts >= ini);
    const entro = sumar(delMesOk, "ingreso"), salio = sumar(delMesOk, "gasto");
    const signo = (v, cur) => (v < 0 ? "−" : "") + money(Math.abs(v), cur);
    const apk = st.apkNueva ? `<section class="aviso-act"><div><b>Hay una versión nueva de Comanda</b><small>Versión ${esc(st.apkNueva)}. Se instala encima y no borra nada.</small></div><button class="btn chico fuego" data-act="instalar">Instalar</button></section>` : "";
    let html = (window.Android ? "" : `<p class="demo">Vista previa con datos de ejemplo. En el teléfono verás tus pagos reales.</p>`) + `<header class="hoy-head simple">
      <button class="guia-btn linea" data-act="guia" aria-label="Preguntarle a Comandita"><svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 1 3.2 6.4L4 20l1.1-3.6A7.9 7.9 0 0 1 4 12z"/><path d="M9.8 9.6a2.3 2.3 0 0 1 4.4.9c0 1.5-2.2 1.9-2.2 3.1"/><path d="M12 16.5h.01"/></svg></button>
      <div class="saludo">${esc(saludo())}${set.nombre ? "" : ` <button class="link" data-act="nombre">¿Cómo te llamo?</button>`}</div>
      <div class="s-saldo ${pesos < 0 ? "neg" : "pos"}"><small>Tu saldo</small><strong>${signo(pesos)}</strong>
        <span>${pesos < 0 ? "Estás en negativo" : "Estás en positivo"}${otras.length ? `, y tienes ${otras.map((c) => signo(c.saldo, c.cur)).join(" y ")} aparte${enPesosOtras ? ` (unos ${money(Math.round(enPesosOtras))})` : ""}` : ""}</span></div>
      <div class="s-mes"><div><small>Entró este mes</small><b class="mas">+${money(entro)}</b></div><div><small>Salió este mes</small><b class="menos">−${money(salio)}</b></div></div>
    </header>${apk}`;
    if (sinPermiso) html += `<section class="permiso"><h3>Déjame leer tus avisos de pago</h3>
      <p>Así anoto solo lo que pagas con Mercado Pago, tu banco o tu tarjeta. Los datos se quedan en este teléfono.</p>
      <div class="fila"><button class="btn fuego" data-act="permiso">Dar permiso</button><button class="btn chico" data-act="ficha">Abrir ficha de la app</button></div></section>`;
    if (pend.length) html += rielHTML(pend, pendItems, hoy, aprobHoy, "Por revisar") + `<p class="s-nota">Lo que llega de tus avisos se suma a tu saldo cuando lo despachas.</p>`;
    html += `<div class="seccion-t bloque"><h2>Dónde está tu plata</h2><button class="link" data-act="saldo">Ajustar</button></div>
      <div class="lista s-ctas">${(cs.some((c) => c.set || c.saldo) ? cs.filter((c) => c.set || c.saldo) : cs).map((c) => `<button class="s-cta" data-tarjeta="${esc(c.id)}"><span>${esc(c.n)}</span><b class="${c.saldo < 0 ? "menos" : ""}">${signo(c.saldo, c.cur)}</b></button>`).join("")}
      ${Math.abs(sinCta) > 0.004 ? `<div class="s-cta"><span>Sin cuenta elegida</span><b class="${sinCta < 0 ? "menos" : ""}">${signo(sinCta)}</b></div>` : ""}</div>`;
    const lista = agrupar(todos.filter((m) => m.ts >= addDays(hoy, -30))).slice(0, 120);
    html += `<div class="seccion-t bloque"><h2>Movimientos</h2><span>Últimos 30 días</span></div>`;
    if (!lista.length) html += `<div class="lista"><div class="vacio-lista">Toca el botón <b>+</b> de abajo para anotar lo que entra o lo que gastas.</div></div>`;
    else {
      html += `<div class="lista s-movs">`;
      let grupo = null;
      lista.forEach((m) => {
        const g = dayStart(m.ts) === hoy ? "Hoy" : dayStart(m.ts) === addDays(hoy, -1) ? "Ayer" : capital(new Date(m.ts).toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "short" }));
        if (g !== grupo) html += `<div class="s-dia">${esc(g)}</div>`;
        grupo = g;
        html += movHTML(m);
      });
      html += `</div><div class="pad bloque"><button class="btn ancho" data-act="verMes">Ver el mes completo</button></div>`;
    }
    html += pendientesHTML();
    st._totalPendiente = 0;
    return `<div class="h8">${html}</div>`;
  }

  function ticketHTML(m, nuevo, conClip) {
    const c = cat(m.category);
    return `<article class="ticket ${m.type === "ingreso" ? "ingreso" : ""} ${nuevo ? "entra" : ""}" data-id="${m.id}" data-ids="${m.id}" style="--giro:${giro(m.id)}deg">
      ${conClip ? `<div class="clip"></div>` : ""}
      <div class="pista der">Despachar</div><div class="pista izq">Descartar</div>
      <div class="t-head"><span class="app">${esc(m.app_name || (m.source === "manual" ? "A mano" : m.source))}</span><span>${hora(m.ts)}</span></div>
      <div class="t-amount">${money(m.amount, m.currency)}</div>
      ${m.ars ? `<div class="t-equiv">Equivale a ${money(m.ars)}</div>` : ""}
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

  function traspasoHTML(t, conClip) {
    return `<article class="ticket traspaso" data-id="${t._ids[0]}" data-ids="${t._ids.join(",")}" data-trasp="1" style="--giro:${giro(t._ids[0])}deg">
      ${conClip ? `<div class="clip"></div>` : ""}
      <div class="pista der">Despachar</div><div class="pista izq">Separar</div>
      <div class="t-head"><span class="app">Traspaso entre tus cuentas</span><span>${hora(t.ts)}</span></div>
      <div class="t-amount">${money(t.amount, t.currency)}</div>
      <div class="t-merchant">${esc(rutaTraspaso(t))}</div>
      <div class="t-raya"></div>
      <div class="t-foot">
        <span class="cat" style="--c:#C9A15A">Solo mueve saldo</span>
        <span class="acciones">
          <button class="accion no" data-no="${t._ids[0]}" aria-label="Separar: no es un traspaso"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
          <button class="accion si" data-si="${t._ids[0]}" aria-label="Despachar"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7"/></svg></button>
        </span>
      </div>
      <div class="stamp ok">DESPACHADO</div><div class="stamp fuera" hidden>SEPARADO</div>
    </article>`;
  }

  // "No es un traspaso": vuelven a ser dos comandas separadas
  function separar(ids) {
    const all = api.pending().concat(api.list(0, Date.now() + DAY));
    ids.forEach((id) => {
      const m = all.find((x) => x.id === id);
      if (m) api.update({ id, pair: "", category: m.type === "ingreso" ? "ingresos" : "transferencias" });
    });
  }

  // una tarjeta por pantalla: se pasa deslizando de lado
  function mazoHTML(cs, clave, mini) {
    const n = cs.length;
    const i0 = Math.min((st.mazo && st.mazo[clave]) || 0, Math.max(n - 1, 0));
    return `<div class="mazo ${mini ? "mini" : ""}" data-mazo="${clave}">
      <div class="mazo-pista" role="list" aria-label="Tus cuentas">${cs.map((c, i) => `<div class="mazo-hoja" role="listitem" aria-label="${i + 1} de ${n}">${tarjetaHTML(c, i, mini)}</div>`).join("")}</div>
      ${n > 1 ? `<div class="mazo-puntos">${cs.map((c, i) => `<button class="punto ${i === i0 ? "on" : ""}" data-punto="${i}" aria-label="Ver ${esc(c.n)}"></button>`).join("")}</div>` : ""}
    </div>`;
  }

  function enlazarMazo(m) {
    const pista = m.querySelector(".mazo-pista");
    const clave = m.dataset.mazo;
    const puntos = [...m.querySelectorAll(".punto")];
    st.mazo = st.mazo || {};
    const ancho = () => pista.clientWidth || 1;
    const i0 = Math.min(st.mazo[clave] || 0, pista.children.length - 1);
    if (i0 > 0) pista.scrollLeft = i0 * ancho();
    pista.addEventListener("scroll", () => {
      const i = Math.round(pista.scrollLeft / ancho());
      if (st.mazo[clave] !== i) {
        st.mazo[clave] = i;
        puntos.forEach((p, k) => p.classList.toggle("on", k === i));
      }
    }, { passive: true });
    puntos.forEach((p) => p.onclick = () => pista.scrollTo({ left: Number(p.dataset.punto) * ancho(), behavior: "smooth" }));
  }

  function tarjetaHTML(c, i, mini) {
    const b = BANCO[c.id];
    const tipo = c.id === "efectivo" ? "Billetes y monedas" : b ? (b.g === "banco" ? "Banco" : b.g === "cripto" ? "Cripto, en " + (c.cur || b.cur) : "Billetera") : "Cuenta";
    return `<button class="tarjeta ${mini ? "mini" : ""} ${c.id === "efectivo" ? "papel" : ""}" style="--fondo:${TINTES[i % TINTES.length]}" data-tarjeta="${esc(c.id)}">
      <span class="t1">${esc(c.n)}</span><span class="t2">${esc(tipo)}</span>
      <span class="chip-oro"></span>
      <span class="t3 ${c.set && c.saldo < 0 ? "neg" : ""}">${c.set || c.saldo ? money(c.saldo, c.cur) : "Sin saldo"}</span>
    </button>`;
  }

  // sellar y sacar del riel una comanda
  function despachar(id, status, silencio) {
    const el = document.querySelector(`.ticket[data-id="${id}"]`);
    const ids = el && el.dataset.ids ? el.dataset.ids.split(",").map(Number) : [id];
    const esTras = el && el.dataset.trasp;
    if (esTras && status === "discarded") separar(ids); else api.setStatus(ids, status);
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
              if (esTras && status === "discarded") toast("Separé el traspaso en dos comandas");
              else toast(status === "approved" ? "Despachada" : "Descartada", "Deshacer", () => { api.setStatus(ids, "pending"); refrescarHoy(); });
            }
          }, 320);
        }, 260);
      }, 380);
    });
  }

  async function despacharTodas() {
    const firsts = Array.from(document.querySelectorAll(".ticket")).map((t) => Number(t.dataset.id));
    const ids = [].concat(...Array.from(document.querySelectorAll(".ticket")).map((t) => t.dataset.ids.split(",").map(Number)));
    if (!ids.length) return;
    const btn = $('[data-act="todo"]');
    if (btn) btn.disabled = true;
    const ps = firsts.map((id, i) => new Promise((r) => setTimeout(() => despachar(id, "approved", true).then(r), i * 90)));
    await Promise.all(ps);
    vib([20, 40, 30]);
    refrescarHoy();
    toast(firsts.length === 1 ? "Despachaste 1 comanda" : `Despachaste ${firsts.length} comandas`, "Deshacer", () => { api.setStatus(ids, "pending"); refrescarHoy(); });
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
      if (el.dataset.trasp) abrirTraspaso(el.dataset.ids.split(",").map(Number)); else abrirEditor(id);
    });
  }

  // ---------------- MES ----------------
  function vistaMes() {
    marcarPagosSolos();
    const ini = monthStart(st.mesY, st.mesM), fin = monthStart(st.mesY, st.mesM + 1);
    const movs = api.list(ini, fin);
    const ok = movs.filter((m) => m.status === "approved");
    const pend = movs.filter((m) => m.status === "pending");
    const gasto = sumar(ok, "gasto"), ing = sumar(ok, "ingreso"), usd = sumar(ok, "gasto", "USD");
    const pendG = sumar(pend, "gasto");
    const nombreMes = new Date(ini).toLocaleDateString("es-AR", { month: "long", year: "numeric" });
    const esActual = dayStart(Date.now()) >= ini && dayStart(Date.now()) < fin;
    const diasCorridos = esActual ? new Date().getDate() : new Date(st.mesY, st.mesM + 1, 0).getDate();
    if (ini > dayStart(Date.now())) return vistaMesFuturo(nombreMes);

    // gasto por día
    const dias = new Date(st.mesY, st.mesM + 1, 0).getDate();
    const porDia = new Array(dias + 1).fill(0);
    ok.forEach((m) => { if (m.type === "gasto" && m.category !== "traspaso") porDia[new Date(m.ts).getDate()] += valor(m, "ARS"); });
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
    ok.filter((m) => m.type === "gasto" && m.category !== "traspaso" && valor(m, "ARS") > 0).forEach((m) => (porCat[m.category] = (porCat[m.category] || 0) + valor(m, "ARS")));
    const cats = Object.entries(porCat).sort((a, b) => b[1] - a[1]);
    const topCat = cats.length ? cats[0][1] : 1;

    // comercios
    const porCom = {};
    ok.filter((m) => m.type === "gasto" && m.category !== "traspaso" && valor(m, "ARS") > 0 && m.merchant).forEach((m) => {
      const k = m.merchant.trim();
      porCom[k] = porCom[k] || { n: k, v: 0, veces: 0, c: m.category };
      porCom[k].v += valor(m, "ARS"); porCom[k].veces++;
    });
    const coms = Object.values(porCom).sort((a, b) => b.v - a.v).slice(0, 5);

    let html = `<header class="mes-head">
      <div class="mes-nav">
        <button class="flecha" data-mes="-1" aria-label="Mes anterior"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
        <h1>${esc(capital(nombreMes))}</h1>
        <button class="flecha" data-mes="1" aria-label="Mes siguiente" ${ini >= monthStart(new Date().getFullYear(), new Date().getMonth() + 12) ? "disabled" : ""}><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
      </div>
      <div class="cifras">
        <div class="cifra grande"><small class="prom">Promedio por día<br><b>${money(Math.round(gasto / Math.max(1, diasCorridos)))}</b></small><small>Gastaste</small><strong>${money(gasto)}</strong>${usd ? `<small>y ${money(usd, "USD")}</small>` : ""}</div>
        <div class="cifra"><small>Entró</small><strong class="verde">${money(ing)}</strong></div>
        <div class="cifra"><small>Balance</small><strong class="${ing - gasto >= 0 ? "verde" : "rojo"}">${money(ing - gasto)}</strong></div>
      </div>
      ${pendG ? `<p class="nota-pend">Faltan por despachar ${pend.length} comandas por ${money(pendG)}. No entran en estas cuentas hasta que las apruebes.</p>` : ""}
    </header>
    ${resumenHTML(st.mesY, st.mesM, gasto, ing, diasCorridos, cats)}
    <div class="pad"><button class="buscar-btn" data-act="buscador"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>Buscar un pago, un comercio o un monto</button></div>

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
      <div class="lista">${delDia.length ? agrupar(delDia).map(movHTML).join("") : `<div class="vacio-lista">Sin movimientos ese día.</div>`}</div>`;
    }

    if (esActual) html += subsHTML();
    html += pagosMesHTML(st.mesY, st.mesM);
    html += `<div class="seccion-t bloque"><h2>En qué se fue</h2></div>`;
    if (!cats.length) html += `<div class="lista"><div class="vacio-lista">Cuando despaches comandas, aquí verás en qué gastas.</div></div>`;
    else {
      const topes = api.settings().topes || {};
      html += `<div class="barras">` + cats.map(([id, v]) => {
        const c = cat(id), t = topes[id] || 0;
        if (t) {
          const pct = (v / t) * 100;
          return `<div class="barra-cat con-tope ${pct >= 100 ? "pasado" : pct >= 80 ? "cerca" : ""}" style="--c:${c.c}"><span class="nom">${esc(c.n)}</span><span class="val">${money(v)}<small>de ${money(t)}</small></span><div class="riel-b"><i style="width:${Math.min(100, pct)}%"></i></div></div>`;
        }
        return `<div class="barra-cat" style="--c:${c.c}"><span class="nom">${esc(c.n)}</span><span class="val">${money(v)}<small>${Math.round((v / gasto) * 100)}%</small></span><div class="riel-b"><i style="width:${(v / topCat) * 100}%"></i></div></div>`;
      }).join("") + `</div>`;
    }
    html += `<div class="pad" style="margin-top:12px"><button class="btn ancho" data-act="topes">${Object.keys(api.settings().topes || {}).length ? "Cambiar los topes del mes" : "Poner topes por categoría"}</button></div>`;
    html += propinasHTML(st.mesY, st.mesM);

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
    if (m._tras) return `<button class="mov ${m.status === "pending" ? "pend" : ""}" style="--c:#C9A15A" data-tras="${m._ids.join(",")}">
      <span class="pt"></span><span class="tx"><b>Traspaso</b><small>${hora(m.ts)}, ${esc(rutaTraspaso(m))}</small></span>
      <span class="mn tras">${money(m.amount, m.currency)}</span></button>`;
    const c = cat(m.category);
    return `<button class="mov ${m.status === "pending" ? "pend" : ""}" style="--c:${c.c}" data-edit="${m.id}">
      <span class="pt"></span>
      <span class="tx"><b>${esc(m.merchant || c.n)}</b><small>${hora(m.ts)}${m.account ? ", " + esc(nombreCuenta(m.account)) : ""}${m.status === "pending" ? ", por despachar" : ""}</small></span>
      <span class="mn ${m.type === "ingreso" ? "mas" : ""}">${m.type === "ingreso" ? "+" : "−"}${money(m.amount, m.currency)}</span>
    </button>`;
  }

  // ---------------- APPS ----------------
  function vistaBancos() {
    const cs = saldos();
    const total = cs.filter((c) => c.cur === "ARS").reduce((a, c) => a + c.saldo, 0);
    const usdt = cs.filter((c) => c.cur === "USDT").reduce((a, c) => a + c.saldo, 0);
    return `<div class="titulo-pag" style="position:relative"><h1>Mis bancos</h1>
      <p>Tu plata, cuenta por cuenta. Cuando pasas dinero de una a otra, lo anoto como traspaso y solo muevo el saldo.</p>
      <button class="guia-btn titulo" data-act="guia" aria-label="Preguntarle a Comandita">${CARA}</button></div>
    <div class="total-bancos"><small>Saldo en pesos</small><strong>${money(total)}</strong></div>
    ${usdt ? `<div class="total-bancos chico"><small>Ahorro en cripto${tasa("USDT") ? `<br><span class="eq">unos ${money(Math.round(usdt * tasa("USDT", "compra")))}</span>` : ""}</small><strong>${money(usdt, "USDT")}</strong></div>` : ""}
    ${mazoHTML(cs, "bancos", false)}
    <div class="pad fila-btn"><button class="btn fuego" data-act="saldo">Ajustar saldos</button><button class="btn" data-act="bancos">Agregar o quitar</button></div>
    <div class="pad" style="margin-top:10px"><button class="btn ancho" data-act="traspaso">Anotar un traspaso entre cuentas</button></div>
    ${metasHTML(cs)}
    <div class="seccion-t bloque col"><h2>Dólar hoy</h2><span>Lo uso para pasar a pesos lo que anotas en dólares o USDT</span></div>
    ${cotizHTML(usdt)}
    ${vistaApps(true)}`;
  }

  function vistaApps(dentro) {
    const apps = api.apps();
    const set = api.settings();
    const lista = Object.entries(apps).sort((a, b) => (b[1].enabled - a[1].enabled) || (b[1].count || 0) - (a[1].count || 0));
    const colores = ["#F0DC9E", "#F2BFA4", "#CFC3EE", "#A8DDD3", "#F2B8C6", "#A9D3EE", "#C6E2A6"];
    let html = `<div class="seccion-t bloque col"><h2>Apps que leo</h2><span>Cada app que te mandó un aviso con monto. Activa las tuyas y elige a qué cuenta van.</span></div>
    <div class="grupo" style="margin-top:0"><h3>Apps que mandaron montos</h3>`;
    if (!lista.length) html += `<div class="fila-a"><div class="tx"><b>Todavía ninguna</b><small>Cuando llegue el primer aviso de pago, la app aparece aquí sola.</small></div></div>`;
    lista.forEach(([pkg, a], i) => {
      const nombre = a.label || pkg;
      html += `<div class="fila-a">
        <span class="inicial" style="--c:${colores[i % colores.length]}">${esc(nombre.trim().charAt(0).toUpperCase())}</span>
        <div class="tx"><b>${esc(nombre)}</b><small>${a.count || 0} ${a.count === 1 ? "aviso con monto" : "avisos con monto"}${a.financial ? ", app de pagos" : ""}</small>
          <select class="select" style="margin-top:8px" data-appcta="${esc(pkg)}" aria-label="Cuenta de ${esc(nombre)}"><option value="" ${(a.account || defCuenta(pkg, nombre)) ? "" : "selected"}>Sin cuenta</option>${set.accounts.map((c) => `<option value="${esc(c.id)}" ${(a.account || defCuenta(pkg, nombre)) === c.id ? "selected" : ""}>Va a ${esc(c.n)}</option>`).join("")}</select></div>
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
    const nReglas = Object.keys(set.reglas || {}).length;
    return `<div class="titulo-pag" style="position:relative"><h1>Ajustes</h1><button class="guia-btn titulo" data-act="guia" aria-label="Preguntarle a Comandita">${CARA}</button></div>
    <div class="grupo"><h3>Personalizar</h3>
      <div class="fila-a"><div class="tx"><b>Tu nombre</b><small>Para saludarte arriba de Hoy.</small></div>
        <input class="campo campo-chico" data-set="nombre" maxlength="24" value="${esc(set.nombre || "")}" placeholder="Tu nombre" style="width:150px"></div>
      <div class="fila-a"><div class="tx"><b>Hoy completo</b><small>Muestra en Hoy las comandas, el cierre de caja y las tarjetas. Apagado, ves solo tu saldo, tus cuentas y tus movimientos.</small></div>
        <label class="switch"><input type="checkbox" data-set="completa" ${set.completa ? "checked" : ""} aria-label="Hoy completo"><i></i></label></div>
      <div class="fila-a"><div class="tx"><b>Categorías que aprendí</b><small>${nReglas ? `${nReglas} ${nReglas === 1 ? "comercio" : "comercios"} con la categoría que elegiste.` : "Cuando cambies la categoría de un comercio, la recuerdo para la próxima."}</small></div>
        ${nReglas ? `<button class="btn chico" data-act="olvidarReglas">Olvidar</button>` : ""}</div>
    </div>
    <div class="grupo"><h3>Seguridad</h3>
      <div class="fila-a"><div class="tx"><b>Bloquear con huella o PIN</b><small>${A.hasScreenLock && !A.hasScreenLock() ? "Tu teléfono no tiene bloqueo de pantalla. Actívalo en Ajustes del teléfono para usar esto." : "Te pide la huella, la cara o el PIN del teléfono al abrir Comanda."}</small></div>
        <label class="switch"><input type="checkbox" data-set="lock" ${set.lock ? "checked" : ""} aria-label="Bloquear con huella o PIN"><i></i></label></div>
      <div class="fila-a"><div class="tx"><b>Ocultar en recientes</b><small>Tapa la app en la lista de apps abiertas y no deja hacer capturas de pantalla.</small></div>
        <label class="switch"><input type="checkbox" data-set="secure" ${set.secure ? "checked" : ""} aria-label="Ocultar en recientes"><i></i></label></div>
    </div>
    <div class="grupo"><h3>Cuentas y saldo</h3>
      <div class="fila-a"><div class="tx"><b>${cs.length} cuentas</b><small>${cs.map((c) => esc(c.n)).join(", ")}</small></div>
        <button class="btn chico fuego" data-act="verBancos">Ver bancos</button></div>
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

    <div class="grupo"><h3>Pagos fijos y cuotas</h3>
      <div class="fila-a"><div class="tx"><b>Avisarme antes de que venzan</b><small>Te aviso a la hora del cierre del día. Los pagos se anotan en Mes.</small></div>
        <label class="switch"><input type="checkbox" data-set="avisoFijos" ${set.avisoFijos !== false ? "checked" : ""} aria-label="Avisarme antes de que venzan"><i></i></label></div>
      <div class="fila-a"><div class="tx"><b>Cuántos días antes</b></div>
        <input class="campo campo-chico" inputmode="numeric" data-set="avisoDias" value="${esc(set.avisoDias)}" placeholder="3"></div>
    </div>

    <div class="grupo"><h3>Dólar</h3>
      <div class="fila-a"><div class="tx"><b>Dólar para pasar a pesos</b><small>El USDT siempre usa el precio cripto.</small></div>
        <select class="select campo-chico" data-set="dolar" aria-label="Dólar para pasar a pesos">${[["blue", "Blue"], ["mep", "MEP"], ["oficial", "Oficial"], ["tarjeta", "Tarjeta"]].map(([k, n]) => `<option value="${k}" ${set.dolar === k ? "selected" : ""}>${n}</option>`).join("")}</select></div>
    </div>

    <div class="grupo"><h3>Widget</h3>
      <div class="fila-a"><div class="tx"><b>Comanda en la pantalla de inicio</b><small>Muestra lo que gastaste hoy, las comandas por despachar y el próximo vencimiento.</small></div>
        <button class="btn chico fuego" data-act="widget">Poner</button></div>
    </div>

    <div class="grupo"><h3>Tope diario</h3>
      <div class="fila-a"><div class="tx"><b>Cuánto quieres gastar por día</b><small>Déjalo en 0 si no quieres tope. Se ve como una barra en Hoy.</small></div>
        <input class="campo campo-chico" inputmode="numeric" data-set="budget" value="${set.budget || ""}" placeholder="0"></div>
    </div>

    <div class="grupo"><h3>Actualizaciones</h3>
      <div class="fila-a"><div class="tx"><b>Comanda ${esc(A.version ? A.version() : "vista previa")}</b><small>${st.apkNueva ? "Hay una versión nueva: " + esc(st.apkNueva) : "Busco versiones nuevas en tu GitHub cada vez que abres la app. Los cambios de pantalla llegan solos."}</small></div>
        ${st.apkNueva ? `<button class="btn chico fuego" data-act="instalar">Instalar</button>` : `<button class="btn chico" data-act="buscar">Buscar ahora</button>`}</div>
    </div>
    <div class="grupo"><h3>Respaldo</h3>
      <div class="fila-a"><div class="tx"><b>Guardar respaldo</b><small>Con tus movimientos, ajustes y fotos de tickets, cifrado con una contraseña tuya. Queda en Descargas, carpeta Comanda.</small></div>
        <button class="btn chico" data-act="respaldo">Guardar</button></div>
      <div class="fila-a"><div class="tx"><b>Cargar respaldo</b><small>Reemplaza lo que hay ahora por lo del archivo. Te pido la contraseña del respaldo.</small></div>
        <button class="btn chico" data-act="cargar">Cargar</button></div>
      <div class="fila-a"><div class="tx"><b>Borrar todos los movimientos</b><small>No se puede deshacer.</small></div>
        <button class="btn chico peligro" data-act="borrarTodo">Borrar</button></div>
    </div>

    <p class="ayuda">En los Xiaomi y Poco conviene activar <b>Inicio automático</b> y poner la batería de Comanda en <b>Sin restricciones</b>, para que no deje de leer avisos.</p>
    <div class="pad" style="margin-top:12px"><button class="btn ancho" data-act="ficha">Abrir ficha de la app</button></div>
    `;
  }

  // ---------------- Pagos fijos, cuotas, metas y cotización ----------------
  const ymDe = (y, m) => `${y}-${String(m + 1).padStart(2, "0")}`;
  const ymDeTs = (ts) => { const d = new Date(ts); return ymDe(d.getFullYear(), d.getMonth()); };
  const ymMas = (y, m, k) => { const d = new Date(y, m + k, 1); return [d.getFullYear(), d.getMonth()]; };
  const nombreMesCorto = (y, m) => capital(new Date(y, m, 1).toLocaleDateString("es-AR", { month: "long" }));
  const nuevoId = (p) => p + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);

  function cot() {
    try { return JSON.parse(A.cotiz ? A.cotiz() : "{}") || {}; } catch (e) { return {}; }
  }
  // Cuántos pesos vale una unidad de esa moneda hoy (0 si no sé)
  function tasa(cur, lado) {
    const c = cot(), k = cur === "USDT" ? "cripto" : cur === "USD" ? (api.settings().dolar || "blue") : "";
    if (!k || !c[k]) return 0;
    return Number(c[k][lado || "venta"]) || 0;
  }
  const aPesos = (v, cur) => (cur === "ARS" ? v : v * tasa(cur));

  // Gastos fijos y cuotas que tocan ese mes
  function delMes(y, m) {
    const set = api.settings();
    const ym = ymDe(y, m), out = [];
    const ultimo = new Date(y, m + 1, 0).getDate();
    (set.fijos || []).forEach((f) => {
      const [dy, dm] = String(f.desde || ym).split("-").map(Number);
      const idx = (y * 12 + m) - (dy * 12 + dm - 1);
      if (idx < 0 || (f.cuotas > 0 && idx >= f.cuotas)) return;
      const dia = Math.max(1, Math.min(Number(f.dia) || 1, ultimo));
      const pago = (set.pagos || {})[f.id + "|" + ym];
      out.push({ f, idx, ym, dia, ts: new Date(y, m, dia).getTime(), pagado: !!pago });
    });
    return out.sort((a, b) => a.dia - b.dia);
  }

  // Si llegó el aviso de un gasto fijo, lo marco pagado solo
  function marcarPagosSolos() {
    const set = api.settings();
    if (!(set.fijos || []).length) return;
    const hoy = new Date();
    const items = delMes(hoy.getFullYear(), hoy.getMonth()).filter((x) => !x.pagado);
    if (!items.length) return;
    const movs = api.list(monthStart(hoy.getFullYear(), hoy.getMonth()), Date.now() + DAY).filter((m) => m.type === "gasto" && m.status !== "discarded" && m.category !== "traspaso");
    const usados = new Set(Object.values(set.pagos || {}).map(String));
    let cambio = false;
    items.forEach((x) => {
      const claves = [x.f.clave, x.f.n].filter(Boolean).map(plegar).filter((k) => k.length >= 3);
      if (!claves.length) return;
      const hit = movs.find((m) => {
        if (usados.has(String(m.id))) return false;
        const txt = plegar([m.merchant, m.note, m.raw].join(" "));
        const nombreOk = claves.some((k) => txt.includes(k));
        const montoOk = !x.f.monto || Math.abs(m.amount - x.f.monto) <= x.f.monto * 0.25;
        return nombreOk && montoOk;
      });
      if (hit) { set.pagos = set.pagos || {}; set.pagos[x.f.id + "|" + x.ym] = String(hit.id); usados.add(String(hit.id)); cambio = true; }
    });
    if (cambio) api.saveSettings(set);
  }

  function vencenPronto() {
    const set = api.settings();
    if (set.avisoFijos === false) return [];
    const dias = Math.max(0, Math.min(10, Number(set.avisoDias) || 3));
    const hoy = dayStart(Date.now());
    const d = new Date();
    const items = delMes(d.getFullYear(), d.getMonth()).concat(delMes(...ymMas(d.getFullYear(), d.getMonth(), 1)));
    const mesHoy = ymDe(d.getFullYear(), d.getMonth());
    return items.filter((x) => !x.pagado && (x.ts >= hoy ? x.ts <= addDays(hoy, dias) : x.ym === mesHoy))
      .map((x) => Object.assign(x, { faltan: Math.round((x.ts - hoy) / DAY) }))
      .sort((a, b) => a.faltan - b.faltan);
  }
  const cuandoVence = (k) => (k < -1 ? `venció hace ${-k} días` : k === -1 ? "venció ayer" : k === 0 ? "vence hoy" : k === 1 ? "vence mañana" : `vence en ${k} días`);
  const nombreFijo = (x) => x.f.n + (x.f.cuotas > 0 ? ` (cuota ${x.idx + 1} de ${x.f.cuotas})` : "");

  function pagarFijo(id, ym) {
    const set = api.settings();
    const f = (set.fijos || []).find((x) => x.id === id);
    if (!f) return;
    const [y, m] = ym.split("-").map(Number);
    const x = delMes(y, m - 1).find((i) => i.f.id === id);
    const ts = ymDeTs(Date.now()) === ym ? Date.now() : Math.min(Date.now(), new Date(y, m - 1, x ? x.dia : 1, 12, 0).getTime());
    const nota = f.cuotas > 0 && x ? `Cuota ${x.idx + 1} de ${f.cuotas}` : "Gasto fijo";
    const mov = { ts, amount: Number(f.monto) || 0, currency: f.cur || "ARS", ars: f.cur && f.cur !== "ARS" ? Math.round(aPesos(f.monto, f.cur)) : 0, type: "gasto", status: "approved", category: f.cat || "servicios", merchant: f.n, note: nota, source: "manual", app_name: "", account: f.cuenta || "" };
    const nuevo = api.add(mov);
    set.pagos = set.pagos || {};
    set.pagos[id + "|" + ym] = String(nuevo);
    api.saveSettings(set);
    vib(14);
    toast(`${f.n} pagado`, "Deshacer", () => { api.remove(nuevo); const s2 = api.settings(); delete s2.pagos[id + "|" + ym]; api.saveSettings(s2); render(); });
    render();
  }

  function desmarcarFijo(id, ym) {
    const set = api.settings();
    const v = (set.pagos || {})[id + "|" + ym];
    if (!v) return;
    delete set.pagos[id + "|" + ym];
    api.saveSettings(set);
    toast("Lo dejé sin pagar. Si había un movimiento, sigue en el mes.");
    render();
  }

  function fijoHTML(x, hoy) {
    const venc = !x.pagado && x.ts < hoy;
    const k = Math.round((x.ts - hoy) / DAY);
    const estado = x.pagado ? `<span class="est ok">Pagado</span>`
      : venc ? `<span class="est mal">Venció el ${x.dia}</span>`
      : `<span class="est">${k <= 7 ? capital(cuandoVence(k)) : "Vence el " + x.dia}</span>`;
    return `<div class="fijo ${x.pagado ? "pagado" : ""}" style="--c:${cat(x.f.cat).c}">
      <button class="fijo-tx" data-fijo="${esc(x.f.id)}"><b>${esc(x.f.n)}</b><small>${x.f.cuotas > 0 ? `Cuota ${x.idx + 1} de ${x.f.cuotas}, ` : ""}${esc(cat(x.f.cat).n)}${x.f.cuenta ? ", " + esc(nombreCuenta(x.f.cuenta)) : ""}</small>${x.f.cuotas > 0 ? `<span class="cuotas-bar" aria-hidden="true">${Array.from({ length: Math.min(x.f.cuotas, 24) }, (_, k) => `<i class="${k < x.idx + (x.pagado ? 1 : 0) ? "ok" : k === x.idx ? "ahora" : ""}"></i>`).join("")}</span>` : ""}${estado}</button>
      <span class="fijo-m">${money(x.f.monto, x.f.cur || "ARS")}</span>
      ${x.pagado ? `<button class="btn chico" data-despagar="${esc(x.f.id)}|${x.ym}" aria-label="Marcar sin pagar">Deshacer</button>` : `<button class="btn chico fuego" data-pagar="${esc(x.f.id)}|${x.ym}">Pagar</button>`}
    </div>`;
  }

  function pagosMesHTML(y, m) {
    const items = delMes(y, m);
    const hoy = dayStart(Date.now());
    const falta = items.filter((x) => !x.pagado).reduce((s, x) => s + aPesos(Number(x.f.monto) || 0, x.f.cur || "ARS"), 0);
    let h = `<div class="seccion-t bloque"><h2>Pagos del mes</h2><span>${items.length ? (falta ? "Faltan " + money(Math.round(falta)) : "Todo pagado") : ""}</span></div>`;
    if (!items.length) h += `<div class="lista"><div class="vacio-lista">Anota el alquiler, los servicios o lo que pagas en cuotas, y te aviso antes de que venza.</div></div>`;
    else h += `<div class="lista fijos">${items.map((x) => fijoHTML(x, hoy)).join("")}</div>`;
    h += `<div class="pad fila-btn"><button class="btn" data-act="nuevoFijo">Gasto fijo</button><button class="btn" data-act="nuevaCuota">Compra en cuotas</button></div>`;
    const d = new Date();
    if (y === d.getFullYear() && m === d.getMonth()) {
      const prox = [1, 2, 3].map((k) => {
        const [yy, mm] = ymMas(y, m, k);
        const v = delMes(yy, mm).reduce((s, x) => s + aPesos(Number(x.f.monto) || 0, x.f.cur || "ARS"), 0);
        const c = delMes(yy, mm).filter((x) => x.f.cuotas > 0).length;
        return { n: nombreMesCorto(yy, mm), v, c, k };
      });
      if (prox.some((p) => p.v > 0)) {
        h += `<div class="seccion-t bloque col"><h2>Lo que ya tienes comprometido</h2><span>Gastos fijos y cuotas de los próximos meses</span></div>
        <div class="compromiso">${prox.map((p) => `<button data-irmes="${p.k}" aria-label="Ver ${esc(p.n)}"><small>${esc(p.n)}</small><b>${money(Math.round(p.v))}</b><span>${p.c ? (p.c === 1 ? "1 cuota" : p.c + " cuotas") : "Sin cuotas"}</span><em>Ver el mes</em></button>`).join("")}</div>`;
      }
    }
    return h;
  }

  function abrirFijo(id, comoCuota) {
    cerrarGuia();
    const set = api.settings();
    const hoy = new Date();
    const f0 = (set.fijos || []).find((x) => x.id === id);
    const f = Object.assign({ id: null, n: "", monto: 0, cur: "ARS", dia: hoy.getDate(), cat: comoCuota ? "compras" : "servicios", cuenta: comoCuota ? "mp" : (set.accounts.find((c) => c.cur !== "USDT" && c.id !== "efectivo") || {}).id || "", clave: "", cuotas: comoCuota ? 3 : 0, desde: ymDe(hoy.getFullYear(), hoy.getMonth()) }, f0 || {});
    const esCuota = f.cuotas > 0;
    st.editing = { fijo: true };
    const cats = CATS.filter((c) => !c.ing && c.id !== "traspaso");
    const opCuotas = [2, 3, 4, 5, 6, 9, 10, 12, 18, 24];
    $("#sheet").innerHTML = `<div class="asa"></div><h2>${f0 ? (esCuota ? "Compra en cuotas" : "Gasto fijo") : esCuota ? "Nueva compra en cuotas" : "Nuevo gasto fijo"}</h2>
      <p style="margin:-6px 0 14px;color:var(--tinta-suave);font-size:14px">${esCuota ? "Reparto la compra en los meses que faltan y te aviso de cada cuota." : "Te aviso unos días antes de que venza. Si el pago llega por aviso del banco, lo marco pagado solo."}</p>
      <div class="grupo-campo"><label class="lbl-campo" for="fN">${esCuota ? "Qué compraste" : "Qué es"}</label><input class="campo" id="fN" value="${esc(f.n)}" placeholder="${esCuota ? "Ej.: Heladera en Mercado Libre" : "Ej.: Alquiler, Edenor, Netflix"}"></div>
      <div class="grupo-campo dos">
        <div><label class="lbl-campo" for="fM">${esCuota ? "Valor de cada cuota" : "Cuánto es"}</label><input class="campo" id="fM" inputmode="decimal" value="${f.monto ? esc((entero(f.monto) ? fmtNum0 : fmtNum2).format(f.monto)) : ""}" placeholder="$ 0"></div>
        <div><label class="lbl-campo" for="fD">Día que vence</label><input class="campo" id="fD" inputmode="numeric" value="${esc(f.dia)}" placeholder="10"></div>
      </div>
      ${esCuota ? "" : `<div class="grupo-campo"><label class="lbl-campo" for="fP">Desde qué mes</label><input class="campo" type="month" id="fP" value="${esc(f.desde)}" style="color-scheme:dark"></div>`}
      ${esCuota ? `<div class="grupo-campo dos">
        <div><label class="lbl-campo" for="fC">Cuántas cuotas</label><select class="select" id="fC">${opCuotas.concat(opCuotas.includes(f.cuotas) ? [] : [f.cuotas]).sort((a, b) => a - b).map((n) => `<option value="${n}" ${n === f.cuotas ? "selected" : ""}>${n} cuotas</option>`).join("")}</select></div>
        <div><label class="lbl-campo" for="fP">Primera cuota</label><input class="campo" type="month" id="fP" value="${esc(f.desde)}" style="color-scheme:dark"></div>
      </div>` : ""}
      <div class="grupo-campo"><span class="lbl-campo">Categoría</span><div class="cats">${cats.map((c) => `<button type="button" data-fcat="${c.id}" class="${f.cat === c.id ? "on" : ""}" style="--c:${c.c}">${esc(c.n)}</button>`).join("")}</div></div>
      <div class="grupo-campo"><span class="lbl-campo">Se paga con</span><div class="cats">${set.accounts.map((c) => `<button type="button" data-fcta="${esc(c.id)}" class="${f.cuenta === c.id ? "on" : ""}" style="--c:var(--fuego)">${esc(c.n)}</button>`).join("")}</div></div>
      ${esCuota ? "" : `<div class="grupo-campo"><label class="lbl-campo" for="fK">Palabra que trae el aviso del banco (opcional)</label><input class="campo" id="fK" value="${esc(f.clave)}" placeholder="Ej.: EDENOR o el nombre del dueño"></div>`}
      <div class="botones"><button class="btn" data-c="no">Cancelar</button><button class="btn fuego" data-c="si">Guardar</button></div>
      ${f0 ? `<button class="borrar" data-c="borrar">${esCuota ? "Borrar esta compra en cuotas" : "Borrar este gasto fijo"}</button>` : ""}`;
    const sh = $("#sheet");
    sh.querySelectorAll("[data-fcat]").forEach((b) => b.onclick = () => { f.cat = b.dataset.fcat; sh.querySelectorAll("[data-fcat]").forEach((x) => x.classList.toggle("on", x === b)); });
    sh.querySelectorAll("[data-fcta]").forEach((b) => b.onclick = () => { f.cuenta = b.dataset.fcta; sh.querySelectorAll("[data-fcta]").forEach((x) => x.classList.toggle("on", x === b)); });
    $('[data-c="no"]').onclick = cerrarEditor;
    $('[data-c="si"]').onclick = () => {
      f.n = $("#fN").value.trim();
      f.monto = Math.abs(numero($("#fM").value) || 0);
      f.dia = Math.max(1, Math.min(31, parseInt($("#fD").value, 10) || 1));
      if ($("#fK")) f.clave = $("#fK").value.trim();
      if (esCuota) f.cuotas = Number($("#fC").value) || 2;
      if ($("#fP") && /^\d{4}-\d{2}$/.test($("#fP").value)) f.desde = $("#fP").value;
      f.cur = curDe(f.cuenta) === "USDT" ? "USDT" : "ARS";
      if (!f.n) { toast("Ponle un nombre"); $("#fN").focus(); return; }
      if (!f.monto) { toast("Escribe el monto"); $("#fM").focus(); return; }
      const s = api.settings();
      s.fijos = s.fijos || [];
      if (!f.id) { f.id = nuevoId(esCuota ? "c" : "f"); s.fijos.push(f); } else s.fijos = s.fijos.map((x) => (x.id === f.id ? f : x));
      api.saveSettings(s);
      cerrarEditor(); toast("Guardado"); render();
    };
    const br = $('[data-c="borrar"]');
    if (br) br.onclick = () => {
      const s = api.settings();
      s.fijos = (s.fijos || []).filter((x) => x.id !== f.id);
      Object.keys(s.pagos || {}).forEach((k) => { if (k.startsWith(f.id + "|")) delete s.pagos[k]; });
      api.saveSettings(s); cerrarEditor(); toast("Borrado. Los pagos que ya anotaste siguen en el mes."); render();
    };
    abrirHoja();
  }

  // ---- metas de ahorro ----
  function avanceMeta(g, cs) {
    if (g.cuenta) { const c = cs.find((x) => x.id === g.cuenta); return c ? Math.max(0, c.saldo) : 0; }
    return Number(g.actual) || 0;
  }

  function metasHTML(cs) {
    const metas = api.settings().metas || [];
    let h = `<div class="seccion-t bloque col"><h2>Metas de ahorro</h2><span>${metas.length ? "Cada una avanza con el saldo de su cuenta o con lo que vas sumando" : "Ponle un número a lo que quieres juntar"}</span></div>`;
    if (!metas.length) h += `<div class="lista"><div class="vacio-lista">Por ejemplo, 1.000 USDT en Binance para el viaje. La barra avanza cada vez que compras USDT.</div></div>`;
    else h += `<div class="metas">${metas.map((g) => {
      const v = avanceMeta(g, cs), pct = g.meta > 0 ? Math.min(100, (v / g.meta) * 100) : 0;
      const falta = Math.max(0, g.meta - v);
      return `<button class="meta" data-meta="${esc(g.id)}">
        <span class="meta-t"><b>${esc(g.n)}</b><span>${Math.floor(pct)}%</span></span>
        <span class="meta-bar"><i style="width:${pct}%"></i></span>
        <small>${money(v, g.cur)} de ${money(g.meta, g.cur)}${falta ? `, te faltan ${money(falta, g.cur)}` : ", ¡la lograste!"}${g.cuenta ? ` en ${esc(nombreCuenta(g.cuenta))}` : ""}</small>
      </button>`;
    }).join("")}</div>`;
    h += `<div class="pad" style="margin-top:10px"><button class="btn ancho" data-act="nuevaMeta">Nueva meta de ahorro</button></div>`;
    return h;
  }

  function abrirMeta(id) {
    cerrarGuia();
    const set = api.settings();
    const g0 = (set.metas || []).find((x) => x.id === id);
    const bin = set.accounts.find((c) => curDe(c.id) === "USDT");
    const g = Object.assign({ id: null, n: "", meta: 0, cur: bin ? "USDT" : "ARS", cuenta: bin ? bin.id : "", actual: 0 }, g0 || {});
    st.editing = { meta: true };
    const pintar = () => {
      const ctas = set.accounts.filter((c) => curDe(c.id) === g.cur);
      $("#sheet").innerHTML = `<div class="asa"></div><h2>${g0 ? "Meta de ahorro" : "Nueva meta de ahorro"}</h2>
      <div class="grupo-campo"><label class="lbl-campo" for="gN">Para qué ahorras</label><input class="campo" id="gN" value="${esc(g.n)}" placeholder="Ej.: Viaje a Portugal, fondo de emergencia"></div>
      <div class="grupo-campo"><span class="lbl-campo">En qué moneda</span><div class="segm">${["ARS", "USDT", "USD"].map((c) => `<button type="button" data-gcur="${c}" class="${g.cur === c ? "on" : ""}">${c === "ARS" ? "Pesos" : c}</button>`).join("")}</div></div>
      <div class="grupo-campo"><label class="lbl-campo" for="gM">Cuánto quieres juntar</label><input class="campo" id="gM" inputmode="decimal" value="${g.meta ? esc((entero(g.meta) ? fmtNum0 : fmtNum2).format(g.meta)) : ""}" placeholder="0"></div>
      <div class="grupo-campo"><span class="lbl-campo">Cómo avanza</span><div class="cats">
        ${ctas.map((c) => `<button type="button" data-gcta="${esc(c.id)}" class="${g.cuenta === c.id ? "on" : ""}" style="--c:var(--albahaca)">Con el saldo de ${esc(c.n)}</button>`).join("")}
        <button type="button" data-gcta="" class="${!g.cuenta ? "on" : ""}" style="--c:var(--albahaca)">Lo sumo yo a mano</button></div></div>
      ${!g.cuenta ? `<div class="grupo-campo"><label class="lbl-campo" for="gA">Cuánto llevas</label><input class="campo" id="gA" inputmode="decimal" value="${g.actual ? esc((entero(g.actual) ? fmtNum0 : fmtNum2).format(g.actual)) : ""}" placeholder="0"></div>` : ""}
      <div class="botones"><button class="btn" data-c="no">Cancelar</button><button class="btn fuego" data-c="si">Guardar</button></div>
      ${g0 ? `<button class="borrar" data-c="borrar">Borrar esta meta</button>` : ""}`;
      const leer = () => { g.n = $("#gN").value.trim(); g.meta = numero($("#gM").value) || 0; if ($("#gA")) g.actual = numero($("#gA").value) || 0; };
      const sh = $("#sheet");
      sh.querySelectorAll("[data-gcur]").forEach((b) => b.onclick = () => { leer(); g.cur = b.dataset.gcur; if (g.cuenta && curDe(g.cuenta) !== g.cur) g.cuenta = (set.accounts.find((c) => curDe(c.id) === g.cur) || {}).id || ""; pintar(); });
      sh.querySelectorAll("[data-gcta]").forEach((b) => b.onclick = () => { leer(); g.cuenta = b.dataset.gcta; pintar(); });
      $('[data-c="no"]').onclick = cerrarEditor;
      $('[data-c="si"]').onclick = () => {
        leer();
        if (!g.n) { toast("Ponle un nombre"); $("#gN").focus(); return; }
        if (!g.meta) { toast("Escribe cuánto quieres juntar"); $("#gM").focus(); return; }
        const s = api.settings(); s.metas = s.metas || [];
        if (!g.id) { g.id = nuevoId("g"); s.metas.push(g); } else s.metas = s.metas.map((x) => (x.id === g.id ? g : x));
        api.saveSettings(s); cerrarEditor(); toast("Meta guardada"); render();
      };
      const br = $('[data-c="borrar"]');
      if (br) br.onclick = () => { const s = api.settings(); s.metas = (s.metas || []).filter((x) => x.id !== g.id); api.saveSettings(s); cerrarEditor(); toast("Meta borrada"); render(); };
    };
    pintar();
    abrirHoja();
  }

  // ---- cotización ----
  function cotizHTML(usdt) {
    const c = cot();
    const casas = [["blue", "Blue"], ["mep", "MEP"], ["oficial", "Oficial"], ["cripto", "USDT"]].filter(([k]) => c[k]);
    if (!casas.length) return `<div class="cotiz vacio"><span>Todavía no tengo la cotización del dólar. La busco cuando hay internet.</span><button class="btn chico" data-act="cotizar">Buscar</button></div>`;
    const min = Math.max(0, Math.round((Date.now() - (c.ts || 0)) / 60000));
    const hace = min < 1 ? "recién" : min < 60 ? `hace ${min} min` : min < 1440 ? `hace ${Math.round(min / 60)} h` : `hace ${Math.round(min / 1440)} días`;
    return `<div class="cotiz">
      <div class="cotiz-fila">${casas.map(([k, n]) => `<div><small>${n}</small><b>${money(Math.round(c[k].venta))}</b></div>`).join("")}</div>
      <div class="cotiz-pie">${usdt ? `Tus ${money(usdt, "USDT")} son unos <b>${money(Math.round(usdt * tasa("USDT", "compra")))}</b>. ` : ""}Precio de venta, actualizado ${hace}. <button class="link" data-act="cotizar">Actualizar</button></div>
    </div>`;
  }

  // ---- resumen contra el mes anterior ----
  function resumenHTML(y, m, gasto, ing, diasCorridos, cats) {
    const [py, pm] = ymMas(y, m, -1);
    const ini = monthStart(py, pm);
    const ultimoPrev = new Date(py, pm + 1, 0).getDate();
    const corte = new Date(py, pm, Math.min(diasCorridos, ultimoPrev) + 1).getTime();
    const prev = api.list(ini, Math.min(corte, monthStart(y, m))).filter((x) => x.status === "approved");
    const gPrev = sumar(prev, "gasto");
    if (!gPrev && !gasto) return "";
    const nPrev = nombreMesCorto(py, pm).toLowerCase();
    const porCatPrev = {};
    prev.filter((x) => x.type === "gasto" && x.category !== "traspaso").forEach((x) => (porCatPrev[x.category] = (porCatPrev[x.category] || 0) + valor(x, "ARS")));
    let subio = null;
    cats.forEach(([id, v]) => { const d = v - (porCatPrev[id] || 0); if (d > 0 && (!subio || d > subio.d)) subio = { id, d }; });
    const ahorroUsdt = api.list(monthStart(y, m), monthStart(y, m + 1)).filter((x) => x.status === "approved" && x.category === "traspaso" && x.type === "ingreso" && x.currency === "USDT").reduce((s, x) => s + x.amount, 0);
    let frase;
    if (!gPrev) frase = `En ${nPrev} no tengo gastos anotados, así que este mes es tu punto de partida.`;
    else if (gPrev < gasto * 0.2) frase = `En ${nPrev} anotaste pocos gastos, así que todavía no te puedo comparar bien. El mes que viene ya sí.`;
    else {
      const dif = gasto - gPrev, pct = Math.round((Math.abs(dif) / gPrev) * 100);
      const esActual = ymDe(y, m) === ymDeTs(Date.now());
      const tramo = esActual ? `a esta altura de ${nPrev}` : `en ${nPrev}`;
      frase = Math.abs(dif) < gPrev * 0.03 ? `Vas casi igual que ${tramo}.`
        : dif < 0 ? `Gastaste ${money(Math.round(-dif))} menos que ${tramo}, un ${pct}% menos.`
        : `Gastaste ${money(Math.round(dif))} más que ${tramo}, un ${pct}% más.`;
      if (subio && dif > 0) frase += ` Lo que más subió fue ${cat(subio.id).n.toLowerCase()}.`;
    }
    const balance = ing - gasto;
    return `<section class="resumen">
      <div class="resumen-cara">${CARA}</div>
      <div><p>${esc(frase)}</p>
      <small>${balance >= 0 ? `Te sobraron ${money(Math.round(balance))}` : `Gastaste ${money(Math.round(-balance))} más de lo que entró`}${ahorroUsdt ? ` y pasaste ${money(ahorroUsdt, "USDT")} a ahorro` : ""}.</small></div>
    </section>`;
  }

  // ---------------- Saludo, topes, suscripciones, reglas, buscador, propinas y fotos ----------------
  function saludo() {
    const h = new Date().getHours();
    const s = h < 6 ? "Buenas noches" : h < 13 ? "Buenos días" : h < 20 ? "Buenas tardes" : "Buenas noches";
    const n = (api.settings().nombre || "").trim();
    return n ? `${s}, ${n}` : s;
  }

  function abrirNombre() {
    cerrarGuia();
    const set = api.settings();
    st.editing = { nombre: true };
    $("#sheet").innerHTML = `<div class="asa"></div><h2>¿Cómo te llamo?</h2>
      <p style="margin:-6px 0 14px;color:var(--tinta-suave);font-size:14px">Lo uso para saludarte arriba de Hoy. Queda solo en este teléfono.</p>
      <input class="campo" id="nomIn" maxlength="24" value="${esc(set.nombre || "")}" placeholder="Tu nombre">
      <div class="botones"><button class="btn" data-c="no">Cancelar</button><button class="btn fuego" data-c="si">Guardar</button></div>`;
    $('[data-c="no"]').onclick = cerrarEditor;
    $('[data-c="si"]').onclick = () => { const s = api.settings(); s.nombre = $("#nomIn").value.trim().slice(0, 24); api.saveSettings(s); cerrarEditor(); render(); toast(s.nombre ? `Listo, ${s.nombre}` : "Guardado"); };
    abrirHoja();
    setTimeout(() => $("#nomIn").focus(), 320);
  }

  // ---- topes por categoría ----
  function gastoPorCat(y, m) {
    const porCat = {};
    api.list(monthStart(y, m), monthStart(y, m + 1)).filter((x) => x.status === "approved" && x.type === "gasto" && x.category !== "traspaso")
      .forEach((x) => (porCat[x.category] = (porCat[x.category] || 0) + valor(x, "ARS")));
    return porCat;
  }

  function topesCerca() {
    const topes = api.settings().topes || {};
    const d = new Date();
    const g = gastoPorCat(d.getFullYear(), d.getMonth());
    return Object.entries(topes).filter(([, t]) => t > 0).map(([id, t]) => ({ id, t, v: g[id] || 0, pct: ((g[id] || 0) / t) * 100 }))
      .filter((x) => x.pct >= 80).sort((a, b) => b.pct - a.pct);
  }

  function abrirTopes() {
    cerrarGuia();
    const set = api.settings();
    const topes = set.topes || {};
    const d = new Date();
    const g = gastoPorCat(d.getFullYear(), d.getMonth());
    const cats = CATS.filter((c) => !c.ing && c.id !== "traspaso");
    st.editing = { topes: true };
    $("#sheet").innerHTML = `<div class="asa"></div><h2>Topes del mes</h2>
      <p style="margin:-6px 0 14px;color:var(--tinta-suave);font-size:14px">Cuánto quieres gastar al mes en cada cosa. Te aviso cuando llegues al 80%. Deja vacío lo que no quieras limitar.</p>
      ${cats.map((c) => `<div class="fila-saldo"><label class="nom-saldo" for="tp-${c.id}"><span class="pt-cat" style="--c:${c.c}"></span>${esc(c.n)}${g[c.id] ? `<small class="lleva">llevas ${money(Math.round(g[c.id]))}</small>` : ""}</label>
        <input class="campo" id="tp-${c.id}" inputmode="numeric" data-tope="${c.id}" value="${topes[c.id] ? esc(fmtNum0.format(topes[c.id])) : ""}" placeholder="Sin tope"></div>`).join("")}
      <div class="botones"><button class="btn" data-c="no">Cancelar</button><button class="btn fuego" data-c="si">Guardar topes</button></div>`;
    $('[data-c="no"]').onclick = cerrarEditor;
    $('[data-c="si"]').onclick = () => {
      const s = api.settings(); s.topes = {};
      $("#sheet").querySelectorAll("[data-tope]").forEach((i) => { const v = numero(i.value); if (v > 0) s.topes[i.dataset.tope] = v; });
      api.saveSettings(s); cerrarEditor(); toast("Topes guardados"); render();
    };
    abrirHoja();
  }

  // ---- suscripciones que se repiten cada mes ----
  function suscripciones() {
    const set = api.settings();
    const no = new Set(set.subsNo || []);
    const fijos = (set.fijos || []).map((f) => [plegar(f.n), plegar(f.clave || "")]);
    const d = new Date();
    const movs = api.list(monthStart(d.getFullYear(), d.getMonth() - 3), Date.now() + DAY)
      .filter((x) => x.status === "approved" && x.type === "gasto" && x.category !== "traspaso" && x.merchant && !/^cuota \d/i.test(x.note || ""));
    const grupos = {};
    movs.forEach((x) => { const k = plegar(x.merchant).trim(); if (k.length >= 3) (grupos[k] = grupos[k] || []).push(x); });
    const out = [];
    Object.entries(grupos).forEach(([k, xs]) => {
      if (no.has(k) || fijos.some(([n, c]) => n.includes(k) || k.includes(n) || (c && k.includes(c)))) return;
      const porMes = {};
      xs.forEach((x) => (porMes[ymDeTs(x.ts)] = (porMes[ymDeTs(x.ts)] || []).concat([x])));
      const meses = Object.keys(porMes).sort();
      if (meses.length < 2 || meses.some((ym) => porMes[ym].length > 1)) return;
      const montos = xs.map((x) => x.amount).sort((a, b) => a - b);
      const med = montos[Math.floor(montos.length / 2)];
      if (!med || montos.some((v) => Math.abs(v - med) > med * 0.15)) return;
      const ult = xs.sort((a, b) => b.ts - a.ts)[0];
      out.push({ k, n: ult.merchant, monto: Math.round(ult.amount * 100) / 100, cur: ult.currency, dia: new Date(ult.ts).getDate(), cat: ult.category, cuenta: ult.account || "", meses: meses.map((ym) => { const [y, mo] = ym.split("-").map(Number); return nombreMesCorto(y, mo - 1).toLowerCase(); }) });
    });
    return out.slice(0, 2);
  }

  function subsHTML() {
    return suscripciones().map((x) => `<section class="sugerencia">
      <div class="sug-tx"><b>¿${esc(x.n)} es una suscripción?</b><small>Te cobró unos ${money(x.monto, x.cur)} en ${esc(x.meses.join(", ").replace(/, ([^,]*)$/, " y $1"))}. Si la paso a gasto fijo, te aviso antes de cada cobro.</small></div>
      <div class="sug-bot"><button class="btn chico" data-subno="${esc(x.k)}">No es</button><button class="btn chico fuego" data-subsi="${esc(x.k)}">Pasar a gasto fijo</button></div>
    </section>`).join("");
  }

  function aceptarSub(k, si) {
    const s = api.settings();
    if (!si) { s.subsNo = (s.subsNo || []).concat([k]); api.saveSettings(s); toast("Listo, no te lo vuelvo a proponer"); render(); return; }
    const x = suscripciones().find((y) => y.k === k);
    if (!x) return;
    const d = new Date();
    s.fijos = (s.fijos || []).concat([{ id: nuevoId("f"), n: x.n, monto: x.monto, cur: x.cur, dia: x.dia, cat: x.cat, cuenta: x.cuenta, clave: x.n, cuotas: 0, desde: ymDe(d.getFullYear(), d.getMonth()) }]);
    api.saveSettings(s);
    toast(`${x.n} quedó como gasto fijo`);
    render();
  }

  // ---- categorías que aprenden ----
  const claveComercio = (t) => plegar(t).replace(/\u00a0/g, " ").trim();
  function aprenderCategoria(m) {
    const k = claveComercio(m.merchant || "");
    if (!k || k === "traspaso" || m.category === "traspaso") return 0;
    const s = api.settings(); s.reglas = s.reglas || {};
    if (s.reglas[k] === m.category) return 0;
    s.reglas[k] = m.category;
    api.saveSettings(s);
    let n = 0;
    api.pending().forEach((x) => { if (x.id !== m.id && x.type === m.type && claveComercio(x.merchant || "") === k && x.category !== m.category) { api.update(Object.assign({}, x, { category: m.category })); n++; } });
    return n + 1;
  }
  const reglaDe = (merchant) => (api.settings().reglas || {})[claveComercio(merchant || "")] || "";

  // ---- buscador ----
  function abrirBuscador() {
    cerrarGuia();
    st.editing = { buscar: true };
    $("#sheet").innerHTML = `<div class="asa"></div><h2>Buscar</h2>
      <input class="campo" id="q" type="search" placeholder="Comercio, monto, categoría o nota" autocomplete="off">
      <div id="qres" class="qres"><p class="ayuda" style="margin:14px 0 0">Busco en todos tus movimientos de los últimos dos años.</p></div>
      <div class="botones"><button class="btn ancho2" data-c="no">Cerrar</button></div>`;
    const todos = api.list(Date.now() - 730 * DAY, Date.now() + DAY).filter((x) => x.status !== "discarded");
    const nombres = Object.fromEntries(api.settings().accounts.map((c) => [c.id, c.n]));
    const buscar = () => {
      const q = claveComercio($("#q").value);
      const box = $("#qres");
      if (q.length < 2) { box.innerHTML = `<p class="ayuda" style="margin:14px 0 0">Busco en todos tus movimientos de los últimos dos años.</p>`; return; }
      const num = numero(q.replace(/[^\d.,]/g, "")) || 0;
      const partes = q.split(/\s+/).filter(Boolean);
      const hits = todos.filter((x) => {
        if (/^[\d.,$\s]+$/.test(q) && num) return Math.abs(x.amount - num) < 1 || String(Math.round(x.amount)).includes(String(Math.round(num)));
        const txt = claveComercio([x.merchant, x.note, x.raw, cat(x.category).n, nombres[x.account] || "", x.app_name].join(" "));
        return partes.every((p) => txt.includes(p));
      }).slice(0, 80);
      if (!hits.length) { box.innerHTML = `<div class="vacio-lista">No encontré nada con “${esc($("#q").value.trim())}”.</div>`; return; }
      const total = hits.filter((x) => x.type === "gasto" && x.category !== "traspaso").reduce((s, x) => s + valor(x, "ARS"), 0);
      box.innerHTML = `<p class="qtot">${hits.length === 80 ? "Más de 80" : hits.length} ${hits.length === 1 ? "movimiento" : "movimientos"}${total ? `, ${money(Math.round(total))} en gastos` : ""}</p><div class="lista" style="margin:0">` + hits.map((x) => {
        const c = cat(x.category);
        return `<button class="mov" style="--c:${c.c}" data-qid="${x.id}"><span class="pt"></span>
          <span class="tx"><b>${esc(x.merchant || c.n)}</b><small>${esc(new Date(x.ts).toLocaleDateString("es-AR", { day: "numeric", month: "short", year: "numeric" }))}, ${esc(c.n)}${x.status === "pending" ? ", por despachar" : ""}</small></span>
          <span class="mn ${x.type === "ingreso" ? "mas" : ""}">${x.type === "ingreso" ? "+" : ""}${money(x.amount, x.currency)}</span></button>`;
      }).join("") + `</div>`;
      box.querySelectorAll("[data-qid]").forEach((b) => b.onclick = () => { const id = Number(b.dataset.qid); cerrarEditor(); setTimeout(() => abrirEditor(id), 260); });
    };
    let t;
    $("#q").oninput = () => { clearTimeout(t); t = setTimeout(buscar, 160); };
    $('[data-c="no"]').onclick = cerrarEditor;
    abrirHoja();
    setTimeout(() => $("#q").focus(), 320);
  }

  // ---- propinas por turno ----
  const turnoDe = (ts) => { const h = new Date(ts).getHours(); return h >= 17 || h < 6 ? "noche" : "mediodia"; };
  function propinasHTML(y, m) {
    const esProp = (x) => x.status === "approved" && x.type === "ingreso" && x.category === "propinas";
    const mes = api.list(monthStart(y, m), monthStart(y, m + 1)).filter(esProp);
    if (!mes.length) return "";
    const tot = mes.reduce((s, x) => s + valor(x, "ARS"), 0);
    const porT = { mediodia: [], noche: [] };
    mes.forEach((x) => porT[turnoDe(x.ts)].push(valor(x, "ARS")));
    const prom = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);
    const [py, pm] = ymMas(y, m, -1);
    const totPrev = api.list(monthStart(py, pm), monthStart(y, m)).filter(esProp).reduce((s, x) => s + valor(x, "ARS"), 0);
    const largo = api.list(monthStart(y, m - 2), monthStart(y, m + 1)).filter(esProp);
    const dias = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
    const porDia = {};
    largo.forEach((x) => { const d = new Date(x.ts); if (d.getHours() < 6) d.setDate(d.getDate() - 1); const k = d.getDay(); (porDia[k] = porDia[k] || []).push(valor(x, "ARS")); });
    const mejor = Object.entries(porDia).filter(([, a]) => a.length >= 2).sort((a, b) => prom(b[1]) - prom(a[1]))[0];
    return `<div class="seccion-t bloque"><h2>Tus propinas</h2><span>${money(Math.round(tot))}</span></div>
    <div class="propinas">
      <div class="prop-cols">
        <div><small>Por turno</small><b>${money(Math.round(prom(mes.map((x) => valor(x, "ARS")))))}</b><span>${mes.length} ${mes.length === 1 ? "turno" : "turnos"}</span></div>
        <div><small>Mediodía</small><b>${porT.mediodia.length ? money(Math.round(prom(porT.mediodia))) : "Sin datos"}</b><span>promedio</span></div>
        <div><small>Noche</small><b>${porT.noche.length ? money(Math.round(prom(porT.noche))) : "Sin datos"}</b><span>promedio</span></div>
      </div>
      <p>${mejor ? `Tu mejor día es el ${dias[mejor[0]]}, con ${money(Math.round(prom(mejor[1])))} de promedio. ` : ""}${totPrev ? (tot >= totPrev ? `Llevas ${money(Math.round(tot - totPrev))} más que en ${nombreMesCorto(py, pm).toLowerCase()}.` : `En ${nombreMesCorto(py, pm).toLowerCase()} juntaste ${money(Math.round(totPrev))}.`) : ""}</p>
      <small class="ayuda-p">Cuento como noche lo que anotas después de las 17 h o de madrugada.</small>
    </div>`;
  }

  // ---- foto del ticket ----
  function fotoHTML(m) {
    if (m._modo === "traspaso" || !A.tomarFoto && window.Android) return "";
    const tiene = m.id && A.tieneFoto && A.tieneFoto(m.id);
    if (tiene) return `<div class="grupo-campo"><span class="lbl-campo">Foto del ticket</span>
      <div class="foto-fila"><button type="button" class="foto-mini" data-foto="ver"><img src="${A.foto(m.id)}" alt="Foto del ticket"></button>
      <div class="foto-bot"><button type="button" class="btn chico" data-foto="cam">Cambiar</button><button type="button" class="btn chico" data-foto="quitar">Quitar</button></div></div></div>`;
    return `<div class="grupo-campo"><span class="lbl-campo">Foto del ticket</span>
      <div class="fila-btn" style="margin-top:0"><button type="button" class="btn" data-foto="cam">Sacar foto</button><button type="button" class="btn" data-foto="gal">De la galería</button></div>
      ${m.id ? "" : `<small class="nota-cuotas" style="color:var(--tinta-tenue)">Guardo el gasto y después saco la foto.</small>`}</div>`;
  }

  function enlazarFoto(sh, m) {
    sh.querySelectorAll("[data-foto]").forEach((b) => b.onclick = () => {
      const a = b.dataset.foto;
      if (a === "ver") { verFoto(A.foto(m.id)); return; }
      if (a === "quitar") { A.borrarFoto(m.id); pintarEditor(); toast("Foto quitada"); return; }
      if (!A.tomarFoto) { toast("En el teléfono se abre la cámara o la galería"); return; }
      let id = m.id;
      if (!id) { id = guardarEditor("approved", true); if (!id) return; }
      else leerCampos();
      A.tomarFoto(id, a === "cam");
    });
  }

  function verFoto(src) {
    if (!src) return;
    let v = $("#visor");
    if (!v) { v = document.createElement("div"); v.id = "visor"; document.body.appendChild(v); }
    v.innerHTML = `<img src="${src}" alt="Foto del ticket"><button class="cerrar-v" aria-label="Cerrar">×</button>`;
    v.classList.add("on");
    v.onclick = () => v.classList.remove("on");
  }

  window.__onFoto = (id, ok) => {
    if (ok) toast("Foto guardada");
    if (st.editing && st.editing.id === Number(id)) pintarEditor();
  };

  // Un mes que todavía no empieza: solo lo que ya tienes para pagar
  function vistaMesFuturo(nombreMes) {
    const items = delMes(st.mesY, st.mesM);
    const total = items.reduce((s2, x) => s2 + aPesos(Number(x.f.monto) || 0, x.f.cur || "ARS"), 0);
    const cuotas = items.filter((x) => x.f.cuotas > 0).length;
    return `<header class="mes-head">
      <div class="mes-nav">
        <button class="flecha" data-mes="-1" aria-label="Mes anterior"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
        <h1>${esc(capital(nombreMes))}</h1>
        <button class="flecha" data-mes="1" aria-label="Mes siguiente" ${monthStart(st.mesY, st.mesM) >= monthStart(new Date().getFullYear(), new Date().getMonth() + 12) ? "disabled" : ""}><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
      </div>
      <div class="futuro-top"><small>Ya tienes para pagar</small><strong>${money(Math.round(total))}</strong>
        <span>${items.length ? `${items.length} ${items.length === 1 ? "pago" : "pagos"}${cuotas ? `, ${cuotas} ${cuotas === 1 ? "es cuota" : "son cuotas"}` : ""}` : "Todavía nada anotado para este mes"}</span></div>
      <p class="nota-pend">Este mes todavía no empieza. Los gastos del día a día aparecen cuando llegue.</p>
    </header>
    ${pagosMesHTML(st.mesY, st.mesM)}
    <div class="pad bloque"><button class="btn ancho" data-act="mesHoy">Volver al mes actual</button></div>`;
  }

  // ---- respaldo cifrado ----
  function abrirRespaldo() {
    cerrarGuia();
    st.editing = { respaldo: true };
    $("#sheet").innerHTML = `<div class="asa"></div><h2>Guardar respaldo</h2>
      <p style="margin:-6px 0 14px;color:var(--tinta-suave);font-size:14px">Guardo tus movimientos, ajustes y fotos de tickets en un archivo cifrado. Solo se abre con esta contraseña. Si la olvidas, nadie puede abrirlo, ni siquiera yo.</p>
      <div class="grupo-campo"><label class="lbl-campo" for="rp1">Contraseña, de 6 letras o más</label><input class="campo" id="rp1" type="password" autocomplete="new-password"></div>
      <div class="grupo-campo"><label class="lbl-campo" for="rp2">Repítela</label><input class="campo" id="rp2" type="password" autocomplete="new-password"></div>
      <div class="botones"><button class="btn" data-c="no">Cancelar</button><button class="btn fuego" data-c="si">Guardar respaldo</button></div>`;
    $('[data-c="no"]').onclick = cerrarEditor;
    $('[data-c="si"]').onclick = () => {
      const p1 = $("#rp1").value, p2 = $("#rp2").value;
      if (p1.length < 6) { toast("La contraseña necesita 6 letras o más"); $("#rp1").focus(); return; }
      if (p1 !== p2) { toast("Las dos contraseñas no son iguales"); $("#rp2").focus(); return; }
      const b = $('[data-c="si"]'); b.disabled = true; b.textContent = "Guardando…";
      setTimeout(() => {
        const r = A.exportBackupSeguro ? A.exportBackupSeguro(p1) : "";
        cerrarEditor();
        toast(r ? "Respaldo guardado en " + r : "No pude guardar el respaldo");
      }, 60);
    };
    abrirHoja();
    setTimeout(() => $("#rp1").focus(), 320);
  }

  window.__onBackupPass = () => {
    cerrarGuia();
    st.editing = { respaldo: true };
    $("#sheet").innerHTML = `<div class="asa"></div><h2>Abrir respaldo</h2>
      <p style="margin:-6px 0 14px;color:var(--tinta-suave);font-size:14px">Escribe la contraseña que pusiste al guardarlo. Lo que tienes ahora en Comanda se reemplaza por lo del respaldo.</p>
      <div class="grupo-campo"><label class="lbl-campo" for="rpa">Contraseña del respaldo</label><input class="campo" id="rpa" type="password" autocomplete="current-password"></div>
      <div class="botones"><button class="btn" data-c="no">Cancelar</button><button class="btn fuego" data-c="si">Cargar respaldo</button></div>`;
    $('[data-c="no"]').onclick = cerrarEditor;
    $('[data-c="si"]').onclick = () => {
      const b = $('[data-c="si"]'); b.disabled = true; b.textContent = "Abriendo…";
      setTimeout(() => {
        const n = A.restoreBackup ? A.restoreBackup($("#rpa").value) : -2;
        if (n === -1) { b.disabled = false; b.textContent = "Cargar respaldo"; toast("Esa contraseña no abre el respaldo"); $("#rpa").select(); return; }
        cerrarEditor();
        if (n < 0) { toast("No pude abrir ese respaldo"); return; }
        toast(`Respaldo cargado: ${n} ${n === 1 ? "movimiento" : "movimientos"}`);
        render();
      }, 60);
    };
    abrirHoja();
    setTimeout(() => $("#rpa").focus(), 320);
  };

  // Módulo de Hoy: lo que falta pagar este mes, con lo vencido primero
  function pendientesHTML() {
    const set = api.settings();
    const d = new Date(), hoy = dayStart(Date.now());
    const mes = delMes(d.getFullYear(), d.getMonth());
    if (!(set.fijos || []).length) return `<section class="pendientes vacio"><div><b>Pagos pendientes</b><small>Anota el alquiler, los servicios o una compra en cuotas, y te aviso antes de que venzan.</small></div><button class="btn chico" data-act="nuevoFijo">Anotar</button></section>`;
    const prox = delMes(...ymMas(d.getFullYear(), d.getMonth(), 1)).filter((x) => x.ts <= addDays(hoy, 7));
    const items = mes.concat(prox).filter((x) => !x.pagado).map((x) => Object.assign(x, { faltan: Math.round((x.ts - hoy) / DAY) })).sort((a, b) => a.faltan - b.faltan);
    const falta = mes.filter((x) => !x.pagado).reduce((s2, x) => s2 + aPesos(Number(x.f.monto) || 0, x.f.cur || "ARS"), 0);
    const pagados = mes.filter((x) => x.pagado).length;
    if (!items.length) {
      const [sy2, sm2] = ymMas(d.getFullYear(), d.getMonth(), 1);
      const sig2 = delMes(sy2, sm2);
      const tot2 = sig2.reduce((s2, x) => s2 + aPesos(Number(x.f.monto) || 0, x.f.cur || "ARS"), 0);
      return `<section class="pendientes"><div class="pend-top"><h2>Pagos pendientes</h2><span class="ok">${mes.length ? "Todo pagado" : ""}</span></div><p class="pend-nada">${mes.length ? `Pagaste los ${mes.length} pagos de este mes.` : "Este mes no tienes pagos anotados."}</p>${sig2.length ? `<button class="pend-sig" data-irmes="1"><span>En ${esc(nombreMesCorto(sy2, sm2).toLowerCase())} tienes ${sig2.length} ${sig2.length === 1 ? "pago" : "pagos"}</span><b>${money(Math.round(tot2))}</b></button>` : ""}</section>`;
    }
    const fila = (x) => `<div class="pend-fila ${x.faltan < 0 ? "vencido" : x.faltan <= 3 ? "pronto" : ""}">
      <button class="pend-tx" data-fijo="${esc(x.f.id)}"><b>${esc(x.f.n)}</b><small>${esc(capital(cuandoVence(x.faltan)))}${x.f.cuotas > 0 ? `<span class="pend-cuota">, cuota ${x.idx + 1} de ${x.f.cuotas}</span>` : ""}</small></button>
      <span class="pend-m">${money(x.f.monto, x.f.cur || "ARS")}</span>
      <button class="btn chico fuego" data-pagar="${esc(x.f.id)}|${x.ym}">Pagar</button></div>`;
    const [sy, sm] = ymMas(d.getFullYear(), d.getMonth(), 1);
    const sig = delMes(sy, sm);
    const sigTot = sig.reduce((s2, x) => s2 + aPesos(Number(x.f.monto) || 0, x.f.cur || "ARS"), 0);
    const pie = sig.length ? `<button class="pend-sig" data-irmes="1"><span>En ${esc(nombreMesCorto(sy, sm).toLowerCase())} tienes ${sig.length} ${sig.length === 1 ? "pago" : "pagos"}</span><b>${money(Math.round(sigTot))}</b></button>` : "";
    return `<section class="pendientes">
      <div class="pend-top"><h2>Pagos pendientes</h2><span>${falta ? "Faltan " + money(Math.round(falta)) : ""}</span></div>
      ${pagados ? `<div class="pend-avance"><i style="width:${(pagados / mes.length) * 100}%"></i></div><small class="pend-sub">Pagaste ${pagados} de ${mes.length} este mes</small>` : ""}
      ${items.slice(0, 4).map(fila).join("")}
      ${items.length > 4 ? `<button class="link pend-mas" data-act="verMes">Ver los ${items.length} en Mes</button>` : ""}
      ${pie}
    </section>`;
  }

  // Resumen visible de una compra en cuotas: cuánto es cada una y hasta cuándo
  function planCuotasHTML(total, n, cur, ts) {
    if (n <= 1) return "";
    const d = new Date(ts || Date.now());
    const cuota = Math.round(((total || 0) / n) * 100) / 100;
    const [uy, um] = ymMas(d.getFullYear(), d.getMonth(), n - 1);
    const meses = Array.from({ length: Math.min(n, 12) }, (_, k) => { const [y, mm] = ymMas(d.getFullYear(), d.getMonth(), k); return nombreMesCorto(y, mm).slice(0, 3); });
    return `<div class="plan-cuotas">
      <div class="pc-top"><b>${n} cuotas de ${total ? money(cuota, cur) : "…"}</b><span>${total ? "Total " + money(total, cur) : "Escribe el monto total"}</span></div>
      <div class="pc-meses">${meses.map((x, k) => `<i class="${k === 0 ? "hoy" : ""}">${esc(x)}</i>`).join("")}${n > 12 ? `<i>+${n - 12}</i>` : ""}</div>
      <small>Anoto la primera cuota hoy. Las otras ${n - 1} quedan en Pagos pendientes y te aviso antes de cada una. La última es en ${esc(nombreMesCorto(uy, um).toLowerCase())} de ${uy}.</small>
    </div>`;
  }

  // ---------------- Editor ----------------
  function cerrarGuia() { const g = $("#guia"); if (g && g.classList.contains("on")) st.guiaAbierta && st.guiaAbierta(); }

  function abrirEditor(id, modo) {
    cerrarGuia();
    let m;
    if (id) {
      const all = api.list(0, Date.now() + 365 * DAY);
      m = all.find((x) => x.id === id);
      if (!m) return;
      m = Object.assign({}, m, { _catOrig: m.category });
    } else {
      const cts = api.settings().accounts;
      m = { id: null, ts: Date.now(), amount: 0, currency: "ARS", type: "gasto", status: "approved", category: "otros", merchant: "", note: "", source: "manual", app_name: "", account: cts.some((c) => c.id === "efectivo") ? "efectivo" : (cts[0] || {}).id || "",
        _modo: modo || "", _desde: (cts.find((c) => c.id !== "efectivo") || {}).id || "", _hacia: (cts.find((c) => c.id === "mp") || cts[0] || {}).id || "" };
    }
    st.editing = m;
    $("#sheet").classList.add("pantalla");
    pintarEditor();
    $("#sheet").scrollTop = 0;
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
    $("#sheet").innerHTML = `<div class="hoja-top"><button type="button" class="cerrar-h" data-cerrar-x aria-label="Cerrar">×</button>
      <h2>${m.id ? (m.status === "pending" ? "Revisar comanda" : "Editar movimiento") : "Anotar a mano"}</h2></div>
      ${m.id || m._modo === "traspaso" ? "" : `<div class="rapidas">${RAPIDAS.filter((r) => !r.solo || cuentas.some((c) => c.id === r.solo)).map((r) => `<button type="button" data-rap="${r.id}" class="${m._rap === r.id ? "on" : ""}">${esc(r.n)}</button>`).join("")}</div>`}
      <div class="segm tipo-${m._modo === "traspaso" ? "tras" : m.type}" role="group" aria-label="Tipo">
        <button type="button" data-tipo="gasto" class="g ${m._modo !== "traspaso" && m.type === "gasto" ? "on" : ""}"><i>−</i>Gasto</button>
        <button type="button" data-tipo="ingreso" class="i ${m._modo !== "traspaso" && m.type === "ingreso" ? "on" : ""}"><i>+</i>Ingreso</button>
        ${m.id ? `<button type="button" disabled style="opacity:.35">Traspaso</button>` : `<button type="button" data-tipo="traspaso" class="t ${m._modo === "traspaso" ? "on" : ""}"><i>⇄</i>Traspaso</button>`}
      </div>
      <p class="tipo-ayuda">${m._modo === "traspaso" ? "Pasas plata entre tus cuentas. No es gasto ni ingreso: resto en una y sumo en la otra." : m.type === "ingreso" ? "Escribe el monto sin signo. Lo sumo a tu saldo." : "Escribe el monto sin signo. Lo resto de tu saldo y lo sumo a tus gastos."}</p>
      <div class="monto-in ${m._modo === "traspaso" ? "tras" : m.type}"><span class="signo-monto" aria-hidden="true">${m._modo === "traspaso" ? "" : m.type === "ingreso" ? "+" : "−"}</span><button type="button" class="moneda" data-moneda aria-label="Cambiar moneda">${m.currency === "USD" ? "U$S" : m.currency === "USDT" ? "USDT" : "$"}</button><input id="monto" inputmode="decimal" placeholder="0" value="${esc(montoTxt)}" aria-label="Monto"></div>
      ${m._modo === "traspaso" ? `
      <div class="grupo-campo"><span class="lbl-campo">Desde</span><div class="cats">${cuentas.map((c) => `<button type="button" data-desde="${esc(c.id)}" class="${m._desde === c.id ? "on" : ""}" style="--c:var(--rojo)">${esc(c.n)}</button>`).join("")}</div></div>
      <div class="grupo-campo"><span class="lbl-campo">Hacia</span><div class="cats">${cuentas.map((c) => `<button type="button" data-hacia="${esc(c.id)}" class="${m._hacia === c.id ? "on" : ""}" style="--c:var(--albahaca)">${esc(c.n)}</button>`).join("")}</div></div>
      ${m._desde && m._hacia && curDe(m._desde) !== curDe(m._hacia) ? `<div class="grupo-campo"><label class="lbl-campo" for="montoB">Cuánto entra en ${esc(nombreCuenta(m._hacia))}, en ${esc(curDe(m._hacia))}</label><input class="campo" id="montoB" inputmode="decimal" placeholder="${montoBSugerido(m) ? "Con el precio de hoy: " + (entero(montoBSugerido(m)) ? fmtNum0 : fmtNum2).format(montoBSugerido(m)) : "0"}" value="${m._montoB ? esc(String(m._montoB).replace(".", ",")) : ""}"></div>` : ""}
      <input type="hidden" id="comercio" value=""><div hidden>` : ""}
      ${m._modo !== "traspaso" && m.currency !== "ARS" ? `<div class="grupo-campo"><label class="lbl-campo" for="arsIn">Equivale en pesos (para sumarlo al mes)</label><input class="campo" id="arsIn" inputmode="decimal" placeholder="${tasa(m.currency) ? "Con el dólar de hoy: " + money(Math.round((m.amount || 0) * tasa(m.currency))) : "$ 0"}" value="${m.ars ? esc((entero(m.ars) ? fmtNum0 : fmtNum2).format(m.ars)) : ""}"></div>` : ""}
      <div class="grupo-campo"><label class="lbl-campo" for="comercio">Dónde o a quién</label>
        <input class="campo" id="comercio" value="${esc(m.merchant)}" placeholder="Ej.: Carrefour, Juan, alquiler"></div>
      ${m._modo !== "traspaso" && m.type === "gasto" && m.currency !== "USDT" && (!m.id || m.status === "pending") ? `<div class="grupo-campo"><label class="lbl-campo" for="cuotasIn">¿En cuotas?</label>
        <select class="select" id="cuotasIn">${[1, 2, 3, 4, 5, 6, 9, 10, 12, 18, 24].map((n) => `<option value="${n}" ${Number(m._cuotas || 1) === n ? "selected" : ""}>${n === 1 ? "En un pago" : n + " cuotas"}</option>`).join("")}</select>
        <div id="planCuotas">${planCuotasHTML(m.amount, Number(m._cuotas) || 1, m.currency, m.ts)}</div></div>` : ""}
      <div class="grupo-campo"><span class="lbl-campo">Categoría</span><div class="cats">
        ${cats.map((c) => `<button type="button" data-cat="${c.id}" class="${m.category === c.id ? "on" : ""}" style="--c:${c.c}">${esc(c.n)}</button>`).join("")}
      </div></div>
      <div class="grupo-campo"><span class="lbl-campo">Cuenta</span><div class="cats">
        ${cuentas.map((c) => `<button type="button" data-cta="${esc(c.id)}" class="${m.account === c.id ? "on" : ""}" style="--c:var(--fuego)">${esc(c.n)}</button>`).join("")}
      </div></div>
      ${m._modo === "traspaso" ? "</div>" : ""}
      <div class="grupo-campo dos">
        <div><label class="lbl-campo" for="fecha">Día</label><input class="campo" type="date" id="fecha" value="${fecha}" style="color-scheme:dark"></div>
        <div><label class="lbl-campo" for="horaIn">Hora</label><input class="campo" type="time" id="horaIn" value="${hh}" style="color-scheme:dark"></div>
      </div>
      <div class="grupo-campo"><label class="lbl-campo" for="nota">Nota</label><input class="campo" id="nota" value="${esc(m.note)}" placeholder="Opcional"></div>
      ${fotoHTML(m)}
      ${m.raw ? `<div class="grupo-campo"><span class="lbl-campo">Aviso original de ${esc(m.app_name || "la app")}</span><div class="original">${esc(m.raw)}</div></div>` : ""}
      <div class="botones">
        ${m.id && m.status === "pending"
          ? `<button class="btn" data-guardar="discarded">Descartar</button><button class="btn verde" data-guardar="approved">Despachar</button><button class="btn ancho2" data-guardar="pending">Guardar sin despachar</button>`
          : `<button class="btn" data-cerrar>Cancelar</button><button class="btn fuego" data-guardar="${m.id ? m.status : "approved"}">Guardar</button>`}
      </div>
      ${m.id ? `<button class="borrar" data-borrar>Borrar este movimiento</button>` : ""}`;

    const sh = $("#sheet");
    sh.querySelectorAll("[data-desde]").forEach((b) => b.onclick = () => { leerCampos(); m._desde = b.dataset.desde; m.currency = curDe(m._desde); pintarEditor(); });
    sh.querySelectorAll("[data-hacia]").forEach((b) => b.onclick = () => { leerCampos(); m._hacia = b.dataset.hacia; pintarEditor(); });
    sh.querySelectorAll("[data-tipo]").forEach((b) => b.onclick = () => {
      leerCampos();
      if (b.dataset.tipo === "traspaso") { m._modo = "traspaso"; pintarEditor(); return; }
      m._modo = ""; m.type = b.dataset.tipo;
      if (m.type === "ingreso") { if (!cat(m.category).ing) m.category = "ingresos"; } else if (cat(m.category).ing) m.category = "otros";
      pintarEditor();
    });
    $("[data-moneda]", sh).onclick = () => { leerCampos(); m.currency = m.currency === "ARS" ? "USD" : m.currency === "USD" ? "USDT" : "ARS"; pintarEditor(); };
    sh.querySelectorAll("[data-cat]").forEach((b) => b.onclick = () => { leerCampos(); m.category = b.dataset.cat; pintarEditor(); });
    sh.querySelectorAll("[data-cta]").forEach((b) => b.onclick = () => { leerCampos(); m.account = b.dataset.cta; if (curDe(m.account) !== "ARS") m.currency = curDe(m.account); pintarEditor(); });
    sh.querySelectorAll("[data-rap]").forEach((b) => b.onclick = () => {
      leerCampos();
      const r = RAPIDAS.find((x) => x.id === b.dataset.rap);
      Object.assign(m, { currency: "ARS" }, r.set, { _rap: r.id });
      if (r.modo) { m._modo = r.modo; if (!cuentas.some((c) => c.id === m._desde)) m._desde = (cuentas.find((c) => c.cur === "ARS" && c.id !== "efectivo") || {}).id || ""; }
      if (r.set.merchant === undefined && m._autoMerchant) m.merchant = "";
      pintarEditor();
      setTimeout(() => $("#monto").focus(), 50);
    });
    sh.querySelectorAll("[data-guardar]").forEach((b) => b.onclick = () => guardarEditor(b.dataset.guardar));
    enlazarFoto(sh, m);
    const com = $("#comercio", sh);
    if (com && m._modo !== "traspaso") com.addEventListener("change", () => {
      const r = reglaDe(com.value);
      if (r && r !== m.category && (m.category === "otros" || !m.id) && CATS.some((c) => c.id === r && !!c.ing === (m.type === "ingreso"))) {
        m.category = r;
        sh.querySelectorAll("[data-cat]").forEach((b) => b.classList.toggle("on", b.dataset.cat === r));
      }
    });
    const cu = $("#cuotasIn", sh); if (cu) cu.onchange = () => { leerCampos(); pintarEditor(); };
    // al escribir el monto, actualizo las ayudas sin redibujar (así no se pierde el foco)
    $("#monto", sh).addEventListener("input", () => {
      const mi = $("#monto"); if (/-/.test(mi.value)) mi.value = mi.value.replace(/-/g, "");
      const v = numero($("#monto").value) || 0;
      const ars = $("#arsIn"); if (ars && tasa(m.currency)) ars.placeholder = "Con el dólar de hoy: " + money(Math.round(v * tasa(m.currency)));
      const mb = $("#montoB"); if (mb) { const sug = montoBSugerido(Object.assign({}, m, { amount: v })); mb.placeholder = sug ? "Con el precio de hoy: " + (entero(sug) ? fmtNum0 : fmtNum2).format(sug) : "0"; }
      const pc = $("#planCuotas"), cu = $("#cuotasIn");
      if (pc && cu) pc.innerHTML = planCuotasHTML(v, Number(cu.value) || 1, m.currency, m.ts);
    });
    const c = $("[data-cerrar]", sh); if (c) c.onclick = cerrarEditor;
    $("[data-cerrar-x]", sh).onclick = cerrarEditor;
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
    // Un monto con signo menos es plata que sale: lo guardo como gasto, en positivo
    if (m.amount < 0) {
      m.amount = -m.amount;
      if (m.type === "ingreso" && m._modo !== "traspaso") { m.type = "gasto"; if (cat(m.category).ing) m.category = "otros"; }
    }
    m.merchant = $("#comercio").value.trim();
    m.note = $("#nota").value.trim();
    if ($("#arsIn")) m.ars = Math.abs(numero($("#arsIn").value) || 0) || Math.round(m.amount * tasa(m.currency)) || 0; else if (m.currency === "ARS") m.ars = 0;
    if ($("#montoB")) m._montoB = numero($("#montoB").value) || 0;
    if ($("#cuotasIn")) m._cuotas = Number($("#cuotasIn").value) || 1;
    const f = $("#fecha").value, h = $("#horaIn").value;
    if (f) {
      const [y, mo, d] = f.split("-").map(Number);
      const [hh, mm] = (h || "12:00").split(":").map(Number);
      m.ts = new Date(y, mo - 1, d, hh, mm).getTime();
    }
  }

  function guardarEditor(status, quedarse) {
    leerCampos();
    const m = st.editing;
    if (!m.amount) { toast("Escribe el monto"); $("#monto").focus(); return; }
    if (m._modo === "traspaso") {
      if (!m._desde || !m._hacia || m._desde === m._hacia) { toast("Elige dos cuentas distintas"); return; }
      const pair = "m" + Date.now();
      const cA = curDe(m._desde), cB = curDe(m._hacia);
      if (cA !== cB && !m._montoB) m._montoB = montoBSugerido(m);
      if (cA !== cB && !m._montoB) { toast("Escribe cuánto entra en " + nombreCuenta(m._hacia)); return; }
      const base = { ts: m.ts, status: "approved", category: "traspaso", note: m.note, source: "manual", app_name: "", pair };
      api.add(Object.assign({}, base, { type: "gasto", amount: m.amount, currency: cA, account: m._desde, merchant: "Traspaso" }));
      api.add(Object.assign({}, base, { type: "ingreso", amount: cA === cB ? m.amount : m._montoB, currency: cB, ars: cA === "ARS" && cB !== "ARS" ? m.amount : 0, account: m._hacia, merchant: "Traspaso" }));
      cerrarEditor(); vib(14); toast("Traspaso anotado"); render();
      return;
    }
    m.status = status;
    m.doubtful = false;
    let plan = null;
    if (m.type === "gasto" && Number(m._cuotas) > 1 && status !== "discarded") {
      const n = Number(m._cuotas), total = m.amount;
      const d = new Date(m.ts);
      m.amount = Math.round((total / n) * 100) / 100;
      if (m.ars) m.ars = Math.round(m.ars / n);
      m.note = `Cuota 1 de ${n}, total ${money(total, m.currency)}` + (m.note ? `. ${m.note}` : "");
      plan = { id: nuevoId("c"), n: m.merchant || cat(m.category).n, monto: m.amount, cur: m.currency, dia: d.getDate(), cat: m.category, cuenta: m.account, clave: "", cuotas: n, desde: ymDe(d.getFullYear(), d.getMonth()), total };
    }
    delete m._cuotas;
    const aprende = m.merchant && status !== "discarded" && (m.id ? m._catOrig !== m.category : !["otros", "ingresos"].includes(m.category));
    delete m._rap; delete m._modo; delete m._desde; delete m._hacia; delete m._montoB; delete m._catOrig;
    let movId = m.id;
    const eraNuevo = !m.id;
    if (m.id) api.update(m); else movId = api.add(m);
    const aprendidas = aprende ? aprenderCategoria(Object.assign({}, m, { id: movId })) : 0;
    if (plan) {
      const s2 = api.settings();
      s2.fijos = (s2.fijos || []).concat([plan]);
      s2.pagos = s2.pagos || {}; s2.pagos[plan.id + "|" + plan.desde] = String(movId);
      api.saveSettings(s2);
    }
    vib(14);
    if (quedarse) {
      const guardado = api.list(0, Date.now() + 365 * DAY).find((x) => x.id === Number(movId));
      st.editing = Object.assign({}, guardado || m, { id: Number(movId), _catOrig: (guardado || m).category });
      pintarEditor();
      render();
      return Number(movId);
    }
    cerrarEditor();
    const base = status === "approved" ? (eraNuevo ? "Anotado" : "Guardado y despachado") : status === "discarded" ? "Descartada" : "Guardado";
    if (plan) toast(`Cuota 1 de ${plan.cuotas} anotada. Las otras ${plan.cuotas - 1} están en Pagos pendientes`);
    else toast(aprendidas > 1 ? `${base}. También cambié ${aprendidas === 2 ? "otra comanda" : aprendidas - 1 + " comandas más"} de ${m.merchant}` : aprendidas ? `${base}. La próxima vez pongo ${cat(m.category).n} sola` : base);
    render();
    return Number(movId);
  }

  function cerrarEditor() {
    st.editing = null;
    $("#scrim").classList.remove("on");
    $("#sheet").classList.remove("on");
    setTimeout(() => { if (!st.editing) $("#sheet").classList.remove("pantalla"); }, 340);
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
    s.querySelectorAll("[data-tras]").forEach((b) => b.onclick = () => abrirTraspaso(b.dataset.tras.split(",").map(Number)));
    s.querySelectorAll("[data-mazo]").forEach(enlazarMazo);
    s.querySelectorAll("[data-pagar]").forEach((b) => b.onclick = () => { const [id, ym] = b.dataset.pagar.split("|"); pagarFijo(id, ym); });
    s.querySelectorAll("[data-despagar]").forEach((b) => b.onclick = () => { const [id, ym] = b.dataset.despagar.split("|"); desmarcarFijo(id, ym); });
    s.querySelectorAll("[data-fijo]").forEach((b) => b.onclick = () => abrirFijo(b.dataset.fijo));
    s.querySelectorAll("[data-subsi]").forEach((b) => b.onclick = () => aceptarSub(b.dataset.subsi, true));
    s.querySelectorAll("[data-subno]").forEach((b) => b.onclick = () => aceptarSub(b.dataset.subno, false));
    s.querySelectorAll("[data-meta]").forEach((b) => b.onclick = () => abrirMeta(b.dataset.meta));
    s.querySelectorAll("[data-tarjeta]").forEach((b) => b.onclick = () => (st.tab === "bancos" ? abrirSaldo() : ir("bancos")));
    s.querySelectorAll("[data-irmes]").forEach((b) => b.onclick = () => {
      const d = new Date(); const [yy, mm] = ymMas(d.getFullYear(), d.getMonth(), Number(b.dataset.irmes));
      st.mesY = yy; st.mesM = mm; st.diaSel = null; if (st.tab !== "mes") ir("mes"); else { $("#screen").scrollTop = 0; render(); }
    });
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
        else if (k === "nombre") set[k] = String(i.value).trim().slice(0, 24);
        else if (k === "avisoDias") set[k] = Math.max(0, Math.min(10, Number(String(i.value).replace(/\D/g, "")) || 0));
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
    else if (a === "respaldo") abrirRespaldo();
    else if (a === "cargar") A.pickBackup();
    else if (a === "csv") exportarCSV();
    else if (a === "saldo") abrirSaldo();
    else if (a === "bancos") abrirBancos();
    else if (a === "verBancos") ir("bancos");
    else if (a === "traspaso") abrirEditor(null, "traspaso");
    else if (a === "buscar") { st.buscando = true; A.checkUpdate ? A.checkUpdate() : toast("En el teléfono busco en tu GitHub"); toast("Buscando versión nueva…"); }
    else if (a === "instalar") { A.installUpdate && A.installUpdate(); }
    else if (a === "guia") guia(st.tab);
    else if (a === "nuevoFijo") abrirFijo(null, false);
    else if (a === "buscador") abrirBuscador();
    else if (a === "topes") abrirTopes();
    else if (a === "nombre") abrirNombre();
    else if (a === "verMes") { const d = new Date(); st.mesY = d.getFullYear(); st.mesM = d.getMonth(); ir("mes"); }
    else if (a === "mesHoy") { const d = new Date(); st.mesY = d.getFullYear(); st.mesM = d.getMonth(); st.diaSel = null; $("#screen").scrollTop = 0; render(); }
    else if (a === "olvidarReglas") confirmar("¿Olvidar las categorías que aprendí?", "Los movimientos que ya tienes no cambian. Los avisos nuevos vuelven a usar la categoría que yo adivino.", "Olvidar", () => { const s2 = api.settings(); s2.reglas = {}; api.saveSettings(s2); toast("Listo, las olvidé"); render(); });
    else if (a === "nuevaCuota") abrirFijo(null, true);
    else if (a === "nuevaMeta") abrirMeta(null);
    else if (a === "cotizar") { if (A.cotizar) { st._pidioCotiz = true; A.cotizar(true); toast("Buscando la cotización…"); } else toast("En el teléfono la busco en internet"); }
    else if (a === "widget") { const ok = A.pinWidget ? A.pinWidget() : false; toast(ok ? "Elige dónde ponerlo en tu pantalla de inicio" : "Mantén apretada la pantalla de inicio, toca Widgets y busca Comanda", null, null); }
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
    { id: "envio", n: "Envío por Binance", solo: "binance", set: { type: "gasto", category: "familia", account: "binance", currency: "USDT", merchant: "Envío familiar" } },
    { id: "usdt", n: "Compra de USDT", solo: "binance", modo: "traspaso", set: { _desde: "mp", _hacia: "binance" } },
  ];
  const plegar = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  function defCuenta(pkg, label) {
    const hay = plegar(pkg + " " + (label || ""));
    const activas = api.settings().accounts.map((c) => c.id);
    for (const id of activas) { const b = BANCO[id]; if (b && b.k.some((k) => hay.includes(k))) return id; }
    return "";
  }

  function montoBSugerido(m) {
    if (!m._desde || !m._hacia || !m.amount) return 0;
    const a = curDe(m._desde), b = curDe(m._hacia);
    if (a === b) return 0;
    const desdePesos = a === "ARS" ? m.amount : m.amount * tasa(a, "compra");
    if (!desdePesos) return 0;
    if (b === "ARS") return Math.round(desdePesos);
    const t = tasa(b, "venta");
    return t ? Math.round((desdePesos / t) * 100) / 100 : 0;
  }

  const numero = (v) => { const t = String(v || "").trim(); if (!t) return null; return Math.round((parseFloat(t.replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", ".")) || 0) * 100) / 100; };

  function abrirSaldo() {
    cerrarGuia();
    const set = api.settings();
    const cs = saldos();
    st.editing = { saldo: true };
    $("#sheet").innerHTML = `<div class="asa"></div><h2>¿Cuánto tienes hoy?</h2>
      <p style="margin:-6px 0 16px;color:var(--tinta-suave);font-size:14px">Escribe el saldo que ves ahora en cada cuenta. Desde este momento sumo lo que entra y resto lo que despachas.</p>
      ${cs.map((c) => `<div class="fila-saldo"><label class="nom-saldo" for="sv-${esc(c.id)}">${esc(c.n)}${c.cur !== "ARS" ? ` <small style="color:var(--tinta-tenue)">en ${esc(c.cur)}</small>` : ""}</label><div class="saldo-in"><button type="button" class="signo ${c.set && c.saldo < 0 ? "on" : ""}" data-signo="${esc(c.id)}" aria-label="Saldo en negativo">−</button><input class="campo" id="sv-${esc(c.id)}" inputmode="decimal" data-cv="${esc(c.id)}" value="${c.set ? esc((entero(Math.abs(c.saldo)) ? fmtNum0 : fmtNum2).format(Math.abs(c.saldo))) : ""}" placeholder="${c.cur === "ARS" ? "$ 0" : "0 " + esc(c.cur)}"></div></div>`).join("")}
      <p class="nota-signo">Toca <b>−</b> si la cuenta está en negativo, por ejemplo lo que debes de una tarjeta de crédito.</p>
      <div class="botones"><button class="btn" data-c="no">Cancelar</button><button class="btn fuego" data-c="si">Guardar saldos</button></div>`;
    $('[data-c="no"]').onclick = cerrarEditor;
    $("#sheet").querySelectorAll("[data-signo]").forEach((b) => b.onclick = () => b.classList.toggle("on"));
    $('[data-c="si"]').onclick = () => {
      const now = Date.now();
      set.accounts = set.accounts.map((c) => {
        const bruto = numero($(`[data-cv="${c.id}"]`).value);
        const neg = $(`[data-signo="${c.id}"]`).classList.contains("on");
        const v = bruto === null ? null : (neg ? -Math.abs(bruto) : Math.abs(bruto));
        const actual = cs.find((x) => x.id === c.id);
        const cambia = v !== null && (!c.set || Math.abs(v - actual.saldo) > 0.004);
        return Object.assign({}, c, cambia ? { initial: v, since: now, set: true } : {});
      });
      api.saveSettings(set);
      cerrarEditor();
      toast("Saldos guardados");
      render();
    };
    abrirHoja();
  }

  function abrirBancos() {
    cerrarGuia();
    const set = api.settings();
    const activos = new Set(set.accounts.map((c) => c.id));
    const extra = set.accounts.filter((c) => !BANCO[c.id]);
    st.editing = { bancos: true };
    const chip = (b) => `<button type="button" class="${activos.has(b.id) ? "on" : ""}" data-banco="${esc(b.id)}" style="--c:var(--fuego)">${esc(b.n)}</button>`;
    $("#sheet").innerHTML = `<div class="asa"></div><h2>¿Dónde tienes cuenta?</h2>
      <p style="margin:-6px 0 14px;color:var(--tinta-suave);font-size:14px">Toca las que tienes. Si mañana abres otra, vuelves aquí y la sumas.</p>
      <input class="campo" id="buscaBanco" placeholder="Buscar banco o billetera" style="margin-bottom:14px">
      <span class="lbl-campo">Billeteras</span><div class="cats" style="margin-bottom:14px">${BANCOS.filter((b) => b.g === "billetera" || b.g === "efectivo").map(chip).join("")}</div>
      <span class="lbl-campo">Cripto y ahorro</span><div class="cats" style="margin-bottom:14px">${BANCOS.filter((b) => b.g === "cripto").map(chip).join("")}</div>
      <span class="lbl-campo">Bancos</span><div class="cats" style="margin-bottom:14px">${BANCOS.filter((b) => b.g === "banco").map(chip).join("")}${extra.map((c) => `<button type="button" class="on" data-banco="${esc(c.id)}" style="--c:var(--fuego)">${esc(c.n)}</button>`).join("")}</div>
      <label class="lbl-campo" for="otroBanco">¿Otra que no está?</label><input class="campo" id="otroBanco" placeholder="Por ejemplo, Banco Santa Fe">
      <div class="botones"><button class="btn" data-c="no">Cancelar</button><button class="btn fuego" data-c="si">Guardar</button></div>`;
    $("#sheet").querySelectorAll("[data-banco]").forEach((b) => b.onclick = () => {
      const id = b.dataset.banco;
      if (activos.has(id)) activos.delete(id); else activos.add(id);
      b.classList.toggle("on", activos.has(id));
    });
    $("#buscaBanco").oninput = (e) => {
      const q = plegar(e.target.value);
      $("#sheet").querySelectorAll("[data-banco]").forEach((b) => { b.hidden = q && !plegar(b.textContent).includes(q); });
    };
    $('[data-c="no"]').onclick = cerrarEditor;
    $('[data-c="si"]').onclick = () => {
      const otro = ($("#otroBanco").value || "").trim();
      if (otro) activos.add("x-" + plegar(otro).replace(/[^a-z0-9]+/g, "") + "|" + otro);
      const viejas = Object.fromEntries(set.accounts.map((c) => [c.id, c]));
      const orden = BANCOS.map((b) => b.id).concat(extra.map((c) => c.id));
      const ids = Array.from(activos).sort((a, b) => (orden.indexOf(a) < 0 ? 99 : orden.indexOf(a)) - (orden.indexOf(b) < 0 ? 99 : orden.indexOf(b)));
      set.accounts = ids.map((id) => {
        if (id.includes("|")) { const [i2, n] = id.split("|"); return viejas[i2] || nueva(i2, n); }
        return viejas[id] || nueva(id);
      });
      api.saveSettings(set);
      const sinSaldo = set.accounts.some((c) => !c.set);
      cerrarEditor();
      render();
      if (sinSaldo) setTimeout(abrirSaldo, 350); else toast("Bancos guardados");
    };
    abrirHoja();
  }

  function abrirTraspaso(ids) {
    cerrarGuia();
    const all = api.pending().concat(api.list(0, Date.now() + DAY));
    const legs = ids.map((id) => all.find((x) => x.id === id)).filter(Boolean);
    if (!legs.length) return;
    const t = agrupar(legs)[0];
    const pend = legs.some((m) => m.status === "pending");
    st.editing = { traspaso: true };
    $("#sheet").innerHTML = `<div class="asa"></div><h2>Traspaso entre tus cuentas</h2>
      <div class="monto-in"><span>$</span><input value="${esc((entero(t.amount) ? fmtNum0 : fmtNum2).format(t.amount))}" disabled aria-label="Monto"></div>
      <p style="margin:0 0 14px;font-size:16px"><b>${esc(rutaTraspaso(t))}</b></p>
      <p style="margin:0 0 16px;color:var(--tinta-suave);font-size:14px">No suma a tus gastos ni a tus ingresos. Solo resta el saldo de una cuenta y lo suma a la otra.</p>
      ${legs.map((m) => m.raw ? `<div class="grupo-campo"><span class="lbl-campo">Aviso de ${esc(m.app_name || "la app")}</span><div class="original">${esc(m.raw)}</div></div>` : "").join("")}
      <div class="botones">${pend ? `<button class="btn" data-c="sep">No es un traspaso</button><button class="btn fuego" data-c="ok">Despachar</button>` : `<button class="btn" data-c="no">Cerrar</button><button class="btn peligro" data-c="sep">Separar</button>`}</div>`;
    const b = (k) => $(`[data-c="${k}"]`);
    if (b("no")) b("no").onclick = cerrarEditor;
    if (b("ok")) b("ok").onclick = () => { api.setStatus(ids, "approved"); cerrarEditor(); toast("Traspaso despachado"); render(); };
    b("sep").onclick = () => { separar(ids); api.setStatus(ids, "pending"); cerrarEditor(); toast("Ahora son dos comandas separadas"); render(); };
    abrirHoja();
  }

  $("#sheet").addEventListener("focusin", (e) => {
    const el = e.target;
    if (!el.matches || !el.matches("input, textarea, select")) return;
    setTimeout(() => { try { el.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (x) {} }, 280);
  });

  function abrirHoja() {
    $("#sheet").classList.remove("pantalla");
    $("#scrim").classList.add("on");
    $("#sheet").classList.add("on");
  }

  // ---------------- Comandita, la guía ----------------
  const CARA = `<img src="img/comandita-cara.webp" alt="" width="40" height="40">`;
  const CUERPO = `<img src="img/comandita.webp" alt="" width="62" height="80">`;

  const GUIA = {
    inicio: [
      { t: "¡Hola! Soy Comandita", p: "Te ayudo a llevar tus gastos sin anotar casi nada. Te muestro lo básico en un minuto." },
      { t: "Leo tus avisos de pago", p: "Cuando pagas con Mercado Pago, tu banco o tu tarjeta, el aviso trae el monto y yo lo anoto solo. Nunca leo códigos ni claves.", si: () => !(A.listenerEnabled ? A.listenerEnabled() : true), b: "Dar permiso", act: "permiso" },
      { t: "Cada pago es una comanda", p: "Deslízala a la derecha para despacharla o a la izquierda si no va. Si la tocas, puedes cambiar el monto, el lugar o la categoría." },
      { t: "Lo que no avisa, lo anotas tú", p: "Efectivo, propinas o una compra de Mercado Libre: toca el botón dorado + y elige el atajo." },
      { t: "Tus bancos", p: "Dime en qué bancos y billeteras tienes cuenta, y cuánto hay en cada una. Así sabes siempre dónde está tu plata.", b: "Elegir bancos", act: "bancos" },
      { t: "Traspasos", p: "Si pasas plata de Galicia a Mercado Pago, junto los dos avisos en una comanda de traspaso. No es gasto: solo mueve el saldo." },
      { t: "Cierre de caja", p: "Cada noche te aviso cuántas comandas quedan por despachar. La hora la cambias en Ajustes." },
    ],
    hoy: [{ t: "Tu día", p: "Arriba ves lo que gastaste hoy y tu saldo. Abajo, las comandas por despachar y el cierre de caja con lo que ya aprobaste." },
          { t: "¿Una comanda rara?", p: "Si dice que no sabe si es un pago, tócala y revisa el aviso original antes de despacharla." }],
    mes: [{ t: "El calor del mes", p: "Cuanto más dorado el día, más gastaste. Toca un día para ver qué pagaste." },
          { t: "Comparado con el mes pasado", p: "Arriba te cuento si vas gastando más o menos que el mes anterior a la misma altura, y qué subió." },
          { t: "Pagos del mes", p: "Anota el alquiler, los servicios y las compras en cuotas. Te aviso unos días antes de cada vencimiento, y si el pago llega por aviso del banco lo marco pagado solo." },
          { t: "Para Excel", p: "Al final de esta pantalla puedes guardar el mes en un archivo que abre Excel o Google Sheets." }],
    bancos: [{ t: "Tus tarjetas", p: "Cada tarjeta es una cuenta tuya con su saldo. Tócala para ajustarlo, o usa Agregar o quitar cuando abras una cuenta nueva." },
           { t: "Traspasos", p: "Si mueves plata entre tus cuentas y un banco no avisa, anótalo con Anotar un traspaso. No cuenta como gasto." },
           { t: "Metas de ahorro", p: "Ponle un número a lo que quieres juntar. Si la unes a Binance, la barra avanza sola cada vez que compras USDT." },
           { t: "Dólar hoy", p: "Traigo el precio del dólar y del USDT de internet. Solo pregunto el precio: no mando ningún dato tuyo." },
           { t: "Tus apps de pago", p: "Abajo eliges qué apps leo y a qué cuenta van sus avisos. Si Mercado Libre y Mercado Pago avisan la misma compra, la cuento una vez." }],
    ajustes: [{ t: "Tu app, bajo llave", p: "Con el bloqueo activo, nadie abre Comanda sin tu huella o tu PIN. Los avisos originales y tus notas se guardan cifrados en el teléfono." },
              { t: "Internet", p: "Comanda solo usa internet para buscar versiones nuevas en tu GitHub y para saber el precio del dólar. Tus gastos nunca salen del teléfono." },
              { t: "Widget", p: "Pon Comanda en tu pantalla de inicio para ver lo que gastaste hoy sin abrir la app." },
              { t: "Respaldo", p: "Antes de cambiar de teléfono, guarda un respaldo. Va cifrado con tu contraseña y lleva las fotos de los tickets." }],
  };

  function guia(clave) {
    const pasos = (GUIA[clave] || GUIA.hoy).filter((x) => !x.si || x.si());
    let i = 0;
    let g = $("#guia");
    if (!g) { g = document.createElement("div"); g.id = "guia"; g.className = "guia"; g.setAttribute("role", "dialog"); $("#app").appendChild(g); }
    const pintar = () => {
      const x = pasos[i], ult = i === pasos.length - 1;
      g.innerHTML = `<button class="cerrar-g" aria-label="Cerrar">×</button>
        <div class="guia-fila"><div class="guia-cara">${CUERPO}</div><div class="guia-tx"><b>${esc(x.t)}</b><p>${esc(x.p)}</p></div></div>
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
  window.__onResume = () => {
    const t = A.irA ? A.irA() : "";
    if (t && !st.editing) { ir(t); return; }
    if (!st.editing) refrescarHoy();
  };
  window.__onCotiz = (ok) => {
    if (st.editing || !ok) { if (st.tab === "bancos" && !ok && st._pidioCotiz) toast("No pude traer la cotización. Revisa tu internet."); st._pidioCotiz = false; return; }
    st._pidioCotiz = false;
    if (st.tab === "bancos") { const s = $("#screen"), y = s.scrollTop; render(); s.scrollTop = y; }
  };
  window.__onImported = () => render();
  window.__onUpdate = (txt) => {
    let r = {}; try { r = JSON.parse(txt); } catch (e) {}
    const manual = st.buscando; st.buscando = false;
    if (r.estado === "apk") { st.apkNueva = r.version || "nueva"; if (!st.editing) refrescarHoy(); }
    else if (manual) toast(r.estado === "error" ? "No pude revisar GitHub ahora. Prueba más tarde." : r.estado === "pantallas" ? "Comanda se actualizó" : "Comanda está al día");
  };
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
    const KEY = "comanda-demo-v6";
    const ls = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
    let db = JSON.parse(ls.get(KEY) || "null");
    if (!db) {
      db = { seq: 1, movs: [], apps: {}, settings: { budget: 30000 } };
      const hace = (d) => { const x = new Date(now); x.setDate(1); x.setHours(0, 0, 0, 0); return x.getTime(); };
      const now = new Date();
      const at = (dOff, h, mi) => { const d = new Date(now); d.setDate(d.getDate() + dOff); d.setHours(h, mi, 0, 0); return d.getTime(); };
      const add = (o) => db.movs.push(Object.assign({ id: db.seq++, currency: "ARS", type: "gasto", status: "approved", note: "", doubtful: false, raw: "", account: /mercado/.test(o.source || "") ? "mp" : o.source === "manual" ? "efectivo" : /brubank/.test(o.source || "") ? "brubank" : "galicia", pair: "" }, o));
      db.settings.accounts = [
        { id: "efectivo", n: "Efectivo", initial: 85000, since: hace(), set: true },
        { id: "mp", n: "Mercado Pago", initial: 2900000, since: hace(), set: true },
        { id: "brubank", n: "Brubank", initial: 240000, since: hace(), set: true },
        { id: "galicia", n: "Galicia", initial: 900000, since: hace(), set: true },
        { id: "patagonia", n: "Banco Patagonia", initial: 100000, since: hace(), set: true },
        { id: "binance", n: "Binance", cur: "USDT", initial: 420, since: hace(), set: true },
      ];
      const ymHoy = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
      const ymAnt = (() => { const d = new Date(now.getFullYear(), now.getMonth() - 2, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; })();
      db.settings.fijos = [
        { id: "f1", n: "Alquiler", monto: 480000, cur: "ARS", dia: Math.min(28, now.getDate() + 1), cat: "hogar", cuenta: "galicia", clave: "", cuotas: 0, desde: ymHoy },
        { id: "f2", n: "Edenor", monto: 18200, cur: "ARS", dia: 12, cat: "servicios", cuenta: "galicia", clave: "edenor", cuotas: 0, desde: ymHoy },
        { id: "f3", n: "Netflix", monto: 11999, cur: "ARS", dia: 3, cat: "servicios", cuenta: "mp", clave: "netflix", cuotas: 0, desde: ymHoy },
        { id: "c1", n: "Heladera en Mercado Libre", monto: 95000, cur: "ARS", dia: 8, cat: "compras", cuenta: "mp", clave: "", cuotas: 6, desde: ymAnt, total: 570000 },
      ];
      db.settings.pagos = { ["f3|" + ymHoy]: "x" };
      db.settings.nombre = "Joao";
      db.settings.topes = { comida: 300000, salidas: 90000 };
      add({ ts: at(-36, 8, 0), amount: 4999, merchant: "Spotify", category: "servicios", source: "com.mercadopago.wallet", app_name: "Mercado Pago", raw: "Pagaste $ 4.999 a Spotify", status: "approved" });
      add({ ts: at(-6, 8, 0), amount: 4999, merchant: "Spotify", category: "servicios", source: "com.mercadopago.wallet", app_name: "Mercado Pago", raw: "Pagaste $ 4.999 a Spotify", status: "approved" });
      for (let d = 2; d < now.getDate(); d += 2) add({ ts: at(-(now.getDate() - d), d % 4 ? 1 : 16, 10), amount: 6000 + ((d * 1931) % 14000), type: "ingreso", merchant: "Propina", category: "propinas", source: "manual", status: "approved" });
      db.settings.metas = [
        { id: "g1", n: "Viaje a Portugal", meta: 1500, cur: "USDT", cuenta: "binance", actual: 0 },
        { id: "g2", n: "Fondo de emergencia", meta: 1000000, cur: "ARS", cuenta: "", actual: 320000 },
      ];
      add({ ts: at(0, 9, 12), amount: 2300, merchant: "Kiosco Lo de Tito", category: "super", source: "ar.com.bancar.uala", app_name: "Ualá", raw: "Compra de $ 2.300 en Kiosco Lo de Tito", status: "approved" });
      add({ ts: at(0, 13, 40), amount: 4560, merchant: "Uber", category: "transporte", source: "com.ubercab", app_name: "Uber", raw: "Tu viaje costó $ 4.560", status: "approved" });
      add({ ts: at(0, 14, 32), amount: 12345.5, merchant: "Rappi", category: "comida", source: "com.mercadopago.wallet", app_name: "Mercado Pago", raw: "Pagaste $ 12.345,50 a Rappi", status: "pending" });
      add({ ts: at(0, 16, 5), amount: 8900, merchant: "Farmacity", category: "salud", source: "com.galicia", app_name: "Galicia", raw: "Tu compra de $ 8.900,00 en FARMACITY fue aprobada.", status: "pending" });
      add({ ts: at(0, 18, 20), amount: 5000, merchant: "Juan Pérez", category: "ingresos", type: "ingreso", source: "com.mercadopago.wallet", app_name: "Mercado Pago", raw: "Recibiste $ 5.000 de Juan Pérez", status: "pending" });
      add({ ts: at(0, 19, 47), amount: 3150, merchant: "", category: "otros", source: "com.brubank", app_name: "Brubank", raw: "Movimiento por $ 3.150 en tu cuenta", status: "pending", doubtful: true });
      add({ ts: at(0, 11, 5), amount: 24990, merchant: "Mercado Libre", category: "compras", source: "com.mercadolibre", app_name: "Mercado Libre", raw: "¡Listo! Compraste Sartén de hierro. Pagaste $ 24.990", status: "pending" });
      add({ ts: at(0, 17, 2), amount: 50000, type: "gasto", merchant: "Joao Ferreira", category: "traspaso", source: "com.galicia", app_name: "Galicia", raw: "Transferiste $ 50.000 a Joao Ferreira", status: "pending", pair: "t900" });
      add({ ts: at(0, 17, 3), amount: 50000, type: "ingreso", merchant: "Joao Ferreira", category: "traspaso", source: "com.mercadopago.wallet", app_name: "Mercado Pago", raw: "Recibiste $ 50.000 de Joao Ferreira", status: "pending", pair: "t900" });
      add({ ts: at(-2, 20, 10), amount: 100, currency: "USDT", ars: 165000, type: "gasto", merchant: "Envío familiar", category: "familia", source: "manual", account: "binance", status: "approved" });
      add({ ts: at(-3, 12, 0), amount: 200000, type: "gasto", merchant: "Traspaso", category: "traspaso", source: "manual", account: "mp", status: "approved", pair: "m800" });
      add({ ts: at(-3, 12, 0), amount: 121.5, currency: "USDT", ars: 200000, type: "ingreso", merchant: "Traspaso", category: "traspaso", source: "manual", account: "binance", status: "approved", pair: "m800" });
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
      exportBackupSeguro: () => "Descargas/Comanda/comanda-respaldo.comanda",
      exportCsv: (n) => "Descargas/Comanda/" + n,
      pickBackup: () => toast("En el teléfono se abre el selector de archivos"),
      wipe: () => { db.movs = []; save(); },
      version: () => "vista previa",
      cotiz: () => JSON.stringify({ ts: Date.now() - 12 * 60000, blue: { venta: 1530, compra: 1510 }, mep: { venta: 1495, compra: 1480 }, oficial: { venta: 1475, compra: 1425 }, cripto: { venta: 1552, compra: 1538 }, tarjeta: { venta: 1917, compra: 1850 } }),
      pinWidget: () => false,
    };
  }

  // Arreglo de una vez: montos que se guardaron con signo menos
  (function arreglarNegativos() {
    const s0 = api.settings();
    if (s0.arregloNeg) return;
    let n = 0;
    api.list(0, Date.now() + 3650 * DAY).forEach((m) => {
      if (!(m.amount < 0) && !(m.ars < 0)) return;
      const o = Object.assign({}, m, { amount: Math.abs(m.amount), ars: Math.abs(m.ars || 0) });
      if (m.amount < 0 && m.type === "ingreso" && m.category !== "traspaso" && !m.pair) { o.type = "gasto"; if (cat(o.category).ing) o.category = "otros"; }
      api.update(o); n++;
    });
    (s0.fijos || []).forEach((f) => { if (Number(f.monto) < 0) { f.monto = Math.abs(Number(f.monto)); n++; } });
    s0.arregloNeg = true;
    api.saveSettings(s0);
    if (n) st._arreglados = n;
  })();

  ir((A.irA && A.irA()) || "hoy");
  if (st._arreglados) setTimeout(() => toast(`Acomodé ${st._arreglados} ${st._arreglados === 1 ? "monto que tenía" : "montos que tenían"} signo menos`), 900);
  if (A.webReady) A.webReady();
  if (A.cotizar) A.cotizar(false);
  if (A.pendingApk) { const v = A.pendingApk(), mia = A.version ? A.version() : ""; const n = (x) => Number(String(x).split(",")[0].split(".").pop()) || 0; if (v && n(v) > n(mia)) st.apkNueva = v; }
  if (!api.settings().guia) setTimeout(() => guia("inicio"), 700);
})();
