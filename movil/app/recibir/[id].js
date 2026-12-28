/** CU-03: levantamiento de lo que llegó. Se cuenta cada material, se leen las series y se fotografía. */
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { porRecibir } from "@sc360/compartido/recepcion.js";
import { Escaner } from "../../src/escaner";
import { Adjuntas, CAdjuntos, Enviar, useFormulario, useYo } from "../../src/formulario";
import { f10, hora, hoy, leerNumero, nid, num } from "../../src/formato";
import { armarRecepcion } from "../../src/reglas";
import { adjuntos, motor, useVista } from "../../src/sistema";
import { Boton, C, CFecha, CHora, CNumero, CSugerido, CTexto, Ficha, H1, H2, Icono, Nota, P, Pantalla } from "../../src/ui";

export default function Recibir() {
  const { id, envio } = useLocalSearchParams(),
    c = useVista().compras.find(x => x.id === id);
  if (!c)
    return (
      <Pantalla refrescar>
        <P>Esa orden ya no está disponible. Deslice hacia abajo para actualizar.</P>
      </Pantalla>
    );
  const hechas = c.recepciones || [];
  return (
    <Pantalla>
      <H1>{c.codigo}</H1>
      <P>
        {c.proveedor}
        {c.entrega ? ` · previsto para el ${f10(c.entrega)}` : ""}
      </P>
      {c.paso < 7 ? <Contar c={c} envio={envio} /> : <Nota tono="ok">Esta orden se recibió por completo. Gracias.</Nota>}
      {hechas.length ? <H2>Recepciones registradas</H2> : null}
      {hechas.map(r => (
        <Ficha key={r.id}>
          <P fuerte>
            {f10(r.fecha)} {r.hora} · {r.resultado}
          </P>
          <P chico>
            {r.factura} · recibió {r.responsable}
          </P>
          {(r.items || [])
            .filter(i => i.ok || i.mal)
            .map(i => (
              <P key={i.cod + i.desc}>
                • {i.desc}: {num(i.ok)} {i.u}
                {i.mal ? `, ${num(i.mal)} con daño` : ""}
              </P>
            ))}
          {r.obs ? <P>{r.obs}</P> : null}
          <Adjuntas refs={[r.id]} />
        </Ficha>
      ))}
    </Pantalla>
  );
}

