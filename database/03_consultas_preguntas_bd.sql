-- ============================================================================
-- PROYECTO: EL INTIPALKA - RESTAURANTE & VIÑEDOS
-- ARCHIVO:  03_consultas_preguntas_bd.sql
-- USO EN PGADMIN 4: Sombrea (selecciona con el mouse) SOLO la consulta que
--                   quieras responder y presiona F5 (o el botón ▶).
-- ============================================================================

-- ============================================================================
-- NIVEL 1: CONSULTAS BÁSICAS (Ver el contenido de las 12 tablas)
-- ============================================================================

-- 1. ¿Qué usuarios administradores existen y cuándo fue su último acceso?
SELECT id_usuario, username, nombre_completo, email, rol, activo, ultimo_acceso
FROM usuarios;

-- 2. ¿Cuáles son las categorías de la carta?
SELECT * FROM categorias_plato ORDER BY orden_visual;

-- 3. ¿Cuáles son todos los platos registrados en la carta?
SELECT id_plato, codigo_slug, nombre, precio, stock_actual, es_recomendacion_chef
FROM platos
WHERE eliminado = FALSE;

-- 4. ¿Cuáles son los 3 ambientes / zonas del restaurante y su aforo máximo?
SELECT * FROM zonas_restaurante;

-- 5. ¿Cómo está el croquis de las 12 mesas en este momento?
SELECT numero_mesa, nombre_mesa, capacidad_personas, estado, cliente_actual
FROM mesas
ORDER BY numero_mesa;

-- 6. ¿Qué cupones de descuento existen y cuántas veces se han usado?
SELECT codigo, tipo_descuento, valor, descripcion, activo, usos_acumulados
FROM cupones;

-- 7. ¿Cuáles son todos los pedidos registrados (en vivo e históricos)?
SELECT codigo_pedido, nombre_cliente, mesa_texto, metodo_pago, subtotal, igv, total, etapa, pagado, hora_legible
FROM pedidos
ORDER BY id_pedido DESC;

-- 8. ¿Qué platos exactos y personalizaciones pidió cada orden?
SELECT * FROM detalle_pedidos ORDER BY id_pedido DESC;

-- 9. ¿Qué reservaciones de mesas están registradas?
SELECT codigo_reserva, nombre_cliente, fecha_reserva, hora_reserva, cantidad_personas, zona_texto, mesa_asignada, motivo_visita, estado
FROM reservaciones;

-- 10. ¿Qué consultas han llegado desde el formulario «Escríbenos»?
SELECT codigo_mensaje, nombre_cliente, email, mensaje, estado, fecha_legible
FROM mensajes_contacto;

-- 11. ¿Qué reseñas y calificaciones con estrellas han dejado los clientes?
SELECT codigo_resena, nombre_cliente, plato_o_experiencia, calificacion, comentario, publicada
FROM resenas;

-- 12. ¿Cuál es el historial de conversación del Chat Box en Vivo?
SELECT id_chat, remitente, autor, texto, hora_legible
FROM mensajes_chat_vivo
ORDER BY id_chat ASC;

-- 13. ¿Cuál es la meta diaria de ventas y RUC configurados en el sistema?
SELECT * FROM configuracion_sistema;


-- ============================================================================
-- NIVEL 2: PREGUNTAS OPERATIVAS Y DE FILTRO (WHERE / ORDER BY)
-- ============================================================================

-- 14. ¿Qué platos están AGOTADOS ahora mismo en la carta (stock = 0)?
SELECT nombre, precio, stock_actual
FROM platos
WHERE stock_actual = 0 AND eliminado = FALSE;

-- 15. ¿Qué platos tienen STOCK BAJO por agotarse (entre 1 y 3 unidades)?
SELECT nombre, precio, stock_actual
FROM platos
WHERE stock_actual BETWEEN 1 AND 3 AND eliminado = FALSE;

-- 16. ¿Cuáles son los platos destacados como «★ Recomendación del Chef»?
SELECT nombre, precio, maridaje_sugerido
FROM platos
WHERE es_recomendacion_chef = TRUE AND eliminado = FALSE;

-- 17. ¿Cuáles son los 5 platos más caros (gourmet) de la carta?
SELECT nombre, precio
FROM platos
WHERE eliminado = FALSE
ORDER BY precio DESC
LIMIT 5;

-- 18. ¿Qué mesas están LIBRES ahora mismo para asignar a un nuevo cliente?
SELECT nombre_mesa, capacidad_personas, estado
FROM mesas
WHERE estado = 'Libre'
ORDER BY numero_mesa;

-- 19. ¿Qué pedidos siguen EN COCINA / EN CURSO (aún no servidos en mesa)?
SELECT codigo_pedido, nombre_cliente, mesa_texto, etapa, total, pagado
FROM pedidos
WHERE cancelado = FALSE AND es_historico = FALSE AND etapa < 3;

