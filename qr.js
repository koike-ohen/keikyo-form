// QR code generator (byte mode, error correction M, versions 1-8 = up to 152 bytes).
// Runs in the browser, so company URLs are never sent to an outside QR service.
const QR_DATA=[16,28,44,64,86,108,124,154],QR_BLOCKS=[1,1,1,2,2,4,4,4],QR_EC=[10,16,26,18,24,16,18,22],QR_QUIET=4;
function qrMatrix(text){
 const bytes=[...new TextEncoder().encode(text)],v=QR_DATA.findIndex(n=>bytes.length<=n-2)+1;if(!v)return null;
 const total=QR_DATA[v-1],nb=QR_BLOCKS[v-1],ec=QR_EC[v-1],N=17+4*v;
 // data codewords
 let bits='0100'+bytes.length.toString(2).padStart(8,'0')+bytes.map(b=>b.toString(2).padStart(8,'0')).join('')+'0000';
 const data=bits.match(/.{8}/g).map(b=>parseInt(b,2));for(let i=0;data.length<total;i++)data.push(i%2?17:236);
 // Reed-Solomon over GF(256)
 const E=[],L=[];for(let i=0,x=1;i<255;i++){E[i]=x;L[x]=i;x<<=1;if(x>255)x^=285}
 const mul=(a,b)=>a&&b?E[(L[a]+L[b])%255]:0;
 let gen=[1];for(let i=0;i<ec;i++){const g=[...gen,0];gen.forEach((c,j)=>g[j+1]^=mul(c,E[i]));gen=g}
 const blocks=[];for(let i=0,p=0,short=nb-total%nb;i<nb;i++){const n=Math.floor(total/nb)+(i>=short?1:0),d=data.slice(p,p+=n),r=[...d,...Array(ec).fill(0)];
  for(let k=0;k<n;k++){const f=r[k];gen.forEach((c,j)=>r[k+j]^=mul(c,f))}blocks.push([d,r.slice(n)])}
 const out=[];for(const part of [0,1])for(let i=0;i<Math.max(...blocks.map(b=>b[part].length));i++)blocks.forEach(b=>i<b[part].length&&out.push(b[part][i]));
 bits=out.map(b=>b.toString(2).padStart(8,'0')).join('');
 // function patterns (null = free for data)
 const base=Array.from({length:N},()=>Array(N).fill(null)),set=(r,c,x)=>{if(r>=0&&c>=0&&r<N&&c<N)base[r][c]=x?1:0};
 for(const [r,c] of [[3,3],[3,N-4],[N-4,3]])for(let i=-4;i<5;i++)for(let j=-4;j<5;j++){const d=Math.max(Math.abs(i),Math.abs(j));set(r+i,c+j,d!==2&&d!==4)}
 for(let i=8;i<N-8;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
 const al=v<2?[]:v<7?[6,4*v+10]:[6,2*v+8,4*v+10];
 for(const r of al)for(const c of al)if(!(r===6&&c===6||r===6&&c===N-7||r===N-7&&c===6))for(let i=-2;i<3;i++)for(let j=-2;j<3;j++)set(r+i,c+j,Math.max(Math.abs(i),Math.abs(j))!==1);
 const bch=(d,g,n)=>{let x=d<<n;const top=g.toString(2).length;while(x.toString(2).length>=top)x^=g<<(x.toString(2).length-top);return d<<n|x};
 if(v>6){const w=bch(v,0x1f25,12);for(let i=0;i<18;i++){const a=Math.floor(i/3),b=N-11+i%3;set(a,b,w>>i&1);set(b,a,w>>i&1)}}
 const format=m=>{const f=bch(m,0x537,10)^0x5412;for(let i=0;i<15;i++){const b=f>>i&1;
  set(i<6?i:i<8?i+1:N-15+i,8,b);set(8,i<8?N-1-i:i===8?7:14-i,b)}set(N-8,8,1)};
 format(0);
 const M=[(r,c)=>(r+c)%2,r=>r%2,(r,c)=>c%3,(r,c)=>(r+c)%3,(r,c)=>(Math.floor(r/2)+Math.floor(c/3))%2,(r,c)=>r*c%2+r*c%3,(r,c)=>(r*c%2+r*c%3)%2,(r,c)=>((r+c)%2+r*c%3)%2];
 const free=base.map(r=>r.map(x=>x===null));let best=null,low=Infinity;
 M.forEach((mask,m)=>{format(m);const g=base.map(r=>[...r]);let k=0,up=true;
  for(let c=N-1;c>0;c-=2){if(c===6)c--;for(let i=0;i<N;i++){const r=up?N-1-i:i;for(const x of [c,c-1])if(free[r][x])g[r][x]=(+(bits[k++]||0))^(mask(r,x)?0:1)}up=!up}
  const lines=[...g,...g.map((_,i)=>g.map(r=>r[i]))].map(r=>r.join(''));let s=0;
  lines.forEach(l=>{(l.match(/0{5,}|1{5,}/g)||[]).forEach(x=>s+=x.length-2);s+=40*(l.match(/(?=10111010000|00001011101)/g)||[]).length});
  for(let r=1;r<N;r++)for(let c=1;c<N;c++)if(g[r][c]===g[r-1][c]&&g[r][c]===g[r][c-1]&&g[r][c]===g[r-1][c-1])s+=3;
  s+=10*Math.floor(Math.abs(g.flat().filter(Boolean).length/N/N*100-50)/5);
  if(s<low){low=s;best=g}});
 return best}
function qrSvg(text,label){const g=qrMatrix(text);if(!g)return '';const n=g.length+QR_QUIET*2;
 return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="${label}"><rect width="${n}" height="${n}" fill="#fff"/><path d="${g.map((r,y)=>r.map((b,x)=>b?`M${x+QR_QUIET} ${y+QR_QUIET}h1v1h-1z`:'').join('')).join('')}"/></svg>`}
