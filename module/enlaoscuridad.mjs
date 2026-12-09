/**
 * EN LA OSCURIDAD — sistema para Foundry VTT (v13 / v14).
 * Juego de rol de Kobayashi, edición en español de The Hills Press.
 */
import { EO, SYSTEM_ID } from "./config.mjs";
import * as ActorModels from "./data/actor-models.mjs";
import * as ItemModels from "./data/item-models.mjs";
import { EOActor } from "./documents/actor.mjs";
import { EOItem } from "./documents/item.mjs";
import { PersonajeSheet } from "./sheets/personaje-sheet.mjs";
import { PnjSheet, VehiculoSheet, NaveSheet } from "./sheets/otros-sheets.mjs";
import { EOItemSheet } from "./sheets/item-sheet.mjs";
import { PanelDirector, robarTabla } from "./apps/director.mjs";
import { onRenderChatMessage } from "./helpers/chat-listeners.mjs";
import { loadTpls, actorActual, loc, fmt } from "./helpers/utils.mjs";
import * as Dice from "./dice.mjs";
import { ataquePNJ, pedirTirada } from "./helpers/peticiones.mjs";

/* -------------------------------------------- */
/*  Init                                        */
/* -------------------------------------------- */

Hooks.once("init", () => {
  console.log(`${SYSTEM_ID} | Inicializando EN LA OSCURIDAD`);

  CONFIG.EO = EO;
  game.enlaoscuridad = {
    EO, Dice, PanelDirector, robarTabla, ataquePNJ, pedirTirada,
    /** Macro: game.enlaoscuridad.tirar("memoria") */
    tirar: (attr = "cuerpo", opts = {}) => {
      const a = actorActual();
      if (!a) return ui.notifications.warn(loc("EO.Aviso.sinActor"));
      return Dice.abrirTirada(a, { attr, ...opts });
    },
    panel: () => PanelDirector.abrir()
  };

  CONFIG.Actor.documentClass = EOActor;
  CONFIG.Item.documentClass = EOItem;
  Object.assign(CONFIG.Actor.dataModels, {
    personaje: ActorModels.PersonajeData, pnj: ActorModels.PnjData,
    vehiculo: ActorModels.VehiculoData, nave: ActorModels.NaveData
  });
  Object.assign(CONFIG.Item.dataModels, {
    origen: ItemModels.OrigenData, formacion: ItemModels.FormacionData, talento: ItemModels.TalentoData,
    especialidad: ItemModels.EspecialidadData, funda: ItemModels.FundaData, mejora: ItemModels.MejoraData,
    arma: ItemModels.ArmaData, proteccion: ItemModels.ProteccionData, equipo: ItemModels.EquipoData,
    poder: ItemModels.PoderData, armaVehiculo: ItemModels.ArmaVehiculoData
  });
  CONFIG.Actor.trackableAttributes = {
    personaje: { bar: ["heridas", "estres"], value: ["pe.value"] },
    pnj: { bar: ["heridas", "estres"], value: [] },
    vehiculo: { bar: ["heridas"], value: [] },
    nave: { bar: [], value: ["iar"] }
  };

  // Iniciativa: el DJ describe a sus PNJ y después actúan los PJ (pág. 30).
  CONFIG.Combat.initiative = { formula: "@iniciativa", decimals: 0 };

  // Estados propios.
  CONFIG.statusEffects.push(
    { id: "eo-agotado", name: "EO.Estado.agotado", img: EO.icon("estres", "items") },
    { id: "eo-mala-postura", name: "EO.Estado.malaPostura", img: EO.icon("fin-combate", "items") },
    { id: "eo-cede", name: "EO.Estado.cede", img: EO.icon("muerte", "items") }
  );

  // Hojas.
  const DSC = foundry.applications?.apps?.DocumentSheetConfig ?? globalThis.DocumentSheetConfig;
  const reg = (cls, sheet, types, label) => DSC.registerSheet(cls, SYSTEM_ID, sheet, { types, makeDefault: true, label });
  reg(Actor, PersonajeSheet, ["personaje"], "EO.Hojas.personaje");
  reg(Actor, PnjSheet, ["pnj"], "EO.Hojas.pnj");
  reg(Actor, VehiculoSheet, ["vehiculo"], "EO.Hojas.vehiculo");
  reg(Actor, NaveSheet, ["nave"], "EO.Hojas.nave");
  reg(Item, EOItemSheet, Object.keys(CONFIG.Item.dataModels), "EO.Hojas.item");

  // Ajustes.
  game.settings.register(SYSTEM_ID, "autoEstados", {
    name: "EO.Ajustes.autoEstados", hint: "EO.Ajustes.autoEstadosHint",
    scope: "world", config: true, type: Boolean, default: true
  });
  game.settings.register(SYSTEM_ID, "bienvenida", { scope: "world", config: false, type: String, default: "" });

  registrarHelpers();
  loadTpls([
    "parts/pips.hbs", "parts/item-row.hbs", "parts/header.hbs",
    "item/parts/origen.hbs", "item/parts/formacion.hbs", "item/parts/talento.hbs", "item/parts/especialidad.hbs",
    "item/parts/funda.hbs", "item/parts/mejora.hbs", "item/parts/arma.hbs", "item/parts/proteccion.hbs",
    "item/parts/equipo.hbs", "item/parts/poder.hbs", "item/parts/armaVehiculo.hbs"
  ]);
});

