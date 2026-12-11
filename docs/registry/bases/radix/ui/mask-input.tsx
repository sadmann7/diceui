"use client";

import { cn } from "cn";
import { Slot as SlotPrimitive } from "radix-ui";
import * as React from "react";

const PAST_YEARS_LIMIT = 120;
const FUTURE_YEARS_LIMIT = 10;
const DEFAULT_CURRENCY = "USD";
const DEFAULT_LOCALE = "en-US";

const NUMERIC_MASK_PATTERNS =
  /^(phone|zipCode|zipCodeExtended|ssn|ein|time|date|creditCard|creditCardExpiry)$/;
const CURRENCY_PERCENTAGE_SYMBOLS = /[€$%]/;

interface CurrencySymbols {
  currency: string;
  decimal: string;
  group: string;
}

const formattersCache = new Map<string, Intl.NumberFormat>();
const currencyAtEndCache = new Map<string, boolean>();
const currencySymbolsCache = new Map<string, CurrencySymbols>();
const daysInMonthCache = [
  31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31,
] as const;

const REGEX_CACHE = {
  digitsOnly: /^\d+$/,
  nonDigits: /\D/g,
  nonAlphaNumeric: /[^A-Z0-9]/gi,
  nonNumericDot: /[^0-9.]/g,
  canonicalCurrencyDecimal: /^(?:\d+\.\d{0,2}|\.\d{1,2})$/,
  hashPattern: /#/g,
  currencyAtEnd: /\d\s*[^\d\s]+$/,
  percentageChars: /[^\d.]/g,
  phone: /^\d{10}$/,
  ssn: /^\d{9}$/,
  zipCode: /^\d{5}$/,
  zipCodeExtended: /^\d{9}$/,
  isbn: /^\d{13}$/,
  ein: /^\d{9}$/,
  time: /^\d{4}$/,
  creditCard: /^\d{13,19}$/,
  creditCardExpiry: /^\d{4}$/,
  licensePlate: /^[A-Z0-9]{6}$/,
  macAddress: /^[A-F0-9]{12}$/,
  currencyValidation: /^\d+(\.\d{1,2})?$/,
  ipv4Segment: /^\d{1,3}$/,
} as const;

function getCachedFormatter(
  locale: string | undefined,
  opts: Intl.NumberFormatOptions,
): Intl.NumberFormat {
  const {
    currency,
    minimumFractionDigits = 0,
    maximumFractionDigits = 2,
  } = opts;

  const key = `${locale}|${currency}|${minimumFractionDigits}|${maximumFractionDigits}`;

  if (!formattersCache.has(key)) {
    try {
      formattersCache.set(
        key,
        new Intl.NumberFormat(locale, {
          style: "currency",
          currency,
          ...opts,
        }),
      );
    } catch {
      formattersCache.set(
        key,
        new Intl.NumberFormat(DEFAULT_LOCALE, {
          style: "currency",
          currency: DEFAULT_CURRENCY,
          ...opts,
        }),
      );
    }
  }

  const formatter = formattersCache.get(key);
  if (!formatter) {
    throw new Error(`Failed to create formatter for ${key}`);
  }
  return formatter;
}

function getCachedCurrencySymbols(opts: TransformOptions): CurrencySymbols {
  const { locale, currency } = opts;

  const key = `${locale}|${currency}`;
  const cached = currencySymbolsCache.get(key);
  if (cached) {
    return cached;
  }

  let currencySymbol = "$";
  let decimalSeparator = ".";
  let groupSeparator = ",";

  try {
    const formatter = getCachedFormatter(locale, {
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    });
    const parts = formatter.formatToParts(1234.5);
    const currencyPart = parts.find((part) => part.type === "currency");
    const decimalPart = parts.find((part) => part.type === "decimal");
    const groupPart = parts.find((part) => part.type === "group");

    if (currencyPart) currencySymbol = currencyPart.value;
    if (decimalPart) decimalSeparator = decimalPart.value;
    if (groupPart) groupSeparator = groupPart.value;
  } catch {
    // Keep defaults.
  }

  const symbols: CurrencySymbols = {
    currency: currencySymbol,
    decimal: decimalSeparator,
    group: groupSeparator,
  };
  currencySymbolsCache.set(key, symbols);
  return symbols;
}

function isCurrencyAtEnd(opts: TransformOptions): boolean {
  const { locale, currency } = opts;

  const key = `${locale}|${currency}`;
  const cached = currencyAtEndCache.get(key);
  if (cached !== undefined) {
    return cached;
  }

  try {
    const formatter = getCachedFormatter(locale, {
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });
    const sample = formatter.format(123);
    const result = REGEX_CACHE.currencyAtEnd.test(sample);
    currencyAtEndCache.set(key, result);
    return result;
  } catch {
    currencyAtEndCache.set(key, false);
    return false;
  }
}

