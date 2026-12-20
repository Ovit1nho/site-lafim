// LAFIM — Pacote Admin 1: painel de Eventos (Firestore + Auth).
// Login apenas — não há cadastro público aqui. Contas são criadas
// no console do Firebase (Authentication > Usuários).
// Usa o SDK compat do Firebase (globais firebase.*).

(function () {
  var setupEl = document.getElementById("admin-setup");
  var loginEl = document.getElementById("admin-login");
  var panelEl = document.getElementById("admin-panel");
  var statusEl = document.getElementById("admin-status");
  var listEl = document.getElementById("admin-list");

  // Sem configuração, mostra as instruções e para por aqui.
  if (!window.LAFIM_FIREBASE_CONFIG) {
    if (setupEl) setupEl.hidden = false;
    return;
  }
  if (typeof firebase === "undefined") {
    showStatus("Não foi possível carregar o Firebase. Verifique a conexão e recarregue a página.", true);
    return;
  }

  if (!firebase.apps.length) firebase.initializeApp(window.LAFIM_FIREBASE_CONFIG);
  var auth = firebase.auth();
  var db = firebase.firestore();
  var currentCollection = "events2026";
  var currentDocs = [];

  // ---------- Pacote Admin 3: sessão encerra após 10 min sem atividade ----------
  // A última atividade fica guardada no navegador (localStorage), então
  // vale mesmo se a aba for fechada e o painel for reaberto depois:
  // se já passaram 10 minutos, o login é encerrado na hora. Qualquer
  // clique, tecla, toque, rolagem ou digitação renova o tempo.
  var INACTIVITY_LIMIT = 10 * 60 * 1000;
  var LAST_ACTIVE_KEY = "lafim-admin-last-active";
  var TIMEOUT_FLAG = "lafim-admin-timed-out";
  var lastWrite = 0;
  function storeGet(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function storeSet(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* segue sem lembrar */ } }
  function storeRemove(key) { try { localStorage.removeItem(key); } catch (e) { /* segue */ } }
  function touchActivity() {
    var now = Date.now();
    if (now - lastWrite < 5000) return; // não grava a cada movimento do mouse
    lastWrite = now;
    storeSet(LAST_ACTIVE_KEY, String(now));
  }
  function inactivityElapsed() {
    var last = Number(storeGet(LAST_ACTIVE_KEY) || 0);
    return last ? Date.now() - last : 0;
  }
  function endSessionForInactivity() {
    storeSet(TIMEOUT_FLAG, "1");
    storeRemove(LAST_ACTIVE_KEY);
    auth.signOut();
  }
  ["click", "keydown", "touchstart", "input", "change"].forEach(function (evt) {
    document.addEventListener(evt, touchActivity, { passive: true });
  });
  ["mousemove", "scroll"].forEach(function (evt) {
    document.addEventListener(evt, touchActivity, { passive: true });
  });
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && auth.currentUser && inactivityElapsed() > INACTIVITY_LIMIT) endSessionForInactivity();
  });
  setInterval(function () {
    if (auth.currentUser && inactivityElapsed() > INACTIVITY_LIMIT) endSessionForInactivity();
  }, 30000);

  function showStatus(msg, isError) {
    statusEl.hidden = false;
    statusEl.textContent = msg;
    statusEl.classList.toggle("admin-status-error", !!isError);
  }
  function hideStatus() { statusEl.hidden = true; statusEl.textContent = ""; }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function slugify(text) {
    return String(text || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "evento";
  }

  // ---------- Login / logout ----------
  auth.onAuthStateChanged(function (user) {
    if (user) {
      // Reabriu o painel depois de 10 min parado? Encerra na hora.
      if (inactivityElapsed() > INACTIVITY_LIMIT) { endSessionForInactivity(); return; }
      touchActivity();
      var timeoutNote = document.getElementById("login-timeout-note");
      if (timeoutNote) timeoutNote.hidden = true;
      loginEl.hidden = true;
      panelEl.hidden = false;
      document.getElementById("admin-user").textContent = user.email || "";
      loadList();
    } else {
      loginEl.hidden = false;
      panelEl.hidden = true;
      var timedOut = storeGet(TIMEOUT_FLAG);
      if (timedOut) {
        storeRemove(TIMEOUT_FLAG);
        var note = document.getElementById("login-timeout-note");
        if (note) note.hidden = false;
      }
    }
  });

  document.getElementById("login-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var errEl = document.getElementById("login-error");
    errEl.hidden = true;
    var email = document.getElementById("login-email").value.trim();
    var password = document.getElementById("login-password").value;
    auth.signInWithEmailAndPassword(email, password).catch(function (err) {
      var msg = "Não foi possível entrar. Confira o e-mail e a senha.";
      if (err && err.code === "auth/too-many-requests") msg = "Muitas tentativas. Aguarde alguns minutos e tente de novo.";
      if (err && err.code === "auth/network-request-failed") msg = "Sem conexão. Verifique a internet e tente de novo.";
      errEl.textContent = msg;
      errEl.hidden = false;
    });
  });

  document.getElementById("logout-btn").addEventListener("click", function () {
    storeRemove(LAST_ACTIVE_KEY);
    auth.signOut();
  });

  // ---------- Abas ----------
  document.querySelectorAll(".admin-tab").forEach(function (tab) {
    tab.addEventListener("click", function () {
      document.querySelectorAll(".admin-tab").forEach(function (t) { t.classList.remove("active"); });
      tab.classList.add("active");
      currentCollection = tab.getAttribute("data-collection");
      hideForm();
      hideStatus();
      loadList();
    });
  });

  // ---------- Lista ----------
  function loadList() {
    listEl.innerHTML = "<p class=\"admin-note\">Carregando…</p>";
    db.collection(currentCollection).orderBy("order").get()
      .then(function (snap) {
        currentDocs = [];
        snap.forEach(function (doc) {
          var d = doc.data(); d._id = doc.id; currentDocs.push(d);
        });
        renderList();
      })
      .catch(function (err) {
        listEl.innerHTML = "";
        showStatus("Erro ao carregar os eventos: " + (err && err.message ? err.message : err), true);
      });
  }

  function renderList() {
    if (!currentDocs.length) {
      listEl.innerHTML = "<p class=\"admin-note\">Nenhum evento aqui ainda. Use “Importar eventos atuais do site” para trazer os eventos que já estão no site, ou adicione um novo.</p>";
      return;
    }
    listEl.innerHTML = "";
    currentDocs.forEach(function (d) {
      var thumb = d.photo || (d.photos && d.photos[0]) || "imagens/logo-redonda.png";
      var row = document.createElement("div");
      row.className = "admin-row" + (d.visible === false ? " is-hidden" : "");
      row.innerHTML =
        '<img class="admin-thumb" src="' + esc(thumb) + '" alt="" loading="lazy">' +
        '<div class="admin-row-info"><strong>' + esc(d.title || "(sem título)") + '</strong>' +
        '<span>Ordem ' + esc(d.order == null ? "—" : d.order) + '</span></div>' +
        '<span class="admin-badge ' + (d.visible === false ? "badge-hidden" : "badge-visible") + '">' +
        (d.visible === false ? "Oculto" : "Visível") + "</span>";
      var btns = document.createElement("div");
      btns.className = "admin-row-btns";

      var editBtn = document.createElement("button");
      editBtn.type = "button"; editBtn.className = "btn btn-outline btn-small"; editBtn.textContent = "Editar";
      editBtn.addEventListener("click", function () { openForm(d); });

      var visBtn = document.createElement("button");
      visBtn.type = "button"; visBtn.className = "btn btn-outline btn-small";
      visBtn.textContent = d.visible === false ? "Mostrar" : "Ocultar";
      visBtn.addEventListener("click", function () {
        db.collection(currentCollection).doc(d._id).update({ visible: d.visible === false, updatedAt: firebase.firestore.FieldValue.serverTimestamp() })
          .then(function () { showStatus(d.visible === false ? "Evento visível no site." : "Evento oculto no site."); loadList(); })
          .catch(function (err) { showStatus("Erro ao alterar a visibilidade: " + err.message, true); });
      });

      var delBtn = document.createElement("button");
      delBtn.type = "button"; delBtn.className = "btn btn-outline btn-small btn-danger"; delBtn.textContent = "Excluir";
      delBtn.addEventListener("click", function () {
        // Exclusão em dois passos: o primeiro clique só pede confirmação.
        if (!delBtn.getAttribute("data-confirm")) {
          delBtn.setAttribute("data-confirm", "1");
          delBtn.textContent = "Confirmar?";
          setTimeout(function () {
            delBtn.removeAttribute("data-confirm");
            delBtn.textContent = "Excluir";
          }, 5000);
          return;
        }
        db.collection(currentCollection).doc(d._id).delete()
          .then(function () { showStatus("Evento excluído."); loadList(); })
          .catch(function (err) { showStatus("Erro ao excluir: " + err.message, true); });
      });

      btns.appendChild(editBtn); btns.appendChild(visBtn); btns.appendChild(delBtn);
      row.appendChild(btns);
      listEl.appendChild(row);
    });
  }

  // ---------- Formulário ----------
  var formCard = document.getElementById("admin-form-card");
  var form = document.getElementById("event-form");

  function setFormMode() {
    var is2026 = currentCollection === "events2026";
    document.getElementById("f-desc-wrap").hidden = !is2026;
    document.getElementById("f-photos-2026").hidden = !is2026;
    document.getElementById("f-photo-2024").hidden = is2026;
    document.getElementById("f-video-wrap").hidden = !is2026;
    document.getElementById("f-description").required = is2026;
  }

  function openForm(doc) {
    setFormMode();
    document.getElementById("form-error").hidden = true;
    document.getElementById("form-title").textContent = doc ? "Editar evento" : "Adicionar evento";
    document.getElementById("f-id").value = doc ? doc._id : "";
    document.getElementById("f-title").value = doc ? (doc.title || "") : "";
    document.getElementById("f-description").value = doc ? (doc.description || "") : "";
    document.getElementById("f-photos").value = doc && doc.photos ? doc.photos.join("\n") : "";
    document.getElementById("f-photo").value = doc ? (doc.photo || "") : document.getElementById("f-photo").options[0].value;
    document.getElementById("f-video").value = doc ? (doc.videoId || "") : "";
    document.getElementById("f-video-title").value = doc ? (doc.videoTitle || "") : "";
    document.getElementById("f-order").value = doc ? (doc.order == null ? 1 : doc.order) : (currentDocs.length + 1);
    document.getElementById("f-visible").checked = doc ? doc.visible !== false : true;
    // Se as fotos são de uma pasta conhecida, preseleciona a pasta.
    var folderSel = document.getElementById("f-folder");
    folderSel.value = "";
    if (doc && doc.photos && doc.photos[0]) {
      var m = String(doc.photos[0]).match(/^imagens\/eventos\/([^/]+)\//);
      if (m) folderSel.value = m[1];
    }
    formCard.hidden = false;
    formCard.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function hideForm() { formCard.hidden = true; form.reset(); }

  document.getElementById("add-btn").addEventListener("click", function () { openForm(null); });
  document.getElementById("form-cancel-btn").addEventListener("click", hideForm);

  document.getElementById("fill-photos-btn").addEventListener("click", function () {
    var folder = document.getElementById("f-folder").value;
    if (!folder) { showStatus("Escolha a pasta de fotos primeiro.", true); return; }
    var lines = [];
    for (var i = 1; i <= 10; i++) lines.push("imagens/eventos/" + folder + "/" + i + ".jpg");
    document.getElementById("f-photos").value = lines.join("\n");
    hideStatus();
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var errEl = document.getElementById("form-error");
    errEl.hidden = true;
    var is2026 = currentCollection === "events2026";
    var title = document.getElementById("f-title").value.trim();
    var id = document.getElementById("f-id").value;
    if (!title) { errEl.textContent = "O título é obrigatório."; errEl.hidden = false; return; }

    var data = {
      title: title,
      order: parseInt(document.getElementById("f-order").value, 10) || 1,
      visible: document.getElementById("f-visible").checked,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    if (is2026) {
      data.description = document.getElementById("f-description").value.trim();
      data.photos = document.getElementById("f-photos").value.split("\n").map(function (s) { return s.trim(); }).filter(Boolean);
      if (!data.photos.length) { errEl.textContent = "Informe ao menos uma foto."; errEl.hidden = false; return; }
      var videoId = document.getElementById("f-video").value.trim();
      var videoTitle = document.getElementById("f-video-title").value.trim();
      if (videoId) { data.videoId = videoId; if (videoTitle) data.videoTitle = videoTitle; }
    } else {
      data.photo = document.getElementById("f-photo").value;
    }

    var done = function () {
      showStatus(id ? "Evento atualizado." : "Evento adicionado.");
      hideForm();
      loadList();
    };
    var fail = function (err) { errEl.textContent = "Erro ao salvar: " + err.message; errEl.hidden = false; };

    if (id) {
      db.collection(currentCollection).doc(id).set(data, { merge: true }).then(done).catch(fail);
    } else {
      // Novo documento: id a partir do título; se já existir, acrescenta sufixo.
      var base = slugify(title);
      var tryId = base;
      var attempt = function (n) {
        var candidate = n === 1 ? base : base + "-" + n;
        db.collection(currentCollection).doc(candidate).get().then(function (snap) {
          if (snap.exists) { attempt(n + 1); return; }
          data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
          db.collection(currentCollection).doc(candidate).set(data).then(done).catch(fail);
        }).catch(fail);
      };
      attempt(1);
    }
  });

  // ---------- Importar conteúdo atual ----------
  document.getElementById("import-btn").addEventListener("click", function () {
    if (!window.LAFIM_EVENTS_SEED) { showStatus("Arquivo de dados dos eventos (events-seed.js) não carregado.", true); return; }
    if (!window.confirm("Importar os eventos que já estão no site para o banco? Só serão gravadas as coleções que estiverem vazias; nada do que já existe será apagado.")) return;
    var seed = window.LAFIM_EVENTS_SEED;
    var jobs = [
      { collection: "events2026", items: seed.events2026 || [] },
      { collection: "events2024_25", items: seed.events2024_25 || [] }
    ];
    var report = [];
    var chain = Promise.resolve();
    jobs.forEach(function (job) {
      chain = chain.then(function () {
        return db.collection(job.collection).limit(1).get().then(function (snap) {
          if (!snap.empty) { report.push(job.collection + ": já tinha conteúdo, nada importado"); return; }
          var batch = db.batch();
          job.items.forEach(function (item) {
            var ref = db.collection(job.collection).doc(item.id);
            var data = Object.assign({}, item);
            delete data.id;
            data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
            data.updatedAt = firebase.firestore.FieldValue.serverTimestamp();
            batch.set(ref, data);
          });
          return batch.commit().then(function () {
            report.push(job.collection + ": " + job.items.length + " documento(s) importado(s)");
          });
        });
      });
    });
    chain.then(function () {
      showStatus("Importação concluída — " + report.join(" · ") + ".");
      loadList();
    }).catch(function (err) {
      showStatus("Erro na importação: " + err.message, true);
    });
  });
})();
