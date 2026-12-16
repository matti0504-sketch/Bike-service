import {noticeItem} from '../public/service-core/notification-policy.mjs';
export const now=Date.parse('2026-03-31T00:00:00Z');
export const days={id:'days',unit:'d',interval:'32',warning:'0',anchorId:'base'};
export const month={id:'month',unit:'month',interval:'1',warning:'0',anchorId:'base'};
export const hours={id:'h',unit:'h',interval:'100',anchorId:'base'};
export const km={id:'km',unit:'km',interval:'10000000',anchorId:'base'};
export function vector(mode,conditions=[month,days],counters={h:'0',km:'0'},lead={}) {
  const plan={bikeId:'bike',planId:'test',mode,timeZone:'UTC',cycleAnchorId:'anchor',conditions};
  const anchors={base:{id:'base',date:'2026-03-01',counters:{h:'0',km:'0'}}};
  return noticeItem({plan,anchors,reading:{counters}},lead,[false,true,true],now);
}
// Exercise the transport at minute scale, keeping the real civil phases.
export function compressed(mode) {
  const item=vector(mode);
  return {...item,timeline:item.timeline.map(step=>({...step,at:(step.at-now)/1440}))};
}
