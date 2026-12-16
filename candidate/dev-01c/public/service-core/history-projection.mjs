/** C-R.1. Pure, single-profile/single-bike history. All counters use B ticks. */
import { dayIndex, readTicks } from './units-calendar.mjs';
import { evaluate } from './evaluate.mjs';

const units = ['h', 'km'];
const id = value => typeof value === 'string' && value.trim().length > 0;
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
const legacyOrder = e => Number.parseInt(e.id.slice(2), 10);
const order = e => e.order ?? (Number.isSafeInteger(legacyOrder(e)) ? legacyOrder(e) : null);
const chronological = (a, b) => compare(a.date, b.date) ||
  compare(order(a) ?? -Infinity, order(b) ?? -Infinity) || compare(a.id, b.id);

function requireValid(value, reason) {
  if (!value) throw new TypeError(reason);
}

function checkOwner(history, item) {
  requireValid(id(history.profileId) && id(history.bikeId) &&
    history.profileId === item.profileId && history.bikeId === item.bikeId, 'wrong profile or bike');
}

function checkCounters(values) {
  requireValid(record(values) && Object.keys(values).every(key => units.includes(key)), 'invalid counters');
  for (const unit of units) {
    if (values[unit] != null) requireValid(readTicks(values[unit], unit) !== null, 'invalid ' + unit);
  }
}

function counterPair(fn) {
  return Object.fromEntries(units.map(unit => [unit, fn(unit)]));
}

function checkEvent(history, event) {
  checkOwner(history, event);
  requireValid(id(event.id) && dayIndex(event.date) !== null &&
    (Number.isSafeInteger(event.order) || (event.legacy === true && event.order == null)), 'invalid event key');
  requireValid(['ride', 'service', 'mount'].includes(event.kind), 'invalid kind');
  checkCounters(event.counters);
  if (event.kind === 'ride') return;
  if (event.kind === 'mount') {
    requireValid(id(event.slotId) && id(event.mountId) && event.confirmed === true, 'unconfirmed installation');
  } else {
    requireValid(event.mountId === undefined || id(event.mountId), 'invalid mount');
    requireValid(Array.isArray(event.scopes) && event.scopes.length > 0, 'missing performed scope');
    const seen = new Set();
    for (const scope of event.scopes) {
      requireValid(id(scope.planId) && id(scope.actionId) && id(scope.scopeId) &&
        !seen.has(scope.planId) && scope.confirmed === true, 'invalid or unconfirmed scope');
      seen.add(scope.planId);
    }
  }
  for (const unit of units) {
    if (event.counters[unit] != null) requireValid(id(event.sources?.[unit]), 'missing reading source');
  }
  if (event.cost != null) {
    requireValid(id(event.cost.currency) && id(event.cost.amount) &&
      /^\d+(?:\.\d+)?$/.test(event.cost.amount), 'invalid cost');
  }
}

// A missing ride delta is not a recorded zero. For legacy ties only h has
// an established W1 rule (strictly smaller timestamp parsed from the ID).
function sum(rides, unit, boundary) {
  let total = 0n;
  for (const ride of rides) {
    if (boundary) {
      if (ride.date === boundary.date && (ride.order == null || boundary.order == null)) {
        const a = order(ride), b = order(boundary);
        if (unit === 'km' && (a == null || b == null || a === b)) return null;
        if (a == null || b == null || a >= b) continue;
      } else if (chronological(ride, boundary) >= 0) continue;
    }
    const value = readTicks(ride.counters[unit], unit);
    if (value === null) return null;
    total += value;
  }
  return total;
}

function difference(counters, rides, boundary) {
  return counterPair(unit => {
    const value = readTicks(counters[unit], unit);
    const previous = sum(rides, unit, boundary);
    return value === null || previous === null ? null : String(value - previous);
  });
}

function restore(fixed, rides, boundary) {
  return counterPair(unit => {
    const previous = sum(rides, unit, boundary);
    if (fixed[unit] == null || previous === null) return null;
    const value = String(BigInt(fixed[unit]) + previous);
    return readTicks(value, unit) === null ? null : value;
  });
}

