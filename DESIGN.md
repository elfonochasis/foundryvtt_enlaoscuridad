# Diseño de En la oscuridad

- **Objeto y frase guía:** un expediente de reenfundado. A la izquierda, la columna negra de la funda (retrato, CUERPO de la funda, fundas y mejoras); a la derecha, el expediente de la pila cortical: identidad, atributos y estado. Referencias de estructura: la hoja del manual (pág. 89), *Altered Carbon* y *The Expanse* (las que cita el propio manual), y la pantalla de aumentos de *Deus Ex*. Solo se toma la estructura, nunca arte ni marcas.
- **Receta principal:** «Retrato y filete» adaptada a ciencia ficción, con un recurso prestado de «Formas propias»: la funda tiene su propia columna y su propia forma, el recuadro cian de CUERPO.
- **Paleta:** fondo `#08080c`; columna de la funda `#000`; superficie `#0e0e15`; texto `#dcd9e6`; texto tenue `#8d89a3` (5,9:1) y `#7a7690` (4,6:1); acento violeta `#8f7dff` (lo activo y el foco); cian `#5fd4e6` (todo lo que viene de la funda); peligro `#c8344c` (heridas); estrés `#5a4fb0` sobre blanco; ámbar `#e0a94a` para los avisos; éxito `#59d39a`.
- **Fuentes:** títulos y etiquetas en Saira Extra Condensed, en mayúsculas espaciadas (sustituye a la Homeplanet del manual); datos y texto en Lora (la del manual); Share Tech Mono solo para cifras pequeñas. Tamaños: nombre 32 px, cifras de atributo 42 px, etiquetas 12-13 px y texto 13-14 px; nada por debajo de 11 px.
- **Borde:** recto, sin radio. Filetes de 1 px con el título sobre la línea. Las celdas de atributos comparten borde. Corchetes de esquina de 1 px en el retrato, los cuadros de reglas, la experiencia y las tarjetas de tirada.
- **Luz:** ninguna dirección física; ni brillos ni halos. El único fondo fotográfico es el campo profundo de Webb, oscurecido, tras el retrato y las cabeceras compactas.
- **Forma de cada tipo de dato:** atributo = cifra grande en una celda compartida; CUERPO de la funda = recuadro cian; heridas = casillas rojas (rayadas en cian o negro si son temporales, ✕ discontinua la herida mortal); estrés = casillas violeta; protección = cifra en negativo; estado global (protección, heridas, estrés) = barra blanca en negativo, como la hoja del manual; listas = filas sin caja, separadas por filetes; total de tirada = cifra negra sobre blanco.
- **Piezas de arte:** `assets/ui/campo-profundo.webp` (1600 px, 24 KB; NASA, ESA, CSA, STScI), `assets/ui/portada.webp` (portada del manual, solo en la bienvenida) y los planos de *Centinela*. Sin imágenes generadas por IA.
- **Iconos:** game-icons.net (CC BY 3.0), en blanco sobre negro con degradado violeta para los objetos, y como máscara de color en la interfaz.
- **Prohibido en este sistema:** imágenes generadas por IA; ilustraciones interiores del manual de Shutterstock (licencia); brillos, halos y barras de color en un solo lado; etiquetas sobre el título; tarjetas redondeadas repetidas; más de una familia de iconos.
- **Decisiones descartadas:**
  - Terminal de la IAR, monocromo y monoespaciado: mucha atmósfera, pero las listas se leen peor.
  - Banco de reenfundado con silueta y medidores: el más temático, pero ocupa medio alto de la ventana para dos etiquetas.
  - UI Pack Sci-Fi de Kenney: su estilo brillante choca con el blanco y negro del manual.
