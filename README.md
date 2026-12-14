# CookyeCat Cars

Diseñador de coches 3D en el navegador. Partes de una base (berlina, deportivo o SUV) y la deformas moviendo puntos de control; la malla se modifica de forma suave y, si quieres, simétrica.

## Uso

- Haz clic en un **punto azul** y arrastra sus flechas para deformar esa zona.
- Con **Simetría** activada, el punto gemelo del otro lado (naranja claro) se mueve en espejo, y los puntos centrales solo se mueven en el plano central.
- **Radio de influencia**: cuánta superficie arrastra cada punto. **Proporciones**: estira el coche entero.
- **Añadir piezas**: elige una pieza del catálogo y pulsa *Añadir al coche*. Las piezas se pegan a la carrocería y la siguen cuando la deformas o cambias de base.
- Con una pieza seleccionada: **W** mover, **E** girar, **R** escalar, **Supr** eliminar. Las piezas laterales tienen una gemela que se ajusta en espejo.
- **Pintura**: paleta de colores, siete tipos de pintura (brillo, metalizado, perlado, candy, satinado, mate, cromado) y techo bicolor.
- **Detalles**: tintado de lunas, molduras, color de faros, cinco diseños de llanta y color de llantas y pinzas.
- **Escena**: cuatro entornos de luz.
- El diseño se guarda solo en el navegador. **Captura PNG** descarga una imagen a doble resolución.
- **Esc** deselecciona.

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
  core/                  App (une los módulos), Viewport (escena y bucle), EventBus,
                         environments.js (entornos de luz)
  model/
    bases/               una base por archivo + index.js (formato documentado ahí)
    bodyGenerator.js     genera la malla simétrica de una base y su marco de medidas
    curves.js            interpolación de perfiles
    wheels.js            neumático y diseños de llanta (RIM_STYLES)
    materials.js         materiales compartidos y acabados de las piezas
    paints.js            tipos de pintura, paleta, lunas, molduras y faros
    CarModel.js          coche montado: carrocería, ruedas, accesorios y anclajes
  editor/
    Deformer.js          deformación por puntos de control
    ControlPoints.js     esferas de control
    Selection.js         selección y gizmo únicos (proveedores registrables)
  parts/
    catalog.js           catálogo (formato de pieza documentado ahí)
    definitions/         piezas por categoría: aero, carrocería, techo, luces
    shapes.js            ayudas geométricas para piezas
    PartsManager.js      piezas colocadas, anclaje, simetría y guardado
  ui/                    panel (lil-gui) y recuadro de ayuda
  io/designStore.js      formato JSON del diseño y autoguardado
  render/capture.js      capturas (aquí irá el render final)
  styles/
```

Cómo ampliar sin tocar el resto:

- **Nueva base**: un archivo en `src/model/bases/` e importarlo en `index.js`.
- **Nueva pieza**: un objeto en cualquier archivo de `src/parts/definitions/` (aparece sola en el panel).
- **Nueva llanta**: una entrada en `RIM_STYLES` de `src/model/wheels.js`.
- **Nuevo acabado de pieza**: una entrada en `acabados` de `src/model/materials.js`.
- **Nuevo tipo de pintura, color, tintado, moldura o faro**: una entrada en `src/model/paints.js`.
- **Nuevo entorno de luz**: una entrada en `src/core/environments.js`.
- **Nueva herramienta del editor**: registrar un proveedor en `Selection` y escuchar los eventos de `EventBus`.
- **Exportar o compartir diseños** (paso 4): usar `serialize`/`deserialize` de `src/io/designStore.js`.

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
4. Guardar, compartir y render final (PNG en alta resolución, con opción de path tracing).
