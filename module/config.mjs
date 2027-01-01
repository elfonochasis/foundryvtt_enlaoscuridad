import { registraDatos, D } from "./i18n.mjs";
/**
 * Constantes del sistema En la oscuridad.
 * Todas las reglas proceden del manual (EN LA OSCURIDAD, edición revisada, The Hills Press).
 */
export const SYSTEM_ID = "enlaoscuridad";
export const ICONS = `systems/${SYSTEM_ID}/assets/icons`;

export const EO = {};

/** Atributos (pág. 8). Puntuación inicial 0, máxima 3; 5 puntos a repartir. */
EO.atributos = {
  cuerpo: { label: "EO.Atributo.cuerpo", abbr: "CUE", icon: "cuerpo" },
  determinacion: { label: "EO.Atributo.determinacion", abbr: "DET", icon: "determinacion" },
  memoria: { label: "EO.Atributo.memoria", abbr: "MEM", icon: "memoria" },
  tecnologia: { label: "EO.Atributo.tecnologia", abbr: "TEC", icon: "tecnologia" },
  violencia: { label: "EO.Atributo.violencia", abbr: "VIO", icon: "violencia" }
};
EO.atributoMax = 3;
EO.puntosCreacion = 5;

/** Reglas numéricas (págs. 28-32). */
EO.dificultad = 7;               // 2D6 + atributo ≥ 7
EO.bonoEspecialidad = 2;         // Una especialidad aporta +2
EO.heridasMax = 4;               // hasta cuatro heridas; la quinta mata
EO.estresMax = 5;                // quinto nivel: psicológicamente agotado
EO.peAvance = 3;                 // cada 3 PE, una opción
EO.avanceMax = 3;                // cada opción, como mucho tres veces
EO.pnjCede = 2;                  // la mayoría deja de luchar tras 2 heridas

/** Niveles de crédito (pág. 18) y costes especiales (pág. 20). */
EO.credito = {
  minimo: "EO.Credito.minimo",
  estandar: "EO.Credito.estandar",
  alto: "EO.Credito.alto",
  muyAlto: "EO.Credito.muyAlto"
};
EO.coste = {
  "": "EO.Coste.ninguno",
  minimo: "EO.Credito.minimo",
  estandar: "EO.Credito.estandar",
  alto: "EO.Credito.alto",
  muyAlto: "EO.Credito.muyAlto",
  ilegal: "EO.Coste.ilegal",
  restringido: "EO.Coste.restringido"
};

/** Categorías de mejoras de funda (págs. 25-26). */
EO.categoriaMejora = {
  combate: "EO.Mejora.combate",
  fisica: "EO.Mejora.fisica",
  neurologica: "EO.Mejora.neurologica"
};

/** Tipos de talento. */
EO.tipoTalento = {
  origen: "EO.Talento.origen",
  experiencia: "EO.Talento.experiencia"
};

/**
 * Claves de automatización de talentos y mejoras. Cada clave corresponde
 * a un efecto descrito literalmente en el manual.
 */
EO.claves = {
  "": "EO.Clave.ninguna",
  // talentos de origen
  curiosidadCientifica: D("enlaoscuridad.Datos._.CuriosidadCientificaRepiteLos1En", "Curiosidad científica (repite los 1 en MEMORIA)"),
  // talentos de experiencia
  cambiacuerpos: D("enlaoscuridad.Datos._.Cambiacuerpos1CuerpoDeFundaMax", "Cambiacuerpos (+1 CUERPO de funda, máx. 3)"),
  huesoDuro: D("enlaoscuridad.Datos._.HuesoDuroDeRoer1Herida", "Hueso duro de roer (+1 herida soportable)"),
  lenguaSerpiente: D("enlaoscuridad.Datos._.LenguaDeSerpiente1Partida", "Lengua de serpiente (1/partida)"),
  maestro: D("enlaoscuridad.Datos._.MaestroRepiteLos1ConEspecialidad", "Maestro (repite los 1 con especialidad)"),
  suertudo: D("enlaoscuridad.Datos._.MalditoSuertudoRepetirTirada1Partida", "¡Maldito suertudo! (repetir tirada 1/partida)"),
  maquinaMatar: D("enlaoscuridad.Datos._.MaquinaDeMatarManosDesnudas2", "Máquina de matar (manos desnudas: 2 heridas)"),
  moralAcero: D("enlaoscuridad.Datos._.MoralDeAcero1EstresEliminado", "Moral de acero (+1 estrés eliminado al relajarse)"),
  tactico: D("enlaoscuridad.Datos._.TacticoAliadosRepitenLos1Al", "Táctico (aliados repiten los 1 al seguir tu orden)"),
  veterano: D("enlaoscuridad.Datos._.Veterano1NivelDeEstresRecibido", "Veterano (-1 nivel de estrés recibido)"),
  // mejoras
  armaduraDermica: D("enlaoscuridad.Datos._.ArmaduraDermica1HeridaSoportable", "Armadura dérmica (+1 herida soportable)"),
  interfazCombate: D("enlaoscuridad.Datos._.InterfazDeCombate1ATiradas", "Interfaz de combate (+1 a tiradas de ataque)"),
  neurostim: D("enlaoscuridad.Datos._.NeurostimNuncaSorprendido", "Neurostim (nunca sorprendido)")
};

/** Resultados de una tirada simple (pág. 28). */
EO.resultadoSimple = {
  exito: { label: "EO.Resultado.exito", texto: "EO.Resultado.exitoTexto" },
  fallo: { label: "EO.Resultado.complicacion", texto: "EO.Resultado.complicacionTexto" }
};

