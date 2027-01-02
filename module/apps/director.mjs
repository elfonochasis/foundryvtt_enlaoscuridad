import { EO, SYSTEM_ID } from "../config.mjs";
import { loc, fmt, DialogV2, FormDataExt, renderTpl, controlesAccesibles } from "../helpers/utils.mjs";
import { pips } from "../sheets/actor-sheet.mjs";
import { pedirTirada } from "../helpers/peticiones.mjs";
import { postNotice } from "../helpers/chat.mjs";
import { t as tr, registraDatos } from "../i18n.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/** Tablas aleatorias del compendio que el Director puede consultar al vuelo. */
const TABLAS = [
  { id: "cambio-mayor", label: "Cambio mayor" },
  { id: "cambio-menor", label: "Cambio menor" },
  { id: "origen", label: "Origen" },
  { id: "formacion", label: "Formación" },
  { id: "nombre-masculino", label: "Nombre masculino" },
  { id: "nombre-femenino", label: "Nombre femenino" },
  { id: "apellido", label: "Nombre de familia" },
  { id: "nave", label: "Nombre de nave" },
  { id: "corporacion", label: "Corporación" },
  { id: "arma-compania", label: "Compañía de armamento" },
  { id: "arma-tipo", label: "Tipo de arma" },
  { id: "arma-modelo", label: "Modelo de arma" }
];

/**
 * Panel del Director: estado del grupo, peticiones de tirada,
 * gestión de partida/día/combate y tablas aleatorias.
 */
