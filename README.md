# 🎴 Juego de Preguntas por Categoría

Tablero de tarjetas de colores: cada columna es una categoría; al levantar una tarjeta se voltea y muestra
una pregunta al azar de esa categoría (con temporizador y respuesta opcional).

**Stack:** PHP 8 + Slim 4 · MySQL/MariaDB · HTML + CSS + JavaScript + jQuery

## Estructura

```
juego-preguntas/
├── composer.json          Dependencias (Slim 4 + Slim PSR-7)
├── database.sql           Crea la BD, tablas y datos de ejemplo
├── src/
│   ├── config.php         ← Datos de conexión a MySQL
│   ├── Database.php       Conexión PDO
│   └── routes.php         API REST
└── public/                (raíz web)
    ├── index.php          Arranque de Slim
    ├── .htaccess          Reescritura para Apache/XAMPP
    ├── index.html         Menú principal
    ├── juego.html         Tablero de juego
    ├── configuracion.html Ajustes + categorías
    ├── preguntas.html     Cargar / editar preguntas
    ├── css/estilos.css
    └── js/ (comun.js, menu.js, juego.js, configuracion.js, preguntas.js)
```

## Requisitos

- PHP 8.0 o superior con la extensión `pdo_mysql` (viene en XAMPP/Laragon)
- Composer — https://getcomposer.org
- MySQL 5.7+ o MariaDB 10.3+

## Pasos para levantarlo

### 1. Instalar dependencias
```bash
cd juego-preguntas
composer install
```

### 2. Crear la base de datos
Con phpMyAdmin: pestaña **Importar** → elige `database.sql` → Continuar.

O por consola:
```bash
mysql -u root -p < database.sql
```
> ⚠ El script borra y recrea las tablas. Úsalo solo para la instalación inicial.

### 3. Configurar la conexión
Edita `src/config.php` si tu MySQL no es `root` sin contraseña en `127.0.0.1:3306`.

### 4. Arrancar

**Opción A — servidor de PHP (la más simple):**
```bash
composer start
# equivale a: php -S localhost:8080 -t public public/index.php
```
Abre http://localhost:8080

**Opción B — XAMPP / Apache:**
1. Copia la carpeta `juego-preguntas` a `C:\xampp\htdocs\`
2. Asegúrate de que `mod_rewrite` esté activo (lo está por defecto en XAMPP)
3. Abre http://localhost/juego-preguntas/public/

La subcarpeta se detecta sola; no hay que configurar nada más.

## Cómo se usa

1. **Configurar** → título, tarjetas por categoría (1–8), segundos por pregunta (0 = sin límite),
   si se puede ver la respuesta y si se evitan preguntas repetidas. Ahí también se crean, renombran,
   ordenan, colorean o desactivan categorías.
2. **Preguntas** → alta una por una o **Carga rápida** pegando varias líneas:
   ```
   ¿Qué significa HTML? | HyperText Markup Language
   ¿Qué es Slim? | Un microframework de PHP
   Nombra un sistema operativo
   ```
3. **Jugar** → clic en una tarjeta → se voltea con la pregunta.
   - `Espacio` = ver respuesta · `Esc` = cerrar
   - Las tarjetas usadas quedan marcadas ✓ (se mantiene aunque recargues la página).
   - **Reiniciar** limpia la partida.

## API

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/config` | Ajustes del juego |
| PUT | `/api/config` | Guardar ajustes |
| GET | `/api/categorias?activas=1` | Listar categorías (con nº de preguntas) |
| POST | `/api/categorias` | Crear `{nombre, color}` |
| PUT | `/api/categorias/{id}` | Editar `{nombre, color, orden, activa}` |
| DELETE | `/api/categorias/{id}` | Eliminar (borra también sus preguntas) |
| GET | `/api/preguntas?categoria_id=` | Listar preguntas |
| GET | `/api/preguntas/aleatoria?categoria_id=&excluir=1,2` | Pregunta al azar |
| POST | `/api/preguntas` | Crear `{categoria_id, pregunta, respuesta}` |
| POST | `/api/preguntas/importar` | Carga masiva `{categoria_id, texto}` |
| PUT | `/api/preguntas/{id}` | Editar |
| DELETE | `/api/preguntas/{id}` | Eliminar |

## Problemas comunes

- **"Error de base de datos: SQLSTATE[HY000] [1049] Unknown database"** → no importaste `database.sql`.
- **"[1045] Access denied"** → usuario/contraseña incorrectos en `src/config.php`.
- **"could not find driver"** → activa `extension=pdo_mysql` en tu `php.ini`.
- **404 en `/api/...` con XAMPP** → entra por `/public/` y verifica que exista `public/.htaccess`.
- **Sin internet en el evento** → jQuery y la fuente vienen de CDN. Descarga `jquery-3.7.1.min.js`
  a `public/js/` y cambia el `<script src>` en los 4 HTML. Sin la fuente se usa una alternativa.
