(() => {
  const app=window.Telegram?.WebApp;
  if(!app || app.platform==='unknown') return;
  app.ready(); app.expand();
  if(app.isVersionAtLeast('6.1')) { app.setHeaderColor(app.isVersionAtLeast('6.9')?'#111420':'bg_color');app.setBackgroundColor('#111420'); }
  // The application enables closing confirmation only while taking a test.
})();
