/* ==========================================================================
   core/defaults.js  –  Catálogos base y datos de respaldo unificados
   ========================================================================== */

export const DISH_CATALOG = [
    { id: 'ceviche-clasico', name: 'Ceviche Clásico', category: 'Entradas', price: 48, defaultStock: 8, img: 'assets/images/cevichee.jpg', desc: 'Pesca fresca del día, leche de tigre tradicional, camote glaseado y choclo tierno.' },
    { id: 'tiradito-en-crema-de-aji-amarillo', name: 'Tiradito en Crema de Ají Amarillo', category: 'Entradas', price: 46, defaultStock: 5, img: 'assets/images/tiradito.jpg', desc: 'Láminas de pescado fresco bañadas en suave crema de ají amarillo y crocante de canchita.' },
    { id: 'ensalada-de-pallares-iquenos', name: 'Ensalada de Pallares Iqueños', category: 'Entradas', price: 38, defaultStock: 0, img: 'assets/images/ensalada-pallar.jpg', desc: 'Pallares verdes del valle, queso fresco andino, cebolla roja y vinagreta de la casa.' },
    { id: 'lomo-saltado-al-pisco', name: 'Lomo Saltado al Pisco', category: 'Platos Fuertes', price: 62, defaultStock: 10, img: 'assets/images/lomo-saltado-en-salsa.jpg', desc: 'Trozos de lomo fino salteados al wok con cebolla, tomate, toque de pisco Queirolo y papas nativas.' },
    { id: 'aji-de-gallina-cremoso', name: 'Ají de Gallina Cremoso', category: 'Platos Fuertes', price: 45, defaultStock: 6, img: 'assets/images/aji-galllina.jpg', desc: 'Pechuga de gallina deshilachada en crema suave de ají amarillo, nueces y arroz con choclo.' },
    { id: 'arroz-con-mariscos-del-valle', name: 'Arroz con Mariscos del Valle', category: 'Platos Fuertes', price: 58, defaultStock: 5, img: 'assets/images/arroz-mariscos.jpg', desc: 'Arroz al estilo norteño salteado con mariscos selectos, ají panca y reducción de vino blanco.' },
    { id: 'seco-de-res-con-pallares', name: 'Seco de Res con Pallares', category: 'Platos Fuertes', price: 56, defaultStock: 0, img: 'assets/images/secoo.jpg', desc: 'Carne de res estofada lentamente en salsa de culantro y chicha de jora, acompañada de pallares.' },
    { id: 'paella-marina-al-pisco', name: 'Paella Marina al Pisco', category: 'Platos Fuertes', price: 64, defaultStock: 6, img: 'assets/images/paella.jpg', desc: 'Arroz al azafrán con langostinos, calamares, conchas y pulpo, perfumado con pisco Queirolo.' },
    { id: 'langostinos-al-ajo-crocante', name: 'Langostinos al Ajo Crocante', category: 'Platos Fuertes', price: 52, defaultStock: 3, img: 'assets/images/ensalada-langostino.jpg', desc: 'Colas de langostinos doradas en mantequilla de hierbas, láminas de ajo crocante y puré de pallar.' },
    { id: 'arroz-meloso-con-camarones', name: 'Arroz Meloso con Camarones', category: 'Platos Fuertes', price: 60, defaultStock: 5, img: 'assets/images/comida_1.jpg', desc: 'Arroz cremoso aromatizado con ají amarillo y vino blanco, coronado con camarones dorados y pallares tiernos.' },
    { id: 'linguini-a-la-huancaina-con-lomo', name: 'Linguini a la Huancaína con Lomo', category: 'Platos Fuertes', price: 58, defaultStock: 7, img: 'assets/images/linguini.jpg', desc: 'Pasta artesanal bañada en cremosa salsa a la huancaína, coronada con lomo fino salteado al wok y queso parmesano.' },
    { id: 'calamares-crocantes-al-pisco', name: 'Calamares Crocantes al Pisco', category: 'Platos Fuertes', price: 48, defaultStock: 6, img: 'assets/images/calamar.jpg', desc: 'Aros de calamar marinados en pisco y fritos a la perfección, con yucas doradas, salsa criolla y tártara de la casa.' },
    { id: 'mousse-de-cacao-peruano', name: 'Mousse de Cacao Peruano', category: 'Postres & Maridaje', price: 28, defaultStock: 8, img: 'assets/images/postre-chocolate.jpg', desc: 'Cacao al 70%, coulis de frutos rojos del valle y praliné de pecanas.' },
    { id: 'tarta-de-manzana-rustica', name: 'Tarta de Manzana Rústica', category: 'Postres & Maridaje', price: 26, defaultStock: 0, img: 'assets/images/tarta-manzana.jpg', desc: 'Manzanas acarameladas al horno sobre masa crocante y helado artesanal de vainilla.' },
    { id: 'copa-de-vino-intipalka-reserva', name: 'Copa de Vino Intipalka Reserva', category: 'Postres & Maridaje', price: 32, defaultStock: 12, img: 'assets/images/varios-vinos.jpg', desc: 'Variedades Malbec, Tannat o Sauvignon Blanc, producidas en los viñedos de Queirolo.' }
];

