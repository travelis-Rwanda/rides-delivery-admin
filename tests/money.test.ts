import assert from 'node:assert/strict';
import { test } from 'node:test';

import { PACKAGING_FEES, breakdownForFare, formatRwf } from '../src/lib/money';

test('a fare is split into fee, tax and the price the customer agrees to', () => {
  const b = breakdownForFare(3000);
  assert.deepEqual(b, {
    driverFare: 3000,
    serviceFee: 300,
    tax: 54,
    negotiated: 3354,
    packagingFee: 0,
    packagingTax: 0,
    total: 3354,
  });
});

test('the service fee is never below the minimum', () => {
  assert.equal(breakdownForFare(1000).serviceFee, 300);
  assert.equal(breakdownForFare(10000).serviceFee, 1000);
});

test('tax is charged on the fees only, not on the driver fare', () => {
  const b = breakdownForFare(20000);
  assert.equal(b.tax, Math.round(b.serviceFee * 0.18));
});

test('packaging is paid on top and never touches the driver fare', () => {
  const plain = breakdownForFare(3000);
  const packed = breakdownForFare(3000, 'Small');
  assert.equal(packed.driverFare, plain.driverFare);
  assert.equal(packed.negotiated, plain.negotiated);
  assert.equal(packed.packagingFee, 500);
  assert.equal(packed.packagingTax, 90);
  assert.equal(packed.total, 3354 + 500 + 90);
  assert.equal(PACKAGING_FEES.Large, 2000);
});

test('the parts always add up to the total', () => {
  for (const fare of [800, 1999, 2500, 4999, 12345, 22000])
    for (const size of [undefined, 'Small', 'Medium', 'Large'] as const) {
      const b = breakdownForFare(fare, size);
      assert.equal(
        b.driverFare + b.serviceFee + b.tax + b.packagingFee + b.packagingTax,
        b.total,
        `${fare} ${size}`,
      );
    }
});

test('a fare must be a whole number above zero', () => {
  for (const bad of [0, -5, 12.5, Number.NaN, Infinity])
    assert.throws(() => breakdownForFare(bad), String(bad));
});

test('amounts are shown with thousands separators', () => {
  assert.equal(formatRwf(3354), 'RWF 3,354');
  assert.equal(formatRwf(1234567), 'RWF 1,234,567');
  assert.equal(formatRwf(0), 'RWF 0');
});
