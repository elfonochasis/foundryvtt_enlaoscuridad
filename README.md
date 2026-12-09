# EN LA OSCURIDAD — sistema para Foundry VTT

Sistema para jugar a **EN LA OSCURIDAD** (Kobayashi · The Hills Press) en Foundry VTT **v14** (compatible con **v13**).
Ciencia ficción transhumanista: fundas corporales, portales de origen extraterrestre y vestigios alienígenas.
**2D6 + atributo ≥ 7**. Solo tiran los jugadores.

## Instalación

En Foundry: *Sistemas de juego → Instalar sistema* y pega la URL del manifiesto:

```
https://github.com/elfonochasis/foundryvtt_enlaoscuridad/releases/latest/download/system.json
```

Cada commit en `main` publica automáticamente una release nueva (`v1.0.<n>`) con el manifiesto y el zip.

## Contenido

| Compendio | Contenido |
|---|---|
| Orígenes | Los 12 orígenes con su talento |
| Formaciones | Las 13 formaciones, con especialidades fijas y ejemplos |
| Talentos | Talentos de origen y los 13 talentos de experiencia |
| Fundas | Cuerpo de origen, las fundas del manual, versión deportiva y funda a medida |
| Mejoras de funda | Mejoras de combate, físicas y neurológicas |
| Equipamiento y armas | Equipo del manual, armas por daño, protecciones y objetos de *Centinela* |
| Poderes psiónicos | Piroquinesis, Telepatía, Telequinesis |
| Armamento de vehículos | Ametralladoras pesadas, arma cuerpo a cuerpo, guerra electrónica, misiles |
| Bestiario y vehículos | Los 11 antagonistas, PNJ de *Centinela*, vehículos de ejemplo y naves |
| Tablas aleatorias | Cambio mayor/menor, orígenes, formaciones, nombres, naves, corporaciones y armas, funda 1D6 de *Centinela* |
| Manual | Reglas y universo completos, referencia rápida y hoja de campaña |
| Aventura: Centinela | La aventura introductoria con sus planos |
| Escenas de Centinela | *Aurora abrupta* y estación Lakshmi |

## Hojas

- **Personaje**: atributos clicables, CUERPO automático según la funda equipada (y *Cambiacuerpos*), protección, heridas (clic = herida, clic derecho = temporal, casilla ✕ = herida mortal), estrés con aviso de *agotado*, especialidades, talentos, equipo, experiencia (3 PE → avance, máximo tres veces cada opción), psiónica, contactos y notas.
- **PNJ**: protección, armamento, heridas y estrés con avisos de *cede* (2 heridas) y *quebrado* (5 estrés).
- **Vehículo** (Apéndice 2): categoría 1-5 heridas, blindaje, 5 puntos de equipamiento (+2 de mejoras) con usos por arma, averías, piloto arrastrando un actor.
- **Nave** (Apéndice 1): IAR +1 a +3 y consecuencias del combate espacial.

Todas las hojas tienen scroll vertical.

## Ayudas para jugadores

- Diálogo de tirada con especialidad (+2), arma, modificador, *Interfaz de combate* (+1 en ataques) y **definición de desafíos** (lo que buscas / lo que arriesgas), que se muestran en el chat.
- Resultados con el texto del manual: simple (7+/6-) o combate (10+/7-9/6-).
- Botones en el chat para **volver a tirar los 1** (*Curiosidad científica*, *Maestro*, *Táctico*) y **¡Maldito suertudo!** (una vez por partida).
- Tirada de estrés, relajarse (una por día, con *Moral de acero*), psiónica (heridas y bloqueo de 24 h automáticos), curación con botiquín (todas las heridas con formación médica, 2 sin ella).
- Arrastrar un **origen** añade su talento; una **formación** pide sus especialidades con los ejemplos del manual; una **funda** se equipa con sus mejoras.
- Comandos de chat: `/eo cuerpo`, `/eo memoria`, `/eo estres`, `/eo relax`, `/eo panel`. Macro: `game.enlaoscuridad.tirar("violencia")`.

## Ayudas para el Director

- **Panel del Director** (icono del ojo en los controles de token o en el directorio de actores): estado de los PJ y PNJ de la escena, pedir tiradas por chat, fin del combate, nuevo día, fin de partida con reparto de PE, tablas y PNJ rápido.
- **Ataques de PNJ sin dados**: marca a los PJ como objetivo y pulsa el ataque del arma del PNJ; los jugadores reaccionan desde el chat y aplicas la consecuencia (herida, estrés, mala postura, bala perdida) con un clic, con la protección restada automáticamente.
- Aplicar heridas de un arma a los objetivos (con opción de ignorar protecciones), estrés de 1 a 3 niveles (*Veterano* resta 1).
- Iniciativa sin tirada: los PNJ primero (el Director describe) y después los PJ.
- Estados automáticos en los tokens: agotado, mala postura, cede, muerto/destruido.

## Desarrollo

```bash
npm install
npm run check        # plantillas, JSON, módulos, iconos y recursos
npm run build:packs  # src/packs (JSON) → packs (LevelDB)
```

Para trabajar en local, enlaza la carpeta del repositorio en `Data/systems/enlaoscuridad` y ejecuta `npm run build:packs`.

Consulta [CREDITS.md](CREDITS.md) para los créditos del juego, los iconos (game-icons.net, CC BY 3.0) y las tipografías (OFL).
