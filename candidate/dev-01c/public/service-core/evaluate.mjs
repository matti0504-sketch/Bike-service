import {
  addMonths, civilDate, dayIndex, defaultWarning, firstCivilInstant, isCustomInterval,
  isTimeZone, isUnit, localDay, readTicks
} from './units-calendar.mjs';
import {ENGINE_VERSION, SERVICE_STATUS} from './models.mjs';

/** @typedef {import('./models.mjs').Condition} Condition */
/** @typedef {import('./models.mjs').ServicePlan} ServicePlan */
/** @typedef {import('./models.mjs').ServiceAnchor} ServiceAnchor */
/** @typedef {import('./models.mjs').Reading} Reading */
/** @typedef {import('./models.mjs').ServiceAssessment} ServiceAssessment */

const S = SERVICE_STATUS;
const MODES = ['ANY', 'ALL'];
const identifier = value => typeof value === 'string' && value.trim().length > 0;
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const warningUnit = unit => unit === 'month' ? 'd' : unit;
const issue = (code, conditionId) => conditionId ? {code, conditionId} : {code};

function validateConditions(conditions, issues, custom = false) {
  if (!Array.isArray(conditions) || conditions.length > 4) {
    issues.push(issue('invalidConditions'));
    return false;
  }
  for (const condition of conditions) {
    const id = condition?.id;
    if (!record(condition) || !identifier(id) || !identifier(condition.anchorId) || !isUnit(condition.unit)) {
      issues.push(issue('invalidCondition', typeof id === 'string' ? id : undefined));
      continue;
    }
    const interval = readTicks(condition.interval, condition.unit);
    if (interval === null || interval === 0n ||
        ((custom || condition.origin === 'user') && !isCustomInterval(interval, condition.unit))) {
      issues.push(issue('invalidInterval', id));
    }
    if (condition.warning !== undefined && readTicks(condition.warning, warningUnit(condition.unit)) === null) {
      issues.push(issue('invalidWarning', id));
    }
  }
  const defined = conditions.filter(record);
  if (new Set(defined.map(item => item.unit)).size !== defined.length) {
    issues.push(issue('duplicateUnit'));
  }
  if (new Set(defined.map(item => item.id)).size !== defined.length) {
    issues.push(issue('duplicateConditionId'));
  }
  return true;
}

function resolvePlan(plan, issues) {
  if (!record(plan)) {
    issues.push(issue('invalidPlan'));
    return null;
  }
  if (!identifier(plan.planId) || !identifier(plan.bikeId) ||
      (plan.mountId !== undefined && !identifier(plan.mountId)) ||
      (plan.cycleAnchorId != null && !identifier(plan.cycleAnchorId))) {
    issues.push(issue('invalidPlanIdentity'));
  }
  if (!MODES.includes(plan.mode)) issues.push(issue('invalidMode'));
  if (!isTimeZone(plan.timeZone)) issues.push(issue('invalidTimeZone'));

  const baseOk = validateConditions(plan.conditions, issues);
  if (plan.override === undefined) {
    if (baseOk && plan.conditions.length === 0) issues.push(issue('emptyPlan'));
    return {conditions: plan.conditions, mode: plan.mode};
  }
  const override = plan.override;
  if (!record(override) || !['add', 'replace'].includes(override.kind) ||
      (override.mode !== undefined && !MODES.includes(override.mode))) {
    issues.push(issue('invalidOverride'));
    return null;
  }
  const overrideOk = validateConditions(override.conditions, issues, true);
  if (!baseOk || !overrideOk) return null;
  if (override.conditions.length === 0) issues.push(issue('emptyOverride'));
  const conditions = override.kind === 'replace' ? override.conditions : [...plan.conditions, ...override.conditions];
  if (override.kind === 'add' && issues.length === 0) validateConditions(conditions, issues);
  return {conditions, mode: override.mode ?? plan.mode};
}

function unknown(condition, reason, dueDate = null) {
  return {id: condition.id, unit: condition.unit, status: null, reason,
    remaining: null, progress: null, dueDate, nextCalendarBoundary: null};
}

function stateFromRemaining(remaining, warning) {
  if (remaining < 0n) return S.OVERDUE;
  if (remaining === 0n) return S.DUE;
  return remaining <= warning ? S.UPCOMING : S.CURRENT;
}

function conditionResult(condition, duration, remaining, warning, dueDate = null, nextCalendarBoundary = null) {
  const used = duration - remaining;
  const capped = used > duration ? duration : used;
  return {
    id: condition.id,
    unit: condition.unit,
    status: stateFromRemaining(remaining, warning),
    reason: null,
    remaining: remaining.toString(),
    progress: {numerator: capped.toString(), denominator: duration.toString()},
    dueDate,
    nextCalendarBoundary
  };
}

