// Standalone emergency maintenance template only. Never imported by BikeService.
// Switching versions cannot drain invocations already accepted by another version.
export default {
  fetch(){ return new Response(null,{status:503,headers:{'Cache-Control':'no-store','Retry-After':'900'}}); },
  scheduled(){}
};
