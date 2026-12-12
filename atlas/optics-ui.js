(function(){
  'use strict';
  const $=id=>document.getElementById(id),html=document.documentElement;
  const Physics = { pages: {}, register(key, fn) { this.pages[key] = fn; } };
  window.Physics = Physics;
  const dlg = $('physics');
  document.addEventListener('click', e => {
    const b = e.target.closest('.physics-open'); if (!b) return;
    const fn = Physics.pages[b.dataset.physics]; if (!fn) return;
    $('physics-title').textContent = fn.title || 'The physics';
    $('physics-body').innerHTML = typeof fn === 'function' ? fn() : fn.html();
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    $('physics-close').focus();
  });
  $('physics-close').onclick = () => dlg.close();
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });


  // ---------------- AO cold open ----------------
})();
