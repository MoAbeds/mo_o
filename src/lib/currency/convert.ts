import Dinero from "dinero.js";

/**
 * Configure global defaults for Dinero if needed
 */
Dinero.globalLocale = "en-US";

/**
 * Helper to safely create a Dinero object from minor units (e.g. cents)
 */
export function createMoney(amountMinor: number, currencyCode: string = "USD") {
  return Dinero({
    amount: Math.round(amountMinor),
    currency: currencyCode as Dinero.Currency,
  });
}

/**
 * Helper to format a Dinero object or raw number dynamically into a localized string
 */
export function formatMoney(
  amountMinor: number,
  currencyCode: string = "USD",
  locale: string = "en-US",
): string {
  return Dinero({
    amount: Math.round(amountMinor),
    currency: currencyCode as Dinero.Currency,
  })
    .setLocale(locale)
    .toFormat("$0,0.00"); // Dinero v1 formatting handles correct symbols
}

/**
 * Perform a dynamic currency conversion manually based on fetched DB exchange rates.
 */
export function convertRatesHelper(
  amountMinor: number,
  sourceCurrency: string,
  targetCurrency: string,
  exchangeRate: number,
): number {
  if (sourceCurrency === targetCurrency) return amountMinor;
  return Math.round(amountMinor * exchangeRate);
}
