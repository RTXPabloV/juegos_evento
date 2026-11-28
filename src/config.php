<?php
// Datos de conexión a MySQL. Cámbialos aquí o usa variables de entorno.
// (XAMPP por defecto: usuario root sin contraseña)
return [
    'host' => getenv('DB_HOST') ?: '127.0.0.1',
    'port' => (int) (getenv('DB_PORT') ?: 3307),
    'name' => getenv('DB_NAME') ?: 'juego_preguntas',
    'user' => getenv('DB_USER') ?: 'root',
    'pass' => getenv('DB_PASS') !== false ? getenv('DB_PASS') : '',
];
