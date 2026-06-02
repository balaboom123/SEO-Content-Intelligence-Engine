import test from "node:test";
import assert from "node:assert/strict";

import {
  defaultLocale,
  getLocaleLabel,
  getOppositeLocale,
  isLocale,
  localizePath,
  normalizeLocale,
  removeLocaleFromPath,
  type Locale,
} from "./locale.ts";

test("normalizeLocale returns supported locale and falls back to default", () => {
  assert.equal(normalizeLocale("en"), "en");
  assert.equal(normalizeLocale("zh"), "zh");
  assert.equal(normalizeLocale("fr"), defaultLocale);
  assert.equal(normalizeLocale(undefined), defaultLocale);
});

test("isLocale identifies supported locale values", () => {
  assert.equal(isLocale("en"), true);
  assert.equal(isLocale("zh"), true);
  assert.equal(isLocale("zh-TW"), false);
});

test("removeLocaleFromPath strips only a leading locale segment", () => {
  assert.equal(removeLocaleFromPath("/en/dashboard/123"), "/dashboard/123");
  assert.equal(removeLocaleFromPath("/zh"), "/");
  assert.equal(removeLocaleFromPath("/dashboard"), "/dashboard");
});

test("localizePath prefixes locale and preserves query strings", () => {
  assert.equal(localizePath("en", "/dashboard"), "/en/dashboard");
  assert.equal(localizePath("zh", "/en/dashboard?id=1"), "/zh/dashboard?id=1");
  assert.equal(localizePath("en", "/"), "/en");
});

test("getOppositeLocale switches between supported locales", () => {
  assert.equal(getOppositeLocale("en"), "zh");
  assert.equal(getOppositeLocale("zh"), "en");
});

test("getLocaleLabel returns a readable label for the language switch", () => {
  assert.equal(getLocaleLabel("en"), "English");
  assert.equal(getLocaleLabel("zh"), "中文");
});

test("Locale type remains constrained to supported values", () => {
  const locales: Locale[] = ["en", "zh"];
  assert.deepEqual(locales, ["en", "zh"]);
});
