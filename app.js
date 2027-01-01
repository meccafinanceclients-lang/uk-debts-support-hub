/* UK Debt Support Hub | Progressive enhancement, no framework required. */
(function(root){
  "use strict";
  const allowed = ["utm_source","utm_medium","utm_campaign"];
  function getCampaign(search) {
    const params = new URLSearchParams(search), campaign = {};
    for (const key of allowed) {
      const raw = params.get(key);
      if(raw && /^[a-zA-Z0-9 _.-]{1,80}$/.test(raw)) campaign[key] = raw.trim();
    }
    if (!campaign.utm_source && params.has("fbclid")) campaign.utm_source = "Meta";
    return campaign;
  }
  function formatMessage(data, campaign) {
    let text = "Hello UK Debt Support Hub, I would like to enquire about debt support.";
    if(data) text += "\n\nApproximate total debt: "+data.amount+"\nDebt types: "+data.debts.join(", ")+"\nMain concern: "+data.concern+"\nLocation: "+data.location+"\n\nPlease contact me to discuss my options.";
    if(campaign && Object.keys(campaign).length) text += "\n\nCampaign: "+allowed.filter(key => campaign[key]).map(key => key.replace("utm_", "")+": "+campaign[key]).join(" | ");
    return text;
  }
  function waLink(number, text) {
    if(!/^\d{10,15}$/.test(number)) throw new Error("Invalid WhatsApp number");
    return "https://wa.me/"+number+"?text="+encodeURIComponent(text);
  }
  if (typeof module === "object" && module.exports) { module.exports = {getCampaign,formatMessage,waLink}; return; }
  const doc=root.document;
  if(!doc) return;
  doc.documentElement.classList.add("js");
  const cfg = root.UKDSH_CONFIG || {};
  const number = cfg.whatsappNumber || "447723913183";
  const campaign = getCampaign(root.location.search);
  const safeSiteUrl = cfg.siteUrl || root.location.origin+"/";
  const byId=id=>doc.getElementById(id);
  const form=byId("enquiry"), error=byId("debt-error");
  const cookie=byId("cookies"), settings=byId("cookie-settings");
  const consentKey="ukdsh-consent-v1";
  const emptyConsent={analytics:false,marketing:false};
  let consent=null, gaStarted=false, metaStarted=false;
  function readConsent(){
    try {
      const parsed=JSON.parse(root.localStorage.getItem(consentKey));
      if(parsed && typeof parsed.analytics==="boolean" && typeof parsed.marketing==="boolean") return parsed;
    }catch(e){}
    return null;
  }
  function loadScript(src){
    const script=doc.createElement("script");script.src=src;script.async=true;doc.head.appendChild(script);
  }
  function startPermittedTracking(){
    if(consent && consent.analytics && /^G-[A-Z0-9]+$/.test(cfg.gaMeasurementId||"")&&!gaStarted){
      gaStarted=true;
      root["ga-disable-"+cfg.gaMeasurementId]=false;
      root.dataLayer=root.dataLayer||[];
      root.gtag=root.gtag||function(){root.dataLayer.push(arguments)};
      root.gtag("js",new Date());
      root.gtag("config",cfg.gaMeasurementId, {send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:safeSiteUrl});
      loadScript("https://www.googletagmanager.com/gtag/js?id="+encodeURIComponent(cfg.gaMeasurementId));
    }
    if(consent&&consent.marketing&&cfg.enableMetaMeasurement===true&&/^\d{5,20}$/.test(cfg.metaPixelId||"")&&!metaStarted){
      metaStarted=true;
      if(!root.fbq){const q=function(){q.callMethod?q.callMethod.apply(q,arguments):q.queue.push(arguments)};q.queue=[];q.push=q;q.loaded=true;q.version="2.0";root.fbq=q;root._fbq=q;}
      root.fbq("set","autoConfig",false,cfg.metaPixelId);
      root.fbq("init",cfg.metaPixelId);
      loadScript("https://connect.facebook.net/en_US/fbevents.js");
    }
  }
  // Only a generic outbound click is recorded. Never send form answers or treat this as a confirmed lead.
  function trackClick(){
    if(consent&&consent.analytics&&gaStarted&&root.gtag){
      root.gtag("event","whatsapp_outbound_click",{page_location:safeSiteUrl,transport_type:"beacon"});
    }
    if(consent&&consent.marketing&&metaStarted&&root.fbq)root.fbq("trackCustom","WhatsAppOutboundClick");
  }
  function adjustCookie(){
    if(cookie.classList.contains("visible"))doc.body.style.setProperty("--cookie-height",cookie.offsetHeight+"px");
  }
  function showCookie(){
    cookie.hidden=false;cookie.classList.add("visible");doc.body.classList.add("cookie-open");
    byId("analytics-consent").checked=!!(consent&&consent.analytics);
    byId("marketing-consent").checked=!!(consent&&consent.marketing);
    adjustCookie();
  }
  function hideCookie(){
    cookie.classList.remove("visible");cookie.hidden=true;doc.body.classList.remove("cookie-open");settings.classList.remove("open");byId("manage").setAttribute("aria-expanded","false");
  }
  function eraseOptionalCookies(){
    const domains=["",root.location.hostname, "."+root.location.hostname.replace(/^www\./,"")];
    doc.cookie.split(";").forEach(part=>{
      const n=part.split("=")[0].trim();
      if(/^(?:_ga(?:_|$)|_gid$|_gat(?:_|$)|_fbp$|_fbc$)/.test(n))domains.forEach(domain=>{
        doc.cookie=n+"=; Max-Age=0; path=/"+(domain?"; domain="+domain:"")+"; SameSite=Lax";
      });
    });
  }
  function save(next){
    const prior=consent||emptyConsent;
    const revoked=(prior.analytics&&!next.analytics)||(prior.marketing&&!next.marketing);
    consent=next;
    let saved=false;
    try{root.localStorage.setItem(consentKey,JSON.stringify(next));saved=true}catch(e){}
    if(!next.analytics&&cfg.gaMeasurementId)root["ga-disable-"+cfg.gaMeasurementId]=true;
    if(!next.marketing&&metaStarted&&root.fbq)root.fbq("consent","revoke");
    if(revoked)eraseOptionalCookies();
    hideCookie();
    if(revoked&&(gaStarted||metaStarted)&&saved){root.location.reload();return;}
    startPermittedTracking();
  }
  byId("accept").addEventListener("click",()=>save({analytics:true,marketing:true}));
  byId("decline").addEventListener("click",()=>save({analytics:false,marketing:false}));
  byId("save-consent").addEventListener("click",()=>save({analytics:byId("analytics-consent").checked,marketing:byId("marketing-consent").checked}));
  byId("manage").addEventListener("click",()=>{
    const open=settings.classList.toggle("open");byId("manage").setAttribute("aria-expanded",String(open));adjustCookie();
  });
  byId("cookie-reopen").addEventListener("click",()=>{showCookie();byId("manage").focus()});
  root.addEventListener("resize",adjustCookie);
  if("ResizeObserver" in root)new ResizeObserver(adjustCookie).observe(cookie);
  consent=readConsent();if(consent)startPermittedTracking();else showCookie();
  // A user's explicit click opens WhatsApp; it cannot send the message automatically.
  form.addEventListener("submit",function(e){
    e.preventDefault();
    const debts=Array.from(form.querySelectorAll('input[name="debts"]:checked'),el=>el.value);
    if(!debts.length){error.classList.add("show");form.querySelector('input[name="debts"]').focus();return;}
    error.classList.remove("show");
    const data={amount:byId("amount").value,debts,concern:byId("concern").value,location:byId("location").value};
    if(!data.amount||!data.concern||!data.location){form.reportValidity();return;}
    trackClick();root.location.assign(waLink(number,formatMessage(data,campaign)));
  });
  form.addEventListener("change",function(){if(form.querySelector('input[name="debts"]:checked'))error.classList.remove("show")});
  form.querySelector('button[type="submit"]').disabled=false;
  doc.querySelectorAll("[data-wa]").forEach(el=>{
    el.href=waLink(number,formatMessage(null,campaign));
    el.addEventListener("click",trackClick);
  });
  const privacy=byId("privacy");let lastFocus=null;
  function closePrivacy(){privacy.hidden=true;privacy.classList.remove("open");if(lastFocus)lastFocus.focus();}
  doc.querySelectorAll("[data-privacy]").forEach(button=>button.addEventListener("click",()=>{
    lastFocus=button;privacy.hidden=false;privacy.classList.add("open");byId("privacy-close").focus();
  }));
  byId("privacy-close").addEventListener("click",closePrivacy);
  privacy.addEventListener("click",e=>{if(e.target===privacy)closePrivacy()});
  doc.addEventListener("keydown",e=>{
    if(!privacy.classList.contains("open"))return;
    if(e.key==="Escape")closePrivacy();
    if(e.key==="Tab"){
      const focusable=Array.from(privacy.querySelectorAll("a[href],button:not([disabled])"));
      const first=focusable[0],last=focusable[focusable.length-1];
      if(e.shiftKey&&doc.activeElement===first){e.preventDefault();last.focus()}
      else if(!e.shiftKey&&doc.activeElement===last){e.preventDefault();first.focus()}
    }
  });
  byId("year").textContent=String(Math.max(2027,new Date().getFullYear()));
})(typeof window!=="undefined"?window:globalThis);
