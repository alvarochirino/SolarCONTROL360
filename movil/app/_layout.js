/** Marco de la app: carga lo guardado, exige sesión y atiende avisos, señal y regreso a la app. */
import * as Network from "expo-network";
import { Stack, router } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { AppState } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { escuchar, registrar } from "../src/avisos";
import { api, extra, motor, useEstado } from "../src/sistema";
import { C } from "../src/ui";

SplashScreen.preventAutoHideAsync();
const DESTINO = /^(gastos|pedidos|recibir)\/[\w-]{4,60}$/;

export default function Marco() {
  const { listo, usuario, sesion } = useEstado(),
    dentro = !!usuario && !sesion;

  useEffect(() => {
    motor.iniciar(extra.servidor).finally(() => SplashScreen.hideAsync());
    const a = AppState.addEventListener("change", e => e === "active" && motor.sincronizar()),
      r = Network.addNetworkStateListener(e => e.isInternetReachable !== false && e.isConnected && motor.sincronizar()),
      t = setInterval(() => AppState.currentState === "active" && motor.sincronizar(), 180000);
    return () => (a.remove(), r.remove(), clearInterval(t));
  }, []);

  useEffect(() => {
    if (!dentro) return;
    registrar().then(token => {
      if (!token) return;
      motor.telefono = token;
      api.pedir("PUT", "/dispositivos", { token }).catch(() => {}); // se repite cada vez que se abre la app
    });
    return escuchar({
      alLlegar: () => motor.sincronizar(),
      alTocar: async ir => {
        await motor.sincronizar();
        router.navigate(DESTINO.test(ir) ? "/" + ir : "/");
      },
    });
  }, [dentro]);

  if (!listo) return null;
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: C.az },
          headerTintColor: "#fff",
          headerBackButtonDisplayMode: "minimal",
        }}
      >
        <Stack.Protected guard={dentro}>
          <Stack.Screen name="(obra)" options={{ headerShown: false }} />
          <Stack.Screen name="recibir/[id]" options={{ title: "Recibir materiales" }} />
          <Stack.Screen name="equipos" options={{ title: "Series de equipos" }} />
          <Stack.Screen name="pedir" options={{ title: "Pedir material" }} />
          <Stack.Screen name="pedidos/[id]" options={{ title: "Pedido de material" }} />
          <Stack.Screen name="compra" options={{ title: "Registrar compra" }} />
          <Stack.Screen name="transporte" options={{ title: "Orden de transporte" }} />
          <Stack.Screen name="entrega" options={{ title: "Registrar entrega" }} />
          <Stack.Screen name="gastos/[id]" options={{ title: "Gasto" }} />
          <Stack.Screen name="qr" options={{ title: "QR de cobro" }} />
        </Stack.Protected>
        <Stack.Protected guard={!dentro}>
          <Stack.Screen name="entrar" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
    </SafeAreaProvider>
  );
}
