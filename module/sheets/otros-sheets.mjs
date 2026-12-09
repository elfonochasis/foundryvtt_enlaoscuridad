import { EO, SYSTEM_ID } from "../config.mjs";
import { EOActorSheet, pips } from "./actor-sheet.mjs";
import { loc, fmt } from "../helpers/utils.mjs";
import { pilotoDe } from "../dice.mjs";

/* -------------------------------------------- */
/*  PNJ / Antagonista                           */
/* -------------------------------------------- */

export class PnjSheet extends EOActorSheet {
  static DEFAULT_OPTIONS = {
    classes: ["pnj"],
    position: { width: 640, height: 720 }
  };
  static PARTS = { sheet: { template: `systems/${SYSTEM_ID}/templates/actor/pnj.hbs`, scrollable: [".eo-scroll"] } };
  static TABS_DEF = [
    { id: "perfil", label: "EO.Tabs.perfil", icon: "pnj" },
    { id: "notas", label: "EO.Tabs.notas", icon: "tabla" }
  ];

  async _prepareContext(options) {
    const ctx = await super._prepareContext(options);
    ctx.enriched = await this._enriquecer(["descripcion", "notas"]);
    ctx.armas = ctx.items.arma ?? [];
    ctx.otros = this.actor.items.filter(i => i.type !== "arma");
    return ctx;
  }

  _tipoPermitido(tipo) { return !["origen", "formacion", "armaVehiculo"].includes(tipo); }
}

/* -------------------------------------------- */
/*  Vehículo / robot de combate (Apéndice 2)    */
/* -------------------------------------------- */

export class VehiculoSheet extends EOActorSheet {
  static DEFAULT_OPTIONS = {
    classes: ["vehiculo"],
    position: { width: 680, height: 760 },
    actions: { quitarPiloto: VehiculoSheet.#onQuitarPiloto, abrirPiloto: VehiculoSheet.#onAbrirPiloto }
  };
  static PARTS = { sheet: { template: `systems/${SYSTEM_ID}/templates/actor/vehiculo.hbs`, scrollable: [".eo-scroll"] } };
  static TABS_DEF = [
    { id: "perfil", label: "EO.Tabs.vehiculo", icon: "vehiculo" },
    { id: "notas", label: "EO.Tabs.notas", icon: "tabla" }
  ];

  async _prepareContext(options) {
    const ctx = await super._prepareContext(options);
    const sys = this.actor.system;
    ctx.enriched = await this._enriquecer(["descripcion"]);
    ctx.heridasPips = pips(sys.heridas.max, sys.heridas.value, 0, 1);
    ctx.categorias = EO.categoriaVehiculo;
    ctx.averias = Object.entries(EO.averiasVehiculo).map(([k, v]) => ({ k, v, on: sys.averias[k] }));
    ctx.armas = (ctx.items.armaVehiculo ?? []).map(i => ({
      item: i,
      usos: Array.from({ length: i.system.usos.max }, (_, j) => ({ i: j, llena: j < i.system.usos.value }))
    }));
    const piloto = sys.piloto ? await fromUuid(sys.piloto) : null;
    ctx.piloto = piloto;
    ctx.pilotoAttrs = piloto?.system?.atributos
      ? Object.entries(EO.atributos).map(([k, c]) => ({ k, label: loc(c.label), bono: piloto.system.atributos[k].bono }))
      : null;
    ctx.puntos = sys.puntos;
    ctx.puntosExcedidos = sys.puntos.usados > sys.puntos.max;
    return ctx;
  }

  _tipoPermitido(tipo) { return tipo === "armaVehiculo"; }

  async _onDropActor(event, actor) {
    if (actor.type !== "personaje" && actor.type !== "pnj") return;
    return this.actor.update({ "system.piloto": actor.uuid });
  }

  static #onQuitarPiloto() { return this.actor.update({ "system.piloto": "" }); }
  static async #onAbrirPiloto() { (await pilotoDe(this.actor))?.sheet.render(true); }
}

/* -------------------------------------------- */
/*  Nave espacial (Apéndice 1)                  */
/* -------------------------------------------- */

export class NaveSheet extends EOActorSheet {
  static DEFAULT_OPTIONS = {
    classes: ["nave"],
    position: { width: 640, height: 700 }
  };
  static PARTS = { sheet: { template: `systems/${SYSTEM_ID}/templates/actor/nave.hbs`, scrollable: [".eo-scroll"] } };
  static TABS_DEF = [
    { id: "perfil", label: "EO.Tabs.nave", icon: "nave" },
    { id: "notas", label: "EO.Tabs.notas", icon: "tabla" }
  ];

  async _prepareContext(options) {
    const ctx = await super._prepareContext(options);
    const sys = this.actor.system;
    ctx.enriched = await this._enriquecer(["descripcion", "tripulacion"]);
    ctx.iarOpts = EO.iar;
    ctx.consecuencias = Object.keys(sys.consecuencias).map(k => ({ k, v: EO.consecuenciasNave[k], on: sys.consecuencias[k] }));
    ctx.reglaNave = loc("EO.Nave.regla");
    return ctx;
  }

  _tipoPermitido(tipo) { return false; }
}
