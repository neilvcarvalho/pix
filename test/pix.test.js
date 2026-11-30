import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildPixCode,
  crc16,
  detectKey,
  maxDescriptionLength,
  parseAmount,
  parseTxid,
  sanitizeName,
} from "../pix.js";

test("crc16 matches the CCITT-FALSE check value", () => {
  assert.equal(crc16("123456789"), "29B1");
});

test("buildPixCode reproduces the Central Bank manual example", () => {
  const code = buildPixCode({
    key: "123e4567-e12b-12d1-a456-426655440000",
    name: "Fulano de Tal",
    city: "BRASILIA",
  });

  assert.equal(
    code,
    "00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-426655440000" +
      "5204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D",
  );
});

test("buildPixCode includes the amount when given", () => {
  const code = buildPixCode({ key: "+5511999999999", name: "Maria", amount: "10.50" });

  assert.match(code, /5303986540510\.505802BR/);
});

test("buildPixCode ends with the checksum of everything before it", () => {
  const code = buildPixCode({ key: "a@b.co", name: "José da Silva", amount: "1.00" });

  assert.equal(code.slice(-4), crc16(code.slice(0, -4)));
});

test("buildPixCode includes the description next to the key", () => {
  const code = buildPixCode({ key: "a@b.co", name: "Maria", description: "Aluguel de março" });

  assert.match(code, /26480014br\.gov\.bcb\.pix0106a@b\.co0216Aluguel de marco5204/);
});

test("buildPixCode cuts the description to fit the account field", () => {
  const key = "123e4567-e12b-12d1-a456-426655440000";
  const code = buildPixCode({ key, name: "Maria", description: "x".repeat(80) });

  assert.equal(maxDescriptionLength(key), 37);
  assert.match(code, new RegExp(`^00020126990014br\\.gov\\.bcb\\.pix0136${key}0237x{37}5204`));
});

test("buildPixCode uses the given identifier and city", () => {
  const code = buildPixCode({ key: "a@b.co", name: "Maria", txid: "Pedido123", city: "São Paulo" });

  assert.match(code, /6009Sao Paulo62130509Pedido1236304/);
});

test("buildPixCode falls back to the default city when it is blank", () => {
  const code = buildPixCode({ key: "a@b.co", name: "Maria", city: "  " });

  assert.match(code, /6009SAO PAULO6207/);
});

test("parseTxid accepts up to 25 letters and digits", () => {
  assert.equal(parseTxid(""), "");
  assert.equal(parseTxid(" Pedido123 "), "Pedido123");
  assert.equal(parseTxid("a".repeat(25)), "a".repeat(25));
  assert.equal(parseTxid("a".repeat(26)), null);
  assert.equal(parseTxid("pedido-123"), null);
});

test("detectKey recognizes each key type", () => {
  assert.deepEqual(detectKey(" Fulano@Example.com "), { type: "email", value: "fulano@example.com" });
  assert.deepEqual(detectKey("123E4567-E12B-12D1-A456-426655440000"), {
    type: "random",
    value: "123e4567-e12b-12d1-a456-426655440000",
  });
  assert.deepEqual(detectKey("529.982.247-25"), { type: "cpf", value: "52998224725" });
  assert.deepEqual(detectKey("11.222.333/0001-81"), { type: "cnpj", value: "11222333000181" });
  assert.deepEqual(detectKey("12.abc.345/01de-35"), { type: "cnpj", value: "12ABC34501DE35" });
});

test("detectKey normalizes phone numbers to E.164", () => {
  const expected = { type: "phone", value: "+5511987654321" };

  assert.deepEqual(detectKey("(11) 98765-4321"), expected);
  assert.deepEqual(detectKey("5511987654321"), expected);
  assert.deepEqual(detectKey("+55 11 98765-4321"), expected);
});

test("detectKey rejects input that matches no key type", () => {
  assert.equal(detectKey(""), null);
  assert.equal(detectKey("fulano@"), null);
  assert.equal(detectKey("12345"), null);
});

test("parseAmount accepts Brazilian and plain decimal formats", () => {
  assert.equal(parseAmount("10,5"), "10.50");
  assert.equal(parseAmount("1.234,56"), "1234.56");
  assert.equal(parseAmount("10.50"), "10.50");
  assert.equal(parseAmount("R$ 25"), "25.00");
});

test("parseAmount treats empty and zero as no amount", () => {
  assert.equal(parseAmount(""), "");
  assert.equal(parseAmount("0,00"), "");
});

test("parseAmount rejects invalid input", () => {
  assert.equal(parseAmount("abc"), null);
  assert.equal(parseAmount("10,123"), null);
  assert.equal(parseAmount("-5"), null);
});

test("sanitizeName strips accents and limits the length", () => {
  assert.equal(sanitizeName("  João   Conceição "), "Joao Conceicao");
  assert.equal(sanitizeName("a".repeat(40)).length, 25);
});