function registrarHelpers() {
  const H = Handlebars;
  H.registerHelper("eoEq", (a, b) => a === b);
  H.registerHelper("eoSigned", n => (Number(n) >= 0 ? `+${Number(n)}` : `${Number(n)}`));
  H.registerHelper("eoIcon", (k, kind) => EO.icon(k, typeof kind === "string" ? kind : "ui"));
  H.registerHelper("eoLoc", k => game.i18n.localize(k));
  H.registerHelper("eoJoin", (arr, sep) => (arr ?? []).join(typeof sep === "string" ? sep : "\n"));
  H.registerHelper("eoRange", n => Array.from({ length: Number(n) || 0 }, (_, i) => i));
}

/* -------------------------------------------- */
/*  Ready                                       */
/* -------------------------------------------- */

Hooks.once("ready", async () => {
  if (!game.user.isGM) return;
  const version = game.system.version;
  if (game.settings.get(SYSTEM_ID, "bienvenida") !== version) {
    await game.settings.set(SYSTEM_ID, "bienvenida", version);
    ChatMessage.create({
      whisper: [game.user.id], speaker: { alias: "EN LA OSCURIDAD" },
      content: `<div class="eo-card eo-notice eo-bienvenida"><header><img src="systems/${SYSTEM_ID}/assets/ui/portada.webp" alt=""/>
        <h3>${loc("EO.Bienvenida.titulo")}</h3></header>${fmt("EO.Bienvenida.texto", { version })}</div>`
    });
  }
});

/* -------------------------------------------- */
/*  Chat                                        */
/* -------------------------------------------- */

Hooks.on("renderChatMessageHTML", onRenderChatMessage);

/** Comando rápido: /eo cuerpo | /eo estres | /eo relax | /eo panel */
Hooks.on("chatMessage", (log, message) => {
  const m = message.trim().match(/^\/eo\s*(\S*)/i);
  if (!m) return true;
  const arg = (m[1] || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  if (arg === "panel" || arg === "director") { PanelDirector.abrir(); return false; }
  const actor = actorActual();
  if (!actor) { ui.notifications.warn(loc("EO.Aviso.sinActor")); return false; }
  if (arg === "estres") Dice.tiradaEstres(actor);
  else if (arg === "relax" || arg === "relajarse") Dice.tiradaRelax(actor);
  else if (EO.atributos[arg]) Dice.abrirTirada(actor, { attr: arg });
  else Dice.abrirTirada(actor, {});
  return false;
});

/* -------------------------------------------- */
/*  Interfaz: botones del Director              */
/* -------------------------------------------- */

Hooks.on("getSceneControlButtons", controls => {
  if (!game.user.isGM) return;
  const tool = {
    name: "eoDirector", title: "EO.Director.panel", icon: "fa-solid fa-eye", button: true, visible: true, order: 99,
    onChange: () => PanelDirector.abrir(), onClick: () => PanelDirector.abrir()
  };
  if (Array.isArray(controls)) {
    controls.find(c => c.name === "token")?.tools.push(tool);
  } else {
    const tokens = controls.tokens ?? controls.token;
    if (tokens?.tools) tokens.tools.eoDirector = tool;
  }
});

Hooks.on("renderActorDirectory", (app, html) => {
  if (!game.user.isGM) return;
  const root = html instanceof HTMLElement ? html : html[0];
  if (!root || root.querySelector(".eo-director-btn")) return;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "eo-director-btn";
  btn.innerHTML = `<i class="fa-solid fa-eye"></i> ${loc("EO.Director.panel")}`;
  btn.addEventListener("click", () => PanelDirector.abrir());
  const target = root.querySelector(".header-actions") ?? root.querySelector(".directory-header") ?? root;
  target.append(btn);
});

/* -------------------------------------------- */
/*  Automatismos                                */
/* -------------------------------------------- */

/** Iniciativa fija sin tirada: PNJ primero, luego PJ. */
Hooks.on("preCreateCombatant", (combatant) => {
  const ini = combatant.actor?.system?.iniciativa;
  if (ini !== undefined) combatant.updateSource({ initiative: ini });
});

/** Estados automáticos (agotado, muerte, PNJ que cede). Solo el DJ activo. */
Hooks.on("updateActor", async (actor, changes) => {
  if (game.users.activeGM?.id !== game.user.id) return;
  if (!game.settings.get(SYSTEM_ID, "autoEstados")) return;
  if (!foundry.utils.hasProperty(changes, "system")) return;
  const s = actor.system;
  const toggle = (id, active, overlay = false) => actor.toggleStatusEffect?.(id, { active, overlay });
  try {
    if (actor.type === "personaje") {
      await toggle("eo-agotado", !!s.agotado);
      await toggle("eo-mala-postura", !!s.usos?.malaPostura);
      await toggle("dead", !!s.muerto, true);
    } else if (actor.type === "pnj") {
      await toggle("eo-agotado", !!s.quebrado);
      await toggle("eo-cede", !!s.cede && !s.muerto);
      await toggle("dead", !!s.muerto, true);
    } else if (actor.type === "vehiculo") {
      await toggle("dead", !!s.destruido, true);
    }
  } catch (err) { console.warn(`${SYSTEM_ID} | estados`, err); }
  PanelDirector.refrescar();
});
