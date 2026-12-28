import { router } from "expo-router";
import { Image, View } from "react-native";
import { miQR, useYo } from "../../src/formulario";
import { bs, f10, r2 } from "../../src/formato";
import { ESTADO, TIPO } from "../../src/reglas";
import { fuente, useObra, useVista } from "../../src/sistema";
import { Boton, Ficha, H1, H2, P, Pantalla, Pil } from "../../src/ui";

const suma = l => r2(l.reduce((a, g) => a + (g.total || 0), 0));

export default function Gastos() {
  const v = useVista(),
    obra = useObra(),
    { uid } = useYo();
  if (!obra)
    return (
      <Pantalla refrescar>
        <P>Elija una obra en Inicio.</P>
      </Pantalla>
    );
  const l = v.gastos
      .filter(g => g.proyectoId === obra.id && g.estado !== "ANULADO" && (!g.creadoPor || g.creadoPor === uid))
      .sort((a, b) => String(b.creadoEn).localeCompare(String(a.creadoEn))),
    q = miQR(v, uid, obra.id),
    foto = q && v.fotos.find(f => f.id === q.fotoId),
    d = v.general.compraDirecta;
  return (
    <Pantalla refrescar>
      <H1>Gastos y pagos</H1>
      <P chico>
        {obra.codigo} · {obra.cliente}
      </P>
      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Ficha tono="sol">
            <P chico>Por cobrar</P>
            <P fuerte>{bs(suma(l.filter(g => ["ENVIADO", "RECLAMO"].includes(g.estado))))}</P>
          </Ficha>
        </View>
        <View style={{ flex: 1 }}>
          <Ficha tono="ok">
            <P chico>Pagado</P>
            <P fuerte>{bs(suma(l.filter(g => ["PAGADO", "CONFIRMADO"].includes(g.estado))))}</P>
          </Ficha>
        </View>
      </View>
      {obra.cerrado ? (
        <P>Esta obra ya está cerrada y no admite gastos nuevos.</P>
      ) : (
        <>
          <Boton tipo="pri" icono="cart" onPress={() => router.push("/compra")}>
            Registrar una compra
          </Boton>
          <P chico>
            {d > 0
              ? `Hasta ${bs(d)} compra sin pedir autorización. Para más, primero haga un pedido de material.`
              : "Antes de comprar, haga un pedido de material para que lo autoricen."}
          </P>
          <Boton icono="car" onPress={() => router.push("/transporte")}>
            Pedir un transporte
          </Boton>
        </>
      )}
      <H2>Mi QR de cobro</H2>
      <Ficha tono={q ? "ok" : "sol"}>
        {q ? (
          <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
            {foto ? (
              <Image
                source={fuente(foto, true)}
                style={{ width: 72, height: 72, borderRadius: 6 }}
                accessibilityLabel="QR de cobro"
              />
            ) : null}
            <View style={{ flex: 1 }}>
              <P fuerte>{q.titular}</P>
              <P chico>{[q.banco, q.vence ? "vence " + f10(q.vence) : ""].filter(Boolean).join(" · ")}</P>
            </View>
          </View>
        ) : (
          <P>Cárguelo una sola vez y servirá para todas las reposiciones de esta obra.</P>
        )}
        {obra.cerrado ? null : (
          <Boton chico icono="qr-code" onPress={() => router.push("/qr")}>
            {q ? "Cambiar mi QR" : "Cargar mi QR"}
          </Boton>
        )}
      </Ficha>
      <H2>Mis registros</H2>
      {l.map(g => (
        <Ficha key={g.id} tono={ESTADO[g.estado][1]} onPress={() => router.push("/gastos/" + g.id)}>
          <P fuerte>
            {TIPO[g.tipo]} · {bs(g.total)}
          </P>
          <Pil tono={ESTADO[g.estado][1]}>{ESTADO[g.estado][0]}</Pil>
          <P chico>
            {g.proveedor} · {f10(g.fecha)} · {g.codigo}
          </P>
        </Ficha>
      ))}
      {l.length ? null : <P>Todavía no registró gastos en esta obra.</P>}
    </Pantalla>
  );
}
