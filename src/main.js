import '@fontsource-variable/inter';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/jetbrains-mono';
import './style.css';

/* the coin faces are drawn on a canvas, so the fonts must be loaded before the 3D scene starts */
await Promise.all([
  document.fonts.load('700 20px "Inter Variable"'),
  document.fonts.load('800 20px "Bricolage Grotesque Variable"'),
  document.fonts.load('600 20px "JetBrains Mono Variable"'),
]).catch(() => {});

await import('./scene3d.js');
await import('./app.js');
addEventListener('scroll', () => document.documentElement.classList.toggle('scrolled', scrollY > 8), { passive: true });
