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

## Despliegue

Cada push a `main` compila y copia `dist/` a `/var/www/djl.com.es/cars` en el VPS (crea la carpeta si no existe). Hay que añadir estos secretos en *Settings → Secrets and variables → Actions*:

| Secreto | Valor |
| --- | --- |
| `VPS_HOST` | IP o dominio del VPS |
| `VPS_USER` | usuario SSH con permiso de escritura en `/var/www/djl.com.es` |
| `VPS_SSH_KEY` | clave privada SSH (la pública, en `~/.ssh/authorized_keys` de ese usuario) |
| `VPS_PORT` | opcional, si SSH no usa el 22 |

La app usa rutas relativas, así que funciona servida desde `https://djl.com.es/cars/` sin configuración extra en el servidor web.

## Plan

1. ✅ Prototipo de edición: bases, puntos de control, deformación suave y simetría.
2. Piezas añadibles: alerones, faldones, llantas… ancladas a la carrocería.
3. Más bases, materiales y colores.
4. Guardar, compartir y render final (PNG en alta resolución, con opción de path tracing).
