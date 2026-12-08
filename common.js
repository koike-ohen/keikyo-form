// Address of the Apps Script web app (data API).
const API='https://script.google.com/macros/s/AKfycbyduqMvrw-60-Z31pqwAMSIdegic4l_7GZjL0aXuKhuDvURoTs6Jvdz2q-A8lGFHgDg/exec';
const MAX=140,JOBMAX=18,URLMAX=150;
const IND=['インフラ','製造・メーカー','建設・不動産','小売','物流・運輸','金融','サービス','医療・福祉','IT・メディア・広告','官公庁・団体','その他'];
// Past facts only: job conditions for high school students may not be published before July 1 (document recruitment rule).
const DEP=['普通科','工業系','商業系','農業系','その他の専門学科'];
const INVITE=/お?待ちして|待っています|待ってます|一緒に働|ご応募|募集(中|して)/;
const $=s=>document.querySelector(s),app=$('#app'),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),len=s=>[...(s||'')].length;
const SHORT={'普通科':'普通','工業系':'工業','商業系':'商業','農業系':'農業','その他の専門学科':'他'},depText=d=>d.includes('学科不問')?'不問':d.includes('未定')?'未定':d.join()==='その他の専門学科'?'専門学科':d.map(x=>SHORT[x]).join('・');
const powerText=r=>!r?'':r.power!=='使う'?'使わない':[['パソコン',r.pc],['モニター',r.mon]].filter(x=>+x[1]).map(x=>x[0]+x[1]+'台').concat(r.other||[]).join('・')+'（延長コード持参：'+r.cord+'）';
// Accepts full-width input and a missing https://. Returns '' for blank, null when it is not a web address.
function webUrl(s){s=String(s||'').normalize('NFKC').trim();if(!s)return '';if(!/^https?:\/\//i.test(s))s='https://'+s;
 try{const u=new URL(s);return /\s/.test(s)||u.username||u.password||!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(u.hostname)?null:u.href}catch(e){return null}}
const urlLink=u=>/^https?:\/\//.test(u||'')?`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">QRコードの行き先を開く</a>`:'';
let showEx=true;
function card(r,no,un){const ex=showEx&&(r.job||r.dep?.length)?`<div class="ex">${r.job?`<b>高卒の仕事</b> ${esc(r.job)}　`:''}${r.dep?.length?`<b>出身学科</b> ${esc(depText(r.dep))}`:''}</div>`:'';
 const q=r.url?qrSvg(r.url,'会社のWebページのQRコード'):'';
 return `<div class="c${q?' q':''}"><div class="no">${no||'－'}</div><div class="hd"><span class="nm">${esc(r.name)}</span><span class="in">${esc(r.ind)}</span>${un?'<span class="un">未確定</span>':''}</div><div class="bd"><div class="tx">${esc(r.intro)||'（紹介文 未入力）'}</div>${ex}</div>${q?`<div class="qc">${q}</div>`:''}</div>`}
async function call(action,body={}){
 if(!API)throw new Error('ただいま準備中です。');
 let j;
 // text/plain avoids a preflight request, which Apps Script cannot answer
 try{j=await (await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action,...body})})).json()}
 catch(e){throw new Error('通信できませんでした。電波の状態を確認して、もう一度お試しください。')}
 if(!j.ok)throw new Error(j.error);return j.data}
