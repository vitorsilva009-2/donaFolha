if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

function atualizarStatusConexao() {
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

function aplicarTemaSalvo() {
  const tema = localStorage.getItem("dona-folha-tema") || "claro";
  if (tema === "escuro") {
    document.body.classList.add("dark-theme");
  } else {
    document.body.classList.remove("dark-theme");
  }
}

function calcularDiasRestantes(ultimaRegaStr, frequenciaDias) {
  if (!ultimaRegaStr) return 0;
  const ultima = new Date(ultimaRegaStr);
  const hoje = new Date();
  ultima.setHours(0,0,0,0);
  hoje.setHours(0,0,0,0);
  const proxima = new Date(ultima);
  proxima.setDate(proxima.getDate() + Number(frequenciaDias));
  const diffTempo = proxima - hoje;
  return Math.ceil(diffTempo / (1000 * 60 * 60 * 24));
}

function converterImagemParaBase64(file) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve("");
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = error => reject(error);
    reader.readAsDataURL(file);
  });
}

async function carregarIndex() {
  const grid = document.querySelector("#grid-plantas");
  if (!grid) return;
  
  try {
    const plantas = await listar("plantas");
    if (!plantas || plantas.length === 0) {
      grid.innerHTML = "<p>Nenhuma planta cadastrada ainda. Clique em '+ Nova Planta' para começar!</p>";
      return;
    }
    
    grid.innerHTML = "";
    plantas.forEach(p => {
      const diasRestantes = calcularDiasRestantes(p.ultimaRega, p.frequencia);
      const atrasada = diasRestantes < 0;
      
      const card = document.createElement("div");
      card.className = `card-planta ${atrasada ? 'atrasada' : ''}`;
      
      const textoRega = atrasada 
        ? `Atrasada em ${Math.abs(diasRestantes)} dia(s)!` 
        : `Próxima rega em ${diasRestantes} dia(s)`;

      const fotoSrc = p.foto || "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100' viewBox='0 0 24 24' fill='%2382A591'><path d='M12 3v18m-9-9h18'/></svg>";

      card.innerHTML = `
        <img src="${fotoSrc}" alt="${p.nome}" class="card-imagem">
        <div class="card-nome">${p.nome}</div>
        <div class="card-especie">${p.especie}</div>
        <div class="card-rega">${textoRega}</div>
        <button class="btn-primary btn-regar" data-id="${p.id}">Reguei Hoje 💧</button>
        <a href="./detalhes.html?id=${p.id}" class="btn-secundario" style="text-align:center; text-decoration:none;">Ver Detalhes</a>
      `;
      
      grid.appendChild(card);
    });

    document.querySelectorAll(".btn-regar").forEach(btn => {
      btn.addEventListener("click", async (e) => {
        const id = Number(e.target.getAttribute("data-id"));
        const planta = await obterPorId("plantas", id);
        if (planta) {
          planta.ultimaRega = new Date().toISOString().split("T")[0];
          await atualizar("plantas", planta);
          await adicionar("regas", { plantaId: id, data: planta.ultimaRega });
          carregarIndex();
        }
      });
    });
  } catch (err) {
    grid.innerHTML = "<p>Erro ao carregar plantas do banco local.</p>";
  }
}

async function inicializarCadastro() {
  const form = document.querySelector("#form-cadastro");
  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const nome = document.querySelector("#nome").value;
    const especie = document.querySelector("#especie").value;
    const local = document.querySelector("#local").value;
    const frequencia = Number(document.querySelector("#frequencia").value);
    const fotoInput = document.querySelector("#foto");
    
    let fotoBase64 = "";
    if (fotoInput && fotoInput.files[0]) {
      fotoBase64 = await converterImagemParaBase64(fotoInput.files[0]);
    }
    
    const novaPlanta = {
      nome,
      especie,
      local,
      frequencia,
      foto: fotoBase64,
      ultimaRega: new Date().toISOString().split("T")[0],
      dataCadastro: new Date().toISOString()
    };
    
    const id = await adicionar("plantas", novaPlanta);
    if (fotoBase64) {
      await adicionar("fotos", { plantaId: id, foto: fotoBase64, data: novaPlanta.ultimaRega });
    }
    window.location.href = "./index.html";
  });
}

