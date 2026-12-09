import { EO } from "../config.mjs";

const F = foundry.data.fields;

const int = (initial = 0, opts = {}) => new F.NumberField({ required: true, nullable: false, integer: true, initial, min: 0, ...opts });
const html = () => new F.HTMLField({ required: false, blank: true, initial: "" });
const bool = (initial = false) => new F.BooleanField({ initial });

/** Contador de heridas: heridas normales + temporales (pág. 31). */
const heridasField = (max = EO.heridasMax) => new F.SchemaField({
  value: int(0),
  temporales: int(0),
  max: int(max, { min: 1 })
});

const estresField = () => new F.SchemaField({
  value: int(0, { max: EO.estresMax }),
  max: int(EO.estresMax, { min: 1 })
});

/* -------------------------------------------- */

export class PersonajeData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    const atributo = () => new F.SchemaField({ value: int(0, { max: EO.atributoMax }) });
    return {
      atributos: new F.SchemaField(Object.fromEntries(Object.keys(EO.atributos).map(k => [k, atributo()]))),
      origen: new F.StringField({ initial: "" }),
      formacion: new F.StringField({ initial: "" }),
      credito: new F.StringField({ initial: "estandar", choices: () => EO.credito }),
      heridas: heridasField(),
      estres: estresField(),
      proteccion: new F.SchemaField({ base: int(0) }),
      pe: new F.SchemaField({ value: int(0), total: int(0) }),
      avances: new F.SchemaField({
        atributo: int(0, { max: EO.avanceMax }),
        especialidad: int(0, { max: EO.avanceMax }),
        talento: int(0, { max: EO.avanceMax })
      }),
      usos: new F.SchemaField({
        relajacion: bool(),          // una sola tirada por día
        psionicaBloqueada: bool(),   // 24 h tras un 6 o menos
        malaPostura: bool()          // penalización a la próxima tirada
      }),
      biografia: html(),
      contactos: html(),
      notas: html()
    };
  }

  prepareDerivedData() {
    const actor = this.parent;
    const items = actor.items;
    const has = clave => items.some(i => i.system.clave === clave && i.system.activo !== false);

    // Funda equipada y CUERPO efectivo (págs. 24-25 y talento Cambiacuerpos).
    const funda = items.find(i => i.type === "funda" && i.system.equipada);
    this.funda = funda ?? null;
    for (const [k, a] of Object.entries(this.atributos)) {
      a.base = a.value;
      a.total = a.value;
      a.key = k;
    }
    if (funda && !funda.system.esOrigen) {
      let cuerpo = funda.system.cuerpo;
      if (has("cambiacuerpos")) cuerpo = Math.min(cuerpo + 1, EO.atributoMax);
      this.atributos.cuerpo.total = cuerpo;
      this.atributos.cuerpo.deFunda = true;
    }

    // Estrés: con el quinto nivel no hay bonificador de atributo (pág. 29).
    this.agotado = this.estres.value >= EO.estresMax;
    for (const a of Object.values(this.atributos)) a.bono = this.agotado ? 0 : a.total;

    // Heridas soportables: 4 + Armadura dérmica + Hueso duro de roer.
    let max = EO.heridasMax;
    if (has("armaduraDermica")) max += 1;
    if (has("huesoDuro")) max += 1;
    this.heridas.max = max;
    this.heridas.total = this.heridas.value + this.heridas.temporales;
    this.muerto = this.heridas.total > max;

    // Protección: base + protecciones equipadas.
    const prot = items.filter(i => i.type === "proteccion" && i.system.equipada)
      .reduce((t, i) => t + (i.system.valor ?? 0), 0);
    this.protTotal = this.proteccion.base + prot;

    // Experiencia
    this.pe.listo = this.pe.value >= EO.peAvance;

    // Iniciativa: el Director describe a los PNJ y luego actúan los PJ (pág. 30).
    this.iniciativa = 1;
  }
}

/* -------------------------------------------- */

export class PnjData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      proteccion: int(0),
      armamento: new F.StringField({ initial: "" }),
      funda: new F.StringField({ initial: "" }),
      heridas: heridasField(),
      estres: estresField(),
      descripcion: html(),
      notas: html()
    };
  }

  prepareDerivedData() {
    this.heridas.total = this.heridas.value + this.heridas.temporales;
    this.muerto = this.heridas.total > this.heridas.max;
    this.cede = this.heridas.total >= EO.pnjCede;        // pág. 60
    this.quebrado = this.estres.value >= EO.estresMax;  // pág. 60
    this.protTotal = this.proteccion;
    this.iniciativa = 2;
  }
}

/* -------------------------------------------- */

export class VehiculoData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      categoria: int(3, { min: 1, max: 5 }),
      heridas: new F.SchemaField({ value: int(0), max: int(3, { min: 1, max: 5 }) }),
      proteccion: int(0, { max: 2 }),
      mejoras: int(0, { max: EO.mejoraVehiculoMax }),
      averias: new F.SchemaField(Object.fromEntries(Object.keys(EO.averiasVehiculo).map(k => [k, bool()]))),
      piloto: new F.StringField({ initial: "" }),
      descripcion: html()
    };
  }

  prepareDerivedData() {
    this.heridas.max = this.categoria;
    this.heridas.total = this.heridas.value;
    this.destruido = this.heridas.value > this.heridas.max;
    this.puntos = {
      max: EO.puntosEquipoVehiculo + this.mejoras,
      usados: this.parent.items.filter(i => i.type === "armaVehiculo").reduce((t, i) => t + (i.system.usos.max ?? 0), 0)
    };
    this.protTotal = this.proteccion;
    this.iniciativa = 1;
  }
}

/* -------------------------------------------- */

export class NaveData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      iar: int(1, { min: 1, max: 3 }),
      armada: bool(),
      clase: new F.StringField({ initial: "" }),
      consecuencias: new F.SchemaField(Object.fromEntries(
        ["sinComunicaciones", "propulsion", "supervivencia", "armamento", "datosPirateados", "abordada"].map(k => [k, bool()])
      )),
      tripulacion: html(),
      descripcion: html()
    };
  }

  prepareDerivedData() {
    this.protTotal = 0;
    this.iniciativa = 1;
  }
}
