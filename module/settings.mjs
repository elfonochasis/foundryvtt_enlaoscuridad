import { SYSTEM_ID } from "./config.mjs";
import { t } from "./i18n.mjs";

/**
 * Ajustes del sistema. Cada automatismo puede desactivarse: solo se automatiza
 * lo que aparece en el manual.
 */
export function registrarAjustes() {
  const S = game.settings;
  const reg = (key, data) => S.register(SYSTEM_ID, key, { config: true, ...data });

  // Cliente
  reg("dialogoTiradas", {
    name: t("enlaoscuridad.UI.AbrirDialogoAntesDeTirar"),
    hint: t("enlaoscuridad.UI.SiEstaActivadoMayusClicTira"),
    scope: "client", type: Boolean, default: true
  });
  reg("mostrarDesafios", {
    name: t("enlaoscuridad.UI.DefinirLosDesafiosEnElDialogo"),
    hint: t("enlaoscuridad.UI.MuestraLosCamposLoQueBuscas"),
    scope: "client", type: Boolean, default: true
  });
  reg("temaInterfaz", {
    name: t("enlaoscuridad.UI.VestirLaInterfazConElEstilo"),
    hint: t("enlaoscuridad.UI.AplicaLaPaletaOscuraYLas"),
    scope: "client", type: Boolean, default: true, requiresReload: true
  });
  reg("avisoAvance", {
    name: t("enlaoscuridad.UI.AvisarAlReunir3Pe"),
    hint: t("enlaoscuridad.UI.MuestraUnaNotificacionCuandoUnPersonaje"),
    scope: "client", type: Boolean, default: true
  });

  // Mundo
  reg("autoEstados", {
    name: t("enlaoscuridad.UI.EstadosAutomaticosEnLosTokens"),
    hint: t("enlaoscuridad.UI.MarcaAgotadoMalaPosturaCedeY"),
    scope: "world", type: Boolean, default: true
  });
  reg("efectosAuto", {
    name: t("enlaoscuridad.UI.AplicarAutomaticamenteLosEfectosDeLas"),
    hint: t("enlaoscuridad.UI.RelajarseEliminaEstres1O2"),
    scope: "world", type: Boolean, default: true
  });
  reg("iniciativaFija", {
    name: t("enlaoscuridad.UI.IniciativaSinTiradaPnjPrimero"),
    hint: t("enlaoscuridad.UI.ElDirectorDescribeLasAccionesDe"),
    scope: "world", type: Boolean, default: true
  });
  reg("temporalesAuto", {
    name: t("enlaoscuridad.UI.EliminarLasHeridasTemporalesAlTerminar"),
    hint: t("enlaoscuridad.UI.LasHeridasTemporalesDesaparecenAlFinal"),
    scope: "world", type: Boolean, default: true
  });
  reg("derrotaAuto", {
    name: t("enlaoscuridad.UI.MarcarComoDerrotadosALosPnj"),
    hint: t("enlaoscuridad.UI.EnElRegistroDeCombateEl"),
    scope: "world", type: Boolean, default: true
  });
  reg("avisoMuerte", {
    name: t("enlaoscuridad.UI.AvisarEnElChatDeHeridas"),
    hint: t("enlaoscuridad.UI.AlAplicarHeridasIndicaSiEl"),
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
