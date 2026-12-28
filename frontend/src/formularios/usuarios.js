/**
 * Formularios · usuarios y perfiles.
 */
import { B } from "../enlaces.js";
import { DATOS as T } from "@sc360/compartido/datos.js";
import { api } from "../api/index.js";
import { G, L, S } from "../base/estado.js";
import { aviso } from "../base/interfaz.js";
import { A, F } from "../base/registro.js";

const camposPerfil = extra => [
  { k: "rol", l: "Perfil", t: "sel", op: Object.entries(T.ROLES).map(([k, v]) => [k, v[0]]), ...extra },
  {
    k: "persona",
    l: "Ficha de personal",
    t: "sel",
    op: L("personal").map(p => [p.id, p.nombre]),
    ayuda: "Une la cuenta con sus capacitaciones y le da su nombre en la app de campo",
    ...extra,
  },
];
const camposProyectos = () => ({
  k: "proyectos",
  l: "Proyectos permitidos (ninguno marcado = todos; un técnico ve sólo los marcados y los de su cuadrilla)",
  t: "multi",
  op: L("proyectos").map(p => [p.id, p.codigo + " " + p.cliente]),
});

/** Alta de una cuenta. La contraseña es temporal: la persona elige la suya al entrar. */
F.nuevousuario = () => ({
  titulo: "Nuevo usuario",
  boton: "Crear cuenta",
  hecho: "Cuenta creada. Entregue el correo y la contraseña temporal a la persona.",
  valores: { tipo: "EQUIPO" },
  campos: [
    {
      k: "tipo",
      l: "Tipo de cuenta",
      t: "sel",
      req: 1,
      op: [
        ["EQUIPO", "Personal de la empresa"],
        ["CLIENTE", "Cliente (sólo su portal)"],
      ],
    },
    { k: "nombre", l: "Nombre", req: 1 },
    { k: "correo", l: "Correo", req: 1 },
    { k: "clave", l: "Contraseña temporal", req: 1, ayuda: "10 caracteres o más" },
    ...camposPerfil({ si: ["tipo", "EQUIPO"] }),
    camposProyectos(),
  ],
  async guardar(v) {
    if (v.tipo === "EQUIPO" && !v.rol) return "Elija un perfil.";
    await api.usuarios.crear(v);
    await B.leerCuentas();
  },
});

F.usuario = id => {
  const c = S.cuentas.find(x => x.id === id),
    f = G("staff", id) || {},
    perfil = c.tipo === "EQUIPO" && !c.propietario;
  return {
    titulo: "Cuenta de " + c.nombre,
    valores: { nombre: c.nombre, correo: c.correo, rol: f.rol, persona: f.persona, proyectos: f.proyectos, activo: c.activo },
    campos: [
      { k: "nombre", l: "Nombre", req: 1 },
      { k: "correo", l: "Correo", req: 1 },
      ...(perfil ? [...camposPerfil({}), camposProyectos()] : []),
      { k: "clave", l: "Nueva contraseña temporal", ayuda: "Vacío = no cambia. Al cambiarla se cierran sus sesiones." },
      ...(c.propietario ? [] : [{ k: "activo", l: "La cuenta puede entrar", t: "chk" }]),
    ],
    async guardar(v) {
      if (perfil && !v.rol) return "Elija un perfil.";
      await api.usuarios.cambiar(id, v);
      await B.leerCuentas();
    },
  };
};

F.miclave = () => ({
  titulo: "Cambiar mi contraseña",
  hecho: "Contraseña cambiada. Se cerraron sus otras sesiones.",
  campos: [
    { k: "actual", l: "Contraseña actual", t: "clave", req: 1 },
    { k: "nueva", l: "Contraseña nueva", t: "clave", req: 1, ayuda: "10 caracteres o más" },
    { k: "otra", l: "Repita la contraseña nueva", t: "clave", req: 1 },
  ],
  async guardar(v) {
    if (v.nueva !== v.otra) return "Las contraseñas nuevas no coinciden.";
    await api.sesion.cambiarClave(v.actual, v.nueva);
  },
});

A.copiar = async t => {
  try {
    await navigator.clipboard.writeText(t);
    aviso("Copiado");
  } catch {
    aviso("No se pudo copiar: " + t, 1);
  }
};

/** El administrador ve la interfaz de otro perfil; sus permisos en el servidor no cambian. */
A.probar = async rol => {
  S.rol = rol || S.rolReal;
  B.pintar();
  aviso("Viendo como: " + T.ROLES[S.rol][0]);
};
