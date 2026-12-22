const fs=require('node:fs'),read=p=>fs.readFileSync(p,'utf8');
let files=['astro.js','paint.js','app.js','controls.js'],assets=['earth','cloud','luna','sun','dust'];
function generate(embedded){
 let data=Object.fromEntries(assets.map(k=>[k,embedded?'data:image/jpeg;base64,'+fs.readFileSync('dist/assets/'+k+'.jpg').toString('base64'):'assets/'+k+'.jpg']));
 let js="'use strict';\nconst textureSources="+JSON.stringify(data)+';\n'+files.map(read).join('\n');
 new Function(js);
 return read('index.tpl').replace('/*STYLE*/',()=>read('style.css')).replace('/*APP*/',()=>js)
}
fs.writeFileSync('dist/index.html',generate(false));
if(process.argv[2])fs.writeFileSync(process.argv[2],generate(true));
