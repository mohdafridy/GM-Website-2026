import {mkdir,readFile,writeFile,rm} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
const origin='https://www.grubmonkeys.in/';
const archive=process.env.GM_ASSET_ARCHIVE || (existsSync('assets-original') ? 'assets-original' : '');
const archiveWrite=process.env.GM_ASSET_ARCHIVE_WRITE || '';
const manifest=[
  [
    "images/food/01-korean-kong-hero-new.webp",
    241948,
    "c888388a6cb9a15c87466a2351d05eb9febbb4b5"
  ],
  [
    "images/food/01-korean-kong-hero.jpeg",
    136789,
    "36c7cfd03e6a7f1f836975493154e5c8d0ade148"
  ],
  [
    "images/food/03-signature-wings-platter.jpeg",
    201823,
    "829ebbfbcddcfb036a8ded564c51fcfd632f3e53"
  ],
  [
    "images/food/05-pbj-milkshake.jpeg",
    88951,
    "f99fa7806a17cfbb9787e796d8c9e43d6ad02d7d"
  ],
  [
    "images/food/06-moaw.jpeg",
    160157,
    "e8745b5fa54c52eaa62f670183983577937f7d4c"
  ],
  [
    "images/img-002.jpg",
    37541,
    "71c0cbf8ada562ec4cece6750c3b14f415a079bb"
  ],
  [
    "images/walk-in-stay-awhile-main.webp",
    216680,
    "e39cc5fc8d24cb7f7f2869f8966ceeee20d41dfc"
  ],
  [
    "media/monkey-tv-poster.jpg",
    63328,
    "24fa44340d585cea2e65406d0fe3abb7e9adf308"
  ],
  [
    "media/monkey-tv.mp4",
    3819693,
    "2ad52a82f180035982e6e1de47025388b9984832"
  ],
  [
    "franchise.js",
    9779,
    "bd71c58a9e808cb5abd2ce39d5569ac46f302154"
  ],
  [
    "privacy",
    null,
    "38c16b798df93f1019bc6af9a60435250ab45816"
  ]
];
const output='dist';
await rm(output,{recursive:true,force:true});await mkdir(output,{recursive:true});
const sha=b=>createHash('sha1').update(b).digest('hex');
async function acquire([path,size,digest]){
 if(archive){
  const b=await readFile(join(archive,path));
  if((size!==null&&b.length!==size)||sha(b)!==digest)throw new Error('Archive integrity mismatch: '+path);
  return b;
 }
 let error;
 for(let attempt=0;attempt<3;attempt++){
  try{
   const response=await fetch(new URL(path,origin),{signal:AbortSignal.timeout(30000),redirect:'error'});
   if(!response.ok)throw new Error('HTTP '+response.status);
   const b=Buffer.from(await response.arrayBuffer());
   if((size!==null&&b.length!==size)||sha(b)!==digest)throw new Error('Integrity mismatch: '+path);
   return b;
  }catch(e){error=e}
 }
 throw new Error('Asset '+path+': '+error.message);
}
let bytes=0;
for(const entry of manifest){
 const [path]=entry;const b=await acquire(entry);bytes+=b.length;
 if(archiveWrite){const dest=join(archiveWrite,path);await mkdir(dirname(dest),{recursive:true});await writeFile(dest,b);}
 if(path==='privacy'){
  const main=b.toString('utf8').match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  if(!main)throw new Error('Original privacy policy content missing');
  const document='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Privacy policy | Grub Monkeys</title><style>body{background:#f5e9cf;color:#211f1c;font:16px/1.65 Arial,sans-serif;margin:0}main{max-width:760px;margin:auto;padding:30px 20px}h1{font-size:clamp(50px,9vw,92px);line-height:.92;text-transform:uppercase;margin:18px 0;color:#bc252b}h2{font-size:24px;line-height:1.2}a{color:#9b1a22}section{border-top:2px solid #211f1c;padding:18px 0}.privacy-num{font:800 11px Arial;letter-spacing:.1em;display:flex;gap:10px}.checker-strip{height:15px;background:repeating-conic-gradient(#211f1c 0% 25%,#f5e9cf 0% 50%) 0 0/20px 20px;margin:20px 0}nav{margin-bottom:26px;font-weight:800}</style></head><body><main><nav><a href="/">← Grub Monkeys</a></nav>'+main[1]+'</main></body></html>';
  await mkdir(join(output,'privacy'),{recursive:true});await writeFile(join(output,'privacy','index.html'),document);
 }else{const dest=join(output,path);await mkdir(dirname(dest),{recursive:true});await writeFile(dest,b);}
 console.log('Verified '+path+' ('+b.length+' bytes)');
}
const html=await readFile('index.html','utf8');

