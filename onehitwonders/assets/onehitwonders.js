// Animations are opt-in, and can be stopped at any time.
document.querySelectorAll('[data-movie]').forEach(button=>{
  button.addEventListener('click',()=>{
    const wasPlaying=button.getAttribute('aria-pressed')==='true';
    if(wasPlaying) button.nextElementSibling.remove();
    else {
      const img=new Image();
      img.alt=button.dataset.alt;
      img.src=button.dataset.movie;
      button.after(img);
    }
    button.setAttribute('aria-pressed',!wasPlaying);
    button.textContent=wasPlaying?'▶ Play transit animation':'■ Stop animation';
  });
});