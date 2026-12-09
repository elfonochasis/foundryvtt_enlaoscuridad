import { EO, SYSTEM_ID } from "../config.mjs";
import { renderTpl } from "./utils.mjs";

/** Publica un aviso breve en el chat (heridas, estrés, etc.). */
export async function postNotice(actor, { icon = "dados", titulo = "", texto = "", estado = "", origen = "", whisper = null } = {}) {
  const content = await renderTpl("chat/notice.hbs", {
    icon: EO.icon(icon, "ui"), titulo, texto, estado, origen, img: actor?.img, nombre: actor?.name
  });
  const data = {
    content,
    speaker: actor ? ChatMessage.getSpeaker({ actor }) : ChatMessage.getSpeaker(),
    flags: { [SYSTEM_ID]: { notice: true } }
  };
  if (whisper) data.whisper = whisper;
  return ChatMessage.create(data);
}
