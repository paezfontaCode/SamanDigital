// server/utils/money.js — Decimal operations
import Decimal from 'decimal.js';

Decimal.set({ precision: 20, rounding: Decimal.ROUND_HALF_UP });

export function toDecimal(v) { return new Decimal(v || 0); }
export function round2(v) { return Number(toDecimal(v).toDecimalPlaces(2).toString()); }
export function sum(a, b) { return toDecimal(a).plus(b); }
export function sub(a, b) { return toDecimal(a).minus(b); }
export function mul(a, b) { return toDecimal(a).times(b); }
export function div(a, b) { return toDecimal(a).dividedBy(b); }
export function usdToBs(usd, tasa) { return round2(mul(usd, tasa)); }
export function bsToUsd(bs, tasa) { return round2(div(bs, tasa)); }
