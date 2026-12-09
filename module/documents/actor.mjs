import { EO, SYSTEM_ID } from "../config.mjs";
import { postNotice } from "../helpers/chat.mjs";
import { ajuste } from "../settings.mjs";

export class EOActor extends Actor {

  /** Valores por defecto de token y prototipo al crear actores. */
  async _preCreate(data, options, user) {
    const allowed = await super._preCreate(data, options, user);
    if (allowed === false) return false;
    const update = {};
    if (!data.img || data.img === CONST.DEFAULT_TOKEN || data.img?.includes("mystery-man")) {
      update.img = EO.icon(EO.defaultImg.Actor[this.type] ?? "pnj");
    }
    const proto = {
      displayName: CONST.TOKEN_DISPLAY_MODES.OWNER_HOVER,
      displayBars: CONST.TOKEN_DISPLAY_MODES.OWNER_HOVER,
      bar1: { attribute: "heridas" },
      bar2: { attribute: this.type === "personaje" || this.type === "pnj" ? "estres" : null }
    };
    if (this.type === "personaje") {
      Object.assign(proto, { actorLink: true, disposition: CONST.TOKEN_DISPOSITIONS.FRIENDLY, sight: { enabled: true } });
    } else if (this.type === "pnj") {
      proto.disposition = CONST.TOKEN_DISPOSITIONS.HOSTILE;
    }
    update.prototypeToken = foundry.utils.mergeObject(proto, data.prototypeToken ?? {}, { inplace: false });
    this.updateSource(update);
  }

  get isPC() { return this.type === "personaje"; }

  /** Protección total aplicable. */
  get proteccion() { return this.system.protTotal ?? 0; }

  getRollData() {
    const data = { ...super.getRollData() };
    if (this.system.atributos) {
      for (const [k, a] of Object.entries(this.system.atributos)) data[k] = a.bono;
    }
    data.iniciativa = this.system.iniciativa ?? 1;
    return data;
  }

  /** ¿Posee una clave de talento/mejora activa? */
  hasClave(clave) {
    return this.items.some(i => i.system.clave === clave && i.system.activo !== false);
  }

  getClaveItem(clave) {
    return this.items.find(i => i.system.clave === clave && i.system.activo !== false);
  }

  /* -------------------------------------------- */
  /*  Heridas                                     */
  /* -------------------------------------------- */

  /**
   * Aplica heridas. La protección se resta a las heridas recibidas (pág. 31),
   * salvo con la consecuencia «Ignora las protecciones» (pág. 30).
   */
  async aplicarHeridas(cantidad, { temporales = false, ignorarProteccion = false, origen = "" } = {}) {
    const h = this.system.heridas;
    if (!h) return;
    const prot = ignorarProteccion ? 0 : this.proteccion;
    const efectivas = Math.max(0, cantidad - prot);
    const path = temporales && h.temporales !== undefined ? "system.heridas.temporales" : "system.heridas.value";
    const actual = foundry.utils.getProperty(this, path);
    await this.update({ [path]: actual + efectivas });
    const total = (this.system.heridas.value ?? 0) + (this.system.heridas.temporales ?? 0);
    const det = game.i18n.format("EO.Chat.heridasAplicadas", {
      nombre: this.name, cantidad, prot, efectivas,
      tipo: temporales ? game.i18n.localize("EO.Heridas.temporales").toLowerCase() : ""
    });
    let estado = "";
    if (ajuste("avisoMuerte") === false) estado = "";
    else if (this.type === "vehiculo" && this.system.destruido) estado = game.i18n.localize("EO.Vehiculo.destruido");
    else if (total > this.system.heridas.max) estado = game.i18n.localize(this.isPC ? "EO.Heridas.muertoPJ" : "EO.Heridas.muerto");
    else if (this.type === "pnj" && total >= EO.pnjCede) estado = game.i18n.localize("EO.Pnj.cede");
    await postNotice(this, { icon: "heridas", titulo: game.i18n.localize("EO.Heridas.label"), texto: det, estado, origen });
    return efectivas;
  }

  /** Curación (pág. 31). todas=true elimina todas; si no, `cantidad`. */
  async curar({ cantidad = 2, todas = false, temporales = false } = {}) {
    const h = this.system.heridas;
    const update = {};
    if (temporales) update["system.heridas.temporales"] = 0;
    else if (todas) update["system.heridas.value"] = 0;
    else update["system.heridas.value"] = Math.max(0, h.value - cantidad);
    await this.update(update);
  }

  /** Fin del combate: las heridas temporales desaparecen (pág. 31). */
  async finCombate() {
    if (this.system.heridas?.temporales) await this.update({ "system.heridas.temporales": 0 });
  }

  /* -------------------------------------------- */
  /*  Estrés                                      */
  /* -------------------------------------------- */

  /** Gana niveles de estrés. Veterano los reduce en 1 (pág. 33). */
  async ganarEstres(niveles, { notificar = true } = {}) {
    const e = this.system.estres;
    if (!e) return;
    let n = niveles;
    if (n > 0 && this.hasClave("veterano")) n = Math.max(0, n - 1);
    const nuevo = Math.clamp(e.value + n, 0, e.max);
    await this.update({ "system.estres.value": nuevo });
    if (notificar && niveles > 0) {
      let estado = "";
      if (nuevo >= EO.estresMax) estado = game.i18n.localize(this.isPC ? "EO.Estres.agotado" : "EO.Pnj.quebrado");
      await postNotice(this, {
        icon: "estres", titulo: game.i18n.localize("EO.Estres.label"),
        texto: game.i18n.format("EO.Chat.estresGanado", { nombre: this.name, n, base: niveles }) +
          (n !== niveles ? ` (${game.i18n.localize("EO.Talentos.veterano")})` : ""),
        estado
      });
    }
    return n;
  }

  async reducirEstres(niveles) {
    const e = this.system.estres;
    await this.update({ "system.estres.value": Math.max(0, e.value - niveles) });
  }

  /* -------------------------------------------- */
  /*  Experiencia                                 */
  /* -------------------------------------------- */

  async ganarPE(n) {
    if (!this.isPC) return;
    await this.update({
      "system.pe.value": this.system.pe.value + n,
      "system.pe.total": this.system.pe.total + n
    });
  }

  /** Nueva partida: se recuperan los usos «una vez por partida». */
  async nuevaPartida() {
    const updates = this.items.filter(i => i.type === "talento" && i.system.usado)
      .map(i => ({ _id: i.id, "system.usado": false }));
    if (updates.length) await this.updateEmbeddedDocuments("Item", updates);
  }

  /* -------------------------------------------- */
  /*  Funda                                       */
  /* -------------------------------------------- */

  /** Equipa una funda (solo una a la vez). */
  async equiparFunda(id) {
    const updates = this.items.filter(i => i.type === "funda")
      .map(i => ({ _id: i.id, "system.equipada": i.id === id ? !i.system.equipada : false }));
    await this.updateEmbeddedDocuments("Item", updates);
  }

  /** Iniciativa: PNJ antes que los PJ (el DJ describe primero, pág. 30). */
  get iniciativa() { return this.system.iniciativa ?? 1; }

  static get flagScope() { return SYSTEM_ID; }
}
