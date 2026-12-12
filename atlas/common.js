(() => {
  'use strict';
  document.documentElement.classList.add('js');
  const $ = id => document.getElementById(id);
  const more = document.querySelector('.more'), nav = $('nav'), toggle = $('hamburger');
  function menu(open) {
    nav.classList.toggle('opened', open);
    toggle.setAttribute('aria-expanded', open);
    if (!open) more.open = false;
  }
  toggle.onclick = () => {
    const open = !nav.classList.contains('opened');
    menu(open);
    if (open) nav.querySelector('a').focus();
  };
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (more.open) {
      more.open = false;
      more.querySelector('summary').focus();
    } else if (nav.classList.contains('opened')) {
      menu(false);
      toggle.focus();
    }
  });
  function outside(e) {
    if (!more.contains(e.target)) more.open = false;
    if (!nav.contains(e.target) && !toggle.contains(e.target)) menu(false);
  }
  document.addEventListener('click', outside);
  document.addEventListener('focusin', outside);
  nav.addEventListener('click', e => { if(e.target.closest('a')) menu(false); });
})();
