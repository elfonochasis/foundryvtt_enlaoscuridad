/**
 * Motor de tiradas de En la oscuridad.
 * 2D6 + atributo ≥ 7 (pág. 28). Solo tiran los jugadores.
 */
import { EO, SYSTEM_ID } from "./config.mjs";
import { renderTpl, DialogV2, FormDataExt, loc, fmt, escape } from "./helpers/utils.mjs";
import { ajuste } from "./settings.mjs";

const flagsOf = msg => msg.getFlag(SYSTEM_ID, "roll");

/* -------------------------------------------- */
/*  Resultado                                   */
/* -------------------------------------------- */

export function nivelResultado(total, tier) {
  if (tier === "combate") return total >= 10 ? "alto" : total >= 7 ? "medio" : "bajo";
  return total >= EO.dificultad ? "exito" : "fallo";
}

/** Texto del resultado según el tipo de tirada. Todo procede del manual. */
function describirResultado(f, nivel) {
  const R = (label, texto, clase) => ({ label, texto, clase });
  switch (f.kind) {
    case "estres":
      // «Un resultado de 7 o menos en esta tirada provoca que gane de 1 a 3 niveles de estrés» (pág. 29).
      return f.total <= 7
        ? R(loc("EO.Estres.gana"), loc("EO.Estres.ganaTexto"), "bajo")
        : R(loc("EO.Estres.resiste"), loc("EO.Estres.resisteTexto"), "alto");
    case "relax":
      return nivel === "exito"
        ? R(loc("EO.Relax.exito"), loc("EO.Relax.exitoTexto"), "alto")
        : R(loc("EO.Relax.fallo"), loc("EO.Relax.falloTexto"), "bajo");
    case "psionica":
      if (nivel === "alto") return R(loc("EO.Psionica.alto"), loc("EO.Psionica.altoTexto"), "alto");
      if (nivel === "medio") return R(loc("EO.Psionica.medio"), loc("EO.Psionica.medioTexto"), "medio");
      return R(loc("EO.Psionica.bajo"), loc("EO.Psionica.bajoTexto"), "bajo");
    case "iar":
      if (nivel === "alto") return R(loc("EO.Nave.alto"), loc("EO.Nave.altoTexto"), "alto");
      if (nivel === "medio") return R(loc("EO.Nave.medio"), loc("EO.Nave.medioTexto"), "medio");
      return R(loc("EO.Nave.bajo"), loc("EO.Nave.bajoTexto"), "bajo");
    case "vehiculo":
      if (nivel === "alto") return R(loc("EO.Vehiculo.alto"), loc("EO.Vehiculo.altoTexto"), "alto");
      if (nivel === "medio") return R(loc("EO.Vehiculo.medio"), loc("EO.Vehiculo.medioTexto"), "medio");
      return R(loc("EO.Vehiculo.bajo"), loc("EO.Vehiculo.bajoTexto"), "bajo");
    case "reparar": {
      const turnos = nivel === "alto" ? 1 : nivel === "medio" ? 2 : 3;
      return R(fmt("EO.Vehiculo.repararTurnos", { n: turnos }), loc("EO.Vehiculo.repararTexto"), nivel);
    }
    default: {
      const tabla = f.tier === "combate" ? EO.resultadoCombate : EO.resultadoSimple;
      const r = tabla[nivel];
      const clase = nivel === "exito" ? "alto" : nivel === "fallo" ? "bajo" : nivel;
      return R(loc(r.label), loc(r.texto), clase);
    }
  }
}

/* -------------------------------------------- */
/*  Diálogo de tirada                           */
/* -------------------------------------------- */

/**
 * Abre el diálogo de tirada de atributo.
 * @param {Actor} actor    Personaje que tira.
 * @param {object} opts    {attr, kind, tier, armaId, incoming, titulo, vehiculoUuid, armaVehiculoId, mod}
 */
