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
const lean=ang-90; // cada cabeza, de frente a la otra
 // Los mismos ojos en las dos: los de la roja, dados vuelta (la parte curva, hacia la azul).
 const eb=eyePair(blue.x,blue.y,blue.r,90,{...v.eyes,lean}), er=eyePair(red.x,red.y,red.r,90,{...v.eyes,lean:lean+180});
 const d=(l)=>l.map(s=>s.pathData).join('');
 const cb=circle(blue.x,blue.y,blue.r),cr=circle(red.x,red.y,red.r);
 // El cartel: inclinado como el corte de las letras, negro con una línea verde adentro.
 const box='M12 18H1166L1094 616H-60Z';
 const frame=[[INK,92],[LIME,54],[INK,32]].map(([c,w])=>`<path d="${box}" fill="${INK}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`).join('');
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-110 -50 1326 732" width="1326" height="732"><g id="cartel">${frame}</g><path id="tejo" d="${d(top)}" fill="${LIME}"/><path id="futbol" d="${d(bot)}" fill="#fff"/><g id="azul"><path d="${cb.pathData}" fill="${BLUE}"/><path d="${d(eb)}" fill="#fff"/></g><g id="roja"><path d="${cr.pathData}" fill="${RED}"/><path d="${d(er)}" fill="#fff"/></g></svg>`;}
export const OJOS={eyes:{far:.4,size:.32,gap:.74,tilt:20}};
const svg=logo(OJOS);
fs.writeFileSync('../logo-tejo-futbol.svg',svg);
await sharp(Buffer.from(svg),{density:72*3}).png({compressionLevel:9}).toFile('../logo-tejo-futbol-grande.png');
await sharp(Buffer.from(svg)).png({compressionLevel:9}).toFile('../../public/logo-tejo-futbol.png');
