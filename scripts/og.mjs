// Renders media/og.jpg (link preview) and media/icon.png from the bolt logo. Needs the local server on 4340.
import sharp from 'sharp';import fs from 'fs';import {open,wait} from './lib.mjs';
const {b,g}=await open({w:1200,h:630});await g.goto('http://localhost:4340/');await wait(2500);await g.focus('.plug');await g.keyboard.press('Enter');await wait(5000);
await g.addStyleTag({content:'body *{visibility:hidden!important}canvas{visibility:visible!important}'});await wait(400);
const bg=await g.screenshot({type:'png'});const svg=f=>Buffer.from(fs.readFileSync(`brand/logos4/${f}.svg`));
const logo=await sharp(svg('27-strike-dark'),{density:300}).resize(340).png().toBuffer();
await sharp(bg).resize(1200,630,{fit:'cover'}).composite([{input:logo,left:44,top:36}]).jpeg({quality:88}).toFile('media/og.jpg');
await sharp({create:{width:512,height:512,channels:3,background:'#101418'}}).composite([{input:await sharp(svg('23-bolt-dark'),{density:300}).resize(400,400,{fit:'inside'}).png().toBuffer()}]).png().toFile('media/icon.png');
await b.close();process.exit(0);
