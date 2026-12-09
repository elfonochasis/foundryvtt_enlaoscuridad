import { EO } from "../config.mjs";

const F = foundry.data.fields;
const int = (initial = 0, opts = {}) => new F.NumberField({ required: true, nullable: false, integer: true, initial, min: 0, ...opts });
const html = () => new F.HTMLField({ required: false, blank: true, initial: "" });
const str = (initial = "") => new F.StringField({ required: true, blank: true, initial });
const bool = (initial = false) => new F.BooleanField({ initial });
const coste = () => new F.StringField({ required: true, blank: true, initial: "", choices: () => EO.coste });
const strList = () => new F.ArrayField(new F.StringField({ blank: false }), { initial: [] });

class EOItemData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return { descripcion: html(), fuente: str("") };
  }
}

/** Origen (págs. 8-11): proporciona un talento. */
export class OrigenData extends EOItemData {
  static defineSchema() {
    return {
      ...super.defineSchema(),
      talento: new F.SchemaField({
        nombre: str(""),
        clave: str(""),
        descripcion: html()
      })
    };
  }
}

/** Formación (págs. 13-16): dota de dos especialidades. */
export class FormacionData extends EOItemData {
  static defineSchema() {
    return {
      ...super.defineSchema(),
      especialidades: strList(),          // especialidades fijas
      libres: int(0, { max: 2 }),         // especialidades apropiadas a elegir
      sugerencias: strList()              // ejemplos del manual
    };
  }
}

/** Talento (de origen o de experiencia). */
export class TalentoData extends EOItemData {
  static defineSchema() {
    return {
      ...super.defineSchema(),
      tipo: new F.StringField({ initial: "experiencia", choices: () => EO.tipoTalento }),
      clave: str(""),
      porPartida: bool(),   // utilizable una vez por partida
      usado: bool()
    };
  }
}

/** Especialidad: +2 a una tirada de atributo relacionada (pág. 13). */
export class EspecialidadData extends EOItemData {
  static defineSchema() {
    return {
      ...super.defineSchema(),
      medica: bool()   // formación médica para usar un botiquín (pág. 31)
    };
  }
}

/** Funda corporal (págs. 24-26). */
export class FundaData extends EOItemData {
  static defineSchema() {
    return {
      ...super.defineSchema(),
      cuerpo: int(0, { max: EO.atributoMax }),
      modelos: str(""),
      mejoras: strList(),
      coste: coste(),
      equipada: bool(),
      esOrigen: bool()
    };
  }
}

/** Mejora de funda (págs. 25-26). */
export class MejoraData extends EOItemData {
  static defineSchema() {
    return {
      ...super.defineSchema(),
      categoria: new F.StringField({ initial: "fisica", choices: () => EO.categoriaMejora }),
      clave: str(""),
      heridas: int(0),    // mejoras que infligen heridas (Garras, Anguila)
      fundaId: str("")
    };
  }

  prepareDerivedData() {
    const actor = this.parent?.actor;
    if (!actor || !this.fundaId) { this.activo = true; return; }
    const funda = actor.items.get(this.fundaId);
    this.activo = !funda || !!funda.system.equipada;
  }
}

/** Arma (pág. 23). */
export class ArmaData extends EOItemData {
  static defineSchema() {
    return {
      ...super.defineSchema(),
      heridas: int(2, { max: 5 }),
      temporales: bool(),   // heridas temporales (aturdidor, neuro-porras)
      soloFundaCombate: bool(),
      coste: coste()
    };
  }
}

/** Protección: se resta a las heridas recibidas (pág. 31). */
export class ProteccionData extends EOItemData {
  static defineSchema() {
    return {
      ...super.defineSchema(),
      valor: int(1, { max: 5 }),
      equipada: bool(true),
      coste: coste()
    };
  }
}

/** Equipo general (págs. 18-21). */
export class EquipoData extends EOItemData {
  static defineSchema() {
    return {
      ...super.defineSchema(),
      cantidad: int(1),
      coste: coste(),
      botiquin: bool(),      // permite curar (pág. 31)
      cura: int(0)           // heridas que cura un botiquín concreto (0 = regla general)
    };
  }
}

/** Poder psiónico (Apéndice 3). */
export class PoderData extends EOItemData {
  static defineSchema() {
    return {
      ...super.defineSchema(),
      heridasMin: int(0),
      heridasMax: int(0)
    };
  }
}

/** Armamento de vehículo (Apéndice 2). */
export class ArmaVehiculoData extends EOItemData {
  static defineSchema() {
    return {
      ...super.defineSchema(),
      usos: new F.SchemaField({ value: int(1), max: int(1, { max: 7 }) }),
      ilimitada: bool(),
      heridas: int(0, { max: 5 }),
      consecuencias: strList()
    };
  }
}
