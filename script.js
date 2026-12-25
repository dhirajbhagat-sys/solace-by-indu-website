document.querySelectorAll('.menu-btn').forEach(function(b){var m=document.getElementById('menu');
b.addEventListener('click',function(){b.setAttribute('aria-expanded',m.classList.toggle('open'))});
m.querySelectorAll('a').forEach(function(a){a.addEventListener('click',function(){m.classList.remove('open')})})});

// Forms submit natively to Netlify; success pages are set in the form actions.
(function(){
  var open=document.querySelector('[data-ig-open]'),m=document.getElementById('igModal');if(!open||!m)return;
  var slot=document.getElementById('igSlot'),close=m.querySelector('.ig-close'),url=open.getAttribute('data-ig-url');
  function show(){
    slot.innerHTML='<blockquote class="instagram-media" data-instgrm-permalink="'+url+'" data-instgrm-version="14" style="background:#fff;border:0;margin:0 auto;max-width:400px;min-width:280px;padding:0;width:100%"><a href="'+url+'" target="_blank" rel="noopener" style="display:block;padding:28px 20px;text-align:center;color:#4E5C41;text-decoration:underline">Watch this video on Instagram</a></blockquote>';
    if(window.instgrm){window.instgrm.Embeds.process();}else if(!document.getElementById('igjs')){var s=document.createElement('script');s.id='igjs';s.async=true;s.src='https://www.instagram.com/embed.js';document.body.appendChild(s);}
    m.hidden=false;document.body.style.overflow='hidden';close.focus();
  }
  function hide(){m.hidden=true;slot.innerHTML='';document.body.style.overflow='';open.focus();}
  open.addEventListener('click',show);close.addEventListener('click',hide);
  m.addEventListener('click',function(e){if(e.target===m)hide();});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!m.hidden)hide();});
})();
