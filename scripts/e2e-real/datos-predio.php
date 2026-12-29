<?php

declare(strict_types=1);

/**
 * Un predio con lugares y vehículos por llegar, para las historias de Predio y Stock. Lo incluye `datos.php`
 * (ahí se verifica que la base sea la del runner). Todo inventado: dominios ZZ9xxZZ y RP desde 900001.
 * El RP 900007 es de la foto que el vendedor descarga: nadie más lo toca.
 */

use App\Models\User;
use App\Modules\Casos\Application\Actions\RegisterCasoAction;
use App\Modules\Casos\Application\Data\FichaCasoData;
use App\Modules\Casos\Application\Data\VehiculoData;
use App\Modules\Casos\Contracts\PiezaPedidaData;
use App\Modules\Casos\Domain\Enums\TipoCaso;
use App\Modules\Casos\Domain\Enums\Variante08;
use App\Modules\Casos\Domain\Models\Marca;
use App\Modules\Casos\Domain\Models\Modelo;
use App\Modules\Predio\Application\Actions\RecibirVehiculoAction;
use App\Modules\Predio\Application\Data\NuevaRecepcion;
use App\Modules\Predio\Domain\Models\Sector;
use App\Modules\Predio\Domain\Models\Ubicacion;
use App\Modules\Predio\Domain\Models\Zona;
use App\Modules\Tramites\Domain\Models\PiezaCatalogo;
use App\Shared\Auth\Actor;
use App\Shared\Auth\Origen;
use App\Shared\Secuencias\Secuencias;
use Illuminate\Support\Str;

$parque = Ubicacion::query()->where('nombre', 'Parque Industrial')->sole();
$zona = Zona::query()->create(['ubicacion_id' => $parque->id, 'letra' => 'D', 'nombre' => null, 'tope' => 20, 'activo' => true, 'orden' => 1]);
Sector::query()->create(['zona_id' => $zona->id, 'numero' => 1, 'es_provisorio' => false, 'tope' => 0, 'activo' => true]);
$d2 = Sector::query()->create(['zona_id' => $zona->id, 'numero' => 2, 'es_provisorio' => false, 'tope' => 15, 'activo' => true]);
Sector::query()->create(['zona_id' => $zona->id, 'nombre' => 'Descarga', 'es_provisorio' => true, 'activo' => true]);

app(Secuencias::class)->continuarDesde('rp', 900001);
$piezas = PiezaCatalogo::query()->orderBy('id')->limit(3)->get()
    ->map(fn (PiezaCatalogo $pieza): PiezaPedidaData => new PiezaPedidaData($pieza->uuid, recuperable: true))
    ->values()->all();
$actor = new Actor(User::query()->where('email', 'administracion@e2e.test')->sole(), Origen::sistema());

$casos = [
    ['ZZ901ZZ', TipoCaso::Ipv], ['ZZ902ZZ', TipoCaso::Formulario08], ['ZZ903ZZ', TipoCaso::Baja04d],
    ['ZZ904ZZ', TipoCaso::Ipv], ['ZZ905ZZ', TipoCaso::Ipv], ['ZZ906ZZ', TipoCaso::Ipv],
    ['ZZ907ZZ', TipoCaso::Ipv],
];
$casosPorDominio = [];
$marca = Marca::query()->create(['nombre' => 'Marca E2E']);
$modelo = Modelo::query()->create(['marca_id' => $marca->id, 'nombre' => 'Modelo E2E']);
foreach ($casos as [$dominio, $tipo]) {
    $caso = app(RegisterCasoAction::class)->execute(new FichaCasoData(
        tipoCaso: $tipo,
        variante08: $tipo->es08() ? Variante08::RecuperoRobo : null,
        companiaUuid: null,
        tramitadorUuid: null,
        numeroSiniestro: 'SIN-E2E-'.$dominio,
        vehiculo: new VehiculoData($dominio, $marca->id, $modelo->id, null, 2019, null, null, false, null, null, null, null, null),
        formularios: [],
        piezasPedidas: $tipo->es08() ? [] : $piezas,
        retiroProvinciaId: null,
        retiroLocalidad: null,
        datosRetiro: null,
        comentario: null,
    ), $actor);
    $casosPorDominio[$dominio] = $caso;
}

// RP 900006 y 900007 ya están en el predio, con sus piezas en el stock: la primera la vio el receptor.
foreach (['ZZ906ZZ', 'ZZ907ZZ'] as $dominio) {
    app(RecibirVehiculoAction::class)->execute(new NuevaRecepcion(
        uuid: Str::uuid7()->toString(),
        casoUuid: $casosPorDominio[$dominio]->uuid,
        sectorUuid: $d2->uuid,
        piezasConfirmadas: [$piezas[0]->piezaCatalogoUuid],
    ), User::query()->where('email', 'predio@e2e.test')->sole()->id);
}
