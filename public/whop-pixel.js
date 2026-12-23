// Whop Pixel (docs.whop.com/developer/ads/pixel) for Hockey Lab's Whop company. Loads after /t.js on /lab, /academy and
// /early. Reports visits to Whop's Dashboard > Websites; Whop records checkout views and purchases on its own checkout.
// Standard events: page (every page), view_content (the sales pages), lead (the quiz email saved), initiate_checkout (a buy click).
!function(w,d,s,u,n,a,b){if(w[n])return;a=w[n]={q:[],t:+new Date,s:[],o:u,track:function(){a.q.push([+new Date].concat([].slice.call(arguments)))},setScope:function(){a.s=[].slice.call(arguments).filter(function(x){return typeof x==="string"});a.q.push([+new Date,"setScope"].concat(a.s))},scope:function(){var c=[].slice.call(arguments);return{track:function(){a.q.push([+new Date].concat([].slice.call(arguments)).concat([{__scope:c}]))}}}};b=d.createElement(s);b.async=1;b.src=u+"/s.js";d.getElementsByTagName(s)[0].parentNode.insertBefore(b,d.getElementsByTagName(s)[0])}(window,document,"script","https://t.whop.tw","whop");
(() => {
  const PLAN = "plan_PNlGI8SbMx54v", DEAL = { value: 48, currency: "USD", variant_id: PLAN };
  const track = (...args) => { try { whop.track(...args); } catch {} };
  whop.setScope("biz_1q5mDCYm5uTfvo");
  track("page");
  if (!["/lab", "/free"].includes(location.pathname)) track("view_content", DEAL);
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest('a[href^="https://whop.com/checkout/"]');
    if (a) track("initiate_checkout", { ...DEAL, variant_id: (a.href.match(/plan_[A-Za-z0-9]+/) || [PLAN])[0] });
  }, true);
  // the quiz's email form: hlTrack("email", {saved: true}) from /t.js becomes a Whop lead
  const first = window.hlTrack;
  if (first) window.hlTrack = (name, props) => { first(name, props); if (name === "email" && props && props.saved) track("lead"); };
})();
