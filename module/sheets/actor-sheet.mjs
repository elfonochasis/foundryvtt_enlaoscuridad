import { EO, SYSTEM_ID } from "../config.mjs";
import { enrich, loc, fmt, DialogV2, FormDataExt, renderTpl, controlesAccesibles } from "../helpers/utils.mjs";
import * as Dice from "../dice.mjs";
import { ataquePNJ } from "../helpers/peticiones.mjs";
import { conDialogo } from "../settings.mjs";

import { delFormulario } from "../guardado.mjs";
const { HandlebarsApplicationMixin } = foundry.applications.api;
const BaseActorSheet = foundry.applications.sheets.ActorSheetV2;
const DragDropImpl = () => foundry.applications?.ux?.DragDrop?.implementation ?? globalThis.DragDrop;
const TE = () => foundry.applications?.ux?.TextEditor?.implementation ?? globalThis.TextEditor;

/** Construye pips (casillas) para heridas/estrés. */
export function pips(max, value, temporales = 0, extra = 0) {
  const out = [];
  for (let i = 0; i < Math.min(200, max + extra); i++) {
    let estado = "";
    if (i < value) estado = "llena";
    else if (i < value + temporales) estado = "temporal";
    out.push({ i, estado, letal: i >= max });
  }
  return out;
}

export class EOActorSheet extends HandlebarsApplicationMixin(BaseActorSheet) {
  /** Lo que el esquema rechazaría se ajusta o se queda como estaba: un solo valor malo no puede dejar la hoja sin guardar. */
  _processFormData(ev, form, fd) { return delFormulario(this, super._processFormData(ev, form, fd)); }

  static DEFAULT_OPTIONS = {
    classes: [SYSTEM_ID, "eo-sheet", "actor"],
    position: { width: 780, height: 860 },
    window: { resizable: true },
    form: { submitOnChange: true },
    actions: {
      tirar: EOActorSheet.#onTirar,
      itemCrear: EOActorSheet.#onItemCrear,
      itemEditar: EOActorSheet.#onItemEditar,
      itemBorrar: EOActorSheet.#onItemBorrar,
      itemChat: EOActorSheet.#onItemChat,
      itemToggle: EOActorSheet.#onItemToggle,
      pip: EOActorSheet.#onPip,
      editarImagen: EOActorSheet.#onEditarImagen,
      atacarPNJ: EOActorSheet.#onAtacarPNJ,
      aplicarHeridas: EOActorSheet.#onAplicarHeridas,
      finCombate: EOActorSheet.#onFinCombate,
      tiradaArma: EOActorSheet.#onTiradaArma,
      itemDesplegar: EOActorSheet.#onItemDesplegar
    }
  };

  /** Pestaña activa por grupo (se conserva entre renders). */
  tabGroups = { primary: "perfil" };

  /** Objetos desplegados (se conserva entre renders). */
  _abiertos = new Set();

  get actor() { return this.document; }

  async _prepareContext(options) {
    const ctx = await super._prepareContext(options);
    const actor = this.actor;
    const sys = actor.system;
    Object.assign(ctx, {
      actor, system: sys, source: actor.system._source ?? actor._source.system,
      config: EO, editable: this.isEditable, owner: actor.isOwner, isGM: game.user.isGM,
      icon: k => EO.icon(k, "ui"),
      tabs: this._tabsContext(),
      heridasPips: sys.heridas ? pips(sys.heridas.max, sys.heridas.value, sys.heridas.temporales ?? 0, 1) : [],
      estresPips: sys.estres ? pips(sys.estres.max, sys.estres.value) : [],
      proteccion: actor.proteccion
    });
    ctx.items = this._agruparItems();
    ctx.abiertos = {};
    for (const id of this._abiertos) {
      const it = actor.items.get(id);
      if (it) ctx.abiertos[id] = await enrich(it.system.descripcion || `<p class="eo-empty">${loc("EO.Comun.sinDescripcion")}</p>`, it);
    }
    return ctx;
  }

  _tabsContext() {
    const active = this.tabGroups.primary;
    const defs = this.constructor.TABS_DEF ?? [];
    return Object.fromEntries(defs.map(t => [t.id, {
      ...t, label: loc(t.label), icon: EO.icon(t.icon, "ui"),
      active: t.id === active, cssClass: t.id === active ? "active" : ""
    }]));
  }

