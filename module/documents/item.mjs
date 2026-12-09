import { EO, SYSTEM_ID } from "../config.mjs";
import { renderTpl, enrich, loc } from "../helpers/utils.mjs";

export class EOItem extends Item {

  async _preCreate(data, options, user) {
    const allowed = await super._preCreate(data, options, user);
    if (allowed === false) return false;
    if (!data.img || data.img === "icons/svg/item-bag.svg") {
      this.updateSource({ img: EO.icon(EO.defaultImg.Item[this.type] ?? "equipo") });
    }
  }

  /** Líneas de resumen para el chat y las listas. */
  get resumen() {
    const s = this.system;
    const out = [];
    switch (this.type) {
      case "arma":
        out.push(`${s.heridas} ${loc(s.heridas === 1 ? "EO.Heridas.una" : "EO.Heridas.varias")}${s.temporales ? ` ${loc("EO.Heridas.temporalesMin")}` : ""}`);
        break;
      case "proteccion": out.push(`${loc("EO.Proteccion.label")} ${s.valor}`); break;
      case "funda": out.push(`${loc("EO.Atributo.cuerpo")}: ${s.cuerpo}`); if (s.mejoras.length) out.push(s.mejoras.join(", ")); break;
      case "mejora": out.push(loc(EO.categoriaMejora[s.categoria] ?? "")); break;
      case "talento": out.push(loc(EO.tipoTalento[s.tipo] ?? "")); break;
      case "armaVehiculo":
        out.push(s.ilimitada ? loc("EO.ArmaVehiculo.ilimitada") : `${s.usos.value}/${s.usos.max} ${loc("EO.ArmaVehiculo.usos")}`);
        if (s.consecuencias.length) out.push(s.consecuencias.join(" · "));
        break;
    }
    if (s.coste) out.push(loc(EO.coste[s.coste]));
    return out.filter(Boolean).join(" · ");
  }

  async toChat() {
    const content = await renderTpl("chat/item.hbs", {
      item: this, resumen: this.resumen, descripcion: await enrich(this.system.descripcion, this),
      tipo: loc(`TYPES.Item.${this.type}`)
    });
    return ChatMessage.create({ content, speaker: ChatMessage.getSpeaker({ actor: this.actor }) });
  }
}
