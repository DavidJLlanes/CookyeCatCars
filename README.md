# CookyeCat Cars

Diseñador de coches 3D en el navegador. Partes de una de las ocho bases (compacto, berlina, familiar, coupé, deportivo, monovolumen, SUV o pickup) y la deformas moviendo puntos de control; la malla se modifica de forma suave y, si quieres, simétrica.

## Uso

- **Estilo** (carpeta Coche): cómic con contorno negro y tonos planos (por defecto), juguete de vinilo, low-poly facetado o realista. Cambia proporciones, colores, faros (ojos de gato) y pilotos (huellas) de todas las bases.
- Haz clic en un **punto azul** y arrastra sus flechas para deformar esa zona. Hay 49 puntos: morro, capó y su borde, paragolpes y faldones, parabrisas, pilares A y C, techo delantero, central, trasero y lateral, luneta, maletero, aletas, pasos de rueda, esquinas, puertas, cintura, taloneras y bajos.
- Con **Simetría** activada, el punto gemelo del otro lado (naranja claro) se mueve en espejo, y los puntos centrales solo se mueven en el plano central.
- **Radio de influencia**: cuánta superficie arrastra cada punto. **Proporciones**: estira el coche entero.
- **Añadir piezas**: elige una pieza del catálogo y pulsa *Añadir al coche*. Las piezas se pegan a la carrocería y la siguen cuando la deformas o cambias de base.
- Cada pieza ocupa una **ranura**: al poner una se quita la anterior del mismo tipo y lo que trae la base de serie (unos faros nuevos sustituyen a los de serie, un escape al escape de serie, un faldón trasero al difusor…). Al quitarla vuelve lo de serie.
- Catálogo: **Faros** 3D (doble proyector, redondos clásicos, LED finos, cuatro ópticas), **Pilotos** 3D (LED ahumados, doble aro, verticales), **Paragolpes** delanteros y traseros que sustituyen al de serie (deportivo, racing, clásico cromado, todoterreno y liso; se ajustan a la forma de cada base), **Escapes** (central de 1, 2 o 3 salidas, doble simétrico, ovalado con embellecedor, cuádruple, rectangular integrado, titanio, único a un lado, laterales), **Faldones** delanteros y traseros (normal y racing con aletas) que siguen la forma del morro y la zaga de cada base, **Aerodinámica** (alerones GT, doble plano, cuello de cisne, labio, de techo, splitter, difusor, canards, faldones laterales), **Carrocería** (tomas de capó y de techo, ensanches, branquias, salidas de aleta, rejillas, persiana de luneta), **Techo**, **Luces** (barra LED, auxiliares, neón cian o magenta) y **Exterior** (estribos, defensa, gancho, snorkel, rueda de repuesto, barra antivuelco). Los alerones se colocan solos sobre el maletero o, en las bases con portón, al final del techo.
- Con una pieza seleccionada: **W** mover, **E** girar, **R** escalar, **Supr** eliminar. Las piezas laterales tienen una gemela que se ajusta en espejo.
- **Pintura**: paleta de colores, siete tipos de pintura (brillo, metalizado, perlado, candy, satinado, mate, cromado) y techo bicolor.
- **Detalles**: estilo de faros y de pilotos para cualquier base, tintado de lunas, molduras, color de faros, seis diseños de llanta y color de llantas y pinzas.
- **Escena**: cinco entornos (sala de exposición con suelo espejo, estudio claro, neón, atardecer y nublado) y rejilla de medida opcional.
- Las lunas (parabrisas, ventanillas con marco y pilar B, y luneta) se dibujan a partir de la forma del habitáculo, con contornos limpios.
- Cada base trae su propio estilo de faros (afilado, matricial, redondeado o robusto) y de pilotos (barra fina con tira de luz, bumerán o vertical), además de parrilla con el emblema, toma de aire, difusor, retrovisores, manillas y doble escape. Faros, pilotos, parrilla y tomas tienen relieve propio. Van pegados a la carrocería y la siguen al deformarla.
- El diseño se autoguarda en el navegador. En **Guardar y compartir**:
  - **Mis diseños**: guarda varios diseños con nombre y vuelve a abrirlos.
  - **Copiar enlace para compartir**: el diseño va comprimido dentro del enlace, sin servidor.
  - **Exportar / Importar diseño (.json)**.
  - **Exportar modelo 3D**: `.glb` (Blender y otros programas) y `.stl` (impresión 3D).
- En **Imagen y render**:
  - **Captura rápida**: PNG a doble resolución del visor.
  - **Render final**: path tracing con calidad (muestras) y resolución a elegir, con barra de progreso y descarga en PNG.