  _agruparItems() {
    const g = {};
    for (const it of this.actor.items.contents.sort((a, b) => (a.sort || 0) - (b.sort || 0))) {
      (g[it.type] ??= []).push(it);
    }
    return g;
  }

  async _enriquecer(campos) {
    const out = {};
    for (const c of campos) out[c] = await enrich(foundry.utils.getProperty(this.actor.system, c), this.actor);
    return out;
  }

  /* -------------------------------------------- */

  _onRender(context, options) {
    super._onRender?.(context, options);
    const el = this.element;
    // Pestañas propias (compatibles con v13 y v14).
    el.querySelectorAll("[data-eo-tab]").forEach(a => a.addEventListener("click", ev => {
      ev.preventDefault();
      this.tabGroups.primary = a.dataset.eoTab;
      this._activarTab();
    }));
    this._activarTab();
    // Clic derecho en casillas de heridas: herida temporal.
    el.querySelectorAll("[data-action='pip']").forEach(p => p.addEventListener("contextmenu", ev => {
      ev.preventDefault();
      EOActorSheet.#onPip.call(this, ev, p, true);
    }));
    // Descripciones desplegadas.
    el.querySelectorAll(".eo-item[data-item-id]").forEach(li => {
      li.classList.toggle("abierto", this._abiertos.has(li.dataset.itemId));
      li.setAttribute("draggable", "true");
    });
    el.querySelectorAll("[data-drag-attr]").forEach(a => a.setAttribute("draggable", "true"));
    controlesAccesibles(el);

    // Arrastrar y soltar: objetos y atributos salen de la hoja (a la barra de macros,
    // a otra hoja...) y la hoja acepta objetos, actores, carpetas y compendios.
    this._eoDD ??= new (DragDropImpl())({
      dragSelector: ".eo-item[data-item-id], [data-drag-attr]",
      dropSelector: null,
      permissions: { dragstart: () => true, drop: () => this.isEditable },
      callbacks: { dragstart: this._onDragStart.bind(this), dragover: ev => ev.preventDefault(), drop: this._onDrop.bind(this) }
    });
    this._eoDD.bind(el);

    // Resaltar la hoja mientras se arrastra algo encima.
    if (this.isEditable && !this._eoResaltado) {
      this._eoResaltado = true;
      let n = 0;
      const quitar = () => { n = 0; el.classList.remove("eo-soltando"); };
      el.addEventListener("dragenter", () => { n++; el.classList.add("eo-soltando"); });
      el.addEventListener("dragleave", () => { if (--n <= 0) quitar(); });
      el.addEventListener("drop", quitar);
      el.addEventListener("dragend", quitar);
    }
  }

  _activarTab() {
    const active = this.tabGroups.primary;
    this.element.querySelectorAll("[data-eo-tab]").forEach(a => a.classList.toggle("active", a.dataset.eoTab === active));
    this.element.querySelectorAll(".eo-tab[data-tab]").forEach(t => t.classList.toggle("active", t.dataset.tab === active));
  }

  _onDragStart(event) {
    const el = event.currentTarget;
    if ("link" in (event.target.dataset ?? {})) return;
    // Atributo → macro de tirada.
    if (el.dataset?.dragAttr) {
      event.dataTransfer.setData("text/plain", JSON.stringify({
        type: "eoAtributo", attr: el.dataset.dragAttr, actorUuid: this.actor.uuid
      }));
      return;
    }
    const li = el.closest?.("[data-item-id]") ?? el;
    const item = this.actor.items.get(li?.dataset?.itemId);
    if (!item) return;
    event.dataTransfer.setData("text/plain", JSON.stringify(item.toDragData()));
  }

