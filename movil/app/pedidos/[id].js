import { router, useLocalSearchParams } from "expo-router";
import { PEDIDO, usadoDe } from "@sc360/compartido/gastos.js";
import { Adjuntas, anunciar, detalleItems, preguntar, useYo } from "../../src/formulario";
import { bs, f10, hoy } from "../../src/formato";
import { motor, useVista } from "../../src/sistema";
import { Boton, Ficha, H1, H2, P, Pantalla, Pil } from "../../src/ui";

export default function Pedido() {
  const { id } = useLocalSearchParams(),
    v = useVista(),
    { uid } = useYo(),
    p = v.pedidos.find(x => x.id === id);
  if (!p)
    return (
      <Pantalla refrescar>
        <P>Ese pedido no está disponible. Deslice hacia abajo para actualizar.</P>
      </Pantalla>
    );
  const r = p.respuesta,
    mio = !p.creadoPor || p.creadoPor === uid,
    usado = usadoDe(p.id, v.gastos),
    cambiar = (estado, x, titulo, mensaje) => {
      motor.guardar({ tipo: "registro", col: "pedidos", datos: { ...p, estado, ...x }, titulo: `${titulo} ${p.codigo}` });
      anunciar(mensaje);
    };
  return (
    <Pantalla refrescar>
      <H1>{p.codigo}</H1>
      <Pil tono={{ PENDIENTE: "sol", RECHAZADO: "mal", TECNICO: "ok", ATENDIDO: "ok" }[p.estado]}>{PEDIDO[p.estado]}</Pil>
      {detalleItems(p).map(t => (
        <P key={t}>• {t}</P>
      ))}
      <P>{p.motivo}</P>
      <P chico>
        Pedido el {f10(p.fecha)}
        {p.para ? `, para el ${f10(p.para)}` : ""}
      </P>
      <Adjuntas refs={[p.id]} />
      {r ? (
        <>
          <H2>Respuesta</H2>
          <Ficha tono={p.estado === "RECHAZADO" ? "mal" : "ok"}>
            {r.tope ? <P fuerte>Puede comprar hasta {bs(r.tope)}</P> : null}
            {r.tope && usado ? (
              <P>
                Ya usó {bs(usado)}: le quedan {bs(Math.max(0, r.tope - usado))}
              </P>
            ) : null}
            {r.nota ? <P>{r.nota}</P> : null}
            <P chico>{f10(r.fecha)}</P>
          </Ficha>
        </>
      ) : (
        <P>Su supervisor o la oficina deben responder. Le llegará un aviso.</P>
      )}
      {mio && p.estado === "TECNICO" ? (
        <Boton
          tipo="pri"
          icono="cart"
          onPress={() => (motor.elegirObra(p.proyectoId), router.push({ pathname: "/compra", params: { pedido: p.id } }))}
        >
          Registrar la compra
        </Boton>
      ) : null}
      {mio && ["ALMACEN", "OFICINA", "TECNICO"].includes(p.estado) ? (
        <Boton
          icono="checkmark-circle"
          onPress={() => cambiar("ATENDIDO", { atendido: { por: uid, fecha: hoy() } }, "Atendido", "Pedido terminado.")}
        >
          Ya lo tengo
        </Boton>
      ) : null}
      {mio && p.estado === "PENDIENTE" ? (
        <Boton
          tipo="mal"
          onPress={() =>
            preguntar("¿Anular este pedido?", "La oficina dejará de verlo como pendiente.", "Anular", () =>
              cambiar("ANULADO", {}, "Anular", "Pedido anulado.")
            )
          }
        >
          Anular pedido
        </Boton>
      ) : null}
    </Pantalla>
  );
}
