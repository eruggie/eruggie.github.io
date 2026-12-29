(async () => {
  const counter = document.querySelector('#visit-counter');
  if (!counter) return;

  const liveOrigin = 'https://eruggie.github.io';
  const live = location.origin === liveOrigin;
  const preview = ['localhost', '127.0.0.1'].includes(location.hostname);
  if (!live && !preview) return;

  const params = new URLSearchParams(location.search);
  const maintenance = params.get('maintenance');
  let excluded = maintenance === '1' || maintenance === '0';
  if (live) {
    try {
      if (maintenance === '1') localStorage.setItem('webanalytics-maintenance', '1');
      if (maintenance === '0') localStorage.removeItem('webanalytics-maintenance');
      excluded ||= localStorage.getItem('webanalytics-maintenance') === '1';
    } catch {
      // The query parameter still excludes the current navigation.
    }
  }

  // Local preview uses an isolated database. Ordinary development visits only read it.
  const test = preview && params.get('counter-test') === '1';
  const endpoint = live
    ? 'https://ruge.eu.pythonanywhere.com/api/visits'
    : '/api/visits';
  const method = (live && !excluded) || test ? 'POST' : 'GET';

  try {
    const response = await fetch(endpoint, { method, cache: 'no-store', credentials: 'omit' });
    if (!response.ok) return;
    const { total } = await response.json();
    if (!Number.isSafeInteger(total) || total < 0) return;
    const number = counter.querySelector('output');
    number.value = new Intl.NumberFormat(document.documentElement.lang).format(total);
    if (preview) number.value += ' (test)';
    counter.hidden = false;
  } catch {
    // Statistics must never block the homepage.
  }
})();
