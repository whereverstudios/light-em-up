import sharp from 'sharp';import fs from 'fs';
const d=process.argv[2];const f=fs.readdirSync(d).filter(x=>x.endsWith('.jpg')).sort((a,b)=>parseInt(a)-parseInt(b));
const c=await Promise.all(f.map(async(x,i)=>({input:await sharp(d+'/'+x).resize(380,380,{fit:'contain'}).composite([{input:Buffer.from(`<svg width="60" height="30"><rect width="60" height="30" fill="#000"/><text x="5" y="23" font-size="22" fill="#fff">${parseInt(x)}</text></svg>`),gravity:'northwest'}]).toBuffer(),left:(i%5)*380,top:Math.floor(i/5)*380})));
await sharp({create:{width:1900,height:1140,channels:3,background:'#000'}}).composite(c).jpeg().toFile(process.argv[3]);
