(() => {
  const app=window.Telegram?.WebApp;
  if(!app || app.platform==='unknown') return;
  app.ready(); app.expand();
  if(app.isVersionAtLeast('6.1')) { app.setHeaderColor(app.isVersionAtLeast('6.9')?'#eff4f6':'bg_color');app.setBackgroundColor('#eff4f6'); }
  // The application enables closing confirmation only while taking a test.
})();
