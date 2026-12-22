import p from 'puppeteer-core';
export const open=async(o={})=>{const b=await p.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--hide-scrollbars']});
 const g=await b.newPage();await g.setViewport({width:o.w||1440,height:o.h||900,deviceScaleFactor:o.d||1,isMobile:!!o.m,hasTouch:!!o.m});if(!o.reduced)await g.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'no-preference'}]);else await g.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
 const log=[];g.on('console',m=>['error','warning'].includes(m.type())&&log.push(m.text().slice(0,900)));g.on('pageerror',e=>log.push('PAGEERR '+e.message));return{b,g,log};};
export const wait=ms=>new Promise(r=>setTimeout(r,ms));
