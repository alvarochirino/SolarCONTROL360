/** CU-08: QR de cobro de la obra. */
import { scanFromURLAsync } from "expo-camera";
import { useLocalSearchParams } from "expo-router";
import { Pressable } from "react-native";
import { norma } from "@sc360/compartido/gastos.js";
import { huella } from "../src/archivos";
import { CAdjuntos, Enviar, misQR, recienQR, useFormulario, useYo } from "../src/formulario";
import { hoy, nid } from "../src/formato";
import { adjuntos, useObra, useVista } from "../src/sistema";
import { C, CFecha, COpciones, CTexto, H1, Icono, P, Pantalla } from "../src/ui";

export default function QR() {
  const { rol } = useLocalSearchParams(),
    vista = useVista(),
    obra = useObra(),
    { nombre } = useYo(),
    f = useFormulario("qr-" + obra?.id, () => ({
      fotos: [],
      titular: rol && rol !== "Instalador" ? "" : nombre,
      banco: "",
      rol: rol || "Instalador",
      uso: "VARIOS",
      vence: "",
      pred: !rol || rol === "Instalador",
    })),
    { v, poner } = f;
  if (!obra || !v) return <Pantalla />;
  const guardar = () =>
    f.enviar(async v => {
      const foto = v.fotos[0];
      if (!foto) throw new Error("Falta la imagen del QR.");
      if (!v.titular.trim()) throw new Error("Falta el nombre del titular de la cuenta.");
      if (v.vence && v.vence < hoy()) throw new Error("Ese QR ya venció. Genere uno nuevo en su banco.");
      const t = await scanFromURLAsync(foto.local, ["qr"]).then(
          r => r[0]?.data || "",
          () => ""
        ),
        h = t ? await huella(t) : "",
        otro = h && vista.qrs.find(q => q.huella === h && norma(q.titular) !== norma(v.titular)),
        igual = h && misQR(vista, obra.id).find(q => q.huella === h);
      if (otro) throw new Error(`Este mismo QR ya está registrado a nombre de ${otro.titular}. Revise el titular.`);
      if (igual) {
        recienQR.id = igual.id;
        return [];
      }
      const id = nid("QR"),
        suyos = vista.qrs.filter(q => q.proyectoId === obra.id && q.pred);
      recienQR.id = id;
      return [
        ...adjuntos(v.fotos, {
          proyectoId: obra.id,
          ref: id,
          desc: "QR de cobro de " + v.titular.trim(),
          tipo: "Identificación",
        }),
        ...(v.pred
          ? suyos.map(q => ({ tipo: "registro", col: "qrs", datos: { ...q, pred: false }, titulo: "QR anterior" }))
          : []),
        {
          tipo: "registro",
          col: "qrs",
          titulo: "QR de cobro",
          datos: {
            id,
            proyectoId: obra.id,
            titular: v.titular.trim(),
            banco: v.banco.trim(),
            uso: v.uso,
            vence: v.vence,
            rol: v.rol,
            pred: v.pred,
            fotoId: foto.id,
            huella: h,
            legible: !!t,
          },
        },
      ];
    }, "QR guardado.");
  return (
    <Pantalla>
      <H1>QR de cobro</H1>
      <P>Suba la imagen que genera su banco. Mejor la captura original que una foto de la pantalla.</P>
      <CAdjuntos l="Imagen del QR" una valor={v.fotos} alCambiar={x => poner({ fotos: x })} />
      <CTexto
        l="Titular de la cuenta"
        ayuda="Tal como figura en el banco"
        valor={v.titular}
        alCambiar={x => poner({ titular: x })}
      />
      <CTexto l="Banco o billetera" valor={v.banco} alCambiar={x => poner({ banco: x })} />
      <COpciones
        l="¿De quién es?"
        enLinea
        op={["Instalador", "Proveedor", "Transportista"]}
        valor={v.rol}
        alCambiar={x => poner({ rol: x, ...(x === "Instalador" ? {} : { pred: false }) })}
      />
      <COpciones
        l="¿Cuántas veces sirve?"
        op={[
          ["VARIOS", "Varias veces, con monto libre"],
          ["UNICO", "Un solo pago"],
        ]}
        valor={v.uso}
        alCambiar={x => poner({ uso: x })}
      />
      <CFecha l="Fecha de vencimiento, si su banco la indica" futuro valor={v.vence} alCambiar={x => poner({ vence: x })} />
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: v.pred }}
        onPress={() => poner({ pred: !v.pred })}
        style={{ flexDirection: "row", gap: 10, alignItems: "center", minHeight: 52, marginTop: 10 }}
      >
        <Icono name={v.pred ? "checkbox" : "square-outline"} size={26} color={v.pred ? C.ve : C.gr} />
        <P>Proponer este QR en mis próximos gastos de la obra</P>
      </Pressable>
      <Enviar f={f} onPress={guardar}>
        Guardar QR
      </Enviar>
    </Pantalla>
  );
}
