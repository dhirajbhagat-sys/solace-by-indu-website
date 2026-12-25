document.querySelectorAll('.menu-btn').forEach(function(b){var m=document.getElementById('menu');
b.addEventListener('click',function(){b.setAttribute('aria-expanded',m.classList.toggle('open'))});
m.querySelectorAll('a').forEach(function(a){a.addEventListener('click',function(){m.classList.remove('open')})})});

document.querySelectorAll('form[data-solace-lead]').forEach(function(f){
  var id=typeof crypto.randomUUID==='function'?crypto.randomUUID():'';
  f.addEventListener('submit',async function(e){
    e.preventDefault();var btn=f.querySelector('button[type=submit]'),msg=f.querySelector('.form-msg'),label=btn.textContent;
    if(btn.disabled)return;btn.disabled=true;btn.textContent='Sending…';if(msg)msg.hidden=true;
    try{
      var data=new URLSearchParams(new FormData(f));if(id)data.set('submission_id',id);
      var r=await fetch('/api/lead',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded','Accept':'application/json'},body:data.toString()});
      var result=await r.json();
      if(!r.ok||result.ok!==true||!['/thank-you','/journal-thanks'].includes(result.redirect))throw Error('Not accepted');
      window.location.assign(result.redirect);
    }catch(err){btn.disabled=false;btn.textContent=label;if(msg)msg.hidden=false;}
  });
});
(function(){
  var m=document.getElementById('igModal');if(!m)return;
  var slot=document.getElementById('igSlot'),close=m.querySelector('.ig-close'),lastOpen;
  function safePermalink(value){try{var u=new URL(value);return u.protocol==='https:'&&['www.instagram.com','instagram.com'].includes(u.hostname)&&/^\/(reel|p)\/[A-Za-z0-9_-]+\/?$/.test(u.pathname)?'https://www.instagram.com'+u.pathname:null;}catch(e){return null;}}
  function show(open){
    var url=safePermalink(open.getAttribute('data-ig-url'));if(!url)return;lastOpen=open;
    var block=document.createElement('blockquote');block.className='instagram-media';block.setAttribute('data-instgrm-permalink',url);block.setAttribute('data-instgrm-version','14');block.style.cssText='background:#fff;border:0;margin:0 auto;max-width:400px;width:100%';
    var anchor=document.createElement('a');anchor.href=url;anchor.target='_blank';anchor.rel='noopener noreferrer';anchor.textContent='Watch this video on Instagram';anchor.style.cssText='display:block;padding:28px 20px;text-align:center;color:#4E5C41;text-decoration:underline';block.appendChild(anchor);slot.replaceChildren(block);
    m.hidden=false;document.body.style.overflow='hidden';close.focus();
    if(window.instgrm){window.instgrm.Embeds.process();}else if(!document.getElementById('igjs')){var s=document.createElement('script');s.id='igjs';s.async=true;s.src='https://www.instagram.com/embed.js';s.onload=function(){if(window.instgrm)window.instgrm.Embeds.process();};s.onerror=function(){s.remove();};document.body.appendChild(s);}
  }
  function hide(){m.hidden=true;slot.replaceChildren();document.body.style.overflow='';if(lastOpen)lastOpen.focus();}
  document.addEventListener('click',function(e){var open=e.target.closest('[data-ig-open]');if(open)show(open);});
  close.addEventListener('click',hide);
  m.addEventListener('click',function(e){if(e.target===m)hide();});
  document.addEventListener('keydown',function(e){if(m.hidden)return;if(e.key==='Escape')hide();if(e.key==='Tab'){var focusable=[...m.querySelectorAll('button,a[href],iframe,[tabindex="0"]')].filter(function(el){return !el.hidden;});var first=focusable[0],last=focusable[focusable.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
  var feed=document.getElementById('social-feed');if(!feed)return;
  function el(tag,cls,text){var node=document.createElement(tag);if(cls)node.className=cls;if(text)node.textContent=text;return node;}
  function render(data, isDemo){
    if(!Array.isArray(data.items))return;
    var track=el('div','reel-track');track.setAttribute('aria-label','Latest Instagram Reels');track.tabIndex=0;
    data.items.slice(0,6).forEach(function(item,i){
      if(!item||item.platform!=='instagram')return;var url=safePermalink(item.permalink);if(!url&&!isDemo)return;
      var card=el('article','reel-card'),poster=el(isDemo?'div':'button','reel-poster'+(isDemo?' sample-poster sample-'+(i%3):'')),title=(typeof item.caption==='string'?item.caption.trim():'')||'Reflection from Indu';
      if(isDemo){poster.append(el('span','sample-small','SOLACE BY INDU'),el('span','sample-title',title),el('span','sample-small','SAMPLE REEL'));}else{poster.type='button';poster.setAttribute('data-ig-open','');poster.setAttribute('data-ig-url',url);poster.setAttribute('aria-haspopup','dialog');poster.setAttribute('aria-label','Watch Reel '+(i+1)+': '+title.slice(0,100));}
      if(typeof item.thumbnail==='string'){try{var u=new URL(item.thumbnail);if(u.protocol==='https:'&&(u.hostname.endsWith('.cdninstagram.com')||u.hostname.endsWith('.fbcdn.net'))){var img=el('img');img.src=u.href;img.alt='';img.loading='lazy';img.decoding='async';img.onerror=function(){img.remove();};poster.appendChild(img);}}catch(e){}}
      var play=el('span','reel-play','▶');play.setAttribute('aria-hidden','true');if(!isDemo)poster.appendChild(play);
      var caption=el('p','',title);var link=el('a','reel-link','View on Instagram');if(url){link.href=url;link.target='_blank';link.rel='noopener noreferrer';}
      card.append(poster,caption);if(!isDemo)card.append(link);track.appendChild(card);
    });
    if(!track.children.length)return;
    var controls=el('div','reel-controls'),prev=el('button','','‹'),next=el('button','','›');
    prev.type=next.type='button';prev.setAttribute('aria-label','Previous Reels');next.setAttribute('aria-label','Next Reels');controls.append(prev,next);feed.replaceChildren(track,controls);if(isDemo)feed.prepend(el('p','sample-note','Design preview — illustrative covers, not actual Instagram content.'));
    function update(){var max=track.scrollWidth-track.clientWidth;prev.disabled=track.scrollLeft<2;next.disabled=track.scrollLeft>=max-2;controls.hidden=max<3;controls.style.display=max<3?'none':'';}
    function move(dir){track.scrollBy({left:dir*track.clientWidth,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}
    prev.addEventListener('click',function(){move(-1);});next.addEventListener('click',function(){move(1);});track.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',update);
    feed.hidden=false;feed.closest('.ig-in').classList.add('feed-ready');requestAnimationFrame(update);
  }
  if(/^deploy-preview-\d+--celadon-elf-1f2c6c\.netlify\.app$/.test(location.hostname)&&new URLSearchParams(location.search).get('show-feed-preview')==='1'){render({items:['The art of slowing down','Let go of the need to be perfect','A kinder voice within','Boundaries with warmth','Notice what is already here','One small courageous step'].map(function(c){return {platform:'instagram',caption:c};})},true);return;}
  fetch('/api/social-feed',{headers:{Accept:'application/json'}}).then(function(r){if(!r.ok)throw Error('Feed unavailable');return r.json();}).then(render).catch(function(){/* Retain existing manual video and Instagram link. */});
})();
