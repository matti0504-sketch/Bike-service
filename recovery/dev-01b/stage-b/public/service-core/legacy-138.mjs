import {dayIndex, isCustomInterval, optionalDistanceTicks, readTicks, toTicks} from './units-calendar.mjs';

/** Expand the decimal spelling of a W1 number without binarily rounding the value again. */
function legacyDecimal(value) {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (typeof value === 'number' && !Number.isFinite(value)) return null;
  const text = String(value).trim();
  if (text.length > 64) return null;
  const parts = /^(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/.exec(text);
  if (!parts) return null;
  const [, whole, fraction = '', exponent = '0'] = parts;
  const shift = Number(exponent);
  if (!Number.isSafeInteger(shift) || Math.abs(shift) > 324) return null;
  const digits = whole + fraction;
  const point = whole.length + shift;
  if (point <= -63) return /^0+$/.test(digits) ? '0' : null;
  if (point <= 0) return '0.' + '0'.repeat(-point) + digits;
  if (point >= digits.length) return digits.padEnd(point, '0');
  return digits.slice(0, point) + '.' + digits.slice(point);
}

function legacyTicks(value, unit) {
  return toTicks(legacyDecimal(value), unit);
}

function condition(id, unit, interval, anchorId, origin) {
  return {id, unit, interval, anchorId, origin};
}

function primaryConditions(service, anchorId, issues) {
  const conditions = [];
  if (service.hours != null) {
    const interval = legacyTicks(service.hours, 'h');
    if (interval && interval !== '0') conditions.push(condition('h', 'h', interval, anchorId, 'legacy-estimate'));
    else issues.push('invalidLegacyHours');
    if (service.days != null) issues.push('legacyDaysIgnoredByHours');
    if (service.annual === true || service.calendarMonths != null) {
      const months = legacyTicks(service.calendarMonths ?? 12, 'month');
      if (months && months !== '0') conditions.push(condition('month', 'month', months, anchorId, 'legacy-estimate'));
      else issues.push('invalidLegacyMonths');
    }
  } else if (service.days != null) {
    const days = legacyTicks(service.days, 'd');
    if (days && days !== '0') conditions.push(condition('d', 'd', days, anchorId, 'legacy-estimate'));
    else issues.push('invalidLegacyDays');
  } else {
    issues.push('missingLegacyInterval');
  }
  return conditions;
}

function legacyOverride(service, anchorId, issues) {
  const unitName = service.customUnit ?? (service.hours != null ? 'h' : 'days');
  const unit = unitName === 'h' ? 'h' : unitName === 'days' ? 'd' : null;
  const value = service.customInterval ?? (unit === 'h' ? service.hours : service.days);
  const decimal = legacyDecimal(value);
  const interval = toTicks(decimal, unit);
  if (!isCustomInterval(readTicks(interval, unit), unit) || (unit === 'h' && /\.\d*[1-9]/.test(decimal))) {
    issues.push('invalidLegacyOverride');
    return [];
  }
  return [condition(unit, unit, interval, anchorId, 'user')];
}

function distanceRules(service, distance, anchors, issues) {
  let interval;
  try {
    interval = optionalDistanceTicks(legacyDecimal(distance.interval));
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    issues.push('invalidLegacyDistance');
    return [];
  }
  if (interval === null) return [];

  const anchorId = 'distance-start';
  const matches = JSON.stringify([service.lastDate, service.lastHours, service.lastEventId]) === distance.cycle;
  const baseline = matches ? legacyTicks(distance.start, 'km') : null;
  if (!matches) issues.push('legacyDistanceCycleMismatch');
  else if (baseline === null) issues.push('invalidLegacyDistanceStart');
  anchors[anchorId] = {id: anchorId, counters: {km: baseline}};
  return [condition('km', 'km', interval, anchorId, 'user')];
}

/**
 * Read one W1 service and its optional stored distance reminder. The caller
 * supplies the plan's zone. All records returned are new, and no W1 fallback
 * reconstructs a missing odometer or grants verified provenance.
 */
export function adaptLegacyService(bike, service, {timeZone, distance} = {}) {
  const issues = [];
  const anchorId = 'service-baseline';
  const date = dayIndex(service.lastDate) === null ? null : service.lastDate;
  if (date === null && service.lastDate != null) issues.push('invalidLegacyDate');

  const anchors = {
    [anchorId]: {id: anchorId, date, counters: {h: legacyTicks(service.lastHours, 'h')}}
  };
  if (typeof service.lastEventId === 'string') anchors[anchorId].eventId = service.lastEventId;
  const cycleAnchorId = anchors[anchorId].eventId || date;
  const hasOverride = service.customInterval != null || service.source === 'Własny';
  const base = hasOverride ? [] : primaryConditions(service, anchorId, issues);
  const invalidBase = issues.some(issue => ['invalidLegacyHours', 'invalidLegacyDays', 'invalidLegacyMonths'].includes(issue));
  const own = hasOverride ? legacyOverride(service, anchorId, issues) : [];
  const additional = distance ? distanceRules(service, distance, anchors, issues) : [];

  const plan = {
    planId: service.id, bikeId: bike.id, timeZone, cycleAnchorId, mode: 'ANY', conditions: invalidBase ? [] : base,
    monitored: !Array.isArray(bike.hiddenServiceIds) || !bike.hiddenServiceIds.includes(service.id)
  };
  if (hasOverride) {
    // An unusable W1 override must never silently resume the old plan.
    plan.override = {kind: 'replace', conditions: own.length ? [...own, ...additional] : []};
  } else if (!invalidBase && additional.length) {
    plan.override = {kind: 'add', conditions: additional};
  }

  return {
    plan,
    anchors,
    reading: {counters: {h: legacyTicks(bike.hours, 'h'), km: legacyTicks(bike.km, 'km')}},
    issues,
    legacy: {
      originalSource: typeof service.source === 'string' ? service.source : null,
      originalManual: typeof service.manual === 'string' ? service.manual : null,
      distance: distance ? structuredClone(distance) : null
    }
  };
}

/** Read a W1 garage with the distance options of its own profile. */
export function adaptLegacyGarage(state, {timeZone, noticeOptions} = {}) {
  const distances = noticeOptions?.distance;
  return Object.values(state.bikes).flatMap(bike => bike.services.map(service => {
    const key = JSON.stringify([bike.id, service.id]);
    const distance = distances && Object.hasOwn(distances, key) ? distances[key] : undefined;
    return adaptLegacyService(bike, service, {timeZone, distance});
  }));
}
