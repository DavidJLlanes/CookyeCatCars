# CookyeCat Cars

Diseñador de coches 3D en el navegador. Partes de una base (berlina, deportivo o SUV) y la deformas moviendo puntos de control; la malla se modifica de forma suave y, si quieres, simétrica.

## Uso

- Haz clic en un **punto azul** y arrastra sus flechas para deformar esa zona.
- Con **Simetría** activada, el punto gemelo del otro lado (naranja claro) se mueve en espejo, y los puntos centrales solo se mueven en el plano central.
- **Radio de influencia**: cuánta superficie arrastra cada punto.
- **Proporciones**: estira el coche entero en largo, ancho y alto.
- **Esc** deselecciona.

## Desarrollo

```bash
npm install
npm run dev      # servidor local
npm run build    # genera dist/
```

## Estructura

- `src/bases.js`: las bases predefinidas, descritas como perfiles (ancho, bajos, techo, cintura, ruedas).
- `src/carGeometry.js`: genera la malla simétrica de cada base y la posición de los puntos de control y ruedas.
- `src/deformer.js`: deformación por puntos de control con caída gaussiana, simetría y escala global.
- `src/main.js`: escena Three.js, selección, gizmo de movimiento e interfaz.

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
2. Piezas añadibles: alerones, faldones, llantas… ancladas a la carrocería.
3. Más bases, materiales y colores.
4. Guardar, compartir y render final (PNG en alta resolución, con opción de path tracing).
