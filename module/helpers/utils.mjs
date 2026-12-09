import { SYSTEM_ID } from "../config.mjs";

export const renderTpl = (path, data) => {
  const fn = foundry.applications?.handlebars?.renderTemplate ?? globalThis.renderTemplate;
  return fn(`systems/${SYSTEM_ID}/templates/${path}`, data);
};

export const loadTpls = paths => {
  const fn = foundry.applications?.handlebars?.loadTemplates ?? globalThis.loadTemplates;
  return fn(paths.map(p => `systems/${SYSTEM_ID}/templates/${p}`));
};

export const TextEditorImpl = () => foundry.applications?.ux?.TextEditor?.implementation ?? globalThis.TextEditor;

export const enrich = (html, doc) => TextEditorImpl().enrichHTML(html ?? "", {
  secrets: doc?.isOwner ?? false, rollData: doc?.getRollData?.() ?? {}, relativeTo: doc
});

export const FormDataExt = () => foundry.applications?.ux?.FormDataExtended ?? globalThis.FormDataExtended;

export const DialogV2 = () => foundry.applications.api.DialogV2;

export const loc = k => game.i18n.localize(k);
export const fmt = (k, d) => game.i18n.format(k, d);

/** Actor controlado: token seleccionado o personaje asignado. */
export function actorActual() {
  const token = canvas?.tokens?.controlled?.[0];
  return token?.actor ?? game.user.character ?? null;
}

/** Usuarios propietarios (no DJ) de un actor. */
export function propietarios(actor) {
  return game.users.filter(u => !u.isGM && actor.testUserPermission(u, "OWNER"));
}

export const escape = s => foundry.utils.escapeHTML?.(String(s ?? "")) ?? String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
