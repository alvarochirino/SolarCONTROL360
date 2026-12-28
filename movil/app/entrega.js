/** CU-07: entrega de un transporte, con su recibo. */
import { useLocalSearchParams } from "expo-router";
import { CAdjuntos, Enviar, detalleItems, useFormulario, useYo } from "../src/formulario";
import { alCampo, bs, hora, hoy, r2 } from "../src/formato";
import { COMPLETA, CON_DANOS, armarEntrega, cobraAlEntregar } from "../src/reglas";
import { adjuntos, motor, useVista } from "../src/sistema";
import { CFecha, CHora, CNumero, COpciones, CSugerido, CTexto, H1, Nota, P, Pantalla } from "../src/ui";

export default function Entrega() {
  const { id, envio } = useLocalSearchParams(),
    vista = useVista(),
    { uid, nombre } = useYo(),
    rechazado = envio && motor.leer().cola.find(e => e.id === envio),
    g = vista.gastos.find(x => x.id === id),
    e = g?.entrega || {},
    f = useFormulario(
      "entrega-" + id,
      () => ({
        fecha: hoy(),
        hora: hora(),
        doc: "",
        recibio: nombre,
        estado: COMPLETA,
        detalle: "",
        motivo: "",
        ...e,
        km: alCampo(g?.km),
        total: alCampo(g?.total),
        fotos: [],
      }),
      envio
    ),
    { v, poner } = f,
    en = k => x => poner({ [k]: x });
  if (!g || !v) return <Pantalla refrescar>{g ? null : <P>Ese transporte no está disponible.</P>}</Pantalla>;
  const obra = vista.proyectos.find(p => p.id === g.proyectoId) || {},
    cobra = cobraAlEntregar(g);
  const guardar = () =>
    f.enviar(
      v => {
        const r = armarEntrega(v, { uid, vista, obra, previo: g });
        if (!v.fotos.length && !g.entrega && !rechazado) throw new Error("Falta la foto del recibo y de la carga entregada.");
        return [
          ...adjuntos(v.fotos, { proyectoId: g.proyectoId, ref: g.id, desc: `Entrega ${r.gasto.entrega.doc} · ${g.proveedor}` }),
          ...(r.observacion
            ? [{ tipo: "registro", col: "observaciones", datos: r.observacion, titulo: "Observación del transporte" }]
            : []),
          {
            tipo: "gasto",
            col: "gastos",
            datos: r.gasto,
            titulo: `Entrega de ${g.codigo}`,
            editar: { ruta: "/entrega", params: { id: g.id } },
            v,
          },
        ];
      },
      cobra ? "Entrega enviada a pago. Muchas gracias." : "Entrega registrada. Muchas gracias."
    );
  return (
    <Pantalla>
      <H1>Registrar entrega</H1>
      <P chico>
        {g.codigo} · {g.proveedor}
      </P>
      {f.rechazo ? <Nota tono="mal">{f.rechazo}</Nota> : null}
      <P>Cuente la carga y revise los embalajes antes de firmar.</P>
      {detalleItems(g).map(t => (
        <P key={t}>• {t}</P>
      ))}
      <COpciones l="¿Cómo llegó la carga?" op={[COMPLETA, CON_DANOS]} valor={v.estado} alCambiar={en("estado")} />
      {v.estado === CON_DANOS ? (
        <CTexto
          l="¿Qué faltó o se dañó?"
          ayuda="Su supervisor recibirá una observación"
          multiline
          valor={v.detalle}
          alCambiar={en("detalle")}
        />
      ) : null}
      <CTexto l="Número de recibo o nota" valor={v.doc} alCambiar={en("doc")} />
      <CSugerido l="¿Quién recibió?" lista={vista.personal} valor={v.recibio} alCambiar={en("recibio")} />
      <CFecha l="Fecha" valor={v.fecha} alCambiar={en("fecha")} />
      <CHora l="Hora" valor={v.hora} alCambiar={en("hora")} />
      <CNumero l="Distancia recorrida" u="km" valor={v.km} alCambiar={en("km")} />
      {cobra ? (
        <>
          <CNumero
            l="Costo final"
            u="Bs"
            ayuda={`Acordado: ${bs(r2(g.flete + g.extra))}`}
            valor={v.total}
            alCambiar={en("total")}
          />
          <CTexto l="Motivo, si el costo cambió" valor={v.motivo} alCambiar={en("motivo")} />
        </>
      ) : null}
      <CAdjuntos l="Foto del recibo y de la carga entregada" conPdf valor={v.fotos} alCambiar={en("fotos")} />
      <Enviar f={f} onPress={guardar}>
        {cobra ? "Entregado: enviar a pago" : "Registrar entrega"}
      </Enviar>
    </Pantalla>
  );
}
