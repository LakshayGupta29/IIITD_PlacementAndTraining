// Nested route registrations are flattened once. Spring owns HTTP and authentication.
export function Router(){
 const routes=[],guards=[];
 const api={routes,use(fn){guards.push(fn)}};
 for(const method of ['get','post','patch','delete','put'])
   api[method]=(path,...steps)=>routes.push({method:method.toUpperCase(),path,steps:[...guards,...steps]});
 return api;
}
export default {Router};
