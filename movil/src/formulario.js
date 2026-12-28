/** Formularios: borrador guardado en el teléfono, materiales, adjuntos y QR de cobro. */
import { getDocumentAsync } from "expo-document-picker";
import { launchCameraAsync, launchImageLibraryAsync, requestCameraPermissionsAsync } from "expo-image-picker";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Image, Modal, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { norma } from "@sc360/compartido/gastos.js";
import { preparar } from "./archivos";
import { bs, leerNumero, num, r2 } from "./formato";
import { vigenteQR } from "./reglas";
import { fuente, motor, useEstado, useVista } from "./sistema";
import { Boton, C, Campo, CNumero, COpciones, CTexto, Entrada, Icono, Nota, P } from "./ui";

/** Dice qué pasó de verdad: llegó a la oficina, o espera en el teléfono. Un rechazo ya muestra su propio motivo. */
export async function anunciar(mensaje) {
  await Promise.race([motor.sincronizar(), new Promise(r => setTimeout(r, 2500))]);
  const { cola, aviso } = motor.leer();
  if (aviso.startsWith("No se guardó")) return;
  motor.avisar(cola.length > motor.detenidos().size ? "Guardado en el teléfono. Se enviará en cuanto haya señal." : mensaje);
}

/** Preguntar antes de algo que no tiene vuelta atrás. */
export const preguntar = (titulo, texto, boton, hacer) =>
  Platform.OS === "web"
    ? globalThis.confirm(`${titulo}\n${texto}`) && hacer()
    : Alert.alert(titulo, texto, [
        { text: "Volver", style: "cancel" },
        { text: boton, style: "destructive", onPress: hacer },
      ]);

/**
 * v = lo escrito en pantalla. Se guarda solo: si entra una llamada o Android cierra la app, al volver sigue ahí.
 * rechazado = identificador del envío que el servidor no aceptó y ahora se corrige.
 */
export function useFormulario(clave, inicial, rechazado) {
  const [v, setV] = useState(null),
    [error, setError] = useState(""),
    [ocupado, setOcupado] = useState(false),
    t = useRef(null),
    hecho = useRef(false);
  const envio = rechazado ? motor.leer().cola.find(e => e.id === rechazado) : null;
  const k = envio ? "envio-" + rechazado : clave;
  useEffect(() => {
    let vivo = true;
    motor.borrador.leer(k).then(b => vivo && setV({ ...inicial(), ...(envio ? { ...envio.v, fotos: [] } : {}), ...(b || {}) }));
    return () => {
      vivo = false;
    };
    // El formulario se prepara una sola vez, al abrirlo.
  }, [k]);
  const poner = useCallback(
    x =>
      setV(a => {
        const n = { ...a, ...(typeof x === "function" ? x(a) : x) };
        clearTimeout(t.current);
        t.current = setTimeout(() => !hecho.current && motor.borrador.poner(k, n), 400);
        return n;
      }),
    [k]
  );
  /** hacer(v) devuelve los envíos, o lanza un Error con lo que falta. */
  const enviar = async (hacer, mensaje) => {
    setError("");
    setOcupado(true);
    try {
      await motor.guardar(...(await hacer(v)));
      hecho.current = true;
      clearTimeout(t.current);
      await motor.borrador.poner(k, null);
      anunciar(mensaje);
      router.canGoBack() ? router.back() : router.replace("/");
    } catch (e) {
      setError(e.message);
    }
    setOcupado(false);
  };
  return { v, poner, enviar, error, ocupado, rechazo: envio?.error || "" };
}

export const Enviar = ({ f, children, onPress }) => (
  <View style={{ marginTop: 18 }}>
    {f.error ? <Nota tono="mal">{f.error}</Nota> : null}
    <Boton tipo="pri" ocupado={f.ocupado} onPress={onPress}>
      {children}
    </Boton>
  </View>
);

