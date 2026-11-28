-- ============================================================================
-- PROYECTO: EL INTIPALKA - RESTAURANTE & VIÑEDOS (VALLE DE ICA)
-- MOTOR:    PostgreSQL 19
-- ARCHIVO:  01_schema.sql (DDL - Estructura Normalizada 3FN, Vistas y Triggers)
-- ============================================================================

SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;

-- Limpieza ordenada en caso de recreación del esquema
DROP VIEW IF EXISTS vw_ranking_demanda_platos CASCADE;
DROP VIEW IF EXISTS vw_kpi_dashboard CASCADE;

DROP TABLE IF EXISTS configuracion_sistema CASCADE;
DROP TABLE IF EXISTS mensajes_chat_vivo CASCADE;
DROP TABLE IF EXISTS resenas CASCADE;
DROP TABLE IF EXISTS mensajes_contacto CASCADE;
DROP TABLE IF EXISTS reservaciones CASCADE;
DROP TABLE IF EXISTS detalle_pedidos CASCADE;
DROP TABLE IF EXISTS pedidos CASCADE;
DROP TABLE IF EXISTS cupones CASCADE;
DROP TABLE IF EXISTS mesas CASCADE;
DROP TABLE IF EXISTS zonas_restaurante CASCADE;
DROP TABLE IF EXISTS platos CASCADE;
DROP TABLE IF EXISTS categorias_plato CASCADE;
DROP TABLE IF EXISTS usuarios CASCADE;

