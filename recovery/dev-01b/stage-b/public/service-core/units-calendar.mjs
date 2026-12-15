/** Canonical counts are decimal integer strings. Arithmetic on counters uses BigInt. */
const MS_PER_DAY = 86_400_000;
const KM_SCALE = 1_000_000n;
const KM_PER_MILE = 1_609_344n;
const MAX_ODOMETER_KM = 1_000_000_000_000n;
const MAX_CUSTOM_KM = 100_000n;
const HOUR_SCALE = 10n;
const TIME_ZONE_FORMATTERS = new Map();

function utcDay(year, month, day) {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date.getTime() / MS_PER_DAY;
}

const FIRST_DAY = utcDay(1, 1, 1);
const LAST_DAY = utcDay(9999, 12, 31);
const UNITS = Object.freeze({
  h: {scale: HOUR_SCALE, max: MAX_ODOMETER_KM * HOUR_SCALE},
  km: {scale: KM_SCALE, max: MAX_ODOMETER_KM * KM_SCALE},
  d: {scale: 1n, max: BigInt(LAST_DAY - FIRST_DAY)},
  month: {scale: 1n, max: 119_987n}
});

export function isUnit(unit) {
  return typeof unit === 'string' && Object.hasOwn(UNITS, unit);
}

export function readTicks(value, unit) {
  if (!isUnit(unit) || typeof value !== 'string' || value.length > 19 ||
      !/^(?:0|[1-9][0-9]*)$/.test(value)) return null;
  const ticks = BigInt(value);
  return ticks <= UNITS[unit].max ? ticks : null;
}

function readDecimal(value) {
  if (typeof value !== 'string' || value.length > 64 || !/^\d+(?:\.\d+)?$/.test(value)) return null;
  const [whole, fraction = ''] = value.split('.');
  return [BigInt(whole + fraction), 10n ** BigInt(fraction.length)];
}

function roundRatio(numerator, denominator) {
  return (numerator * 2n + denominator) / (denominator * 2n);
}

function decimalText(ticks, digits) {
  if (digits === 0) return ticks.toString();
  const padded = ticks.toString().padStart(digits + 1, '0');
  const whole = padded.slice(0, -digits);
  const fraction = padded.slice(-digits).replace(/0+$/, '');
  return fraction ? whole + '.' + fraction : whole;
}

/** From a locale-neutral decimal. Returns null for invalid or out-of-range input. */
export function toTicks(value, unit) {
  if (!isUnit(unit)) return null;
  const decimal = readDecimal(value);
  if (!decimal) return null;
  const [numerator, denominator] = decimal;
  const scaled = numerator * UNITS[unit].scale;
  if (scaled > UNITS[unit].max * denominator) return null;
  if ((unit === 'd' || unit === 'month') && scaled % denominator !== 0n) return null;
  return roundRatio(scaled, denominator).toString();
}

/** Converts once at the input boundary. A blank or exact zero disables the condition. */
export function optionalDistanceTicks(value, unit = 'km') {
  if (!['km', 'mi'].includes(unit)) throw new RangeError('invalidDistanceUnit');
  if (typeof value !== 'string') throw new RangeError('invalidDistance');
  if (value.trim() === '') return null;
  const decimal = readDecimal(value);
  if (!decimal) throw new RangeError('invalidDistance');
  const [numerator, denominator] = decimal;
  if (numerator === 0n) return null;
  const scaled = numerator * (unit === 'mi' ? KM_PER_MILE : KM_SCALE);
  const ticks = roundRatio(scaled, denominator);
  if (scaled > MAX_CUSTOM_KM * KM_SCALE * denominator || ticks === 0n) {
    throw new RangeError('invalidDistance');
  }
  return ticks.toString();
}

/** Formats without modifying the input or performing another input conversion. */
export function formatDistance(value, unit = 'km', digits = 6) {
  const ticks = readTicks(value, 'km');
  if (ticks === null || !['km', 'mi'].includes(unit) || !Number.isInteger(digits) || digits < 0 || digits > 6) {
    return null;
  }
  const denominator = unit === 'mi' ? KM_PER_MILE : KM_SCALE;
  return decimalText(roundRatio(ticks * 10n ** BigInt(digits), denominator), digits);
}

export function isCustomInterval(ticks, unit) {
  if (ticks === null || ticks === 0n) return false;
  if (unit === 'km') return ticks <= MAX_CUSTOM_KM * KM_SCALE;
  return unit !== 'h' || ticks % HOUR_SCALE === 0n;
}