async function carregarDetalhes() {
  const container = document.querySelector("#detalhes-planta");
  if (!container) return;
  
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");
  if (!id) {
    container.innerHTML = "<p>Planta não encontrada.</p>";
    return;
  }

  const planta = await obterPorId("plantas", id);
  if (!planta) {
    container.innerHTML = "<p>Planta não localizada no banco de dados.</p>";
    return;
  }

  const diasRestantes = calcularDiasRestantes(planta.ultimaRega, planta.frequencia);
  const atrasada = diasRestantes < 0;
  const textoRega = atrasada 
    ? `Atrasada em ${Math.abs(diasRestantes)} dia(s)!` 
    : `Próxima rega em ${diasRestantes} dia(s)`;

  const fotoSrc = planta.foto || "";

  container.innerHTML = `
    <div class="card-planta ${atrasada ? 'atrasada' : ''}">
      ${fotoSrc ? `<img src="${fotoSrc}" alt="${planta.nome}" class="card-imagem">` : ''}
      <h2 class="card-nome">${planta.nome}</h2>
      <p class="card-especie">${planta.especie}</p>
      <p><strong>Local:</strong> ${planta.local}</p>
      <p><strong>Frequência de Rega:</strong> Cada ${planta.frequencia} dia(s)</p>
      <div class="card-rega">${textoRega}</div>
      <div style="display:flex; gap:10px; margin-top:10px;">
        <button id="btn-regar-detalhe" class="btn-primary">Reguei Hoje 💧</button>
        <button id="btn-excluir-planta" class="btn-secundario" style="border-color:#d95e00; color:#d95e00;">Excluir Planta</button>
      </div>
    </div>
    <div style="margin-top:20px;">
      <h3>Galeria de Evolução</h3>
      <input type="file" id="nova-foto-input" accept="image/*" capture="environment" style="margin:10px 0;">
      <div id="galeria-fotos" style="display:grid; grid-template-columns: repeat(auto-fill, minmax(100px, 1fr)); gap:10px; margin-top:10px;"></div>
    </div>
  `;

  document.querySelector("#btn-regar-detalhe").addEventListener("click", async () => {
    planta.ultimaRega = new Date().toISOString().split("T")[0];
    await atualizar("plantas", planta);
    await adicionar("regas", { plantaId: Number(id), data: planta.ultimaRega });
    carregarDetalhes();
  });

  document.querySelector("#btn-excluir-planta").addEventListener("click", async () => {
    if (confirm("Deseja realmente excluir esta planta?")) {
      await excluir("plantas", Number(id));
      window.location.href = "./index.html";
    }
  });

  const novaFotoInput = document.querySelector("#nova-foto-input");
  if (novaFotoInput) {
    novaFotoInput.addEventListener("change", async (e) => {
      if (e.target.files[0]) {
        const b64 = await converterImagemParaBase64(e.target.files[0]);
        const dataAtual = new Date().toISOString().split("T")[0];
        await adicionar("fotos", { plantaId: Number(id), foto: b64, data: dataAtual });
        carregarGaleria(Number(id));
      }
    });
  }

  carregarGaleria(Number(id));
}

async function carregarGaleria(plantaId) {
  const galeria = document.querySelector("#galeria-fotos");
  if (!galeria) return;
  const todasFotos = await listar("fotos");
  const fotosPlanta = todasFotos.filter(f => Number(f.plantaId) === plantaId);
  galeria.innerHTML = "";
  fotosPlanta.forEach(f => {
    const item = document.createElement("div");
    item.innerHTML = `
      <img src="${f.foto}" style="width:100%; height:100px; object-fit:cover; border-radius:4px;">
      <span style="font-size:0.75rem;">${f.data}</span>
    `;
    galeria.appendChild(item);
  });
}

async function carregarCalendario() {
  const cronograma = document.querySelector("#lista-cronograma");
  if (!cronograma) return;
  
  const plantas = await listar("plantas");
  if (!plantas || plantas.length === 0) {
    cronograma.innerHTML = "<p>Nenhuma rega agendada.</p>";
    return;
  }

  cronograma.innerHTML = "";
  plantas.forEach(p => {
    const diasRestantes = calcularDiasRestantes(p.ultimaRega, p.frequencia);
    const item = document.createElement("div");
    item.className = "card-dica";
    item.innerHTML = `
      <h3>${p.nome} (${p.especie})</h3>
      <p>Última rega: ${p.ultimaRega || "Não registrada"}</p>
      <p>Status: ${diasRestantes < 0 ? "Atrasada!" : `Próxima rega em ${diasRestantes} dia(s)`}</p>
    `;
    cronograma.appendChild(item);
  });
}

function inicializarConfiguracoes() {
  const form = document.querySelector("#form-config");
  if (!form) return;

  const horarioInput = document.querySelector("#horarioLembrete");
  const temaSelect = document.querySelector("#tema");

  if (horarioInput) horarioInput.value = localStorage.getItem("dona-folha-horario") || "08:00";
  if (temaSelect) temaSelect.value = localStorage.getItem("dona-folha-tema") || "claro";

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (horarioInput) localStorage.setItem("dona-folha-horario", horarioInput.value);
    if (temaSelect) {
      localStorage.setItem("dona-folha-tema", temaSelect.value);
      aplicarTemaSalvo();
    }
    alert("Configurações salvas com sucesso!");
  });
}

window.addEventListener("online", atualizarStatusConexao);
window.addEventListener("offline", atualizarStatusConexao);

document.addEventListener("DOMContentLoaded", () => {
  atualizarStatusConexao();
  aplicarTemaSalvo();
  carregarIndex();
  inicializarCadastro();
  carregarDetalhes();
  carregarCalendario();
  inicializarConfiguracoes();
});