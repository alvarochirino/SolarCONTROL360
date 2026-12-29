/** Piezas de pantalla. Colores de la consola web; tamaños para usar con una mano y con guantes. */
import Ionicons from "@expo/vector-icons/Ionicons";
import { Children, useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { alCampo, f10, hoy, leerFecha } from "./formato";
import { motor, useEstado } from "./sistema";

export const C = {
  az: "#12304f",
  az2: "#1d4a75",
  ve: "#237a49",
  sol: "#f59a23",
  ro: "#c62828",
  gr: "#5b6b7a",
  li: "#c4ced6",
  fo: "#f3f6f8",
  ink: "#17222d",
};
const TONO = {
  ok: ["#dff1e5", "#1a5c37"],
  mal: ["#fbe3e3", "#9b1c1c"],
  sol: ["#fff0d6", "#7a4300"],
  gris: ["#e6edf3", "#12304f"],
};

export const Icono = p => <Ionicons {...p} />;
export const H1 = ({ children }) => (
  <Text accessibilityRole="header" style={s.h1}>
    {children}
  </Text>
);
export const H2 = ({ children }) => (
  <Text accessibilityRole="header" style={s.h2}>
    {children}
  </Text>
);
export const P = ({ children, chico, fuerte, color, style }) => (
  <Text style={[s.p, chico && s.chico, fuerte && s.fuerte, color && { color }, style]}>{children}</Text>
);
export const Pil = ({ tono = "gris", children }) => (
  <View style={[s.pil, { backgroundColor: TONO[tono][0] }]}>
    <Text style={{ color: TONO[tono][1], fontWeight: "700", fontSize: 13 }}>{children}</Text>
  </View>
);
export const Nota = ({ tono = "sol", children }) => (
  <View accessibilityRole={tono === "mal" ? "alert" : undefined} style={[s.nota, { backgroundColor: TONO[tono][0] }]}>
    <Text style={{ color: TONO[tono][1], fontSize: 16, lineHeight: 22 }}>{children}</Text>
  </View>
);

export function Boton({ children, onPress, tipo, ocupado, icono, chico, disabled }) {
  const pri = tipo === "pri",
    mal = tipo === "mal",
    color = pri ? "#fff" : mal ? C.ro : C.az;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(ocupado || disabled), busy: !!ocupado }}
      disabled={ocupado || disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.boton,
        chico && s.botonChico,
        { borderColor: mal ? C.ro : pri ? C.ve : C.az, backgroundColor: pri ? C.ve : "#fff" },
        (pressed || ocupado || disabled) && { opacity: 0.6 },
      ]}
    >
      {ocupado ? <ActivityIndicator color={color} /> : icono ? <Icono name={icono} size={chico ? 18 : 22} color={color} /> : null}
      <Text style={{ color, fontWeight: "700", fontSize: chico ? 15 : 18, textAlign: "center", flexShrink: 1 }}>{children}</Text>
    </Pressable>
  );
}

/** Ficha; si lleva onPress, toda ella se toca. */
export function Ficha({ children, tono, onPress }) {
  const borde = { ok: C.ve, mal: C.ro, sol: C.sol }[tono] || C.li;
  if (!onPress) return <View style={[s.ficha, { borderLeftColor: borde }]}>{children}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [s.ficha, s.fila, { borderLeftColor: borde }, pressed && { backgroundColor: C.fo }]}
    >
      <View style={{ flex: 1 }}>{children}</View>
      <Icono name="chevron-forward" size={22} color={C.gr} />
    </Pressable>
  );
}

/** Campos o fichas en una misma línea; si no caben (teléfono angosto o letra grande), bajan a la siguiente. */
export const Fila = ({ children, min = 120 }) => (
  <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 10 }}>
    {Children.map(children, x =>
      x ? <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: min, minWidth: min }}>{x}</View> : null
    )}
  </View>
);

