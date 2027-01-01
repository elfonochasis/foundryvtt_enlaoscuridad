import { EO, SYSTEM_ID } from "../config.mjs";
import { EOActorSheet } from "./actor-sheet.mjs";
import { loc, fmt, DialogV2, FormDataExt, renderTpl } from "../helpers/utils.mjs";
import { postNotice } from "../helpers/chat.mjs";

const MEDICA = /m[ée]dic|param[ée]dic|medicina|enfermer|primeros auxilios/i;

export class PersonajeSheet extends EOActorSheet {

  static DEFAULT_OPTIONS = {
    classes: ["personaje"],
    actions: {
      curar: PersonajeSheet.#onCurar,
      avance: PersonajeSheet.#onAvance,
      avanceMarca: PersonajeSheet.#onAvanceMarca,
      usarTalento: PersonajeSheet.#onUsarTalento,
      abrirCompendio: PersonajeSheet.#onAbrirCompendio,
      quitarOrigen: PersonajeSheet.#onQuitarOrigen
    }
  };

  static PARTS = {
    sheet: { template: `systems/${SYSTEM_ID}/templates/actor/personaje.hbs`, scrollable: [""] }
  };

  static TABS_DEF = [
    { id: "perfil", label: "EO.Tabs.perfil", icon: "funda" },
    { id: "equipo", label: "EO.Tabs.equipo", icon: "equipo" },
    { id: "experiencia", label: "EO.Tabs.experiencia", icon: "pe" },
    { id: "psionica", label: "EO.Tabs.psionica", icon: "poder" },
    { id: "notas", label: "EO.Tabs.notas", icon: "tabla" }
  ];

  async _prepareContext(options) {
    const ctx = await super._prepareContext(options);
    const sys = this.actor.system;
    ctx.atributos = Object.entries(EO.atributos).map(([k, c]) => {
      const a = sys.atributos[k];
      return { key: k, label: loc(c.label), icon: EO.icon(c.icon, "ui"), value: a.value, total: a.total, bono: a.bono,
        deFunda: !!a.deFunda, name: `system.atributos.${k}.value` };
    });
    const puntos = Object.values(sys.atributos).reduce((t, a) => t + a.value, 0);
    ctx.puntosAtributo = { usados: puntos, base: EO.puntosCreacion + sys.avances.atributo };
    ctx.funda = sys.funda;
    ctx.fundas = (ctx.items.funda ?? []);
    ctx.mejoras = (ctx.items.mejora ?? []).map(m => ({ item: m, activo: m.system.activo, funda: m.system.fundaId ? this.actor.items.get(m.system.fundaId)?.name : "" }));
    ctx.talentosOrigen = (ctx.items.talento ?? []).filter(t => t.system.tipo === "origen");
    ctx.talentosExp = (ctx.items.talento ?? []).filter(t => t.system.tipo !== "origen");
    ctx.peListo = sys.pe.value >= EO.peAvance;
    ctx.pePips = Array.from({ length: Math.min(200, Math.max(EO.peAvance, sys.pe.value)) }, (_, i) => ({ i, llena: i < sys.pe.value }));
    ctx.avances = ["atributo", "especialidad", "talento"].map(k => ({
      key: k, label: loc(`EO.Avance.${k}`),
      marcas: Array.from({ length: Math.min(200, EO.avanceMax) }, (_, i) => ({ i, llena: i < sys.avances[k] })),
      lleno: sys.avances[k] >= EO.avanceMax
    }));
    ctx.creditoOpts = Object.fromEntries(Object.entries(EO.credito).map(([k, v]) => [k, loc(v)]));
    ctx.enriched = await this._enriquecer(["biografia", "contactos", "notas"]);
    ctx.tienePoderes = (ctx.items.poder ?? []).length > 0;
    ctx.medico = this.actor.items.some(i => i.type === "especialidad" && i.system.medica);
    return ctx;
  }

  _tipoPermitido(tipo) { return tipo !== "armaVehiculo"; }

  async _onDropItem(event, item) {
    if (!this.actor.isOwner) return null;
    if (item.parent?.uuid === this.actor.uuid) return super._onDropItem(event, item);
    switch (item.type) {
      case "origen": return this._aplicarOrigen(item);
      case "formacion": return this._aplicarFormacion(item);
      case "funda": return this._aplicarFunda(item);
      default: return super._onDropItem(event, item);
    }
  }