/* ---------- materiales ---------- */
export function CMateriales({ l, valor = [], alCambiar, conPrecio }) {
  const [abierto, setAbierto] = useState(false),
    editar = (k, x) => alCambiar(valor.map((i, j) => (j === k ? { ...i, ...x } : i)));
  const suma = r2(valor.reduce((a, i) => a + (leerNumero(i.cant) || 0) * (leerNumero(i.precio) || 0), 0));
  return (
    <Campo l={l}>
      {valor.map((i, k) => (
        <View key={k} style={{ borderWidth: 1, borderColor: C.li, borderRadius: 10, padding: 12, marginBottom: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
            <P fuerte style={{ flex: 1 }}>
              {i.desc}
            </P>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={"Quitar " + i.desc}
              hitSlop={12}
              onPress={() => alCambiar(valor.filter((_, j) => j !== k))}
            >
              <Icono name="trash-outline" size={24} color={C.ro} />
            </Pressable>
          </View>
          {i.cod ? null : <CTexto l="Marca, modelo o medida" valor={i.spec} alCambiar={x => editar(k, { spec: x })} />}
          <View style={{ flexDirection: "row", gap: 10 }}>
            <View style={{ flex: 1 }}>
              <CNumero l="Cantidad" u={i.cod ? i.u : ""} valor={i.cant} alCambiar={x => editar(k, { cant: x })} />
            </View>
            {i.cod ? null : (
              <View style={{ flex: 1 }}>
                <CTexto l="Unidad" valor={i.u} placeholder="u, m, caja" alCambiar={x => editar(k, { u: x })} />
              </View>
            )}
            {conPrecio ? (
              <View style={{ flex: 1 }}>
                <CNumero l="Precio c/u" u="Bs" valor={i.precio} alCambiar={x => editar(k, { precio: x })} />
              </View>
            ) : null}
          </View>
        </View>
      ))}
      {conPrecio && suma > 0 ? <P fuerte>Suma de los precios: {bs(suma)}</P> : null}
      <Boton chico icono="add" onPress={() => setAbierto(true)}>
        Agregar material
      </Boton>
      {abierto ? (
        <Elegir
          cerrar={() => setAbierto(false)}
          elegir={m => (setAbierto(false), alCambiar([...valor, { cant: "", precio: "", ...m }]))}
        />
      ) : null}
    </Campo>
  );
}

function Elegir({ cerrar, elegir }) {
  const { materiales } = useVista(),
    [q, setQ] = useState(""),
    p = q.split(/\s+/).map(norma).filter(Boolean),
    l = materiales.filter(m => p.every(x => norma(`${m.desc} ${m.spec || ""} ${m.cod}`).includes(x))).slice(0, 40);
  return (
    <Modal animationType="slide" onRequestClose={cerrar}>
      <SafeAreaView style={{ flex: 1, padding: 16 }}>
        <Entrada autoFocus accessibilityLabel="Buscar material" placeholder="Buscar material" value={q} onChangeText={setQ} />
        <ScrollView keyboardShouldPersistTaps="handled" style={{ flex: 1, marginTop: 8 }}>
          {l.map(m => (
            <Pressable
              key={m.cod}
              accessibilityRole="button"
              onPress={() => elegir({ cod: m.cod, desc: m.desc, u: m.u, spec: m.spec || "" })}
              style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: C.li }}
            >
              <P fuerte>{m.desc}</P>
              <P chico>{[m.spec, m.u, m.cod].filter(Boolean).join(" · ")}</P>
            </Pressable>
          ))}
          {q.trim().length > 2 ? (
            <Boton
              chico
              icono="create-outline"
              onPress={() => elegir({ cod: "", desc: q.trim(), u: "", spec: "" })}
            >{`No está en la lista: agregar «${q.trim()}»`}</Boton>
          ) : null}
        </ScrollView>
        <Boton chico onPress={cerrar}>
          Volver
        </Boton>
      </SafeAreaView>
    </Modal>
  );
}

/* ---------- fotos y PDF ---------- */
export async function tomarFoto() {
  const p = await requestCameraPermissionsAsync();
  if (!p.granted)
    throw new Error("Falta el permiso de la cámara. Actívelo en los ajustes del teléfono, o elija una foto de la galería.");
  const r = await launchCameraAsync({ mediaTypes: ["images"], quality: 1 });
  return r.canceled ? [] : r.assets;
}
const galeria = async varias => {
  const r = await launchImageLibraryAsync({
    mediaTypes: ["images"],
    quality: 1,
    allowsMultipleSelection: varias,
    selectionLimit: varias ? 10 : 1,
  });
  return r.canceled ? [] : r.assets;
};
const pdf = async () => {
  const r = await getDocumentAsync({ type: "application/pdf", copyToCacheDirectory: true, multiple: true });
  return r.canceled ? [] : r.assets.map(a => ({ ...a, mimeType: "application/pdf" }));
};

