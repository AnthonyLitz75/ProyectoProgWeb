-- ============================================================================
-- PROYECTO: EL INTIPALKA - RESTAURANTE & VIÑEDOS (VALLE DE ICA)
-- MOTOR:    PostgreSQL 19
-- ARCHIVO:  02_seed.sql (DML - Datos Iniciales Reales del Restaurante)
-- ============================================================================

SET client_encoding = 'UTF8';

-- 1. USUARIOS DEL PANEL ADMINISTRATIVO
-- Contraseña plana de acceso demo: intipalka2026 (almacenada con hash criptográfico SHA-256)
INSERT INTO usuarios (username, password_hash, nombre_completo, email, rol, activo)
VALUES
    ('admin',     'fa8cbc1fd4912969c15ec39dff7e4368523be6f815c931e21d49920a2bd21794', 'Administrador General Intipalka', 'admin@hotelvinasqueirolo.com',     'ADMIN',     TRUE),
    ('sommelier', 'fa8cbc1fd4912969c15ec39dff7e4368523be6f815c931e21d49920a2bd21794', 'Sommelier Principal Queirolo',   'sommelier@hotelvinasqueirolo.com', 'SOMMELIER', TRUE)
ON CONFLICT (username) DO NOTHING;

-- 2. CATEGORÍAS DE LA CARTA
INSERT INTO categorias_plato (slug, nombre, descripcion, orden_visual)
VALUES
    ('entradas', 'Entradas',           'Entradas frescas del mar peruano y productos selectos del Valle de Ica.', 1),
    ('fuertes',  'Platos Fuertes',     'Especialidades de fondo al wok, arroces melosos y carnes en reducción de vino y pisco.', 2),
    ('postres',  'Postres & Maridaje', 'Repostería artesanal con cacao peruano, frutas de estación y vinos Reserva Intipalka.', 3)
ON CONFLICT (slug) DO NOTHING;

