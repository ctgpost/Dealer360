import { test } from "node:test";
import assert from "node:assert/strict";
import { parseTakaToPaisa, formatPaisa, isValidImei } from "./money.ts";

test("taka string parses to exact integer paisa without float", () => {
  assert.equal(parseTakaToPaisa("12500"), 1250000);
  assert.equal(parseTakaToPaisa("12,500.50"), 1250050);
  assert.equal(parseTakaToPaisa("0.1"), 10);
  assert.equal(parseTakaToPaisa("১২৫০০"), 1250000);
  assert.equal(parseTakaToPaisa(""), null);
});

test("negative or malformed money is rejected", () => {
  assert.throws(() => parseTakaToPaisa("-100"));
  assert.throws(() => parseTakaToPaisa("12.345"));
  assert.throws(() => parseTakaToPaisa("abc"));
});

test("formatPaisa renders taka and paisa", () => {
  assert.match(formatPaisa(1250050), /৳/);
  assert.match(formatPaisa(-40000), /^-৳/);
});

test("IMEI must be 15 digits with valid Luhn check digit", () => {
  assert.equal(isValidImei("490154203237518"), true);
  assert.equal(isValidImei("490154203237519"), false);
  assert.equal(isValidImei("12345"), false);
  assert.equal(isValidImei("49015420323751a"), false);
});
