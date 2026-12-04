-- =====================================================================
--  Sistema de Gestión de Recorridos Turísticos
--  Script SQL de creación de la base de datos y su tabla
--  Compatible con MySQL 8.x (y con TiDB Cloud para la versión publicada)
-- =====================================================================

CREATE DATABASE IF NOT EXISTS recorridos_turisticos
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE recorridos_turisticos;

-- Si necesitas empezar desde cero, quita el comentario de la siguiente línea:
-- DROP TABLE IF EXISTS recorridos;

CREATE TABLE IF NOT EXISTS recorridos (
  id          INT AUTO_INCREMENT PRIMARY KEY,   -- Identificador, llave primaria y autoincremental
  nombre      VARCHAR(150)  NOT NULL,           -- Nombre del recorrido
  destino     VARCHAR(100)  NOT NULL,           -- Lugar o ciudad que se visita
  guia        VARCHAR(100)  NOT NULL,           -- Guía responsable del recorrido
  duracion    INT           NOT NULL,           -- Duración en horas
  precio      DECIMAL(10,2) NOT NULL,           -- Precio por persona en MXN
  cupo        INT           NOT NULL,           -- Lugares disponibles
  reservados  INT           NOT NULL DEFAULT 0, -- Lugares ya reservados (reto adicional)

  -- Reglas que también protege la base de datos (MySQL 8.0.16 o superior)
  CONSTRAINT chk_duracion   CHECK (duracion BETWEEN 1 AND 240),
  CONSTRAINT chk_precio     CHECK (precio >= 0),
  CONSTRAINT chk_cupo       CHECK (cupo >= 0),
  CONSTRAINT chk_reservados CHECK (reservados >= 0),

  -- Evita registros duplicados: no puede repetirse el mismo recorrido en el mismo destino
  CONSTRAINT uq_recorrido UNIQUE (nombre, destino)
);

-- Consulta de verificación
SELECT * FROM recorridos;