function isCurrencyMask(opts: {
  mask: MaskPatternKey | MaskPattern | undefined;
  pattern?: string;
}): boolean {
  const { mask, pattern } = opts;

  return (
    mask === "currency" ||
    Boolean(pattern && (pattern.includes("$") || pattern.includes("€")))
  );
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function countChar(value: string, char: string): number {
  let count = 0;
  for (let i = 0; i < value.length; i++) {
    if (value[i] === char) count++;
  }
  return count;
}

function getAltDecimalSeparator(decimalSeparator: string): string | null {
  if (decimalSeparator === ",") return ".";
  if (decimalSeparator === ".") return ",";
  return null;
}

function stripCurrencySymbol(value: string, currencySymbol: string): string {
  return currencySymbol && value.includes(currencySymbol)
    ? value.split(currencySymbol).join("")
    : value;
}

function normalizeCurrencyPaste(opts: {
  pastedData: string;
  beforeSelection: string;
  afterSelection: string;
  transformOpts: TransformOptions;
}): string {
  const { pastedData, beforeSelection, afterSelection, transformOpts } = opts;
  const { currency: currencySymbol, decimal: decimalSeparator } =
    getCachedCurrencySymbols(transformOpts);
  const strippedPaste = stripCurrencySymbol(pastedData, currencySymbol).replace(
    /(?<=[^\d\s.,])[.,]/g,
    "",
  );
  const cleanedPaste = strippedPaste.replace(/[^\d.,]/g, "");

  const lastDot = cleanedPaste.lastIndexOf(".");
  const lastComma = cleanedPaste.lastIndexOf(",");
  const lastSepIndex = Math.max(lastDot, lastComma);

  if (lastSepIndex === -1) {
    return beforeSelection + cleanedPaste + afterSelection;
  }

  const lastSep = cleanedPaste[lastSepIndex] ?? "";
  const beforeLast = cleanedPaste.slice(0, lastSepIndex);
  const afterLast = cleanedPaste.slice(lastSepIndex + 1);
  const hasExistingDecimal =
    stripCurrencySymbol(beforeSelection, currencySymbol).includes(
      decimalSeparator,
    ) ||
    stripCurrencySymbol(afterSelection, currencySymbol).includes(
      decimalSeparator,
    );
  const afterCombinedDigits = (afterLast + afterSelection).replace(
    REGEX_CACHE.nonDigits,
    "",
  );

  if (
    !hasExistingDecimal &&
    countChar(cleanedPaste, lastSep) === 1 &&
    afterLast.length <= 2 &&
    afterCombinedDigits.length <= 2
  ) {
    const integerDigits = beforeLast.replace(REGEX_CACHE.nonDigits, "");
    return (
      beforeSelection +
      `${integerDigits}${decimalSeparator}${afterLast}` +
      afterSelection
    );
  }

  return (
    beforeSelection +
    cleanedPaste.replace(REGEX_CACHE.nonDigits, "") +
    afterSelection
  );
}

function getCurrencyContentBounds(
  value: string,
  transformOpts: TransformOptions,
): { start: number; end: number } {
  if (!value) return { start: 0, end: 0 };

  const { currency: currencySymbol } = getCachedCurrencySymbols(transformOpts);
  const escapedCurrency = escapeRegExp(currencySymbol);

  let start = 0;
  let end = value.length;

  const trailingMatch = value.match(new RegExp(`\\s*${escapedCurrency}$`));
  if (trailingMatch && trailingMatch.index !== undefined) {
    end = trailingMatch.index;
  }

  const leadingMatch = value.match(new RegExp(`^${escapedCurrency}\\s*`));
  if (leadingMatch) {
    start = Math.min(leadingMatch[0].length, end);
  }

  return { start, end };
}

function unmaskCurrencyValue(
  value: string,
  opts: TransformOptions = {},
  allowCanonicalDecimal = true,
): string {
  const { currency = DEFAULT_CURRENCY, locale = DEFAULT_LOCALE } = opts;
  const { currency: currencySymbol, decimal: decimalSeparator } =
    getCachedCurrencySymbols({ locale, currency });

  const hasCurrencySymbol = Boolean(
    currencySymbol && value.includes(currencySymbol),
  );
  const stripped = hasCurrencySymbol
    ? value.split(currencySymbol).join("")
    : value;

  const decimalIndex = stripped.indexOf(decimalSeparator);
  if (decimalIndex !== -1) {
    const beforeDecimal = stripped
      .slice(0, decimalIndex)
      .replace(REGEX_CACHE.nonDigits, "");
    const afterDecimal = stripped
      .slice(decimalIndex + 1)
      .replace(REGEX_CACHE.nonDigits, "");

    if (afterDecimal === "") {
      return beforeDecimal ? `${beforeDecimal}.` : "";
    }

    return `${beforeDecimal}.${afterDecimal.slice(0, 2)}`;
  }

  if (
    allowCanonicalDecimal &&
    !hasCurrencySymbol &&
    decimalSeparator !== "." &&
    REGEX_CACHE.canonicalCurrencyDecimal.test(value)
  ) {
    return value;
  }

  return stripped.replace(REGEX_CACHE.nonDigits, "");
}

function isSlashDateMask(
  mask: MaskPatternKey | MaskPattern | undefined,
): mask is "date" | "creditCardExpiry" {
  return mask === "date" || mask === "creditCardExpiry";
}

function isSlashBoundaryLength(
  length: number,
  mask: "date" | "creditCardExpiry",
): boolean {
  return length === 2 || (mask === "date" && length === 4);
}

function countSlashes(value: string): number {
  let count = 0;
  for (let i = 0; i < value.length; i++) {
    if (value[i] === "/") count++;
  }
  return count;
}

function normalizeSlashDateInput(opts: {
  value: string;
  mask: "date" | "creditCardExpiry";
  padSingleDigit: boolean;
}): {
  unmasked: string;
  hasTrailingSlash: boolean;
} {
  const { value, mask, padSingleDigit } = opts;
  const segments = value.split("/");
  let unmasked = "";

  for (let i = 0; i < segments.length; i++) {
    const digits = (segments[i] ?? "").replace(REGEX_CACHE.nonDigits, "");
    if (!digits) continue;

    const isFollowedBySlash = i < segments.length - 1;
    const isPadPosition =
      unmasked.length === 0 || (mask === "date" && unmasked.length === 2);

    if (
      padSingleDigit &&
      isFollowedBySlash &&
      isPadPosition &&
      digits.length === 1 &&
      digits !== "0"
    ) {
      unmasked += `0${digits}`;
    } else {
      unmasked += digits;
    }
  }

  const lastSegmentDigits = (segments[segments.length - 1] ?? "").replace(
    REGEX_CACHE.nonDigits,
    "",
  );
  const hasTrailingSlash =
    segments.length > 1 &&
    lastSegmentDigits === "" &&
    isSlashBoundaryLength(unmasked.length, mask);

  return {
    unmasked,
    hasTrailingSlash,
  };
}

interface TransformOptions {
  currency?: string;
  locale?: string;
}

interface ValidateOptions {
  min?: number;
  max?: number;
}

interface MaskPattern {
  pattern: string;
  transform?: (value: string, opts?: TransformOptions) => string;
  validate?: (value: string, opts?: ValidateOptions) => boolean;
}

type MaskPatternKey =
  | "phone"
  | "ssn"
  | "date"
  | "time"
  | "creditCard"
  | "creditCardExpiry"
  | "zipCode"
  | "zipCodeExtended"
  | "currency"
  | "percentage"
  | "licensePlate"
  | "ipv4"
  | "macAddress"
  | "isbn"
  | "ein";

const MASK_PATTERNS: Record<MaskPatternKey, MaskPattern> = {
  phone: {
    pattern: "(###) ###-####",
    transform: (value) => value.replace(REGEX_CACHE.nonDigits, ""),
    validate: (value) =>
      REGEX_CACHE.phone.test(value.replace(REGEX_CACHE.nonDigits, "")),
  },
  ssn: {
    pattern: "###-##-####",
    transform: (value) => value.replace(REGEX_CACHE.nonDigits, ""),
    validate: (value) =>
      REGEX_CACHE.ssn.test(value.replace(REGEX_CACHE.nonDigits, "")),
  },
  date: {
    pattern: "##/##/####",
    transform: (value) => value.replace(REGEX_CACHE.nonDigits, ""),
    validate: (value) => {
      const cleaned = value.replace(REGEX_CACHE.nonDigits, "");
      if (cleaned.length !== 8) return false;
      const month = parseInt(cleaned.substring(0, 2), 10);
      const day = parseInt(cleaned.substring(2, 4), 10);
      const year = parseInt(cleaned.substring(4, 8), 10);

      const currentYear = new Date().getFullYear();
      const minYear = currentYear - PAST_YEARS_LIMIT;
      const maxYear = currentYear + FUTURE_YEARS_LIMIT;
      if (
        month < 1 ||
        month > 12 ||
        day < 1 ||
        year < minYear ||
        year > maxYear
      )
        return false;

      const maxDays =
        month === 2 &&
        ((year % 4 === 0 && year % 100 !== 0) || year % 400 === 0)
          ? 29
          : (daysInMonthCache[month - 1] ?? 31);

      return day <= maxDays;
    },
  },
  time: {
    pattern: "##:##",
    transform: (value) => value.replace(REGEX_CACHE.nonDigits, ""),
    validate: (value) => {
      const cleaned = value.replace(REGEX_CACHE.nonDigits, "");
      if (!REGEX_CACHE.time.test(cleaned)) return false;
      const hours = parseInt(cleaned.substring(0, 2), 10);
      const minutes = parseInt(cleaned.substring(2, 4), 10);
      return hours <= 23 && minutes <= 59;
    },
  },
  creditCard: {
    pattern: "#### #### #### ####",
    transform: (value) => value.replace(REGEX_CACHE.nonDigits, ""),
    validate: (value) => {
      const cleaned = value.replace(REGEX_CACHE.nonDigits, "");
      if (!REGEX_CACHE.creditCard.test(cleaned)) return false;

      let sum = 0;
      let isEven = false;
      for (let i = cleaned.length - 1; i >= 0; i--) {
        const digitChar = cleaned[i];
        if (!digitChar) continue;
        let digit = parseInt(digitChar, 10);
        if (isEven) {
          digit *= 2;
          if (digit > 9) {
            digit -= 9;
          }
        }
        sum += digit;
        isEven = !isEven;
      }
      return sum % 10 === 0;
    },
  },
  creditCardExpiry: {
    pattern: "##/##",
    transform: (value) => value.replace(REGEX_CACHE.nonDigits, ""),
    validate: (value) => {
      const cleaned = value.replace(REGEX_CACHE.nonDigits, "");
      if (!REGEX_CACHE.creditCardExpiry.test(cleaned)) return false;

      const month = parseInt(cleaned.substring(0, 2), 10);
      const year = parseInt(cleaned.substring(2, 4), 10);

      if (month < 1 || month > 12) return false;

      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth() + 1;

      const fullYear = year <= 75 ? 2000 + year : 1900 + year;

      if (
        fullYear < currentYear ||
        (fullYear === currentYear && month < currentMonth)
      ) {
        return false;
      }

      const maxYear = currentYear + 50;
      if (fullYear > maxYear) {
        return false;
      }

      return true;
    },
  },
  zipCode: {
    pattern: "#####",
    transform: (value) => value.replace(REGEX_CACHE.nonDigits, ""),
    validate: (value) =>
      REGEX_CACHE.zipCode.test(value.replace(REGEX_CACHE.nonDigits, "")),
  },
  zipCodeExtended: {
    pattern: "#####-####",
    transform: (value) => value.replace(REGEX_CACHE.nonDigits, ""),
    validate: (value) =>
      REGEX_CACHE.zipCodeExtended.test(
        value.replace(REGEX_CACHE.nonDigits, ""),
      ),
  },
  currency: {
    pattern: "$###,###.##",
    transform: (value, opts) => unmaskCurrencyValue(value, opts, true),
    validate: (value) => {
      if (!REGEX_CACHE.currencyValidation.test(value)) return false;
      const num = parseFloat(value);
      return !Number.isNaN(num) && num >= 0;
    },
  },
  percentage: {
    pattern: "##.##%",
    transform: (value) => {
      const cleaned = value.replace(REGEX_CACHE.percentageChars, "");
      const parts = cleaned.split(".");
      if (parts.length > 2) {
        return `${parts[0]}.${parts.slice(1).join("")}`;
      }
      if (parts[1] && parts[1].length > 2) {
        return `${parts[0]}.${parts[1].substring(0, 2)}`;
      }
      return cleaned;
    },
    validate: (value, opts = {}) => {
      const num = parseFloat(value);
      const min = opts.min ?? 0;
      const max = opts.max ?? 100;
      return !Number.isNaN(num) && num >= min && num <= max;
    },
  },
  licensePlate: {
    pattern: "###-###",
    transform: (value) =>
      value.replace(REGEX_CACHE.nonAlphaNumeric, "").toUpperCase(),
    validate: (value) => REGEX_CACHE.licensePlate.test(value),
  },
  ipv4: {
    pattern: "###.###.###.###",
    transform: (value) => value.replace(REGEX_CACHE.nonNumericDot, ""),
    validate: (value) => {
      if (value.includes(".")) {
        const segments = value.split(".");
        if (segments.length > 4) return false;

        return segments.every((segment) => {
          if (segment === "") return true;
          if (!REGEX_CACHE.ipv4Segment.test(segment)) return false;
          const num = parseInt(segment, 10);
          return num <= 255;
        });
      } else {
        if (!REGEX_CACHE.digitsOnly.test(value)) return false;
        if (value.length > 12) return false;

        const chunks = [];
        for (let i = 0; i < value.length; i += 3) {
          chunks.push(value.substring(i, i + 3));
        }

        if (chunks.length > 4) return false;

        return chunks.every((chunk) => {
          const num = parseInt(chunk, 10);
          return num >= 0 && num <= 255;
        });
      }
    },
  },
  macAddress: {
    pattern: "##:##:##:##:##:##",
    transform: (value) =>
      value.replace(REGEX_CACHE.nonAlphaNumeric, "").toUpperCase(),
    validate: (value) => REGEX_CACHE.macAddress.test(value),
  },
  isbn: {
    pattern: "###-#-###-#####-#",
    transform: (value) => value.replace(REGEX_CACHE.nonDigits, ""),
    validate: (value) =>
      REGEX_CACHE.isbn.test(value.replace(REGEX_CACHE.nonDigits, "")),
  },
  ein: {
    pattern: "##-#######",
    transform: (value) => value.replace(REGEX_CACHE.nonDigits, ""),
    validate: (value) =>
      REGEX_CACHE.ein.test(value.replace(REGEX_CACHE.nonDigits, "")),
  },
};

function applyMask(opts: {
  value: string;
  pattern: string;
  currency?: string;
  locale?: string;
  mask?: MaskPatternKey | MaskPattern;
}): string {
  const { value, pattern, currency, locale, mask } = opts;

  const cleanValue = value;

  if (pattern.includes("$") || pattern.includes("€") || mask === "currency") {
    return applyCurrencyMask({
      value: cleanValue,
      currency: currency ?? DEFAULT_CURRENCY,
      locale: locale ?? DEFAULT_LOCALE,
    });
  }

  if (pattern.includes("%")) {
    return applyPercentageMask(cleanValue);
  }

  if (mask === "ipv4") {
    return cleanValue;
  }

  const maskedChars: string[] = [];
  let valueIndex = 0;

  for (let i = 0; i < pattern.length && valueIndex < cleanValue.length; i++) {
    const patternChar = pattern[i];
    const valueChar = cleanValue[valueIndex];

    if (patternChar === "#" && valueChar) {
      maskedChars.push(valueChar);
      valueIndex++;
    } else if (patternChar) {
      maskedChars.push(patternChar);
    }
  }

  return maskedChars.join("");
}

function applyCurrencyMask(opts: {
  value: string;
  currency?: string;
  locale?: string;
}): string {
  const { value, currency = DEFAULT_CURRENCY, locale = DEFAULT_LOCALE } = opts;

  if (!value) return "";

  const {
    currency: currencySymbol,
    decimal: decimalSeparator,
    group: groupSeparator,
  } = getCachedCurrencySymbols({ locale, currency });

  const normalizedValue = value
    .replace(
      new RegExp(
        `\\${groupSeparator.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`,
        "g",
      ),
      "",
    )
    .replace(decimalSeparator, ".");

  const parts = normalizedValue.split(".");
  const integerPart = parts[0] ?? "";
  const fractionalPart = parts[1] ?? "";

  if (!integerPart && !fractionalPart) return "";

  const intValue = integerPart ?? "0";
  const fracValue = fractionalPart.slice(0, 2);

  const num = Number(`${intValue}.${fracValue ?? ""}`);

  if (Number.isNaN(num)) {
    const cleanedDigits = value.replace(/[^\d]/g, "");
    if (!cleanedDigits) return "";
    return `${currencySymbol}${cleanedDigits}`;
  }

  const hasExplicitDecimal =
    value.includes(".") || value.includes(decimalSeparator);

  try {
    const formatter = getCachedFormatter(locale, {
      currency,
      minimumFractionDigits: fracValue ? fracValue.length : 0,
      maximumFractionDigits: 2,
    });
    const result = formatter.format(num);

    if (hasExplicitDecimal && !fracValue) {
      if (result.match(/^[^\d\s]+/)) {
        const finalResult = result.replace(/(\d)$/, `$1${decimalSeparator}`);
        return finalResult;
      } else {
        const finalResult = result.replace(
          /(\d)(\s*)([^\d\s]+)$/,
          `$1${decimalSeparator}$2$3`,
        );
        return finalResult;
      }
    }

    return result;
  } catch {
    const formattedInt = intValue.replace(
      /\B(?=(\d{3})+(?!\d))/g,
      groupSeparator,
    );
    let result = `${currencySymbol}${formattedInt}`;
    if (hasExplicitDecimal) {
      result += `${decimalSeparator}${fracValue}`;
    }

    return result;
  }
}

function applyPercentageMask(value: string): string {
  if (!value) return "";

  const parts = value.split(".");
  let result = parts[0] ?? "0";

  if (value.includes(".")) {
    result += `.${(parts[1] ?? "").substring(0, 2)}`;
  }

  return `${result}%`;
}

function getUnmaskedValue(opts: {
  value: string;
  currency?: string;
  locale?: string;
  transform?: (value: string, opts?: TransformOptions) => string;
}): string {
  const { value, transform, currency, locale } = opts;

  return transform
    ? transform(value, { currency, locale })
    : value.replace(REGEX_CACHE.nonDigits, "");
}

function toUnmaskedIndex(opts: {
  masked: string;
  pattern: string;
  caret: number;
}): number {
  const { masked, pattern, caret } = opts;

  let idx = 0;
  for (let i = 0; i < caret && i < masked.length && i < pattern.length; i++) {
    if (pattern[i] === "#") {
      idx++;
    }
  }

  return idx;
}

function fromUnmaskedIndex(opts: {
  masked: string;
  pattern: string;
  unmaskedIndex: number;
}): number {
  const { masked, pattern, unmaskedIndex } = opts;

  if (unmaskedIndex <= 0) {
    for (let i = 0; i < masked.length && i < pattern.length; i++) {
      if (pattern[i] === "#") {
        return i;
      }
    }
    return 0;
  }

  let seen = 0;
  for (let i = 0; i < masked.length && i < pattern.length; i++) {
    if (pattern[i] === "#") {
      seen++;
      if (seen === unmaskedIndex) {
        return i + 1;
      }
    }
  }

  return masked.length;
}

function getCurrencyCaretPosition(opts: {
  newValue: string;
  mask: MaskPatternKey | MaskPattern | undefined;
  transformOpts: TransformOptions;
  oldCursorPosition?: number;
  oldValue?: string;
  previousUnmasked?: string;
}): number {
  const {
    newValue,
    mask,
    transformOpts,
    oldCursorPosition,
    oldValue,
    previousUnmasked,
  } = opts;

  if (!newValue) return 0;

  const isCurrency = isCurrencyMask({
    mask,
    pattern: typeof mask === "object" ? mask.pattern : undefined,
  });
  const bounds = isCurrency
    ? getCurrencyContentBounds(newValue, transformOpts)
    : { start: 0, end: newValue.length };
  const { decimal: decimalSeparator } = getCachedCurrencySymbols(transformOpts);

  if (
    oldCursorPosition !== undefined &&
    oldValue &&
    previousUnmasked !== undefined
  ) {
    if (oldCursorPosition < oldValue.length) {
      const beforeCursor = oldValue.substring(0, oldCursorPosition);
      const digitsBeforeCursor = beforeCursor.replace(/\D/g, "").length;
      const endsWithDecimal =
        isCurrency && beforeCursor.endsWith(decimalSeparator);

      if (digitsBeforeCursor === 0) {
        if (endsWithDecimal) {
          const decimalIndex = newValue.indexOf(decimalSeparator);
          if (decimalIndex !== -1) return decimalIndex + 1;
        }
        return bounds.start;
      }

      let digitCount = 0;
      for (let i = 0; i < newValue.length; i++) {
        if (/\d/.test(newValue[i] ?? "")) {
          digitCount++;
          if (digitCount === digitsBeforeCursor) {
            if (endsWithDecimal && newValue[i + 1] === decimalSeparator) {
              return i + 2;
            }
            return i + 1;
          }
        }
      }
    }
  }

  if (isCurrency) {
    return bounds.end;
  }

  return newValue.length;
}

function getPatternCaretPosition(opts: {
  newValue: string;
  maskPattern: MaskPattern;
  currentUnmasked: string;
  transformOpts: TransformOptions;
  oldCursorPosition?: number;
  oldValue?: string;
}): number {
  const {
    newValue,
    maskPattern,
    currentUnmasked,
    transformOpts,
    oldCursorPosition,
    oldValue,
  } = opts;

  if (
    oldCursorPosition !== undefined &&
    oldValue &&
    oldCursorPosition < oldValue.length
  ) {
    const oldUnmaskedIndex = getUnmaskedValue({
      value: oldValue.slice(0, oldCursorPosition),
      transform: maskPattern.transform,
      ...transformOpts,
    }).length;
    const targetUnmaskedIndex = Math.min(
      oldUnmaskedIndex,
      currentUnmasked.length,
    );

    return fromUnmaskedIndex({
      masked: newValue,
      pattern: maskPattern.pattern,
      unmaskedIndex: targetUnmaskedIndex,
    });
  }

  return fromUnmaskedIndex({
    masked: newValue,
    pattern: maskPattern.pattern,
    unmaskedIndex: currentUnmasked.length,
  });
}

type InputElement = React.ComponentRef<"input">;

function createSyntheticChangeEvent(
  target: InputElement,
  sourceEvent: React.SyntheticEvent<InputElement>,
): React.ChangeEvent<InputElement> {
  let defaultPrevented = false;
  let propagationStopped = false;

  return {
    nativeEvent: sourceEvent.nativeEvent,
    currentTarget: target,
    target,
    bubbles: true,
    cancelable: false,
    get defaultPrevented() {
      return defaultPrevented;
    },
    eventPhase: sourceEvent.eventPhase,
    isTrusted: sourceEvent.isTrusted,
    preventDefault() {
      defaultPrevented = true;
    },
    isDefaultPrevented() {
      return defaultPrevented;
    },
    stopPropagation() {
      propagationStopped = true;
    },
    isPropagationStopped() {
      return propagationStopped;
    },
    persist() {},
    timeStamp: sourceEvent.timeStamp,
    type: "change",
  };
}

interface MaskInputProps extends React.ComponentProps<"input"> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (maskedValue: string, unmaskedValue: string) => void;
  onValidate?: (isValid: boolean, unmaskedValue: string) => void;
  validationMode?: "onChange" | "onBlur" | "onSubmit" | "onTouched" | "all";
  mask?: MaskPatternKey | MaskPattern;
  maskPlaceholder?: string;
  currency?: string;
  locale?: string;
  asChild?: boolean;
  invalid?: boolean;
  withoutMask?: boolean;
}

