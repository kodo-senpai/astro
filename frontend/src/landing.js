// Landing page: mobile nav, PWA install prompt, smooth reveal on scroll.
import './styles/landing.css';
import './styles/landing2.css';

const nav = document.getElementById('lpNav');
const toggle = document.getElementById('lpNavToggle');
const links = document.getElementById('lpNavLinks');

if (toggle && links) {
  toggle.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.innerHTML = open ? '✕' : '☰';
  });
  links.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => {
    links.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.innerHTML = '☰';
  }));
}
window.addEventListener('scroll', () => { nav?.classList.toggle('scrolled', window.scrollY > 12); }, { passive: true });

// PWA install prompt
let installPrompt = null;
const installBtns = [...document.querySelectorAll('[data-install-pwa]')];
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installPrompt = e;
  installBtns.forEach((b) => { b.hidden = false; });
});
installBtns.forEach((btn) => btn.addEventListener('click', async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  try { await installPrompt.userChoice; } catch (_e) { /* ignore */ }
  installPrompt = null;
  installBtns.forEach((b) => { b.hidden = true; });
}));
window.addEventListener('appinstalled', () => { installBtns.forEach((b) => { b.hidden = true; }); });

// Reveal-on-scroll (cheap: IntersectionObserver + opacity/transform only)
const revealEls = document.querySelectorAll('.lp-reveal');
if ('IntersectionObserver' in window && revealEls.length) {
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) { entry.target.classList.add('in'); io.unobserve(entry.target); }
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
  revealEls.forEach((el) => io.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add('in'));
}
const yearEl = document.getElementById('lpYear');
if (yearEl) yearEl.textContent = String(new Date().getFullYear());