-- 3. CATÁLOGO MAESTRO DE PLATOS (15 Platos Base de menu.html + 1 Especialidad Registrada)
INSERT INTO platos (
    codigo_slug, id_categoria, nombre, descripcion, precio,
    stock_actual, stock_inicial, imagen_url, maridaje_sugerido,
    es_recomendacion_chef, es_catalogo_base
)
VALUES
    -- Entradas
    ('ceviche-clasico',
     (SELECT id_categoria FROM categorias_plato WHERE slug = 'entradas'),
     'Ceviche Clásico',
     'Pesca fresca del día, leche de tigre tradicional, camote glaseado y choclo tierno.',
     48.00, 8, 8, 'assets/images/cevichee.jpg',
     'Intipalka Sauvignon Blanc bien frío, que realza la frescura marina.',
     TRUE, TRUE),

    ('tiradito-en-crema-de-aji-amarillo',
     (SELECT id_categoria FROM categorias_plato WHERE slug = 'entradas'),
     'Tiradito en Crema de Ají Amarillo',
     'Láminas de pescado fresco bañadas en suave crema de ají amarillo y crocante de canchita.',
     46.00, 5, 5, 'assets/images/tiradito.jpg',
     'Intipalka Chardonnay o Sauvignon Blanc del Valle de Ica.',
     FALSE, TRUE),

    ('ensalada-de-pallares-iquenos',
     (SELECT id_categoria FROM categorias_plato WHERE slug = 'entradas'),
     'Ensalada de Pallares Iqueños',
     'Pallares verdes del valle, queso fresco andino, cebolla roja y vinagreta de la casa.',
     38.00, 0, 6, 'assets/images/ensalada-pallar.jpg',
     'Intipalka Sauvignon Blanc joven.',
     FALSE, TRUE),

    ('causa-rellena-de-langostinos',
     (SELECT id_categoria FROM categorias_plato WHERE slug = 'entradas'),
     'Causa Rellena de Langostinos',
     'Masa suave de papa amarilla iqueña al ají amarillo rellena de langostinos salteados, palta Hass y salsa golf de la casa.',
     42.00, 8, 8, 'assets/images/ensalada-langostino.jpg',
     'Intipalka Chardonnay Reserva.',
     FALSE, FALSE),

    -- Platos Fuertes
    ('lomo-saltado-al-pisco',
     (SELECT id_categoria FROM categorias_plato WHERE slug = 'fuertes'),
     'Lomo Saltado al Pisco',
     'Trozos de lomo fino salteados al wok con cebolla, tomate, toque de pisco Queirolo y papas nativas.',
     62.00, 10, 10, 'assets/images/lomo-saltado-en-salsa.jpg',
     'Intipalka Malbec Reserva o Tannat Gran Reserva, crianza en barrica de roble.',
     TRUE, TRUE),

    ('aji-de-gallina-cremoso',
     (SELECT id_categoria FROM categorias_plato WHERE slug = 'fuertes'),
     'Ají de Gallina Cremoso',
     'Pechuga de gallina deshilachada en crema suave de ají amarillo, nueces y arroz con choclo.',
     45.00, 6, 6, 'assets/images/aji-galllina.jpg',
     'Intipalka Chardonnay Reserva con notas sutiles de vainilla.',
     FALSE, TRUE),

    ('arroz-con-mariscos-del-valle',
     (SELECT id_categoria FROM categorias_plato WHERE slug = 'fuertes'),
     'Arroz con Mariscos del Valle',
     'Arroz al estilo norteño salteado con mariscos selectos, ají panca y reducción de vino blanco.',
     58.00, 5, 5, 'assets/images/arroz-mariscos.jpg',
     'Intipalka Sauvignon Blanc o Rosé Syrah.',
     FALSE, TRUE),

    ('seco-de-res-con-pallares',
     (SELECT id_categoria FROM categorias_plato WHERE slug = 'fuertes'),
     'Seco de Res con Pallares',
     'Carne de res estofada lentamente en salsa de culantro y chicha de jora, acompañada de pallares.',
     56.00, 0, 6, 'assets/images/secoo.jpg',
     'Intipalka Syrah o Cabernet Sauvignon Reserva.',
     FALSE, TRUE),

    ('paella-marina-al-pisco',
     (SELECT id_categoria FROM categorias_plato WHERE slug = 'fuertes'),
     'Paella Marina al Pisco',
     'Arroz al azafrán con langostinos, calamares, conchas y pulpo, perfumado con pisco Queirolo.',
     64.00, 6, 6, 'assets/images/paella.jpg',
     'Intipalka Sauvignon Blanc o Espumante Extra Brut.',
     TRUE, TRUE),

    ('langostinos-al-ajo-crocante',
     (SELECT id_categoria FROM categorias_plato WHERE slug = 'fuertes'),
     'Langostinos al Ajo Crocante',
     'Colas de langostinos doradas en mantequilla de hierbas, láminas de ajo crocante y puré de pallar.',
     52.00, 3, 6, 'assets/images/ensalada-langostino.jpg',
     'Intipalka Chardonnay bien frío.',
     FALSE, TRUE),

    ('arroz-meloso-con-camarones',
     (SELECT id_categoria FROM categorias_plato WHERE slug = 'fuertes'),
     'Arroz Meloso con Camarones',
     'Arroz cremoso aromatizado con ají amarillo y vino blanco, coronado con camarones dorados y pallares tiernos.',
     60.00, 5, 5, 'assets/images/comida_1.jpg',
     'Intipalka Chardonnay Reserva.',
     FALSE, TRUE),

    ('linguini-a-la-huancaina-con-lomo',
     (SELECT id_categoria FROM categorias_plato WHERE slug = 'fuertes'),
     'Linguini a la Huancaína con Lomo',
     'Pasta artesanal bañada en cremosa salsa a la huancaína, coronada con lomo fino salteado al wok y queso parmesano.',
     58.00, 7, 7, 'assets/images/linguini.jpg',
     'Intipalka Malbec Reserva o Merlot.',
     FALSE, TRUE),

    ('calamares-crocantes-al-pisco',
     (SELECT id_categoria FROM categorias_plato WHERE slug = 'fuertes'),
     'Calamares Crocantes al Pisco',
     'Aros de calamar marinados en pisco y fritos a la perfección, con yucas doradas, salsa criolla y tártara de la casa.',
     48.00, 6, 6, 'assets/images/calamar.jpg',
     'Intipalka Sauvignon Blanc helado.',
     FALSE, TRUE),

    -- Postres & Maridaje
    ('mousse-de-cacao-peruano',
     (SELECT id_categoria FROM categorias_plato WHERE slug = 'postres'),
     'Mousse de Cacao Peruano',
     'Cacao al 70%, coulis de frutos rojos del valle y praliné de pecanas.',
     28.00, 8, 8, 'assets/images/postre-chocolate.jpg',
     'Cosecha Tardía Intipalka o Pisco Mosto Verde Queirolo.',
     FALSE, TRUE),

    ('tarta-de-manzana-rustica',
     (SELECT id_categoria FROM categorias_plato WHERE slug = 'postres'),
     'Tarta de Manzana Rústica',
     'Manzanas acarameladas al horno sobre masa crocante y helado artesanal de vainilla.',
     26.00, 0, 6, 'assets/images/tarta-manzana.jpg',
     'Espumante Intipalka Demi Sec.',
     FALSE, TRUE),

    ('copa-de-vino-intipalka-reserva',
     (SELECT id_categoria FROM categorias_plato WHERE slug = 'postres'),
     'Copa de Vino Intipalka Reserva',
     'Variedades Malbec, Tannat o Sauvignon Blanc, producidas en los viñedos de Queirolo.',
     32.00, 12, 12, 'assets/images/varios-vinos.jpg',
     'Ideal para acompañar carnes rojas, pastas artesanales o quesos maduros del valle.',
     FALSE, TRUE)
