import { G, paper, P, U, S, eyePair } from './letras.mjs'; import fs from 'fs'; import { createRequire } from 'module';
const sharp=createRequire(import.meta.url)('sharp'); // el del juego
const INK='#16181d',LIME='#c6f135',BLUE='#4a7dff',RED='#ff5470';
const L=44,R=1062; // los dos renglones, del mismo borde izquierdo al mismo borde derecho
const place=(ch,x,y,k)=>{const c=G[ch].shape.clone();c.scale(k,new paper.Point(0,0));c.translate(new paper.Point(x,y));return c;};
const circle=(x,y,r)=>new paper.CompoundPath({children:[new paper.Path.Circle(new paper.Point(x,y),r)]});
export function logo(v){
 // Arriba: TEJ + la cabecita azul. Las medidas son las del logo de siempre.
 const top=[place('T',44,48,1),place('E',316,48,1),place('J',528,48,1)]; const blue={x:R-156,y:200,r:156};
 // Abajo: se estira apenas para terminar justo donde termina la azul.
 const y2=374,k=.71; const seq=[['F',0],['Ú',142],['T',304.5],['B',497]]; 
 const bot=seq.map(([c,x])=>place(c,L+x,y2,k)); const red={x:812,y:y2+106.5,r:111};
 const Lw=183*k; bot.push(place('L',R-Lw,y2,k));
 const ang=Math.atan2(red.y-blue.y,red.x-blue.x)*180/Math.PI;
 const lean=ang-90; // cada cabeza, inclinada de frente a la otra
 const eb=eyePair(blue.x,blue.y,blue.r,90,{lean,...v.eyesBlue}), er=eyePair(red.x,red.y,red.r,270,{lean,...v.eyesRed});
 const d=(l)=>l.map(s=>s.pathData).join('');
 const cb=circle(blue.x,blue.y,blue.r),cr=circle(red.x,red.y,red.r); const all=d([...top,...bot,cb,cr]);
 const u={x:Math.cos(ang*Math.PI/180),y:Math.sin(ang*Math.PI/180)};
 const pupils=(b,eyes,dir,size)=>eyes.map((e)=>{const c=e.bounds.center,r=b.r*size;const p=circle(c.x+u.x*dir*b.r*v.shift,c.y+u.y*dir*b.r*v.shift,r).intersect(e);return `<path d="${p.pathData}" fill="${INK}"/>`;}).join('');
 const outline=[0,20].map(o=>`<path transform="translate(0 ${o})" d="${all}" stroke="${INK}" stroke-width="64" stroke-linejoin="round" fill="${INK}"/>`).join('')+`<path d="M122 100H740V300H900V360H1000V430H1030V639H44V380H122Z" fill="${INK}"/>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1106 660" width="1106" height="660"><g id="borde">${outline}</g><path id="tejo" d="${d(top)}" fill="${LIME}"/><path id="futbol" d="${d(bot)}" fill="#fff"/><g id="azul"><path d="${cb.pathData}" fill="${BLUE}"/><path d="${d(eb)}" fill="#fff"/>${pupils(blue,eb,1,v.pb)}</g><g id="roja"><path d="${cr.pathData}" fill="${RED}"/><path d="${d(er)}" fill="#fff"/>${pupils(red,er,-1,v.pr)}</g></svg>`;}
export const OJOS={shift:.05,pb:.13,pr:.15,eyesBlue:{far:.46,size:.32,gap:.72,tilt:24},eyesRed:{far:.4,size:.34,gap:.76,tilt:24}};
const svg=logo(OJOS);
fs.writeFileSync('../logo-tejo-futbol.svg',svg);
await sharp(Buffer.from(svg),{density:72*4}).png({compressionLevel:9}).toFile('../logo-tejo-futbol-grande.png');
await sharp(Buffer.from(svg)).png({compressionLevel:9}).toFile('../../public/logo-tejo-futbol.png');
