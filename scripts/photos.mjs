import sharp from 'sharp';const S=process.argv[2],ig=S+'/ig/',m='media/';
const j=[[0,'red-aspen'],[2,'stone-tower-home'],[4,'wrapped-pines'],[5,'mountain-lodge-snow'],[6,'grand-steps'],[13,'crew-chimney'],[15,'brewery'],[19,'garden-path'],[20,'gold-lodge'],[27,'dusk-driveway'],[28,'ladder-pine'],[29,'reindeer-yard']];
await Promise.all([...j.map(([n,k])=>sharp(ig+n+'.jpg').webp({quality:80}).toFile(m+k+'.webp')),
 sharp(ig+'16.jpg').webp({quality:82}).toFile(m+'cabin-spectrum.webp'),
 sharp(ig+'14.jpg').extract({left:102,top:131,width:790,height:790}).resize(1080,1080).webp({quality:82}).toFile(m+'cabin-red.webp'),
 sharp(S+'/site/steve.jpg').extract({left:336,top:62,width:300,height:375}).resize(720,900,{kernel:'lanczos3'}).webp({quality:84}).toFile(m+'steve.webp')]);
await sharp(await sharp('media/cabin-red.webp').resize(500).toBuffer()).extend({right:1000,background:'#000'}).composite([{input:await sharp('media/cabin-spectrum.webp').resize(500).toBuffer(),left:500,top:0},{input:await sharp('media/steve.webp').resize(400,500).toBuffer(),left:1000,top:0}]).jpeg().toFile('shots/crops.jpg');
for(const [f,x] of [['cabin-red',556],['cabin-spectrum',532]]){const p=`media/${f}.webp`,b=await sharp(p).toBuffer(),r={left:x,top:726,width:66,height:40};await sharp(b).composite([{input:await sharp(b).extract(r).blur(9).toBuffer(),left:r.left,top:r.top}]).webp({quality:84}).toFile(p);}
await sharp(await sharp('media/ladder-pine.webp').resize(900).toBuffer()).webp({quality:68}).toFile('media/ladder-pine.webp');