// Separate real page bodies; the homepage never renders the full menu or form.
const markers=[["hero","<section class=\"wrap hero\">"],["food","<section id=\"menu\""],["departments","<section class=\"wrap departments\""],["menu","<section class=\"wrap section full-menu\""],["poster","<section class=\"poster\">"],["diner","<section id=\"diner\""],["gallery","<section id=\"gallery\""],["story","<section id=\"story\""],["locations","<section id=\"route\""],["radio","<section id=\"radio\""],["reviews","<section class=\"review-section\""],["order","<section id=\"order\""],["franchise","<section id=\"franchise\""],["last","<section class=\"last\">"]];
const start=html.indexOf('<main id="home"');
const mainStart=html.indexOf('>',start)+1;
const mainEnd=html.indexOf('</main>',mainStart);
const positions=markers.map(([id,marker])=>[id,html.indexOf(marker,mainStart)]);
if(positions.some(([,i],n)=>i<mainStart||(n>0&&i<=positions[n-1][1])))throw new Error('Missing or unordered page sections');
const sections=Object.fromEntries(positions.map(([id,i],n)=>[id,html.slice(i,positions[n+1]?.[1]??mainEnd)]));
const locationSummary='<section class="route"><div class="wrap section"><div class="section-head"><div><div class="eyebrow">Six diners. One spirit.</div><h2>Find your diner.</h2></div><a class="text-link" href="/locations">All locations →</a></div><div class="location-summary">'+[['Manipal','Udupi',1],['Koramangala','Bengaluru',4],['New BEL Road','Bengaluru',3],['Mysore','Karnataka',2],['Mangalore','Karnataka',6],['Moodbidri','Karnataka',5]].map(([n,c,i])=>'<a href="/locations#outlet-'+i+'"><span>'+n+'<small>'+c+'</small></span><span aria-hidden="true">↗</span></a>').join('')+'</div></div></section>';
const pages={
 home:{title:'Grub Monkeys | Eat Like It’s 1969',content:sections.hero+sections.food+sections.departments+sections.poster+sections.diner+locationSummary+sections.radio+sections.story+sections.last},
 menu:{title:'Menu | Grub Monkeys',content:sections.menu},
 locations:{title:'Locations & ordering | Grub Monkeys',content:sections.locations+sections.order},
 gallery:{title:'Gallery | Grub Monkeys',content:sections.gallery},
 story:{title:'Our story | Grub Monkeys',content:sections.story+sections.diner+sections.reviews},
 reviews:{title:'Reviews | Grub Monkeys',content:sections.reviews},
 franchise:{title:'Franchise | Grub Monkeys',content:sections.franchise}
};
for(const [name,page] of Object.entries(pages)){
 let doc=html.slice(0,mainStart)+page.content+html.slice(mainEnd);
 doc=doc.replace('<body>','<body data-page="'+name+'">').replace(/<title>[^<]*<\/title>/,'<title>'+page.title+'</title>');
 if(name!=='home'){
  doc=doc.replace(/<main[^>]*>([\s\S]*?)<h2>([\s\S]*?)<\/h2>/,(_m,before,title)=>'<main id="home" tabindex="-1">'+before+'<h1 class="page-title">'+title+'</h1>');
  doc=doc.replace(new RegExp('href="/'+name+'"(?=>)','g'),'href="/'+name+'" aria-current="page"');
 }
 await writeFile(join(output,name==='home'?'index.html':name+'.html'),doc);
}
await writeFile(join(output,'brand-artwork.svg'),await readFile('brand-artwork.svg'));
console.log('Packaged '+manifest.length+' verified original resources; '+bytes+' bytes.');