function evaluateCounter(condition, anchor, reading, interval, warning) {
  const unit = condition.unit;
  const rawBase = anchor.counters?.[unit];
  const rawReading = reading?.counters?.[unit];
  const baseline = readTicks(rawBase, unit);
  const current = readTicks(rawReading, unit);
  if (baseline === null) return unknown(condition, rawBase == null ? 'missingBaseline' : 'invalidBaseline');
  if (current === null) return unknown(condition, rawReading == null ? 'missingReading' : 'invalidReading');
  if (current < baseline) return unknown(condition, 'readingBelowBaseline');
  return conditionResult(condition, interval, interval - (current - baseline), warning);
}

function evaluateCalendar(condition, anchor, today, timeZone, asOf, interval, warning) {
  const start = dayIndex(anchor.date);
  if (start === null) return unknown(condition, anchor.date == null ? 'missingAnchorDate' : 'invalidAnchorDate');
  const due = condition.unit === 'month' ? addMonths(start, Number(interval)) : start + Number(interval);
  const dueDate = civilDate(due);
  if (dueDate === null) return unknown(condition, 'calendarOutOfRange');
  if (today < start) {
    return {...unknown(condition, 'anchorInFuture', dueDate), nextCalendarBoundary: firstCivilInstant(start, timeZone, asOf)};
  }
  const day = [due - Number(warning), due, due + 1].find(boundary => boundary > today && civilDate(boundary) !== null);
  const boundary = day === undefined ? null : firstCivilInstant(day, timeZone, asOf);
  return conditionResult(condition, BigInt(due - start), BigInt(due - today), warning, dueDate,
    boundary);
}

function evaluateCondition(condition, anchors, reading, today, timeZone, asOf) {
  const anchor = record(anchors) && Object.hasOwn(anchors, condition.anchorId) ? anchors[condition.anchorId] : null;
  if (anchor == null) return unknown(condition, 'missingAnchor');
  if (!record(anchor) || anchor.id !== condition.anchorId) return unknown(condition, 'invalidAnchor');
  const interval = readTicks(condition.interval, condition.unit);
  const warning = condition.warning === undefined
    ? defaultWarning(interval, condition.unit) : readTicks(condition.warning, warningUnit(condition.unit));

  if (condition.unit === 'h' || condition.unit === 'km') {
    return evaluateCounter(condition, anchor, reading, interval, warning);
  }
  return evaluateCalendar(condition, anchor, today, timeZone, asOf, interval, warning);
}

function aggregateProgress(conditions, mode) {
  let chosen = conditions[0].progress;
  for (const {progress} of conditions.slice(1)) {
    const diff = BigInt(progress.numerator) * BigInt(chosen.denominator) - BigInt(chosen.numerator) * BigInt(progress.denominator);
    if (mode === 'ANY' ? diff > 0n : diff < 0n) chosen = progress;
  }
  return {...chosen};
}

/**
 * Evaluate one immutable snapshot. The caller supplies the clock in UTC epoch
 * milliseconds. The result is JSON-safe and uses canonical counts, not display units.
 * @param {ServicePlan} plan
 * @param {Record<string, ServiceAnchor>} anchors
 * @param {Reading | null} reading
 * @param {number} asOf
 * @returns {ServiceAssessment}
 */
export function evaluate(plan, anchors, reading, asOf) {
  const issues = [];
  const effective = resolvePlan(plan, issues);
  const today = issues.length === 0 ? localDay(asOf, plan.timeZone) : null;
  if (issues.length === 0 && today === null) issues.push(issue('invalidAsOf'));
  const monitored = plan?.monitored !== false;
  const valid = issues.length === 0;
  if (!valid) {
    return {engineVersion: ENGINE_VERSION, valid, issues, status: null, range: null, exact: false,
      complete: false, reasons: [], conditions: [], progress: null, nextCalendarBoundary: null, cycleId: null, monitored};
  }

  const conditions = effective.conditions.map(condition => evaluateCondition(condition, anchors, reading, today, plan.timeZone, asOf));
  const combine = effective.mode === 'ANY' ? Math.max : Math.min;
  const lower = combine(...conditions.map(item => item.status ?? S.CURRENT));
  const upper = combine(...conditions.map(item => item.status ?? S.OVERDUE));
  const exact = lower === upper;
  const status = exact || lower > S.CURRENT ? lower : null;
  const complete = conditions.every(item => item.status !== null);
  const reasons = status === null ? [] : conditions.filter(item => item.status === status).map(item => item.id);
  const future = conditions.flatMap(item => item.nextCalendarBoundary === null ? [] : [item.nextCalendarBoundary]);
  const cycleId = plan.cycleAnchorId == null ? null
    : JSON.stringify([plan.bikeId, plan.planId, plan.mountId ?? null, plan.cycleAnchorId]);

  return {engineVersion: ENGINE_VERSION, valid, issues, status, range: {lower, upper}, exact,
    complete, reasons, conditions, progress: complete ? aggregateProgress(conditions, effective.mode) : null,
    nextCalendarBoundary: future.length ? Math.min(...future) : null, cycleId, monitored};
}
