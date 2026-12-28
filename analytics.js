/* Solace by Indu — consent-gated analytics foundation.
   Fill with business-owned IDs only. Prefer GTM when both are supplied.
   No vendor scripts, cookies or event transmission while unconfigured or declined. */
(function () {
  "use strict";
  var config = { gtmId: "", ga4Id: "" };
  var gtm = /^GTM-[A-Z0-9]+$/.test(config.gtmId) ? config.gtmId : "";
  var ga = /^G-[A-Z0-9]+$/.test(config.ga4Id) ? config.ga4Id : "";
  if ((!gtm && !ga) || location.hostname !== "solacebyindu.com") return;
  var key = "solace_analytics_consent_v1", pendingKey = "solace_pending_form_v1";
  var active = false, loaded = false, sentPage = false;
  var consent = null;
  function read(key, session) { try { return (session ? sessionStorage : localStorage).getItem(key); } catch (_) { return null; } }
  function put(key, value, session) { try { (session ? sessionStorage : localStorage).setItem(key, value); } catch (_) {} }
  function remove(key, session) { try { (session ? sessionStorage : localStorage).removeItem(key); } catch (_) {} }
  consent = read(key);
  var route = location.pathname.replace(/\/index\.html$/i, "/").replace(/\.html$/i,"").replace(/\/$/,"") || "/";
  var knownPages = ["/","/about","/journey","/relationship-coaching","/confidence-coaching","/contact","/gratitude-journal","/connect","/thank-you","/journal-thanks"];
  var page = knownPages.indexOf(route) >= 0 ? route : "/other";
  var safeLocation = location.origin + page;
  var referrer = ""; try { if (document.referrer) referrer = new URL(document.referrer).origin; } catch (_) {}
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  function updateConsent(value) {
    gtag("consent", "update", {analytics_storage:value,ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});
  }
  gtag("consent","default",{analytics_storage:"denied",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});
  function event(name, params) {
    if (!active) return;
    var safe = Object.assign({page_path: page, page_location:safeLocation, page_referrer:referrer}, params || {});
    if (gtm) window.dataLayer.push(Object.assign({event: name}, safe));
    else gtag("event",name,safe);
  }
  function loadTag() {
    if (loaded) return;
    loaded = true;
    var script = document.createElement("script"); script.async = true;
    if (gtm) {
      window.dataLayer.push({"gtm.start": Date.now(), event:"gtm.js"});
      script.src = "https://www.googletagmanager.com/gtm.js?id="+gtm;
    } else {
      gtag("js",new Date());
      gtag("config",ga,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:safeLocation,page_referrer:referrer});
      script.src = "https://www.googletagmanager.com/gtag/js?id="+ga;
    }
    document.head.appendChild(script);
  }
  function activate() {
    active=true; updateConsent("granted"); loadTag();
    if (!sentPage) { sentPage=true; event(gtm?"solace_page_view":"page_view"); if(page==="/gratitude-journal") event("journal_view"); }
    var pending = read(pendingKey,true);
    if (pending) {
      try {
        var p=JSON.parse(pending);
        if (Date.now()-p.at < 15*60*1000 &&
          ((p.type==="enquiry" && page==="/thank-you") || (p.type==="journal" && page==="/journal-thanks"))) {
          remove(pendingKey,true); event("generate_lead",{lead_type:p.type});
        }
      } catch (_) { remove(pendingKey,true); }
    }
  }
  document.addEventListener("submit",function(e){
    if (!active) return;
    var form=e.target, name=form && form.getAttribute && form.getAttribute("name");
    if (name==="enquiry" || name==="journal") put(pendingKey,JSON.stringify({type:name,at:Date.now()}),true);
  });
  document.addEventListener("click",function(e){
    if (!active) return;
    var a=e.target && e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    var raw=a.getAttribute("href")||"", url; 
    if (raw.indexOf("tel:")===0 || raw.indexOf("mailto:")===0) {event("contact_click",{contact_method:raw.indexOf("tel:")===0?"phone":"email"});return;}
    try {url=new URL(raw,location.href);} catch (_) {return;}
    var host=url.hostname.toLowerCase(), path=url.pathname;
    if(host==="cal.id" || host==="cal.com") event("booking_click");
    else if(host==="chat.whatsapp.com") event("community_click");
    else if(host==="wa.me" || host==="api.whatsapp.com") event("whatsapp_click");
    else if(host==="instagram.com" || host==="www.instagram.com") event("social_click",{platform:"instagram"});
    else if(host==="youtube.com" || host==="www.youtube.com") event("social_click",{platform:"youtube"});
    else if(host==="facebook.com" || host==="www.facebook.com") event("social_click",{platform:"facebook"});
    else if(host==="threads.com" || host==="www.threads.com" || host==="threads.net" || host==="www.threads.net") event("social_click",{platform:"threads"});
    else if(host===location.hostname && path.replace(/\.html$/,"").replace(/\/$/,"")==="/gratitude-journal") event("journal_click");
  });
  function createUI() {
    var style=document.createElement("style");
    style.textContent=".solace-privacy-button{position:fixed;bottom:12px;left:12px;z-index:10000;background:#fffdf9;color:#4e5c41;border:1px solid #c7cfbe;border-radius:7px;padding:8px 12px;font:14px Arial,sans-serif;cursor:pointer}.solace-privacy-panel{position:fixed;z-index:10001;bottom:52px;left:12px;right:12px;max-width:430px;background:#fffdf9;border:1px solid #e3dbd0;border-radius:12px;box-shadow:0 6px 35px #37402f22;padding:18px;color:#37402f;font:15px/1.5 Arial,sans-serif}.solace-privacy-panel p{margin:0 0 10px;color:#37402f}.solace-privacy-panel button{font:inherit;padding:10px 15px;border-radius:6px;border:1px solid #4e5c41;background:#fffdf9;color:#4e5c41;cursor:pointer}.solace-privacy-panel button.accept{background:#4e5c41;color:#fff}.solace-privacy-panel .actions{display:flex;gap:8px;flex-wrap:wrap}.solace-privacy-panel[hidden]{display:none!important}";
    document.head.appendChild(style);
    var button=document.createElement("button");button.type="button";button.className="solace-privacy-button";button.textContent="Privacy settings";button.setAttribute("aria-controls","solace-privacy-panel");
    var panel=document.createElement("section");panel.id="solace-privacy-panel";panel.className="solace-privacy-panel";panel.setAttribute("aria-label","Analytics preferences");
    panel.innerHTML='<p><strong>Analytics preferences</strong></p><p>With your permission, we use analytics to understand how this website is used. You can decline and still use all website features.</p><div class="actions"><button type="button" class="accept">Allow analytics</button><button type="button" class="decline">Decline analytics</button></div>';
    function show(visible){panel.hidden=!visible;button.setAttribute("aria-expanded",String(visible));}
    function choose(value){consent=value;put(key,value);show(false);if(value==="granted"){activate();}else{active=false;updateConsent("denied");remove(pendingKey,true);if(loaded){location.reload();}}button.focus();}
    button.addEventListener("click",function(){show(panel.hidden);if(!panel.hidden)panel.querySelector("button").focus();});
    panel.querySelector(".accept").addEventListener("click",function(){choose("granted");});
    panel.querySelector(".decline").addEventListener("click",function(){choose("denied");});
    document.body.appendChild(panel);document.body.appendChild(button);show(consent!=="granted" && consent!=="denied");
  }
  if (consent==="granted") activate();
  if (document.readyState==="loading") document.addEventListener("DOMContentLoaded",createUI);else createUI();
})();