export class PanelDirector extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "eo-panel-director",
    classes: [SYSTEM_ID, "eo-sheet", "eo-director"],
    window: { title: "EO.Director.panel", resizable: true, icon: "fa-solid fa-eye" },
    position: { width: 760, height: 780 },
    actions: {
      pip: PanelDirector.#onPip,
      abrir: PanelDirector.#onAbrir,
      pedir: PanelDirector.#onPedir,
      nuevaPartida: PanelDirector.#onNuevaPartida,
      nuevoDia: PanelDirector.#onNuevoDia,
      finCombate: PanelDirector.#onFinCombate,
      tabla: PanelDirector.#onTabla,
      pnjRapido: PanelDirector.#onPnjRapido,
      darPE: PanelDirector.#onDarPE,
      compendio: PanelDirector.#onCompendio
    }
  };

  static PARTS = { main: { template: `systems/${SYSTEM_ID}/templates/apps/director.hbs`, scrollable: [""] } };

  static #instance;
  static abrir() {
    if (!game.user.isGM) return ui.notifications.warn(loc("EO.Aviso.soloDJ"));
    this.#instance ??= new PanelDirector();
    return this.#instance.render({ force: true });
  }
  static refrescar() { if (this.#instance?.rendered) this.#instance.render(); }

  get personajes() {
    return game.actors.filter(a => a.type === "personaje" && a.hasPlayerOwner);
  }

  _onRender(context, options) {
    super._onRender?.(context, options);
    controlesAccesibles(this.element);
  }

  async _prepareContext() {
    const pcs = (this.personajes.length ? this.personajes : game.actors.filter(a => a.type === "personaje")).map(a => ({
      a, uuid: a.uuid,
      funda: a.system.funda?.name ?? loc("EO.Funda.origen"),
      heridas: pips(a.system.heridas.max, a.system.heridas.value, a.system.heridas.temporales, 1),
      estres: pips(a.system.estres.max, a.system.estres.value),
      prot: a.proteccion,
      pe: a.system.pe.value,
      agotado: a.system.agotado, muerto: a.system.muerto,
      relax: a.system.usos.relajacion,
      jugador: game.users.find(u => !u.isGM && u.character?.id === a.id)?.name ?? ""
    }));
    const escena = canvas?.scene;
    const pnjs = escena ? escena.tokens.filter(t => t.actor?.type === "pnj").map(t => ({
      a: t.actor, uuid: t.actor.uuid, name: t.name,
      heridas: pips(t.actor.system.heridas.max, t.actor.system.heridas.value, t.actor.system.heridas.temporales, 1),
      estres: pips(t.actor.system.estres.max, t.actor.system.estres.value),
      cede: t.actor.system.cede, quebrado: t.actor.system.quebrado, prot: t.actor.proteccion
    })) : [];
    return {
      pcs, pnjs,
      atributos: Object.entries(EO.atributos).map(([k, c]) => ({ k, label: loc(c.label) })),
      tablas: TABLAS,
      icon: k => EO.icon(k, "ui")
    };
  }

  /* -------------------------------------------- */

  static async #onPip(event, target) {
    const actor = await fromUuid(target.closest("[data-uuid]").dataset.uuid);
    const track = target.dataset.track;
    const i = Number(target.dataset.i);
    const sys = actor.system;
    if (track === "estres") await actor.update({ "system.estres.value": i < sys.estres.value ? i : i + 1 });
    if (track === "heridas") {
      const total = sys.heridas.value + sys.heridas.temporales;
      if (i < total) {
        if (i >= sys.heridas.value) await actor.update({ "system.heridas.temporales": i - sys.heridas.value });
        else await actor.update({ "system.heridas.value": i });
      } else await actor.update({ "system.heridas.value": sys.heridas.value + (i + 1 - total) });
    }
  }

  static async #onAbrir(event, target) {
    (await fromUuid(target.closest("[data-uuid]").dataset.uuid))?.sheet.render({ force: true });
  }

  static async #onPedir(event, target) {
    const form = this.element.querySelector("form.eo-pedir") ?? this.element;
    const attr = form.querySelector("[name=attr]").value;
    const tier = form.querySelector("[name=tier]").value;
    const titulo = form.querySelector("[name=titulo]").value;
    const uuids = Array.from(form.querySelectorAll("[name=pj]:checked")).map(c => c.value);
    const actores = (await Promise.all(uuids.map(u => fromUuid(u)))).filter(Boolean);
    const kind = attr === "estres" ? "estres" : "atributo";
    return pedirTirada({ attr: kind === "estres" ? "determinacion" : attr, tier, kind, actores, titulo });
  }

  /** Fin de partida: PE (1 a 3) y recuperación de talentos de un uso por partida (pág. 32). */
  static async #onNuevaPartida() {
    const pcs = this.personajes;
    const content = await renderTpl("dialog/partida.hbs", { pcs: pcs.map(a => ({ id: a.id, name: a.name })) });
    const r = await DialogV2().wait({
      window: { title: loc("EO.Director.nuevaPartida") }, classes: [SYSTEM_ID, "eo-dialog"], position: { width: 460 }, content,
      buttons: [{ action: "ok", label: loc("EO.Comun.aplicar"), default: true, callback: (e, b) => new (FormDataExt())(b.form).object },
        { action: "cancel", label: loc("EO.Comun.cancelar") }], rejectClose: false
    });
    if (!r || r === "cancel") return;
    const lineas = [];
    for (const a of pcs) {
      const n = Number(r[`pe-${a.id}`]) || 0;
      if (n) await a.ganarPE(n);
      await a.nuevaPartida();
      lineas.push(`<li><strong>${a.name}</strong>${tr("enlaoscuridad.UI.NPe", { n })}</li>`);
    }
    await postNotice(null, { icon: "pe", titulo: loc("EO.Director.nuevaPartida"), texto: `<ul>${lineas.join("")}</ul>${loc("EO.Director.usosRecuperados")}` });
    this.render();
  }

  static async #onNuevoDia() {
    for (const a of this.personajes) await a.update({ "system.usos.relajacion": false, "system.usos.psionicaBloqueada": false });
    ui.notifications.info(loc("EO.Director.diaNuevo"));
    this.render();
  }

  static async #onFinCombate() {
    const actores = new Set(this.personajes);
    canvas?.scene?.tokens.forEach(t => t.actor && actores.add(t.actor));
    for (const a of actores) await a.finCombate?.();
    if (game.combat) await game.combat.endCombat?.();
    ui.notifications.info(loc("EO.Director.combateTerminado"));
    this.render();
  }

  static async #onTabla(event, target) {
    return robarTabla(target.dataset.tabla);
  }

  /** Genera un nombre de PNJ con las tablas del Apéndice 4. */
  static async #onPnjRapido(event, target) {
    const genero = target.dataset.genero;
    const nombre = await tirarTexto(genero === "f" ? "nombre-femenino" : "nombre-masculino");
    const apellido = await tirarTexto("apellido");
    return ChatMessage.create({
      content: `<div class="eo-card eo-notice"><header><h3>${loc("EO.Director.pnjRapido")}</h3></header><p class="eo-big">${nombre} ${apellido}</p></div>`,
      whisper: game.users.filter(u => u.isGM).map(u => u.id), speaker: { alias: loc("EO.Director.label") }
    });
  }

  static async #onDarPE(event, target) {
    const actor = await fromUuid(target.closest("[data-uuid]").dataset.uuid);
    await actor.ganarPE(Number(target.dataset.n) || 1);
    this.render();
  }

  static #onCompendio(event, target) {
    game.packs.get(`${SYSTEM_ID}.${target.dataset.pack}`)?.render({ force: true });
  }
}

async function getTabla(id) {
  const pack = game.packs.get(`${SYSTEM_ID}.tablas`);
  if (!pack) return null;
  const index = await pack.getIndex({ fields: ["flags"] });
  const entry = index.find(e => e.flags?.[SYSTEM_ID]?.id === id);
  return entry ? pack.getDocument(entry._id) : null;
}

export async function robarTabla(id) {
  const t = await getTabla(id);
  if (!t) return ui.notifications.warn(loc("EO.Aviso.tablaNoEncontrada"));
  const dj = game.user.isGM;
  if (!CONFIG.ChatMessage.modes) return t.draw({ rollMode: dj ? "gmroll" : "publicroll" }); // v13:
  return t.draw({ messageMode: dj ? "gm" : "public" });
}

async function tirarTexto(id) {
  const t = await getTabla(id);
  if (!t) return "";
  const r = await t.roll();
  const res = r.results[0];
  return res?.description || res?.text || res?.name || "";
}

registraDatos({ TABLAS });