  /** Origen: anota el origen y añade su talento. */
  async _aplicarOrigen(origen) {
    const viejos = this.actor.items.filter(i => i.type === "talento" && i.system.tipo === "origen").map(i => i.id);
    if (viejos.length) await this.actor.deleteEmbeddedDocuments("Item", viejos);
    const t = origen.system.talento;
    await this.actor.update({ "system.origen": origen.name });
    await this.actor.createEmbeddedDocuments("Item", [{
      name: t.nombre, type: "talento",
      img: origen.img,
      system: { tipo: "origen", clave: t.clave, descripcion: t.descripcion, fuente: origen.name }
    }]);
    ui.notifications.info(fmt("EO.Aviso.origenAplicado", { origen: origen.name, talento: t.nombre }));
  }

  /** Formación: anota la formación y crea sus dos especialidades. */
  async _aplicarFormacion(formacion) {
    const fs = formacion.system;
    const content = await renderTpl("dialog/formacion.hbs", {
      nombre: formacion.name, fijas: fs.especialidades, libres: Array.from({ length: Math.min(200, fs.libres) }, (_, i) => i),
      sugerencias: fs.sugerencias, descripcion: fs.descripcion
    });
    const r = await DialogV2().wait({
      window: { title: formacion.name }, classes: [SYSTEM_ID, "eo-dialog"], position: { width: 460 }, content,
      buttons: [{ action: "ok", label: loc("EO.Comun.aplicar"), default: true, callback: (e, b) => new (FormDataExt())(b.form).object },
        { action: "cancel", label: loc("EO.Comun.cancelar") }], rejectClose: false
    });
    if (!r || r === "cancel") return;
    const nombres = [...fs.especialidades];
    for (let i = 0; i < fs.libres; i++) if (r[`libre${i}`]?.trim()) nombres.push(r[`libre${i}`].trim());
    await this.actor.update({ "system.formacion": formacion.name });
    await this.actor.createEmbeddedDocuments("Item", nombres.map(n => ({
      name: n, type: "especialidad", img: EO.icon("especialidad"),
      system: { medica: MEDICA.test(n), fuente: formacion.name }
    })));
  }

  /** Funda: se añade equipada junto con sus mejoras del compendio. */
  async _aplicarFunda(funda) {
    const data = funda.toObject();
    delete data._id;
    data.system.equipada = true;
    const otras = this.actor.items.filter(i => i.type === "funda" && i.system.equipada).map(i => ({ _id: i.id, "system.equipada": false }));
    if (otras.length) await this.actor.updateEmbeddedDocuments("Item", otras);
    const [nueva] = await this.actor.createEmbeddedDocuments("Item", [data]);
    const pack = game.packs.get(`${SYSTEM_ID}.mejoras`);
    if (!pack || !funda.system.mejoras.length) return nueva;
    const index = await pack.getIndex();
    const mejoras = [];
    for (const nombre of funda.system.mejoras) {
      const entry = index.find(e => e.name.toLowerCase() === nombre.toLowerCase());
      if (!entry) continue;
      const doc = await pack.getDocument(entry._id);
      const m = doc.toObject();
      delete m._id;
      m.system.fundaId = nueva.id;
      mejoras.push(m);
    }
    if (mejoras.length) await this.actor.createEmbeddedDocuments("Item", mejoras);
    return nueva;
  }

  /* -------------------------------------------- */

