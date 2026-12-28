/** CU-08: seguimiento de un gasto: corregir, entregar, confirmar el pago o reclamarlo. */
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Adjuntas, anunciar, useYo } from "../../src/formulario";
import { bs, f10, num, r2 } from "../../src/formato";
import { ESTADO, TIPO, anularGasto, confirmarPago, editable, reclamarPago } from "../../src/reglas";
import { motor, useVista } from "../../src/sistema";
import { Boton, CTexto, Ficha, H1, H2, Nota, P, Pantalla, Pil } from "../../src/ui";

export default function Gasto() {
  const { id } = useLocalSearchParams(),
    v = useVista(),
    { uid } = useYo(),
    [pide, setPide] = useState(""),
    [texto, setTexto] = useState(""),
    [error, setError] = useState(""),
    g = v.gastos.find(x => x.id === id);
  if (!g)
    return (
      <Pantalla refrescar>
        <P>Ese gasto no está disponible. Deslice hacia abajo para actualizar.</P>
      </Pantalla>
    );
  const obra = v.proyectos.find(p => p.id === g.proyectoId) || {},
    pedido = v.pedidos.find(p => p.id === g.pedidoId),
    q = v.qrs.find(x => x.id === g.qrId),
    p = g.pago;
  const hacer = (armar, titulo, mensaje, motivo) => {
    try {
      motor.guardar({ tipo: "gasto", col: "gastos", datos: armar(), titulo: `${titulo} ${g.codigo}`, motivo });
      anunciar(mensaje);
      setPide("");
      setError("");
    } catch (e) {
      setError(e.message);
    }
  };
  const puede = !obra.cerrado && editable(g);
  return (
    <Pantalla refrescar>
      <H1>
        {TIPO[g.tipo]} · {bs(g.total)}
      </H1>
      <Pil tono={ESTADO[g.estado][1]}>{ESTADO[g.estado][0]}</Pil>
      <P chico>
        {g.codigo} · {obra.codigo} · {f10(g.fecha)}
      </P>
      {g.estado === "OBSERVADO" && g.observado ? <Nota tono="mal">La oficina pidió corregir: {g.observado.motivo}</Nota> : null}
      {p ? (
        <Ficha tono="ok">
          <P fuerte>Pagado el {f10(p.fecha)}</P>
          <P>
            Comprobante {p.trans}
            {p.n > 1 ? `. Llegó junto con otros, por ${bs(p.lote)}` : ""}
          </P>
          {p.nota ? <P>La oficina respondió: {p.nota}</P> : null}
          <Adjuntas refs={[p.id]} />
        </Ficha>
      ) : null}
      {g.estado === "PAGADO" && !pide ? (
        <>
          <Boton
            tipo="pri"
            icono="checkmark-circle"
            onPress={() => hacer(() => confirmarPago(g, uid), "Confirmar pago de", "Gracias por confirmar.")}
          >
            Sí, lo recibí
          </Boton>
          <Boton onPress={() => (setTexto("El pago todavía no llegó a la cuenta."), setPide("reclamo"))}>No veo el pago</Boton>
        </>
      ) : null}
      {g.reclamo && g.estado === "RECLAMO" ? <Nota>Avisó que no ve el pago: {g.reclamo.texto}</Nota> : null}
      {pide ? (
        <>
          <CTexto l={pide === "reclamo" ? "¿Qué pasó?" : "¿Por qué lo anula?"} multiline valor={texto} alCambiar={setTexto} />
          {error ? <Nota tono="mal">{error}</Nota> : null}
          {pide === "reclamo" ? (
            <Boton
              tipo="pri"
              onPress={() =>
                hacer(() => reclamarPago(g, uid, texto), "Reclamo de", "Avisamos a la oficina. Gracias por su paciencia.")
              }
            >
              Avisar a la oficina
            </Boton>
          ) : (
            <Boton tipo="mal" onPress={() => hacer(() => anularGasto(g, uid, texto), "Anular", "Registro anulado.", texto)}>
              Anular
            </Boton>
          )}
          <Boton onPress={() => (setPide(""), setError(""))}>Volver</Boton>
        </>
      ) : null}
      {g.tipo === "TRANSPORTE" && !g.entrega && g.estado !== "ANULADO" && !obra.cerrado ? (
        <Boton tipo="pri" icono="checkbox" onPress={() => router.push({ pathname: "/entrega", params: { id: g.id } })}>
          Registrar entrega
        </Boton>
      ) : null}
      {puede ? (
        <Boton
          tipo={g.estado === "OBSERVADO" ? "pri" : ""}
          icono="create"
          onPress={() => router.push({ pathname: g.tipo === "COMPRA" ? "/compra" : "/transporte", params: { id: g.id } })}
        >
          {g.estado === "ORDEN" ? "Editar orden" : "Corregir"}
        </Boton>
      ) : null}
      {puede && g.entrega ? (
        <Boton onPress={() => router.push({ pathname: "/entrega", params: { id: g.id } })}>Corregir entrega</Boton>
      ) : null}
      <H2>Detalle</H2>
      <P>
        {g.proveedor}
        {g.doc ? ` · ${g.tipoDoc} ${g.doc}` : ""}
      </P>
      {(g.items || []).map((i, k) => (
        <P key={k}>
          • {i.desc}: {num(i.cant)} {i.u}
          {i.precio ? ` · ${bs(r2(i.precio * i.cant))}` : ""}
        </P>
      ))}
      {g.tipo === "TRANSPORTE" ? (
        <P>
          {g.origenT} → {g.destinoT} · {g.viaje}
          {g.km ? ` · ${num(g.km)} km` : ""}
        </P>
      ) : null}
      {g.entrega ? (
        <P>
          Entregado el {f10(g.entrega.fecha)} {g.entrega.hora}, recibió {g.entrega.recibio}. {g.entrega.estado}.{" "}
          {g.entrega.detalle}
        </P>
      ) : null}
      {pedido ? <P>Autorizado en {pedido.codigo}</P> : null}
      {q ? (
        <P>
          Se paga a {q.titular}
          {q.banco ? ` · ${q.banco}` : ""}
        </P>
      ) : null}
      {g.obs ? <P>{g.obs}</P> : null}
      <Adjuntas refs={[g.id]} />
      {(g.historial || []).map((h, k) => (
        <P key={k} chico>
          {f10(h.f)} · {h.t}
          {h.x ? `: ${h.x}` : ""}
        </P>
      ))}
      {puede && !pide ? (
        <Boton tipo="mal" onPress={() => (setTexto(""), setPide("anular"))}>
          Anular este registro
        </Boton>
      ) : null}
    </Pantalla>
  );
}