/** Estado de la conexión y último mensaje, arriba de cada pantalla. */
export function Barra() {
  const { sinRed, enviando, cola, aviso } = useEstado(),
    mal = cola.filter(e => e.error).length,
    n = cola.length - mal;
  useEffect(() => {
    if (!aviso || aviso.startsWith("No se guardó")) return;
    const t = setTimeout(motor.avisoVisto, 6000);
    return () => clearTimeout(t);
  }, [aviso]);
  return (
    <>
      {sinRed || n || mal ? (
        <View style={[s.barra, { backgroundColor: mal ? C.ro : C.az2 }]}>
          <Icono name={mal ? "alert-circle" : sinRed ? "cloud-offline" : "cloud-upload"} size={18} color="#fff" />
          <Text style={{ color: "#fff", flex: 1, fontSize: 15 }}>
            {mal
              ? `${mal} por corregir. Véalo en Inicio.`
              : sinRed
                ? n
                  ? `Sin conexión. ${n} por enviar: no se pierde nada.`
                  : "Sin conexión. Puede seguir trabajando."
                : enviando
                  ? `Enviando ${n}…`
                  : `${n} por enviar`}
          </Text>
        </View>
      ) : null}
      {aviso ? (
        <Pressable accessibilityRole="alert" onPress={motor.avisoVisto} style={s.aviso}>
          <Text style={{ color: "#fff", flex: 1, fontSize: 16 }}>{aviso}</Text>
          <Text style={{ color: "#fff", fontWeight: "700" }}>Cerrar</Text>
        </Pressable>
      ) : null}
    </>
  );
}

export function Pantalla({ children, refrescar }) {
  const [tirando, setTirando] = useState(false),
    borde = useSafeAreaInsets();
  const tirar = async () => {
    setTirando(true);
    await motor.sincronizar();
    setTirando(false);
  };
  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={80} style={{ flex: 1, backgroundColor: "#fff" }}>
      <Barra />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[s.contenido, { paddingBottom: 48 + borde.bottom }]}
        refreshControl={refrescar ? <RefreshControl refreshing={tirando} onRefresh={tirar} colors={[C.az]} /> : undefined}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/* ---------- campos ---------- */
export const Campo = ({ l, ayuda, children }) => (
  <View style={{ marginTop: 14 }}>
    <Text style={s.rotulo}>{l}</Text>
    {children}
    {ayuda ? <Text style={s.ayuda}>{ayuda}</Text> : null}
  </View>
);
export const Entrada = ({ style, ...p }) => (
  <TextInput
    placeholderTextColor="#7b8894"
    {...p}
    style={[s.entrada, p.multiline && { minHeight: 88, textAlignVertical: "top" }, style]}
  />
);
export const CTexto = ({ l, ayuda, valor, alCambiar, ...p }) => (
  <Campo l={l} ayuda={ayuda}>
    <Entrada accessibilityLabel={l} value={valor || ""} onChangeText={alCambiar} {...p} />
  </Campo>
);
export const CNumero = p => (
  <CTexto {...p} l={p.u ? `${p.l} (${p.u})` : p.l} valor={alCampo(p.valor)} keyboardType="decimal-pad" />
);

/** Elegir una entre pocas opciones, todas a la vista. */
export function COpciones({ l, ayuda, op, valor, alCambiar, enLinea }) {
  return (
    <Campo l={l} ayuda={ayuda}>
      <View style={enLinea ? { flexDirection: "row", flexWrap: "wrap", gap: 8 } : { gap: 8 }} accessibilityRole="radiogroup">
        {op.map(o => {
          const [k, t] = Array.isArray(o) ? o : [o, o],
            si = k === valor;
          return (
            <Pressable
              key={k}
              accessibilityRole="radio"
              accessibilityState={{ checked: si }}
              onPress={() => alCambiar(k)}
              style={[
                s.opcion,
                enLinea && { flexGrow: 0, width: "auto" },
                si && { borderColor: C.ve, backgroundColor: "#dff1e5" },
              ]}
            >
              <Icono name={si ? "radio-button-on" : "radio-button-off"} size={20} color={si ? C.ve : C.gr} />
              <Text style={{ fontSize: 16, color: C.ink, flexShrink: 1 }}>{t}</Text>
            </Pressable>
          );
        })}
      </View>
    </Campo>
  );
}

