/** Notificaciones. Sin Firebase o sin permiso la app funciona igual: lo mismo se ve en Inicio. */
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const projectId = () => Constants.expoConfig?.extra?.eas?.projectId;

/** Devuelve el identificador del teléfono, o "" si no se puede avisar aquí. */
export async function registrar() {
  try {
    await Notifications.setNotificationChannelAsync("obra", {
      name: "Avisos de obra",
      importance: Notifications.AndroidImportance.HIGH,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
    });
    if (!Device.isDevice || !projectId()) return "";
    let p = await Notifications.getPermissionsAsync();
    if (!p.granted && p.canAskAgain) p = await Notifications.requestPermissionsAsync();
    return p.granted ? (await Notifications.getExpoPushTokenAsync({ projectId: projectId() })).data : "";
  } catch (e) {
    console.warn("avisos", e.message);
    return "";
  }
}
/** alLlegar(): traer lo nuevo. alTocar(ruta): abrir lo que corresponde, también si la app estaba cerrada. */
export function escuchar({ alLlegar, alTocar }) {
  const abrir = r => r && alTocar(String(r.notification.request.content.data?.ir || ""));
  const a = Notifications.addNotificationReceivedListener(alLlegar),
    b = Notifications.addNotificationResponseReceivedListener(abrir);
  const r = Notifications.getLastNotificationResponse();
  if (r) {
    Notifications.clearLastNotificationResponse();
    abrir(r);
  }
  return () => (a.remove(), b.remove());
}
