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
    if (item.timeline) return item.timeline.findLast(step => step.at <= now)?.phase ?? 0;
    // Compatibility input: W1 dates already encode the phase boundaries.
    // W2 always uses the evaluator's compiled timeline above.
    const phases = item.dates.map(dates => dates.reduce((value,at,index) =>
      at <= now ? index+1 : value, 0));
    if(item.mode==='ALL' && phases.length)return Math.min(...phases);
    const phase = Math.max(item.counter,...phases);
    return phase;
  }

  function next(items, now) {
    let date = Infinity;
    for (const item of items) {
      const phase = current(item, now);
      if (item.timeline) {
        const change = item.timeline.find(step => step.at > now && step.phase > phase && item.allowed[step.phase - 1]);
        if (change) date = Math.min(date, change.at);
        continue;
      }
      for (const at of item.dates.flat()) {
        if (at<=now || at>=date)continue;
        const candidate=current(item,at);
        if(candidate>phase && item.allowed[candidate-1])date=at;
      }
    }
    return Number.isFinite(date) ? date : null;
  }

  root.bsReminderPlan = Object.freeze({thresholds, current, next});
})(globalThis);