export async function abrirTirada(actor, opts = {}) {
  if (!actor?.system?.atributos) return ui.notifications.warn(loc("EO.Aviso.sinAtributos"));
  const kind = opts.kind ?? "atributo";
  const especialidades = actor.items.filter(i => i.type === "especialidad").map(i => ({ id: i.id, name: i.name }));
  const armas = actor.items.filter(i => i.type === "arma" || (i.type === "mejora" && i.system.heridas > 0 && i.system.activo))
    .map(i => ({ id: i.id, name: i.name, heridas: i.system.heridas, temporales: !!i.system.temporales }));
  const manos = actor.hasClave("maquinaMatar") ? 2 : 1;
  const targets = Array.from(game.user.targets ?? []).map(t => t.actor?.name).filter(Boolean);

  const data = {
    actor, kind,
    atributos: Object.entries(EO.atributos).map(([k, a]) => ({
      key: k, label: loc(a.label), bono: actor.system.atributos[k].bono, selected: k === (opts.attr ?? "cuerpo")
    })),
    tier: opts.tier ?? (["ataque", "reaccion"].includes(kind) ? "combate" : "simple"),
    tiers: EO.tiposTirada,
    especialidades, armas, manos,
    armaId: opts.armaId ?? (kind === "ataque" ? (armas[0]?.id ?? "manos") : ""),
    mostrarArmas: ["ataque", "reaccion", "atributo"].includes(kind),
    interfaz: actor.hasClave("interfazCombate"),
    tactico: true,
    agotado: actor.system.agotado,
    malaPostura: actor.system.usos?.malaPostura,
    incoming: opts.incoming,
    targets: targets.join(", "),
    mod: opts.mod ?? 0,
    titulo: opts.titulo ?? ""
  };
  let result;
  if (opts.dialogo === false) {
    // Tirada rápida: valores por defecto, sin diálogo.
    result = { attr: data.atributos.find(a => a.selected)?.key ?? "cuerpo", tier: data.tier, espId: "", mod: data.mod,
      armaId: data.armaId, interfaz: data.interfaz, tactico: false };
  } else {
    data.desafios = ajuste("mostrarDesafios") !== false;
    const content = await renderTpl("dialog/roll.hbs", data);
    result = await DialogV2().wait({
      window: { title: opts.titulo || fmt("EO.Tirada.titulo", { nombre: actor.name }), icon: "fa-solid fa-dice" },
      classes: [SYSTEM_ID, "eo-dialog"],
      position: { width: 460 },
      content,
      buttons: [
        { action: "roll", label: loc("EO.Tirada.tirar"), icon: "fa-solid fa-dice-d6", default: true,
          callback: (event, button) => new (FormDataExt())(button.form).object },
        { action: "cancel", label: loc("EO.Comun.cancelar"), icon: "fa-solid fa-xmark" }
      ],
      rejectClose: false
    });
  }
  if (!result || result === "cancel") return null;

  if (result.armaId && result.armaId !== "manos") {
    const it = actor.items.get(result.armaId);
    if (it?.system?.soloFundaCombate && !/combate/i.test(actor.system.funda?.name ?? "")) {
      ui.notifications.warn(fmt("EO.Aviso.soloFundaCombate", { arma: it.name }));
      return null;
    }
  }
  let arma = null;
  if (result.armaId === "manos") arma = { id: "manos", name: loc("EO.Arma.manosDesnudas"), heridas: manos, temporales: false };
  else if (result.armaId) arma = armas.find(a => a.id === result.armaId) ?? null;
  const cfg = {
    kind: arma && kind === "atributo" ? "ataque" : kind,
    attr: result.attr,
    tier: result.tier,
    espId: result.espId || null,
    mod: Number(result.mod) || 0,
    tactico: !!result.tactico,
    interfaz: !!result.interfaz,
    arma,
    objetivo: result.objetivo ?? "",
    riesgo: result.riesgo ?? "",
    incoming: opts.incoming ?? null,
    vehiculoUuid: opts.vehiculoUuid ?? null,
    armaVehiculoId: opts.armaVehiculoId ?? null
  };
  if (actor.system.usos?.malaPostura) await actor.update({ "system.usos.malaPostura": false });
  return ejecutarTirada(actor, cfg);
}