export const BASE_CATALOG_IDS = DISH_CATALOG.map(d => d.id);

export const INITIAL_STOCK = Object.fromEntries(DISH_CATALOG.map(d => [d.id, d.defaultStock]));

export const INITIAL_TABLES = [
    { id: 1,  name: 'Mesa 01', zone: 'Terraza Viñedos', seats: 4, status: 'Ocupada',   guest: 'Familia Ríos' },
    { id: 2,  name: 'Mesa 02', zone: 'Terraza Viñedos', seats: 2, status: 'Libre',     guest: 'Disponible' },
    { id: 3,  name: 'Mesa 03', zone: 'Terraza Viñedos', seats: 6, status: 'Reservada', guest: 'Valeria Salazar (13:30)' },
    { id: 4,  name: 'Mesa 04', zone: 'Terraza Viñedos', seats: 4, status: 'Libre',     guest: 'Disponible' },
    { id: 5,  name: 'Mesa 05', zone: 'Salón Principal', seats: 4, status: 'Ocupada',   guest: 'Carlos Mendoza' },
    { id: 6,  name: 'Mesa 06', zone: 'Salón Principal', seats: 4, status: 'Libre',     guest: 'Disponible' },
    { id: 7,  name: 'Mesa 07', zone: 'Salón Principal', seats: 8, status: 'Libre',     guest: 'Disponible' },
    { id: 8,  name: 'Mesa 08', zone: 'Salón Principal', seats: 2, status: 'Ocupada',   guest: 'Lucía Fernández' },
    { id: 9,  name: 'Mesa 09', zone: 'Cava Privada',    seats: 6, status: 'Reservada', guest: 'Jorge Arrieta (15:00)' },
    { id: 10, name: 'Mesa 10', zone: 'Cava Privada',    seats: 4, status: 'Libre',     guest: 'Disponible' },
    { id: 11, name: 'Mesa 11', zone: 'Cava Privada',    seats: 8, status: 'Reservada', guest: 'Cata Corporativa' },
    { id: 12, name: 'Mesa 12', zone: 'Cava Privada',    seats: 4, status: 'Libre',     guest: 'Disponible' }
];

export const INITIAL_COUPONS = [
    { code: 'INTIPALKA15', type: 'percent', value: 15, desc: '15% de descuento en toda la Carta', active: true },
    { code: 'VALLE10',     type: 'fixed',   value: 10, desc: 'S/ 10.00 de descuento directo',     active: true },
    { code: 'VENDIMIA20',  type: 'percent', value: 20, desc: '20% de descuento especial',         active: true }
];

export const INITIAL_RESERVATIONS = [
    {
        code: '#RES-8041',
        name: 'Valeria Salazar',
        date: '2026-11-26',
        time: '13:30',
        guests: '4',
        tableNumber: 'Mesa 03',
        zone: 'Terraza Rústica con Vista a Viñedos',
        occasion: 'Aniversario / Pareja',
        status: 'Confirmada'
    },
    {
        code: '#RES-8019',
        name: 'Jorge Arrieta',
        date: '2026-11-27',
        time: '15:00',
        guests: '6',
        tableNumber: 'Mesa 09',
        zone: 'Cava de Vinos Privada',
        occasion: 'Reunión de Negocios',
        status: 'En Mesa'
    }
];

export const ZONE_NAMES = Object.freeze({
    terraza: 'Terraza Rústica con Vista a Viñedos',
    salon: 'Salón Principal Climatizado',
    cava: 'Cava de Vinos Privada'
});

export const OCCASION_NAMES = Object.freeze({
    casual: 'Almuerzo / Cena Casual',
    aniversario: 'Aniversario / Pareja',
    cumpleanos: 'Cumpleaños',
    negocios: 'Reunión de Negocios',
    otro: 'Ocasión Especial'
});
