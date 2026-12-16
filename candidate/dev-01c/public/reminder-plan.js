/* Calendar and counter thresholds. Counter values stay in hours and kilometres. */
((root) => {
  function calendar(iso, days, months = 0) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return NaN;
    const date = new Date(iso + 'T00:00:00');
    if (months) {
      const expected = (date.getMonth() + months) % 12;
      date.setMonth(date.getMonth() + months);
      if (date.getMonth() !== expected) date.setDate(0);
    }
    date.setDate(date.getDate() + days);
    return date.getTime();
  }

  function thresholds(bike, service, distance, lead) {
    const dates = [];
    let counter = 0;
    function consume(interval, used, warning, precision) {
      if (!(interval > 0) || !Number.isFinite(used)) return;
      const left = Number((interval - Math.max(0, used)).toFixed(precision));
      counter = Math.max(counter, left < 0 ? 3 : left === 0 ? 2 : left <= warning ? 1 : 0);
    }
    function addCalendar(at, warningDays) {
      if (!Number.isFinite(at)) return;
      const warn = new Date(at);
      warn.setDate(warn.getDate() - warningDays);
      const overdue = new Date(at);
      overdue.setDate(overdue.getDate() + 1);
      dates.push([warn.getTime(), at, overdue.getTime()]);
    }

    if (service.hours != null) {
      const hours = Number(service.hours);
      consume(hours, Number(bike.hours) - Number(service.lastHours),
        lead.hours ?? Math.min(hours / 2, Math.max(5, hours * 0.15)), 1);
      if ((service.annual || service.calendarMonths) && service.customInterval == null) {
        addCalendar(calendar(service.lastDate, 0, service.calendarMonths || 12), Math.min(lead.days ?? 30, 30));
      }
    } else {
      const days = Number(service.days || 90);
      const visible = Math.floor(Math.min(days / 2, Math.max(5, Math.round(days * 0.15))));
      const warning = Math.min(lead.days ?? visible, visible);
      if (service.lastDate) addCalendar(calendar(service.lastDate, Math.ceil(days)), warning);
      else consume(days, 999, warning, 0); // Legacy service records without a date.
    }
    if (distance) consume(distance.interval, Number(bike.km) - distance.start, lead.km ?? 25, 2);
    return {counter, dates};
  }

  function current(item, now) {
    let phase = item.counter;
    for (const dates of item.dates) {
      for (let index = 0; index < dates.length; index++) {
        if (dates[index] <= now) phase = Math.max(phase, index + 1);
      }
    }
    return phase;
  }

  function next(items, now) {
    let date = Infinity;
    for (const item of items) {
      const phase = current(item, now);
      for (const dates of item.dates) {
        for (let index = phase; index < dates.length; index++) {
          if (item.allowed[index] && dates[index] > now) date = Math.min(date, dates[index]);
        }
      }
    }
    return Number.isFinite(date) ? date : null;
  }

  root.bsReminderPlan = Object.freeze({thresholds, current, next});
})(globalThis);
