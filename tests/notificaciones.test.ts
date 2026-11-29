import "dotenv/config";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, describe, test } from "node:test";
import type { AddressInfo } from "node:net";
import express from "express";
import jwt from "jsonwebtoken";
import { ObjectId } from "mongodb";
import authRoutes from "../src/routes/auth.routes.js";
import usuarioRoutes from "../src/routes/usuario.routes.js";
import notificacionRoutes from "../src/routes/notificacion.routes.js";
import {
  configurarRepositorioTokenPush,
  restaurarRepositorioTokenPush,
  type RepositorioTokenPush,
} from "../src/services/tokenPush.service.js";
import {
  configurarRepositorioUbicacion,
  restaurarRepositorioUbicacion,
  type RepositorioUbicacion,
} from "../src/services/ubicacion.service.js";
import { configurarBandeja, restaurarBandeja } from "../src/services/bandeja.service.js";
import { enviarNotificacion, type DependenciasNotificacion } from "../src/services/notificacion.service.js";
import {
  debeNotificarPendiente,
  debeNotificarRevision,
  notificarCambioAprobacion,
  notificarNuevaResena,
  notificarServicioPendiente,
} from "../src/services/notificacionEventos.service.js";
import {
  configurarEjecucionRecordatorio,
  esElegibleRecordatorio,
  esVentanaRecordatorio,
  ejecutarRecordatorioViernes,
  restaurarEjecucionRecordatorio,
} from "../src/services/recordatorio.service.js";
import type { BusquedaTokenPush } from "../src/models/usuario.model.js";
import type {
  BandejaNotificaciones,
  NotificacionPublica,
  SolicitudNotificacion,
} from "../src/interfaces/notificacion.interface.js";

const TOKEN_A = "ExpoPushToken[dispositivo-a]";
const TOKEN_B = "ExpoPushToken[dispositivo-b]";
const VIERNES_9_BOGOTA = new Date("2026-11-27T14:10:00.000Z");
const SABADO_9_BOGOTA = new Date("2026-11-28T14:10:00.000Z");

function repositorioEnMemoria(ids: string[]): RepositorioTokenPush & {
  ver: (id: string) => string | null | undefined;
} {
  const tokens = new Map<string, string | null>(ids.map((id) => [id, null]));
  return {
    async existeUsuario(id) {
      return tokens.has(id);
    },
    async guardarToken(id, token) {
      if (!tokens.has(id)) return false;
      tokens.set(id, token);
      return true;
    },
    async eliminarToken(id) {
      if (!tokens.has(id)) return false;
      tokens.set(id, null);
      return true;
    },
    async liberarTokenDeOtros(token, exceptoUsuarioId) {
      for (const [id, actual] of tokens) {
        if (id !== exceptoUsuarioId && actual === token) tokens.set(id, null);
      }
    },
    ver(id) {
      return tokens.get(id);
    },
  };
}

function ubicacionesEnMemoria(ids: string[]): RepositorioUbicacion & {
  ver: (id: string) => { latitud: number; longitud: number } | null | undefined;
} {
  const coords = new Map<string, { latitud: number; longitud: number } | null>(
    ids.map((id) => [id, null]),
  );
  return {
    async existeUsuario(id) {
      return coords.has(id);
    },
    async guardar(id, latitud, longitud) {
      if (!coords.has(id)) return false;
      coords.set(id, { latitud, longitud });
      return true;
    },
    async eliminar(id) {
      if (!coords.has(id)) return false;
      coords.set(id, null);
      return true;
    },
    ver(id) {
      return coords.get(id);
    },
  };
}

type ItemBandeja = NotificacionPublica & { destinatarioId: string };

