// Research package: fail closed, never promote inherited evidence.
export function qualityDecision(record, overlay) {
 const entry=Array.isArray(overlay)&&overlay.find(x=>x.recordId===record?.id);
 return {autoApply:false,workshopEligible:false,status:'research_only',reasons:entry?.reasons??['missing_review']};
}
