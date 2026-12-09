import { SYSTEM_ID } from "./config.mjs";

/**
 * Ajustes del sistema. Cada automatismo puede desactivarse: solo se automatiza
 * lo que aparece en el manual.
 */
export function registrarAjustes() {
  const S = game.settings;
  const reg = (key, data) => S.register(SYSTEM_ID, key, { config: true, ...data });

  // Cliente
  reg("dialogoTiradas", {
    name: "Abrir diálogo antes de tirar",
    hint: "Si está activado, Mayús+clic tira directamente sin diálogo. Si está desactivado, las tiradas son directas y Mayús+clic abre el diálogo.",
    scope: "client", type: Boolean, default: true
  });
  reg("mostrarDesafios", {
    name: "Definir los desafíos en el diálogo de tirada",
    hint: "Muestra los campos «Lo que buscas» y «Lo que arriesgas» (pág. 28) y los publica en la tarjeta de chat.",
    scope: "client", type: Boolean, default: true
  });
  reg("temaInterfaz", {
    name: "Vestir la interfaz con el estilo de En la oscuridad",
    hint: "Aplica la paleta oscura y las tipografías del sistema al chat, la barra lateral y los diálogos.",
    scope: "client", type: Boolean, default: true, requiresReload: true
  });
  reg("avisoAvance", {
    name: "Avisar al reunir 3 PE",
    hint: "Muestra una notificación cuando un personaje propio puede elegir una opción de experiencia.",
    scope: "client", type: Boolean, default: true
  });

  // Mundo
  reg("autoEstados", {
    name: "Estados automáticos en los tokens",
    hint: "Marca «Agotado», «Mala postura», «Cede» y «Muerto» según las heridas y el estrés.",
    scope: "world", type: Boolean, default: true
  });
  reg("efectosAuto", {
    name: "Aplicar automáticamente los efectos de las tiradas",
    hint: "Relajarse elimina estrés (1 o 2, +1 con Moral de acero) y la psiónica aplica sus heridas y el bloqueo de 24 horas. Si se desactiva, solo se describe el resultado.",
    scope: "world", type: Boolean, default: true
  });
  reg("iniciativaFija", {
    name: "Iniciativa sin tirada (PNJ primero)",
    hint: "El Director describe las acciones de sus PNJ y luego actúan los PJ (pág. 30). Al añadir combatientes se les asigna su orden.",
    scope: "world", type: Boolean, default: true
  });
  reg("temporalesAuto", {
    name: "Eliminar las heridas temporales al terminar el combate",
    hint: "Las heridas temporales desaparecen al final del combate (pág. 31): se borran al cerrar el encuentro en el registro de combate.",
    scope: "world", type: Boolean, default: true
  });
  reg("derrotaAuto", {
    name: "Marcar como derrotados a los PNJ muertos o que ceden",
    hint: "En el registro de combate, el PNJ que muere, cede (2 heridas) o se quiebra (5 de estrés) queda marcado como derrotado.",
    scope: "world", type: Boolean, default: true
  });
  reg("avisoMuerte", {
    name: "Avisar en el chat de heridas mortales",
    hint: "Al aplicar heridas, indica si el objetivo muere, cede o queda destruido.",
    scope: "world", type: Boolean, default: true
  });

  S.register(SYSTEM_ID, "bienvenida", { scope: "world", config: false, type: String, default: "" });
}

export function ajuste(clave) {
  try { return game.settings.get(SYSTEM_ID, clave); } catch { return undefined; }
}

/** ¿Se abre el diálogo para este clic? Mayús invierte el ajuste. */
export function conDialogo(event) {
  const base = ajuste("dialogoTiradas") !== false;
  return event?.shiftKey ? !base : base;
}
