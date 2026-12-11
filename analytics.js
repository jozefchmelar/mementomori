(function () {
  'use strict';

  var id = 'G-K1N3TDREFE';
  var containerId = 'GTM-M6BJD962';
  var key = 'mementomori-analytics-consent';
  var panel = document.getElementById('analyticsConsent');
  var error = document.getElementById('consentError');
  var settings = document.getElementById('privacySettings');
  var frame;
  var loaded = false;
  var choice;

  function safePage() {
    if (window.location.protocol !== 'http:' && window.location.protocol !== 'https:') return '';
    return window.location.origin + window.location.pathname;
  }

  function escapeHtml(value) {
    return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function escapeScript(value) {
    return JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026')
      .replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
  }

  function frameDocument(page) {
    var quotedPage = escapeScript(page);
    return '<!doctype html><html><head><meta charset="utf-8">' +
      '<meta name="referrer" content="no-referrer"><base href="' + escapeHtml(page) + '">' +
      '<script>(function(){' +
      '"use strict";var page=' + quotedPage + ';var isolated=false;' +
      'try{window.parent.location.href;}catch(error){isolated=true;}' +
      'if(!isolated||document.referrer!==""){return;}' +
      'window.dataLayer=window.dataLayer||[];' +
      'window.gtag=function(){window.dataLayer.push(arguments);};' +
      'window.gtag("js",new Date());' +
      'window.gtag("config",' + escapeScript(id) + ',{"page_location":page,"page_referrer":page});' +
      'window.dataLayer.push({"gtm.start":Date.now(),event:"gtm.js","page_location":page,"page_referrer":page});' +
      'var ga=document.createElement("script");ga.async=true;ga.referrerPolicy="no-referrer";' +
      'ga.src="https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id) + '";' +
      'document.head.appendChild(ga);' +
      'var gtm=document.createElement("script");gtm.async=true;gtm.referrerPolicy="no-referrer";' +
      'gtm.src="https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(containerId) + '";' +
      'document.head.appendChild(gtm);' +
      '})();</script></head><body></body></html>';
  }

  function loadAnalytics() {
    var page = safePage();
    if (!page) return;
    window['ga-disable-' + id] = false;
    if (loaded) return;
    loaded = true;
    frame = document.createElement('iframe');
    frame.hidden = true;
    frame.tabIndex = -1;
    frame.setAttribute('aria-hidden', 'true');
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.referrerPolicy = 'no-referrer';
    frame.srcdoc = frameDocument(page);
    document.body.appendChild(frame);
  }

  function revokeAnalytics() {
    window['ga-disable-' + id] = true;
    if (frame && frame.parentNode) frame.parentNode.removeChild(frame);
    frame = null;
    loaded = false;
  }

  function saveChoice(value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      revokeAnalytics();
      if (error) error.hidden = false;
      return;
    }
    if (value === 'rejected' && loaded) {
      revokeAnalytics();
      window.location.reload();
      return;
    }
    choice = value;
    if (error) error.hidden = true;
    if (panel) panel.hidden = true;
    if (settings) settings.focus();
    if (choice === 'accepted') loadAnalytics();
  }

  if (settings) {
    settings.addEventListener('click', function () {
      panel.hidden = false;
      document.getElementById('analyticsReject').focus();
    });
    document.getElementById('analyticsReject').addEventListener('click', function () { saveChoice('rejected'); });
    document.getElementById('analyticsAccept').addEventListener('click', function () { saveChoice('accepted'); });
  }
  window.addEventListener('storage', function (event) {
    if ((event.key === key || event.key === null) && event.newValue !== choice) {
      if (event.newValue !== 'accepted') revokeAnalytics();
      window.location.reload();
    }
  });

  try {
    choice = localStorage.getItem(key);
  } catch (e) {
    if (error) error.hidden = false;
  }
  if (choice === 'accepted') loadAnalytics();
  else if (choice !== 'rejected' && panel) panel.hidden = false;
})();