function canonical(value) {
  if (Array.isArray(value)) return value.map(canonical);
  if (!record(value)) return value;
  return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])]));
}

function checkFixed(fixed) {
  requireValid(record(fixed) && units.every(unit => fixed[unit] === null ||
    (typeof fixed[unit] === 'string' && /^-?(?:0|[1-9][0-9]*)$/.test(fixed[unit]))), 'invalid constant');
}

// Replaying a serialized revision twice is harmless. Conflicting copies
// require an explicit resolution, independent of array order.
function snapshot(history) {
  checkOwner(history, history);
  const mounts = new Set();
  const versions = new Map();
  for (const row of history.revisions) {
    checkEvent(history, row);
    requireValid(typeof row.deleted === 'boolean', 'invalid deletion flag');
    if (row.kind !== 'ride') checkFixed(row.fixed);
    requireValid(Number.isSafeInteger(row.revision) && row.revision > 0, 'invalid revision');
    const byRevision = versions.get(row.id) ?? new Map();
    const prior = byRevision.get(row.revision);
    if (prior) requireValid(JSON.stringify(canonical(prior)) === JSON.stringify(canonical(row)), 'revision conflict');
    byRevision.set(row.revision, row);
    versions.set(row.id, byRevision);
  }
  const latest = new Map();
  for (const [key, rows] of versions) {
    const row = rows.get(rows.size);
    requireValid(row && rows.has(1) && Array.from(rows.keys()).every(n => n <= rows.size), 'revision gap');
    for (const version of rows.values()) {
      requireValid(version.kind === row.kind && version.mountId === row.mountId &&
        version.slotId === row.slotId && (!version.deleted || version === row), 'changed identity');
    }
    if (row.kind === 'mount') {
      requireValid(!mounts.has(row.mountId), 'mount reused');
      mounts.add(row.mountId);
    }
    latest.set(key, row);
  }
  const events = [...latest.values()].filter(e => !e.deleted).sort(chronological);
  return { latest, events, rides: events.filter(e => e.kind === 'ride') };
}

/** Seed with a confirmed current reading already including the supplied rides. */
export function startHistory({profileId, bikeId, counters, sources = {}, rides = []}) {
  const opening = structuredClone({counters, sources});
  const history = { profileId, bikeId, opening, revisions: [] };
  checkOwner(history, history);
  checkCounters(counters);
  for (const ride of rides) {
    requireValid(ride.kind === 'ride', 'expected ride');
    checkEvent(history, ride);
    history.revisions.push({...structuredClone(ride), revision: 1, deleted: false});
  }
  history.fixed = difference(counters, snapshot(history).rides);
  return history;
}

/** Append a complete event version. The caller supplies stable IDs and order.
 * For corrections use the previous revision, never a projected reading. */
export function recordEvent(history, input, expectedRevision = 0) {
  const event = structuredClone(input);
  checkEvent(history, event);
  const {latest, rides} = snapshot(history);
  const old = latest.get(event.id);
  if (event.kind === 'service' && event.mountId !== undefined) {
    requireValid([...latest.values()].some(e => e.kind === 'mount' &&
      e.mountId === event.mountId && !e.deleted), 'unknown installation');
  }
  requireValid((old?.revision ?? 0) === expectedRevision, 'stale revision');
  if (old) {
    requireValid(!old.deleted && event.kind === old.kind && event.mountId === old.mountId &&
      event.slotId === old.slotId, 'changed identity');
  }
  if (event.kind === 'mount') {
    for (const row of latest.values()) {
      requireValid(row.kind !== 'mount' || row.mountId !== event.mountId || row.id === event.id, 'mount reused');
    }
  }
  delete event.fixed;
  if (event.kind !== 'ride') {
    const fixed = difference(event.counters, rides, event);
    // Editing a note or cost after a backfilled ride must not rebase a cycle.
    if (old && old.date === event.date && old.order === event.order) {
      for (const unit of units) {
        if (old.counters[unit] === event.counters[unit]) fixed[unit] = old.fixed[unit];
      }
    }
    event.fixed = fixed;
  }
  const row = {...event, revision: expectedRevision + 1, deleted: false};
  return {...history, revisions: [...history.revisions, row]};
}

