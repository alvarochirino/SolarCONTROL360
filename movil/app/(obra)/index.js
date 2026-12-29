import { router } from "expo-router";
import { useState } from "react";
import { Linking } from "react-native";
import { norma } from "@sc360/compartido/gastos.js";
import { preguntar, useYo } from "../../src/formulario";
import { direccionDe, tareas, trato } from "../../src/reglas";
import { claveDe } from "../../src/motor";
import { motor, useEstado, useObra, useVista } from "../../src/sistema";
import { Boton, COpciones, CTexto, Ficha, H1, H2, Nota, P, Pantalla } from "../../src/ui";

/** Envío que el servidor no aceptó: se corrige con lo que ya estaba escrito, se reintenta o se descarta. */
function Rechazado({ e }) {
  const espera = !e.error;
  return (
    <Ficha tono={espera ? "gris" : "mal"}>
      <P fuerte>{e.titulo}</P>
      {espera ? <P chico>Se enviará cuando corrija lo anterior.</P> : <P>{e.error}</P>}
      {espera ? null : (
        <>
          {e.editar ? (
            <Boton
              chico
              tipo="pri"
              onPress={() => router.push({ pathname: e.editar.ruta, params: { ...e.editar.params, envio: e.id } })}
            >
              Corregir
            </Boton>
          ) : null}
          <Boton chico onPress={() => motor.reintentar(e.id)}>
            Intentar otra vez
          </Boton>
          <Boton
            chico
            tipo="mal"
            onPress={() =>
              preguntar("¿Descartar este registro?", "Se borra del teléfono y no llegará a la oficina.", "Descartar", () =>
                motor.descartar(e.id)
              )
            }
          >
            Descartar
          </Boton>
        </>
      )}
    </Ficha>
  );
}

const Tarea = ({ t }) => (
  <Ficha tono={t.c} onPress={() => router.push(t.ir)}>
    <P fuerte>{t.t}</P>
    <P chico>{t.d}</P>
  </Ficha>
);

export default function Inicio() {
  const vista = useVista(),
    { cola, base } = useEstado(),
    obra = useObra(),
    { uid, nombre, tecnico } = useYo(),
    [elegir, setElegir] = useState(false),
    [busca, setBusca] = useState("");
  const det = motor.detenidos(),
    mal = cola.filter(e => det.has(e.id)),
    todas = tareas(vista, uid),
    lista = todas.filter(t => t.obra === obra?.id),
    otras = todas.filter(t => t.obra !== obra?.id),
    por = cola.filter(e => !det.has(e.id));
  if (!vista.proyectos.length)
    return (
      <Pantalla refrescar>
        <H1>Hola{nombre ? ", " + trato(nombre) : ""}</H1>
        <P>
          {base.al
            ? tecnico
              ? "Todavía no tiene obras asignadas. Pida a su supervisor que lo agregue a la cuadrilla."
              : "Todavía no hay obras. Créelas en la consola web y aparecerán aquí."
            : "Conéctese a internet una vez para traer sus obras."}
        </P>
        <Boton onPress={() => motor.sincronizar()}>Buscar otra vez</Boton>
      </Pantalla>
    );
  const mapa = obra && (obra.lat ? `${+obra.lat},${+obra.lon}` : direccionDe(obra));
  return (
    <Pantalla refrescar>
      <H1>Hola{nombre ? ", " + trato(nombre) : ""}</H1>
      {obra ? (
        <Ficha>
          <P fuerte>
            {obra.codigo} · {obra.cliente}
          </P>
          <P>{direccionDe(obra)}</P>
          {obra.cerrado ? <Nota>Esta obra ya está cerrada: sólo se puede consultar.</Nota> : null}
          {mapa ? (
            <Boton
              chico
              icono="navigate"
              onPress={() => Linking.openURL("https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(mapa))}
            >
              Cómo llegar
            </Boton>
          ) : null}
          {vista.proyectos.length > 1 ? (
            <Boton chico icono="swap-horizontal" onPress={() => setElegir(!elegir)}>
              Cambiar de obra
            </Boton>
          ) : null}
        </Ficha>
      ) : null}
      {elegir ? (
        <>
          {vista.proyectos.length > 8 ? (
            <CTexto l="Buscar obra" placeholder="Código, cliente o dirección" valor={busca} alCambiar={setBusca} />
          ) : null}
          <COpciones
            l={tecnico ? "Mis obras" : "Obras"}
            op={vista.proyectos
              .filter(p => norma(`${p.codigo} ${p.cliente} ${direccionDe(p)}`).includes(norma(busca)))
              .slice(0, 30)
              .map(p => [p.id, `${p.codigo} · ${p.cliente}`])}
            valor={obra?.id}
            alCambiar={id => (motor.elegirObra(id), setElegir(false), setBusca(""))}
          />
        </>
      ) : null}
      {mal.length ? <H2>No se guardaron</H2> : null}
      {mal.map(e => (
        <Rechazado key={e.id + claveDe(e)} e={e} />
      ))}
      <H2>Por hacer</H2>
      {lista.map(t => (
        <Tarea key={t.ir + t.t} t={t} />
      ))}
      {lista.length ? null : (
        <P>
          {otras.length ? "Nada pendiente en esta obra." : "No tiene pendientes."} Aquí verá los materiales por recibir, las
          respuestas a sus pedidos y sus pagos.
        </P>
      )}
      {otras.length ? <H2>En otras obras</H2> : null}
      {otras.slice(0, 15).map(t => (
        <Tarea key={t.ir + t.t} t={t} />
      ))}
      {otras.length > 15 ? <P chico>y {otras.length - 15} más. Cambie de obra para verlos.</P> : null}
      {por.length ? (
        <>
          <H2>Por enviar</H2>
          {por.slice(0, 12).map(e => (
            <P key={e.id} chico>
              • {e.titulo}
            </P>
          ))}
          {por.length > 12 ? <P chico>y {por.length - 12} más</P> : null}
        </>
      ) : null}
    </Pantalla>
  );
}
