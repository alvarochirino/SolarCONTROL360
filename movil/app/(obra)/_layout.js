import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { motor, useEstado, useObra, useVista } from "../../src/sistema";
import { tareas } from "../../src/reglas";
import { C, Icono } from "../../src/ui";

const icono =
  n =>
  ({ color, size }) => <Icono name={n} color={color} size={size} />;

export default function Pestanas() {
  const { usuario, cola } = useEstado(),
    obra = useObra(),
    abajo = useSafeAreaInsets().bottom,
    n = tareas(useVista(), usuario?.id).filter(t => t.c !== "gris").length + cola.filter(e => e.error).length;
  return (
    <Tabs
      screenListeners={{ tabPress: () => motor.sincronizar() }}
      screenOptions={{
        headerStyle: { backgroundColor: C.az },
        headerTintColor: "#fff",
        tabBarActiveTintColor: C.ve,
        tabBarInactiveTintColor: C.gr,
        tabBarStyle: { height: 64 + abajo, paddingTop: 4, paddingBottom: abajo + 6 },
        tabBarLabelStyle: { fontSize: 13, fontWeight: "600" },
        tabBarAllowFontScaling: false, // con letra muy grande los cuatro nombres no caben
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Inicio",
          headerTitle: obra ? obra.codigo : "Inicio",
          tabBarIcon: icono("home"),
          tabBarBadge: n || undefined,
        }}
      />
      <Tabs.Screen name="materiales" options={{ title: "Materiales", tabBarIcon: icono("cube") }} />
      <Tabs.Screen name="gastos" options={{ title: "Gastos", tabBarIcon: icono("receipt") }} />
      <Tabs.Screen name="cuenta" options={{ title: "Mi cuenta", tabBarIcon: icono("person") }} />
    </Tabs>
  );
}