/** A mount rollback requires explicit confirmation of the resulting equipment. */
export function removeEvent(history, key, expectedRevision, confirmedMountId) {
  checkOwner(history, key);
  const {latest, events} = snapshot(history);
  const old = latest.get(key.id);
  requireValid(old && !old.deleted && old.revision === expectedRevision, 'stale revision');
  if (old.kind === 'mount') {
    const remaining = events.findLast(e => e.kind === 'mount' && e.slotId === old.slotId && e.id !== old.id);
    requireValid(confirmedMountId === (remaining?.mountId ?? null), 'confirm resulting mount');
  }
  const row = {...structuredClone(old), revision: old.revision + 1, deleted: true};
  return {...history, revisions: [...history.revisions, row]};
}

/** Materialized rows are detached from all source records. */
export function projectHistory(history) {
  checkFixed(history.fixed);
  const {events, rides} = snapshot(history);
  const rows = events.map(event => {
    const original = structuredClone(event);
    if (event.kind === 'ride') return {original};
    return {original, projected: restore(event.fixed, rides, event)};
  });
  return {rows, reading: {counters: restore(history.fixed, rides)}};
}

/** Only explicitly performed scopes reset a plan. No inferred covers.
 * A mount starts only the conditions explicitly designated by the caller. */
export function assessHistory(history, plan, asOf) {
  checkOwner(history, plan);
  requireValid(id(plan.actionId) && id(plan.scopeId), 'missing action or scope');
  requireValid(Array.isArray(plan.conditions) && plan.conditions.every(record) &&
    (plan.override === undefined || (Array.isArray(plan.override?.conditions) &&
      plan.override.conditions.every(record))), 'invalid conditions');
  requireValid(plan.slotId === undefined || id(plan.mountId), 'missing mount identity');
  const {rows, reading} = projectHistory(history);
  let mount;
  if (plan.mountId !== undefined) {
    requireValid(id(plan.slotId) && id(plan.mountId), 'missing slot or mount');
    mount = rows.findLast(({original: e}) => e.kind === 'mount' && e.slotId === plan.slotId);
    requireValid(mount?.original.mountId === plan.mountId, 'inactive mount');
  }
  const service = rows.findLast(({original: e}) =>
    e.kind === 'service' && e.mountId === plan.mountId &&
    (!mount || chronological(e, mount.original) >= 0) &&
    e.scopes.some(s => s.planId === plan.planId && s.actionId === plan.actionId && s.scopeId === plan.scopeId));
  const anchors = Object.create(null);
  const bind = conditions => conditions.map(condition => {
    const source = service ?? (condition.startAtMount === true ? mount : undefined);
    // Never let an unbound condition accidentally resolve to another
    // condition's mount through a coincidentally equal anchor ID.
    if (!source) return {...condition, anchorId:mount ? mount.original.id + ':unbound' : 'unbound'};
    const {original: e, projected} = source;
    anchors[e.id] = {id:e.id, eventId:e.id, date:e.date, order:e.order, counters:projected};
    return {...condition, anchorId:e.id};
  });
  const bound = {...structuredClone(plan), conditions:bind(plan.conditions)};
  if (plan.override) bound.override = {...plan.override, conditions:bind(plan.override.conditions)};
  const effective = bound.override?.kind === 'replace' ? bound.override.conditions
    : [...bound.conditions, ...(bound.override?.conditions ?? [])];
  bound.cycleAnchorId = effective.find(c => Object.hasOwn(anchors, c.anchorId))?.anchorId ?? null;
  return {reading, anchors, plan:bound, assessment:evaluate(bound, anchors, reading, asOf)};
}
