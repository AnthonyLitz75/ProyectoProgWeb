/* ============================================================
   features/admin/admin-defaults.js  –  Seed y Constantes de Admin
   ============================================================ */

export const STAGE_LABELS = [
    '1. Pedido Recibido',
    '2. En Cocina (Preparando)',
    '3. Control de Calidad',
    '4. Servido en Mesa (Completado)'
];

export const DEFAULT_FEATURED_DISHES = [
    'lomo-saltado-al-pisco',
    'ceviche-clasico',
    'paella-marina-al-pisco'
];

export const ADMIN_SVGS = {
    user: `<svg class="admin-svg-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    clock: `<svg class="admin-svg-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    card: `<svg class="admin-svg-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>`,
    check: `<svg class="admin-svg-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>`,
    dollar: `<svg class="admin-svg-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>`,
    printer: `<svg class="admin-svg-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>`,
    trash: `<svg class="admin-svg-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
    mail: `<svg class="admin-svg-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>`,
    edit: `<svg class="admin-svg-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
    sun: `<svg class="admin-svg-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`,
    moon: `<svg class="admin-svg-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`
};

export const INITIAL_DEMO_ORDERS = [
    {
        code: '#INTI-4812',
        clientName: 'Carlos Mendoza',
        tableNumber: 'Mesa 05',
        paymentMethod: 'Pago Digital (Yape / Plin)',
        total: 136.00,
        stage: 1,
        createdAt: '13:15 p. m.',
        items: [
            { name: 'Lomo Saltado al Pisco', qty: 1, price: 76, customNote: 'Porción Grande • Sin picante' },
            { name: 'Arroz Meloso con Camarones', qty: 1, price: 60, customNote: '' }
        ]
    },
    {
        code: '#INTI-4795',
        clientName: 'Lucía Fernández',
        tableNumber: 'Mesa 08',
        paymentMethod: 'Tarjeta (Visa / Mastercard)',
        total: 112.00,
        stage: 2,
        createdAt: '12:50 p. m.',
        items: [
            { name: 'Ceviche Clásico', qty: 1, price: 48, customNote: 'Sin cebolla' },
            { name: 'Paella Marina al Pisco', qty: 1, price: 64, customNote: '' }
        ]
    }
];

export const INITIAL_REGISTERED_DISHES = [
    {
        id: 'causa-rellena-de-langostinos',
        name: 'Causa Rellena de Langostinos',
        price: 42.00,
        category: 'Entradas',
        desc: 'Masa suave de papa amarilla iqueña al ají amarillo rellena de langostinos salteados, palta Hass y salsa golf de la casa.',
        img: 'assets/images/ensalada-langostino.jpg',
        defaultStock: 8
    }
];

export const INITIAL_MESSAGES = [
    {
        id: '#MSJ-3012',
        name: 'Mariana Torres',
        email: 'mariana.torres@gmail.com',
        message: 'Buenas tardes, ¿cuentan con opciones vegetarianas y estacionamiento privado para un grupo de 8 personas este sábado?',
        createdAt: 'Hoy · 11:40 a. m.',
        status: 'Pendiente'
    },
    {
        id: '#MSJ-2984',
        name: 'Roberto Cáceres',
        email: 'rcaceres@empresa.pe',
        message: 'Quisiera cotizar un almuerzo corporativo con cata privada de vinos Intipalka Gran Reserva para 15 ejecutivos.',
        createdAt: 'Ayer · 05:15 p. m.',
        status: 'Respondido'
    }
];

export const INITIAL_REVIEWS = [
    {
        id: '#REV-501',
        name: 'Camila Benavides',
        dish: 'Lomo Saltado al Pisco & Vino Tannat',
        stars: 5,
        comment: 'La vista a los viñedos al atardecer y el Lomo Saltado al Pisco fueron espectaculares. Atención de primera.',
        createdAt: 'Hoy · 01:15 p. m.',
        published: true
    },
    {
        id: '#REV-498',
        name: 'Sebastián Alarcón',
        dish: 'Tour de Bodega & Paella Marina',
        stars: 5,
        comment: 'Excelente maridaje con Intipalka Reserva. Muy recomendado para ir en pareja o familia.',
        createdAt: 'Ayer · 06:20 p. m.',
        published: true
    }
];

export const BASE_HISTORICAL_ORDERS = [
    {
        code: '#INTI-4620',
        clientName: 'Diego Vargas (Mesa 2)',
        paymentMethod: 'Tarjeta (Visa / Mastercard)',
        total: 186.00,
        paid: true,
        stage: 3,
        createdAt: 'Ayer · 08:40 p. m.',
        items: [{ name: 'Lomo Saltado al Pisco', qty: 3, price: 62 }]
    },
    {
        code: '#INTI-4588',
        clientName: 'Sofía Montes (Mesa 6)',
        paymentMethod: 'Pago Digital (Yape / Plin)',
        total: 224.00,
        paid: true,
        stage: 3,
        createdAt: 'Ayer · 07:15 p. m.',
        items: [
            { name: 'Ceviche Clásico', qty: 2, price: 48 },
            { name: 'Paella Marina al Pisco', qty: 2, price: 64 }
        ]
    },
    {
        code: '#INTI-4510',
        clientName: 'Familia Ríos (Mesa 1)',
        paymentMethod: 'Efectivo',
        total: 264.00,
        paid: true,
        stage: 3,
        createdAt: 'Ayer · 02:30 p. m.',
        items: [
            { name: 'Lomo Saltado al Pisco', qty: 2, price: 62 },
            { name: 'Ceviche Clásico', qty: 1, price: 48 },
            { name: 'Copa de Vino Intipalka Reserva', qty: 2, price: 32 },
            { name: 'Mousse de Cacao Peruano', qty: 1, price: 28 }
        ]
    },
    {
        code: '#INTI-4472',
        clientName: 'Renato Salinas (Mesa 3)',
        paymentMethod: 'Tarjeta (Visa / Mastercard)',
        total: 163.00,
        paid: true,
        stage: 3,
        createdAt: 'Ayer · 01:20 p. m.',
        items: [
            { name: 'Arroz con Mariscos del Valle', qty: 1, price: 58 },
            { name: 'Ají de Gallina Cremoso', qty: 1, price: 45 },
            { name: 'Arroz Meloso con Camarones', qty: 1, price: 60 }
        ]
    }
];

export const INITIAL_LIVE_CHAT = [
    {
        id: 'msg-init',
        sender: 'bot',
        author: '🍷 Sommelier Intipalka',
        text: '¡Bienvenido a El Intipalka! Soy tu asistente virtual en línea. ¿Deseas recomendaciones de platos, maridaje de vinos, cupones de descuento o ayuda con tu reserva?',
        time: 'En línea'
    }
];
