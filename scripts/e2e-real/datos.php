<?php

declare(strict_types=1);

/**
 * Datos que ninguna pantalla puede crear todavía (los emiten módulos que faltan): avisos para dos
 * personas y un texto de aviso. Usa los contratos y modelos de Avisos, solo sobre la base del runner.
 * Se corre desde la carpeta del backend, después de sembrar. Todo inventado.
 */

use App\Models\User;
use App\Modules\Avisos\Contracts\Avisador;
use App\Modules\Avisos\Contracts\AvisoParaPersonas;
use App\Modules\Avisos\Contracts\RegistroMensajesPreseteados;
use App\Modules\Avisos\Contracts\SujetoDelAviso;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

require getcwd().'/vendor/autoload.php';
$app = require getcwd().'/bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

if (preg_match('/^avalautoparts_e2e_[a-z0-9]{1,16}$/', DB::connection()->getDatabaseName()) !== 1) {
    fwrite(STDERR, 'No es una base e2e: no se toca.');
    exit(2);
}

$personas = User::query()->whereIn('email', ['vendedor@e2e.test', 'sistema@e2e.test'])->pluck('id');
$userIds = array_values($personas->map(fn (mixed $id): int => (int) $id)->all());
foreach (['primero', 'segundo', 'tercero'] as $cual) {
    app(Avisador::class)->avisar(new AvisoParaPersonas(
        tipo: 'prueba_e2e',
        titulo: "Aviso de prueba {$cual}",
        cuerpo: "Este es el {$cual} de los avisos de prueba.",
        userIds: $userIds,
        idempotencyKey: "prueba_e2e:{$cual}",
        sujeto: new SujetoDelAviso('prueba', (string) Str::uuid()),
    ));
}

DB::table('plantillas_aviso')->insert([
    'uuid' => (string) Str::uuid(),
    'tipo_aviso' => 'prueba_e2e',
    'nombre' => 'Aviso de prueba al tramitador',
    'canal' => 'email',
    'asunto' => 'Novedades del {dominio}',
    'cuerpo' => 'Hola, el vehículo {dominio} tiene novedades.',
    'activo' => true,
    'created_at' => now(),
    'updated_at' => now(),
]);

require __DIR__.'/datos-predio.php';
// Un texto de los que trae la importación del sistema actual, por la misma puerta: sin él no sale nada a la compañía.
app(RegistroMensajesPreseteados::class)->registrarMensajePreseteado('Documentación recibida', 'Hola, recibimos la documentación del vehículo {dominio}.');
