/** CU-04: series de equipos de la obra. */
import { useState } from "react";
import { useFormulario, Enviar, useYo } from "../src/formulario";
import { Escaner } from "../src/escaner";
import { f10, hoy, nid } from "../src/formato";
import { TIPOS_EQUIPO } from "../src/reglas";
import { useObra, useVista } from "../src/sistema";
import { Boton, COpciones, CTexto, Ficha, H1, H2, P, Pantalla } from "../src/ui";

export default function Equipos() {
  const obra = useObra(),
    v = useVista();
  if (!obra)
    return (
      <Pantalla>
        <P>Elija una obra en Inicio.</P>
      </Pantalla>
    );
  const l = v.equipos.filter(e => e.proyectoId === obra.id);
  return (
    <Pantalla>
      <H1>Series de equipos</H1>
      <P>Las de una orden de compra se registran al recibirla. Aquí agregue las que falten.</P>
      {obra.cerrado ? null : <Agregar obra={obra} />}
      <H2>Registrados: {l.length}</H2>
      {l.map(e => (
        <Ficha key={e.id}>
          <P fuerte>{e.serie}</P>
          <P chico>{[e.tipo, e.marca, e.modelo, e.estado, e.fechaRec ? f10(e.fechaRec) : ""].filter(Boolean).join(" · ")}</P>
        </Ficha>
      ))}
    </Pantalla>
  );
}

function Agregar({ obra }) {
  const { uid } = useYo(),
    [abierto, setAbierto] = useState(false),
    f = useFormulario("equipos-" + obra.id, () => ({ tipo: "Panel solar", marca: "", modelo: obra.panel || "", series: [] })),
    { v, poner } = f;
  if (!v) return null;
  const guardar = () =>
    f.enviar(
      v => {
        if (!v.series.length) throw new Error("Lea al menos un código, por favor.");
        if (!v.marca.trim() || !v.modelo.trim()) throw new Error("Complete la marca y el modelo.");
        return [...v.series].reverse().map(serie => ({
          tipo: "registro",
          col: "equipos",
          titulo: "Equipo " + serie,
          datos: {
            id: nid("EQP"),
            proyectoId: obra.id,
            tipo: v.tipo,
            marca: v.marca.trim(),
            modelo: v.modelo.trim(),
            serie,
            estado: "Recibido",
            fechaRec: hoy(),
            historial: [{ f: hoy(), t: "Registrado en campo", por: uid }],
          },
        }));
      },
      `${v.series.length} equipo${v.series.length === 1 ? "" : "s"} guardado${v.series.length === 1 ? "" : "s"}. Muchas gracias.`
    );
  return (
    <>
      <COpciones l="Tipo" enLinea op={TIPOS_EQUIPO} valor={v.tipo} alCambiar={x => poner({ tipo: x })} />
      <CTexto l="Marca" valor={v.marca} alCambiar={x => poner({ marca: x })} />
      <CTexto l="Modelo" valor={v.modelo} alCambiar={x => poner({ modelo: x })} />
      <Boton icono="barcode" onPress={() => setAbierto(true)}>
        {v.series.length ? `Escanear más (${v.series.length} en la lista)` : "Escanear series"}
      </Boton>
      {abierto ? (
        <Escaner titulo={v.tipo} series={v.series} alCambiar={s => poner({ series: s })} cerrar={() => setAbierto(false)} />
      ) : null}
      {v.series.length ? <P>{v.series.join(", ")}</P> : null}
      {v.series.length ? (
        <Enviar f={f} onPress={guardar}>{`Guardar ${v.series.length} equipo${v.series.length === 1 ? "" : "s"}`}</Enviar>
      ) : null}
    </>
  );
}
