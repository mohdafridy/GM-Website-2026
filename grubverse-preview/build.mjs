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
await writeFile(join(output,'index.html'),html);
// Materialize static deep links; cleanUrls resolves these without runtime rewrites.
for(const route of ["franchise","menu","locations","gallery","reviews","story"]){await writeFile(join(output,route+'.html'),html.replace('<head>','<head><base href="/">'));}

await writeFile(join(output,'brand-artwork.svg'),await readFile('brand-artwork.svg'));
console.log('Packaged '+manifest.length+' verified original resources; '+bytes+' bytes.');