export function defaultWarning(duration, unit) {
  if (unit === 'month') return 30n;
  const half = duration / 2n;
  if (unit === 'km') return half < 25n * KM_SCALE ? half : 25n * KM_SCALE;
  const fifteenPercent = unit === 'd' ? roundRatio(duration * 15n, 100n) : duration * 15n / 100n;
  const minimum = unit === 'h' ? 5n * HOUR_SCALE : 5n;
  const window = fifteenPercent > minimum ? fifteenPercent : minimum;
  return window < half ? window : half;
}

export function dayIndex(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split('-').map(Number);
  if (year < 1) return null;
  const index = utcDay(year, month, day);
  return civilDate(index) === value ? index : null;
}

export function civilDate(index) {
  if (!Number.isInteger(index) || index < FIRST_DAY || index > LAST_DAY) return null;
  return new Date(index * MS_PER_DAY).toISOString().slice(0, 10);
}

export function addMonths(index, count) {
  if (civilDate(index) === null || !Number.isSafeInteger(count)) return null;
  const date = new Date(index * MS_PER_DAY);
  const ordinal = date.getUTCFullYear() * 12 + date.getUTCMonth() + count;
  if (ordinal < 12 || ordinal >= 10_000 * 12) return null;
  const year = Math.floor(ordinal / 12);
  const month = ordinal % 12 + 1;
  const start = utcDay(year, month, 1);
  const length = utcDay(year, month + 1, 1) - start;
  return start + Math.min(date.getUTCDate(), length) - 1;
}

function formatter(timeZone) {
  if (typeof timeZone !== 'string' || timeZone.length === 0 || timeZone.length > 100 ||
      !/^[A-Za-z][A-Za-z0-9_+/-]*$/.test(timeZone)) return null;
  if (TIME_ZONE_FORMATTERS.has(timeZone)) return TIME_ZONE_FORMATTERS.get(timeZone);
  try {
    const value = new Intl.DateTimeFormat('en-US', {
      timeZone, calendar: 'gregory', numberingSystem: 'latn', era: 'short',
      year: 'numeric', month: 'numeric', day: 'numeric',
      hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23'
    });
    if (TIME_ZONE_FORMATTERS.size === 64) TIME_ZONE_FORMATTERS.clear();
    TIME_ZONE_FORMATTERS.set(timeZone, value);
    return value;
  } catch (error) {
    if (error instanceof RangeError) return null;
    throw error;
  }
}

export function isTimeZone(timeZone) {
  return formatter(timeZone) !== null;
}

function localParts(instant, format) {
  const fields = Object.fromEntries(format.formatToParts(instant).map(part => [part.type, part.value]));
  const year = fields.era === 'BC' ? 1 - Number(fields.year) : Number(fields.year);
  return {
    day: utcDay(year, Number(fields.month), Number(fields.day)),
    seconds: Number(fields.hour) * 3600 + Number(fields.minute) * 60 + Number(fields.second)
  };
}

export function localDay(instant, timeZone) {
  const format = formatter(timeZone);
  if (!format || !Number.isSafeInteger(instant) ||
      instant < (FIRST_DAY - 2) * MS_PER_DAY || instant > (LAST_DAY + 3) * MS_PER_DAY) return null;
  const {day} = localParts(instant, format);
  return civilDate(day) === null ? null : day;
}

/** First instant on or after the requested day, optionally strictly after an instant. */
export function firstCivilInstant(index, timeZone, after = null) {
  const format = formatter(timeZone);
  if (!format || civilDate(index) === null || (after !== null && !Number.isSafeInteger(after))) return null;
  const midnight = index * 86_400;
  const start = midnight - 36 * 3600;
  const end = midnight + 36 * 3600;
  const earliest = after === null ? start * 1000 : after + 1;
  const offsetAt = seconds => {
    const local = localParts(seconds * 1000, format);
    return local.day * 86_400 + local.seconds - seconds;
  };

  // Work with constant-offset spans so a backward jump near midnight cannot hide
  // an earlier occurrence of the date. IANA transitions are separated by more
  // than the three-hour probe window. Locate a transition to the exact second.
  let left = start;
  let offset = offsetAt(left);
  for (let right = start + 3 * 3600; right <= end; right += 3 * 3600) {
    const nextOffset = offsetAt(right);
    let boundary = right;
    if (nextOffset !== offset) {
      let lo = left;
      let hi = right;
      while (hi - lo > 1) {
        const mid = Math.floor((lo + hi) / 2);
        if (offsetAt(mid) === offset) lo = mid;
        else hi = mid;
      }
      boundary = hi;
    }
    const candidate = Math.max(left * 1000, (midnight - offset) * 1000, earliest);
    if (candidate < boundary * 1000) return candidate;
    left = boundary;
    offset = nextOffset;
  }
  return null;
}