/* -------------------------------------------- */
/*  Ejecución                                   */
/* -------------------------------------------- */

async function tirarDados(n = 2) {
  const roll = await new Roll(`${n}d6`).evaluate();
  return { roll, valores: roll.dice[0].results.map(r => r.result) };
}

/** Ejecuta una tirada ya configurada y la publica. */
export async function ejecutarTirada(actor, cfg) {
  const { roll, valores } = await tirarDados(2);
  const flags = construirFlags(actor, cfg, valores);
  await aplicarAutomaticos(actor, flags);
  return publicar(actor, flags, roll, cfg.speakerActor);
}

function construirFlags(actor, cfg, valores) {
  const a = cfg.attr ? actor.system.atributos?.[cfg.attr] : null;
  const esp = cfg.espId ? actor.items.get(cfg.espId) : null;
  const esAtaque = ["ataque", "reaccion"].includes(cfg.kind) && cfg.attr === "violencia" && cfg.arma;
  const interfaz = esAtaque && cfg.interfaz && actor.hasClave?.("interfazCombate") ? 1 : 0;
  let arma = cfg.arma ?? null;
  if (!arma && cfg.vehiculoUuid && cfg.armaVehiculoId) {
    const w = fromUuidSync(cfg.vehiculoUuid)?.items?.get(cfg.armaVehiculoId);
    if (w) arma = { id: w.id, name: w.name, heridas: w.system.heridas, temporales: false, consecuencias: w.system.consecuencias ?? [] };
  }
  const f = {
    actorUuid: actor.uuid,
    kind: cfg.kind,
    attr: cfg.attr ?? null,
    tier: cfg.tier ?? "simple",
    dados: valores,
    nuevos: [],
    attrBono: a ? a.bono : 0,
    agotado: !!actor.system.agotado && !!a,
    extraBono: cfg.extraBono ?? 0,
    extraLabel: cfg.extraLabel ?? "",
    espName: esp?.name ?? null,
    espBono: esp ? EO.bonoEspecialidad : 0,
    interfaz,
    mod: cfg.mod ?? 0,
    tactico: !!cfg.tactico,
    arma,
    objetivo: cfg.objetivo ?? "",
    riesgo: cfg.riesgo ?? "",
    incoming: cfg.incoming ?? null,
    targets: Array.from(game.user.targets ?? []).map(t => t.document?.uuid ?? t.actor?.uuid).filter(Boolean),
    poder: cfg.poder ?? null,
    relaxAttr: cfg.relaxAttr ?? null,
    vehiculoUuid: cfg.vehiculoUuid ?? null,
    armaVehiculoId: cfg.armaVehiculoId ?? null,
    repetidos: false,
    suerte: false,
    aplicado: null,
    titulo: cfg.titulo ?? ""
  };
  recalcular(f);
  return f;
}

function recalcular(f) {
  f.total = f.dados.reduce((t, v) => t + v, 0) + f.attrBono + f.espBono + f.interfaz + f.mod + f.extraBono;
  f.nivel = nivelResultado(f.total, ["psionica", "iar", "vehiculo", "reparar"].includes(f.kind) ? "combate" : f.tier);
}

