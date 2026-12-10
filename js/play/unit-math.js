export const mmToFeet = mm => mm / 304.8;
export const feetToMm = feet => feet * 304.8;
// Keep every 1/32-inch step representable as a safe integer.
const MAX_MM = (Number.MAX_SAFE_INTEGER - 1) / 32 * 25.4;
export const isSupportedLength = mm => Number.isFinite(mm) && Math.abs(mm) <= MAX_MM;

const DECIMAL = "(?:\\d+(?:\\.\\d+)?|\\.\\d+)";
const INCHES = new RegExp(`^(?:(${DECIMAL})\\s+)?(\\d+)\\s*/\\s*(\\d+)$|^(${DECIMAL})$`);
const FEET = new RegExp(`^(${DECIMAL})\\s*(?:'|ft)\\s*(.*)$`);

export function parseFeetInches(input) {
  let text = input.trim().toLowerCase().replace(/[′’]/g, "'").replace(/[″”]/g, '"').replace(/−/g, "-");
  const sign = text.startsWith("-") ? -1 : 1;
  text = text.replace(/^[+-]\s*/, "");
  const feet = FEET.exec(text);
  let mm = feet ? feetToMm(Number(feet[1])) : 0;
  if (!feet || feet[2]) {
    const remainder = feet ? feet[2].replace(/^-\s*/, "") : text;
    const inches = /^(.*?)\s*(?:"|in)$/.exec(remainder);
    const value = inches && INCHES.exec(inches[1].trim());
    if (!value) return null;
    if (value[4]) mm += 25.4 * Number(value[4]);
    else {
      const divisor = Number(value[3]);
      if (!Number.isFinite(divisor) || divisor === 0) return null;
      mm += 25.4 * (Number(value[1] ?? 0) + Number(value[2]) / divisor);
    }
  }
  return isSupportedLength(mm) ? sign * mm || 0 : null;
}

export function formatFeetInches(mm, denominator = 16) {
  if (!isSupportedLength(mm)) return "";
  const inches = Math.abs(mm) / 25.4;
  const scaled = inches * denominator;
  // Keep exact half steps from rounding down due to conversion noise.
  const ticks = Math.round(scaled + Math.min(1e-9, scaled * Number.EPSILON));
  if (!Number.isSafeInteger(ticks) || denominator < 1) return "";
  const feet = Math.floor(ticks / (denominator * 12));
  const wholeInches = Math.floor(ticks / denominator) % 12;
  let numerator = ticks % denominator;
  let divisor = denominator;
  while (numerator && numerator % 2 === 0 && divisor % 2 === 0) {
    numerator /= 2;
    divisor /= 2;
  }
  return `${mm < 0 && ticks ? "-" : ""}${feet}'-${wholeInches}${numerator ? ` ${numerator}/${divisor}` : ""}"`;
}