const mascara = (t, sep, cortes) => {
  const d = t.replace(/\D/g, "").slice(0, cortes.at(-1));
  let r = "";
  for (let i = 0; i < d.length; i++) r += (cortes.includes(i) ? sep : "") + d[i];
  return r;
};
const otroDia = n => {
  const d = new Date(hoy() + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
/** Fecha: hoy, ayer (o mañana) con un toque, u otra escrita. Guarda aaaa-mm-dd. */
export function CFecha({ l, valor, alCambiar, futuro }) {
  const rapidas = futuro
    ? [
        [hoy(), "Hoy"],
        [otroDia(1), "Mañana"],
      ]
    : [
        [hoy(), "Hoy"],
        [otroDia(-1), "Ayer"],
      ];
  const [t, setT] = useState(null);
  const texto = t ?? (valor ? f10(valor) : "");
  return (
    <Campo l={l} ayuda={t && t.length === 10 && !leerFecha(t) ? "Esa fecha no existe." : null}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {rapidas.map(([f, n]) => (
          <Pressable
            key={n}
            accessibilityRole="button"
            onPress={() => (setT(null), alCambiar(f))}
            style={[s.opcion, { width: "auto" }, valor === f && { borderColor: C.ve, backgroundColor: "#dff1e5" }]}
          >
            <Text style={{ fontSize: 16, color: C.ink }}>{n}</Text>
          </Pressable>
        ))}
        <Entrada
          accessibilityLabel={l}
          style={{ flexGrow: 1, flexShrink: 1, flexBasis: 130 }}
          placeholder="dd/mm/aaaa"
          keyboardType="number-pad"
          value={texto}
          onChangeText={x => {
            const m = mascara(x, "/", [2, 4, 8]);
            setT(m);
            alCambiar(leerFecha(m));
          }}
        />
      </View>
    </Campo>
  );
}
export const CHora = ({ l, valor, alCambiar }) => (
  <CTexto l={l} valor={valor} placeholder="hh:mm" keyboardType="number-pad" alCambiar={x => alCambiar(mascara(x, ":", [2, 4]))} />
);

/** Texto con sugerencias de lo ya usado. */
export function CSugerido({ l, ayuda, valor, alCambiar, lista, ...p }) {
  const [foco, setFoco] = useState(false),
    q = (valor || "").toLowerCase(),
    op = foco ? [...new Set(lista.filter(Boolean))].filter(x => x !== valor && x.toLowerCase().includes(q)).slice(0, 4) : [];
  return (
    <Campo l={l} ayuda={ayuda}>
      <Entrada
        accessibilityLabel={l}
        value={valor || ""}
        onChangeText={alCambiar}
        onFocus={() => setFoco(true)}
        onBlur={() => setTimeout(() => setFoco(false), 200)}
        {...p}
      />
      {op.map(x => (
        <Pressable key={x} accessibilityRole="button" onPress={() => (alCambiar(x), setFoco(false))} style={s.sugerencia}>
          <Text style={{ fontSize: 16, color: C.az }}>{x}</Text>
        </Pressable>
      ))}
    </Campo>
  );
}

export const ANCHO = 640; // en una tableta el contenido no se estira de lado a lado

export const s = StyleSheet.create({
  contenido: { padding: 16, width: "100%", maxWidth: ANCHO, alignSelf: "center" },
  h1: { fontSize: 27, fontWeight: "800", color: C.az, marginBottom: 4 },
  h2: { fontSize: 20, fontWeight: "800", color: C.az, marginTop: 24, marginBottom: 6 },
  p: { fontSize: 16, lineHeight: 23, color: C.ink, marginVertical: 3 },
  chico: { fontSize: 14, lineHeight: 20, color: C.gr },
  fuerte: { fontWeight: "700" },
  pil: { alignSelf: "flex-start", borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4, marginVertical: 4 },
  nota: { borderRadius: 10, padding: 12, marginTop: 12 },
  boton: {
    minHeight: 54,
    borderWidth: 2,
    borderRadius: 10,
    marginTop: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  botonChico: { minHeight: 46, marginTop: 6, borderWidth: 1.5 },
  ficha: {
    borderWidth: 1,
    borderColor: C.li,
    borderLeftWidth: 5,
    borderRadius: 10,
    padding: 12,
    marginTop: 10,
    backgroundColor: "#fff",
  },
  fila: { flexDirection: "row", alignItems: "center", gap: 8 },
  barra: { flexDirection: "row", gap: 8, alignItems: "center", paddingHorizontal: 16, paddingVertical: 8 },
  aviso: { flexDirection: "row", gap: 12, alignItems: "center", padding: 14, backgroundColor: C.ink },
  rotulo: { fontSize: 16, fontWeight: "700", color: C.az, marginBottom: 6 },
  ayuda: { fontSize: 14, color: C.gr, marginTop: 4 },
  entrada: {
    minHeight: 50,
    borderWidth: 1.5,
    borderColor: "#8c9aa6",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 17,
    color: C.ink,
    backgroundColor: "#fff",
  },
  opcion: {
    minHeight: 48,
    borderWidth: 1.5,
    borderColor: "#8c9aa6",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#fff",
  },
  sugerencia: {
    minHeight: 46,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderColor: C.li,
    backgroundColor: C.fo,
  },
});
