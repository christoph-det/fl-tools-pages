let activeModule = null;
let moduleList = [];

const login = document.querySelector("#login");
const app = document.querySelector("#app");
const loginForm = document.querySelector("#loginForm");
const password = document.querySelector("#password");
const error = document.querySelector("#error");
const modules = document.querySelector("#modules");
const title = document.querySelector("#title");
const frame = document.querySelector("#frame");

async function request(path, options = {}) {
  const response = await fetch(path, {
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    ...options,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
}

async function start() {
  if (window.FL_STATIC) {
    showApp();
    await loadModules();
    return;
  }

  const session = await request("/api/auth");
  if (session.authenticated || !session.login_required) {
    showApp();
    await loadModules();
  } else {
    showLogin();
  }
}

async function doLogin(event) {
  event.preventDefault();
  error.textContent = "";
  try {
    await request("/api/auth", {
      method: "POST",
      body: JSON.stringify({ password: password.value }),
    });
    password.value = "";
    showApp();
    await loadModules();
  } catch {
    error.textContent = "Falsches Passwort.";
  }
}

async function doLogout() {
  if (window.FL_STATIC) return;
  await request("/api/auth", { method: "DELETE" });
  activeModule = null;
  frame.removeAttribute("src");
  showLogin();
}

async function loadModules() {
  const registry = window.FL_STATIC
    ? await fetch("modules/registry.json").then((response) => response.json())
    : await request("/api/modules");
  moduleList = registry.modules.filter((module) => module.enabled);
  activeModule = activeModule || moduleList[0]?.id;
  renderModules();
}

function renderModules() {
  modules.innerHTML = "";
  for (const module of moduleList) {
    const button = document.createElement("button");
    button.textContent = module.title;
    button.className = module.id === activeModule ? "active" : "";
    button.onclick = () => openModule(module.id);
    modules.append(button);
  }
  openModule(activeModule);
}

function openModule(id) {
  const module = moduleList.find((entry) => entry.id === id);
  if (!module) return;
  activeModule = id;
  title.textContent = module.title;
  frame.src = window.FL_STATIC
    ? `modules/${encodeURIComponent(module.id)}/${encodeURIComponent(module.file || "index.html")}`
    : `/api/modules?id=${encodeURIComponent(module.id)}&file=${encodeURIComponent(module.file || "index.html")}`;
  for (const button of modules.children) {
    button.classList.toggle("active", button.textContent === module.title);
  }
}

function showLogin() {
  login.hidden = false;
  app.hidden = true;
}

function showApp() {
  login.hidden = true;
  app.hidden = false;
}

loginForm.addEventListener("submit", doLogin);
document.querySelector("#logout").addEventListener("click", doLogout);
document.querySelector("#reload").addEventListener("click", () => frame.contentWindow.location.reload());

start().catch(() => showLogin());