-- 20. ¿Qué pedidos están PENDIENTES DE PAGO?
SELECT codigo_pedido, nombre_cliente, mesa_texto, metodo_pago, total
FROM pedidos
WHERE pagado = FALSE AND cancelado = FALSE;


-- ============================================================================
-- NIVEL 3: CONSULTAS RELACIONALES CON JOIN (Cruzar varias tablas)
-- ============================================================================

-- 21. ¿A qué categoría pertenece cada plato? (JOIN platos + categorias_plato)
SELECT c.nombre AS categoria, p.nombre AS plato, p.precio, p.stock_actual
FROM platos p
JOIN categorias_plato c ON c.id_categoria = p.id_categoria
WHERE p.eliminado = FALSE
ORDER BY c.orden_visual, p.precio DESC;

-- 22. ¿En qué ambiente (Terraza, Salón o Cava) está ubicada cada mesa? (JOIN mesas + zonas)
SELECT m.nombre_mesa, z.nombre_completo AS ambiente, m.capacidad_personas, m.estado, m.cliente_actual
FROM mesas m
JOIN zonas_restaurante z ON z.id_zona = m.id_zona
ORDER BY m.numero_mesa;

-- 23. Boleta detallada: ¿Qué cliente pidió qué platos, cuántas unidades y qué notas pidió? (JOIN pedidos + detalle_pedidos)
SELECT p.codigo_pedido,
       p.nombre_cliente,
       p.mesa_texto,
       dp.cantidad,
       dp.nombre_plato,
       dp.nota_personalizacion,
       dp.precio_unitario,
       dp.subtotal_linea
FROM pedidos p
JOIN detalle_pedidos dp ON dp.id_pedido = p.id_pedido
ORDER BY p.id_pedido DESC, dp.id_detalle ASC;


-- ============================================================================
-- NIVEL 4: REPORTES GERENCIALES, AGRUPACIONES Y VISTAS (KPIs / BI)
-- ============================================================================

-- 24. Resumen general en tiempo real del Dashboard (Vista KPI)
SELECT * FROM vw_kpi_dashboard;

-- 25. ¿Cuáles son los platos MÁS VENDIDOS y cuánto dinero recaudó cada uno? (Vista Ranking)
SELECT nombre, categoria, unidades_vendidas, recaudacion_total
FROM vw_ranking_demanda_platos
ORDER BY unidades_vendidas DESC, recaudacion_total DESC;

-- 26. ¿Cuáles son los platos MENOS PEDIDOS (menor rotación para poner en promoción)?
SELECT nombre, categoria, precio, unidades_vendidas
FROM vw_ranking_demanda_platos
ORDER BY unidades_vendidas ASC, precio ASC
LIMIT 6;

-- 27. ¿Cuánto dinero se ha recaudado por cada MÉTODO DE PAGO (Efectivo, Tarjeta, Yape/Plin)?
SELECT metodo_pago,
       COUNT(*)        AS cantidad_ordenes,
       SUM(total)      AS total_recaudado_soles,
       ROUND(AVG(total), 2) AS ticket_promedio
FROM pedidos
WHERE cancelado = FALSE
GROUP BY metodo_pago
ORDER BY total_recaudado_soles DESC;

-- 28. ¿Cuántos platos hay y cuál es el precio promedio por cada Categoría de la Carta?
SELECT c.nombre AS categoria,
       COUNT(p.id_plato)        AS total_platos,
       MIN(p.precio)            AS precio_minimo,
       MAX(p.precio)            AS precio_maximo,
       ROUND(AVG(p.precio), 2)  AS precio_promedio
FROM categorias_plato c
LEFT JOIN platos p ON p.id_categoria = c.id_categoria AND p.eliminado = FALSE
GROUP BY c.id_categoria, c.nombre
ORDER BY c.orden_visual;

-- 29. ¿Cuál es el promedio de estrellas de las reseñas de clientes?
SELECT COUNT(*) AS total_resenas,
       ROUND(AVG(calificacion), 2) AS promedio_estrellas
FROM resenas
WHERE publicada = TRUE;

-- 30. ¿Cuánto falta para alcanzar la Meta Diaria de Ventas configurada?
SELECT (SELECT valor::NUMERIC(10,2) FROM configuracion_sistema WHERE clave = 'daily_sales_goal') AS meta_diaria,
       SUM(total) AS recaudado_actual,
       GREATEST(0, (SELECT valor::NUMERIC(10,2) FROM configuracion_sistema WHERE clave = 'daily_sales_goal') - SUM(total)) AS falta_por_vender
FROM pedidos
WHERE cancelado = FALSE;
