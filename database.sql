-- =========================================================
--  Juego de Preguntas por Categoría - Base de datos MySQL
--  ¡OJO! Este script BORRA y vuelve a crear las tablas.
-- =========================================================
CREATE DATABASE IF NOT EXISTS juego_preguntas
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE juego_preguntas;

DROP TABLE IF EXISTS preguntas;
DROP TABLE IF EXISTS categorias;
DROP TABLE IF EXISTS configuracion;

CREATE TABLE categorias (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  nombre     VARCHAR(100) NOT NULL,
  color      CHAR(7)      NOT NULL DEFAULT '#5f2f66',
  orden      INT          NOT NULL DEFAULT 0,
  activa     TINYINT(1)   NOT NULL DEFAULT 1,
  creado_en  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE preguntas (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  categoria_id  INT  NOT NULL,
  pregunta      TEXT NOT NULL,
  respuesta     TEXT NULL,
  creado_en     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_preguntas_categoria
    FOREIGN KEY (categoria_id) REFERENCES categorias(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE configuracion (
  clave  VARCHAR(50)  PRIMARY KEY,
  valor  VARCHAR(255) NOT NULL
) ENGINE=InnoDB;

-- ---------- Configuración inicial ----------
INSERT INTO configuracion (clave, valor) VALUES
  ('titulo', 'Preguntas Relámpago'),
  ('cartas_por_categoria', '3'),
  ('tiempo_segundos', '30'),
  ('mostrar_respuesta', '1'),
  ('no_repetir', '1');

-- ---------- Categorías (las de tu boceto) ----------
INSERT INTO categorias (id, nombre, color, orden) VALUES
  (1, 'La Empresa',           '#5f2f66', 1),
  (2, 'GDG-Santa Cruz Evento', '#4a3b75', 2),
  (3, 'Nuestros Sistemas',    '#333300', 3),
  (4, 'Preguntas Relámpago',  '#5b2e2e', 4);

-- ---------- Preguntas de ejemplo (reemplázalas por las tuyas) ----------
INSERT INTO preguntas (categoria_id, pregunta, respuesta) VALUES
  (1, '¿En qué año se fundó nuestra empresa?', 'Completa con el año real'),
  (1, '¿Cuál es la misión de la empresa?', 'Completa con la misión real'),
  (1, '¿Qué tipo de negocios usan nuestro software?', 'Completa con los rubros reales'),
  (1, 'Nombra uno de los valores de la empresa.', NULL),
  (2, '¿Qué significa la sigla GDG?', 'Google Developer Groups'),
  (2, '¿En qué ciudad se realiza este evento GDG?', 'Santa Cruz de la Sierra'),
  (2, 'Menciona una tecnología de Google para desarrolladores.', 'Ej.: Android, Firebase, Flutter, Gemini, Google Cloud'),
  (2, '¿Qué es un DevFest?', 'Evento anual organizado por las comunidades GDG'),
  (3, '¿Cómo se llama nuestro sistema más vendido?', 'Completa con el nombre real'),
  (3, '¿Qué problema resuelve un sistema POS?', 'Gestiona ventas, caja e inventario en el punto de venta'),
  (3, 'Nombra un módulo que tengan nuestros sistemas.', NULL),
  (4, '¿Qué significa HTML?', 'HyperText Markup Language'),
  (4, '¿Qué significa SQL?', 'Structured Query Language'),
  (4, '¿Qué lenguaje se ejecuta en el navegador además de HTML y CSS?', 'JavaScript'),
  (4, '¿Qué significa API?', 'Application Programming Interface'),
  (4, '¿Cuántos bits tiene un byte?', '8');
