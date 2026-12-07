// Catálogo de plantillas incluidas: lo usa la Biblioteca (index.html), que también es el inicio de la app.
// Necesita propiedades.js (Props) cargado antes.
"use strict";
// Cada plantilla: su página, qué se guarda al elegir una variante (la propia plantilla lo lee al abrir) y sus vistas previas.
const v = (nombre, color, archivo, extra = {}) => ({ nombre, color, previa: `img/previas/${archivo}.webp`, ...extra });
const PLANTILLAS = [
  { id: "liquido", nombre: "Líquido", pagina: "liquido.html", predeterminada: "Rojo",
    desc: "Vidrio líquido sobre un haz de luz que late con el bajo. La carátula flota y el vidrio la deforma.",
    guardar: (x) => ({ "tema-liquido": x.nombre }),
    grupos: [{ titulo: "Color", items: [v("Rojo", "#ff2d3d", "liquido-rojo"), v("Hielo", "#3db8ff", "liquido-hielo"), v("Violeta", "#a855ff", "liquido-violeta"), v("Ácido", "#b6ff2d", "liquido-acido"), v("Oro", "#ffb02d", "liquido-oro")] }] },
  { id: "headspace", nombre: "Headspace", pagina: "headspace.html", predeterminada: "Y2K · Lima",
    desc: "Cabeza de plástico Y2K con el reproductor adentro, sobre visualizaciones líquidas de su color (lámpara de lava, agua, plasma) y una lista que sale del costado.",
    guardar: (x) => ({ "cuerpo-headspace": x.cuerpo, "color-headspace": x.color2 }),
    grupos: ["Y2K", "Gel"].map(c => ({ titulo: `Cuerpo ${c}`, items: [["Lima", "#9be22a"], ["Chicle", "#ff7ad9"], ["Cielo", "#6cc8ff"], ["Mandarina", "#ff9a2a"], ["Cromo", "#c9d3dc"]]
      .map(([n, col]) => v(`${c} · ${n}`, col, `headspace-${c.toLowerCase()}-${n.toLowerCase()}`, { cuerpo: c, color2: n })) })) },
  { id: "dosmil", nombre: "2000s", pagina: "dosmil.html", predeterminada: "Plata",
    desc: "Reproductor de metal con pantalla LCD, perilla de volumen y playlist, sobre visualizaciones de la época de Windows Media Player (túnel, rayos y onda) que se mueven con la música.",
    guardar: (x) => ({ "skin-2000s": x.nombre }),
    grupos: [{ titulo: "Skin", items: [v("Plata", "#c3c9d3", "dosmil-plata"), v("Grafito", "#4a4e58", "dosmil-grafito"), v("LCD verde", "#b4bba6", "dosmil-lcd-verde"), v("Azul", "#2b4fae", "dosmil-azul")] }] },
  { id: "ambiente", nombre: "Ambiente", pagina: "ambiente.html", predeterminada: "Carátula",
    desc: "La carátula manda: sus colores tiñen todo, en duotono y con su onda real.",
    guardar: (x) => ({ "tema-ambiente": x.nombre }),
    grupos: [{ titulo: "Colores", items: [v("Carátula", "#9aa4b8", "ambiente-caratula"), v("Noche", "#7896ff", "ambiente-noche"), v("Atardecer", "#ff8c5a", "ambiente-atardecer"), v("Bosque", "#8ce696", "ambiente-bosque"), v("Mono", "#ebebeb", "ambiente-mono")] }] },
  { id: "neoy2k", nombre: "Neo Y2K", pagina: "neoy2k.html", predeterminada: "Ácido",
    desc: "Portada de rap de 2016: la carátula al centro con un barrido de brillo y destellos, sobre su propia versión gigante y borrosa, con estelas, cromo y japonés vertical que laten con el bajo.",
    guardar: (x) => ({ "tema-neoy2k": x.nombre }),
    grupos: [{ titulo: "Color", items: [v("Ácido", "#8cff2a", "neoy2k-acido"), v("Chicle", "#ff5fd8", "neoy2k-chicle"), v("Hielo", "#7ff6ff", "neoy2k-hielo"), v("Fuego", "#ffd23a", "neoy2k-fuego")] }] },
  { id: "dreamcore", nombre: "Dreamcore", pagina: "dreamcore.html", predeterminada: "Damero",
    desc: "Un sueño grabado en VHS, en tres escenas (damero, backrooms y espacio con un serafín de un ojo): esferas de cromo y cosas que te miran, con la lista y el reproductor en ventanas de Windows 95. Con un Fondo propio, anima tu imagen con el mismo VHS.",
    guardar: (x) => ({ "escena-dreamcore": x.nombre }),
    grupos: [{ titulo: "Escena", items: [v("Damero", "#9be23a", "dreamcore-damero"), v("Backrooms", "#c9b458", "dreamcore-backrooms"), v("Espacio", "#5a3a8a", "dreamcore-espacio")] }] },
  { id: "anime", nombre: "Winamp", pagina: "libre.html?plantilla=anime", predeterminada: "Winamp",
    desc: "Un Winamp de los 2000 con los skins que tú elijas (anime, juegos…): ventana, ecualizador que baila y lista, sobre visualizaciones de la época. Los skins se importan abajo y quedan solo en tu PC.",
    guardar: () => ({}),
    grupos: [{ titulo: "Skins", items: [v("Winamp", "#5ef0ff", "anime-winamp")] }] },
  { id: "psicodelico", nombre: "Psicodélico", pagina: "libre.html?plantilla=psicodelico", predeterminada: "Violeta",
    desc: "Un ojo pixel art que te mira desde el centro de un caleidoscopio y de un túnel en espiral, y un fractal que se hunde sin fin. Cambian cada 25 s o con un clic en el fondo.",
    guardar: (x) => ({ "color-psicodelico": x.color }),
    grupos: [{ titulo: "Color", items: Propias.INCLUIDAS.psicodelico.colores.map(([n, c]) => v(n, c, `psicodelico-${n.toLowerCase()}`, { color: c })) }] },
  { id: "aero", nombre: "Frutiger Aero", pagina: "libre.html?plantilla=aero", predeterminada: "Colinas",
    desc: "La estética de Windows Vista y los 2000: colinas verdes bajo un cielo azul intenso, con burbujas que suben y un destello en cada bombo. Hay pompas de jabón que puedes reventar tocándolas, y la carátula va dentro de una burbuja de vidrio.",
    guardar: (x) => ({ "escena-aero": x.nombre }),
    grupos: [{ titulo: "Escena", items: Propias.INCLUIDAS.aero.escenas.map(([n, , c]) => v(n, c, `aero-${n.toLowerCase()}`)) }] },
  { id: "cromo", nombre: "Cromo líquido", pagina: "libre.html?plantilla=cromo", predeterminada: "Rosa",
    desc: "Metal derretido que fluye y se sacude con cada bombo, con reflejos de tu color. Botones, barras y lista de cromo pulido y el título en letras metálicas.",
    guardar: (x) => ({ "color-cromo": x.color }),
    grupos: [{ titulo: "Color", items: Propias.INCLUIDAS.cromo.colores.map(([n, c]) => v(n, c, `cromo-${n.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")}`, { color: c })) }] },
  { id: "ascii", nombre: "ASCII", pagina: "libre.html?plantilla=ascii", predeterminada: "Terminal · Verde",
    desc: "Una terminal con arte ASCII que late con la música. Tres temas: Terminal (lluvia, acuario, ciudad de noche, fuego, viaje espacial, radar y un oni que se come la pantalla), Psicodélico (caleidoscopio, espiral, pasillo de neón, lava y un ojo infinito) y Juegos (combate de monstruos, skate, pelea y un juego de ritmo, jugando solos). Cada tema se combina con el color que quieras, y puedes cambiar ambos en vivo. En el editor (Hacer mi versión) puedes sumar tu propia imagen o un video corto: la app lo convierte en ASCII (con sus colores si quieres) y queda solo en tu PC.",
    guardar: (x) => ({ "tema-ascii": x.tema, "color-ascii": x.color }),
    grupos: [["terminal", "Terminal"], ["psicodelico", "Psicodélico"], ["juegos", "Juegos"]].map(([t, tn]) => ({ titulo: `Tema ${tn}`,
      items: Propias.INCLUIDAS.ascii.colores.map(([n, c]) => v(`${tn} · ${n}`, c, `ascii-${t}-${n.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")}`, { tema: t, color: c })) })) },
  { id: "pixel", nombre: "Pixel", pagina: "pixel.html", predeterminada: "Sangre",
    desc: "8 bits: un paisaje en capas distinto por paleta (bosque, ciudad, rejilla vaporwave, lluvia Matrix, nieve, dunas) que se lanza con el bombo, con espectro en bloques y carátula pixelada.",
    guardar: (x) => ({ "paleta-pixel": x.nombre }),
    grupos: [{ titulo: "Paleta", items: [v("Sangre", "#e8452c", "pixel-sangre"), v("Game Boy", "#9bbc0f", "pixel-game-boy"), v("NES", "#e40058", "pixel-nes"), v("Vaporwave", "#ff71ce", "pixel-vaporwave"), v("Matrix", "#39ff6a", "pixel-matrix"), v("Hielo", "#8fe3ff", "pixel-hielo"), v("Ámbar", "#ffb000", "pixel-ambar")] }] },
];
// Headspace suma un grupo "Cuerpo propio" cuando la persona subió uno
const CON_COLOR_LIBRE = ["liquido", "headspace", "dosmil", "ambiente", "pixel", "neoy2k", "psicodelico", "cromo", "ascii"];   // las que arman una variante desde un solo color
const gruposDe = (p) => {
  let g = p.grupos;
  if (p.id === "headspace" && Props.leer("headspace").cuerpo) {
    const colores = [["Lima", "#9be22a"], ["Chicle", "#ff7ad9"], ["Cielo", "#6cc8ff"], ["Mandarina", "#ff9a2a"], ["Cromo", "#c9d3dc"]];
    g = [...g, { titulo: "Cuerpo propio", items: colores.map(([n, col]) => v(`Propio · ${n}`, col, `headspace-y2k-${n.toLowerCase()}`, { cuerpo: "Propio", color2: n })) }];
  }
  const libre = CON_COLOR_LIBRE.includes(p.id) && Props.colorLibre(p.id);
  if (libre) {   // el color de la persona: una variante más (la vista previa es la de la predeterminada)
    const tema = p.id === "ascii" ? guardado("tema-ascii", "terminal") : null;   // ASCII: la vista previa es la del tema que está puesto
    const base = (tema && g.flatMap(q => q.items).find(x => x.tema === tema && x.nombre.endsWith("Verde"))) || g[0].items.find(x => x.nombre === p.predeterminada) || g[0].items[0];
    g = [...g, { titulo: "Tu color", items: [{ ...base, nombre: "Propio", color: libre, cuerpo: guardado("cuerpo-headspace", "Y2K"), color2: "Propio", ...(p.id === "ascii" ? { tema: guardado("tema-ascii", "terminal") } : {}) }] }];
  }
  return g;
};
const todas = (p) => gruposDe(p).flatMap(g => g.items);
const guardado = (k, def) => { try { return localStorage.getItem(k) || def; } catch (e) { return def; } };
// Qué variante tiene cada plantilla ahora: la que dejaste la última vez, o la predeterminada
const elegida = {};
PLANTILLAS.forEach(p => { elegida[p.id] = todas(p).find(x => p.guardar(x) && Object.entries(p.guardar(x)).every(([k, val]) => guardado(k, "") === val)) || todas(p).find(x => x.nombre === p.predeterminada); });
