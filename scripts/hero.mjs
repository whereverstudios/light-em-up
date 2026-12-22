// Hero screenshots, lights off and on, at a few window sizes. node scripts/hero.mjs [quick]
import {open,wait} from './lib.mjs';const S=[[1440,900],[390,844],[1920,1080],[1100,700]].slice(0,process.argv[2]?2:4);
for(const [w,h] of S){const {b,g,log}=await open({w,h});await g.goto('http://localhost:4340/');await wait(2500);await g.screenshot({path:`shots/h-${w}-off.png`});await g.focus('.plug');await g.keyboard.press('Enter');await wait(4000);await g.screenshot({path:`shots/h-${w}-on.png`});console.log(w,log.join('|'));await b.close()}process.exit(0)
