(function () {
  'use strict';

  var id = 'G-K1N3TDREFE';
  var containerId = 'GTM-M6BJD962';
  var key = 'mementomori-analytics-consent';
  var panel = document.getElementById('analyticsConsent');
  var error = document.getElementById('consentError');
  var loaded = false;
  var choice;

  function loadAnalytics() {
    window['ga-disable-' + id] = false;
    if (loaded) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', id);
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    document.head.appendChild(script);
    var container = document.createElement('script');
    container.async = true;
    container.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(containerId);
    document.head.appendChild(container);
  }

  function saveChoice(value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      window['ga-disable-' + id] = true;
      error.hidden = false;
      console.error('Unable to save analytics preference:', e);
      return;
    }
    if (value === 'rejected' && loaded) {
      window['ga-disable-' + id] = true;
      window.location.reload();
      return;
    }
    choice = value;
    error.hidden = true;
    panel.hidden = true;
    document.getElementById('privacySettings').focus();
    if (choice === 'accepted') loadAnalytics();
  }

  document.getElementById('privacySettings').addEventListener('click', function () {
    panel.hidden = false;
    document.getElementById('analyticsReject').focus();
  });
  document.getElementById('analyticsReject').addEventListener('click', function () { saveChoice('rejected'); });
  document.getElementById('analyticsAccept').addEventListener('click', function () { saveChoice('accepted'); });
  window.addEventListener('storage', function (event) {
    if ((event.key === key || event.key === null) && event.newValue !== choice) {
      if (event.newValue !== 'accepted') window['ga-disable-' + id] = true;
      window.location.reload();
    }
  });

  try {
    choice = localStorage.getItem(key);
  } catch (e) {
    error.hidden = false;
    console.error('Unable to read analytics preference:', e);
  }
  if (choice === 'accepted') loadAnalytics();
  else if (choice !== 'rejected') panel.hidden = false;
})();
