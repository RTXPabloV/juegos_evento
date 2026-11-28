<?php
declare(strict_types=1);

use Psr\Http\Message\ServerRequestInterface as Request;
use Slim\Exception\HttpException;
use Slim\Factory\AppFactory;

// Con el servidor embebido de PHP (php -S), los archivos estáticos se sirven directo.
if (PHP_SAPI === 'cli-server') {
    $ruta = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
    if ($ruta !== '/' && is_file(__DIR__ . $ruta)) {
        return false;
    }
}

require __DIR__ . '/../vendor/autoload.php';
require __DIR__ . '/../src/Database.php';

$app = AppFactory::create();

// Detecta la subcarpeta automáticamente (ej. http://localhost/juego-preguntas/public en XAMPP)
$app->setBasePath(rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'])), '/'));

$app->addBodyParsingMiddleware();
$app->addRoutingMiddleware();

// Todos los errores se devuelven como JSON { "error": "..." }
$errores = $app->addErrorMiddleware(true, true, true);
$errores->setDefaultErrorHandler(function (Request $req, Throwable $e) use ($app) {
    $status = 500;
    $mensaje = $e->getMessage();

    if ($e instanceof ApiException || $e instanceof HttpException) {
        $status = $e->getCode() ?: 500;
    } elseif ($e instanceof PDOException) {
        $mensaje = 'Error de base de datos: ' . $e->getMessage();
    }

    $res = $app->getResponseFactory()->createResponse($status);
    $res->getBody()->write(json_encode(['error' => $mensaje], JSON_UNESCAPED_UNICODE));
    return $res->withHeader('Content-Type', 'application/json; charset=utf-8');
});

(require __DIR__ . '/../src/routes.php')($app);

$app->run();
