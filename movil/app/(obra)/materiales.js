import { router } from "expo-router";
import { PEDIDO, pedidoAbierto } from "@sc360/compartido/gastos.js";
import { f10 } from "../../src/formato";
import { resumenOrden } from "../../src/reglas";
import { useObra, useVista } from "../../src/sistema";
import { Boton, Ficha, H1, H2, P, Pantalla, Pil } from "../../src/ui";

const TONO = {
  PENDIENTE: "sol",
  ALMACEN: "gris",
  OFICINA: "gris",
  TECNICO: "ok",
  RECHAZADO: "mal",
  ATENDIDO: "ok",
  ANULADO: "gris",
};

export default function Materiales() {
  const v = useVista(),
    obra = useObra();
  if (!obra)
    return (
      <Pantalla refrescar>
        <P>Elija una obra en Inicio.</P>
      </Pantalla>
    );
  const de = l => l.filter(x => x.proyectoId === obra.id),
    ordenes = de(v.compras),
    pend = ordenes.filter(c => c.paso < 7),
    listas = ordenes.filter(c => c.paso === 7),
    pedidos = de(v.pedidos)
      .filter(p => p.estado !== "ANULADO")
      .sort((a, b) => pedidoAbierto(b) - pedidoAbierto(a) || String(b.creadoEn).localeCompare(String(a.creadoEn)));
  return (
    <Pantalla refrescar>
      <H1>Materiales</H1>
      <P chico>
        {obra.codigo} · {obra.cliente}
      </P>
      <H2>Por recibir</H2>
      {pend.map(c => {
        const l = resumenOrden(c);
        return (
          <Ficha key={c.id} tono="sol">
            <P fuerte>
              {c.codigo} · {c.proveedor}
            </P>
            {c.entrega ? <P chico>Previsto para el {f10(c.entrega)}</P> : null}
            {l.slice(0, 5).map(t => (
              <P key={t}>• {t}</P>
            ))}
            {l.length > 5 ? <P chico>y {l.length - 5} más</P> : null}
            {obra.cerrado ? null : (
              <Boton tipo="pri" icono="checkbox" onPress={() => router.push("/recibir/" + c.id)}>
                Contar y recibir
              </Boton>
            )}
          </Ficha>
        );
      })}
      {pend.length ? null : <P>No hay entregas pendientes. Le avisaremos cuando la oficina emita una orden de compra.</P>}
      <H2>Pedidos de material</H2>
      {obra.cerrado ? null : (
        <Boton icono="add-circle" onPress={() => router.push("/pedir")}>
          Pedir material
        </Boton>
      )}
      {pedidos.map(p => (
        <Ficha key={p.id} tono={TONO[p.estado]} onPress={() => router.push("/pedidos/" + p.id)}>
          <P fuerte>{p.items.map(i => i.desc).join(", ")}</P>
          <Pil tono={TONO[p.estado]}>{PEDIDO[p.estado]}</Pil>
          <P chico>
            {p.codigo} · {f10(p.fecha)}
          </P>
        </Ficha>
      ))}
      <H2>Equipos con serie</H2>
      <P>{de(v.equipos).length} registrados en esta obra. De cada serie depende la garantía.</P>
      <Boton icono="barcode" onPress={() => router.push("/equipos")}>
        Ver y escanear series
      </Boton>
      {listas.length ? <H2>Recibidos</H2> : null}
      {listas.map(c => (
        <Ficha key={c.id} tono="ok" onPress={() => router.push("/recibir/" + c.id)}>
          <P fuerte>
            {c.codigo} · {c.proveedor}
          </P>
          <P chico>Recibido por completo</P>
        </Ficha>
      ))}
    </Pantalla>
  );
}