/** Efectos automáticos que el manual define sin intervención del Director. */
async function aplicarAutomaticos(actor, f) {
  // Revertir efectos de una versión anterior (repetición de tirada).
  const prev = f.aplicado;
  if (prev) {
    if (prev.estresEliminado) await actor.update({ "system.estres.value": Math.min(actor.system.estres.max, actor.system.estres.value + prev.estresEliminado) });
    if (prev.heridas) await actor.update({ "system.heridas.value": Math.max(0, actor.system.heridas.value - prev.heridas) });
    if (prev.bloqueo) await actor.update({ "system.usos.psionicaBloqueada": false });
  }
  const ap = {};
  if (ajuste("efectosAuto") === false) {
    if (f.kind === "relax") await actor.update({ "system.usos.relajacion": true });
    f.aplicado = null;
    return;
  }
  if (f.kind === "relax") {
    // 6 o menos: elimina 1 nivel; 7 o más: elimina 2. Moral de acero: +1 (págs. 29 y 33).
    let n = f.nivel === "exito" ? 2 : 1;
    if (actor.hasClave("moralAcero")) n += 1;
    const antes = actor.system.estres.value;
    const despues = Math.max(0, antes - n);
    ap.estresEliminado = antes - despues;
    await actor.update({ "system.estres.value": despues, "system.usos.relajacion": true });
  }
  if (f.kind === "psionica") {
    // 7-9: encaja 1 herida; 6 o menos: 2 heridas y no puede usar sus poderes durante 24 horas (pág. 86).
    const h = f.nivel === "medio" ? 1 : f.nivel === "bajo" ? 2 : 0;
    const upd = {};
    if (h) { upd["system.heridas.value"] = actor.system.heridas.value + h; ap.heridas = h; }
    if (f.nivel === "bajo") { upd["system.usos.psionicaBloqueada"] = true; ap.bloqueo = true; }
    if (Object.keys(upd).length) await actor.update(upd);
  }
  f.aplicado = Object.keys(ap).length ? ap : null;
}

/** Construye los datos de la tarjeta de chat. */
async function datosTarjeta(f) {
  const actor = await fromUuid(f.actorUuid);
  const res = describirResultado(f, f.nivel);
  const attrCfg = f.attr ? EO.atributos[f.attr] : null;
  const dados = f.dados.map((v, i) => ({ v, uno: v === 1, nuevo: f.nuevos.includes(i) }));
  const hayUnos = f.dados.some(v => v === 1);

  // Fuentes para volver a tirar los 1 (talentos: Curiosidad científica, Maestro, Táctico).
  const fuentes = [];
  if (actor?.hasClave?.("curiosidadCientifica") && f.attr === "memoria") fuentes.push(loc("EO.Talentos.curiosidad"));
  if (actor?.hasClave?.("maestro") && f.espName) fuentes.push(loc("EO.Talentos.maestro"));
  if (f.tactico) fuentes.push(loc("EO.Talentos.tactico"));
  const suertudo = actor?.getClaveItem?.("suertudo");

  const targets = [];
  for (const u of f.targets ?? []) {
    const d = await fromUuid(u);
    const a = d?.actor ?? d;
    if (a) targets.push({ name: a.name, prot: a.proteccion ?? 0 });
  }

  const reglas = [];
  if (f.kind === "estres" && f.total <= 7) reglas.push({ texto: loc("EO.Estres.niveles") });
  if (f.kind === "relax" && f.aplicado) reglas.push({ texto: fmt("EO.Relax.eliminado", { n: f.aplicado.estresEliminado ?? 0 }) });
  if (f.kind === "psionica" && f.poder) reglas.push({ texto: `<strong>${escape(f.poder.name)}</strong>: ${f.poder.resumen ?? ""}` });
  if (f.kind === "ataque" || f.kind === "reaccion") {
    if (f.nivel === "alto") reglas.push({ texto: loc("EO.Resultado.extraTexto") });
  }

  return {
    f, actor, res,
    titulo: f.titulo || (attrCfg ? loc(attrCfg.label) : ""),
    icon: EO.icon(f.kind === "estres" ? "estres" : f.kind === "relax" ? "relax" : f.kind === "psionica" ? "poder"
      : f.kind === "iar" ? "nave" : f.kind === "vehiculo" || f.kind === "reparar" ? "vehiculo" : (attrCfg?.icon ?? "dados"), "ui"),
    attrLabel: attrCfg ? loc(attrCfg.label) : "",
    dados,
    desglose: [
      f.attr ? { label: attrCfg ? loc(attrCfg.label) : "", v: f.attrBono, tachado: f.agotado } : null,
      f.espName ? { label: f.espName, v: f.espBono } : null,
      f.interfaz ? { label: loc("EO.Mejoras.interfaz"), v: f.interfaz } : null,
      f.extraBono ? { label: f.extraLabel, v: f.extraBono } : null,
      f.mod ? { label: loc("EO.Tirada.modificador"), v: f.mod } : null
    ].filter(Boolean),
    hayUnos,
    puedeRepetirUnos: hayUnos && !f.repetidos && fuentes.length > 0,
    fuentesUnos: fuentes.join(", "),
    puedeSuerte: !!suertudo && !suertudo.system.usado && !f.suerte,
    combate: ["ataque", "reaccion"].includes(f.kind) || f.tier === "combate",
    exitoArma: f.arma && f.arma.heridas > 0 && ["alto", "medio", "exito"].includes(f.nivel),
    sufre: ["bajo", "medio", "fallo"].includes(f.nivel) && actor?.system?.heridas && !["relax", "psionica", "estres", "iar", "vehiculo", "reparar"].includes(f.kind),
    targets,
    reglas,
    estresPendiente: f.kind === "estres" && f.total <= 7,
    consecuenciasNave: f.kind === "iar" ? Object.entries(EO.consecuenciasNave).map(([k, v]) => ({ k, v })) : null,
    incoming: f.incoming,
    vehiculo: f.vehiculoUuid ? fromUuidSync(f.vehiculoUuid)?.name : null
  };
}

