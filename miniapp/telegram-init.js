(() => {
  const app=window.Telegram?.WebApp;
  if(!app || app.platform==='unknown') return;
  app.ready(); app.expand();
  if(app.isVersionAtLeast('6.1')) { app.setHeaderColor('#ffffff');app.setBackgroundColor('#ffffff'); }
  // The application enables closing confirmation only while taking a test.
})();
