import sharp from 'sharp';import fs from 'fs';
const D='brand/logos/',keys=fs.readdirSync(D).filter(f=>f.endsWith('-dark.svg')).map(f=>f.replace('-dark.svg','')).filter(k=>!process.argv[2]||process.argv[2].split(',').some(q=>k.includes(q)));
const C=process.argv[2]?700:440,comp=[];let i=0;
for(const k of keys){for(const [j,[v,bg]] of [['dark','#0B1016'],['light','#F4EEE2'],['mono','#EE2B24']].entries()){
 let s=fs.readFileSync(D+k+'-'+v+'.svg','utf8').replaceAll('currentColor','#FFF3DB');
 const im=await sharp(Buffer.from(s),{density:200}).resize(C-60,C-60,{fit:'inside'}).toBuffer();
 const t=await sharp({create:{width:C,height:C,channels:3,background:bg}}).composite([{input:im}]).png().toBuffer();
 const col=process.argv[2]?j:(i%2)*3+j,row=process.argv[2]?i:Math.floor(i/2);comp.push({input:t,left:col*C,top:row*C});}i++;}
const cols=process.argv[2]?3:6,rows=process.argv[2]?i:Math.ceil(i/2);
await sharp({create:{width:C*cols,height:C*rows,channels:3,background:'#000'}}).composite(comp).jpeg({quality:88}).toFile('shots/logos.jpg');
