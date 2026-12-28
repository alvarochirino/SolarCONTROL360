/**
 * Infraestructura en Railway (opcional: también se puede crear todo desde su página, ver docs/DESPLIEGUE-RAILWAY.md).
 * Uso: npm i -g @railway/cli · npm install railway --no-save · railway login · railway link · railway config plan · railway config apply
 */
import { defineRailway, github, postgres, preserve, project, service } from "railway/iac";

export default defineRailway(() => {
  const bd = postgres("Postgres");
  const app = service("solarcontrol360", {
    source: github("USUARIO/solarcontrol360", { branch: "main" }), // cambiar por su repositorio
    build: { builder: "DOCKERFILE", dockerfilePath: "Dockerfile" },
    healthcheck: "/api/salud",
    healthcheckTimeout: 120,
    env: {
      DATABASE_URL: bd.env.DATABASE_URL,
      CARGAR_DEMO: "si",
      // Los secretos se escriben en la página de Railway; aquí sólo se conservan.
      ADMIN_CORREO: preserve(),
      ADMIN_CLAVE: preserve(),
      ADMIN_NOMBRE: preserve(),
      DEMO_CLAVE: preserve(),
      ANTHROPIC_API_KEY: preserve(),
    },
  });
  return project("solarcontrol360", { resources: [bd, app] });
});
