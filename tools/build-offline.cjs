// Build a portable review copy, with short object URLs for all embedded original assets.
// Usage: node tools/build-offline.cjs /path/to/The-Living-Park-v11.8.0.html
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const out=path.resolve(process.argv[2]||'The-Living-Park-v11.8.0.html');
const demo=process.argv.includes('--demo');
// Optional isolated preview storage avoids replacing an earlier offline build's save.
const storageNamespace=(demo?'park-control-offline-demo':'park-control-offline-review')+(process.argv.includes('--economy-preview')?'-v119-economy':'');
const names=fs.readdirSync(path.join(root,'assets')).filter(n=>/\.(png|webp)$/.test(n));
const assets=Object.fromEntries(names.map(n=>['assets/'+n,[n.endsWith('.png')?'image/png':'image/webp',fs.readFileSync(path.join(root,'assets',n)).toString('base64')]]));
let html=read('index.html');
const cssImageRules=[];
html=html.replace(/<link rel="stylesheet" href="([^?]+)\?[^"]+">/g,(_m,file)=>{
    let css=read(file);
    // Keep the exact sprite positions from the repository. Avoid CSS custom
    // properties containing multi-megabyte data URLs and enormous style attrs.
    css=css.replace(/(\.animal-portrait|\.biome-preview)(\s*\{[^}]*?)background-image:url\('\.\.\/assets\/([^']+)'\);/g,(_m,selector,body,name)=>{
        cssImageRules.push([selector,'assets/'+name]);return selector+body;
    });
    return '<style>\n'+css+'\n</style>';
});
if(cssImageRules.length!==2)throw Error('Expected both climate and family atlas CSS bindings');
const mapScript=`const OFFLINE_ASSETS=(()=>{
    const encoded=${JSON.stringify(assets)};
    const refs={};
    // URLs are created once per document, shared by CSS, canvas and Three.js.
    for(const [name,[mime,base64]] of Object.entries(encoded)){
        if(['assets/park-masterplan.webp','assets/island-emerald.webp','assets/island-amber.webp'].includes(name)){refs[name]='data:'+mime+';base64,'+base64;continue;}
        if(typeof URL!=='undefined'&&typeof URL.createObjectURL==='function'&&typeof Blob!=='undefined'&&typeof atob==='function'){
            const raw=atob(base64),bytes=new Uint8Array(raw.length);
            for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
            refs[name]=URL.createObjectURL(new Blob([bytes],{type:mime}));
        } else refs[name]='data:'+mime+';base64,'+base64;
    }
    return Object.freeze(refs);
})();
const offlineClimateStyles=document.createElement('style');
offlineClimateStyles.textContent=${JSON.stringify(cssImageRules)}.map(([selector,name])=>selector+'{background-image:url("'+OFFLINE_ASSETS[name]+'")}').join('\\n');
document.head.appendChild(offlineClimateStyles);`;
html=html.replace('</head>',()=>'<script>const DEMO_RESEARCH_SCENARIO='+demo+';\n'+mapScript+'</script>\n</head>');
html=html.replace('Park day <span id="businessDay">1</span>','Offline review copy · Park day <span id="businessDay">1</span>');
html=html.replace(/<script src="([^?]+)\?[^"]+"><\/script>/g,(_m,file)=>{
    let js=read(file);
    if(file==='js/specimen-art.js')js=js.replace("'assets/specimens-'+(i+1)+'.webp'","OFFLINE_ASSETS['assets/specimens-'+(i+1)+'.webp']");
    if(file!=='vendor/three.min.js')js=js.replace(/'assets\/[^']+\.(png|webp)'/g,match=>'OFFLINE_ASSETS['+match+']');
    if(file==='js/park-state.js')js=js.replaceAll('isla-terminal-v',storageNamespace+'-v');
    if(file==='js/pbr-environment.js')js=js.replace(/const preferenceKey\s*=\s*'([^']+)'/,'const preferenceKey = "'+storageNamespace+'-graphics"').replace(/const atmosphereKey\s*=\s*'([^']+)'/,'const atmosphereKey = "'+storageNamespace+'-atmosphere"');
    return '<script>\n'+js.replace(/<\/script/gi,'<\\/script')+'\n</script>';
});
html=html.replace('</body>',()=> '<!-- Three.js license:\n'+read('vendor/three.LICENSE.txt')+'\n-->\n</body>');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
if(scripts.length!==21)throw Error('Expected 21 inline scripts, got '+scripts.length);
for(const s of scripts)new vm.Script(s[1]);
if(/<script\s+src=|<link rel="stylesheet"/.test(html))throw Error('External asset remains');
fs.writeFileSync(out,html);
console.log(scripts.length+' inline scripts parsed; '+names.length+' identical embedded assets; '+Buffer.byteLength(html)+' bytes');
