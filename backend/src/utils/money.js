/**
 * Converts a monetary amount in rupees (e.g., 499.5) to integer paise (49950).
 * Uses Math.round to prevent IEEE-754 floating-point representation drift.
 */
function rupeesToPaise(rupees) {
  if (!Number.isFinite(rupees) || rupees < 0) {
    throw new Error('Monetary value must be a non-negative finite number.');
  }
  return Math.round(rupees * 100);
}

/**
 * Converts integer paise (e.g., 49950) to rupees (499.5).
 */
function paiseToRupees(paise) {
  return Number((paise / 100).toFixed(2));
}

module.exports = { rupeesToPaise, paiseToRupees };
