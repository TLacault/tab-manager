// Paint the right theme before Vue mounts: no flash.
try {
  const t = localStorage.getItem('yatm.theme');
  const light = t === 'light' || ((!t || t === 'system') && matchMedia('(prefers-color-scheme: light)').matches);
  if (light) document.documentElement.dataset.theme = 'light';
} catch {}
