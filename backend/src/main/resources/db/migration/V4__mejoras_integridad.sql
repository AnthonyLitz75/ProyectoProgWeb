-- ============================================================================
-- MIGRACIÓN INCREMENTAL: Mejoras de integridad de stock, cupones e índices
-- ============================================================================

-- 1. Sincronizar pedidos históricos que ya estuvieran en etapa -1
UPDATE pedidos
SET cancelado = TRUE
WHERE etapa = -1 AND cancelado = FALSE;

-- 2. Endurecer el trigger de stock (quitar GREATEST para que CHECK >= 0 aborte sobreventas)
CREATE OR REPLACE FUNCTION fn_descontar_stock_detalle()
RETURNS TRIGGER AS $$
DECLARE
    v_es_historico BOOLEAN;
BEGIN
    SELECT es_historico INTO v_es_historico FROM pedidos WHERE id_pedido = NEW.id_pedido;
    IF NEW.id_plato IS NOT NULL AND COALESCE(v_es_historico, FALSE) = FALSE THEN
        UPDATE platos
        SET stock_actual = stock_actual - NEW.cantidad
        WHERE id_plato = NEW.id_plato;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 3. Limitar cupones porcentuales a un máximo de 100%
ALTER TABLE cupones
    ADD CONSTRAINT chk_cupones_percent_max
    CHECK ((tipo_descuento = 'percent' AND valor <= 100) OR tipo_descuento = 'fixed');

-- 4. Eliminar índices redundantes sobre columnas que ya tienen restricción UNIQUE
DROP INDEX IF EXISTS idx_platos_slug;
DROP INDEX IF EXISTS idx_pedidos_codigo;
DROP INDEX IF EXISTS idx_reservaciones_codigo;