- **Vinilos**: franjas racing y laterales, dorsal con número, texto, llamas, bandera a cuadros, rayo, estrella, logo CookyeCat o una imagen propia. Se proyectan solo sobre la pintura y siguen la deformación. Al seleccionar uno se ajustan colores, texto, tamaño, giro, opacidad y si va en los dos lados, o se recoloca con un clic.
- **Pincel de escultura** (tecla **B**): arrastra sobre la carrocería para tirar, empujar, suavizar o aplanar, con simetría. **[** y **]** cambian el tamaño.
- **Deshacer / Rehacer**: **Ctrl+Z** y **Ctrl+Y** (o Ctrl+Mayús+Z).
- **Vistas**: teclas **1** a **6** (3/4, frontal, lateral, trasera, 3/4 trasera y cenital).
- **Esc** deselecciona.
- **Barra de herramientas** (arriba): deshacer, rehacer, mostrar puntos, pincel, cambiar vista, captura y ayuda.
- **Ayuda**: la primera visita muestra un tutorial de 6 pasos; el botón **?** lo reabre junto con la tabla de atajos.
- **Móvil y tableta**: el panel se abre como hoja inferior con el botón **☰**; puntos y gizmos son más grandes al tocar, y la calidad gráfica se ajusta al dispositivo.

## Desarrollo

```bash
npm install
npm run dev      # servidor local
npm run build    # genera dist/
```

## Estructura

```
src/
  main.js                arranque
  core/                  App (une los módulos), Viewport (escena y bucle), EventBus, Look (aspecto del estilo),
                         environments.js (entornos de luz), studio.js (estudio reflejado y suelo),
                         device.js (táctil y pantalla compacta)
  model/
    bases/               una base por archivo + index.js (formato documentado ahí)
    bodyGenerator.js     genera la malla simétrica de una base y su marco de medidas
    controlPoints.js     lista declarativa de los puntos de deformación
    style.js             estilos visuales (cómic, juguete, low-poly, realista): proporciones, colores y aspecto
    curves.js            interpolación de perfiles
    wheels.js            neumático y diseños de llanta (RIM_STYLES)
    materials.js         materiales compartidos y acabados de las piezas
    paints.js            tipos de pintura, paleta, lunas, molduras y faros
    details/             lunas (glass.js), faros, pilotos, parrilla, toma y difusor
    BodyDetails.js       pega esos detalles a la carrocería y los mueve con la deformación
    CarModel.js          coche montado: carrocería, ruedas, accesorios y anclajes
  editor/
    Deformer.js          deformación por puntos de control
    ControlPoints.js     esferas de control
    Selection.js         selección y gizmo únicos (proveedores registrables)
    SculptBrush.js       pincel de escultura (herramientas en TOOLS)
    History.js           deshacer y rehacer
  parts/
    catalog.js           catálogo (formato de pieza documentado ahí)
    definitions/         piezas por categoría: faros (faros y pilotos 3D), paragolpes, escapes, aero,
                         faldones, carrocería, techo, luces, tuning
    shapes.js            ayudas geométricas para piezas
    PartsManager.js      piezas colocadas, anclaje, simetría y guardado
  decals/
    catalog.js           catálogo de vinilos (formato documentado ahí)
    textures.js          dibujos de los vinilos (canvas)
    DecalManager.js      proyección, anclaje, simetría y guardado
  ui/                    panel (lil-gui), Toolbar (barra superior), Tutorial (tutorial y atajos),
                         avisos y ventana del render
  io/
    designStore.js       formato JSON del diseño y autoguardado
    library.js           Mis diseños (guardados con nombre)
    share.js             enlace para compartir (diseño comprimido en la URL)
    modelExport.js       exportar GLB y STL
    files.js             descargar y abrir archivos
  render/
    capture.js           captura rápida
    FinalRender.js       render final con path tracing
    helpers.js           oculta las ayudas del editor al capturar
  styles/
```

Cómo ampliar sin tocar el resto:

- **Nueva base**: un archivo en `src/model/bases/` e importarlo en `index.js`.
- **Nuevo estilo visual** (proporciones, ruedas, redondez, colores, luces y aspecto): una entrada en `STYLES` de `src/model/style.js`; aparece sola en el selector. Los efectos de aspecto (tonos planos, contorno, facetado) están en `src/core/Look.js`.
- **Nueva pieza**: un objeto en cualquier archivo de `src/parts/definitions/` (aparece sola en el panel). Con `ranura` decide a qué sustituye.
- **Nuevo faro o piloto 3D**: una entrada `lampPart(...)` en `src/parts/definitions/faros.js`.
- **Nuevo paragolpes**: una entrada `bumper(...)` en `src/parts/definitions/paragolpes.js` (perfil, altura y extras).
- **Nuevo escape**: una entrada `exhaust(...)` en `src/parts/definitions/escapes.js` con la lista de salidas.
- **Nuevo punto de deformación**: una entrada al final de `src/model/controlPoints.js` (al final, para que los diseños guardados sigan valiendo).
- **Nueva llanta**: una entrada en `RIM_STYLES` de `src/model/wheels.js`.
- **Nuevo acabado de pieza**: una entrada en `acabados` de `src/model/materials.js`.
- **Nuevo tipo de pintura, color, tintado, moldura o faro**: una entrada en `src/model/paints.js`.
- **Nuevo entorno de luz**: una entrada en `src/core/environments.js` (el estudio que se refleja lo dibuja `studio.js`).
- **Frontal o zaga distintos en una base**: campos `frontal` y `trasera` de la base (valores por defecto en `FRONTAL` y `TRASERA` de `bodyGenerator.js`).
- **Nuevo estilo de faro o piloto**: una entrada en `HEADLIGHTS` o `TAILLIGHTS` de `src/model/details/lamps.js`; cada base lo elige con `frontal.faros` y `trasera.pilotos`.
- **Nuevo detalle de carrocería** (faro, piloto, rejilla…): una función en `DETAILS` de `src/model/details/index.js` y su dibujo en `details/textures.js`.
- **Nueva herramienta del editor**: registrar un proveedor en `Selection` y escuchar los eventos de `EventBus`.
- **Nuevo vinilo**: una entrada en `src/decals/catalog.js` (y su dibujo en `textures.js` si es nuevo).
- **Nuevo formato de exportación**: un módulo en `src/io/` y un botón en `buildDesign` de `src/ui/Panel.js`.