ON CONFLICT (codigo_slug) DO NOTHING;

-- 4. ZONAS / AMBIENTES DEL RESTAURANTE
INSERT INTO zonas_restaurante (codigo, nombre_corto, nombre_completo, aforo_maximo)
VALUES
    ('terraza', 'Terraza Viñedos', 'Terraza Rústica con Vista a Viñedos', 40),
    ('salon',   'Salón Principal', 'Salón Principal Climatizado',         48),
    ('cava',    'Cava Privada',    'Cava de Vinos Privada',               28)
ON CONFLICT (codigo) DO NOTHING;

-- 5. CROQUIS DE 12 MESAS EN VIVO
INSERT INTO mesas (numero_mesa, nombre_mesa, id_zona, capacidad_personas, estado, cliente_actual)
VALUES
    (1,  'Mesa 01', (SELECT id_zona FROM zonas_restaurante WHERE codigo = 'terraza'), 4, 'Ocupada',   'Familia Ríos'),
    (2,  'Mesa 02', (SELECT id_zona FROM zonas_restaurante WHERE codigo = 'terraza'), 2, 'Libre',     'Disponible'),
    (3,  'Mesa 03', (SELECT id_zona FROM zonas_restaurante WHERE codigo = 'terraza'), 6, 'Reservada', 'Valeria Salazar (13:30)'),
    (4,  'Mesa 04', (SELECT id_zona FROM zonas_restaurante WHERE codigo = 'terraza'), 4, 'Libre',     'Disponible'),
    (5,  'Mesa 05', (SELECT id_zona FROM zonas_restaurante WHERE codigo = 'salon'),   4, 'Ocupada',   'Carlos Mendoza'),
    (6,  'Mesa 06', (SELECT id_zona FROM zonas_restaurante WHERE codigo = 'salon'),   4, 'Libre',     'Disponible'),
    (7,  'Mesa 07', (SELECT id_zona FROM zonas_restaurante WHERE codigo = 'salon'),   8, 'Libre',     'Disponible'),
    (8,  'Mesa 08', (SELECT id_zona FROM zonas_restaurante WHERE codigo = 'salon'),   2, 'Ocupada',   'Lucía Fernández'),
    (9,  'Mesa 09', (SELECT id_zona FROM zonas_restaurante WHERE codigo = 'cava'),    6, 'Reservada', 'Jorge Arrieta (15:00)'),
    (10, 'Mesa 10', (SELECT id_zona FROM zonas_restaurante WHERE codigo = 'cava'),    4, 'Libre',     'Disponible'),
    (11, 'Mesa 11', (SELECT id_zona FROM zonas_restaurante WHERE codigo = 'cava'),    8, 'Reservada', 'Cata Corporativa'),
    (12, 'Mesa 12', (SELECT id_zona FROM zonas_restaurante WHERE codigo = 'cava'),    4, 'Libre',     'Disponible')
