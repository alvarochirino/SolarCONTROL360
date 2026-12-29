import { useState } from "react";
import { Image, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { direccion } from "../src/api";
import { extra, motor, useEstado } from "../src/sistema";
import { Boton, C, CTexto, H1, Nota, P, Pantalla } from "../src/ui";

const conHttp = extra.prueba || __DEV__;

export default function Entrar() {
  const { sesion, usuario, servidor, cola } = useEstado(),
    [v, setV] = useState({ servidor, correo: usuario?.correo || "", clave: "", nueva: "", otra: "" }),
    [verServidor, setVer] = useState(!servidor),
    [error, setError] = useState(""),
    [ocupado, setOcupado] = useState(false),
    cambiar = sesion === "debe_cambiar",
    en = k => x => setV(a => ({ ...a, [k]: x }));

  const seguir = async () => {
    setError("");
    setOcupado(true);
    try {
      if (cambiar) {
        if (v.nueva.length < 10) throw new Error("La contraseña nueva debe tener al menos 10 caracteres.");
        if (v.nueva !== v.otra) throw new Error("Las dos contraseñas nuevas no son iguales.");
        await motor.cambiarClave(v.clave, v.nueva);
      } else {
        if (!v.correo.trim() || !v.clave) throw new Error("Escriba su correo y su contraseña.");
        await motor.entrar(direccion(v.servidor, conHttp), v.correo.trim(), v.clave);
      }
    } catch (e) {
      setError(e.message);
      if (e.code === "sin_red") setVer(true);
    }
    setOcupado(false);
  };
  const clave = { secureTextEntry: true, autoCapitalize: "none", autoCorrect: false };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.az }}>
      <Pantalla>
        <View style={{ alignItems: "center", marginVertical: 16 }}>
          <Image
            source={require("../assets/icono.png")}
            style={{ width: 96, height: 96, borderRadius: 20 }}
            accessibilityLabel="SolarControl 360"
          />
        </View>
        <H1>{cambiar ? "Cambie su contraseña" : "SolarControl 360"}</H1>
        <P>
          {cambiar
            ? "La que le dieron es temporal. Elija una que sólo usted conozca."
            : "Use el mismo correo y contraseña de la página web."}
        </P>
        {sesion === "sin_sesion" ? (
          <Nota>
            Su sesión terminó. Vuelva a entrar{cola.length ? ` para enviar lo pendiente (${cola.length}); no se perdió nada` : ""}
            .
          </Nota>
        ) : null}
        {cambiar ? (
          <>
            <CTexto l="Contraseña actual" valor={v.clave} alCambiar={en("clave")} {...clave} />
            <CTexto l="Contraseña nueva" ayuda="Al menos 10 caracteres" valor={v.nueva} alCambiar={en("nueva")} {...clave} />
            <CTexto l="Repita la contraseña nueva" valor={v.otra} alCambiar={en("otra")} {...clave} />
          </>
        ) : (
          <>
            <CTexto
              l="Correo"
              valor={v.correo}
              alCambiar={en("correo")}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
            />
            <CTexto l="Contraseña" valor={v.clave} alCambiar={en("clave")} {...clave} autoComplete="current-password" />
            {verServidor ? (
              <CTexto
                l="Dirección del servidor"
                ayuda="Se la da la oficina. Es la misma de la página web."
                placeholder="obras.empresa.com"
                valor={v.servidor}
                alCambiar={en("servidor")}
                keyboardType="url"
                autoCapitalize="none"
                autoCorrect={false}
              />
            ) : null}
          </>
        )}
        {error ? <Nota tono="mal">{error}</Nota> : null}
        <Boton tipo="pri" ocupado={ocupado} onPress={seguir}>
          {cambiar ? "Guardar y seguir" : "Entrar"}
        </Boton>
        {cambiar ? (
          <Boton chico onPress={() => motor.salir()}>
            Salir
          </Boton>
        ) : verServidor ? null : (
          <Boton chico onPress={() => setVer(true)}>
            Cambiar el servidor
          </Boton>
        )}
      </Pantalla>
    </SafeAreaView>
  );
}
