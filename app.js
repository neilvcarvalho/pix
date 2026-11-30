import {
  buildPixCode,
  detectKey,
  maxDescriptionLength,
  parseAmount,
  parseTxid,
  sanitizeDescription,
  sanitizeName,
} from "./pix.js";
import { addToHistory, loadHistory, removeFromHistory } from "./history.js";
import { encodeQr } from "./qr.js";

const KEY_TYPE_LABELS = {
  cpf: "CPF",
  cnpj: "CNPJ",
  phone: "Telefone",
  email: "E-mail",
  random: "Chave aleatória",
};
const AMOUNT_HINT = "Opcional. Sem valor, quem paga decide quanto enviar.";
const TXID_HINT = "Opcional. Até 25 letras e números, para você reconhecer o pagamento.";
const QUIET_ZONE = 4;
const FEEDBACK_DURATION = 2000;

const form = document.querySelector("#pix-form");
const fields = ["chave", "nome", "valor", "descricao", "identificador", "cidade"].map((name) => form.elements[name]);
const [keyInput, nameInput, amountInput, descriptionInput, txidInput, cityInput] = fields;
const moreOptions = document.querySelector("#more-options");
const result = document.querySelector("#result");
const codeOutput = document.querySelector("#code");
const qr = document.querySelector("#qr");
const status = document.querySelector("#status");
const historySection = document.querySelector("#history");
const historyList = document.querySelector("#history-list");
const historyItem = document.querySelector("#history-item");
const storage = openStorage();
const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

// The Pix on screen, or null while the form is incomplete.
let current = null;

function showHint(input, message, isError = false) {
  const hint = document.getElementById(`${input.id}-hint`);
  hint.textContent = message;
  hint.classList.toggle("error", isError);
  input.setAttribute("aria-invalid", String(isError));
}

function renderQr(text) {
  const modules = encodeQr(text);
  const size = modules.length + QUIET_ZONE * 2;

  let path = "";
  modules.forEach((row, y) => {
    row.forEach((dark, x) => {
      if (dark) path += `M${x + QUIET_ZONE} ${y + QUIET_ZONE}h1v1h-1z`;
    });
  });

  qr.setAttribute("viewBox", `0 0 ${size} ${size}`);
  qr.querySelector("path").setAttribute("d", path);
}

function update() {
  const key = detectKey(keyInput.value);
  const name = sanitizeName(nameInput.value);
  const amount = parseAmount(amountInput.value);
  const txid = parseTxid(txidInput.value);

  if (key) {
    showHint(keyInput, `${KEY_TYPE_LABELS[key.type]}: ${key.value}`);
  } else {
    const isEmpty = keyInput.value.trim() === "";
    showHint(keyInput, isEmpty ? "" : "Essa não parece ser uma chave Pix válida.", !isEmpty);
  }

  if (amount === null) {
    showHint(amountInput, "Valor inválido. Use o formato 10,50.", true);
  } else {
    showHint(amountInput, AMOUNT_HINT);
  }

  if (txid === null) {
    showHint(txidInput, "Use só letras e números, sem espaços.", true);
  } else {
    showHint(txidInput, TXID_HINT);
  }

  if (key) {
    const limit = maxDescriptionLength(key.value);
    descriptionInput.maxLength = limit;
    showHint(descriptionInput, `Opcional. Até ${limit} caracteres com esta chave, sem acentos.`);
  } else {
    showHint(descriptionInput, "Opcional. Um texto para quem paga.");
  }

  const isComplete = key && name && amount !== null && txid !== null;
  current = isComplete ? buildCurrent({ key: key.value, amount, txid }) : null;
  renderResult();
}

function buildCurrent({ key, amount, txid }) {
  const pix = {
    key,
    name: nameInput.value.trim(),
    amount,
    description: sanitizeDescription(descriptionInput.value, key),
    txid,
    city: cityInput.value.trim(),
  };
  return { ...pix, code: buildPixCode(pix) };
}

function formatAmount(amount) {
  return amount ? currency.format(Number(amount)) : "Valor definido por quem paga";
}

