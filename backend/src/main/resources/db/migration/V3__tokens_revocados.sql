-- ============================================================================
-- PROYECTO: EL INTIPALKA - RESTAURANTE & VIÑEDOS
-- ARCHIVO:  V3__tokens_revocados.sql (Lista persistente de JTI revocados)
-- ============================================================================

CREATE TABLE tokens_revocados (
    jti          VARCHAR(64) PRIMARY KEY,
    expira_en    TIMESTAMPTZ NOT NULL,
    revocado_en  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_tokens_revocados_expira ON tokens_revocados(expira_en);
