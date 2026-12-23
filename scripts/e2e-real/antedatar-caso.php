<?php

declare(strict_types=1);

/**
 * Lleva el alta de un caso N días atrás, como si se hubiera cargado entonces: ninguna pantalla deja
 * elegir la fecha de alta, y las tareas que miran la antigüedad (el reclamo de facturas) la necesitan.
 * Uso: php antedatar-caso.php <dominio> <días>. Se corre desde la carpeta del backend, solo en la base e2e.
 */

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;

require getcwd().'/vendor/autoload.php';
$app = require getcwd().'/bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

if (preg_match('/^avalautoparts_e2e_[a-z0-9]{1,16}$/', DB::connection()->getDatabaseName()) !== 1) {
    fwrite(STDERR, 'No es una base e2e: no se toca.');
    exit(2);
}

[, $dominio, $dias] = $argv + [null, null, null];
if (! is_string($dominio) || ! is_numeric($dias)) {
    fwrite(STDERR, 'Uso: php antedatar-caso.php <dominio> <días>');
    exit(2);
}

$cambiados = DB::table('casos')
    ->whereIn('id', DB::table('vehiculos')->where('dominio', $dominio)->select('caso_id'))
    ->update(['fecha_alta' => now()->subDays((int) $dias)->toDateString()]);

if ($cambiados !== 1) {
    fwrite(STDERR, "Se esperaba un caso con el dominio {$dominio} y hubo {$cambiados}.");
    exit(1);
}
echo "Alta del {$dominio}: hace {$dias} días.\n";
