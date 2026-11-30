if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .then(reg => console.log("Service Worker registrado no escopo:", reg.scope))
      .catch(err => console.error("Erro ao registrar o SW:", err));
  });
}


function atualizarStatus() {
  const statusEl = document.querySelector("#status");
  if (!statusEl) return;
  if (navigator.onLine) {
    statusEl.textContent = "Online";
    statusEl.className = "online";
  } else {
    statusEl.textContent = "Offline";
    statusEl.className = "offline";
  }
}

window.addEventListener("online", atualizarStatus);
window.addEventListener("offline", atualizarStatus);
document.addEventListener("DOMContentLoaded", atualizarStatus);