function MaskInput({
  value: valueProp,
  defaultValue,
  onValueChange: onValueChangeProp,
  onValidate,
  onBlur: onBlurProp,
  onFocus: onFocusProp,
  onKeyDown: onKeyDownProp,
  onBeforeInput: onBeforeInputProp,
  onChange: onChangeProp,
  onPaste: onPasteProp,
  onCompositionStart: onCompositionStartProp,
  onCompositionEnd: onCompositionEndProp,
  validationMode = "onChange",
  mask,
  maskPlaceholder,
  currency = DEFAULT_CURRENCY,
  locale = DEFAULT_LOCALE,
  placeholder,
  inputMode,
  min,
  max,
  maxLength,
  asChild = false,
  disabled = false,
  invalid = false,
  readOnly = false,
  required = false,
  withoutMask = false,
  className,
  ref,
  ...props
}: MaskInputProps) {
  const [internalValue, setInternalValue] = React.useState(defaultValue ?? "");
  const [focused, setFocused] = React.useState(false);
  const [composing, setComposing] = React.useState(false);
  const [touched, setTouched] = React.useState(false);
  const [trailingSlashUnmasked, setTrailingSlashUnmasked] = React.useState<
    string | null
  >(null);

  const isControlled = valueProp !== undefined;
  const value = isControlled ? valueProp : internalValue;

  const maskPattern = React.useMemo(() => {
    if (typeof mask === "string") {
      return MASK_PATTERNS[mask];
    }
    return mask;
  }, [mask]);

  const transformOpts = React.useMemo(
    () => ({
      currency,
      locale,
    }),
    [currency, locale],
  );

  const placeholderValue = React.useMemo(() => {
    if (withoutMask) return placeholder;

    if (placeholder && maskPlaceholder) {
      return focused ? maskPlaceholder : placeholder;
    }

    if (maskPlaceholder) {
      return focused ? maskPlaceholder : undefined;
    }

    return placeholder;
  }, [placeholder, maskPlaceholder, focused, withoutMask]);

  const unmaskedDisplayValue = React.useMemo(() => {
    if (withoutMask || !maskPattern || !value) return "";
    return getUnmaskedValue({
      value,
      transform: maskPattern.transform,
      ...transformOpts,
    });
  }, [value, maskPattern, withoutMask, transformOpts]);

  if (
    trailingSlashUnmasked !== null &&
    (!isSlashDateMask(mask) || unmaskedDisplayValue !== trailingSlashUnmasked)
  ) {
    setTrailingSlashUnmasked(null);
  }

  const displayValue = React.useMemo(() => {
    if (withoutMask || !maskPattern || !value) return value ?? "";
    const masked = applyMask({
      value: unmaskedDisplayValue,
      pattern: maskPattern.pattern,
      ...transformOpts,
      mask,
    });
    if (
      isSlashDateMask(mask) &&
      isSlashBoundaryLength(unmaskedDisplayValue.length, mask) &&
      (value.endsWith("/") || trailingSlashUnmasked === unmaskedDisplayValue)
    ) {
      return `${masked}/`;
    }
    return masked;
  }, [
    value,
    unmaskedDisplayValue,
    maskPattern,
    withoutMask,
    transformOpts,
    mask,
    trailingSlashUnmasked,
  ]);

  const tokenCount = React.useMemo(() => {
    if (!maskPattern || CURRENCY_PERCENTAGE_SYMBOLS.test(maskPattern.pattern))
      return undefined;
    return maskPattern.pattern.match(REGEX_CACHE.hashPattern)?.length ?? 0;
  }, [maskPattern]);

  const calculatedMaxLength = tokenCount
    ? maskPattern?.pattern.length
    : maxLength;

  const calculatedInputMode = React.useMemo(() => {
    if (inputMode) return inputMode;
    if (!maskPattern) return undefined;

    if (mask === "currency" || mask === "percentage" || mask === "ipv4") {
      return "decimal";
    }

    if (typeof mask === "string" && NUMERIC_MASK_PATTERNS.test(mask)) {
      return "numeric";
    }
    return undefined;
  }, [maskPattern, mask, inputMode]);

  const shouldValidate = React.useCallback(
    (trigger: "change" | "blur") => {
      if (!onValidate || !maskPattern?.validate) return false;

      switch (validationMode) {
        case "onChange":
          return trigger === "change";
        case "onBlur":
          return trigger === "blur";
        case "onSubmit":
          return false;
        case "onTouched":
          return touched ? trigger === "change" : trigger === "blur";
        case "all":
          return true;
        default:
          return trigger === "change";
      }
    },
    [onValidate, maskPattern, validationMode, touched],
  );

  const validationOpts = React.useMemo(
    () => ({
      min: typeof min === "string" ? parseFloat(min) : min,
      max: typeof max === "string" ? parseFloat(max) : max,
    }),
    [min, max],
  );

  const onInputValidate = React.useCallback(
    (unmaskedValue: string) => {
      if (onValidate && maskPattern?.validate) {
        const isValid = maskPattern.validate(unmaskedValue, validationOpts);
        onValidate(isValid, unmaskedValue);
      }
    },
    [onValidate, maskPattern, validationOpts],
  );

  const onValueChange = React.useCallback(
    (event: React.ChangeEvent<InputElement>) => {
      const inputValue = event.target.value;
      let newValue = inputValue;
      let unmaskedValue = inputValue;

      if (composing) {
        if (!isControlled) setInternalValue(inputValue);
        return;
      }

      if (withoutMask || !maskPattern) {
        if (!isControlled) setInternalValue(inputValue);
        if (shouldValidate("change")) onValidate?.(true, inputValue);
        onValueChangeProp?.(inputValue, inputValue);
        return;
      }

      if (maskPattern) {
        let hasTrailingSlash = false;
        let caretSourceValue = inputValue;

        if (isSlashDateMask(mask)) {
          const nativeEvent = event.nativeEvent;
          const insertedText =
            "data" in nativeEvent && typeof nativeEvent.data === "string"
              ? nativeEvent.data
              : undefined;
          const isSlashInserted =
            Boolean(insertedText?.includes("/")) ||
            countSlashes(inputValue) > countSlashes(displayValue);
          const cursorPosition =
            event.currentTarget instanceof HTMLInputElement
              ? (event.currentTarget.selectionStart ?? inputValue.length)
              : inputValue.length;
          const isAtEnd = cursorPosition === inputValue.length;
          const normalized = normalizeSlashDateInput({
            value: inputValue,
            mask,
            padSingleDigit: isSlashInserted && isAtEnd,
          });
          unmaskedValue = normalized.unmasked;
          hasTrailingSlash = normalized.hasTrailingSlash;
        } else if (maskPattern === MASK_PATTERNS.currency && displayValue) {
          const { currency: currencySymbol, decimal: decimalSeparator } =
            getCachedCurrencySymbols(transformOpts);
          const altDecimal = getAltDecimalSeparator(decimalSeparator);
          const cursorPosition =
            event.currentTarget instanceof HTMLInputElement
              ? (event.currentTarget.selectionStart ?? inputValue.length)
              : inputValue.length;

          if (
            altDecimal &&
            !stripCurrencySymbol(inputValue, currencySymbol).includes(
              decimalSeparator,
            ) &&
            cursorPosition > 0 &&
            inputValue[cursorPosition - 1] === altDecimal
          ) {
            const nativeEvent = event.nativeEvent;
            const insertedText =
              "data" in nativeEvent && typeof nativeEvent.data === "string"
                ? nativeEvent.data
                : undefined;
            const isAltDecimalInserted =
              insertedText === altDecimal ||
              countChar(inputValue, altDecimal) >
                countChar(displayValue, altDecimal);

            if (isAltDecimalInserted) {
              const afterAltDigits = inputValue
                .slice(cursorPosition)
                .replace(REGEX_CACHE.nonDigits, "");
              if (afterAltDigits.length <= 2) {
                caretSourceValue =
                  inputValue.slice(0, cursorPosition - 1) +
                  decimalSeparator +
                  inputValue.slice(cursorPosition);
              }
            }
          }

          unmaskedValue = unmaskCurrencyValue(
            caretSourceValue,
            transformOpts,
            false,
          );
        } else {
          unmaskedValue = getUnmaskedValue({
            value: inputValue,
            transform: maskPattern.transform,
            ...transformOpts,
          });
        }

        const masked = applyMask({
          value: unmaskedValue,
          pattern: maskPattern.pattern,
          ...transformOpts,
          mask,
        });
        newValue = hasTrailingSlash ? `${masked}/` : masked;

        if (newValue !== inputValue) {
          const inputElement = event.currentTarget;
          if (!(inputElement instanceof HTMLInputElement)) return;

          const oldCursorPosition = inputElement.selectionStart ?? 0;

          inputElement.value = newValue;

          const currentUnmasked = getUnmaskedValue({
            value: newValue,
            transform: maskPattern.transform,
            ...transformOpts,
          });

          let newCursorPosition: number;

          if (CURRENCY_PERCENTAGE_SYMBOLS.test(maskPattern.pattern)) {
            const previousUnmasked = getUnmaskedValue({
              value,
              transform: maskPattern.transform,
              ...transformOpts,
            });
            newCursorPosition = getCurrencyCaretPosition({
              newValue,
              mask,
              transformOpts,
              oldCursorPosition,
              oldValue: caretSourceValue,
              previousUnmasked,
            });
          } else {
            newCursorPosition = getPatternCaretPosition({
              newValue,
              maskPattern,
              currentUnmasked,
              transformOpts,
              oldCursorPosition,
              oldValue: inputValue,
            });

            if (hasTrailingSlash && oldCursorPosition >= inputValue.length) {
              newCursorPosition = newValue.length;
            }
          }

          if (isCurrencyMask({ mask, pattern: maskPattern.pattern })) {
            const { start, end } = getCurrencyContentBounds(
              newValue,
              transformOpts,
            );
            newCursorPosition = Math.max(
              start,
              Math.min(end, newCursorPosition),
            );
          } else if (maskPattern.pattern.includes("%")) {
            newCursorPosition = Math.max(
              0,
              Math.min(newValue.length - 1, newCursorPosition),
            );
          }

          newCursorPosition = Math.min(newCursorPosition, newValue.length);

          inputElement.setSelectionRange(newCursorPosition, newCursorPosition);
        }

        setTrailingSlashUnmasked(hasTrailingSlash ? unmaskedValue : null);
      }

      if (!isControlled) {
        setInternalValue(newValue);
      }

      if (shouldValidate("change")) {
        onInputValidate(unmaskedValue);
      }

      onValueChangeProp?.(newValue, unmaskedValue);
    },
    [
      maskPattern,
      isControlled,
      onValueChangeProp,
      onValidate,
      onInputValidate,
      composing,
      shouldValidate,
      withoutMask,
      transformOpts,
      mask,
      value,
      displayValue,
    ],
  );

  const onSyntheticChange = React.useCallback(
    (target: InputElement, sourceEvent: React.SyntheticEvent<InputElement>) => {
      if (!onChangeProp) return;
      onChangeProp(createSyntheticChangeEvent(target, sourceEvent));
    },
    [onChangeProp],
  );

  const onChange = React.useCallback(
    (event: React.ChangeEvent<InputElement>) => {
      onValueChange(event);
      onChangeProp?.(event);
    },
    [onValueChange, onChangeProp],
  );

  const onFocus = React.useCallback(
    (event: React.FocusEvent<InputElement>) => {
      onFocusProp?.(event);
      if (event.defaultPrevented) return;

      setFocused(true);
    },
    [onFocusProp],
  );

  const onBlur = React.useCallback(
    (event: React.FocusEvent<InputElement>) => {
      onBlurProp?.(event);
      if (event.defaultPrevented) return;

      setFocused(false);

      if (!touched) {
        setTouched(true);
      }

      if (shouldValidate("blur")) {
        const currentValue = event.target.value;
        const unmaskedValue = maskPattern
          ? getUnmaskedValue({
              value: currentValue,
              transform: maskPattern.transform,
              ...transformOpts,
            })
          : currentValue;
        onInputValidate(unmaskedValue);
      }
    },
    [
      onBlurProp,
      touched,
      shouldValidate,
      onInputValidate,
      maskPattern,
      transformOpts,
    ],
  );

  const onCompositionStart = React.useCallback(
    (event: React.CompositionEvent<InputElement>) => {
      onCompositionStartProp?.(event);
      if (event.defaultPrevented) return;

      setComposing(true);
    },
    [onCompositionStartProp],
  );

  const onCompositionEnd = React.useCallback(
    (event: React.CompositionEvent<InputElement>) => {
      onCompositionEndProp?.(event);
      if (event.defaultPrevented) return;

      setComposing(false);

      const inputElement = event.currentTarget;
      if (!(inputElement instanceof HTMLInputElement)) return;
      const inputValue = inputElement.value;

      if (!maskPattern || withoutMask) {
        if (!isControlled) setInternalValue(inputValue);
        if (shouldValidate("change")) onValidate?.(true, inputValue);
        onValueChangeProp?.(inputValue, inputValue);
        return;
      }

      let unmasked: string;
      let hasTrailingSlash = false;

      if (isSlashDateMask(mask)) {
        const isAtEnd =
          (inputElement.selectionStart ?? inputValue.length) ===
          inputValue.length;
        const normalized = normalizeSlashDateInput({
          value: inputValue,
          mask,
          padSingleDigit: isAtEnd && event.data.includes("/"),
        });
        unmasked = normalized.unmasked;
        hasTrailingSlash = normalized.hasTrailingSlash;
      } else {
        unmasked = getUnmaskedValue({
          value: inputValue,
          transform: maskPattern.transform,
          ...transformOpts,
        });
      }

      const maskedValue = applyMask({
        value: unmasked,
        pattern: maskPattern.pattern,
        ...transformOpts,
        mask,
      });
      const masked = hasTrailingSlash ? `${maskedValue}/` : maskedValue;

      if (masked !== inputValue) {
        inputElement.value = masked;
      }

      setTrailingSlashUnmasked(hasTrailingSlash ? unmasked : null);
      if (!isControlled) setInternalValue(masked);
      if (shouldValidate("change")) onInputValidate(unmasked);
      onValueChangeProp?.(masked, unmasked);
      onSyntheticChange(inputElement, event);
    },
    [
      onCompositionEndProp,
      maskPattern,
      withoutMask,
      isControlled,
      shouldValidate,
      onValidate,
      onValueChangeProp,
      onSyntheticChange,
      transformOpts,
      mask,
      onInputValidate,
    ],
  );

  const onPaste = React.useCallback(
    (event: React.ClipboardEvent<InputElement>) => {
      onPasteProp?.(event);
      if (event.defaultPrevented) return;

      if (withoutMask || !maskPattern) return;

      if (mask === "ipv4") return;

      if (readOnly || disabled) return;

      const target = event.target as InputElement;
      if (!(target instanceof HTMLInputElement)) return;

      const pastedData = event.clipboardData.getData("text");
      if (!pastedData) return;

      event.preventDefault();

      const currentValue = target.value;
      const selectionStart = target.selectionStart ?? 0;
      const selectionEnd = target.selectionEnd ?? 0;

      const beforeSelection = currentValue.slice(0, selectionStart);
      const afterSelection = currentValue.slice(selectionEnd);
      const newInputValue = beforeSelection + pastedData + afterSelection;

      let unmasked: string;
      let hasTrailingSlash = false;

      if (isSlashDateMask(mask)) {
        const normalized = normalizeSlashDateInput({
          value: newInputValue,
          mask,
          padSingleDigit: afterSelection === "" && pastedData.includes("/"),
        });
        unmasked = normalized.unmasked;
        hasTrailingSlash = normalized.hasTrailingSlash;
      } else if (maskPattern === MASK_PATTERNS.currency) {
        const currencyInput = normalizeCurrencyPaste({
          pastedData,
          beforeSelection,
          afterSelection,
          transformOpts,
        });
        unmasked = unmaskCurrencyValue(currencyInput, transformOpts, false);
      } else {
        unmasked = getUnmaskedValue({
          value: newInputValue,
          transform: maskPattern.transform,
          ...transformOpts,
        });
      }

      const masked = applyMask({
        value: unmasked,
        pattern: maskPattern.pattern,
        ...transformOpts,
        mask,
      });
      const newMaskedValue = hasTrailingSlash ? `${masked}/` : masked;

      target.value = newMaskedValue;

      if (isCurrencyMask({ mask, pattern: maskPattern.pattern })) {
        const currencyAtEnd = isCurrencyAtEnd(transformOpts);
        const trailingIndex = currencyAtEnd
          ? newMaskedValue.search(/\s*[^\d\s]+$/)
          : -1;
        const caret =
          trailingIndex >= 0 ? trailingIndex : newMaskedValue.length;
        target.setSelectionRange(caret, caret);
      } else if (maskPattern.pattern.includes("%")) {
        const caret = Math.max(0, newMaskedValue.length - 1);
        target.setSelectionRange(caret, caret);
      } else {
        let newCursorPosition = newMaskedValue.length;
        if (!hasTrailingSlash) {
          try {
            const unmaskedCount = unmasked.length;
            let position = 0;
            let count = 0;

            for (
              let i = 0;
              i < maskPattern.pattern.length && i < newMaskedValue.length;
              i++
            ) {
              if (maskPattern.pattern[i] === "#") {
                count++;
                if (count <= unmaskedCount) {
                  position = i + 1;
                }
              }
            }
            newCursorPosition = position;
          } catch {
            // fallback to end.
          }
        }

        target.setSelectionRange(newCursorPosition, newCursorPosition);
      }

      setTrailingSlashUnmasked(hasTrailingSlash ? unmasked : null);
      if (!isControlled) setInternalValue(newMaskedValue);
      if (shouldValidate("change")) onInputValidate(unmasked);
      onValueChangeProp?.(newMaskedValue, unmasked);
      onSyntheticChange(target, event);
    },
    [
      onPasteProp,
      withoutMask,
      maskPattern,
      mask,
      readOnly,
      disabled,
      transformOpts,
      isControlled,
      shouldValidate,
      onInputValidate,
      onValueChangeProp,
      onSyntheticChange,
    ],
  );

  const onOverwrite = React.useCallback(
    (
      target: HTMLInputElement,
      char: string,
      sourceEvent: React.SyntheticEvent<InputElement>,
    ) => {
      if (withoutMask || !maskPattern || !tokenCount || mask === "ipv4") {
        return false;
      }
      if (readOnly || disabled || composing || char.length !== 1) return false;

      const caret = target.selectionStart ?? 0;
      if (caret !== target.selectionEnd) return false;

      const currentUnmasked = getUnmaskedValue({
        value: target.value,
        transform: maskPattern.transform,
        ...transformOpts,
      });
      const unmaskedIndex = toUnmaskedIndex({
        masked: target.value,
        pattern: maskPattern.pattern,
        caret,
      });
      if (currentUnmasked.length < tokenCount || unmaskedIndex >= tokenCount) {
        return false;
      }

      const nextUnmasked = getUnmaskedValue({
        value:
          currentUnmasked.slice(0, unmaskedIndex) +
          char +
          currentUnmasked.slice(unmaskedIndex + 1),
        transform: maskPattern.transform,
        ...transformOpts,
      });
      if (nextUnmasked.length < tokenCount) return false;

      const nextMasked = applyMask({
        value: nextUnmasked,
        pattern: maskPattern.pattern,
        ...transformOpts,
        mask,
      });
      const nextCaret = fromUnmaskedIndex({
        masked: nextMasked,
        pattern: maskPattern.pattern,
        unmaskedIndex: unmaskedIndex + 1,
      });

      target.value = nextMasked;
      target.setSelectionRange(nextCaret, nextCaret);

      if (!isControlled) setInternalValue(nextMasked);
      if (shouldValidate("change")) onInputValidate(nextUnmasked);
      onValueChangeProp?.(nextMasked, nextUnmasked);
      onSyntheticChange(target, sourceEvent);
      return true;
    },
    [
      withoutMask,
      maskPattern,
      tokenCount,
      mask,
      readOnly,
      disabled,
      composing,
      transformOpts,
      isControlled,
      shouldValidate,
      onInputValidate,
      onValueChangeProp,
      onSyntheticChange,
    ],
  );

  const onBeforeInput = React.useCallback(
    (event: React.InputEvent<InputElement>) => {
      onBeforeInputProp?.(event);
      if (event.defaultPrevented) return;

      if (onOverwrite(event.currentTarget, event.data, event)) {
        event.preventDefault();
      }
    },
    [onBeforeInputProp, onOverwrite],
  );

  const onKeyDown = React.useCallback(
    (event: React.KeyboardEvent<InputElement>) => {
      onKeyDownProp?.(event);
      if (event.defaultPrevented) return;

      if (withoutMask || !maskPattern) return;

      if (mask === "ipv4") return;

      if (
        event.key.length === 1 &&
        !(event.ctrlKey || event.metaKey || event.altKey)
      ) {
        if (onOverwrite(event.currentTarget, event.key, event)) {
          event.preventDefault();
        }
        return;
      }

      if (event.key === "Backspace") {
        const target = event.target as InputElement;
        if (!(target instanceof HTMLInputElement)) return;
        const cursorPosition = target.selectionStart ?? 0;
        const selectionEnd = target.selectionEnd ?? 0;
        const currentValue = target.value;

        if (isCurrencyMask({ mask, pattern: maskPattern.pattern })) {
          if (
            readOnly ||
            disabled ||
            composing ||
            event.ctrlKey ||
            event.metaKey ||
            event.altKey ||
            cursorPosition !== selectionEnd ||
            !currentValue
          ) {
            return;
          }

          const { group: groupSeparator } =
            getCachedCurrencySymbols(transformOpts);
          const { start: contentStart, end: contentEnd } =
            getCurrencyContentBounds(currentValue, transformOpts);

          let nextPos =
            cursorPosition > contentEnd ? contentEnd : cursorPosition;
          while (
            nextPos > contentStart &&
            currentValue[nextPos - 1] === groupSeparator
          ) {
            nextPos--;
          }

          if (nextPos <= contentStart) {
            event.preventDefault();
            return;
          }

          if (nextPos !== cursorPosition) {
            target.setSelectionRange(nextPos, nextPos);
          }
          return;
        }

        if (mask === "percentage" || maskPattern.pattern.includes("%")) {
          if (
            readOnly ||
            disabled ||
            composing ||
            event.ctrlKey ||
            event.metaKey ||
            event.altKey ||
            cursorPosition !== selectionEnd ||
            !currentValue
          ) {
            return;
          }

          const percentIndex = currentValue.indexOf("%");
          if (percentIndex !== -1 && cursorPosition > percentIndex) {
            if (percentIndex === 0) {
              event.preventDefault();
              return;
            }
            target.setSelectionRange(percentIndex, percentIndex);
          }
          return;
        }

        if (
          readOnly ||
          disabled ||
          composing ||
          event.ctrlKey ||
          event.metaKey ||
          event.altKey
        ) {
          return;
        }

        if (cursorPosition !== selectionEnd) {
          return;
        }

        if (cursorPosition > 0) {
          const charBeforeCursor = currentValue[cursorPosition - 1];

          if (charBeforeCursor) {
            event.preventDefault();

            if (
              isSlashDateMask(mask) &&
              charBeforeCursor === "/" &&
              cursorPosition === currentValue.length
            ) {
              const nextMasked = currentValue.slice(0, -1);
              const currentUnmasked = getUnmaskedValue({
                value: nextMasked,
                transform: maskPattern.transform,
                ...transformOpts,
              });
              target.value = nextMasked;
              target.setSelectionRange(cursorPosition - 1, cursorPosition - 1);

              setTrailingSlashUnmasked(null);
              if (!isControlled) setInternalValue(nextMasked);
              onValueChangeProp?.(nextMasked, currentUnmasked);
              onSyntheticChange(target, event);
              return;
            }

            const unmaskedIndex = toUnmaskedIndex({
              masked: currentValue,
              pattern: maskPattern.pattern,
              caret: cursorPosition,
            });

            if (unmaskedIndex > 0) {
              const currentUnmasked = getUnmaskedValue({
                value: currentValue,
                transform: maskPattern.transform,
                ...transformOpts,
              });
              const nextUnmasked =
                currentUnmasked.slice(0, unmaskedIndex - 1) +
                currentUnmasked.slice(unmaskedIndex);
              const nextMasked = applyMask({
                value: nextUnmasked,
                pattern: maskPattern.pattern,
                ...transformOpts,
                mask,
              });

              target.value = nextMasked;
              const nextCaret = fromUnmaskedIndex({
                masked: nextMasked,
                pattern: maskPattern.pattern,
                unmaskedIndex: unmaskedIndex - 1,
              });

              target.setSelectionRange(nextCaret, nextCaret);

              setTrailingSlashUnmasked(null);
              if (!isControlled) setInternalValue(nextMasked);
              onValueChangeProp?.(nextMasked, nextUnmasked);
              onSyntheticChange(target, event);
            }
            return;
          }
        }
      }

      if (event.key === "Delete") {
        const target = event.target as InputElement;
        if (!(target instanceof HTMLInputElement)) return;
        const cursorPosition = target.selectionStart ?? 0;
        const selectionEnd = target.selectionEnd ?? 0;
        const currentValue = target.value;

        if (isCurrencyMask({ mask, pattern: maskPattern.pattern })) {
          if (
            readOnly ||
            disabled ||
            composing ||
            event.ctrlKey ||
            event.metaKey ||
            event.altKey ||
            cursorPosition !== selectionEnd ||
            !currentValue
          ) {
            return;
          }

          const { group: groupSeparator } =
            getCachedCurrencySymbols(transformOpts);
          const { start: contentStart, end: contentEnd } =
            getCurrencyContentBounds(currentValue, transformOpts);

          let nextPos =
            cursorPosition < contentStart ? contentStart : cursorPosition;
          while (
            nextPos < contentEnd &&
            currentValue[nextPos] === groupSeparator
          ) {
            nextPos++;
          }

          if (nextPos >= contentEnd) {
            event.preventDefault();
            return;
          }

          if (nextPos !== cursorPosition) {
            target.setSelectionRange(nextPos, nextPos);
          }
          return;
        }

        if (mask === "percentage" || maskPattern.pattern.includes("%")) {
          if (
            readOnly ||
            disabled ||
            composing ||
            event.ctrlKey ||
            event.metaKey ||
            event.altKey ||
            cursorPosition !== selectionEnd ||
            !currentValue
          ) {
            return;
          }

          const percentIndex = currentValue.indexOf("%");
          if (percentIndex !== -1 && cursorPosition >= percentIndex) {
            event.preventDefault();
          }
          return;
        }

        if (
          readOnly ||
          disabled ||
          composing ||
          event.ctrlKey ||
          event.metaKey ||
          event.altKey
        ) {
          return;
        }

        if (cursorPosition !== selectionEnd) {
          return;
        }

        if (cursorPosition < currentValue.length) {
          const charAtCursor = currentValue[cursorPosition];

          if (charAtCursor) {
            event.preventDefault();

            const unmaskedIndex = toUnmaskedIndex({
              masked: currentValue,
              pattern: maskPattern.pattern,
              caret: cursorPosition,
            });

            const currentUnmasked = getUnmaskedValue({
              value: currentValue,
              transform: maskPattern.transform,
              ...transformOpts,
            });

            if (unmaskedIndex < currentUnmasked.length) {
              const nextUnmasked =
                currentUnmasked.slice(0, unmaskedIndex) +
                currentUnmasked.slice(unmaskedIndex + 1);
              const nextMasked = applyMask({
                value: nextUnmasked,
                pattern: maskPattern.pattern,
                ...transformOpts,
                mask,
              });

              target.value = nextMasked;
              const nextCaret = fromUnmaskedIndex({
                masked: nextMasked,
                pattern: maskPattern.pattern,
                unmaskedIndex: unmaskedIndex,
              });

              target.setSelectionRange(nextCaret, nextCaret);

              setTrailingSlashUnmasked(null);
              if (!isControlled) setInternalValue(nextMasked);
              onValueChangeProp?.(nextMasked, nextUnmasked);
              onSyntheticChange(target, event);
            } else if (
              isSlashDateMask(mask) &&
              charAtCursor === "/" &&
              cursorPosition === currentValue.length - 1
            ) {
              const nextMasked = currentValue.slice(0, -1);
              target.value = nextMasked;
              target.setSelectionRange(cursorPosition, cursorPosition);

              setTrailingSlashUnmasked(null);
              if (!isControlled) setInternalValue(nextMasked);
              onValueChangeProp?.(nextMasked, currentUnmasked);
              onSyntheticChange(target, event);
            }
            return;
          }
        }
      }
    },
    [
      maskPattern,
      isControlled,
      onKeyDownProp,
      onOverwrite,
      onValueChangeProp,
      onSyntheticChange,
      transformOpts,
      mask,
      withoutMask,
      readOnly,
      disabled,
      composing,
    ],
  );

  const InputPrimitive = asChild ? SlotPrimitive.Slot : "input";

  return (
    <InputPrimitive
      aria-invalid={invalid}
      data-disabled={disabled ? "" : undefined}
      data-invalid={invalid ? "" : undefined}
      data-readonly={readOnly ? "" : undefined}
      data-required={required ? "" : undefined}
      data-slot="mask-input"
      {...props}
      className={cn("cn-mask-input", className)}
      placeholder={placeholderValue}
      ref={ref}
      value={displayValue}
      disabled={disabled}
      maxLength={calculatedMaxLength}
      readOnly={readOnly}
      required={required}
      inputMode={calculatedInputMode}
      min={min}
      max={max}
      onFocus={onFocus}
      onBlur={onBlur}
      onKeyDown={onKeyDown}
      onBeforeInput={onBeforeInput}
      onPaste={onPaste}
      onChange={onChange}
      onCompositionStart={onCompositionStart}
      onCompositionEnd={onCompositionEnd}
    />
  );
}

export {
  applyCurrencyMask,
  applyMask,
  applyPercentageMask,
  fromUnmaskedIndex,
  getUnmaskedValue,
  MASK_PATTERNS,
  MaskInput,
  type MaskInputProps,
  type MaskPattern,
  toUnmaskedIndex,
};
