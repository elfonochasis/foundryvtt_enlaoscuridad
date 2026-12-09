import { EO, SYSTEM_ID } from "../config.mjs";
import { renderTpl, loc, fmt } from "./utils.mjs";

/** Un PNJ ataca: el DJ describe y los jugadores reaccionan (pág. 31). */
export async function ataquePNJ(pnj, arma) {
  const objetivos = Array.from(game.user.targets).map(t => t.actor).filter(a => a?.type === "personaje");
  if (!objetivos.length) return ui.notifications.warn(loc("EO.Aviso.objetivoPJ"));
  const datos = {
    atacante: pnj.name, atacanteUuid: pnj.uuid, img: pnj.img,
    arma: arma?.name ?? loc("EO.Arma.manosDesnudas"),
    heridas: arma?.system?.heridas ?? 1,
    temporales: !!arma?.system?.temporales
  };
  const content = await renderTpl("chat/ataque.hbs", {
    ...datos, objetivos: objetivos.map(a => ({ uuid: a.uuid, name: a.name, img: a.img, prot: a.proteccion }))
  });
  return ChatMessage.create({
    content, speaker: ChatMessage.getSpeaker({ actor: pnj }),
    flags: { [SYSTEM_ID]: { ataque: datos } }
  });
}

/** El Director pide una tirada a varios personajes. */
export async function pedirTirada({ attr, tier = "simple", kind = "atributo", actores = [], titulo = "" }) {
  if (!actores.length) return ui.notifications.warn(loc("EO.Aviso.sinPJ"));
  const label = kind === "estres" ? loc("EO.Estres.tirada") : loc(EO.atributos[attr].label);
  const content = await renderTpl("chat/peticion.hbs", {
    label, titulo, icon: EO.icon(kind === "estres" ? "estres" : EO.atributos[attr]?.icon ?? "dados", "ui"),
    tier: tier === "combate" ? loc("EO.Tirada.combate") : loc("EO.Tirada.simple"),
    actores: actores.map(a => ({ uuid: a.uuid, name: a.name, img: a.img }))
  });
  return ChatMessage.create({
    content, speaker: { alias: loc("EO.Director.label") },
    flags: { [SYSTEM_ID]: { peticion: { attr, tier, kind, titulo } } }
  });
}
