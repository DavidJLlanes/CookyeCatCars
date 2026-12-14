// Pasos del tutorial de bienvenida y atajos del editor modular.

export const TUTORIAL = {
  key: 'cookyecatcars:tutorialModular',
  steps: [
    { t: 'Bienvenido a CookyeCat Cars', d: 'Diseña tu coche de juguete: elige una base, dale forma, ponle piezas y píntalo.' },
    { t: 'Elige la base', d: 'En <b>Coche</b> tienes nueve bases: compacto, berlina, familiar, coupé, deportivo, monovolumen, SUV, pickup y todoterreno.' },
    { t: 'Dale forma con los puntos azules', d: 'Toca un punto azul y arrastra sus flechas. El otro lado se mueve en espejo y cada punto tiene un límite, así que la forma no se rompe.' },
    { t: 'Cambia piezas', d: 'En <b>Piezas</b>, cada hueco admite una pieza: paragolpes, alerón, escape, techo, luces, snorkel… La nueva sustituye a la anterior.' },
    { t: 'Pinta y guarda', d: 'Elige colores y acabado en <b>Pintura</b>. Todo se guarda solo; en <b>Guardar y compartir</b> tienes Mis diseños, enlace, imagen y exportar a 3D.' },
  ],
  shortcuts: [
    ['Ctrl+Z / Ctrl+Y', 'Deshacer / rehacer'],
    ['1 – 6', 'Vistas de cámara'],
    ['P', 'Mostrar u ocultar puntos'],
    ['R', 'Diseño al azar (mantiene la base)'],
    ['C', 'Conducir (WASD o flechas, Esc para salir)'],
    ['G', 'Garaje 3D con Mis diseños'],
    ['H', 'Historial con miniaturas'],
    ['B (mantener)', 'Comparar con la base de serie'],
    ['Tocar una pieza', 'Ajustarla (altura, posición, tamaño y color)'],
    ['Esc', 'Soltar el punto elegido'],
  ],
};
