// Stable, species-specific original art. Legacy and expansion IDs occupy separate ranges.
// Sheet positions are tied to the immutable genome ID, never array index or unlock order.
const SpecimenArt = (() => {
    const cellSize=384;
    const sheets=Object.freeze(Array.from({length:9},(_,i)=>Object.freeze({
        file:'assets/specimens-'+(i+1)+'.webp',cols:3,rows:i>=5?2:3
    })));
    // Measured alpha bounding boxes, in pixels within a 384 × 384 cell.
    // Generated during atlas preparation; padded again at render time.
    const bounds=[[19,17,364,367],[17,69,367,314],[17,60,367,323],[17,41,367,343],[17,57,367,327],[17,36,367,348],[17,34,367,349],[17,94,367,289],[17,21,367,363],
        [17,81,367,303],[17,92,367,291],[17,44,367,339],[17,52,367,331],[17,88,367,295],[17,69,367,315],[17,79,367,305],[17,63,367,320],[17,80,367,303],
        [17,67,367,317],[17,58,367,325],[17,101,367,283],[17,67,367,317],[17,94,367,289],[17,102,367,282],[17,76,367,307],[17,90,367,294],[17,80,367,304],
        [17,18,367,365],[17,54,367,329],[17,25,367,358],[17,78,367,306],[17,88,367,295],[17,38,367,346],[17,66,367,317],[31,17,352,367],[17,26,367,357],
        [17,52,367,331],[17,91,367,293],[17,69,367,315],[17,73,367,311],[17,95,367,289],[17,76,367,308],[17,62,367,321],[17,46,367,338],[17,44,367,339],
        [17,74,367,309],[17,36,367,348],[17,63,367,320],[17,25,367,358],[17,75,367,308]];
    const expansionBounds=[[17,64,367,319],[17,89,367,294],[17,98,367,285],[17,83,367,300],[20,17,364,367],[17,91,367,293],[17,111,367,272],[17,98,367,286],[17,119,367,265],[17,112,367,271],[17,73,367,311],[17,92,367,292],[17,64,367,319],[17,22,367,362],[17,45,367,338],[17,146,367,237],[17,56,367,328],[17,127,367,256]]; // measured from the final WebP alpha channel
    const legacyBounds=[[13,11,351,349],[4,109,356,323],[3,96,359,313],[3,97,357,314],[6,75,357,286],[4,63,356,306],[5,120,358,277],[8,44,354,324],[6,100,360,265],[13,40,353,335],[4,99,358,285],[3,65,356,290]];
    const images=new Map();
    const ready=image=>Boolean(image?.complete&&image.naturalWidth&&image.naturalHeight);
    function lookup(species){
        const id=species?.hybrid?species.baseId:species?.id;
        if(!Number.isInteger(id))return null;
        const expansion=id>=1001&&id<=1018;
        if(!expansion&&(id<1||id>50))return null;
        const offset=expansion?id-1001:id-1;
        const sheet=expansion?6+Math.floor(offset/6):Math.floor(offset/9),cell=offset%(expansion?6:9);
        return {id,sheet,cell,...sheets[sheet],size:cellSize,bounds:expansion?expansionBounds[offset]:bounds[offset],key:'species:'+id,unique:!species.hybrid};
    }
    function request(sheet){
        if(typeof Image==='undefined')return null;
        if(!images.has(sheet)){
            const image=new Image();images.set(sheet,image);
            image.onload=refreshPortraits;
            // Artwork failure falls back to the original local family atlas.
            image.onerror=refreshPortraits;
            image.src=sheets[sheet].file;
        }
        return images.get(sheet);
    }
    function fallback(species){
        const cell=spriteCells[species?.type]??1;
        return {file:'assets/prehistoric-atlas.png',cols:4,rows:3,cell,size:362,
            bounds:legacyBounds[cell],key:'family:'+cell,image:animalAtlas,unique:false};
    }
    function resolve(species){
        const art=lookup(species);
        if(art){
            const image=request(art.sheet);
            // Reject a malformed sheet or incorrect aspect ratio without breaking the camera.
            if(ready(image)&&image.naturalWidth===art.cols*art.size&&image.naturalHeight===art.rows*art.size)
                return {...art,image};
        }
        return fallback(species);
    }
    function crop(art){
        const [x0,y0,x1,y1]=art.bounds;
        const left=Math.max(0,x0-2),top=Math.max(0,y0-2),right=Math.min(art.size,x1+2),bottom=Math.min(art.size,y1+2);
        return {u0:left/art.size,v0:top/art.size,u1:right/art.size,v1:bottom/art.size,aspect:(right-left)/(bottom-top)};
    }
    function coordinates(art){
        const c=crop(art),col=art.cell%art.cols,row=Math.floor(art.cell/art.cols);
        return {left:(col+c.u0)/art.cols,top:(row+c.v0)/art.rows,width:(c.u1-c.u0)/art.cols,height:(c.v1-c.v0)/art.rows,...c};
    }
    function portraitCSS(art){
        return {backgroundImage:'url("'+art.file+'")',backgroundSize:(art.cols*100)+'% '+(art.rows*100)+'%',
            backgroundPosition:(art.cell%art.cols)*100/(art.cols-1)+'% '+Math.floor(art.cell/art.cols)*100/(art.rows-1)+'%'};
    }
    function portraitStyle(species){
        const style=portraitCSS(resolve(species));
        // Values are generated solely from fixed local filenames and numeric cell coordinates.
        return "background-image:"+style.backgroundImage.replace(/"/g,"'")+";background-size:"+style.backgroundSize+";background-position:"+style.backgroundPosition+(species.genome?';filter:hue-rotate('+(species.genome.seed%90-45)+'deg) saturate(1.25)':'');
    }
    function portraitLabel(species,art=resolve(species)){
        return species.hybrid&&art.key.startsWith('species:')?species.name+' — base-species illustration':art.unique?species.name+' — original species illustration':species.name+(species.collection?' — temporary artwork placeholder':' — representative family illustration');
    }
    function decorate(el,species){
        if(!el||!species)return;
        const art=resolve(species),style=portraitCSS(art);
        Object.assign(el.style,style);el.style.filter=species.genome?'hue-rotate('+(species.genome.seed%90-45)+'deg) saturate(1.25)':'';
        el.dataset.specimenArt=String(species.id);
        el.setAttribute('aria-label',portraitLabel(species,art));
    }
    function refreshPortraits(){
        if(typeof document==='undefined')return;
        for(const el of document.querySelectorAll('[data-specimen-art]')){
            const s=speciesFor(Number(el.dataset.specimenArt));
            if(s)decorate(el,s);
        }
    }
    function label(species,art){
        return species.hybrid&&art.key.startsWith('species:')?'BASE-SPECIES ART':art.unique?'SPECIES ART':species.collection?'PLACEHOLDER ART':'FAMILY ART';
    }
    function legacy(cell){return {size:362,bounds:legacyBounds[cell]||legacyBounds[1]};}
    return {sheets,lookup,resolve,crop,coordinates,portraitStyle,portraitLabel,decorate,ready,label,legacy,requestSheet:request};
})();
