/** CU-07: orden de transporte. */
import { useLocalSearchParams } from "expo-router";
import { CAdjuntos, CMateriales, CQR, Enviar, miQR, useFormulario, useYo } from "../src/formulario";
import { alCampo, bs, hoy, nid } from "../src/formato";
import { armarTransporte, direccionDe } from "../src/reglas";
import { adjuntos, motor, useObra, useVista } from "../src/sistema";
import { CFecha, CHora, CNumero, COpciones, CSugerido, CTexto, H1, H2, Nota, P, Pantalla } from "../src/ui";

const TEXTOS = [
  "origenT",
  "destinoT",
  "hora",
  "viaje",
  "proveedor",
  "tel",
  "vehiculo",
  "placa",
  "momento",
  "quien",
  "qrId",
  "obs",
];

export default function Transporte() {
  const { id, envio } = useLocalSearchParams(),
    vista = useVista(),
    { uid } = useYo(),
    elegida = useObra(),
    rechazado = envio && motor.leer().cola.find(e => e.id === envio),
    g = vista.gastos.find(x => x.id === (id || rechazado?.datos.id)),
    pid = g?.proyectoId || rechazado?.datos.proyectoId,
    obra = pid ? vista.proyectos.find(p => p.id === pid) : elegida,
    f = useFormulario(
      "transporte-" + (g ? g.id : obra?.id),
      () => ({
        origenT: vista.general.direccion || "",
        destinoT: obra ? direccionDe(obra) : "",
        viaje: "Ida",
        momento: "ENTREGA",
        quien: "DIRECTO",
        qrId: (obra && miQR(vista, uid, obra.id)?.id) || "",
        ...(g ? Object.fromEntries(TEXTOS.map(k => [k, g[k] || ""])) : {}),
        items: (g?.items || []).map(i => ({ ...i, cant: alCampo(i.cant) })),
        fecha: g?.fecha || hoy(),
        km: alCampo(g?.km),
        flete: alCampo(g?.flete),
        extra: alCampo(g?.extra),
        fotos: [],
      }),
      envio
    ),
    { v, poner } = f,
    en = k => x => poner({ [k]: x });
  if (!obra || !v) return <Pantalla />;
  const guardar = () =>
    f.enviar(
      v => {
        const d = armarTransporte(v, { uid, vista, obra, id: rechazado ? rechazado.datos.id : nid("GAS"), previo: g });
        return [
          ...adjuntos(v.fotos, { proyectoId: obra.id, ref: d.id, desc: "Transporte de " + d.proveedor }),
          {
            tipo: "gasto",
            col: "gastos",
            datos: d,
            titulo: `Transporte · ${d.proveedor} · ${bs(d.total)}`,
            usa: ["qrs/" + d.qrId],
            editar: { ruta: "/transporte", params: g ? { id: g.id } : {} },
            v,
          },
        ];
      },
      g ? "Orden corregida." : "Orden creada. Al llegar la carga, registre la entrega."
    );
  return (
    <Pantalla>
      <H1>{g ? "Corregir transporte" : "Orden de transporte"}</H1>
      <P chico>
        {obra.codigo} · {obra.cliente}
      </P>
      {f.rechazo ? <Nota tono="mal">{f.rechazo}</Nota> : null}
      {g?.observado ? <Nota tono="mal">La oficina pidió corregir: {g.observado.motivo}</Nota> : null}
      <Nota>Paneles de canto, protegidos y amarrados. Inversor y baterías en su caja, sin peso encima.</Nota>
      <CMateriales l="¿Qué se transporta?" valor={v.items} alCambiar={en("items")} />
      <H2>Ruta</H2>
      <CTexto l="Desde" valor={v.origenT} alCambiar={en("origenT")} />
      <CTexto l="Hasta" valor={v.destinoT} alCambiar={en("destinoT")} />
      <CFecha l="Fecha" futuro valor={v.fecha} alCambiar={en("fecha")} />
      <CHora l="Hora de salida" valor={v.hora} alCambiar={en("hora")} />
      <COpciones l="Recorrido" enLinea op={["Ida", "Ida y vuelta"]} valor={v.viaje} alCambiar={en("viaje")} />
      <CNumero l="Distancia total" u="km" ayuda="Puede completarla al entregar" valor={v.km} alCambiar={en("km")} />
      <H2>Transportista</H2>
      <CSugerido
        l="Nombre o empresa"
        lista={vista.gastos.filter(x => x.tipo === "TRANSPORTE").map(x => x.proveedor)}
        valor={v.proveedor}
        alCambiar={en("proveedor")}
      />
      <CTexto l="Teléfono" keyboardType="phone-pad" valor={v.tel} alCambiar={en("tel")} />
      <CTexto l="Vehículo" placeholder="Camioneta, camión, taxi" valor={v.vehiculo} alCambiar={en("vehiculo")} />
      <CTexto l="Placa" autoCapitalize="characters" valor={v.placa} alCambiar={en("placa")} />
      <H2>Costo</H2>
      <CNumero l="Flete acordado" u="Bs" valor={v.flete} alCambiar={en("flete")} />
      <CNumero l="Peajes, carga y descarga" u="Bs" valor={v.extra} alCambiar={en("extra")} />
      <COpciones
        l="¿Cuándo se paga?"
        op={[
          ["ENTREGA", "Al entregar la carga"],
          ["ANTICIPO", "Por adelantado"],
        ]}
        valor={v.momento}
        alCambiar={en("momento")}
      />
      <COpciones
        l="¿Quién paga?"
        op={[
          ["DIRECTO", "Páguenle al transportista"],
          ["REPOSICION", "Pago yo: solicito la reposición"],
        ]}
        valor={v.quien}
        alCambiar={en("quien")}
      />
      <CQR obra={obra} rol={v.quien === "DIRECTO" ? "Transportista" : "Instalador"} valor={v.qrId} alCambiar={en("qrId")} />
      <CAdjuntos l="Foto de la carga o de la cotización" conPdf valor={v.fotos} alCambiar={en("fotos")} />
      <CTexto l="Comentario" multiline valor={v.obs} alCambiar={en("obs")} />
      <Enviar f={f} onPress={guardar}>
        {g ? "Guardar" : "Crear orden"}
      </Enviar>
    </Pantalla>
  );
}