Nota: `three-gpu-pathtracer` está fijado en la 0.0.28, la última versión con el path tracer para WebGL (las siguientes solo funcionan con WebGPU).

## Despliegue en el VPS (Ubuntu)

La primera vez, en el VPS (necesita Node 20.19 o superior):

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs git rsync
git clone https://github.com/DavidJLlanes/CookyeCatCars.git ~/cookyecatcars
```

Para publicar (y cada vez que haya cambios):

```bash
DESTINO=/var/www/tu-sitio/cars   # carpeta que sirve tu servidor web
cd ~/cookyecatcars && git pull && npm ci && npm run build \
  && sudo mkdir -p $DESTINO \
  && sudo rsync -a --delete dist/ $DESTINO/ \
  && sudo chown -R www-data:www-data $DESTINO
```

La app usa rutas relativas, así que funciona servida desde cualquier subcarpeta (por ejemplo `https://tu-dominio/cars/`) sin configuración extra en el servidor web.

## Plan

1. ✅ Prototipo de edición: bases, puntos de control, deformación suave y simetría.
2. ✅ Piezas añadibles: alerones, faldones, difusor, splitter, tomas de aire, ensanches, techo, luces y llantas.
3. ✅ Ocho bases (compacto, berlina, familiar, coupé, deportivo, monovolumen, SUV y pickup), pinturas, colores, detalles y entornos.
4. ✅ Guardar, compartir y render final: Mis diseños, enlace para compartir, JSON, GLB, STL, captura y path tracing.
5. ✅ Edición avanzada: pincel de escultura con simetría, deshacer/rehacer y vistas de cámara.
6. ✅ Vinilos y decoración: catálogo de vinilos, imagen propia y ajustes por vinilo.
7. ✅ Móvil y usabilidad: panel como hoja inferior, barra de herramientas, controles táctiles, tutorial y atajos.
8. ✅ Bases rediseñadas: proporciones nuevas, frontal y zaga con faros, pilotos y parrilla, ruedas más grandes y sala de exposición con suelo espejo.
9. ⏳ Pendiente: galería online en el VPS.

## Editor modular low-poly (página principal)

`index.html` carga el editor modular (`src/modular/`). El editor anterior sigue
disponible en `clasico.html` (`src/main.js`).

- `bases/`: cada base son unas pocas medidas (anillos de carrocería y cabina,
  ruedas) y `generator.js` las convierte en bloques con ventanas, luces,
  aletas, paragolpes y bajos. Nueve bases, incluido el todoterreno.
  Nueva base: copia la más parecida en `bases/index.js` y cambia las medidas.
- `parts/`: catálogo por ranuras (`index.js` → `SLOTS`). Cada ranura admite
  una pieza; la nueva sustituye a la anterior y, si la ranura tiene
  `reemplaza`, oculta el bloque de serie (paragolpes). Las piezas se
  construyen sobre los vértices actuales (`util.js → shape`), así que siguen
  la deformación. Nueva pieza: una variante más en su ranura.
  Ranuras: paragolpes delantero y trasero, escape, alerón, techo, capó,
  laterales, faldillas, vinilos, luces extra, caja de carga (solo pickup,
  con `disponible`), accesorio trasero, snorkel, rueda de repuesto,
  retrovisores, antena, parrilla, faros, aletines, tomas laterales,
  deflectores, parasol, ganchos, neón y el grupo Fantasía (adornos de
  techo, morro y cola, alas y bujes; `parts/fantasia.js`). En el panel salen agrupadas según
  `GROUPS` (parts/index.js).
- Detalles de serie (`generator.js`): juntas de puertas, tiradores,
  intermitentes, antiniebla, tomas y catadióptricos, colocados según las
  ventanas de cada base.
- `wheels.js`: llantas y neumáticos (`LLANTAS`, `NEUMATICOS`).
- `materials.js`: materiales, acabados y lunas.
- `editor/`: puntos arrastrables con simetría y límites (`Handles.js`,
  qué puntos se muestran lo decide `editables` en cada bloque) e historial.
- `io/`: autoguardado, Mis diseños, enlace, JSON, GLB, STL y capturas.
- `ui/`: panel, barra de herramientas, ayuda y tutorial.