-- ============================================================================
-- 1. FUNCIÓN GENÉRICA DE AUDITORÍA (TRIGGER updated_at)
-- ============================================================================
CREATE OR REPLACE FUNCTION fn_actualizar_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.actualizado_en = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- 2. TABLA: usuarios (Autenticación y Roles del Panel Administrativo)
-- ============================================================================
CREATE TABLE usuarios (
    id_usuario       SERIAL PRIMARY KEY,
    username         VARCHAR(50)  NOT NULL UNIQUE,
    password_hash    VARCHAR(255) NOT NULL,
    nombre_completo  VARCHAR(120) NOT NULL,
    email            VARCHAR(150) NOT NULL UNIQUE,
    rol              VARCHAR(30)  NOT NULL DEFAULT 'ADMIN'
                     CHECK (rol IN ('ADMIN', 'CHEF', 'RECEPCION', 'SOMMELIER')),
    activo           BOOLEAN      NOT NULL DEFAULT TRUE,
    ultimo_acceso    TIMESTAMPTZ,
    creado_en        TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en   TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER trg_usuarios_updated_at
BEFORE UPDATE ON usuarios
FOR EACH ROW EXECUTE FUNCTION fn_actualizar_timestamp();

-- ============================================================================
-- 3. TABLA: categorias_plato (Clasificación de la Carta)
-- ============================================================================
CREATE TABLE categorias_plato (
    id_categoria     SERIAL PRIMARY KEY,
    slug             VARCHAR(50)  NOT NULL UNIQUE,
    nombre           VARCHAR(80)  NOT NULL UNIQUE,
    descripcion      TEXT,
    orden_visual     SMALLINT     NOT NULL DEFAULT 1,
    activo           BOOLEAN      NOT NULL DEFAULT TRUE,
    creado_en        TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 4. TABLA: platos (Catálogo Maestro y Platos Registrados en la Carta)
-- ============================================================================
CREATE TABLE platos (
    id_plato               SERIAL PRIMARY KEY,
    codigo_slug            VARCHAR(120)   NOT NULL UNIQUE,
    id_categoria           INT            NOT NULL REFERENCES categorias_plato(id_categoria) ON UPDATE CASCADE,
    nombre                 VARCHAR(150)   NOT NULL,
    descripcion            TEXT           NOT NULL,
    precio                 NUMERIC(10, 2) NOT NULL CHECK (precio > 0),
    stock_actual           INT            NOT NULL DEFAULT 10 CHECK (stock_actual >= 0),
    stock_inicial          INT            NOT NULL DEFAULT 10 CHECK (stock_inicial >= 0),
    imagen_url             TEXT           NOT NULL DEFAULT 'assets/images/comida_1.jpg',
    maridaje_sugerido      TEXT,
    es_recomendacion_chef  BOOLEAN        NOT NULL DEFAULT FALSE,
    es_catalogo_base       BOOLEAN        NOT NULL DEFAULT FALSE,
    eliminado              BOOLEAN        NOT NULL DEFAULT FALSE,
    creado_en              TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en         TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_platos_categoria ON platos(id_categoria) WHERE eliminado = FALSE;
CREATE INDEX idx_platos_slug      ON platos(codigo_slug);

CREATE TRIGGER trg_platos_updated_at
BEFORE UPDATE ON platos
FOR EACH ROW EXECUTE FUNCTION fn_actualizar_timestamp();

-- ============================================================================
-- 5. TABLA: zonas_restaurante (Ambientes del Restaurante)
-- ============================================================================
CREATE TABLE zonas_restaurante (
    id_zona          SERIAL PRIMARY KEY,
    codigo           VARCHAR(30)  NOT NULL UNIQUE,
    nombre_corto     VARCHAR(60)  NOT NULL,
    nombre_completo  VARCHAR(120) NOT NULL,
    aforo_maximo     INT          NOT NULL DEFAULT 30 CHECK (aforo_maximo > 0)
);

-- ============================================================================
-- 6. TABLA: mesas (Croquis en Vivo de las 12 Mesas del Restaurante)
-- ============================================================================
CREATE TABLE mesas (
    id_mesa             SERIAL PRIMARY KEY,
    numero_mesa         SMALLINT     NOT NULL UNIQUE CHECK (numero_mesa BETWEEN 1 AND 50),
    nombre_mesa         VARCHAR(30)  NOT NULL UNIQUE,
    id_zona             INT          NOT NULL REFERENCES zonas_restaurante(id_zona) ON UPDATE CASCADE,
    capacidad_personas  SMALLINT     NOT NULL CHECK (capacidad_personas > 0),
    estado              VARCHAR(20)  NOT NULL DEFAULT 'Libre'
                        CHECK (estado IN ('Libre', 'Reservada', 'Ocupada')),
    cliente_actual      VARCHAR(150) NOT NULL DEFAULT 'Disponible',
    actualizado_en      TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER trg_mesas_updated_at
BEFORE UPDATE ON mesas
FOR EACH ROW EXECUTE FUNCTION fn_actualizar_timestamp();

-- ============================================================================
-- 7. TABLA: cupones (Cupones Promocionales de Descuento Admin <-> Carrito)
-- ============================================================================
CREATE TABLE cupones (
    id_cupon          SERIAL PRIMARY KEY,
    codigo            VARCHAR(40)    NOT NULL UNIQUE,
    tipo_descuento    VARCHAR(20)    NOT NULL CHECK (tipo_descuento IN ('percent', 'fixed')),
    valor             NUMERIC(10, 2) NOT NULL CHECK (valor > 0),
    descripcion       VARCHAR(200)   NOT NULL,
    activo            BOOLEAN        NOT NULL DEFAULT TRUE,
    usos_acumulados   INT            NOT NULL DEFAULT 0 CHECK (usos_acumulados >= 0),
    creado_en         TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en    TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER trg_cupones_updated_at
BEFORE UPDATE ON cupones
FOR EACH ROW EXECUTE FUNCTION fn_actualizar_timestamp();

-- ============================================================================
-- 8. TABLA: pedidos (Cabecera de Comandas y Seguimiento en Tiempo Real)
-- ============================================================================
CREATE TABLE pedidos (
    id_pedido         SERIAL PRIMARY KEY,
    codigo_pedido     VARCHAR(30)    NOT NULL UNIQUE,
    nombre_cliente    VARCHAR(120)   NOT NULL,
    id_mesa           INT            REFERENCES mesas(id_mesa) ON DELETE SET NULL,
    mesa_texto        VARCHAR(40)    NOT NULL DEFAULT 'Mesa 01',
    metodo_pago       VARCHAR(80)    NOT NULL,
    codigo_operacion  VARCHAR(30)    DEFAULT '',
    id_cupon          INT            REFERENCES cupones(id_cupon) ON DELETE SET NULL,
    codigo_cupon      VARCHAR(40)    DEFAULT '',
    subtotal          NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
    monto_descuento   NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (monto_descuento >= 0),
    igv               NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (igv >= 0),
    total             NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (total >= 0),
    etapa             SMALLINT       NOT NULL DEFAULT 0 CHECK (etapa BETWEEN -1 AND 3),
    pagado            BOOLEAN        NOT NULL DEFAULT FALSE,
    cancelado         BOOLEAN        NOT NULL DEFAULT FALSE,
    es_historico      BOOLEAN        NOT NULL DEFAULT FALSE,
    hora_legible      VARCHAR(60)    NOT NULL DEFAULT 'Hoy',
    creado_en         TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en    TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_pedidos_etapa  ON pedidos(etapa) WHERE cancelado = FALSE;
CREATE INDEX idx_pedidos_codigo ON pedidos(codigo_pedido);

CREATE TRIGGER trg_pedidos_updated_at
BEFORE UPDATE ON pedidos
FOR EACH ROW EXECUTE FUNCTION fn_actualizar_timestamp();

-- ============================================================================
-- 9. TABLA: detalle_pedidos (Ítems y Personalización de cada Plato en Comanda)
-- ============================================================================
CREATE TABLE detalle_pedidos (
    id_detalle            SERIAL PRIMARY KEY,
    id_pedido             INT            NOT NULL REFERENCES pedidos(id_pedido) ON DELETE CASCADE,
    id_plato              INT            REFERENCES platos(id_plato) ON DELETE SET NULL,
    nombre_plato          VARCHAR(150)   NOT NULL,
    cantidad              INT            NOT NULL CHECK (cantidad > 0),
    precio_unitario       NUMERIC(10, 2) NOT NULL CHECK (precio_unitario >= 0),
    nota_personalizacion  TEXT           NOT NULL DEFAULT '',
    subtotal_linea        NUMERIC(10, 2) GENERATED ALWAYS AS (cantidad * precio_unitario) STORED
);

CREATE INDEX idx_detalle_pedidos_pedido ON detalle_pedidos(id_pedido);
CREATE INDEX idx_detalle_pedidos_plato  ON detalle_pedidos(id_plato);

-- Trigger de negocio: descuenta stock automáticamente al registrar nuevos pedidos en vivo
CREATE OR REPLACE FUNCTION fn_descontar_stock_detalle()
RETURNS TRIGGER AS $$
DECLARE
    v_es_historico BOOLEAN;
BEGIN
    SELECT es_historico INTO v_es_historico FROM pedidos WHERE id_pedido = NEW.id_pedido;
    IF NEW.id_plato IS NOT NULL AND COALESCE(v_es_historico, FALSE) = FALSE THEN
        UPDATE platos
        SET stock_actual = GREATEST(0, stock_actual - NEW.cantidad)
        WHERE id_plato = NEW.id_plato;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_descontar_stock_detalle
AFTER INSERT ON detalle_pedidos
FOR EACH ROW EXECUTE FUNCTION fn_descontar_stock_detalle();

-- ============================================================================
-- 10. TABLA: reservaciones (Reservas de Mesas y Comprobantes #INT / #RES)
-- ============================================================================
CREATE TABLE reservaciones (
    id_reservacion     SERIAL PRIMARY KEY,
    codigo_reserva     VARCHAR(30)  NOT NULL UNIQUE,
    nombre_cliente     VARCHAR(120) NOT NULL,
    telefono           VARCHAR(30)  DEFAULT '',
    email              VARCHAR(150) DEFAULT '',
    fecha_reserva      DATE         NOT NULL,
    hora_reserva       VARCHAR(20)  NOT NULL,
    cantidad_personas  VARCHAR(20)  NOT NULL,
    id_zona            INT          REFERENCES zonas_restaurante(id_zona) ON DELETE SET NULL,
    zona_texto         VARCHAR(120) NOT NULL,
    id_mesa            INT          REFERENCES mesas(id_mesa) ON DELETE SET NULL,
    mesa_asignada      VARCHAR(30)  NOT NULL DEFAULT 'Mesa 02',
    motivo_visita      VARCHAR(80)  NOT NULL DEFAULT 'Casual',
    notas_especiales   TEXT         DEFAULT '',
    estado             VARCHAR(30)  NOT NULL DEFAULT 'Pendiente'
                       CHECK (estado IN ('Pendiente', 'Confirmada', 'En Mesa', 'Cancelada')),
    creado_en          TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en     TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_reservaciones_codigo ON reservaciones(codigo_reserva);
CREATE INDEX idx_reservaciones_fecha  ON reservaciones(fecha_reserva);

CREATE TRIGGER trg_reservaciones_updated_at
BEFORE UPDATE ON reservaciones
FOR EACH ROW EXECUTE FUNCTION fn_actualizar_timestamp();

-- ============================================================================
-- 11. TABLA: mensajes_contacto (Buzón de Consultas «Escríbenos»)
-- ============================================================================
CREATE TABLE mensajes_contacto (
    id_mensaje       SERIAL PRIMARY KEY,
    codigo_mensaje   VARCHAR(30)  NOT NULL UNIQUE,
    nombre_cliente   VARCHAR(120) NOT NULL,
    email            VARCHAR(150) NOT NULL,
    mensaje          TEXT         NOT NULL,
    estado           VARCHAR(20)  NOT NULL DEFAULT 'Pendiente'
                     CHECK (estado IN ('Pendiente', 'Respondido')),
    fecha_legible    VARCHAR(60)  NOT NULL DEFAULT 'Hoy',
    creado_en        TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en   TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER trg_mensajes_contacto_updated_at
BEFORE UPDATE ON mensajes_contacto
FOR EACH ROW EXECUTE FUNCTION fn_actualizar_timestamp();

-- ============================================================================
-- 12. TABLA: resenas (Opiniones y Calificaciones con Estrellas)
-- ============================================================================
CREATE TABLE resenas (
    id_resena             SERIAL PRIMARY KEY,
    codigo_resena         VARCHAR(30)  NOT NULL UNIQUE,
    nombre_cliente        VARCHAR(120) NOT NULL,
    plato_o_experiencia   VARCHAR(150) NOT NULL DEFAULT 'Comensal El Intipalka',
    calificacion          SMALLINT     NOT NULL DEFAULT 5 CHECK (calificacion BETWEEN 1 AND 5),
    comentario            TEXT         NOT NULL,
    publicada             BOOLEAN      NOT NULL DEFAULT TRUE,
    fecha_legible         VARCHAR(60)  NOT NULL DEFAULT 'Hace instantes',
    creado_en             TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    actualizado_en        TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TRIGGER trg_resenas_updated_at
BEFORE UPDATE ON resenas
FOR EACH ROW EXECUTE FUNCTION fn_actualizar_timestamp();

-- ============================================================================
-- 13. TABLA: mensajes_chat_vivo (Chat Box en Tiempo Real Cliente <-> Admin)
-- ============================================================================
CREATE TABLE mensajes_chat_vivo (
    id_chat          SERIAL PRIMARY KEY,
    codigo_msg       VARCHAR(40)  NOT NULL,
    remitente        VARCHAR(20)  NOT NULL CHECK (remitente IN ('client', 'admin', 'bot')),
    autor            VARCHAR(100) NOT NULL,
    texto            TEXT         NOT NULL,
    hora_legible     VARCHAR(40)  NOT NULL DEFAULT 'En línea',
    creado_en        TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 14. TABLA: configuracion_sistema (Parámetros Operativos y Metas)
-- ============================================================================
CREATE TABLE configuracion_sistema (
    clave            VARCHAR(80)  PRIMARY KEY,
    valor            TEXT         NOT NULL,
    descripcion      VARCHAR(255),
    actualizado_en   TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 15. VISTAS ANALÍTICAS PARA EL DASHBOARD Y REPORTES
-- ============================================================================
CREATE OR REPLACE VIEW vw_kpi_dashboard AS
SELECT
    COALESCE((SELECT SUM(total) FROM pedidos WHERE cancelado = FALSE AND es_historico = FALSE), 0)::NUMERIC(10,2) AS ventas_en_vivo,
    COALESCE((SELECT SUM(total) FROM pedidos WHERE cancelado = FALSE), 0)::NUMERIC(10,2)                          AS ventas_historicas_totales,
    (SELECT COUNT(*) FROM pedidos WHERE cancelado = FALSE AND es_historico = FALSE AND etapa < 3)                 AS pedidos_activos,
    (SELECT COUNT(*) FROM platos WHERE eliminado = FALSE AND stock_actual > 0)                                    AS platos_disponibles,
    (SELECT COUNT(*) FROM platos WHERE eliminado = FALSE AND stock_actual <= 0)                                   AS platos_agotados,
    (SELECT COUNT(*) FROM reservaciones WHERE estado <> 'Cancelada')                                              AS total_reservaciones,
    (SELECT COUNT(*) FROM mensajes_contacto WHERE estado <> 'Respondido')                                         AS mensajes_pendientes;

CREATE OR REPLACE VIEW vw_ranking_demanda_platos AS
SELECT
    p.id_plato,
    p.codigo_slug,
    p.nombre,
    c.nombre AS categoria,
    p.precio,
    p.stock_actual,
    COALESCE(SUM(CASE WHEN ped.cancelado = FALSE THEN dp.cantidad ELSE 0 END), 0)::INT            AS unidades_vendidas,
    COALESCE(SUM(CASE WHEN ped.cancelado = FALSE THEN dp.subtotal_linea ELSE 0 END), 0)::NUMERIC(10,2) AS recaudacion_total
FROM platos p
JOIN categorias_plato c ON c.id_categoria = p.id_categoria
LEFT JOIN detalle_pedidos dp ON dp.id_plato = p.id_plato
LEFT JOIN pedidos ped ON ped.id_pedido = dp.id_pedido
WHERE p.eliminado = FALSE
GROUP BY p.id_plato, p.codigo_slug, p.nombre, c.nombre, p.precio, p.stock_actual;