ON CONFLICT (numero_mesa) DO NOTHING;

-- 6. CUPONES PROMOCIONALES
INSERT INTO cupones (codigo, tipo_descuento, valor, descripcion, activo)
VALUES
    ('INTIPALKA15', 'percent', 15.00, '15% de descuento en toda la Carta', TRUE),
    ('VALLE10',     'fixed',   10.00, 'S/ 10.00 de descuento directo',     TRUE),
    ('VENDIMIA20',  'percent', 20.00, '20% de descuento especial',         TRUE)
ON CONFLICT (codigo) DO NOTHING;

-- 7. PEDIDOS EN VIVO E HISTÓRICOS CON SU DETALLE
INSERT INTO pedidos (
    codigo_pedido, nombre_cliente, id_mesa, mesa_texto, metodo_pago,
    subtotal, monto_descuento, igv, total, etapa, pagado, es_historico, hora_legible
)
VALUES
    ('#INTI-4812', 'Carlos Mendoza',
     (SELECT id_mesa FROM mesas WHERE nombre_mesa = 'Mesa 05'), 'Mesa 05',
     'Pago Digital (Yape / Plin)', 115.25, 0.00, 20.75, 136.00, 1, FALSE, FALSE, '13:15 p. m.'),

    ('#INTI-4795', 'Lucía Fernández',
     (SELECT id_mesa FROM mesas WHERE nombre_mesa = 'Mesa 08'), 'Mesa 08',
     'Tarjeta (Visa / Mastercard)', 94.92, 0.00, 17.08, 112.00, 2, FALSE, FALSE, '12:50 p. m.'),

    ('#INTI-4620', 'Diego Vargas (Mesa 2)',
     (SELECT id_mesa FROM mesas WHERE nombre_mesa = 'Mesa 02'), 'Mesa 02',
     'Tarjeta (Visa / Mastercard)', 157.63, 0.00, 28.37, 186.00, 3, TRUE, TRUE, 'Ayer · 08:40 p. m.'),

    ('#INTI-4588', 'Sofía Montes (Mesa 6)',
     (SELECT id_mesa FROM mesas WHERE nombre_mesa = 'Mesa 06'), 'Mesa 06',
     'Pago Digital (Yape / Plin)', 189.83, 0.00, 34.17, 224.00, 3, TRUE, TRUE, 'Ayer · 07:15 p. m.'),

    ('#INTI-4510', 'Familia Ríos (Mesa 1)',
     (SELECT id_mesa FROM mesas WHERE nombre_mesa = 'Mesa 01'), 'Mesa 01',
     'Efectivo', 223.73, 0.00, 40.27, 264.00, 3, TRUE, TRUE, 'Ayer · 02:30 p. m.'),

    ('#INTI-4472', 'Renato Salinas (Mesa 3)',
     (SELECT id_mesa FROM mesas WHERE nombre_mesa = 'Mesa 03'), 'Mesa 03',
     'Tarjeta (Visa / Mastercard)', 138.14, 0.00, 24.86, 163.00, 3, TRUE, TRUE, 'Ayer · 01:20 p. m.')
ON CONFLICT (codigo_pedido) DO NOTHING;

-- Deshabilitar temporalmente el descuento automático de stock para la carga semilla inicial
ALTER TABLE detalle_pedidos DISABLE TRIGGER trg_descontar_stock_detalle;

