/** CU-06: compra de material con su recibo. Sirve también para corregirla. */
import { useLocalSearchParams } from "expo-router";
import { faltaAutorizar, usadoDe } from "@sc360/compartido/gastos.js";
import { CAdjuntos, CMateriales, CQR, Enviar, miQR, useFormulario, useYo } from "../src/formulario";
import { alCampo, bs, hoy, leerNumero, nid, r2 } from "../src/formato";
import { RESPALDOS, armarCompra } from "../src/reglas";
import { adjuntos, motor, useObra, useVista } from "../src/sistema";
import { CFecha, CNumero, COpciones, CSugerido, CTexto, H1, Nota, P, Pantalla } from "../src/ui";

export default function Compra() {
  const { id, envio, pedido } = useLocalSearchParams(),
    vista = useVista(),
    { uid } = useYo(),
    elegida = useObra(),
    rechazado = envio && motor.leer().cola.find(e => e.id === envio),
    g = vista.gastos.find(x => x.id === (id || rechazado?.datos.id)),
    pid = g?.proyectoId || rechazado?.datos.proyectoId,
    obra = pid ? vista.proyectos.find(p => p.id === pid) : elegida,
    dado = vista.pedidos.find(p => p.id === pedido),
    f = useFormulario(
      "compra-" + (g ? g.id : pedido || obra?.id),
      () => ({
        items: (g || dado || { items: [] }).items.map(i => ({ ...i, cant: alCampo(i.cant), precio: alCampo(i.precio) })),
        total: g ? alCampo(g.total) : "",
        proveedor: g?.proveedor || "",
        tipoDoc: g?.tipoDoc || "Factura",
        doc: g?.doc || "",
        fecha: g?.fecha || hoy(),
        destino: g?.destino || "OBRA",
        compraId: g?.compraId || "",
        pedidoId: g?.pedidoId || pedido || "",
        quien: g?.quien || "REPOSICION",
        qrId: g?.qrId || (obra && miQR(vista, uid, obra.id)?.id) || "",
        obs: g?.obs || "",
        fotos: [],
      }),
      envio
    ),
    { v, poner } = f;
  if (!obra || !v) return <Pantalla />;
  const oc = vista.compras.filter(c => c.proyectoId === obra.id),
    pe = vista.pedidos.filter(
      p => p.proyectoId === obra.id && ((p.estado === "TECNICO" && (!p.creadoPor || p.creadoPor === uid)) || p.id === g?.pedidoId)
    ),
    suma = r2(v.items.reduce((a, i) => a + (leerNumero(i.cant) || 0) * (leerNumero(i.precio) || 0), 0)),
    total = leerNumero(v.total) || suma,
    sinPermiso =
      vista.usuario.rol === "TECNICO" &&
      total > 0 &&
      faltaAutorizar(
        { tipo: "COMPRA", proyectoId: obra.id, total, compraId: v.compraId, pedidoId: v.pedidoId },
        {
          directa: vista.general.compraDirecta,
          pedido: vista.pedidos.find(p => p.id === v.pedidoId),
          compra: oc.find(c => c.id === v.compraId),
          usado: usadoDe(v.pedidoId, vista.gastos, g?.id),
        }
      );
  const guardar = () =>
    f.enviar(v => {
      const d = armarCompra(v, { uid, vista, obra, id: rechazado ? rechazado.datos.id : nid("GAS"), previo: g });
      if (!v.fotos.length && !g && !rechazado) throw new Error("Falta la foto o el PDF del respaldo.");
      return [
        ...adjuntos(v.fotos, { proyectoId: obra.id, ref: d.id, desc: `${d.tipoDoc} ${d.doc} · ${d.proveedor}` }),
        {
          tipo: "gasto",
          col: "gastos",
          datos: d,
          titulo: `Compra · ${d.proveedor} · ${bs(d.total)}`,
          usa: ["qrs/" + d.qrId, "pedidos/" + d.pedidoId],
          editar: { ruta: "/compra", params: g ? { id: g.id } : {} },
          v,
        },
      ];
    }, "Enviado. La oficina ya puede verlo. Muchas gracias.");
  return (
    <Pantalla>
      <H1>{g ? "Corregir compra" : "Registrar compra"}</H1>
      <P chico>
        {obra.codigo} · {obra.cliente}
      </P>
      {f.rechazo ? <Nota tono="mal">{f.rechazo}</Nota> : null}
      {g?.observado ? <Nota tono="mal">La oficina pidió corregir: {g.observado.motivo}</Nota> : null}
      {pe.length ? (
        <COpciones
          l="¿Es de un pedido autorizado?"
          op={[...pe.map(p => [p.id, `${p.codigo} · hasta ${bs(p.respuesta?.tope)}`]), ["", "No"]]}
          valor={v.pedidoId}
          alCambiar={x => poner({ pedidoId: x })}
        />
      ) : null}
      <CAdjuntos
        l="Foto o PDF del respaldo"
        ayuda="Que se lean el número, la fecha y el monto"
        conPdf
        valor={v.fotos}
        alCambiar={x => poner({ fotos: x })}
      />
      <COpciones l="Tipo de respaldo" enLinea op={RESPALDOS} valor={v.tipoDoc} alCambiar={x => poner({ tipoDoc: x })} />
      <CTexto l="Número del respaldo" valor={v.doc} alCambiar={x => poner({ doc: x })} />
      <CFecha l="Fecha del respaldo" valor={v.fecha} alCambiar={x => poner({ fecha: x })} />
      <CSugerido
        l="Proveedor"
        lista={vista.gastos.map(x => x.proveedor)}
        valor={v.proveedor}
        alCambiar={x => poner({ proveedor: x })}
      />
      <CMateriales l="¿Qué se compró?" conPrecio valor={v.items} alCambiar={x => poner({ items: x })} />
      <CNumero l="Total" u="Bs" ayuda="Vacío: se suma de los precios" valor={v.total} alCambiar={x => poner({ total: x })} />
      {sinPermiso ? <Nota tono="mal">{sinPermiso}</Nota> : null}
      <COpciones
        l="¿Dónde quedó el material?"
        op={[
          ["OBRA", "En esta obra"],
          ["ALMACEN", "En el almacén"],
        ]}
        valor={v.destino}
        alCambiar={x => poner({ destino: x })}
      />
      {oc.length ? (
        <COpciones
          l="¿Es de una orden de compra?"
          ayuda="Si la elige, el ingreso se registra en Recibir materiales y aquí sólo el pago"
          op={[["", "No"], ...oc.map(c => [c.id, `${c.codigo} · ${c.proveedor}`])]}
          valor={v.compraId}
          alCambiar={x => poner({ compraId: x })}
        />
      ) : null}
      <COpciones
        l="¿Quién pagó?"
        op={[
          ["REPOSICION", "Ya pagué yo: solicito la reposición"],
          ["DIRECTO", "Falta pagar: páguenle al proveedor"],
        ]}
        valor={v.quien}
        alCambiar={x => poner({ quien: x })}
      />
      <CQR
        obra={obra}
        rol={v.quien === "DIRECTO" ? "Proveedor" : "Instalador"}
        valor={v.qrId}
        alCambiar={x => poner({ qrId: x })}
      />
      <CTexto l="Comentario" multiline valor={v.obs} alCambiar={x => poner({ obs: x })} />
      <Enviar f={f} onPress={guardar}>
        Enviar a la oficina
      </Enviar>
    </Pantalla>
  );
}
