(() => {
  const app=window.Telegram?.WebApp;
  if(!app || app.platform==='unknown') return;
  app.ready(); app.expand();
  const bg=document.documentElement.dataset.mode==='dark'?'#0e1b26':'#eff4f6';
  if(app.isVersionAtLeast('6.1')) { app.setHeaderColor(app.isVersionAtLeast('6.9')?bg:'bg_color');app.setBackgroundColor(bg); }
  // The application enables closing confirmation only while taking a test.
})();