INSERT INTO detalle_pedidos (id_pedido, id_plato, nombre_plato, cantidad, precio_unitario, nota_personalizacion)
VALUES
    -- #INTI-4812
    ((SELECT id_pedido FROM pedidos WHERE codigo_pedido = '#INTI-4812'),
     (SELECT id_plato FROM platos WHERE codigo_slug = 'lomo-saltado-al-pisco'),
     'Lomo Saltado al Pisco', 1, 76.00, 'Porción Grande • Sin picante'),
    ((SELECT id_pedido FROM pedidos WHERE codigo_pedido = '#INTI-4812'),
     (SELECT id_plato FROM platos WHERE codigo_slug = 'arroz-meloso-con-camarones'),
     'Arroz Meloso con Camarones', 1, 60.00, ''),

    -- #INTI-4795
    ((SELECT id_pedido FROM pedidos WHERE codigo_pedido = '#INTI-4795'),
     (SELECT id_plato FROM platos WHERE codigo_slug = 'ceviche-clasico'),
     'Ceviche Clásico', 1, 48.00, 'Sin cebolla'),
    ((SELECT id_pedido FROM pedidos WHERE codigo_pedido = '#INTI-4795'),
     (SELECT id_plato FROM platos WHERE codigo_slug = 'paella-marina-al-pisco'),
     'Paella Marina al Pisco', 1, 64.00, ''),

    -- #INTI-4620
    ((SELECT id_pedido FROM pedidos WHERE codigo_pedido = '#INTI-4620'),
     (SELECT id_plato FROM platos WHERE codigo_slug = 'lomo-saltado-al-pisco'),
     'Lomo Saltado al Pisco', 3, 62.00, ''),

    -- #INTI-4588
    ((SELECT id_pedido FROM pedidos WHERE codigo_pedido = '#INTI-4588'),
     (SELECT id_plato FROM platos WHERE codigo_slug = 'ceviche-clasico'),
     'Ceviche Clásico', 2, 48.00, ''),
    ((SELECT id_pedido FROM pedidos WHERE codigo_pedido = '#INTI-4588'),
     (SELECT id_plato FROM platos WHERE codigo_slug = 'paella-marina-al-pisco'),
     'Paella Marina al Pisco', 2, 64.00, ''),

    -- #INTI-4510
    ((SELECT id_pedido FROM pedidos WHERE codigo_pedido = '#INTI-4510'),
     (SELECT id_plato FROM platos WHERE codigo_slug = 'lomo-saltado-al-pisco'),
     'Lomo Saltado al Pisco', 2, 62.00, ''),
    ((SELECT id_pedido FROM pedidos WHERE codigo_pedido = '#INTI-4510'),
     (SELECT id_plato FROM platos WHERE codigo_slug = 'ceviche-clasico'),
     'Ceviche Clásico', 1, 48.00, ''),
    ((SELECT id_pedido FROM pedidos WHERE codigo_pedido = '#INTI-4510'),
     (SELECT id_plato FROM platos WHERE codigo_slug = 'copa-de-vino-intipalka-reserva'),
     'Copa de Vino Intipalka Reserva', 2, 32.00, ''),
    ((SELECT id_pedido FROM pedidos WHERE codigo_pedido = '#INTI-4510'),
     (SELECT id_plato FROM platos WHERE codigo_slug = 'mousse-de-cacao-peruano'),
     'Mousse de Cacao Peruano', 1, 28.00, ''),

    -- #INTI-4472
    ((SELECT id_pedido FROM pedidos WHERE codigo_pedido = '#INTI-4472'),
     (SELECT id_plato FROM platos WHERE codigo_slug = 'arroz-con-mariscos-del-valle'),
     'Arroz con Mariscos del Valle', 1, 58.00, ''),
    ((SELECT id_pedido FROM pedidos WHERE codigo_pedido = '#INTI-4472'),
     (SELECT id_plato FROM platos WHERE codigo_slug = 'aji-de-gallina-cremoso'),
     'Ají de Gallina Cremoso', 1, 45.00, ''),
    ((SELECT id_pedido FROM pedidos WHERE codigo_pedido = '#INTI-4472'),
     (SELECT id_plato FROM platos WHERE codigo_slug = 'arroz-meloso-con-camarones'),
     'Arroz Meloso con Camarones', 1, 60.00, '');

ALTER TABLE detalle_pedidos ENABLE TRIGGER trg_descontar_stock_detalle;

