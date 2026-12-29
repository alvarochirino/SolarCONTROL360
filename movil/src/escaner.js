/** Lectura continua de series con la cámara, o escritas a mano. */
import { CameraView, useCameraPermissions } from "expo-camera";
import { useRef, useState } from "react";
import { Modal, Pressable, ScrollView, Text, Vibration, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { serieNueva } from "./reglas";
import { useVista } from "./sistema";
import { ANCHO, Boton, C, Entrada, Icono, P } from "./ui";

const CODIGOS = { barcodeTypes: ["code128", "code39", "code93", "qr", "datamatrix", "ean13", "itf14", "codabar", "pdf417"] };

export function Escaner({ titulo, series, alCambiar, cerrar, max = Infinity }) {
  const vista = useVista(),
    [permiso, pedir] = useCameraPermissions(),
    [mensaje, setMensaje] = useState("Acerque la etiqueta, por favor."),
    [texto, setTexto] = useState(""),
    pausa = useRef(0),
    actual = useRef(series);
  actual.current = series;

  const agregar = t => {
    const x = String(t).trim(),
      mal = actual.current.length >= max ? `Ya están las ${max} series.` : serieNueva(x, actual.current, vista);
    setMensaje(mal || "Leído: " + x);
    if (mal) return false;
    Vibration.vibrate(60);
    actual.current = [x, ...actual.current];
    alCambiar(actual.current);
    return true;
  };
  const leido = ({ data }) => {
    if (Date.now() < pausa.current) return;
    pausa.current = Date.now() + 1200; // da tiempo a pasar a la siguiente etiqueta
    agregar(data);
  };
  return (
    <Modal animationType="slide" onRequestClose={cerrar}>
      <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }}>
        <View style={{ height: "42%", backgroundColor: "#000", justifyContent: "center" }}>
          {permiso?.granted ? (
            <CameraView style={{ flex: 1 }} facing="back" barcodeScannerSettings={CODIGOS} onBarcodeScanned={leido} />
          ) : (
            <View style={{ padding: 20 }}>
              <Text style={{ color: "#fff", fontSize: 16 }}>
                Para leer códigos hace falta la cámara. También puede escribir las series abajo.
              </Text>
              <Boton chico icono="camera" onPress={pedir}>
                Permitir la cámara
              </Boton>
            </View>
          )}
        </View>
        <View style={{ flex: 1, padding: 16, width: "100%", maxWidth: ANCHO, alignSelf: "center" }}>
          <Text accessibilityLiveRegion="polite" style={{ fontSize: 17, fontWeight: "700", color: C.az }}>
            {mensaje}
          </Text>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
            <Entrada
              style={{ flex: 1, minWidth: 0 }}
              accessibilityLabel="Escribir una serie"
              placeholder="Escribir una serie"
              autoCapitalize="characters"
              autoCorrect={false}
              value={texto}
              onChangeText={setTexto}
              onSubmitEditing={() => texto.trim() && agregar(texto) && setTexto("")}
            />
            <View>
              <Boton chico onPress={() => texto.trim() && agregar(texto) && setTexto("")}>
                Agregar
              </Boton>
            </View>
          </View>
          <P chico>
            {titulo} · {series.length}
            {max < Infinity ? ` de ${max}` : ""} en la lista. Revise los números antes de guardar.
          </P>
          <ScrollView keyboardShouldPersistTaps="handled" style={{ flex: 1 }}>
            {series.map(x => (
              <View
                key={x}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingVertical: 8,
                  borderBottomWidth: 1,
                  borderColor: C.li,
                }}
              >
                <Text selectable style={{ flex: 1, fontSize: 17 }}>
                  {x}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={"Quitar " + x}
                  hitSlop={12}
                  onPress={() => alCambiar(series.filter(y => y !== x))}
                >
                  <Icono name="trash-outline" size={24} color={C.ro} />
                </Pressable>
              </View>
            ))}
          </ScrollView>
          <Boton tipo="pri" onPress={cerrar}>
            Listo
          </Boton>
        </View>
      </SafeAreaView>
    </Modal>
  );
}
