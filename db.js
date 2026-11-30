function promessa(pedido) {
  return new Promise((resolve, reject) => {
    pedido.onsuccess = () => resolve(pedido.result);
    pedido.onerror = () => reject(pedido.error);
  });
}

function abrirBanco() {
  const pedido = indexedDB.open("dona-folha-db", 1);
  pedido.onupgradeneeded = () => {
    const db = pedido.result;
    if (!db.objectStoreNames.contains("plantas")) {
      db.createObjectStore("plantas", { keyPath: "id", autoIncrement: true });
    }
    if (!db.objectStoreNames.contains("regas")) {
      db.createObjectStore("regas", { keyPath: "id", autoIncrement: true });
    }
    if (!db.objectStoreNames.contains("fotos")) {
      db.createObjectStore("fotos", { keyPath: "id", autoIncrement: true });
    }
  };
  return promessa(pedido);
}

function store(nomeStore, modo) {
  return abrirBanco().then(db => db.transaction(nomeStore, modo).objectStore(nomeStore));
}

function adicionar(nomeStore, item) {
  return store(nomeStore, "readwrite").then(s => promessa(s.add(item)));
}

function listar(nomeStore) {
  return store(nomeStore, "readonly").then(s => promessa(s.getAll()));
}
