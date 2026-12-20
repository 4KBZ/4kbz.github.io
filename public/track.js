/*! Unified cookie-free analytics snippet for indie products (analytics-collector) */
(function () {
  var ENDPOINT = 'https://cloudbase-sh-d1gv5ic4p909e0a3c.service.tcloudbase.com/analytics/track';
  var scriptEl = document.currentScript;
  var APP = (scriptEl && scriptEl.getAttribute('data-app')) || '4kbz';
  var HOST = (location.hostname || '').toLowerCase();
  var IS_LOCAL = HOST === 'localhost' || HOST === '127.0.0.1' || HOST === '';
  var SENT_PV_KEY = '__kbz_pv_sent__';

  function getDevice() {
    var ua = navigator.userAgent || '';
    if (/ipad|tablet/i.test(ua)) return 'tablet';
    if (/mobile|iphone|android/i.test(ua)) return 'mobile';
    return 'desktop';
  }

  function getLang() {
    var path = location.pathname || '/';
    if (path === '/en' || path.indexOf('/en/') === 0) return 'en';
    return (document.documentElement.lang || navigator.language || 'zh').slice(0, 2).toLowerCase();
  }

  function send(eventName, props) {
    try {
      if (IS_LOCAL || !eventName) return;
      var sp = new URLSearchParams(location.search || '');
      var cleanProps = {};
      var label = '';
      if (props && typeof props === 'object') {
        var keys = Object.keys(props);
        for (var i = 0; i < keys.length; i++) {
          var k = keys[i];
          var v = props[k];
          if (v !== undefined && v !== null) cleanProps[k] = v;
        }
        if (typeof cleanProps.section === 'string') label = cleanProps.section;
        else if (typeof cleanProps.target === 'string') label = cleanProps.target;
        else if (typeof cleanProps.wallpaper_id === 'string') label = cleanProps.wallpaper_id;
      }

      var payload = JSON.stringify({
        app: APP,
        source: 'web',
        event: String(eventName).toLowerCase(),
        path: location.pathname || '/',
        label: label,
        props: cleanProps,
        referrer: document.referrer || '',
        utm_source: sp.get('utm_source') || '',
        utm_medium: sp.get('utm_medium') || '',
        utm_campaign: sp.get('utm_campaign') || '',
        lang: getLang(),
        device: getDevice()
      });

      if (navigator.sendBeacon) {
        var blob = new Blob([payload], { type: 'text/plain;charset=UTF-8' });
        if (navigator.sendBeacon(ENDPOINT, blob)) return;
      }
      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
        body: payload,
        keepalive: true,
        mode: 'cors'
      }).catch(function () {});
    } catch (e) {}
  }

  window.kbzTrack = send;
  // Lightweight compatibility shim so inline SEO onclick="window.umami.track(...)" routes here seamlessly
  if (!window.umami || typeof window.umami.track !== 'function') {
    window.umami = { track: send };
  }

  if (!window[SENT_PV_KEY]) {
    window[SENT_PV_KEY] = true;
    send('pageview', {});
  }
})();
