/** Configuración de la app. Lo que cambia de una empresa a otra está en proyecto.json; nada de esto es secreto. */
const fs = require("node:fs");
const path = require("node:path");
const proyecto = require("./proyecto.json"); // cuenta de Expo y dirección del servidor

const prueba = process.env.APP_PRUEBAS === "1"; // instalador de pruebas: acepta un servidor http:// de la red local
const firebase = process.env.GOOGLE_SERVICES_JSON || path.join(__dirname, "google-services.json");

module.exports = {
  name: prueba ? "SolarControl Pruebas" : "SolarControl 360",
  slug: "solarcontrol360",
  owner: proyecto.cuenta || undefined,
  version: "1.0.0",
  scheme: "sc360",
  orientation: "portrait",
  icon: "./assets/icono.png",
  userInterfaceStyle: "light",
  platforms: ["android", "web"],
  android: {
    package: prueba ? "bo.arqplansolar.sc360.pruebas" : "bo.arqplansolar.sc360",
    adaptiveIcon: { foregroundImage: "./assets/icono-adaptable.png", backgroundColor: "#12304f" },
    allowBackup: false, // los datos de la obra no salen a la copia de seguridad personal
    blockedPermissions: [
      "android.permission.RECORD_AUDIO",
      "android.permission.READ_EXTERNAL_STORAGE",
      "android.permission.WRITE_EXTERNAL_STORAGE",
      "android.permission.SYSTEM_ALERT_WINDOW",
    ],
    ...(!prueba && fs.existsSync(firebase) ? { googleServicesFile: firebase } : {}),
  },
  web: { bundler: "metro", output: "single" }, // sólo para probar la app en una computadora
  plugins: [
    "expo-router",
    "expo-sqlite",
    "expo-secure-store",
    "expo-font",
    "expo-status-bar",
    ["expo-splash-screen", { image: "./assets/icono.png", imageWidth: 160, backgroundColor: "#12304f" }],
    ["expo-camera", { cameraPermission: "Para leer códigos y fotografiar recibos y materiales.", recordAudioAndroid: false }],
    ["expo-image-picker", { cameraPermission: "Para fotografiar recibos y materiales.", microphonePermission: false }],
    ["expo-notifications", { icon: "./assets/aviso.png", color: "#12304f", defaultChannel: "obra" }],
    ["expo-build-properties", { android: { usesCleartextTraffic: prueba } }],
  ],
  extra: {
    servidor: process.env.SERVIDOR || proyecto.servidor || "",
    prueba,
    eas: { projectId: proyecto.idExpo || undefined },
  },
};
