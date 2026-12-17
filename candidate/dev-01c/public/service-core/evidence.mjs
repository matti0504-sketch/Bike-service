/** Release-controlled evidence only. User records cannot populate this catalogue. */
export const APPROVED_EVIDENCE = Object.freeze([]);

const LOCALES = ['pl', 'en', 'de', 'fr', 'it', 'es', 'cs'];
const hasText = value => typeof value === 'string' && value.trim().length > 0;
function validSection(evidence) {
  if (evidence?.withdrawn || evidence?.expired || evidence?.revoked ||
      (evidence?.status!=null && evidence.status!=='approved') ||
      (evidence?.validUntil!=null && !(Date.parse(evidence.validUntil)>Date.now()))) return false;
  if (evidence?.approved !== true || ![evidence.documentId, evidence.revision, evidence.section].every(hasText)) return false;
  try {
    const url = new URL(evidence.url);
    return url.protocol === 'https:' && !url.username && !url.password && !url.port;
  } catch {
    return false;
  }
}

export function servicePart(serviceId) {
  return serviceId === 'c-zeb-50' || serviceId === 'c-zeb-200' ? 'fork'
    : serviceId === 'c-sd-50' || serviceId === 'c-sd-200' ? 'shock'
    : serviceId.replace(/^cfg-/, '').split('-')[0];
}

export function evidenceFor(bike, serviceId, catalogue = APPROVED_EVIDENCE) {
  const part = servicePart(serviceId);
  const component = bike.equipment?.[part];
  if (!component || !hasText(component.model)) return null;
  const matches = catalogue.filter(row => {
    const variant = row?.variant;
    return row?.serviceId === serviceId && row.part === part &&
      [variant?.id, variant?.code, variant?.model].every(hasText) &&
      variant.model === component.model && (variant.type ?? '') === (component.type ?? '') &&
      ['year', 'generation', 'market', 'spring'].every(field =>
        variant[field] === undefined || variant[field] === component[field]) &&
      // Only legacy equipment without a code may use an exact token from the name.
      (Object.hasOwn(component,'modelCode') ? component.modelCode === variant.code :
        component.model.split(/[\s()[\],;/]+/).includes(variant.code));
  });
  return matches.length === 1 ? matches[0] : null;
}

export function provenInterval(entry, conditions, mode) {
  const evidence = entry?.interval;
  if (!validSection(evidence) || !Array.isArray(evidence.conditions) ||
      !conditions.length || evidence.conditions.length !== conditions.length ||
      (conditions.length > 1 && evidence.mode !== mode)) return null;
  return conditions.every(rule => evidence.conditions.some(item =>
    item?.unit === rule.unit && item.interval === rule.interval)) ? evidence : null;
}

export function provenGuide(entry, locale) {
  const guide = entry?.guide;
  if (!validSection(guide) || !LOCALES.every(language => {
    const text = guide.content?.[language];
    return hasText(text?.summary) && Array.isArray(text.steps) &&
      text.steps.length > 0 && text.steps.every(hasText) &&
      (text.note === undefined || hasText(text.note)) &&
      ['materials', 'tools', 'torque', 'parts'].every(key =>
        text[key] === undefined || (Array.isArray(text[key]) && text[key].every(hasText)));
  })) return null;
  return guide.content[locale] ? {...guide.content[locale], url: guide.url} : null;
}
