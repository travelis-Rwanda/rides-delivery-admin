import type { PackageSize } from './types';

// Placeholder rates, the same ones the mobile app uses. The real values should
// come from the backend's pricing configuration.
export const SERVICE_FEE_RATE = 0.1;
export const MIN_SERVICE_FEE = 300;
export const TAX_RATE = 0.18; // charged on the fees only, never on the fare
export const PACKAGING_FEES: Record<PackageSize, number> = {
  Small: 500,
  Medium: 1000,
  Large: 2000,
};

export type Breakdown = {
  driverFare: number;
  serviceFee: number;
  tax: number;
  negotiated: number; // the price agreed with the driver
  packagingFee: number;
  packagingTax: number;
  total: number; // everything the customer pays
};

// Splits a driver's fare into what the customer pays. Packaging is paid on top
// of the agreed price and is never part of the driver's earnings.
export function breakdownForFare(
  driverFare: number,
  packagingSize?: PackageSize,
): Breakdown {
  if (!Number.isSafeInteger(driverFare) || driverFare <= 0)
    throw new Error('A fare must be a whole number of francs above zero.');
  const serviceFee = Math.max(
    MIN_SERVICE_FEE,
    Math.round(driverFare * SERVICE_FEE_RATE),
  );
  const tax = Math.round(serviceFee * TAX_RATE);
  const negotiated = driverFare + serviceFee + tax;
  const packagingFee = packagingSize ? PACKAGING_FEES[packagingSize] : 0;
  const packagingTax = Math.round(packagingFee * TAX_RATE);
  return {
    driverFare,
    serviceFee,
    tax,
    negotiated,
    packagingFee,
    packagingTax,
    total: negotiated + packagingFee + packagingTax,
  };
}

export const formatRwf = (amount: number) =>
  `RWF ${amount.toLocaleString('en-US')}`;
