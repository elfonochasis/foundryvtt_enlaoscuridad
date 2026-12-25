import { EO, SYSTEM_ID } from "../config.mjs";
import { abrirTirada, repetirUnos, repetirSuerte } from "../dice.mjs";
import { DialogV2, FormDataExt, loc, fmt, renderTpl } from "./utils.mjs";
import { postNotice } from "./chat.mjs";

/** Prepara los botones de las tarjetas de chat. */
export function onRenderChatMessage(message, html) {
  const root = html instanceof HTMLElement ? html : html[0];
  if (!root) return;
  if (message.getFlag(SYSTEM_ID, "superada")) root.classList.add("eo-superada");

  // Visibilidad según permisos.
  root.querySelectorAll("[data-eo-gm]").forEach(el => { if (!game.user.isGM) el.remove(); });
  root.querySelectorAll("[data-eo-owner]").forEach(el => {
    const uuid = el.dataset.eoOwner;
    const doc = uuid ? fromUuidSync(uuid) : null;
    const actor = doc?.actor ?? doc;
    if (!actor?.isOwner) el.remove();
  });
  root.querySelectorAll("[data-eo-action]").forEach(btn => {
    btn.addEventListener("click", async ev => {
      ev.preventDefault();
      if (btn.disabled) return;
      btn.disabled = true;   // evita aplicar dos veces la misma consecuencia con un doble clic
      try {
        const hecho = await onAction(message, btn.dataset, btn);
        if (hecho !== undefined && hecho !== null) btn.classList.add("hecho");
      } catch (err) {
        console.error(err);
        ui.notifications.error(err.message);
      } finally {
        btn.disabled = false;
      }
    });
  });
}

async function pedirCantidad(titulo, { valor = 1, temporales = false, ignorar = false, mostrarOpciones = true } = {}) {
  const content = await renderTpl("dialog/heridas.hbs", { valor, temporales, ignorar, mostrarOpciones });
  const r = await DialogV2().wait({
    window: { title: titulo }, classes: [SYSTEM_ID, "eo-dialog"], content,
    buttons: [{ action: "ok", label: loc("EO.Comun.aplicar"), default: true, callback: (e, b) => new (FormDataExt())(b.form).object },
      { action: "cancel", label: loc("EO.Comun.cancelar") }],
    rejectClose: false
  });
  if (!r || r === "cancel") return null;
  return { valor: Number(r.valor) || 0, temporales: !!r.temporales, ignorar: !!r.ignorar };
}

async function onAction(message, data, btn) {
  const f = message.getFlag(SYSTEM_ID, "roll") ?? {};
  const actor = f.actorUuid ? await fromUuid(f.actorUuid) : null;
  switch (data.eoAction) {

    case "repetir-unos":
    case "suerte":
      if (message.getFlag(SYSTEM_ID, "superada")) return null;   // ya repetida
      return data.eoAction === "suerte" ? repetirSuerte(message) : repetirUnos(message);

    /* Daño del arma a los objetivos marcados al tirar (o a los actuales). */
    case "herir-objetivos": {
      let uuids = f.targets?.length ? f.targets : Array.from(game.user.targets).map(t => t.document.uuid);
      if (!uuids.length) return ui.notifications.warn(loc("EO.Aviso.sinObjetivos"));
      const ignorar = data.ignorar === "1";
      for (const u of uuids) {
        const d = await fromUuid(u);
        const a = d?.actor ?? d;
        if (!a) continue;
        await a.aplicarHeridas(f.arma?.heridas ?? 1, {
          temporales: !!f.arma?.temporales, ignorarProteccion: ignorar,
          origen: `${actor?.name ?? ""} · ${f.arma?.name ?? ""}`
        });
      }
      return true;
    }

    /* Consecuencia: herida al personaje (o al vehículo). */
    case "herida-pj": {
      const objetivo = f.vehiculoUuid ? await fromUuid(f.vehiculoUuid) : actor;
      if (!objetivo) return;
      const inc = f.incoming ?? {};
      const r = await pedirCantidad(fmt("EO.Consecuencia.heridaA", { nombre: objetivo.name }), {
        valor: inc.heridas ?? 1, temporales: !!inc.temporales, mostrarOpciones: objetivo.type !== "vehiculo"
      });
      if (!r) return;
      return objetivo.aplicarHeridas(r.valor, { temporales: r.temporales, ignorarProteccion: r.ignorar, origen: inc.fuente ?? "" });
    }

    case "estres": {
      const target = actor;
      if (!target) return;
      return target.ganarEstres(Number(data.n) || 1);
    }

    case "mala-postura": {
      if (!actor) return;
      await actor.update({ "system.usos.malaPostura": true });
      return postNotice(actor, { icon: "estres", titulo: loc("EO.Consecuencia.malaPostura"), texto: loc("EO.Consecuencia.malaPosturaTexto") });
    }

    case "bala-perdida":
    case "ignora": {
      const key = data.eoAction === "ignora" ? "ignora" : "balaPerdida";
      return postNotice(actor, { icon: "dados", titulo: loc(`EO.Consecuencia.${key}`), texto: loc(`EO.Consecuencia.${key}Texto`) });
    }

    /* Ataque entrante de un PNJ: el jugador reacciona. */
    case "reaccionar": {
      const inc = message.getFlag(SYSTEM_ID, "ataque");
      const pc = await fromUuid(data.actor);
      if (!pc?.isOwner) return;
      return abrirTirada(pc, {
        kind: "reaccion", tier: "combate", attr: "cuerpo",
        incoming: { heridas: inc.heridas, temporales: inc.temporales, fuente: `${inc.atacante} · ${inc.arma}`, atacanteUuid: inc.atacanteUuid },
        titulo: fmt("EO.Ataque.reaccionTitulo", { atacante: inc.atacante })
      });
    }

    /* Petición de tirada del Director. */
    case "pedida": {
      const pc = await fromUuid(data.actor);
      if (!pc?.isOwner) return;
      const p = message.getFlag(SYSTEM_ID, "peticion") ?? {};
      if (p.kind === "estres") return abrirTirada(pc, { attr: "determinacion", kind: "estres", titulo: loc("EO.Estres.tirada") });
      return abrirTirada(pc, { attr: p.attr, tier: p.tier, titulo: p.titulo });
    }

    /* Consecuencias de combate espacial marcadas en la nave. */
    case "nave-consecuencia": {
      const nave = actor;
      const k = data.k;
      if (!nave || nave.type !== "nave") return;
      if (k in nave.system.consecuencias) await nave.update({ [`system.consecuencias.${k}`]: true });
      return postNotice(nave, { icon: "nave", titulo: loc("EO.Nave.consecuencia"), texto: EO.consecuenciasNave[k] });
    }
  }
}
