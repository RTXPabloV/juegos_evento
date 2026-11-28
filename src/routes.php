<?php
declare(strict_types=1);

use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Slim\App;
use Slim\Routing\RouteCollectorProxy;

// ---------------------------------------------------------------
//  Helpers
// ---------------------------------------------------------------
function json(Response $res, mixed $data, int $status = 200): Response
{
    $res->getBody()->write(json_encode($data, JSON_UNESCAPED_UNICODE));
    return $res->withHeader('Content-Type', 'application/json; charset=utf-8')->withStatus($status);
}

function cuerpo(Request $req): array
{
    $b = $req->getParsedBody();
    return is_array($b) ? $b : [];
}

function requerido(array $d, string $campo, string $etiqueta): string
{
    $v = trim((string) ($d[$campo] ?? ''));
    if ($v === '') {
        throw new ApiException("El campo \"$etiqueta\" es obligatorio.", 422);
    }
    return $v;
}

function validarColor(string $c): string
{
    if (!preg_match('/^#[0-9a-fA-F]{6}$/', $c)) {
        throw new ApiException('El color debe tener el formato #RRGGBB.', 422);
    }
    return strtolower($c);
}

function existeOFalla(PDO $db, string $tabla, int $id, string $nombre): void
{
    $st = $db->prepare("SELECT 1 FROM $tabla WHERE id = ?");
    $st->execute([$id]);
    if (!$st->fetchColumn()) {
        throw new ApiException("$nombre no encontrada.", 404);
    }
}

// Ajustes del juego: clave => [tipo, valor por defecto, min, max]
const CONFIG_CAMPOS = [
    'titulo'               => ['string', 'Preguntas Relámpago', 1, 100],
    'cartas_por_categoria' => ['int', 3, 1, 8],
    'tiempo_segundos'      => ['int', 30, 0, 600],
    'mostrar_respuesta'    => ['bool', true, null, null],
    'no_repetir'           => ['bool', true, null, null],
];

function leerConfig(PDO $db): array
{
    $filas = $db->query('SELECT clave, valor FROM configuracion')->fetchAll(PDO::FETCH_KEY_PAIR);
    $cfg = [];
    foreach (CONFIG_CAMPOS as $clave => [$tipo, $defecto]) {
        $v = $filas[$clave] ?? $defecto;
        $cfg[$clave] = match ($tipo) {
            'int'  => (int) $v,
            'bool' => (bool) (int) $v,
            default => (string) $v,
        };
    }
    return $cfg;
}

