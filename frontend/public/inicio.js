// Evita que la pantalla de acceso parpadee al recargar con la sesión ya abierta.
try {
  if (sessionStorage.getItem("sc360-in") === "1") {
    document.getElementById("acceso").hidden = true;
    document.body.classList.remove("enacceso");
  }
} catch {}
