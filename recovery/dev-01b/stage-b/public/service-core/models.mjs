/** @typedef {'h' | 'km' | 'd' | 'month'} ServiceUnit */
/** @typedef {0 | 1 | 2 | 3} ServiceStatus */
/** @typedef {{h?: string | null, km?: string | null}} ServiceCounters */

/**
 * @typedef {Object} Condition
 * @property {string} id
 * @property {ServiceUnit} unit
 * @property {string} interval Canonical count. For months, this is a count of months.
 * @property {string} [warning] Canonical count. For months, this is a count of days.
 * @property {string} anchorId
 * @property {string} [evidenceRef] Opaque reference. The engine does not verify evidence.
 * @property {'legacy-estimate' | 'user'} [origin] Optional local provenance.
 */

/**
 * @typedef {Object} ServicePlan
 * @property {string} planId
 * @property {string} bikeId
 * @property {string} [mountId]
 * @property {string} [actionId]
 * @property {string} [scopeId]
 * @property {string | number} [revision]
 * @property {string | null} [cycleAnchorId] Stable reference to the start of the service cycle.
 * @property {string} timeZone IANA zone for all dates in this plan.
 * @property {'ANY' | 'ALL'} mode
 * @property {ReadonlyArray<Condition>} conditions
 * @property {boolean} [monitored]
 * @property {{kind: 'replace' | 'add', conditions: ReadonlyArray<Condition>, mode?: 'ANY' | 'ALL'}} [override]
 */

/**
 * @typedef {Object} ServiceAnchor
 * @property {string} id Matches its key in the anchor map.
 * @property {string | null} [date] Civil date, in the plan's zone.
 * @property {ServiceCounters} [counters]
 * @property {string} [eventId]
 * @property {string | number} [order]
 */

/**
 * @typedef {Object} Reading
 * @property {ServiceCounters} [counters] Missing entries represent unknown readings.
 * @property {string | number} [revision]
 * @property {number} [observedAt] Optional instant when the reading was captured.
 */

/**
 * @typedef {Object} ConditionAssessment
 * @property {string} id
 * @property {ServiceUnit} unit
 * @property {ServiceStatus | null} status
 * @property {string | null} reason Code for missing or inconsistent data.
 * @property {string | null} remaining Signed canonical count. For dates, this is days.
 * @property {{numerator: string, denominator: string} | null} progress Exact capped fraction.
 * @property {string | null} dueDate
 * @property {number | null} nextCalendarBoundary UTC epoch milliseconds.
 */

/**
 * @typedef {Object} ServiceAssessment
 * @property {number} engineVersion
 * @property {boolean} valid
 * @property {Array<{code: string, conditionId?: string}>} issues
 * @property {ServiceStatus | null} status
 * @property {{lower: ServiceStatus, upper: ServiceStatus} | null} range
 * @property {boolean} exact
 * @property {boolean} complete
 * @property {string[]} reasons Conditions that establish the reported status.
 * @property {ConditionAssessment[]} conditions
 * @property {{numerator: string, denominator: string} | null} progress
 * @property {number | null} nextCalendarBoundary UTC epoch milliseconds.
 * @property {string | null} cycleId
 * @property {boolean} monitored
 */

export const SERVICE_STATUS = Object.freeze({CURRENT: 0, UPCOMING: 1, DUE: 2, OVERDUE: 3});
export const ENGINE_VERSION = 1;