export function CAdjuntos({ l, ayuda, valor = [], alCambiar, conPdf, una, soloGaleria }) {
  const [ocupado, setOcupado] = useState(false),
    [error, setError] = useState("");
  const traer = async de => {
    setError("");
    setOcupado(true);
    try {
      const n = [];
      for (const a of await de()) n.push(await preparar(a));
      const nuevas = n.filter(x => !valor.some(y => y.sha256 === x.sha256));
      if (nuevas.length) alCambiar(una ? nuevas.slice(-1) : [...valor, ...nuevas]);
    } catch (e) {
      setError(e.message);
    }
    setOcupado(false);
  };
  return (
    <Campo l={l} ayuda={ayuda}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {valor.map(a => (
          <View key={a.id}>
            {a.pdf ? (
              <View
                style={{ width: 96, height: 96, borderRadius: 8, backgroundColor: C.fo, padding: 8, justifyContent: "center" }}
              >
                <Icono name="document-text" size={28} color={C.az} />
                <Text numberOfLines={2} style={{ fontSize: 12 }}>
                  {a.nombre}
                </Text>
              </View>
            ) : (
              <Image source={fuente(a, true)} style={{ width: 96, height: 96, borderRadius: 8 }} accessibilityLabel={l} />
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Quitar"
              hitSlop={8}
              onPress={() => alCambiar(valor.filter(x => x.id !== a.id))}
              style={{ position: "absolute", right: -4, top: -4, backgroundColor: "#fff", borderRadius: 14 }}
            >
              <Icono name="close-circle" size={28} color={C.ro} />
            </Pressable>
          </View>
        ))}
      </View>
      {error ? <Nota tono="mal">{error}</Nota> : null}
      {soloGaleria ? null : (
        <Boton chico icono="camera" ocupado={ocupado} onPress={() => traer(tomarFoto)}>
          Tomar foto
        </Boton>
      )}
      <Boton chico icono="images" ocupado={ocupado} onPress={() => traer(() => galeria(!una))}>
        Elegir de la galería
      </Boton>
      {conPdf ? (
        <Boton chico icono="document-attach" ocupado={ocupado} onPress={() => traer(pdf)}>
          Adjuntar un PDF
        </Boton>
      ) : null}
    </Campo>
  );
}

/** Fotos y PDF ya registrados con una referencia. */
export function Adjuntas({ refs }) {
  const { fotos, documentos } = useVista(),
    [grande, setGrande] = useState(null),
    l = fotos.filter(f => refs.includes(f.ref)),
    d = documentos.filter(f => refs.includes(f.ref));
  if (!l.length && !d.length) return null;
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginVertical: 8 }}>
      {l.map(f => (
        <Pressable key={f.id} accessibilityRole="imagebutton" accessibilityLabel={f.desc || "Foto"} onPress={() => setGrande(f)}>
          <Image source={fuente(f, true)} style={{ width: 84, height: 84, borderRadius: 8, backgroundColor: C.fo }} />
        </Pressable>
      ))}
      {d.map(f => (
        <P key={f.id} chico>
          PDF: {f.nombre || f.desc}
        </P>
      ))}
      {grande ? (
        <Modal animationType="fade" onRequestClose={() => setGrande(null)}>
          <SafeAreaView style={{ flex: 1, backgroundColor: "#000", padding: 12 }}>
            <Image source={fuente(grande)} resizeMode="contain" style={{ flex: 1 }} accessibilityLabel={grande.desc || "Foto"} />
            <Boton onPress={() => setGrande(null)}>Cerrar</Boton>
          </SafeAreaView>
        </Modal>
      ) : null}
    </View>
  );
}

/* ---------- QR de cobro ---------- */
export const nombreQR = q => [q.titular, q.banco, q.rol].filter(Boolean).join(" · ") + (q.pred ? " (predeterminado)" : "");
export const misQR = (vista, pid) =>
  vista.qrs.filter(q => q.proyectoId === pid && vigenteQR(q)).sort((a, b) => !!b.pred - !!a.pred);
/** El que se propone: primero el propio. */
export const miQR = (vista, uid, pid) => {
  const l = misQR(vista, pid),
    m = l.filter(q => (!q.creadoPor || q.creadoPor === uid) && q.rol === "Instalador");
  return m[0] || l.find(q => q.pred) || null;
};
/** La pantalla «Cargar QR» deja aquí el que acaba de guardar, para elegirlo al volver. */
export const recienQR = { id: "" };

export function CQR({ obra, valor, alCambiar, rol }) {
  const vista = useVista(),
    l = misQR(vista, obra.id);
  useFocusEffect(
    useCallback(() => {
      if (recienQR.id) alCambiar(recienQR.id);
      recienQR.id = "";
    }, []) // sólo al volver a esta pantalla
  );
  return (
    <View>
      {l.length ? (
        <COpciones
          l="¿A qué QR le pagamos?"
          ayuda="Confirme que el titular es quien debe cobrar"
          op={l.map(q => [q.id, nombreQR(q)])}
          valor={valor}
          alCambiar={alCambiar}
        />
      ) : (
        <Campo l="¿A qué QR le pagamos?">
          <P>Todavía no hay un QR de cobro en esta obra.</P>
        </Campo>
      )}
      <Boton chico icono="qr-code" onPress={() => router.push({ pathname: "/qr", params: { rol } })}>
        {l.length ? "Cargar otro QR" : "Cargar un QR"}
      </Boton>
    </View>
  );
}

export const useYo = () => {
  const { usuario } = useEstado();
  return { uid: usuario?.id, nombre: useVista().usuario.persona || usuario?.nombre || "" };
};
export const detalleItems = g => (g.items || []).map(i => `${i.desc}: ${num(i.cant)} ${i.u || ""}`.trim());