  /** Curación con botiquín (pág. 31). */
  static async #onCurar() {
    const medico = this.actor.items.some(i => i.type === "especialidad" && i.system.medica);
    const content = await renderTpl("dialog/curar.hbs", { medico, heridas: this.actor.system.heridas });
    const r = await DialogV2().wait({
      window: { title: loc("EO.Curar.titulo") }, classes: [SYSTEM_ID, "eo-dialog"], position: { width: 440 }, content,
      buttons: [{ action: "ok", label: loc("EO.Curar.curar"), default: true, callback: (e, b) => new (FormDataExt())(b.form).object },
        { action: "cancel", label: loc("EO.Comun.cancelar") }], rejectClose: false
    });
    if (!r || r === "cancel") return;
    const antes = this.actor.system.heridas.value;
    if (r.modo === "todas") await this.actor.curar({ todas: true });
    else if (r.modo === "dos") await this.actor.curar({ cantidad: 2 });
    else await this.actor.curar({ cantidad: Number(r.cantidad) || 1 });
    const curadas = antes - this.actor.system.heridas.value;
    return postNotice(this.actor, {
      icon: "curar", titulo: loc("EO.Curar.titulo"),
      texto: fmt("EO.Curar.resultado", { nombre: this.actor.name, n: curadas })
    });
  }

  /** Gastar 3 PE en una opción de avance (pág. 32). */
  static async #onAvance(event, target) {
    const tipo = target.dataset.tipo;
    const sys = this.actor.system;
    if (sys.pe.value < EO.peAvance) return ui.notifications.warn(loc("EO.Avance.faltanPE"));
    if (sys.avances[tipo] >= EO.avanceMax) return ui.notifications.warn(loc("EO.Avance.maximo"));
    const update = { "system.pe.value": sys.pe.value - EO.peAvance, [`system.avances.${tipo}`]: sys.avances[tipo] + 1 };
    let detalle = "";
    if (tipo === "atributo") {
      const opciones = Object.entries(EO.atributos).filter(([k]) => sys.atributos[k].value < EO.atributoMax)
        .map(([k, a]) => `<option value="${k}">${loc(a.label)} (${sys.atributos[k].value})</option>`).join("");
      if (!opciones) return ui.notifications.warn(loc("EO.Avance.atributosMax"));
      const r = await DialogV2().wait({
        window: { title: loc("EO.Avance.atributo") }, classes: [SYSTEM_ID, "eo-dialog"],
        content: `<div class="eo-form"><label>${loc("EO.Avance.elegirAtributo")}</label><select name="attr">${opciones}</select></div>`,
        buttons: [{ action: "ok", label: loc("EO.Comun.aplicar"), default: true, callback: (e, b) => new (FormDataExt())(b.form).object },
          { action: "cancel", label: loc("EO.Comun.cancelar") }], rejectClose: false
      });
      if (!r || r === "cancel") return;
      update[`system.atributos.${r.attr}.value`] = sys.atributos[r.attr].value + 1;
      detalle = `+1 ${loc(EO.atributos[r.attr].label)}`;
    }
    await this.actor.update(update);
    if (tipo === "especialidad") {
      const [it] = await this.actor.createEmbeddedDocuments("Item", [{ name: loc("EO.Avance.nuevaEspecialidad"), type: "especialidad", img: EO.icon("especialidad") }]);
      it?.sheet.render({ force: true });
      detalle = loc("EO.Avance.especialidad");
    }
    if (tipo === "talento") {
      game.packs.get(`${SYSTEM_ID}.talentos`)?.render({ force: true });
      detalle = loc("EO.Avance.talento");
    }
    return postNotice(this.actor, { icon: "pe", titulo: loc("EO.Avance.titulo"), texto: fmt("EO.Avance.chat", { nombre: this.actor.name, detalle }) });
  }

  /** Marca/desmarca manualmente una casilla de avance. */
  static async #onAvanceMarca(event, target) {
    const tipo = target.dataset.tipo;
    const i = Number(target.dataset.i);
    const v = this.actor.system.avances[tipo];
    return this.actor.update({ [`system.avances.${tipo}`]: i < v ? i : i + 1 });
  }

  /** Talentos de un uso por partida. */
  static async #onUsarTalento(event, target) {
    const item = this.actor.items.get(target.closest("[data-item-id]")?.dataset.itemId);
    if (!item) return;
    if (item.system.usado) return item.update({ "system.usado": false });
    await item.update({ "system.usado": true });
    return item.toChat();
  }

  static #onAbrirCompendio(event, target) {
    game.packs.get(`${SYSTEM_ID}.${target.dataset.pack}`)?.render({ force: true });
  }

  static async #onQuitarOrigen() {
    const viejos = this.actor.items.filter(i => i.type === "talento" && i.system.tipo === "origen").map(i => i.id);
    await this.actor.deleteEmbeddedDocuments("Item", viejos);
    return this.actor.update({ "system.origen": "" });
  }
}