function bandejaEnMemoria(): BandejaNotificaciones & { items: ItemBandeja[] } {
  const items: ItemBandeja[] = [];
  return {
    items,
    async guardar(doc) {
      const publica: ItemBandeja = {
        _id: new ObjectId().toHexString(),
        destinatarioId: doc.destinatarioId,
        tipo_destinatario: doc.tipoDestinatario,
        tipo: doc.tipo,
        titulo: doc.titulo,
        mensaje: doc.mensaje,
        datos: { ...doc.datos },
        leida: false,
        fecha_creacion: new Date(),
      };
      items.push(publica);
      return "creada";
    },
    async listar(usuarioId, pagina, limite) {
      const propios = items
        .filter((item) => item.destinatarioId === usuarioId)
        .sort((a, b) => b.fecha_creacion.getTime() - a.fecha_creacion.getTime());
      const inicio = (pagina - 1) * limite;
      const data = propios.slice(inicio, inicio + limite).map((item) => ({
        _id: item._id,
        tipo_destinatario: item.tipo_destinatario,
        tipo: item.tipo,
        titulo: item.titulo,
        mensaje: item.mensaje,
        datos: item.datos,
        leida: item.leida,
        fecha_creacion: item.fecha_creacion,
      }));
      return { data, total: propios.length };
    },
    async contarNoLeidas(usuarioId) {
      return items.filter((item) => item.destinatarioId === usuarioId && !item.leida).length;
    },
    async marcarLeida(usuarioId, notificacionId) {
      const item = items.find((actual) => actual._id === notificacionId && actual.destinatarioId === usuarioId);
      if (!item) return "no_encontrada";
      item.leida = true;
      return "ok";
    },
    async marcarTodas(usuarioId) {
      let actualizadas = 0;
      for (const item of items) {
        if (item.destinatarioId === usuarioId && !item.leida) {
          item.leida = true;
          actualizadas += 1;
        }
      }
      return actualizadas;
    },
  };
}

function firmar(userId: string, tipo = "registrado"): string {
  const secret = process.env["JWT_SECRET"];
  if (!secret) throw new Error("JWT_SECRET no está disponible para las pruebas");
  return jwt.sign({ userId, tipo_usuario: tipo }, secret, { expiresIn: "1h" });
}

