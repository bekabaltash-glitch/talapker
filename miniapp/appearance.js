// Runs before the first paint so a dark page does not flash light. companion/ui.js takes over once the app loads.
(() => {
  const get=key=>{try{return JSON.parse(localStorage.getItem('talapker_'+key));}catch{return null;}};
  const choice=get('appearance');
  const mode=get('paint')||(['light','dark'].includes(choice)?choice:matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
  document.documentElement.dataset.mode=mode;
  if(mode==='dark')document.querySelector('meta[name="theme-color"]')?.setAttribute('content','#0e1b26');
})();
