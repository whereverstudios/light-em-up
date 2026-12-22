import {open,wait} from './lib.mjs';import sharp from 'sharp';
const run=async(tag,o)=>{const {b,g,log}=await open(o);await g.goto('http://localhost:4340/',{waitUntil:'load'});await wait(1500);await g.screenshot({path:`shots/${tag}-0.png`});
 await g.evaluate(()=>__leu.ignite());await wait(4200);await g.screenshot({path:`shots/${tag}-1.png`});
 const H=await g.evaluate(()=>document.documentElement.scrollHeight),vh=o.h;let k=2;const fr=[];
 for(let y=vh*.9;y<H;y+=vh*.92){await g.evaluate(y=>scrollTo({top:y,behavior:'instant'}),y);await wait(1300);fr.push(await sharp(await g.screenshot()).resize({width:o.m?300:900}).toBuffer());}
 const m=await sharp(fr[0]).metadata(),c=o.m?6:2;const per=o.m?18:6;for(let p=0;p*per<fr.length;p++){const s=fr.slice(p*per,p*per+per);await sharp({create:{width:c*m.width+(c-1)*8,height:Math.ceil(s.length/c)*(m.height+8),channels:3,background:'#f0f'}}).composite(s.map((x,i)=>({input:x,left:(i%c)*(m.width+8),top:Math.floor(i/c)*(m.height+8)}))).jpeg({quality:84}).toFile(`shots/${tag}-p${p}.jpg`);}
 console.log(tag,'H',H,'frames',fr.length,'overflow',await g.evaluate(()=>document.documentElement.scrollWidth-innerWidth),'broken',await g.evaluate(()=>[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src)),'dash',await g.evaluate(()=>(document.body.innerText.match(/\u2014/g)||[]).length),log.join('|'));await b.close();};
await Promise.all([run('d',{w:1440,h:900}),run('m',{w:390,h:844,d:2,m:1})]);
process.exit(0);