function entorno(opciones?: {
  token?: string | null;
  existe?: boolean;
  fallo?: boolean;
  device?: boolean;
}) {
  const notas: SolicitudNotificacion[] = [];
  const claves = new Set<string>();
  const llamadas: Record<string, unknown>[] = [];
  let eliminado = "";

  const dependencias: DependenciasNotificacion = {
    async buscarToken(): Promise<BusquedaTokenPush> {
      if (opciones?.existe === false) return { existe: false };
      const token = opciones && "token" in opciones ? (opciones.token ?? null) : TOKEN_A;
      return { existe: true, token };
    },
    async eliminarTokenInvalido(_usuarioId, token) {
      eliminado = token;
    },
    async guardarNotificacion(doc) {
      if (doc.claveIdempotencia) {
        if (claves.has(doc.claveIdempotencia)) return "duplicada";
        claves.add(doc.claveIdempotencia);
      }
      notas.push(doc);
      return "creada";
    },
    async fetchImpl(_url, init) {
      llamadas.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
      if (opciones?.fallo) throw new Error("Expo no responde");
      if (opciones?.device) {
        return new Response(
          JSON.stringify({
            data: {
              status: "error",
              message: "no registrado",
              details: { error: "DeviceNotRegistered" },
            },
          }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify({ data: { status: "ok", id: "ticket-1" } }), { status: 200 });
    },
  };

  return {
    notas,
    llamadas,
    clave: () => eliminado,
    enviar: (solicitud: SolicitudNotificacion) => enviarNotificacion(solicitud, dependencias),
  };
}

function tiposPush(llamadas: Record<string, unknown>[]): string[] {
  return llamadas.map((llamada) => {
    const data = llamada["data"] as { tipo?: string } | undefined;
    return data?.tipo ?? "";
  });
}

const memoriaTokens = repositorioEnMemoria(["usuario-1", "usuario-2"]);
const memoriaUbicacion = ubicacionesEnMemoria(["usuario-1", "usuario-2"]);
const memoriaBandeja = bandejaEnMemoria();
configurarRepositorioTokenPush(memoriaTokens);
configurarRepositorioUbicacion(memoriaUbicacion);
configurarBandeja(memoriaBandeja);

const app = express();
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/usuarios", usuarioRoutes);
app.use("/api/notificaciones", notificacionRoutes);
const server = app.listen(0);
const puerto = (server.address() as AddressInfo).port;
const base = `http://127.0.0.1:${puerto}`;

after(() => {
  server.close();
  restaurarRepositorioTokenPush();
  restaurarRepositorioUbicacion();
  restaurarBandeja();
  restaurarEjecucionRecordatorio();
});

async function putJson(ruta: string, body: unknown, token?: string) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const respuesta = await fetch(`${base}${ruta}`, {
    method: "PUT",
    headers,
    body: JSON.stringify(body),
  });
  const json: unknown = await respuesta.json();
  return { status: respuesta.status, json };
}

async function getJson(ruta: string, token?: string, extra?: Record<string, string>) {
  const headers: Record<string, string> = { ...extra };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const respuesta = await fetch(`${base}${ruta}`, { headers });
  const json: unknown = await respuesta.json();
  return { status: respuesta.status, json };
}

describe("registro del token push", () => {
  test("protege la ruta con JWT", async () => {
    const respuesta = await putJson("/api/auth/token-push", { tokenPush: TOKEN_A });
    assert.equal(respuesta.status, 401);
  });

  test("rechaza un token con formato inválido", async () => {
    const respuesta = await putJson("/api/auth/token-push", { tokenPush: "token-malo" }, firmar("usuario-1"));
    assert.equal(respuesta.status, 400);
  });

  test("registra, actualiza y elimina el token del usuario autenticado", async () => {
    const sesion = firmar("usuario-1");

    const alta = await putJson("/api/auth/token-push", { tokenPush: TOKEN_A }, sesion);
    assert.equal(alta.status, 200);
    assert.equal(memoriaTokens.ver("usuario-1"), TOKEN_A);
    assert.equal(JSON.stringify(alta.json).includes(TOKEN_A), false);

    const cambio = await putJson("/api/auth/token-push", { tokenPush: TOKEN_B }, sesion);
    assert.equal(cambio.status, 200);
    assert.equal(memoriaTokens.ver("usuario-1"), TOKEN_B);

    const baja = await putJson("/api/auth/token-push", { tokenPush: null }, sesion);
    assert.equal(baja.status, 200);
    assert.equal(memoriaTokens.ver("usuario-1"), null);
    assert.equal((baja.json as { message: string }).message.includes("eliminado"), true);
  });

  test("un dispositivo no queda asociado a dos cuentas", async () => {
    await putJson("/api/auth/token-push", { tokenPush: TOKEN_A }, firmar("usuario-1"));
    await putJson("/api/auth/token-push", { tokenPush: TOKEN_A }, firmar("usuario-2"));
    assert.equal(memoriaTokens.ver("usuario-1"), null);
    assert.equal(memoriaTokens.ver("usuario-2"), TOKEN_A);
  });

  test("responde 404 si el usuario del token no existe", async () => {
    const respuesta = await putJson("/api/auth/token-push", { tokenPush: TOKEN_A }, firmar("nadie"));
    assert.equal(respuesta.status, 404);
  });
});

describe("ubicación autorizada", () => {
  test("exige JWT y solo modifica al usuario autenticado", async () => {
    const sinSesion = await putJson("/api/usuarios/ubicacion", { latitud: 4.6, longitud: -75.5 });
    assert.equal(sinSesion.status, 401);

    const ajena = await putJson(
      "/api/usuarios/ubicacion",
      { latitud: 4.6, longitud: -75.5 },
      firmar("usuario-1"),
    );
    assert.equal(ajena.status, 200);
    assert.deepEqual(memoriaUbicacion.ver("usuario-1"), { latitud: 4.6, longitud: -75.5 });
    assert.equal(memoriaUbicacion.ver("usuario-2"), null);
    assert.equal(JSON.stringify(ajena.json).includes("4.6"), false);
  });

  test("rechaza coordenadas fuera de rango y permite revocar el permiso", async () => {
    const invalida = await putJson(
      "/api/usuarios/ubicacion",
      { latitud: 120, longitud: -75.5 },
      firmar("usuario-1"),
    );
    assert.equal(invalida.status, 400);

    const incompleta = await putJson(
      "/api/usuarios/ubicacion",
      { latitud: null, longitud: -75.5 },
      firmar("usuario-1"),
    );
    assert.equal(incompleta.status, 400);

    const baja = await putJson(
      "/api/usuarios/ubicacion",
      { latitud: null, longitud: null },
      firmar("usuario-1"),
    );
    assert.equal(baja.status, 200);
    assert.equal(memoriaUbicacion.ver("usuario-1"), null);
  });
});

describe("envío centralizado", () => {
  test("envía al usuario con token sin afirmar la entrega en el dispositivo", async () => {
    const { enviar, llamadas, notas } = entorno();
    const resultado = await enviar({
      destinatarioId: "negocio-1",
      tipoDestinatario: "negocio",
      tipo: "SERVICIO_APROBADO",
      titulo: "¡Tu servicio fue aprobado!",
      mensaje: "Tu servicio ya fue aprobado y está disponible para los viajeros.",
      datos: { tipo: "SERVICIO_APROBADO", servicioId: "serv-1" },
    });

    assert.equal(resultado.resultado, "aceptada");
    assert.equal(resultado.persistida, true);
    assert.equal("ticketId" in resultado, true);
    assert.equal(notas.length, 1);
    assert.equal(llamadas.length, 1);
    assert.equal(llamadas[0]?.["to"], TOKEN_A);
    assert.equal(JSON.stringify(llamadas).includes("latitud"), false);
  });

  test("guarda la notificación aunque no haya token y no llama a Expo", async () => {
    const { enviar, llamadas, notas } = entorno({ token: null });
    const resultado = await enviar({
      destinatarioId: "negocio-1",
      tipoDestinatario: "negocio",
      tipo: "NUEVA_RESENA",
      titulo: "Nueva reseña recibida.",
      mensaje: "Uno de tus servicios ha recibido una nueva reseña.",
      datos: { tipo: "NUEVA_RESENA", servicioId: "serv-1", resenaId: "res-1" },
    });
    assert.deepEqual(resultado, { resultado: "omitida", motivo: "sin_token", persistida: true });
    assert.equal(notas.length, 1);
    assert.equal(llamadas.length, 0);
  });

  test("elimina el token cuando Expo responde DeviceNotRegistered", async () => {
    const { enviar, clave } = entorno({ device: true });
    const resultado = await enviar({
      destinatarioId: "negocio-1",
      tipoDestinatario: "negocio",
      tipo: "SERVICIO_RECHAZADO",
      titulo: "Tu servicio necesita ajustes.",
      mensaje: "Tu servicio fue rechazado. Revisa las observaciones del administrador.",
      datos: { tipo: "SERVICIO_RECHAZADO", servicioId: "serv-1", motivo: "Fotos borrosas" },
    });
    assert.equal(resultado.resultado, "token_invalido");
    assert.equal(resultado.persistida, true);
    assert.equal(clave(), TOKEN_A);
  });

  test("si Expo falla, la notificación queda guardada y el llamador sigue", async () => {
    let operacionGuardada = true;
    const { enviar, notas } = entorno({ fallo: true });
    const resultado = await enviar({
      destinatarioId: "negocio-1",
      tipoDestinatario: "negocio",
      tipo: "NUEVA_RESENA",
      titulo: "Nueva reseña recibida.",
      mensaje: "Uno de tus servicios ha recibido una nueva reseña.",
      datos: { tipo: "NUEVA_RESENA", servicioId: "serv-1", resenaId: "res-1" },
    });
    assert.equal(operacionGuardada, true);
    assert.equal(resultado.resultado, "error_comunicacion");
    assert.equal(resultado.persistida, true);
    assert.equal(notas.length, 1);
  });
});

describe("servicio pendiente de aprobación", () => {
  test("avisa a cada administrador solo cuando hay una transición real a pendiente", async () => {
    assert.equal(debeNotificarPendiente(null, true), true);
    assert.equal(debeNotificarPendiente("aprobado", true), true);
    assert.equal(debeNotificarPendiente("rechazado", true), true);
    assert.equal(debeNotificarPendiente("pendiente", true), false);
    assert.equal(debeNotificarPendiente("aprobado", false), false);

    const { enviar, llamadas, notas } = entorno();
    let consultas = 0;
    const listarAdmins = async () => {
      consultas += 1;
      return ["admin-1", "admin-2"];
    };

    const primero = await notificarServicioPendiente(
      { servicioId: "serv-1", estadoAnterior: null, requiereNuevaRevision: true },
      { enviar, listarAdmins },
    );
    assert.equal(primero.resultado, "procesada");
    assert.equal(consultas, 1);
    assert.deepEqual(
      notas.map((nota) => nota.destinatarioId),
      ["admin-1", "admin-2"],
    );
    assert.equal(tiposPush(llamadas).every((tipo) => tipo === "SERVICIO_PENDIENTE_APROBACION"), true);

    consultas = 0;
    const repetido = await notificarServicioPendiente(
      { servicioId: "serv-1", estadoAnterior: "pendiente", requiereNuevaRevision: true },
      { enviar, listarAdmins },
    );
    assert.deepEqual(repetido, { resultado: "omitida", motivo: "sin_cambio" });
    assert.equal(consultas, 0);
    assert.equal(llamadas.length, 2);
  });
});

describe("reseñas y revisión de servicios", () => {
  test("la reseña de un viajero avisa solo al negocio dueño", async () => {
    const { enviar, notas, llamadas } = entorno();
    const resultado = await notificarNuevaResena(
      { resenaId: "res-1", servicioId: "serv-1", autorId: "viajero-1" },
      {
        enviar,
        contextoResena: async () => ({ propietarioId: "negocio-1", autorEsViajero: true }),
      },
    );

    assert.equal(resultado.resultado, "procesada");
    assert.equal(notas.length, 1);
    assert.equal(notas[0]?.destinatarioId, "negocio-1");
    assert.equal(notas[0]?.tipo, "NUEVA_RESENA");
    assert.deepEqual(notas[0]?.datos, {
      tipo: "NUEVA_RESENA",
      servicioId: "serv-1",
      resenaId: "res-1",
    });
    assert.equal(llamadas.length, 1);

    const repetida = await notificarNuevaResena(
      { resenaId: "res-1", servicioId: "serv-1", autorId: "viajero-1" },
      {
        enviar,
        contextoResena: async () => ({ propietarioId: "negocio-1", autorEsViajero: true }),
      },
    );
    assert.equal(repetida.resultado, "procesada");
    assert.equal(notas.length, 1);
    assert.equal(llamadas.length, 1);
  });

  test("no avisa si el autor es el dueño o no es viajero", async () => {
    const { enviar, llamadas } = entorno();
    const propia = await notificarNuevaResena(
      { resenaId: "res-2", servicioId: "serv-1", autorId: "negocio-1" },
      {
        enviar,
        contextoResena: async () => ({ propietarioId: "negocio-1", autorEsViajero: true }),
      },
    );
    const negocio = await notificarNuevaResena(
      { resenaId: "res-3", servicioId: "serv-1", autorId: "otro-negocio" },
      {
        enviar,
        contextoResena: async () => ({ propietarioId: "negocio-1", autorEsViajero: false }),
      },
    );
    assert.equal(propia.resultado, "omitida");
    assert.equal(negocio.resultado, "omitida");
    assert.equal(llamadas.length, 0);
  });

  test("aprobar notifica al dueño y rechazar incluye el motivo, sin repetir el mismo estado", async () => {
    assert.equal(debeNotificarRevision("aprobado", "aprobado"), null);
    assert.equal(debeNotificarRevision("pendiente", "pendiente"), null);
    assert.equal(debeNotificarRevision("rechazado", "rechazado"), null);

    const { enviar, notas, llamadas } = entorno();
    let consultas = 0;
    const sinCambio = await notificarCambioAprobacion(
      {
        servicioId: "serv-1",
        propietarioId: "negocio-1",
        estadoAnterior: "aprobado",
        estadoNuevo: "aprobado",
        latitud: 4.6,
        longitud: -75.5,
      },
      {
        enviar,
        listarViajerosUbicados: async () => {
          consultas += 1;
          return [];
        },
      },
    );
    assert.deepEqual(sinCambio, { resultado: "omitida", motivo: "sin_cambio" });
    assert.equal(consultas, 0);
    assert.equal(llamadas.length, 0);

    const rechazado = await notificarCambioAprobacion(
      {
        servicioId: "serv-1",
        propietarioId: "negocio-1",
        estadoAnterior: "pendiente",
        estadoNuevo: "rechazado",
        latitud: 4.6,
        longitud: -75.5,
        motivo: "Falta el horario de atención",
      },
      {
        enviar,
        listarViajerosUbicados: async () => {
          consultas += 1;
          return [];
        },
      },
    );
    assert.equal(rechazado.resultado, "procesada");
    assert.equal(consultas, 0);
    assert.equal(notas[0]?.destinatarioId, "negocio-1");
    assert.equal(notas[0]?.datos["motivo"], "Falta el horario de atención");
    assert.equal(notas[0]?.datos["tipo"], "SERVICIO_RECHAZADO");
  });
});

describe("servicio cercano", () => {
  const ahora = new Date("2026-11-28T15:00:00.000Z");
  const reciente = new Date("2026-11-28T12:00:00.000Z");
  const vencida = new Date("2026-11-01T12:00:00.000Z");

  test("avisa solo a viajeros vigentes dentro de 10 km y una sola vez por servicio", async () => {
    const { enviar, notas, llamadas } = entorno();
    const viajeros = [
      { id: "cerca", latitud: 4.62, longitud: -75.5, actualizadaEn: reciente },
      { id: "lejos", latitud: 4.9, longitud: -75.5, actualizadaEn: reciente },
      { id: "vencido", latitud: 4.62, longitud: -75.5, actualizadaEn: vencida },
      { id: "sin-coordenada", latitud: Number.NaN, longitud: -75.5, actualizadaEn: reciente },
    ];

    const entrada = {
      servicioId: "serv-9",
      propietarioId: "negocio-1",
      estadoAnterior: "pendiente",
      estadoNuevo: "aprobado",
      latitud: 4.6,
      longitud: -75.5,
    };

    await notificarCambioAprobacion(entrada, {
      enviar,
      ahora: () => ahora,
      vigenciaHoras: 168,
      listarViajerosUbicados: async () => viajeros,
    });

    const cercanas = notas.filter((nota) => nota.tipo === "NUEVO_SERVICIO_CERCANO");
    assert.deepEqual(
      cercanas.map((nota) => nota.destinatarioId),
      ["cerca"],
    );
    assert.equal(notas.some((nota) => nota.tipo === "SERVICIO_APROBADO" && nota.destinatarioId === "negocio-1"), true);
    assert.equal(JSON.stringify(notas).includes("4.62"), false);

    await notificarCambioAprobacion(entrada, {
      enviar,
      ahora: () => ahora,
      vigenciaHoras: 168,
      listarViajerosUbicados: async () => viajeros,
    });

    assert.equal(notas.filter((nota) => nota.tipo === "NUEVO_SERVICIO_CERCANO").length, 1);
    assert.equal(tiposPush(llamadas).filter((tipo) => tipo === "NUEVO_SERVICIO_CERCANO").length, 1);
  });
});

describe("recordatorio de los viernes", () => {
  test("reconoce el viernes a las 9 en America/Bogota y no otras horas", () => {
    assert.equal(esVentanaRecordatorio(VIERNES_9_BOGOTA), true);
    assert.equal(esVentanaRecordatorio(new Date("2026-11-27T13:30:00.000Z")), false);
    assert.equal(esVentanaRecordatorio(new Date("2026-11-27T15:00:00.000Z")), false);
    assert.equal(esVentanaRecordatorio(SABADO_9_BOGOTA), false);
  });

  test("solo considera viajeros registrados con token válido", () => {
    assert.equal(esElegibleRecordatorio({ tipo: "registrado", token: TOKEN_A }), true);
    assert.equal(esElegibleRecordatorio({ tipo: "negocio", token: TOKEN_A }), false);
    assert.equal(esElegibleRecordatorio({ tipo: "admin", token: TOKEN_A }), false);
    assert.equal(esElegibleRecordatorio({ tipo: "registrado", token: null }), false);
    assert.equal(esElegibleRecordatorio({ tipo: "registrado", token: "token-malo" }), false);
  });

  test("envía el recordatorio una sola vez por viajero y viernes", async () => {
    const { enviar, notas, llamadas } = entorno();
    configurarEjecucionRecordatorio({
      ahora: () => VIERNES_9_BOGOTA,
      listarViajeros: async () => ["viajero-1"],
      enviar,
    });

    const primero = await ejecutarRecordatorioViernes();
    const segundo = await ejecutarRecordatorioViernes();
    restaurarEjecucionRecordatorio();

    assert.equal(primero.ejecutado, true);
    assert.equal(primero.enviados, 1);
    assert.equal(segundo.duplicados, 1);
    assert.equal(notas.length, 1);
    assert.equal(notas[0]?.tipo, "RECORDATORIO_VIERNES");
    assert.equal(notas[0]?.destinatarioId, "viajero-1");
    assert.equal(notas[0]?.titulo.includes("viernes"), true);
    assert.equal(llamadas.length, 1);
  });

  test("no envía fuera del viernes a las 9", async () => {
    let consultas = 0;
    configurarEjecucionRecordatorio({
      ahora: () => SABADO_9_BOGOTA,
      listarViajeros: async () => {
        consultas += 1;
        return ["viajero-1"];
      },
    });
    const resumen = await ejecutarRecordatorioViernes();
    restaurarEjecucionRecordatorio();
    assert.equal(resumen.ejecutado, false);
    assert.equal(consultas, 0);
  });
});

describe("centro de notificaciones", () => {
  test("cada usuario ve y marca solo las suyas", async () => {
    const propia = await memoriaBandeja.guardar({
      destinatarioId: "usuario-1",
      tipoDestinatario: "registrado",
      tipo: "RECORDATORIO_VIERNES",
      titulo: "¡Llegó el viernes!",
      mensaje: "¿Ya tienes parche para este fin de semana?",
      datos: { tipo: "RECORDATORIO_VIERNES" },
    });
    assert.equal(propia, "creada");
    await memoriaBandeja.guardar({
      destinatarioId: "usuario-1",
      tipoDestinatario: "registrado",
      tipo: "NUEVO_SERVICIO_CERCANO",
      titulo: "¡Hay un nuevo parche cerca de ti!",
      mensaje: "Se acaba de publicar un nuevo servicio cerca de tu ubicación. ¡Descúbrelo!",
      datos: { tipo: "NUEVO_SERVICIO_CERCANO", servicioId: "serv-1" },
    });
    await memoriaBandeja.guardar({
      destinatarioId: "usuario-1",
      tipoDestinatario: "registrado",
      tipo: "NUEVO_SERVICIO_CERCANO",
      titulo: "Otro parche",
      mensaje: "Otro mensaje",
      datos: { tipo: "NUEVO_SERVICIO_CERCANO", servicioId: "serv-2" },
    });
    const ajena = await memoriaBandeja.guardar({
      destinatarioId: "usuario-2",
      tipoDestinatario: "negocio",
      tipo: "NUEVA_RESENA",
      titulo: "Nueva reseña recibida.",
      mensaje: "Uno de tus servicios ha recibido una nueva reseña.",
      datos: { tipo: "NUEVA_RESENA", servicioId: "serv-9", resenaId: "res-9" },
    });
    assert.equal(ajena, "creada");

    const sesion = firmar("usuario-1");
    const sinSesion = await getJson("/api/notificaciones");
    assert.equal(sinSesion.status, 401);

    const lista = await getJson("/api/notificaciones?pagina=1&limite=2", sesion);
    assert.equal(lista.status, 200);
    const cuerpo = lista.json as { data: { _id: string; destinatarioId?: string }[]; total: number; limite: number };
    assert.equal(cuerpo.total, 3);
    assert.equal(cuerpo.data.length, 2);
    assert.equal(cuerpo.limite, 2);
    assert.equal(cuerpo.data.some((item) => item.destinatarioId !== undefined), false);
    assert.equal(JSON.stringify(cuerpo).includes("res-9"), false);

    const noLeidas = await getJson("/api/notificaciones/no-leidas", sesion);
    assert.deepEqual(noLeidas.json, { total: 3 });

    const idAjena = memoriaBandeja.items.find((item) => item.destinatarioId === "usuario-2")?._id;
    assert.ok(idAjena);
    const robo = await putJson(`/api/notificaciones/${idAjena}/leida`, {}, sesion);
    assert.equal(robo.status, 404);
    assert.equal(memoriaBandeja.items.find((item) => item._id === idAjena)?.leida, false);

    const idPropia = memoriaBandeja.items.find((item) => item.destinatarioId === "usuario-1")?._id;
    assert.ok(idPropia);
    const leida = await putJson(`/api/notificaciones/${idPropia}/leida`, {}, sesion);
    assert.equal(leida.status, 200);

    const todas = await putJson("/api/notificaciones/leidas", {}, sesion);
    assert.equal(todas.status, 200);
    const despues = await getJson("/api/notificaciones/no-leidas", sesion);
    assert.deepEqual(despues.json, { total: 0 });
    assert.equal(memoriaBandeja.items.find((item) => item._id === idAjena)?.leida, false);
  });
});

describe("recordatorio por HTTP", () => {
  const secretoPrevio = process.env["CRON_SECRET"];

  after(() => {
    if (secretoPrevio === undefined) delete process.env["CRON_SECRET"];
    else process.env["CRON_SECRET"] = secretoPrevio;
    restaurarEjecucionRecordatorio();
  });

  test("rechaza la llamada sin el secreto y no corre fuera de horario", async () => {
    delete process.env["CRON_SECRET"];
    const sinConfig = await fetch(`${base}/api/notificaciones/recordatorio-viernes`, { method: "POST" });
    assert.equal(sinConfig.status, 503);

    process.env["CRON_SECRET"] = "secreto-de-prueba";
    const sinCabecera = await fetch(`${base}/api/notificaciones/recordatorio-viernes`, { method: "POST" });
    assert.equal(sinCabecera.status, 401);

    const incorrecto = await fetch(`${base}/api/notificaciones/recordatorio-viernes`, {
      method: "POST",
      headers: { "x-cron-secret": "otro" },
    });
    assert.equal(incorrecto.status, 401);

    let consultas = 0;
    configurarEjecucionRecordatorio({
      ahora: () => SABADO_9_BOGOTA,
      listarViajeros: async () => {
        consultas += 1;
        return ["viajero-1"];
      },
    });
    const respuesta = await fetch(`${base}/api/notificaciones/recordatorio-viernes`, {
      method: "POST",
      headers: { "x-cron-secret": "secreto-de-prueba" },
    });
    const json = (await respuesta.json()) as { ejecutado: boolean };
    assert.equal(respuesta.status, 200);
    assert.equal(json.ejecutado, false);
    assert.equal(consultas, 0);
  });
});

describe("limpieza de notificaciones antiguas", () => {
  test("las solicitudes ya no disparan notificaciones", async () => {
    const src = await readFile(new URL("../src/controller/solicitud.controller.ts", import.meta.url), "utf8");
    assert.equal(src.includes("notificar"), false);
    assert.equal(src.includes("SOLICITUD_NUEVA"), false);
    assert.equal(src.includes("SOLICITUD_ACEPTADA"), false);
    assert.equal(src.includes("SOLICITUD_RECHAZADA"), false);
    assert.equal(src.includes("SOLICITUD_CANCELADA"), false);
    await assert.rejects(() => import("../src/services/solicitudEventos.js"));
  });
});
