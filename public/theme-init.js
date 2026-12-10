// Set light/dark before the first paint (its own file so the page can ban inline scripts).
try {
  var t = localStorage.getItem('hometide-theme');
  if (t === 'dark' || (t !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches)) document.documentElement.classList.add('dark');
} catch (e) {}
