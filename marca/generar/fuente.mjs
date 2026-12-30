import { G, paper } from './letras.mjs'; import fs from 'fs'; import { createRequire } from 'module'; const require=createRequire(import.meta.url);
const svg2ttf=require('svg2ttf'),opentype=require('opentype.js');
const K=700/300, AIR=3; // AIR: aire de más a cada lado, para que no se toquen en chico
 const chars=Object.keys(G); const lower=(c)=>{const l=c.toLowerCase();return l!==c&&l.length===1&&!G[l]?l:null;};
const esc=(c)=>`&#${c.codePointAt(0)};`; const list=[];
for(const ch of chars){const {shape,sb}=G[ch];const c=shape.clone();c.reorient(true,true);c.scale(K,-K,new paper.Point(0,0));c.translate(new paper.Point((sb[0]+AIR)*K,700));const adv=Math.round((shape.bounds.right+sb[0]+sb[1]+AIR*2)*K);const d=c.pathData;for(const u of [ch,lower(ch)].filter(Boolean))list.push({u,d,adv});}
const svg=`<svg xmlns="http://www.w3.org/2000/svg"><defs><font id="TejoFutbol" horiz-adv-x="500"><font-face font-family="Tejo Futbol" font-weight="900" units-per-em="1000" ascent="800" descent="-200"/><missing-glyph horiz-adv-x="400" d="M40 0H360V700H40Z"/><glyph unicode=" " glyph-name="space" horiz-adv-x="210" d=""/><glyph unicode="&#160;" glyph-name="nbsp" horiz-adv-x="210" d=""/>${list.map(g=>`<glyph unicode="${esc(g.u)}" glyph-name="uni${g.u.codePointAt(0).toString(16).toUpperCase().padStart(4,'0')}" horiz-adv-x="${g.adv}" d="${g.d}"/>`).join('')}</font></defs></svg>`;
let ttf=Buffer.from(svg2ttf(svg,{version:'1.0',description:'Letra del logo de Tejo Fútbol',copyright:'Lagartija Studio, 2026'}).buffer);
const f=opentype.parse(ttf.buffer.slice(ttf.byteOffset,ttf.byteOffset+ttf.length)); const gid=(c)=>f.charToGlyphIndex(c);
// Pares que quedaban con demasiado aire (kerning).
const pairs={AV:-62,VA:-62,AY:-66,YA:-66,AT:-62,TA:-62,AW:-46,WA:-46,LT:-70,LY:-76,LV:-66,LW:-46,FA:-44,PA:-50,TJ:-40,FJ:-44,PJ:-44,YJ:-50,VJ:-46,AO:-14,OA:-14,VO:-18,OV:-18,YO:-24,OY:-24,TO:-8,KO:-20,LO:-6,RT:-14,RY:-16,RV:-14,'T.':-90,'T,':-90,'Y.':-90,'Y,':-90,'V.':-80,'V,':-80,'F.':-90,'F,':-90,'P.':-100,'P,':-100,'T-':-40,'-T':-40,"L'":-100,'L’':-100,'74':-30,'7.':-90,'7,':-90};
const cases=(c)=>[c,lower(c)].filter(Boolean); const map=new Map();
for(const [p,v] of Object.entries(pairs)){const [a,b]=[...p];for(const x of cases(a))for(const y of cases(b)){const l=gid(x);if(!map.has(l))map.set(l,[]);const r=gid(y);if(!map.get(l).some(([g])=>g===r))map.get(l).push([r,v]);}}
const w16=(...v)=>{const b=Buffer.alloc(v.length*2);v.forEach((n,i)=>b.writeUInt16BE(n&0xffff,i*2));return b;};
const firsts=[...map.keys()].sort((a,b)=>a-b);const sets=firsts.map(l=>{const s=map.get(l).sort((a,b)=>a[0]-b[0]);return w16(s.length,...s.flat());});
const cov=w16(1,firsts.length,...firsts);let off=10+firsts.length*2;const offs=sets.map(s=>{const o=off;off+=s.length;return o;});
const pp=Buffer.concat([w16(1,off,4,0,sets.length,...offs),...sets,cov]);
const script=Buffer.concat([w16(2),Buffer.from('DFLT'),w16(14),Buffer.from('latn'),w16(26),w16(4,0,0,0xffff,1,0),w16(4,0,0,0xffff,1,0)]);
const feat=Buffer.concat([w16(1),Buffer.from('kern'),w16(8),w16(0,1,0)]);
const look=Buffer.concat([w16(1,4),w16(2,0,1,8),pp]);
const gpos=Buffer.concat([w16(1,0,10,10+script.length,10+script.length+feat.length),script,feat,look]);
const add=(font,tag,data)=>{const n=font.readUInt16BE(4);const t=[];for(let i=0;i<n;i++){const o=12+i*16;const g=font.toString('latin1',o,o+4);if(g===tag||(tag==='GPOS'&&g==='GPOS'))continue;const s=font.readUInt32BE(o+8),l=font.readUInt32BE(o+12);t.push([g,Buffer.from(font.subarray(s,s+l))]);}t.push([tag,data]);t.sort((a,b)=>a[0]<b[0]?-1:1);
 const sum=(b)=>{let s=0;const p=Buffer.concat([b,Buffer.alloc((4-b.length%4)%4)]);for(let i=0;i<p.length;i+=4)s=(s+p.readUInt32BE(i))>>>0;return s;};
 const m=t.length,e=Math.floor(Math.log2(m)),head=Buffer.alloc(12+16*m);head.writeUInt32BE(0x10000,0);head.writeUInt16BE(m,4);head.writeUInt16BE(16*2**e,6);head.writeUInt16BE(e,8);head.writeUInt16BE(16*m-16*2**e,10);let o=head.length;const parts=[];
 let hp=0;t.forEach(([g,d],i)=>{if(g==='head'){d.writeUInt32BE(0,8);hp=o;}const r=12+i*16;head.write(g,r,'latin1');head.writeUInt32BE(sum(d),r+4);head.writeUInt32BE(o,r+8);head.writeUInt32BE(d.length,r+12);const p=Buffer.concat([d,Buffer.alloc((4-d.length%4)%4)]);parts.push(p);o+=p.length;});
 const out=Buffer.concat([head,...parts]);out.writeUInt32BE((0xB1B0AFBA-sum(out))>>>0,hp+8);return out;};
ttf=add(ttf,'GPOS',gpos); fs.writeFileSync('../TejoFutbol.ttf',ttf);
const o=opentype.parse(ttf.buffer.slice(ttf.byteOffset,ttf.byteOffset+ttf.length));console.log('glifos',o.glyphs.length,'bytes',ttf.length,o.names.fontFamily??o.names.windows?.fontFamily,'pares',[...map.values()].flat().length);