// ---------------------------------------------------------------
//  Rutas
// ---------------------------------------------------------------
return function (App $app): void {

    // Menú principal
    $app->get('/', function (Request $req, Response $res) {
        $res->getBody()->write((string) file_get_contents(__DIR__ . '/../public/index.html'));
        return $res->withHeader('Content-Type', 'text/html; charset=utf-8');
    });

    $app->group('/api', function (RouteCollectorProxy $api) {

        // ===================== CONFIGURACIÓN =====================
        $api->get('/config', fn (Request $req, Response $res) => json($res, leerConfig(Database::get())));

        $api->put('/config', function (Request $req, Response $res) {
            $db = Database::get();
            $d = cuerpo($req);
            $st = $db->prepare('REPLACE INTO configuracion (clave, valor) VALUES (?, ?)');

            foreach (CONFIG_CAMPOS as $clave => [$tipo, , $min, $max]) {
                if (!array_key_exists($clave, $d)) {
                    continue;
                }
                $v = $d[$clave];
                if ($tipo === 'int') {
                    $v = (int) $v;
                    if ($v < $min || $v > $max) {
                        throw new ApiException("\"$clave\" debe estar entre $min y $max.", 422);
                    }
                } elseif ($tipo === 'bool') {
                    $v = filter_var($v, FILTER_VALIDATE_BOOLEAN) ? 1 : 0;
                } else {
                    $v = trim((string) $v);
                    if (mb_strlen($v) < $min || mb_strlen($v) > $max) {
                        throw new ApiException("\"$clave\" debe tener entre $min y $max caracteres.", 422);
                    }
                }
                $st->execute([$clave, (string) $v]);
            }
            return json($res, leerConfig($db));
        });

        // ===================== CATEGORÍAS =====================
        $api->get('/categorias', function (Request $req, Response $res) {
            $soloActivas = ($req->getQueryParams()['activas'] ?? '') === '1';
            $sql = 'SELECT c.id, c.nombre, c.color, c.orden, c.activa,
                           (SELECT COUNT(*) FROM preguntas p WHERE p.categoria_id = c.id) AS total_preguntas
                    FROM categorias c'
                 . ($soloActivas ? ' WHERE c.activa = 1' : '')
                 . ' ORDER BY c.orden, c.id';
            $filas = Database::get()->query($sql)->fetchAll();
            foreach ($filas as &$f) {
                $f['activa'] = (bool) $f['activa'];
                $f['total_preguntas'] = (int) $f['total_preguntas'];
            }
            return json($res, $filas);
        });

        $api->post('/categorias', function (Request $req, Response $res) {
            $db = Database::get();
            $d = cuerpo($req);
            $nombre = requerido($d, 'nombre', 'Nombre');
            $color = validarColor((string) ($d['color'] ?? '#5f2f66'));
            $orden = isset($d['orden']) && $d['orden'] !== ''
                ? (int) $d['orden']
                : (int) $db->query('SELECT COALESCE(MAX(orden), 0) + 1 FROM categorias')->fetchColumn();

            $db->prepare('INSERT INTO categorias (nombre, color, orden) VALUES (?, ?, ?)')
               ->execute([$nombre, $color, $orden]);
            return json($res, ['id' => (int) $db->lastInsertId(), 'mensaje' => 'Categoría creada.'], 201);
        });

        $api->put('/categorias/{id:\d+}', function (Request $req, Response $res, array $args) {
            $db = Database::get();
            $id = (int) $args['id'];
            existeOFalla($db, 'categorias', $id, 'Categoría');
            $d = cuerpo($req);

            $db->prepare('UPDATE categorias SET nombre = ?, color = ?, orden = ?, activa = ? WHERE id = ?')
               ->execute([
                   requerido($d, 'nombre', 'Nombre'),
                   validarColor((string) ($d['color'] ?? '')),
                   (int) ($d['orden'] ?? 0),
                   filter_var($d['activa'] ?? true, FILTER_VALIDATE_BOOLEAN) ? 1 : 0,
                   $id,
               ]);
            return json($res, ['mensaje' => 'Categoría actualizada.']);
        });

        $api->delete('/categorias/{id:\d+}', function (Request $req, Response $res, array $args) {
            $db = Database::get();
            $id = (int) $args['id'];
            existeOFalla($db, 'categorias', $id, 'Categoría');
            $db->prepare('DELETE FROM categorias WHERE id = ?')->execute([$id]); // borra sus preguntas (CASCADE)
            return json($res, ['mensaje' => 'Categoría eliminada.']);
        });

        // ===================== PREGUNTAS =====================
        $api->get('/preguntas', function (Request $req, Response $res) {
            $catId = (int) ($req->getQueryParams()['categoria_id'] ?? 0);
            $sql = 'SELECT p.id, p.categoria_id, p.pregunta, p.respuesta, c.nombre AS categoria, c.color
                    FROM preguntas p JOIN categorias c ON c.id = p.categoria_id'
                 . ($catId ? ' WHERE p.categoria_id = ?' : '')
                 . ' ORDER BY c.orden, c.id, p.id';
            $st = Database::get()->prepare($sql);
            $st->execute($catId ? [$catId] : []);
            return json($res, $st->fetchAll());
        });

        // Pregunta al azar de una categoría (para el juego)
        $api->get('/preguntas/aleatoria', function (Request $req, Response $res) {
            $q = $req->getQueryParams();
            $catId = (int) ($q['categoria_id'] ?? 0);
            if (!$catId) {
                throw new ApiException('Falta categoria_id.', 422);
            }
            $excluir = array_values(array_filter(array_map('intval', explode(',', (string) ($q['excluir'] ?? '')))));

            $sql = 'SELECT id, categoria_id, pregunta, respuesta FROM preguntas WHERE categoria_id = ?';
            if ($excluir) {
                $sql .= ' AND id NOT IN (' . implode(',', array_fill(0, count($excluir), '?')) . ')';
            }
            $sql .= ' ORDER BY RAND() LIMIT 1';

            $st = Database::get()->prepare($sql);
            $st->execute([$catId, ...$excluir]);
            $p = $st->fetch();
            if (!$p) {
                throw new ApiException('No quedan preguntas disponibles en esta categoría.', 404);
            }
            return json($res, $p);
        });

        $api->post('/preguntas', function (Request $req, Response $res) {
            $db = Database::get();
            $d = cuerpo($req);
            $catId = (int) ($d['categoria_id'] ?? 0);
            existeOFalla($db, 'categorias', $catId, 'Categoría');
            $respuesta = trim((string) ($d['respuesta'] ?? ''));

            $db->prepare('INSERT INTO preguntas (categoria_id, pregunta, respuesta) VALUES (?, ?, ?)')
               ->execute([$catId, requerido($d, 'pregunta', 'Pregunta'), $respuesta !== '' ? $respuesta : null]);
            return json($res, ['id' => (int) $db->lastInsertId(), 'mensaje' => 'Pregunta guardada.'], 201);
        });

        // Carga masiva: una pregunta por línea, "pregunta | respuesta"
        $api->post('/preguntas/importar', function (Request $req, Response $res) {
            $db = Database::get();
            $d = cuerpo($req);
            $catId = (int) ($d['categoria_id'] ?? 0);
            existeOFalla($db, 'categorias', $catId, 'Categoría');

            $lineas = preg_split('/\R/u', (string) ($d['texto'] ?? ''));
            $st = $db->prepare('INSERT INTO preguntas (categoria_id, pregunta, respuesta) VALUES (?, ?, ?)');
            $total = 0;

            $db->beginTransaction();
            try {
                foreach ($lineas as $linea) {
                    $partes = array_map('trim', explode('|', $linea, 2));
                    if ($partes[0] === '') {
                        continue;
                    }
                    $resp = $partes[1] ?? '';
                    $st->execute([$catId, $partes[0], $resp !== '' ? $resp : null]);
                    $total++;
                }
                $db->commit();
            } catch (Throwable $e) {
                $db->rollBack();
                throw $e;
            }

            if ($total === 0) {
                throw new ApiException('No se encontró ninguna pregunta en el texto.', 422);
            }
            return json($res, ['total' => $total, 'mensaje' => "Se importaron $total preguntas."], 201);
        });

        $api->put('/preguntas/{id:\d+}', function (Request $req, Response $res, array $args) {
            $db = Database::get();
            $id = (int) $args['id'];
            existeOFalla($db, 'preguntas', $id, 'Pregunta');
            $d = cuerpo($req);
            $catId = (int) ($d['categoria_id'] ?? 0);
            existeOFalla($db, 'categorias', $catId, 'Categoría');
            $respuesta = trim((string) ($d['respuesta'] ?? ''));

            $db->prepare('UPDATE preguntas SET categoria_id = ?, pregunta = ?, respuesta = ? WHERE id = ?')
               ->execute([$catId, requerido($d, 'pregunta', 'Pregunta'), $respuesta !== '' ? $respuesta : null, $id]);
            return json($res, ['mensaje' => 'Pregunta actualizada.']);
        });

        $api->delete('/preguntas/{id:\d+}', function (Request $req, Response $res, array $args) {
            $db = Database::get();
            $id = (int) $args['id'];
            existeOFalla($db, 'preguntas', $id, 'Pregunta');
            $db->prepare('DELETE FROM preguntas WHERE id = ?')->execute([$id]);
            return json($res, ['mensaje' => 'Pregunta eliminada.']);
        });
    });
};
