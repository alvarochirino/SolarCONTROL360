import { Linking } from "react-native";
import { preguntar, useYo } from "../../src/formulario";
import { api, motor, useEstado, useVista } from "../../src/sistema";
import { Boton, Ficha, H1, H2, P, Pantalla } from "../../src/ui";

export default function Cuenta() {
  const { usuario, servidor, cola, base } = useEstado(),
    { nombre } = useYo(),
    { general } = useVista();
  const salir = async () => {
    if (motor.telefono) await api.pedir("DELETE", "/dispositivos", { token: motor.telefono }).catch(() => {});
    await motor.salir();
  };
  return (
    <Pantalla refrescar>
      <H1>{nombre}</H1>
      <Ficha>
        <P>{usuario?.correo}</P>
        <P chico>Servidor: {servidor.replace(/^https?:\/\//, "")}</P>
        <P chico>
          Datos al día:{" "}
          {base.al ? new Date(base.al).toLocaleString("es-BO", { dateStyle: "short", timeStyle: "short" }) : "todavía no"}
        </P>
        <P chico>{cola.length ? `${cola.length} por enviar` : "Todo enviado"}</P>
      </Ficha>
      <Boton icono="sync" onPress={() => motor.sincronizar()}>
        Sincronizar ahora
      </Boton>
      <H2>Otras tareas de la obra</H2>
      <P>
        La jornada, la seguridad, las etapas y las fotos de avance se registran en la app de campo de la página web, con la misma
        cuenta.
      </P>
      <Boton icono="open" onPress={() => Linking.openURL(servidor + "/#campo")}>
        Abrir la app de campo web
      </Boton>
      {general.telefono ? (
        <Boton icono="call" onPress={() => Linking.openURL("tel:" + general.telefono.replace(/[^\d+]/g, ""))}>
          Llamar a la oficina
        </Boton>
      ) : null}
      <H2>Sesión</H2>
      <Boton
        tipo="mal"
        onPress={() =>
          preguntar(
            "¿Salir de su cuenta?",
            cola.length
              ? `Hay ${cola.length} registros sin enviar. Quedan en este teléfono y se enviarán cuando vuelva a entrar con esta cuenta.`
              : "Tendrá que escribir su contraseña para volver a entrar.",
            "Salir",
            salir
          )
        }
      >
        Salir
      </Boton>
    </Pantalla>
  );
}
