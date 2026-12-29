import { Linking } from "react-native";
import { DATOS } from "@sc360/compartido/datos.js";
import { preguntar, useYo } from "../../src/formulario";
import { f10, hoy } from "../../src/formato";
import { api, motor, useEstado, useVista } from "../../src/sistema";
import { Boton, Ficha, Fila, H1, H2, P, Pantalla, Pil } from "../../src/ui";

/** Una capacitación de la ficha de personal: vigente, vencida o sin registrar. */
function Capacitacion({ t, si, vence }) {
  const ok = si === "Sí" && vence >= hoy();
  return (
    <Ficha tono={ok ? "ok" : "sol"}>
      <P fuerte>{t}</P>
      <Pil tono={ok ? "ok" : "sol"}>{si !== "Sí" ? "Sin registrar" : (ok ? "Vigente hasta el " : "Venció el ") + f10(vence)}</Pil>
    </Ficha>
  );
}

export default function Cuenta() {
  const { usuario, servidor, cola, base } = useEstado(),
    { nombre, rol, tecnico } = useYo(),
    { general, habilitaciones: h, beneficios } = useVista();
  const salir = async () => {
    if (motor.telefono) await api.pedir("DELETE", "/dispositivos", { token: motor.telefono }).catch(() => {});
    await motor.salir();
  };
  return (
    <Pantalla refrescar>
      <H1>{nombre}</H1>
      <Ficha>
        <P fuerte>{(DATOS.ROLES[rol] || [""])[0]}</P>
        <P>{usuario?.correo}</P>
        {tecnico ? null : <P chico>Ve todas las obras que tiene a su cargo y puede recibir, pedir, comprar y transportar.</P>}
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
      {h ? (
        <>
          <H2>Mis habilitaciones</H2>
          <Fila min={200}>
            <Capacitacion t="Trabajo en altura" si={h.capAltura} vence={h.venceAltura} />
            <Capacitacion t="Trabajo eléctrico" si={h.capElec} vence={h.venceElec} />
          </Fila>
        </>
      ) : null}
      {beneficios.length ? <H2>Beneficios de su perfil</H2> : null}
      {beneficios.map(b => (
        <P key={b}>• {b}</P>
      ))}
      <H2>Otras tareas</H2>
      <P>
        {tecnico
          ? "La jornada, la seguridad, los hitos y las fotos de avance se registran en la consola web, con la misma cuenta."
          : "Aprobar pedidos, pagar y administrar las obras se hace en la consola web, con la misma cuenta."}
      </P>
      <Boton icono="open" onPress={() => Linking.openURL(servidor + "/#inicio")}>
        Abrir la consola web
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
