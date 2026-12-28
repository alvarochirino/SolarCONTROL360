/** CU-05: pedir material. */
import { useLocalSearchParams } from "expo-router";
import { CAdjuntos, CMateriales, Enviar, useFormulario, useYo } from "../src/formulario";
import { nid } from "../src/formato";
import { armarPedido } from "../src/reglas";
import { adjuntos, motor, useObra, useVista } from "../src/sistema";
import { CFecha, CTexto, H1, Nota, P, Pantalla } from "../src/ui";

export default function Pedir() {
  const { envio } = useLocalSearchParams(),
    previo = envio && motor.leer().cola.find(e => e.id === envio),
    vista = useVista(),
    elegida = useObra(),
    obra = previo ? vista.proyectos.find(p => p.id === previo.datos.proyectoId) : elegida,
    { uid } = useYo(),
    f = useFormulario("pedir-" + obra?.id, () => ({ items: [], motivo: "", para: "", fotos: [] }), envio),
    { v, poner } = f;
  if (!obra || !v) return <Pantalla />;
  const guardar = () =>
    f.enviar(v => {
      const d = armarPedido(v, { uid, vista, obra, id: previo ? previo.datos.id : nid("PED") });
      return [
        ...adjuntos(v.fotos, {
          proyectoId: obra.id,
          ref: d.id,
          desc: "Pedido: " + d.motivo.slice(0, 60),
          cat: "MATERIALES",
          tipo: "Pedido",
        }),
        { tipo: "registro", col: "pedidos", datos: d, titulo: "Pedido de material", editar: { ruta: "/pedir" }, v },
      ];
    }, "Pedido enviado. Le avisaremos la respuesta.");
  return (
    <Pantalla>
      <H1>Pedir material</H1>
      <P chico>
        {obra.codigo} · {obra.cliente}
      </P>
      {f.rechazo ? <Nota tono="mal">{f.rechazo}</Nota> : null}
      <CMateriales l="¿Qué falta?" valor={v.items} alCambiar={x => poner({ items: x })} />
      <CTexto l="¿Para qué lo necesita?" multiline valor={v.motivo} alCambiar={x => poner({ motivo: x })} />
      <CFecha l="¿Para cuándo?" futuro valor={v.para} alCambiar={x => poner({ para: x })} />
      <CAdjuntos l="Foto (si ayuda a explicar)" valor={v.fotos} alCambiar={x => poner({ fotos: x })} />
      <Enviar f={f} onPress={guardar}>
        Enviar pedido
      </Enviar>
    </Pantalla>
  );
}