async function publicar(actor, f, roll, speakerActor) {
  const content = await renderTpl("chat/roll-card.hbs", await datosTarjeta(f));
  return ChatMessage.create({
    content,
    rolls: [roll],
    speaker: ChatMessage.getSpeaker({ actor: speakerActor ?? actor }),
    flags: { [SYSTEM_ID]: { roll: f } }
  });
}

/* -------------------------------------------- */
/*  Repeticiones                                */
/* -------------------------------------------- */

/** Vuelve a tirar los 1 (Curiosidad científica, Maestro, Táctico). */
export async function repetirUnos(message) {
  const f = foundry.utils.deepClone(flagsOf(message));
  const actor = await fromUuid(f.actorUuid);
  if (!actor?.isOwner) return;
  const idx = f.dados.map((v, i) => v === 1 ? i : -1).filter(i => i >= 0);
  if (!idx.length || f.repetidos) return;
  const { roll, valores } = await tirarDados(idx.length);
  idx.forEach((i, j) => { f.dados[i] = valores[j]; });
  f.nuevos = idx;
  f.repetidos = true;
  recalcular(f);
  await aplicarAutomaticos(actor, f);
  await message.setFlag(SYSTEM_ID, "superada", true);
  return publicar(actor, f, roll);
}

/** ¡Maldito suertudo!: vuelve a lanzar los dados una vez por partida. */
export async function repetirSuerte(message) {
  const f = foundry.utils.deepClone(flagsOf(message));
  const actor = await fromUuid(f.actorUuid);
  if (!actor?.isOwner) return;
  const talento = actor.getClaveItem("suertudo");
  if (!talento || talento.system.usado) return ui.notifications.warn(loc("EO.Aviso.suerteUsada"));
  const { roll, valores } = await tirarDados(2);
  f.dados = valores;
  f.nuevos = [0, 1];
  f.suerte = true;
  recalcular(f);
  await talento.update({ "system.usado": true });
  await aplicarAutomaticos(actor, f);
  await message.setFlag(SYSTEM_ID, "superada", true);
  return publicar(actor, f, roll);
}

/* -------------------------------------------- */
/*  Tiradas especiales                          */
/* -------------------------------------------- */

/** Tirada de estrés: DETERMINACIÓN (pág. 29). */
export function tiradaEstres(actor, { dialogo = true } = {}) {
  return abrirTirada(actor, { attr: "determinacion", kind: "estres", tier: "simple", titulo: loc("EO.Estres.tirada"), dialogo });
}