  async _onDrop(event) {
    // La clase base también escucha el soltado: solo se procesa una vez.
    if (event._eoHecho) return;
    event._eoHecho = true;
    this.element?.classList.remove("eo-soltando");
    if (!this.isEditable) return;
    const data = TE().getDragEventData(event);
    if (!data?.type) return;
    const allowed = Hooks.call("dropActorSheetData", this.actor, this, data);
    if (allowed === false) return;
    switch (data.type) {
      case "Item": {
        const item = await Item.implementation.fromDropData(data);
        if (item) return this._onDropItem(event, item);
        return;
      }
      case "Actor": {
        const a = await Actor.implementation.fromDropData(data);
        if (a) return this._onDropActor(event, a);
        return;
      }
      case "Folder": {
        const folder = await fromUuid(data.uuid);
        if (folder?.type !== "Item") return;
        const items = folder.contents?.length ? folder.contents : [];
        for (const it of items) await this._onDropItem(event, it);
        return;
      }
      case "Compendium": return;
    }
  }

  async _onDropActor(event, actor) { return null; }

  /** Gestión del soltado de objetos. Las subclases amplían. */
  async _onDropItem(event, item) {
    if (!this.actor.isOwner) return null;
    if (item.parent?.uuid === this.actor.uuid) return this._ordenar(event, item);
    if (!this._tipoPermitido(item.type)) {
      ui.notifications.warn(fmt("EO.Aviso.tipoNoPermitido", { tipo: loc(`TYPES.Item.${item.type}`) }));
      return null;
    }
    const data = item.toObject();
    delete data._id;
    return Item.implementation.create(data, { parent: this.actor });
  }

  _tipoPermitido(tipo) { return true; }

  async _ordenar(event, item) {
    const li = event.target.closest?.("[data-item-id]");
    if (!li || li.dataset.itemId === item.id) return;
    const target = this.actor.items.get(li.dataset.itemId);
    if (!target || target.type !== item.type) return;
    const siblings = this.actor.items.filter(i => i.type === item.type && i.id !== item.id);
    const updates = foundry.utils.performIntegerSort(item, { target, siblings });
    return this.actor.updateEmbeddedDocuments("Item", updates.map(u => ({ _id: u.target.id, ...u.update })));
  }

  /* -------------------------------------------- */
  /*  Acciones                                    */
  /* -------------------------------------------- */