/** Resultados de una acción en combate (pág. 30). */
EO.resultadoCombate = {
  alto: { label: "EO.Resultado.excepcional", texto: "EO.Resultado.excepcionalTexto" },
  medio: { label: "EO.Resultado.parcial", texto: "EO.Resultado.parcialTexto" },
  bajo: { label: "EO.Resultado.consecuencia", texto: "EO.Resultado.consecuenciaTexto" }
};

/** Consecuencias posibles en combate (pág. 30). */
EO.consecuencias = {
  herida: { label: "EO.Consecuencia.herida", texto: "EO.Consecuencia.heridaTexto" },
  balaPerdida: { label: "EO.Consecuencia.balaPerdida", texto: "EO.Consecuencia.balaPerdidaTexto" },
  ignoraProtecciones: { label: "EO.Consecuencia.ignora", texto: "EO.Consecuencia.ignoraTexto" },
  malaPostura: { label: "EO.Consecuencia.malaPostura", texto: "EO.Consecuencia.malaPosturaTexto" },
  estres: { label: "EO.Consecuencia.estres", texto: "EO.Consecuencia.estresTexto" }
};

/** Apéndice 1: consecuencias en combate espacial (pág. 80). */
EO.consecuenciasNave = {
  sinComunicaciones: D("enlaoscuridad.Datos._.SinComunicaciones", "Sin comunicaciones."),
  propulsion: D("enlaoscuridad.Datos._.SistemaDePropulsionFueraDeServicio", "Sistema de propulsión fuera de servicio."),
  supervivencia: D("enlaoscuridad.Datos._.SistemasDeSupervivenciaDanados", "Sistemas de supervivencia dañados."),
  armamento: D("enlaoscuridad.Datos._.ArmamentoNoOperativo", "Armamento no operativo."),
  tripulantesHeridos: D("enlaoscuridad.Datos._.LosTripulantesSufren2Heridas", "Los tripulantes sufren 2 heridas."),
  datosPirateados: D("enlaoscuridad.Datos._.DatosDeLaNavePirateados", "Datos de la nave pirateados."),
  abordada: D("enlaoscuridad.Datos._.LaNaveEsAbordada", "La nave es abordada."),
  huye: D("enlaoscuridad.Datos._.LaNaveEnemigaHuye", "La nave enemiga huye.")
};

/** IAR de a bordo: de +1 (nave de transporte) a +3 (fragata del Cuerpo Diplomático). */
EO.iar = { 1: D("enlaoscuridad.Datos._.N1NaveDeTransporte", "+1 (nave de transporte)"), 2: "+2", 3: D("enlaoscuridad.Datos._.N3FragataDelCuerpoDiplomatico", "+3 (fragata del Cuerpo Diplomático)") };

/** Apéndice 2: categorías de vehículo según las heridas que puede encajar (pág. 83). */
EO.categoriaVehiculo = {
  1: D("enlaoscuridad.Datos._.N1HeridaVehiculosCiviles", "1 herida: vehículos civiles"),
  2: D("enlaoscuridad.Datos._.N2HeridasVehiculosCivilesPesados", "2 heridas: vehículos civiles pesados"),
  3: D("enlaoscuridad.Datos._.N3HeridasVehiculosDeReconocimiento", "3 heridas: vehículos de reconocimiento"),
  4: D("enlaoscuridad.Datos._.N4HeridasVehiculosDeAsalto", "4 heridas: vehículos de asalto"),
  5: D("enlaoscuridad.Datos._.N5HeridasFortalezaMovil", "5 heridas: fortaleza móvil")
};
EO.puntosEquipoVehiculo = 5;
EO.mejoraVehiculoMax = 2;
EO.averiasVehiculo = {
  propulsion: D("enlaoscuridad.Datos._.SistemaDePropulsionFueraDeServicio", "Sistema de propulsión fuera de servicio."),
  supervivencia: D("enlaoscuridad.Datos._.SistemasDeSupervivenciaDanados", "Sistemas de supervivencia dañados."),
  armamento: D("enlaoscuridad.Datos._.ArmamentoNoOperativo", "Armamento no operativo.")
};

/** Daño de referencia de las armas (pág. 23). */
EO.danoReferencia = [
  { heridas: 1, texto: D("enlaoscuridad.Datos._.LosAtaquesConLasManosDesnudas", "Los ataques con las manos desnudas infligen 1 herida.") },
  { heridas: 2, texto: D("enlaoscuridad.Datos._.PistolasCuchillosEtcInfligen2Heridas", "Pistolas, cuchillos, etc. infligen 2 heridas.") },
  { heridas: 3, texto: D("enlaoscuridad.Datos._.FusilesDeAsaltoGranadasEtcInfligen", "Fusiles de asalto, granadas, etc. infligen 3 heridas.") },
  { heridas: 4, texto: D("enlaoscuridad.Datos._.LasArmasAntivehiculosYLosExplosivos", "Las armas antivehículos y los explosivos infligen 4 heridas.") }
];

/** Tiradas especiales. */
EO.tiposTirada = {
  simple: "EO.Tirada.simple",
  combate: "EO.Tirada.combate"
};

/** Rutas de iconos. */
EO.icon = (key, kind = "items") => `${ICONS}/${kind}/${key}.svg`;

/** Imagen por defecto de cada tipo de documento. */
EO.defaultImg = {
  Actor: { personaje: "personaje", pnj: "pnj", vehiculo: "vehiculo", nave: "nave" },
  Item: {
    origen: "origen", formacion: "formacion", talento: "talento", especialidad: "especialidad",
    funda: "funda", mejora: "mejora", arma: "arma", proteccion: "arma-proteccion", equipo: "equipo",
    poder: "poder", armaVehiculo: "arma-vehiculo"
  }
};

registraDatos({ EO });
