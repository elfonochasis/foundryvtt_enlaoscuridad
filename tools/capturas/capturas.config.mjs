// Qué capturas hace tools/capturas/capturar.mjs para el README.
export default {
  carpeta: "docs/img",
  formato: "png",
  async capturas({ crear, pintar, leerCarpeta }) {
    const todos = leerCarpeta("src/packs");
    const buscar = (tipo, nombre) => todos.find(d => d.type === tipo && d.name === nombre) ?? (() => { throw new Error(`no encuentro ${tipo} ${nombre}`); })();
    const con = (d, s) => ({ ...d, system: { ...d.system, ...s } });
    const ximena = await crear("Actor", {
      name: "Ximena Kowalczyk-Obermaier", type: "personaje",
      system: {
        origen: "Familia de colonos independentistas", formacion: "División de Seguros en Espacio Profundo",
        atributos: { determinacion: { value: 1 }, memoria: { value: 0 }, tecnologia: { value: 2 }, violencia: { value: 1 } },
        heridas: { value: 1, temporales: 1 }, estres: { value: 2 }
      },
      items: [
        con(buscar("funda", "Funda de combate (versión deportiva)"), { equipada: true }), buscar("funda", "Funda de exploración"), buscar("funda", "Cuerpo de origen"),
        buscar("mejora", "Resistencia NBQ"), buscar("mejora", "Sentidos mejorados"),
        { name: "Mecánico", type: "especialidad", system: {} }, { name: "Enfermero", type: "especialidad", system: { medica: true } },
        buscar("talento", "Vida en gravedad cero"), buscar("talento", "¡Maldito suertudo!")
      ]
    });
    return [{ nombre: "hoja-personaje", html: await pintar(ximena) }];
  }
};