  static async #onTirar(event, target) {
    const attr = target.dataset.attr;
    const kind = target.dataset.kind ?? "atributo";
    const actor = this.actor;
    const dialogo = conDialogo(event);
    switch (kind) {
      case "estres": return Dice.tiradaEstres(actor, { dialogo });
      case "relax": return Dice.tiradaRelax(actor);
      case "iar": return Dice.tiradaIAR(actor);
      case "vehiculo": return Dice.tiradaVehiculo(actor, { attr: attr ?? "violencia", armaVehiculoId: target.dataset.itemId });
      case "reparar": return Dice.tiradaReparar(actor);
      case "psionica": return Dice.tiradaPsionica(actor, actor.items.get(target.dataset.itemId));
      default: return Dice.abrirTirada(actor, { attr, kind, dialogo });
    }
  }

  static async #onTiradaArma(event, target) {
    const item = this.actor.items.get(target.closest("[data-item-id]")?.dataset.itemId);
    return Dice.abrirTirada(this.actor, { attr: "violencia", kind: "ataque", armaId: item?.id, tier: "combate", dialogo: conDialogo(event) });
  }

  /** Clic en el nombre de un objeto: despliega su descripción en la hoja. */
  static #onItemDesplegar(event, target) {
    const id = target.closest("[data-item-id]")?.dataset.itemId;
    if (!id) return;
    if (this._abiertos.has(id)) this._abiertos.delete(id);
    else this._abiertos.add(id);
    this.render();
  }

  static async #onItemCrear(event, target) {
    const type = target.dataset.type;
    const name = fmt("EO.Comun.nuevo", { tipo: loc(`TYPES.Item.${type}`) });
    const system = {};
    if (type === "talento") system.tipo = target.dataset.tipo ?? "experiencia";
    const [item] = await this.actor.createEmbeddedDocuments("Item", [{ name, type, system }]);
    item?.sheet.render({ force: true });
  }

  static #onItemEditar(event, target) {
    const item = this.actor.items.get(target.closest("[data-item-id]")?.dataset.itemId);
    item?.sheet.render({ force: true });
  }

  static async #onItemBorrar(event, target) {
    const item = this.actor.items.get(target.closest("[data-item-id]")?.dataset.itemId);
    if (!item) return;
    const ok = await DialogV2().confirm({
      window: { title: loc("EO.Comun.borrar") },
      content: `<p>${fmt("EO.Comun.borrarConfirmar", { nombre: item.name })}</p>`, rejectClose: false
    });
    if (!ok) return;
    // Al borrar una funda, sus mejoras desaparecen con ella.
    const ids = [item.id];
    if (item.type === "funda") ids.push(...this.actor.items.filter(i => i.type === "mejora" && i.system.fundaId === item.id).map(i => i.id));
    return this.actor.deleteEmbeddedDocuments("Item", ids);
  }

  static async #onItemChat(event, target) {
    const item = this.actor.items.get(target.closest("[data-item-id]")?.dataset.itemId);
    return item?.toChat();
  }

  static async #onItemToggle(event, target) {
    const item = this.actor.items.get(target.closest("[data-item-id]")?.dataset.itemId);
    const field = target.dataset.field;
    if (!item || !field) return;
    if (item.type === "funda" && field === "system.equipada") return this.actor.equiparFunda(item.id);
    return item.update({ [field]: !foundry.utils.getProperty(item, field) });
  }

  /** Clic en una casilla: izquierdo = herida/estrés, derecho = herida temporal. */
  static async #onPip(event, target, temporal = false) {
    const track = target.dataset.track;
    const i = Number(target.dataset.i);
    const sys = this.actor.system;
    if (track === "estres") {
      const v = sys.estres.value;
      return this.actor.update({ "system.estres.value": i < v ? i : i + 1 });
    }
    if (track === "heridas") {
      const h = sys.heridas;
      const temp = h.temporales ?? 0;
      const total = h.value + temp;
      if (i < total) {
        // Quitar: primero temporales si la casilla es temporal.
        if (i >= h.value) return this.actor.update({ "system.heridas.temporales": i - h.value });
        return this.actor.update({ "system.heridas.value": i, "system.heridas.temporales": temp });
      }
      const n = i + 1 - total;
      if (temporal && h.temporales !== undefined) return this.actor.update({ "system.heridas.temporales": temp + n });
      return this.actor.update({ "system.heridas.value": h.value + n });
    }
    if (track === "pe") {
      const v = sys.pe.value;
      const nuevo = i < v ? i : i + 1;
      const delta = nuevo - v;
      return this.actor.update({ "system.pe.value": nuevo, "system.pe.total": Math.max(0, sys.pe.total + delta) });
    }
    if (track === "usos") {
      const item = this.actor.items.get(target.closest("[data-item-id]")?.dataset.itemId);
      if (!item) return;
      const v = item.system.usos.value;
      return item.update({ "system.usos.value": i < v ? i : i + 1 });
    }
  }

  static async #onEditarImagen(event, target) {
    if (!this.isEditable) return;
    const FP = foundry.applications?.apps?.FilePicker?.implementation ?? FilePicker;
    const fp = new FP({
      type: "image", current: this.actor.img,
      callback: path => this.actor.update({ img: path })
    });
    return fp.browse();
  }

  static async #onAtacarPNJ(event, target) {
    const item = this.actor.items.get(target.closest("[data-item-id]")?.dataset.itemId);
    return ataquePNJ(this.actor, item);
  }

  static async #onAplicarHeridas(event, target) {
    const content = await renderTpl("dialog/heridas.hbs", { valor: 1, mostrarOpciones: this.actor.type !== "vehiculo" });
    const r = await DialogV2().wait({
      window: { title: fmt("EO.Consecuencia.heridaA", { nombre: this.actor.name }) }, classes: [SYSTEM_ID, "eo-dialog"], content,
      buttons: [{ action: "ok", label: loc("EO.Comun.aplicar"), default: true, callback: (e, b) => new (FormDataExt())(b.form).object },
        { action: "cancel", label: loc("EO.Comun.cancelar") }], rejectClose: false
    });
    if (!r || r === "cancel") return;
    return this.actor.aplicarHeridas(Number(r.valor) || 0, { temporales: !!r.temporales, ignorarProteccion: !!r.ignorar });
  }

  static async #onFinCombate() {
    await this.actor.finCombate();
    ui.notifications.info(fmt("EO.Aviso.finCombate", { nombre: this.actor.name }));
  }
}

