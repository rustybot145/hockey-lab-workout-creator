const assert = require('node:assert/strict'),fs=require('fs'),serve=require('./api/launch');
const real=Date.now;
for(const page of ['academy','lab']) for(const delta of [-1,0,1]){
 Date.now=()=>Date.parse('2026-12-20T20:00:00Z')+delta;
 serve({query:{page}},{setHeader(){},status(x){assert.equal(x,200);return this},end(buf){
 const html=buf.toString();assert.equal(html.includes('data-join'),delta<0);
 if(delta>=0)assert(!html.includes('plan_yQmjWHWCYmrJB')); // first-30 checkout is the Academy + Warm-up plan
 if(page==='academy')assert.equal(html.split('href="https://whop.com/checkout/plan_PNlGI8SbMx54v"').length-1,delta<0?0:3);
 }});
}
Date.now=real;console.log('launch timing OK');
