/**
 * Pantalla · configuracion.
 */
import { B, O } from "../../enlaces.js";
import { api } from "../../api/index.js";
import { DATOS as T } from "@sc360/compartido/datos.js";
import { G, L, S } from "../../base/estado.js";
import { $, bs, esc, fh, num } from "../../base/formato.js";
import { A } from "../../base/registro.js";
import { quien } from "../../base/usuarios.js";
import { acc, boton, kv, sec, tabla, vac } from "../componentes.js";
import { V } from "../registroVistas.js";

V.config = () => {
  const c = O.cfg();
  return (
    sec(
      "Mi acceso",
      kv([
        ["Perfil", esc(T.ROLES[S.rolReal][0]) + (S.owner ? " y propietario" : "")],
        ["Cuenta", `${esc(S.usuario.nombre)}<br><small>${esc(S.usuario.correo)}</small>`],
      ]) +
        `<div class="bots">${boton("Cambiar mi contraseña", "miclave", [])}</div>` +
        (S.rolReal === "ADMIN"
          ? `<h3>Probar la plataforma como otro perfil</h3><div class="bots">${Object.keys(T.ROLES)
              .map(r => acc(T.ROLES[r][0], "probar", [r], "chico" + (S.rol === r ? " pri" : "")))
              .join("")}</div>`
          : "")
    ) +
    sec(
      "Parámetros",
      kv([
        ["Empresa", esc(c.empresa)],
        ["Impuestos", num(c.impuesto) + " %"],
        ["Contingencia", num(c.contingencia) + " %"],
        ["Reserva", num(c.reserva) + " %"],
        ["Compra directa del técnico", c.compraDirecta > 0 ? "hasta " + bs(c.compraDirecta) : "Siempre con autorización"],
        ["Relación DC/AC", "≤ " + num(c.dcac)],
        ["Caída DC / AC", `≤ ${num(c.cdc)} % / ${num(c.cac)} %`],
      ]),
      boton("Beneficios por perfil", "beneficios", [], "", "config") +
        boton("Peso de hitos", "pesos", [], "", "config") +
        boton("Editar", "config", [], "pri", "config")
    ) +
    sec(
      "Teléfonos de emergencia por zona",
      c.zonas
        .map(
          (z, i) =>
            `<article class="ficha"><header><b>${esc(z.nombre)}</b>${boton("Editar", "zona", [i], "chico", "config")}</header>${kv(
              [
                ["Emergencias", esc(z.emergencias)],
                ["Bomberos", esc(z.bomberos)],
                ["Oficina central", esc(z.oficina)],
                ["Jefe de área", esc(z.jefe)],
                ["Supervisor", esc(z.supervisor)],
                ["Centro médico", esc(z.hospital)],
              ]
            )}</article>`
        )
        .join("") || vac("Sin teléfonos cargados. Los botones de emergencia no marcarán ningún número hasta configurarlos."),
      boton("Agregar zona", "zona", [], "pri", "config")
    ) +
    (S.owner
      ? sec(
          "Usuarios y perfiles",
          tabla(
            ["Usuario", "Perfil", "Proyectos", ""],
            S.cuentas
              .map(cu => ({ ...cu, ...(G("staff", cu.id) || {}) }))
              .map(u => [
                `${esc(u.nombre)}<br><small>${esc(u.correo)}</small>`,
                (u.propietario ? "Propietario" : u.tipo === "CLIENTE" ? "Cliente" : esc((T.ROLES[u.rol] || [""])[0])) +
                  (u.activo ? "" : "<br><small>Desactivada</small>"),
                u.tipo === "CLIENTE"
                  ? L("proyectos")
                      .filter(p => p.clienteUid === u.id)
                      .map(p => esc(p.codigo))
                      .join(", ") || "Sin vincular"
                  : u.proyectos && u.proyectos.length
                    ? u.proyectos.map(i => esc((G("proyectos", i) || {}).codigo)).join(", ")
                    : u.rol === "TECNICO"
                      ? "Los de su cuadrilla"
                      : "Todos",
                boton("Editar", "usuario", [u.id], "chico"),
              ]),
            "stack"
          ) || vac("Leyendo las cuentas…"),
          boton("Nuevo usuario", "nuevousuario", [], "pri")
        ) +
        sec("Bitácora", `<div id="bitacora"></div>`, acc("Ver últimos registros", "bitacora", [])) +
        sec(
          "Datos de demostración",
          "<p>Seis viviendas ficticias en etapas distintas, con gastos, transportes y pagos, para probar el sistema sin tocar obras reales. «Quitar demostración» las borra todas.</p>",
          acc("Cargar demostración", "demo", []) + acc("Quitar demostración", "quitardemo", [])
        )
      : "")
  );
};

A.bitacora = async () => {
  const e = $("#bitacora");
  e.textContent = "Leyendo…";
  const r = (await api.bitacora()).map(q => ({
    f: q.fecha,
    u: q.usuario_id,
    r: q.rol,
    d: `${q.coleccion}/${q.registro_id}`,
    c: q.cambios,
    m: q.motivo,
  }));
  await B.nombrar(r.map(q => q.u));
  $("#bitacora").innerHTML =
    tabla(
      ["Fecha", "Usuario", "Registro", "Cambio"],
      r.map(q => [
        fh(q.f),
        `${esc(quien(q.u))}<br><small>${esc((T.ROLES[q.r] || [""])[0])}</small>`,
        esc(q.d),
        esc(q.c.join(", ")) + (q.m ? "<br><b>" + esc(q.m) + "</b>" : ""),
      ]),
      "stack"
    ) || vac("Sin registros.");
};
