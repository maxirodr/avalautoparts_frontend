import type { Ocupacion, RecepcionDelDia } from '../api/ocupacionApi'

/** Datos ficticios para las pruebas del predio. */
export const ocupacionDePrueba: Ocupacion = {
  resumen: {
    tope: 20,
    ocupados: 5,
    libres: 15,
    porcentaje_ocupado: 25,
    recibidos_hoy: 2,
    sin_identificar: 1,
  },
  predios: [
    {
      uuid: 'predio-1',
      nombre: 'Parque Industrial',
      tope: 20,
      ocupados: 5,
      libres: 15,
      porcentaje_ocupado: 25,
      zonas: [
        {
          uuid: 'zona-d',
          letra: 'D',
          nombre: null,
          tope: 20,
          ocupados: 5,
          libres: 15,
          sectores: [
            {
              uuid: 'sector-0',
              etiqueta: 'Descarga',
              es_provisorio: true,
              tope: null,
              ocupados: 1,
              libres: null,
              lleno: false,
            },
            {
              uuid: 'sector-1',
              etiqueta: 'D-1',
              es_provisorio: false,
              tope: 4,
              ocupados: 4,
              libres: 0,
              lleno: true,
            },
            {
              uuid: 'sector-2',
              etiqueta: 'D-2',
              es_provisorio: false,
              tope: 16,
              ocupados: 0,
              libres: 16,
              lleno: false,
            },
          ],
        },
      ],
    },
  ],
}

export const recepcionDelDiaDePrueba: RecepcionDelDia = {
  uuid: 'rec-1',
  recibida_at: '2026-12-01T10:00:00-03:00',
  recibida_por: 'Receptora Prueba',
  vehiculo: {
    uuid: 'caso-1',
    rp: 99001,
    dominio: 'ZZ999ZZ',
    marca: 'Volkswagen',
    modelo: 'Amarok',
  },
  ubicacion: 'Parque Industrial · D-1',
  apto: true,
  motivo_no_apto: null,
  falta_identificar: false,
  comentario: 'Bajó de la batea',
  diferencias: 2,
}