/** Relajarse con una actividad favorita (una tirada por día, pág. 29). */
export async function tiradaRelax(actor) {
  if (actor.system.usos.relajacion) {
    const ok = await DialogV2().confirm({
      window: { title: loc("EO.Relax.titulo") },
      content: `<p>${loc("EO.Relax.yaHoy")}</p>`, rejectClose: false
    });
    if (!ok) return;
  }
  return abrirTirada(actor, { kind: "relax", tier: "simple", titulo: loc("EO.Relax.titulo"), attr: "determinacion" });
}

/** Uso de un poder psiónico: DETERMINACIÓN (pág. 86). */
export async function tiradaPsionica(actor, poder) {
  if (actor.system.usos.psionicaBloqueada) return ui.notifications.warn(loc("EO.Psionica.bloqueada"));
  const content = await renderTpl("dialog/simple.hbs", {
    texto: loc("EO.Psionica.aviso"), mostrarMod: true, mod: 0
  });
  const r = await DialogV2().wait({
    window: { title: `${loc("EO.Psionica.label")}: ${poder.name}` }, classes: [SYSTEM_ID, "eo-dialog"], content,
    buttons: [{ action: "roll", label: loc("EO.Tirada.tirar"), default: true, callback: (e, b) => new (FormDataExt())(b.form).object },
      { action: "cancel", label: loc("EO.Comun.cancelar") }], rejectClose: false
  });
  if (!r || r === "cancel") return;
  return ejecutarTirada(actor, {
    kind: "psionica", attr: "determinacion", tier: "combate", mod: Number(r.mod) || 0,
    poder: { name: poder.name, resumen: poder.system.descripcion?.replace(/<[^>]+>/g, " ").trim().slice(0, 240) },
    titulo: `${loc("EO.Psionica.label")}: ${poder.name}`
  });
}

/** Combate espacial: 2D6 + IAR (Apéndice 1). */
export async function tiradaIAR(nave) {
  const iar = nave.system.iar;
  const { roll, valores } = await tirarDados(2);
  const f = construirFlags(nave, {
    kind: "iar", tier: "combate", extraBono: iar, extraLabel: loc("EO.Nave.iar"), titulo: `${loc("EO.Nave.tirada")} · ${nave.name}`
  }, valores);
  return publicar(nave, f, roll);
}

/** Acción con vehículo: atributo del piloto (Apéndice 2). */
export async function tiradaVehiculo(vehiculo, { attr = "violencia", armaVehiculoId = null } = {}) {
  const piloto = await pilotoDe(vehiculo);
  if (!piloto) return ui.notifications.warn(loc("EO.Vehiculo.sinPiloto"));
  const arma = armaVehiculoId ? vehiculo.items.get(armaVehiculoId) : null;
  if (arma && !arma.system.ilimitada && arma.system.usos.value <= 0) return ui.notifications.warn(loc("EO.Vehiculo.sinUsos"));
  const msg = await abrirTirada(piloto, {
    attr, kind: "vehiculo", tier: "combate",
    titulo: `${vehiculo.name}${arma ? ` · ${arma.name}` : ""}`,
    vehiculoUuid: vehiculo.uuid, armaVehiculoId
  });
  if (msg && arma && !arma.system.ilimitada) await arma.update({ "system.usos.value": arma.system.usos.value - 1 });
  return msg;
}

/** Reparar una avería en combate: TECNOLOGÍA (pág. 84). */
export async function tiradaReparar(vehiculo) {
  const piloto = await pilotoDe(vehiculo);
  if (!piloto) return ui.notifications.warn(loc("EO.Vehiculo.sinPiloto"));
  return abrirTirada(piloto, { attr: "tecnologia", kind: "reparar", tier: "combate", titulo: `${loc("EO.Vehiculo.reparar")} · ${vehiculo.name}`, vehiculoUuid: vehiculo.uuid });
}

export async function pilotoDe(vehiculo) {
  if (vehiculo.system.piloto) {
    const p = await fromUuid(vehiculo.system.piloto);
    if (p) return p;
  }
  return game.user.character ?? null;
}
