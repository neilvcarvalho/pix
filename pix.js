const GUI = "br.gov.bcb.pix";
const DEFAULT_CITY = "SAO PAULO";
const MAX_NAME_LENGTH = 25;
const MAX_CITY_LENGTH = 15;
const MAX_AMOUNT_LENGTH = 13;
const MAX_ACCOUNT_LENGTH = 99;
const NO_TXID = "***";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidCpf(digits) {
  if (/^(\d)\1{10}$/.test(digits)) return false;

  const checkDigit = (length) => {
    let sum = 0;
    for (let i = 0; i < length; i++) sum += Number(digits[i]) * (length + 1 - i);
    return ((sum * 10) % 11) % 10;
  };

  return checkDigit(9) === Number(digits[9]) && checkDigit(10) === Number(digits[10]);
}

// Returns the key as the Pix directory stores it, or null when it matches no key type.
export function detectKey(input) {
  const raw = input.trim();

  if (raw.includes("@")) {
    return EMAIL.test(raw) ? { type: "email", value: raw.toLowerCase() } : null;
  }
  if (UUID.test(raw)) return { type: "random", value: raw.toLowerCase() };

  const compact = raw.replace(/[\s().\/-]/g, "");

  if (/^\+\d{10,14}$/.test(compact)) return { type: "phone", value: compact };
  // An 11-digit number is ambiguous, so a valid CPF wins over a mobile number.
  if (/^\d{11}$/.test(compact) && isValidCpf(compact)) return { type: "cpf", value: compact };
  if (/^\d{10,11}$/.test(compact)) return { type: "phone", value: `+55${compact}` };
  if (/^55\d{10,11}$/.test(compact)) return { type: "phone", value: `+${compact}` };
  if (/^[0-9A-Z]{12}\d{2}$/i.test(compact)) return { type: "cnpj", value: compact.toUpperCase() };

  return null;
}

// Returns "" for no amount, a "0.00" formatted string, or null when unparseable.
export function parseAmount(input) {
  const raw = input.trim().replace(/^R\$\s*/i, "");
  if (raw === "") return "";

  // A comma marks the Brazilian format, where dots are thousands separators.
  const normalized = raw.includes(",") ? raw.replace(/\./g, "").replace(",", ".") : raw;
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null;

  const cents = Math.round(Number(normalized) * 100);
  if (cents === 0) return "";

  const amount = (cents / 100).toFixed(2);
  return amount.length > MAX_AMOUNT_LENGTH ? null : amount;
}

// Banking apps disagree on non-ASCII text, so accents are stripped.
function sanitizeText(text, maxLength) {
  return text
    .normalize("NFD")
    .replace(/[^\x20-\x7e]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength)
    .trim();
}

export function sanitizeName(name) {
  return sanitizeText(name, MAX_NAME_LENGTH);
}

// The key and the description share the space of the account field.
export function maxDescriptionLength(key) {
  const used = field("00", GUI).length + field("01", key).length;
  const descriptionHeader = 4;
  return Math.max(0, MAX_ACCOUNT_LENGTH - used - descriptionHeader);
}

export function sanitizeDescription(description, key) {
  return sanitizeText(description, maxDescriptionLength(key));
}

// Returns "" for no identifier, the identifier, or null when it is invalid.
export function parseTxid(input) {
  const raw = input.trim();
  if (raw === "") return "";
  return /^[a-zA-Z0-9]{1,25}$/.test(raw) ? raw : null;
}

export function crc16(text) {
  let crc = 0xffff;
  for (let i = 0; i < text.length; i++) {
    crc ^= text.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
    }
    crc &= 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function field(id, value) {
  return `${id}${String(value.length).padStart(2, "0")}${value}`;
}

// Expects a key from detectKey, an amount from parseAmount and a txid from parseTxid.
export function buildPixCode({ key, name, amount = "", description = "", txid = "", city = "" }) {
  const info = sanitizeDescription(description, key);

  const payload = [
    field("00", "01"),
    field("26", field("00", GUI) + field("01", key) + (info && field("02", info))),
    field("52", "0000"),
    field("53", "986"),
    amount && field("54", amount),
    field("58", "BR"),
    field("59", sanitizeName(name)),
    field("60", sanitizeText(city, MAX_CITY_LENGTH) || DEFAULT_CITY),
    field("62", field("05", txid || NO_TXID)),
    "6304",
  ].join("");

  return payload + crc16(payload);
}
