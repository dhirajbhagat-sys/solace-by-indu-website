/* Solace by Indu website events. No submitted personal information is read or sent. */
(function () {
  'use strict';
  window.dataLayer = window.dataLayer || [];
  var pendingKey = 'solace_pending_form';
  function push(name, details) {
    window.dataLayer.push(Object.assign({event: name}, details || {}));
  }
  document.addEventListener('click', function (event) {
    var link = event.target && event.target.closest && event.target.closest('a[href]');
    if (!link) return;
    var url;
    try { url = new URL(link.getAttribute('href'), location.href); } catch (_) { return; }
    var host = url.hostname.toLowerCase();
    if (url.protocol === 'mailto:') push('email_click');
    else if (url.protocol === 'tel:') push('phone_click');
    else if (host === 'chat.whatsapp.com') push('whatsapp_community_click');
    else if (host === 'wa.me' || host === 'api.whatsapp.com' || host === 'web.whatsapp.com') push('whatsapp_click');
    else if (host === 'cal.id') push('appointment_booking_click');
    else if (url.origin === location.origin && url.pathname.replace(/\.html$|\/$/g, '') === '/contact' && url.hash === '#enquiry-form') push('enquiry_click');
  }, true);
  document.addEventListener('submit', function (event) {
    var form = event.target;
    if (!form || !['enquiry', 'journal'].includes(form.getAttribute('name'))) return;
    // Native valid submissions are followed by the existing Netlify success page.
    try { sessionStorage.setItem(pendingKey, JSON.stringify({kind: form.getAttribute('name'), at: Date.now()})); } catch (_) {}
  }, true);
  var path = location.pathname.replace(/\.html$|\/$/g, '');
  var expected = path === '/thank-you' ? 'enquiry' : path === '/journal-thanks' ? 'journal' : null;
  if (expected) {
    try {
      var pending = JSON.parse(sessionStorage.getItem(pendingKey) || 'null');
      if (pending && pending.kind === expected && Date.now() - pending.at < 30 * 60 * 1000) {
        sessionStorage.removeItem(pendingKey);
        push(expected === 'enquiry' ? 'generate_lead' : 'journal_request');
      }
    } catch (_) {}
  }
})();
