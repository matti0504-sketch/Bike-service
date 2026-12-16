import {adaptLegacyService} from './legacy-138.mjs';
import {evaluate} from './evaluate.mjs';
import {evidenceFor, provenGuide, provenInterval} from './evidence.mjs';
import {formatDistance, isCustomInterval, optionalDistanceTicks, readTicks, toTicks} from './units-calendar.mjs';

const LABELS = ['ok', 'warn', 'due', 'danger'];
export {evidenceFor, provenGuide};

export function assessmentAt(bike, service, noticeOptions, timeZone, now) {
  const key = JSON.stringify([bike.id, service.id]);
  const adapted = adaptLegacyService(bike, service, {timeZone, distance: noticeOptions.distance[key]});
  return {adapted, result: evaluate(adapted.plan, adapted.anchors, adapted.reading, now)};
}

export function effectiveConditions(plan) {
  const extra = plan.override;
  if (!extra) return plan.conditions;
  return extra.kind === 'replace' ? extra.conditions : [...plan.conditions, ...extra.conditions];
}

export function sourceClass(entry, adapted, result) {
  if (!result?.valid) return 'missing';
  const conditions = effectiveConditions(adapted.plan);
  if (adapted.plan.override) return 'own';
  const proof = provenInterval(entry, conditions, adapted.plan.mode);
  return proof ? 'verified' : 'estimate';
}

export function formatAssessment(result, {text, translate, unit, date, distanceUnit, region}) {
  if (!result) return {level: 'unknown', title: text('scUnavailable'), reason: '', pct: null, conditions: []};
  const {status, exact, progress} = result;
  const level = LABELS[status] ?? 'unknown';
  const captions = [translate('Aktualne'), translate('Zbliża się'), text('serviceDueStatus'), translate('Po terminie')];
  const title = status === null ? text('scStatusUnknown')
    : exact ? captions[status] : text('scAtLeast', {status: captions[status]});
  const names = {h: text('garageRideTime'), km: text('garageDistance'), d: text('scDays'), month: text('scMonths')};
  const number = new Intl.NumberFormat(region, {maximumFractionDigits: 6});
  const distance = value => number.format(formatDistance(value, distanceUnit, 6)) + ' ' + distanceUnit;
  const conditions = result.conditions.map(condition => {
    const {id, unit: metric, remaining, dueDate} = condition;
    if (remaining === null) return {id, description: names[metric] + ' · ' + text('scMissingReading')};
    const amount = remaining.replace(/^-/, '');
    const display = metric === 'km' ? distance(amount)
      : metric === 'h' ? unit(Number(amount) / 10, 'hour', 1) : unit(Number(amount), 'day');
    const note = remaining === '0' ? text('serviceDueStatus') : text(remaining.startsWith('-') ? 'overdueBy' : 'dueIn', {amount: display});
    const target = BigInt(condition.progress.denominator);
    const used = target - BigInt(remaining);
    const counter = metric === 'h' ? unit(Number(used) / 10, 'hour', 1) + ' / ' + unit(Number(target) / 10, 'hour', target % 10n ? 1 : 0)
      : metric === 'km' ? distance(used.toString()) + ' / ' + distance(target.toString())
        : metric === 'd' ? unit(Number(used), 'day') + ' / ' + unit(Number(target), 'day') : null;
    return {id, counter, description: [names[metric], note, dueDate && date(dueDate)].filter(Boolean).join(' · ')};
  });
  const deciding = conditions.find(condition => result.reasons.includes(condition.id)) ?? conditions[0];
  const reason = deciding?.description ?? text('scNoInterval');
  return {
    level, title, reason, pct: progress ? Number(BigInt(progress.numerator) * 10000n / BigInt(progress.denominator)) / 100 : null,
    conditions, incomplete: !result.complete && status !== null
  };
}

/** A temporary comparison. The preview has no storage or notification dependency. */
export function previewInterval(adapted, {amount, unit, distanceUnit, kind, mode}, now) {
  if (!['ANY', 'ALL'].includes(mode) || !['add', 'replace'].includes(kind)) return {error: 'scInvalidValue'};
  let interval;
  if (unit === 'km') {
    try {
      interval = optionalDistanceTicks(amount, distanceUnit);
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      return {error: 'scInvalidValue'};
    }
  } else {
    if (!/^\d+(?:\.0+)?$/.test(amount)) return {error: 'scInvalidValue'};
    interval = toTicks(amount, unit);
    if (!isCustomInterval(readTicks(interval, unit), unit)) return {error: 'scInvalidValue'};
  }

  const original = effectiveConditions(adapted.plan);
  const previous = original.find(condition => condition.unit === unit);
  if (interval && previous && kind === 'add') return {error: 'scDuplicateUnit'};
  const anchors = {...adapted.anchors};
  let next = original.filter(condition => condition.unit !== unit);
  let startsNow = false;
  if (interval) {
    if (kind === 'replace') next = [];
    let anchorId = previous?.anchorId ?? 'service-baseline';
    if (unit === 'km' && anchors[anchorId]?.counters?.km == null && adapted.reading.counters.km != null) {
      anchorId = 'preview-distance';
      anchors[anchorId] = {id: anchorId, counters: {km: adapted.reading.counters.km}};
      startsNow = true;
    }
    next.push({id: unit, unit, interval, anchorId, origin: 'user'});
  }
  const plan = {...adapted.plan, conditions: next, mode, override: undefined};
  return {result: evaluate(plan, anchors, adapted.reading, now), startsNow, conditions:next};
}