function renderResult() {
  result.hidden = !current;
  if (!current) return;

  codeOutput.value = current.code;
  renderQr(current.code);
  document.querySelector("#result-name").textContent = sanitizeName(current.name);
  document.querySelector("#result-amount").textContent = formatAmount(current.amount);

  const description = document.querySelector("#result-description");
  description.textContent = current.description;
  description.hidden = !current.description;
}

// Reading the property throws when the browser blocks site data.
function openStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function renderHistory(entries) {
  historySection.hidden = entries.length === 0;
  historyList.replaceChildren(
    ...entries.map((entry) => {
      const item = historyItem.content.cloneNode(true);
      const amount = formatAmount(entry.amount);

      item.querySelector(".history-name").textContent = entry.name;
      item.querySelector(".history-detail").textContent = [amount, entry.description, entry.key]
        .filter(Boolean)
        .join(" · ");
      item.querySelector(".history-use").addEventListener("click", () => fillForm(entry));
      item.querySelector(".history-remove").addEventListener("click", () => {
        renderHistory(removeFromHistory(storage, entry.code));
      });
      item.querySelector(".history-remove").setAttribute("aria-label", `Apagar ${entry.name}, ${amount}`);

      return item;
    }),
  );
}

function isViewMode() {
  return document.body.dataset.mode === "view";
}

// Someone who only opened a link did not generate the Pix, so it is not remembered.
function rememberCurrent() {
  if (current && !isViewMode()) renderHistory(addToHistory(storage, current));
}

function fillForm(entry) {
  keyInput.value = entry.key;
  nameInput.value = entry.name;
  amountInput.value = entry.amount.replace(".", ",");
  descriptionInput.value = entry.description ?? "";
  txidInput.value = entry.txid ?? "";
  cityInput.value = entry.city || cityInput.defaultValue;
  revealFilledOptions();
  update();
  result.scrollIntoView({ behavior: "smooth", block: "start" });
}

// Hidden values that differ from the default would otherwise change the code unnoticed.
function revealFilledOptions() {
  const hasFilledOption = [descriptionInput, txidInput, cityInput].some(
    (input) => input.value.trim() !== input.defaultValue,
  );
  if (hasFilledOption) moreOptions.open = true;
}

function shareLink() {
  const url = new URL(location.pathname, location.origin);
  for (const input of fields) {
    const value = input.value.trim();
    if (value && value !== input.defaultValue) url.searchParams.set(input.name, value);
  }
  return url.href;
}

async function copy(text, button) {
  let message = "Copiado!";
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    message = "Erro ao copiar";
  }

  const label = button.dataset.label ?? button.textContent;
  button.dataset.label = label;
  button.textContent = message;
  status.textContent = message;
  clearTimeout(button.feedbackTimer);
  button.feedbackTimer = setTimeout(() => {
    button.textContent = label;
    status.textContent = "";
  }, FEEDBACK_DURATION);
}

function fillFromQueryString() {
  const params = new URLSearchParams(location.search);
  const prefilled = fields.filter((input) => params.has(input.name));
  for (const input of prefilled) input.value = params.get(input.name);
  return prefilled.length > 0;
}

form.addEventListener("input", update);
form.addEventListener("submit", (event) => event.preventDefault());
codeOutput.addEventListener("focus", () => codeOutput.select());
document.querySelector("#copy-code").addEventListener("click", (event) => {
  copy(current.code, event.currentTarget);
  rememberCurrent();
});
document.querySelector("#copy-link").addEventListener("click", (event) => {
  copy(shareLink(), event.currentTarget);
  rememberCurrent();
});

// Covers a Pix that was only shown as a QR code, never copied.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") rememberCurrent();
});

document.querySelector("#edit").addEventListener("click", () => {
  delete document.body.dataset.mode;
  keyInput.focus();
});

const isPrefilled = fillFromQueryString();
revealFilledOptions();
update();
renderHistory(loadHistory(storage));

// A complete link is opened by the payer, who needs the result and not the form.
if (isPrefilled && current) document.body.dataset.mode = "view";

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