-- 8. RESERVACIONES REGISTRADAS
INSERT INTO reservaciones (
    codigo_reserva, nombre_cliente, telefono, email, fecha_reserva, hora_reserva,
    cantidad_personas, id_zona, zona_texto, id_mesa, mesa_asignada, motivo_visita, estado
)
VALUES
    ('#RES-8041', 'Valeria Salazar', '+51 987 112 340', 'valeria.salazar@gmail.com',
     '2026-11-26', '13:30', '4',
     (SELECT id_zona FROM zonas_restaurante WHERE codigo = 'terraza'),
     'Terraza Rústica con Vista a Viñedos',
     (SELECT id_mesa FROM mesas WHERE nombre_mesa = 'Mesa 03'),
     'Mesa 03', 'Aniversario / Pareja', 'Confirmada'),

    ('#RES-8019', 'Jorge Arrieta', '+51 954 883 210', 'jarrieta@empresa.pe',
     '2026-11-27', '15:00', '6',
     (SELECT id_zona FROM zonas_restaurante WHERE codigo = 'cava'),
     'Cava de Vinos Privada',
     (SELECT id_mesa FROM mesas WHERE nombre_mesa = 'Mesa 09'),
     'Mesa 09', 'Reunión de Negocios', 'En Mesa')
ON CONFLICT (codigo_reserva) DO NOTHING;

-- 9. MENSAJES DE CONTACTO («ESCRÍBENOS»)
INSERT INTO mensajes_contacto (codigo_mensaje, nombre_cliente, email, mensaje, estado, fecha_legible)
VALUES
    ('#MSJ-3012', 'Mariana Torres', 'mariana.torres@gmail.com',
     'Buenas tardes, ¿cuentan con opciones vegetarianas y estacionamiento privado para un grupo de 8 personas este sábado?',
     'Pendiente', 'Hoy · 11:40 a. m.'),
    ('#MSJ-2984', 'Roberto Cáceres', 'rcaceres@empresa.pe',
     'Quisiera cotizar un almuerzo corporativo con cata privada de vinos Intipalka Gran Reserva para 15 ejecutivos.',
     'Respondido', 'Ayer · 05:15 p. m.')
ON CONFLICT (codigo_mensaje) DO NOTHING;

-- 10. RESEÑAS Y CALIFICACIONES DE CLIENTES
INSERT INTO resenas (codigo_resena, nombre_cliente, plato_o_experiencia, calificacion, comentario, publicada, fecha_legible)
VALUES
    ('#REV-501', 'Camila Benavides', 'Lomo Saltado al Pisco & Vino Tannat', 5,
     'La vista a los viñedos al atardecer y el Lomo Saltado al Pisco fueron espectaculares. Atención de primera.',
     TRUE, 'Hoy · 01:15 p. m.'),
    ('#REV-498', 'Sebastián Alarcón', 'Tour de Bodega & Paella Marina', 5,
     'Excelente maridaje con Intipalka Reserva. Muy recomendado para ir en pareja o familia.',
     TRUE, 'Ayer · 06:20 p. m.')
ON CONFLICT (codigo_resena) DO NOTHING;

-- 11. CHAT BOX EN VIVO INICIAL
INSERT INTO mensajes_chat_vivo (codigo_msg, remitente, autor, texto, hora_legible)
VALUES
    ('msg-init', 'bot', '🍷 Sommelier Intipalka',
     '¡Bienvenido a El Intipalka! Soy tu asistente virtual en línea conectado a nuestra base de datos PostgreSQL. ¿Deseas recomendaciones de platos, maridaje de vinos, cupones de descuento o ayuda con tu reserva?',
     'En línea');

-- 12. CONFIGURACIÓN OPERATIVA DEL SISTEMA
INSERT INTO configuracion_sistema (clave, valor, descripcion)
VALUES
    ('daily_sales_goal', '1500.00', 'Meta diaria de ventas en Soles (S/) en el Panel de Reportes'),
    ('ruc_empresa',      '20512345678', 'RUC oficial de El Intipalka Restaurante S.A.C.'),
    ('yape_plin_phone',  '965397086',   'Número oficial de pagos digitales Yape / Plin')
ON CONFLICT (clave) DO NOTHING;
