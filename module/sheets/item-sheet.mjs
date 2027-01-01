import { EO, SYSTEM_ID } from "../config.mjs";
import { enrich, loc, controlesAccesibles } from "../helpers/utils.mjs";

import { delFormulario } from "../guardado.mjs";
const { HandlebarsApplicationMixin } = foundry.applications.api;

export class EOItemSheet extends HandlebarsApplicationMixin(foundry.applications.sheets.ItemSheetV2) {

  static DEFAULT_OPTIONS = {
    classes: [SYSTEM_ID, "eo-sheet", "item"],
    position: { width: 560, height: 620 },
    window: { resizable: true },
    form: { submitOnChange: true },
    actions: {
      editarImagen: EOItemSheet.#onEditarImagen,
      aChat: EOItemSheet.#onAChat
    }
  };

  static PARTS = {
    sheet: { template: `systems/${SYSTEM_ID}/templates/item/item.hbs`, scrollable: [""] }
  };

  get item() { return this.document; }

  async _prepareContext(options) {
    const ctx = await super._prepareContext(options);
    const item = this.item;
    Object.assign(ctx, {
      item, system: item.system, config: EO, editable: this.isEditable, isGM: game.user.isGM,
      tipo: loc(`TYPES.Item.${item.type}`),
      partial: `systems/${SYSTEM_ID}/templates/item/parts/${item.type}.hbs`,
      descripcion: await enrich(item.system.descripcion, item),
      talentoDescripcion: item.type === "origen" ? await enrich(item.system.talento.descripcion, item) : "",
      costeOpts: Object.fromEntries(Object.entries(EO.coste).map(([k, v]) => [k, loc(v)])),
      categoriaOpts: Object.fromEntries(Object.entries(EO.categoriaMejora).map(([k, v]) => [k, loc(v)])),
      tipoTalentoOpts: Object.fromEntries(Object.entries(EO.tipoTalento).map(([k, v]) => [k, loc(v)])),
      claveOpts: Object.fromEntries(Object.entries(EO.claves).map(([k, v]) => [k, loc(v)])),
      icon: k => EO.icon(k, "ui"),
      fundas: item.actor ? item.actor.items.filter(i => i.type === "funda").map(f => ({ id: f.id, name: f.name })) : []
    });
    return ctx;
  }

  /** Las listas de texto se editan como líneas separadas por comas. */
  _processFormData(event, form, formData) {
    // Lo que el esquema rechazaría se ajusta o se queda como estaba: un solo valor malo no puede dejar la hoja sin guardar.
    const data = delFormulario(this, super._processFormData(event, form, formData));
    data.system ??= {};
    for (const key of ["especialidades", "sugerencias", "mejoras", "consecuencias"]) {
      const raw = foundry.utils.getProperty(data, `system.${key}Texto`);
      if (raw !== undefined) {
        foundry.utils.setProperty(data, `system.${key}`, String(raw).split(/\n|;/).map(s => s.trim()).filter(Boolean));
        delete data.system[`${key}Texto`];
      }
    }
    return data;
  }

  _onRender(context, options) {
    super._onRender?.(context, options);
    controlesAccesibles(this.element);
  }

  static async #onEditarImagen() {
    if (!this.isEditable) return;
    const FP = foundry.applications?.apps?.FilePicker?.implementation ?? FilePicker;
    return new FP({ type: "image", current: this.item.img, callback: path => this.item.update({ img: path }) }).browse();
  }

  static #onAChat() { return this.item.toChat(); }
}