function Contar({ c, envio }) {
  const vista = useVista(),
    { uid, nombre } = useYo(),
    [leyendo, setLeyendo] = useState(null),
    f = useFormulario(
      "recibir-" + c.id,
      () => ({
        proveedor: c.proveedor,
        factura: "",
        fecha: hoy(),
        hora: hora(),
        responsable: nombre,
        rechazo: false,
        obs: "",
        items: {},
        fotos: [],
      }),
      envio
    ),
    { v, poner } = f,
    pend = porRecibir(c);
  if (!v) return null;
  const item = (i, x) => poner(a => ({ items: { ...a.items, [i]: { ...(a.items[i] || {}), ...x } } })),
    contados = pend.filter(x => leerNumero((v.items[x.i] || {}).ok) !== null).length,
    dif = pend.some(x => {
      const d = v.items[x.i] || {},
        ok = leerNumero(d.ok);
      return leerNumero(d.mal) > 0 || (ok !== null && ok < x.pend);
    }),
    leer = pend.find(x => x.i === leyendo);
  const guardar = () =>
    f.enviar(v => {
      const previo = envio && motor.leer().cola.find(e => e.id === envio),
        r = armarRecepcion(v, { uid, vista, compra: c, id: previo ? previo.recepcion.id : nid("REC") });
      if (!v.fotos.length && !previo) throw new Error("Tome al menos una foto de lo recibido.");
      return [
        ...adjuntos(v.fotos, {
          proyectoId: c.proyectoId,
          ref: r.id,
          desc: "Recepción " + r.factura,
          cat: "MATERIALES",
          tipo: "Recepción",
        }),
        {
          tipo: "recepcion",
          compraId: c.id,
          recepcion: r,
          titulo: `Recepción de ${c.codigo}`,
          editar: { ruta: "/recibir/[id]", params: { id: c.id } },
          v,
        },
      ];
    }, "Recepción enviada. Muchas gracias.");
  return (
    <>
      {f.rechazo ? <Nota tono="mal">{f.rechazo}</Nota> : null}
      <Nota>Cuente antes de firmar al proveedor. Al descargar, levante entre dos y con la espalda recta.</Nota>
      {v.rechazo ? null : (
        <H2>
          Conteo: {contados} de {pend.length}
        </H2>
      )}
      {v.rechazo
        ? null
        : pend.map(x => {
            const d = v.items[x.i] || {},
              ok = leerNumero(d.ok),
              series = d.series || [],
              eq = String(x.cod || "").startsWith("EQ");
            return (
              <Ficha key={x.i} tono={ok === null ? "gris" : ok === x.pend && !(leerNumero(d.mal) > 0) ? "ok" : "sol"}>
                <P fuerte>{x.desc}</P>
                <P>
                  Se esperan {num(x.pend)} {x.u}
                </P>
                <View style={{ flexDirection: "row", gap: 10 }}>
                  <View style={{ flex: 1 }}>
                    <CNumero l="En buen estado" valor={d.ok} alCambiar={t => item(x.i, { ok: t })} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <CNumero l="Con daño" valor={d.mal} alCambiar={t => item(x.i, { mal: t })} />
                  </View>
                </View>
                {ok === x.pend ? null : (
                  <Boton
                    chico
                    icono="checkmark-done"
                    onPress={() => item(x.i, { ok: String(x.pend).replace(".", ",") })}
                  >{`Conté ${num(x.pend)}: está completo`}</Boton>
                )}
                {eq && ok > 0 ? (
                  <>
                    <CTexto l="Marca" valor={d.marca ?? x.marca} alCambiar={t => item(x.i, { marca: t })} />
                    <CTexto l="Modelo" valor={d.modelo ?? x.modelo} alCambiar={t => item(x.i, { modelo: t })} />
                    <Boton
                      chico
                      icono="barcode"
                      onPress={() => setLeyendo(x.i)}
                    >{`Series: ${series.length} de ${num(ok)}`}</Boton>
                  </>
                ) : null}
              </Ficha>
            );
          })}
      {leer ? (
        <Escaner
          titulo={leer.desc}
          series={(v.items[leer.i] || {}).series || []}
          max={leerNumero(v.items[leer.i].ok)}
          alCambiar={s => item(leer.i, { series: s })}
          cerrar={() => setLeyendo(null)}
        />
      ) : null}
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: v.rechazo }}
        onPress={() => poner({ rechazo: !v.rechazo })}
        style={{ flexDirection: "row", gap: 10, alignItems: "center", minHeight: 52, marginTop: 10 }}
      >
        <Icono name={v.rechazo ? "checkbox" : "square-outline"} size={26} color={v.rechazo ? C.ro : C.gr} />
        <P>Rechazo toda la entrega</P>
      </Pressable>
      <H2>Documento</H2>
      <CTexto l="Número de factura o nota de entrega" valor={v.factura} alCambiar={x => poner({ factura: x })} />
      <CTexto l="Proveedor" valor={v.proveedor} alCambiar={x => poner({ proveedor: x })} />
      <CFecha l="Fecha" valor={v.fecha} alCambiar={x => poner({ fecha: x })} />
      <CHora l="Hora" valor={v.hora} alCambiar={x => poner({ hora: x })} />
      <CSugerido l="¿Quién recibió?" lista={vista.personal} valor={v.responsable} alCambiar={x => poner({ responsable: x })} />
      <CTexto
        l={v.rechazo ? "¿Por qué se rechaza?" : dif ? "¿Qué faltó o llegó dañado?" : "Comentario"}
        multiline
        valor={v.obs}
        alCambiar={x => poner({ obs: x })}
      />
      <CAdjuntos l="Fotos de lo recibido y de la factura" valor={v.fotos} alCambiar={x => poner({ fotos: x })} />
      <Enviar f={f} onPress={guardar}>
        {v.rechazo ? "Registrar el rechazo" : dif ? "Registrar con diferencias" : "Registrar recepción"}
      </Enviar>
    </>
  );
}
