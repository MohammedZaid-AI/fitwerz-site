(function(){
"use strict";
// ============================================================================
 // FITWERZ SOCIAL CONTACT CONFIGURATION
 // Fill in the official number with country code (digits only, no + or spaces),
 // and complete HTTPS profile/channel URLs after the accounts are registered.
 // Empty entries are handled safely; no messages or navigations go to random accounts.
const fwSocialConfig = {
 whatsappNumber: "",
 instagramUrl: "",
 youtubeUrl: ""
};
const fwSocialGreeting = "Hello FITWERZ, I would like to know more about your collection.";
function fwSocialDestination(platform){
 if(platform==="whatsapp"){const number=String(fwSocialConfig.whatsappNumber).replace(/[+\s()-]/g,"");return /^[1-9]\d{7,14}$/.test(number)?"https://wa.me/"+number+"?text="+encodeURIComponent(fwSocialGreeting):""}
 const input=platform==="instagram"?fwSocialConfig.instagramUrl:platform==="youtube"?fwSocialConfig.youtubeUrl:"";
 try{const u=new URL(input);const host=u.hostname.toLowerCase();const allowed=platform==="instagram"?["instagram.com","www.instagram.com"]:["youtube.com","www.youtube.com","m.youtube.com"];return u.protocol==="https:"&&allowed.includes(host)&&u.pathname.length>1&&!u.username&&!u.password?u.href:""}catch(e){return ""}
}
function fwOpenSocial(platform){
 const destination=fwSocialDestination(platform);
 if(destination){window.open(destination,"_blank","noopener,noreferrer");return}
 if(platform==="whatsapp"){fwCommercialOpen("support");return}
 const name=platform==="instagram"?"Instagram":"YouTube";
 notify("FITWERZ "+name+" link will be available once the official account is connected.");
}
// ============================================================================
const catalog=[
{id:1,code:"FW-01",name:"Essential Cotton Stretch Trunk",cat:"Trunks",fabric:"Cotton stretch",color:"Jet Black",hex:"#17191c",price:399,proposedMrp:499,pos:"0% 0%",desc:"A short-length trunk concept with a signature elastic waistband. Proposed cotton-elastane fabric."},
{id:2,code:"FW-02",name:"Luxe Micro Modal Trunk",cat:"Trunks",fabric:"Modal blend",color:"Midnight Navy",hex:"#122344",price:599,proposedMrp:799,pos:"50% 0%",desc:"A smooth-feel trunk concept with a low-profile silver E mark. Proposed modal-elastane blend."},
{id:3,code:"FW-03",name:"Essential Cotton Stretch Brief",cat:"Briefs",fabric:"Cotton stretch",color:"Jet Black",hex:"#17191c",price:299,proposedMrp:399,pos:"100% 0%",desc:"A classic brief silhouette with a signature waistband. Proposed cotton-elastane fabric."},
{id:4,code:"FW-04",name:"Essential Combed Cotton Brief",cat:"Briefs",fabric:"Combed cotton",color:"Ivory White",hex:"#f2f1e9",price:279,proposedMrp:349,pos:"0% 100%",desc:"An everyday white brief concept with a contrasting black E emblem. Proposed combed cotton."},
{id:5,code:"FW-05",name:"Classic Cotton Rib Vest",cat:"Vests",fabric:"Combed cotton",color:"White",hex:"#fcfcfc",price:349,proposedMrp:449,pos:"50% 100%",desc:"A sleeveless rib-knit vest concept with a clean scoop neck and subtle chest emblem."},
{id:6,code:"FW-06",name:"Flex Crew Neck Vest",cat:"Vests",fabric:"Cotton stretch",color:"Charcoal",hex:"#353941",price:499,proposedMrp:649,pos:"100% 100%",desc:"A short-sleeve crew-neck vest concept with a refined silver chest emblem. Proposed cotton stretch fabric."}
];
const tryFitImages={"1":"/assets/client/img/fw01-front.webp","2":"/assets/client/img/fw02-front.webp","3":"/assets/client/img/fw03-front.webp","4":"/assets/client/img/fw04-front.webp","5":"/assets/client/img/fw05-front.webp","6":"/assets/client/img/fw06-front.webp"};
const tryFitAngles={"1":["/assets/client/img/fw01-right.webp","/assets/client/img/fw01-back.webp","/assets/client/img/fw01-left.webp"],"2":["/assets/client/img/fw02-right.webp","/assets/client/img/fw02-back.webp","/assets/client/img/fw02-left.webp"],"3":["/assets/client/img/fw03-right.webp","/assets/client/img/fw03-back.webp","/assets/client/img/fw03-left.webp"],"4":["/assets/client/img/fw04-right.webp",null,"/assets/client/img/fw04-left.webp"],"5":["/assets/client/img/fw05-right.webp","/assets/client/img/fw05-back.webp","/assets/client/img/fw05-left.webp"],"6":["/assets/client/img/fw06-right.webp","/assets/client/img/fw06-back.webp","/assets/client/img/fw06-left.webp"]};
const fwMacroImages={"1":"/assets/client/img/fw01-macro.webp","2":"/assets/client/img/fw02-macro.webp","3":"/assets/client/img/fw03-macro.webp","4":"/assets/client/img/fw04-macro.webp","5":"/assets/client/img/fw05-macro.webp","6":"/assets/client/img/fw06-macro.webp"};
let tryFitMode=false;
let fwFeatureMode="product",fwMicroLevel=1,fwMicroZone="overview",fwMicroTouch=null;
const sizes=["S","M","L","XL","XXL"];
const $=id=>document.getElementById(id);
const money=n=>"₹"+n.toLocaleString("en-IN");
function fwOfferPrice(p){const percent=Math.floor((p.proposedMrp-p.price)/p.proposedMrp*100);return '<span class="fw-offer-price"><span class="fw-reference-price"><s>'+money(p.proposedMrp)+'</s></span><span class="fw-current-price">'+money(p.price)+'</span><span class="fw-offer-badge" aria-label="Illustrative '+percent+' percent off">'+percent+'% OFF</span></span>'}
function load(key,fallback){try{const d=JSON.parse(localStorage.getItem(key));return Array.isArray(d)?d:fallback}catch(e){return fallback}}
function persist(){try{localStorage.setItem("fw-preview-bag",JSON.stringify(bag));localStorage.setItem("fw-preview-saved",JSON.stringify(saved));localStorage.setItem("fw-preview-packs",JSON.stringify(packs));localStorage.setItem("fw-preview-promo",couponApplied?"1":"0")}catch(e){}}
let category="All",saved=load("fw-preview-saved",[]).filter(id=>catalog.some(p=>p.id===id)),bag=load("fw-preview-bag",[]).filter(i=>i&&catalog.some(p=>p.id===i.id)&&sizes.includes(i.size)&&Number.isInteger(i.qty)&&i.qty>0&&i.qty<=99);
let current=null,currentSize="",timer=null,lastFocus=null;
const packRates={2:10,3:15,4:20};let packs=load("fw-preview-packs",[]).filter(p=>p&&Array.isArray(p.items)&&[2,3,4].includes(p.items.length)&&p.items.every(i=>catalog.some(x=>x.id===i.id)&&sizes.includes(i.size)));
let couponApplied=false;try{couponApplied=localStorage.getItem("fw-preview-promo")==="1"}catch(e){}
let packCount=3,packDraft=[],activeNeed="";
const product=id=>catalog.find(p=>p.id===Number(id));
function shot(p){return '<div class="shot" style="background-position:'+p.pos+'" role="img" aria-label="'+p.name+'"></div>'}
function notify(message){const t=$("toast");t.textContent=message;t.classList.add("show");clearTimeout(timer);timer=setTimeout(()=>t.classList.remove("show"),2600)}
function counters(){$("bagCount").textContent=bag.reduce((a,i)=>a+i.qty,0)+packs.reduce((a,p)=>a+p.items.length,0);$("savedCount").textContent=saved.length;persist()}
function openOverlay(id){if(tryFitMode)fwStopSpin();const prev=document.activeElement;if(!prev?.closest?.(".overlay"))lastFocus=prev;document.querySelectorAll(".overlay.open").forEach(el=>el.classList.remove("open"));const el=$(id);el.classList.add("open");document.body.style.overflow="hidden";el.querySelector(".close")?.focus()}
function closeOverlay(id){$(id).classList.remove("open");if(!document.querySelector(".overlay.open"))document.body.style.overflow="";if(lastFocus&&document.contains(lastFocus)&&lastFocus.getClientRects().length)lastFocus.focus({preventScroll:true});else if(! $("productOverlay").hidden)$("quickTitle").focus({preventScroll:true})}
function fwDismissOverlays(){document.querySelectorAll(".overlay.open").forEach(el=>el.classList.remove("open"));document.body.style.overflow=""}
const fwStoreTitle=document.title;
function fwReturnShop(heading="shop",writeHistory=true,scroll=true){if(!$("productOverlay").hidden){fwResetViewer();tryFitMode=false;$("productOverlay").hidden=true;$("productOverlay").classList.remove("open");$("fwHomePage").hidden=false;document.title=fwStoreTitle;if(writeHistory)history.pushState(null,"","#"+heading)}if(scroll)$(heading)?.scrollIntoView({block:"start"})}
function fwProductRoute(id,fromColour=false,writeHistory=true){const page=$("productOverlay");fwDismissOverlays();$("fwHomePage").hidden=true;page.hidden=false;page.classList.add("open");$("fwProductBreadcrumb").textContent="Collection / "+current.cat;document.title=current.name+" | FITWERZ";if(writeHistory&&location.hash!=="#product-"+id)history.pushState(null,"","#product-"+id);if(!fromColour){window.scrollTo(0,0);$("quickTitle").focus({preventScroll:true})}}
function fwRenderSimilar(p){const ordered=catalog.filter(x=>x.id!==p.id).sort((a,b)=>((b.cat===p.cat)*4+(b.fabric===p.fabric)*2)-((a.cat===p.cat)*4+(a.fabric===p.fabric)*2)).slice(0,4);$("fwSimilarGrid").innerHTML=ordered.map(x=>'<article class="fw-related-card"><button class="image-action" data-view="'+x.id+'" aria-label="View '+x.name+'">'+shot(x)+'</button><div class="info"><h3 class="name">'+x.name+'</h3><p class="fabric">'+x.fabric+' · '+x.color+'</p>'+fwOfferPrice(x)+'<p class="fw-offer-note">Offer preview</p><button class="quick" data-view="'+x.id+'">View product</button></div></article>').join("")}
const fwSizeRanges={underwear:[[28,30],[31,33],[34,36],[37,39],[40,42]],vest:[[34,36],[37,39],[40,42],[43,45],[46,48]]};
function fwSizeRange(type,unit){return fwSizeRanges[type].map(r=>r.map(n=>unit==="cm"?Math.round(n*2.54):n))}
function fwSizeTable(type,unit){return '<thead><tr><th scope="row">SIZE</th>'+sizes.map(z=>'<th scope="col">'+z+'</th>').join("")+'</tr></thead><tbody><tr><th scope="row">'+(type==="vest"?"CHEST":"WAIST")+'</th>'+fwSizeRange(type,unit).map(r=>'<td>'+r[0]+' – '+r[1]+'</td>').join("")+'</tr></tbody>'}
let fwGuideUnit="cm",fwFinderUnit="cm";
function fwRenderGuide(){const vest=current?.cat==="Vests";$("fwGuideCategory").textContent=vest?"Vests · Chest":"Trunks & briefs · Waist";$("fwGuideTable").innerHTML=fwSizeTable(vest?"vest":"underwear",fwGuideUnit);document.querySelectorAll("[data-guide-unit]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.guideUnit===fwGuideUnit)));$("fwGuideInstructions").textContent=vest?"Wrap a soft measuring tape around the fullest part of your chest, keeping it level and comfortably snug. Measure over bare skin or a thin layer.":"Wrap a soft measuring tape around your natural waist, keeping it level and comfortably snug. Do not pull the tape tight."}
function fwOpenSizeGuide(){fwGuideUnit="cm";fwRenderGuide();$("sizeGuideOverlay").querySelector("details").open=false;openOverlay("sizeGuideOverlay")}


let fwCompareIds=[],fwDifferencesOnly=false;
const fwCompareSpecs={
 1:{cut:"Short-leg trunk",trim:"Signature elastic waistband",use:"Everyday stretch basics"},
 2:{cut:"Short-leg trunk",trim:"Signature elastic waistband",use:"Soft-touch daily essentials"},
 3:{cut:"Classic brief",trim:"Elastic waistband and leg binding",use:"Classic everyday innerwear"},
 4:{cut:"Classic brief",trim:"Elastic waistband and tonal leg binding",use:"Combed cotton daily basics"},
 5:{cut:"Sleeveless scoop-neck vest",trim:"Rib-knit neck and armhole binding",use:"Everyday layering"},
 6:{cut:"Short-sleeve crew-neck vest",trim:"Crew neckline and sleeve hems",use:"Flexible layering"}
};
const fwCompareComposition={"Cotton stretch":"Proposed 95% cotton / 5% elastane","Modal blend":"Proposed 92% modal / 8% elastane","Combed cotton":"Proposed cotton base; final composition pending"};
const fwLaunchSpec={1:{collection:"Essential Cotton Stretch",gsm:"180–200 GSM",blend:"95% cotton / 5% elastane"},2:{collection:"Luxe Micro Modal",gsm:"180–190 GSM",blend:"92% modal / 8% elastane"},3:{collection:"Essential Cotton Stretch",gsm:"180–200 GSM",blend:"95% cotton / 5% elastane"},4:{collection:"Design concept",gsm:"GSM pending",blend:"Combed cotton base"},5:{collection:"Classic Cotton",gsm:"150–170 GSM",blend:"100% cotton"},6:{collection:"Design concept",gsm:"GSM pending",blend:"Cotton stretch base"}};

function fwCompareDefaultIds(id){
 const first=product(id)||catalog.find(p=>category==="All"||p.cat===category)||catalog[0];
 const second=catalog.find(p=>p.cat===first.cat&&p.id!==first.id)||catalog.find(p=>p.id!==first.id);
 return [first.id,second.id];
}
function fwCompareRender(){
 if(fwCompareIds.length<2)fwCompareIds=fwCompareDefaultIds();
 const items=fwCompareIds.map(product).filter(Boolean),n=items.length;
 $("fwCompareThird").textContent=n===3?"− Remove third product":"+ Add third product";
 $("fwDifferencesOnly").checked=fwDifferencesOnly;
 const low=Math.min(...items.map(p=>p.price)),high=Math.max(...items.map(p=>p.price));
 $("fwCompareMsg").textContent=high===low?"All selected products have the same indicative price.":(n===2?money(high-low)+" price difference":money(low)+"–"+money(high)+" price range");
 const fields=[["Fabric",p=>p.fabric],["Proposed composition",p=>"Proposed: "+fwLaunchSpec[p.id].blend],["Target GSM",p=>fwLaunchSpec[p.id].gsm],["Collection",p=>fwLaunchSpec[p.id].collection],["Colour",p=>p.color],["Cut",p=>fwCompareSpecs[p.id].cut],["Trim & finishing",p=>fwCompareSpecs[p.id].trim],["Intended use",p=>fwCompareSpecs[p.id].use],["Proposed sizes",()=>sizes.join(", ")]];
 const rendered=fields.map(([name,get])=>({name,values:items.map(get)})).map(row=>({...row,different:new Set(row.values).size>1})).filter(row=>!fwDifferencesOnly||row.different);
 const select=(p,i)=>'<label for="fwComparePick'+i+'">Product '+(i+1)+'</label><select id="fwComparePick'+i+'" data-fw-compare-pick="'+i+'" aria-label="Choose product '+(i+1)+'">'+catalog.map(x=>'<option value="'+x.id+'"'+(x.id===p.id?' selected':fwCompareIds.includes(x.id)?' disabled':'')+'>'+x.name+' · '+x.color+'</option>').join("")+'</select>';
 $("fwCompareGrid").innerHTML='<div style="--fw-cols:'+n+'"><div class="fw-easy-products">'+items.map((p,i)=>'<article class="fw-easy-product">'+select(p,i)+shot(p)+'<strong class="fw-easy-name">'+p.name+'</strong><span class="fw-easy-price">'+money(p.price)+'</span><button class="fw-easy-view" type="button" data-view="'+p.id+'">View product</button></article>').join("")+'</div><div class="fw-easy-details">'+(rendered.length?rendered.map(row=>'<div class="fw-easy-row'+(row.different?' is-different':'')+'"><strong class="fw-easy-label">'+row.name+'</strong><div class="fw-easy-values">'+row.values.map(v=>'<div class="fw-easy-cell">'+v+'</div>').join("")+'</div></div>').join(""):'<div class="fw-easy-empty">No other specification differences. Switch off Differences only to view all details.</div>')+'</div></div>';
}
function fwOpenCompare(id){
 fwCompareIds=fwCompareDefaultIds(id);fwDifferencesOnly=false;
 fwCompareRender();openOverlay("compareOverlay")
}
function fwCompareFromProduct(){if(current)fwOpenCompare(current.id)}
function fwComparePick(index,id){
 index=Number(index);id=Number(id);
 if(!Number.isInteger(index)||index<0||index>=fwCompareIds.length||!product(id)||fwCompareIds.some((x,i)=>i!==index&&x===id))return false;
 fwCompareIds[index]=id;fwCompareRender();$("fwComparePick"+index)?.focus({preventScroll:true});return true
}
function fwCompareToggleThird(){
 if(fwCompareIds.length===3)fwCompareIds.pop();
 else if(fwCompareIds.length===2){const p=catalog.find(x=>!fwCompareIds.includes(x.id));if(p)fwCompareIds.push(p.id)}
 fwCompareRender();
}


let fwHomeOrder=[],fwHomeVisible=[],fwHomeSort="featured",fwHomeHovered=false,fwHomeHoldUntil=0,fwHomeAutoPaused=true;
function fwHomeChoices(p){
 if(fwHomeSort!=="featured")return [p];
 return fwHomeVisible.filter(x=>x.cat===p.cat);
}
function fwHomeHasRotation(){
 return fwHomeSort==="featured"&&fwHomeVisible.some(p=>fwHomeChoices(p).length>1)
}
function fwHomeUpdateAutoControl(){
 $("fwAutoColour").hidden=!fwHomeHasRotation();
 $("fwAutoColour").setAttribute("aria-label",fwHomeAutoPaused?"Resume automatic colour cycling":"Pause automatic colour cycling");
 $("fwAutoColourLabel").textContent=fwHomeAutoPaused?"Play colours":"Pause colours";
 $("fwAutoColourIcon").innerHTML=fwHomeAutoPaused?'<path d="m8 5 12 7-12 7z"/>':'<path d="M9 5v14M15 5v14"/>';
}
function fwHomeHoverModel(p){
 const src=tryFitImages[p.id];
 return src?'<img class="fw-hover-fit-model" src="'+src+'" alt="" aria-hidden="true" decoding="async" draggable="false">':"";
}
function fwHomeCard(p,slot,changing){
 const available=fwHomeChoices(p);
 const swatches=available.length>1?'<div class="fw-home-swatches" role="group" aria-label="Available colours and styles">'+available.map(x=>'<button class="fw-home-swatch" type="button" data-fw-home-slot="'+slot+'" data-fw-home-colour="'+x.id+'" style="--swatch:'+x.hex+'" aria-pressed="'+String(x.id===p.id)+'" title="'+x.name+' · '+x.color+'" aria-label="Show '+x.name+' in '+x.color+'"><i aria-hidden="true"></i></button>').join("")+'<span class="fw-home-colour-name">'+p.color+'</span></div>':'<span class="swatch"><i class="dot" style="background:'+p.hex+'"></i>'+p.color+'</span>';
 return '<article class="card'+(changing?' fw-home-changing':'')+'" data-fw-card-slot="'+slot+'" data-fw-product-id="'+p.id+'"><div class="product-photo"><button class="image-action" data-view="'+p.id+'" aria-label="View '+p.name+' in '+p.color+'">'+shot(p)+fwHomeHoverModel(p)+'</button><button class="wish '+(saved.includes(p.id)?"on":"")+'" data-save="'+p.id+'" aria-label="'+(saved.includes(p.id)?"Remove from saved items":"Save item")+' · '+p.name+'" aria-pressed="'+saved.includes(p.id)+'">'+(saved.includes(p.id)?"♥":"♡")+'</button></div><div class="info"><h3 class="name">'+p.name+'</h3><p class="fabric">'+p.fabric+'</p><div class="price-row">'+fwOfferPrice(p)+swatches+'</div><div class="fw-card-price-note">Offer preview · stock unconfirmed</div><button class="quick" data-view="'+p.id+'" aria-label="View product '+p.name+' in '+p.color+'">View product</button></div></article>';
}
function fwHomeDraw(changed=new Set()){
 $("products").innerHTML=fwHomeOrder.length?fwHomeOrder.map((id,i)=>fwHomeCard(product(id),i,changed.has(i))).join(""):'<div class="empty">No products match. <button class="text-button" id="clearFilters">Clear filters</button></div>';
 fwHomeUpdateAutoControl()
}
function fwHomeSetList(list,sort){
 const nextIds=list.map(p=>p.id);
 const same=sort===fwHomeSort&&nextIds.length===fwHomeOrder.length&&nextIds.every(id=>fwHomeOrder.includes(id));
 fwHomeVisible=list;fwHomeSort=sort;if(!same)fwHomeOrder=nextIds;
 fwHomeDraw();
}
function fwHomeRotate(){
 if(fwHomeAutoPaused||!fwHomeHasRotation()||fwHomeHovered||Date.now()<fwHomeHoldUntil||document.hidden||document.querySelector(".overlay.open")||$("products").contains(document.activeElement))return false;
 const old=fwHomeOrder.slice(),changed=new Set(),groups=new Map();
 old.forEach((id,i)=>{const p=product(id);if(!groups.has(p.cat))groups.set(p.cat,[]);groups.get(p.cat).push(i)});
 // Each category cycles only through actual visible SKU records. No duplicate products or invented colour stock.
 groups.forEach(indices=>{if(indices.length<2)return;indices.forEach((slot,i)=>{fwHomeOrder[slot]=old[indices[(i+1)%indices.length]];if(fwHomeOrder[slot]!==old[slot])changed.add(slot)})});
 if(changed.size)fwHomeDraw(changed);
 return changed.size>0;
}
function fwHomePick(slot,id){
 slot=Number(slot);id=Number(id);
 if(!Number.isInteger(slot)||slot<0||slot>=fwHomeOrder.length)return false;
 const shown=product(fwHomeOrder[slot]),choice=product(id),other=fwHomeOrder.indexOf(id);
 if(!shown||!choice||other<0||choice.cat!==shown.cat||!fwHomeChoices(shown).some(p=>p.id===id))return false;
 fwHomeHoldUntil=Date.now()+10000;
 if(other!==slot){[fwHomeOrder[slot],fwHomeOrder[other]]=[fwHomeOrder[other],fwHomeOrder[slot]];fwHomeDraw(new Set([slot,other]))}
 $("products").querySelector('[data-fw-home-slot="'+slot+'"][data-fw-home-colour="'+id+'"]')?.focus({preventScroll:true});
 return true;
}
$("fwAutoColour").addEventListener("click",()=>{fwHomeAutoPaused=!fwHomeAutoPaused;fwHomeUpdateAutoControl()});
$("products").addEventListener("pointerenter",e=>{if(e.pointerType!=="touch")fwHomeHovered=true});
$("products").addEventListener("pointerleave",()=>{fwHomeHovered=false});
$("products").addEventListener("pointerdown",()=>{fwHomeHoldUntil=Date.now()+10000});

function renderCatalog(){
 const q=$("query").value.toLowerCase().trim(),f=$("fabricFilter").value,c=$("colorFilter").value,sort=$("sort").value;
 let list=catalog.filter(p=>(category==="All"||p.cat===category)&&(f==="All"||p.fabric===f)&&(c==="All"||p.color.includes(c))&&(!q||[p.code,p.name,p.cat,p.fabric,p.color].join(" ").toLowerCase().includes(q)||p.code.toLowerCase().replace(/[-\s]/g,"")===q.replace(/[-\s]/g,"")));
 if(sort==="asc")list.sort((a,b)=>a.price-b.price);if(sort==="desc")list.sort((a,b)=>b.price-a.price);
 $("shopTitle").textContent=category==="All"?"The FITWERZ collection":category;
 $("needSelection").textContent=activeNeed?("Shopping by need: "+activeNeed):""; $("results").textContent=list.length+" proposed product"+(list.length!==1?"s":"");
 document.querySelectorAll("[data-filter]").forEach(b=>{const active=b.dataset.filter===category;b.classList.toggle("active",active);b.setAttribute("aria-pressed",String(active))});
 fwHomeSetList(list,sort);
}
function navigateCategory(cat,reset=true){fwReturnShop("shop",true,false);category=cat;if(reset){$("query").value="";$("fabricFilter").value="All";$("colorFilter").value="All";activeNeed=""}renderCatalog();$("shop").scrollIntoView({behavior:"smooth",block:"start"})}
function toggleSaved(id){id=Number(id);if(!product(id))return;if(saved.includes(id)){saved=saved.filter(x=>x!==id);notify("Removed from saved items")}else{saved.push(id);notify("Saved to your list")}counters();renderCatalog();renderSaved()}
function applyNeed(k){const map={daily:["Everyday essentials","Combed cotton"],flex:["More flexibility","Cotton stretch"],soft:["Soft-feel comfort","Modal blend"]};if(!map[k])return;category="All";$("query").value="";$("colorFilter").value="All";activeNeed=map[k][0];$("fabricFilter").value=map[k][1];renderCatalog();$("shop").scrollIntoView({behavior:"smooth"})}
function showDetails(p){
 const composition={"Cotton stretch":"Proposed 95% cotton / 5% elastane.","Modal blend":"Proposed 95% modal / 5% elastane.","Combed cotton":"Proposed combed cotton base; final composition to be validated."};
 $("quickComposition").textContent="Proposed: "+fwLaunchSpec[p.id].blend+" · "+fwLaunchSpec[p.id].gsm+". Subject to sample testing.";
 $("quickColors").innerHTML=catalog.filter(x=>x.cat===p.cat).map(x=>'<button type="button" class="fw-variant '+(x.id===p.id?"active":"")+'" data-view="'+x.id+'" aria-pressed="'+String(x.id===p.id)+'" title="'+x.name+' · '+x.color+'" aria-label="View '+x.name+' in '+x.color+'"><span class="fw-variant-swatch" style="background:'+x.hex+'" aria-hidden="true"></span><span>'+x.color+'</span></button>').join("");
 $("pinInput").value="";$("pinResult").textContent="";
}

let fwAngle=0, fwSpinTimer=null, fwZoomLocked=false, fwHovered=false, fwDrag=null, fwHoverSuppressed=false, fwPanX=50, fwPanY=50;
const fwAngleNames=["Front","Right","Back","Left"];
const fwAngleDegrees=[0,90,180,270];
const fwWarmCache=new Set();
const fwStage=$("fwModelStage");
function fwClamp(n,min,max){return Math.max(min,Math.min(max,n))}
function fwAngleSource(id,index){return index===0?tryFitImages[id]:tryFitAngles[id]?.[index-1]}
function fwAvailableAngles(id){return [0,1,2,3].filter(i=>Boolean(fwAngleSource(id,i)))}
function fwNextAngle(steps){const angles=fwAvailableAngles(current.id);const pos=angles.indexOf(fwAngle);return angles[(pos+steps%angles.length+angles.length)%angles.length]}
function fwUpdateAngleControls(id){
 const angles=fwAvailableAngles(id);$("fwViewAngleCount").textContent="3D VIEW · "+angles.length+" ANGLES";
 document.querySelectorAll("[data-fw-angle]").forEach(b=>{b.hidden=!angles.includes(Number(b.dataset.fwAngle));b.parentElement.style.setProperty("--fw-angle-count",String(angles.length))})
}
function fwWarm(id){
 if(fwWarmCache.has(id))return;
 fwWarmCache.add(id);
 for(const i of fwAvailableAngles(id).slice(1)){const pre=new Image();pre.src=fwAngleSource(id,i)}
}
function fwStopSpin(){
 if(fwSpinTimer!==null){clearInterval(fwSpinTimer);fwSpinTimer=null}
 $("fwSpin").setAttribute("aria-pressed","false");$("fwSpinLabel").textContent="Auto rotate";
}
function fwApplyZoom(){
 const show=(fwZoomLocked||(fwHovered&&!fwHoverSuppressed))&&(!fwDrag||fwDrag.pan);
 fwStage.classList.toggle("fw-zoomed",show);
 fwStage.style.touchAction=fwZoomLocked?"none":"pan-y";
 fwStage.style.setProperty("--fw-zoom",show?"2":"1");
 fwStage.style.setProperty("--fw-x",fwPanX+"%");
 fwStage.style.setProperty("--fw-y",fwPanY+"%");
 $("fwZoom").setAttribute("aria-pressed",String(fwZoomLocked));
 $("fwZoomLabel").textContent=fwZoomLocked?"Zoom out":"Zoom 2×";
}
function fwResetZoom(){
 fwZoomLocked=false;fwHovered=false;fwHoverSuppressed=false;fwPanX=50;fwPanY=50;fwApplyZoom();
}
function fwSetAngle(index,announce=true){
 if(!current||!tryFitMode)return;
 const next=(Number(index)%4+4)%4,src=fwAngleSource(current.id,next);
 if(!src)return;
 fwAngle=next;
 const img=$("quickModelImage");
 if(img.dataset.productId!==String(current.id)||img.dataset.angle!==String(next)||img.src!==src){
   img.src=src;img.dataset.productId=String(current.id);img.dataset.angle=String(next)
 }
 img.alt=fwAngleNames[next]+" view of adult model wearing "+current.name+" in "+current.color;
 $("fwModelAngle").textContent=fwAngleNames[next]+" · "+fwAngleDegrees[next]+"°";
 document.querySelectorAll("[data-fw-angle]").forEach(b=>b.setAttribute("aria-pressed",String(Number(b.dataset.fwAngle)===next)));
 if(announce)$("quickModelStatus").textContent=fwAngleNames[next]+" view: "+current.name+", "+current.color+".";
}
function fwSelectAngle(index,announce=true){
 fwStopSpin();fwResetZoom();fwSetAngle(index,announce);
}
function fwLocatePointer(e){
 const r=fwStage.getBoundingClientRect(),img=$("quickModelImage");
 // Compute the displayed image's untransformed box, excluding the letterboxed margins.
 const iw=img.offsetWidth||r.width,ih=img.offsetHeight||r.height;
 const left=r.left+(r.width-iw)/2,top=r.top+(r.height-ih)/2;
 fwPanX=fwClamp((e.clientX-left)/Math.max(iw,1)*100,0,100);
 fwPanY=fwClamp((e.clientY-top)/Math.max(ih,1)*100,0,100);
}
function fwToggleZoom(){
 fwStopSpin();
 fwZoomLocked=!fwZoomLocked;fwHoverSuppressed=!fwZoomLocked;
 fwHovered=false;fwPanX=50;fwPanY=50;fwApplyZoom();
 $("quickModelStatus").textContent=fwZoomLocked?"Zoom locked at 2 times. Move pointer to inspect.":"Zoom reset.";
}
function fwToggleSpin(){
 if(fwSpinTimer!==null){fwStopSpin();return}
 fwResetZoom();
 $("fwSpin").setAttribute("aria-pressed","true");$("fwSpinLabel").textContent="Pause rotation";
 fwSpinTimer=setInterval(()=>{if(!tryFitMode||!$("productOverlay").classList.contains("open")){fwStopSpin();return}fwSetAngle(fwNextAngle(1),false)},1100);
}
function fwResetViewer(id){
 fwStopSpin();fwDrag=null;fwStage.classList.remove("fw-dragging");fwResetZoom();fwAngle=0;if(id){fwWarm(id);fwUpdateAngleControls(id)}
}
fwStage.addEventListener("pointerenter",e=>{
 if(e.pointerType!=="mouse")return;
 fwHovered=true;fwHoverSuppressed=false;fwLocatePointer(e);
 fwStopSpin();fwApplyZoom()
});
fwStage.addEventListener("pointerleave",()=>{
 if(!fwDrag){fwHovered=false;fwHoverSuppressed=false;if(!fwZoomLocked){fwPanX=50;fwPanY=50}fwApplyZoom()}
});
fwStage.addEventListener("pointerdown",e=>{
 if(e.button!==0||!tryFitMode)return;
 fwStopSpin();
 fwDrag={id:e.pointerId,startX:e.clientX,startY:e.clientY,stepX:e.clientX,moved:false,angle:fwAngle,pan:fwZoomLocked&&e.pointerType!=="mouse"};
 fwStage.classList.add("fw-dragging");
 if(fwDrag.pan){fwLocatePointer(e)}
 else {fwZoomLocked=false;fwHovered=false;fwHoverSuppressed=true;}
 try{fwStage.setPointerCapture(e.pointerId)}catch{}
 fwApplyZoom();
});
fwStage.addEventListener("pointermove",e=>{
 if(fwDrag&&fwDrag.id===e.pointerId){
  const dx=e.clientX-fwDrag.startX;
  if(Math.abs(dx)>10||Math.abs(e.clientY-fwDrag.startY)>10)fwDrag.moved=true;
  if(fwDrag.pan){fwLocatePointer(e);fwStage.style.setProperty("--fw-zoom","2");fwStage.style.setProperty("--fw-x",fwPanX+"%");fwStage.style.setProperty("--fw-y",fwPanY+"%");return}
  const steps=Math.trunc((e.clientX-fwDrag.stepX)/55);
  if(steps){fwSetAngle(fwNextAngle(-steps),false);fwDrag.stepX+=steps*55}
  return
 }
 if(e.pointerType==="mouse"){fwHovered=true;fwLocatePointer(e);fwApplyZoom()}
});
function fwFinishDrag(e,cancelled=false){
 if(!fwDrag||fwDrag.id!==e.pointerId)return;
 const moved=fwDrag.moved,changed=fwDrag.angle!==fwAngle,pan=fwDrag.pan;fwDrag=null;
 fwStage.classList.remove("fw-dragging");
 try{if(fwStage.hasPointerCapture(e.pointerId))fwStage.releasePointerCapture(e.pointerId)}catch{}
 if(changed)$("quickModelStatus").textContent=fwAngleNames[fwAngle]+" view.";
 if(!cancelled&&!moved&&e.pointerType!=="mouse"&&!pan)fwToggleZoom();
 else if(!cancelled&&e.pointerType==="mouse"){fwHovered=true;fwHoverSuppressed=false;fwLocatePointer(e)}
 else if(!fwZoomLocked){fwHovered=false}
 fwApplyZoom();
}
fwStage.addEventListener("pointerup",e=>fwFinishDrag(e));
fwStage.addEventListener("pointercancel",e=>fwFinishDrag(e,true));
fwStage.addEventListener("lostpointercapture",e=>fwFinishDrag(e,true));
fwStage.addEventListener("keydown",e=>{
 if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();fwSelectAngle(fwNextAngle(e.key==="ArrowRight"?1:-1))}
 else if(e.key==="+"||e.key==="="||e.key==="-"){e.preventDefault();if((e.key==="-"&&fwZoomLocked)||(e.key!=="-"&&!fwZoomLocked))fwToggleZoom()}
 else if(e.key==="Home"){e.preventDefault();fwSelectAngle(0)}
});
document.querySelectorAll("[data-fw-angle]").forEach(b=>b.addEventListener("click",()=>fwSelectAngle(Number(b.dataset.fwAngle))));
$("fwSpin").addEventListener("click",fwToggleSpin);
$("fwZoom").addEventListener("click",fwToggleZoom);
$("fwReset").addEventListener("click",()=>fwSelectAngle(0));


let fwMicroX=50,fwMicroY=50;
const fwMicroStage=$("fwMicroStage");
function fwMicroApply(){
 const zoom=fwMicroLevel>1;
 fwMicroStage.classList.toggle("fw-micro-zoomed",zoom);
 fwMicroStage.style.setProperty("--fw-micro-scale",String(fwMicroLevel));
 fwMicroStage.style.setProperty("--fw-micro-x",fwMicroX+"%");
 fwMicroStage.style.setProperty("--fw-micro-y",fwMicroY+"%");
 $("fwMicroRange").value=String(fwMicroLevel);
 $("fwMicroRange").setAttribute("aria-valuetext",fwMicroLevel+" times");
 $("fwMicroScaleValue").textContent=fwMicroLevel+"×";
}
function fwMicroStopTouch(){
 if(fwMicroTouch===null)return;
 const id=fwMicroTouch;fwMicroTouch=null;
 try{if(fwMicroStage.hasPointerCapture(id))fwMicroStage.releasePointerCapture(id)}catch{}
}
function fwMicroSetZone(zone){
 if(!current||!["overview","texture","trim","finish"].includes(zone))return;
 fwMicroZone=zone;
 const finish={1:[2,46,89],2:[2,45,89],3:[2,65,72],4:[2,67,71],5:[2,88,38],6:[2,71,83]}[current.id]||[2,78,82];
 const picked={overview:[1,50,50],texture:[2,52,54],trim:[2,50,18],finish}[zone];
 [fwMicroLevel,fwMicroX,fwMicroY]=picked;
 document.querySelectorAll("[data-fw-zone]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.fwZone===zone)));
 $("fwMicroCaption").textContent=zone==="overview"?"MACRO VIEW":zone==="texture"?"FABRIC TEXTURE":zone==="trim"?(current.cat==="Vests"?"NECKLINE":"WAISTBAND"):"STITCHING / FINISH";
 fwMicroApply();
 $("quickModelStatus").textContent=$("fwMicroCaption").textContent+" detail: "+current.name+".";
}
function fwMicroRender(){
 if(!current)return;
 const img=$("fwMicroImage"),src=fwMacroImages[current.id];
 if(src){if(img.dataset.productId!==String(current.id)){img.src=src;img.dataset.productId=String(current.id)}img.alt="Illustrative macro photograph of "+current.name+" in "+current.color}
 else{img.removeAttribute("src");img.alt="Fabric detail illustration unavailable for "+current.name}
 $("fwMicroTrim").textContent=current.cat==="Vests"?"Neckline":"Waistband";
 fwMicroStopTouch();fwMicroSetZone("overview");
}
function fwFeatureIndicators(mode){
 fwFeatureMode=mode;
 $("fwMicroPreview").hidden=mode!=="micro";
 $("fwMicroTab").setAttribute("aria-pressed",String(mode==="micro"));
 if(mode!=="micro")fwMicroStopTouch();
}
function fwSelectFeature(mode,scroll=false){
 if(!current)return;
 if(mode==="tryfit"){setTryFitMode(true);return}
 if(mode==="product"){setTryFitMode(false);return}
 if(mode==="micro"&&!fwMacroImages[current.id]){notify("Fabric detail illustration unavailable for this product.");return}
 setTryFitMode(false,false);
 $("quickPhoto").hidden=true;
 $("quickProductView").setAttribute("aria-pressed","false");
 fwFeatureIndicators(mode);
 if(mode==="micro")fwMicroRender();
 if(scroll&&window.matchMedia("(max-width:760px)").matches)$("quickProductView").parentElement.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});
}
function fwMicroLocate(e){
 const r=fwMicroStage.getBoundingClientRect(),img=$("fwMicroImage"),iw=img.offsetWidth||r.width,ih=img.offsetHeight||r.height;
 fwMicroX=fwClamp((e.clientX-r.left-(r.width-iw)/2)/Math.max(1,iw)*100,0,100);
 fwMicroY=fwClamp((e.clientY-r.top-(r.height-ih)/2)/Math.max(1,ih)*100,0,100);
 fwMicroApply();
}
fwMicroStage.addEventListener("pointermove",e=>{if(fwFeatureMode==="micro"&&fwMicroLevel>1&&(e.pointerType==="mouse"||e.pointerType==="pen"||fwMicroTouch===e.pointerId))fwMicroLocate(e)});
fwMicroStage.addEventListener("pointerdown",e=>{if(fwFeatureMode!=="micro"||fwMicroLevel<=1||e.pointerType!=="touch")return;fwMicroTouch=e.pointerId;try{fwMicroStage.setPointerCapture(e.pointerId)}catch{}fwMicroLocate(e)});
for(const name of ["pointerup","pointercancel","lostpointercapture"]){fwMicroStage.addEventListener(name,e=>{if(fwMicroTouch===e.pointerId)fwMicroStopTouch()})}
fwMicroStage.addEventListener("keydown",e=>{
 if(fwFeatureMode!=="micro")return;
 if(e.key==="+"||e.key==="="||e.key==="-"){e.preventDefault();fwMicroLevel=fwClamp(fwMicroLevel+(e.key==="-"?-1:1),1,5);fwMicroApply()}
 else if(fwMicroLevel>1&&["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)){e.preventDefault();fwMicroX=fwClamp(fwMicroX+(e.key==="ArrowLeft"?-10:e.key==="ArrowRight"?10:0),0,100);fwMicroY=fwClamp(fwMicroY+(e.key==="ArrowUp"?-10:e.key==="ArrowDown"?10:0),0,100);fwMicroApply()}
 else if(e.key==="Home"){e.preventDefault();fwMicroSetZone("overview")}
});
$("fwMicroRange").addEventListener("input",e=>{fwMicroLevel=fwClamp(Number(e.target.value)||1,1,5);fwMicroApply()});
document.querySelectorAll("[data-fw-zone]").forEach(b=>b.addEventListener("click",()=>{if(fwFeatureMode==="micro")fwMicroSetZone(b.dataset.fwZone)}));
$("fwMicroTab").addEventListener("click",()=>fwSelectFeature("micro"));
$("fwQuickCompare").addEventListener("click",fwCompareFromProduct);
$("fwCompareThird").addEventListener("click",fwCompareToggleThird);
$("fwDifferencesOnly").addEventListener("change",e=>{fwDifferencesOnly=e.target.checked;fwCompareRender()});
$("fwCompareGrid").addEventListener("change",e=>{const pick=e.target.closest?.("[data-fw-compare-pick]");if(pick)fwComparePick(pick.dataset.fwComparePick,pick.value)});

function setTryFitMode(show,announce=true){
 tryFitMode=Boolean(show&&current&&tryFitImages[current.id]);
 fwFeatureIndicators(tryFitMode?"tryfit":"product");
 $("quickPhoto").hidden=tryFitMode;
 $("quickModelPreview").hidden=!tryFitMode;
 $("quickProductView").setAttribute("aria-pressed",String(!tryFitMode));
 $("quickTryFit").setAttribute("aria-pressed",String(tryFitMode));
 $("quickTryFitAction").setAttribute("aria-pressed",String(tryFitMode));
 $("quickFitActionText").textContent=tryFitMode?"Back to product view":"Try Fit · see on a model";
 if(tryFitMode){
  const img=$("quickModelImage");
  if(img.dataset.productId!==String(current.id)){fwResetViewer(current.id);fwSetAngle(0,false)}
  else {fwWarm(current.id);fwUpdateAngleControls(current.id);fwSetAngle(fwAngle,false)}
  $("quickModelLabel").textContent=current.color+" · "+current.name;
  if(announce)$("quickModelStatus").textContent="Model preview updated: "+current.name+", "+current.color+".";
 }else{fwResetViewer();if(announce)$("quickModelStatus").textContent="Product view selected.";}
}
function quickView(id,fromColour=false,writeHistory=true){const keepFeature=fromColour?fwFeatureMode:"product";const keepModel=fromColour&&tryFitMode;current=product(id);if(!current)return;currentSize="";$("quickTitle").textContent=current.name;$("quickCode").textContent=current.code;$("quickCategory").textContent="FITWERZ / "+current.cat;$("quickFabric").textContent=current.fabric+" · "+current.color;$("quickDesc").textContent=current.desc;$("quickPrice").innerHTML=fwOfferPrice(current)+'<span class="fw-offer-note">Illustrative offer · pricing pending approval.</span>';$("quickPhoto").style.backgroundPosition=current.pos;$("quickPhoto").setAttribute("role","img");$("quickPhoto").setAttribute("aria-label",current.name+" · "+current.color);showDetails(current);$("fwMicroTab").disabled=!fwMacroImages[current.id];$("sizeError").textContent="";$("sizeOptions").innerHTML=sizes.map(s=>'<button class="size" data-size="'+s+'" aria-pressed="false">'+s+'</button>').join("");setTryFitMode(keepModel,fromColour);if(keepFeature==="micro")fwSelectFeature("micro",false);fwRenderSimilar(current);fwProductRoute(current.id,fromColour,writeHistory);if(fromColour){const selected=$("quickColors").querySelector(".active");if(selected)selected.focus({preventScroll:true});if((tryFitMode||fwFeatureMode==="micro")&&window.matchMedia("(max-width:760px)").matches)$( "quickTryFit").parentElement.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"});}}
function addBag(){if(!current||!currentSize){$("sizeError").textContent="Please select a size.";return}let row=bag.find(i=>i.id===current.id&&i.size===currentSize);if(row){row.qty=Math.min(99,row.qty+1)}else{bag.push({id:current.id,size:currentSize,qty:1})}counters();renderBag();notify("Added to bag");openOverlay("bagOverlay")}
function packMath(items){const base=items.reduce((a,i)=>a+product(i.id).price,0),rate=packRates[items.length]||0,save=Math.round(base*rate/100);return{base,save,total:base-save,rate}}
function bagMath(){const singles=bag.reduce((a,i)=>a+product(i.id).price*i.qty,0),packTotals=packs.map(p=>packMath(p.items)),base=singles+packTotals.reduce((a,v)=>a+v.base,0),packSave=packTotals.reduce((a,v)=>a+v.save,0),promo=couponApplied?Math.round(singles*.10):0;return{base,packSave,promo,total:base-packSave-promo}}
function renderBag(){const totals=bagMath();$("baseSubtotal").textContent=money(totals.base);$("packSaving").textContent="− "+money(totals.packSave);$("promoSaving").textContent="− "+money(totals.promo);$("subtotal").textContent=money(totals.total);$("copyBag").disabled=bag.length===0&&packs.length===0;$("fwCheckout").disabled=$("copyBag").disabled;
 const singles=bag.map((i,k)=>{const p=product(i.id);return '<div class="drawer-item">'+shot(p)+'<div><h3>'+p.name+'</h3><p>Size '+i.size+' · '+p.color+'</p><strong>'+money(p.price*i.qty)+'</strong><div class="mini-controls"><button data-qty="'+k+'" data-delta="-1" aria-label="Decrease quantity">−</button><span>'+i.qty+'</span><button data-qty="'+k+'" data-delta="1" aria-label="Increase quantity">+</button><button data-remove="'+k+'">Remove</button></div></div></div>'}).join("");
 const groups=packs.map((p,k)=>{const math=packMath(p.items);return '<div class="drawer-item"><div class="bundle-badge">'+p.items.length+'-PIECE<br>PACK</div><div><h3>Custom essentials pack</h3><div class="bundle-desc">'+p.items.map(i=>product(i.id).name+' ('+i.size+')').join("<br>")+'</div><strong>'+money(math.total)+'</strong> <span class="saving-text" style="font-size:12px">Save '+money(math.save)+'</span><div class="mini-controls"><button data-remove-pack="'+k+'">Remove pack</button></div></div></div>'}).join("");
 $("bagItems").innerHTML=singles+groups||'<p class="muted">Your bag is empty. Explore the collection or build a value pack.</p>';
 if(couponApplied){$("couponInput").value="FITWELCOME";$("couponStatus").textContent="Demo 10% promo applied to singles.";$("couponStatus").classList.remove("invalid");$("applyCoupon").textContent="Remove"}else{$("applyCoupon").textContent="Apply"}
}
function showPack(n){packCount=packRates[n]?Number(n):3;let old=packDraft.slice();packDraft=Array.from({length:packCount},(_,i)=>old[i]||{id:catalog[i%catalog.length].id,size:""});renderPackRows();openOverlay("packOverlay")}
function renderPackRows(){document.querySelectorAll("[data-pack-size]").forEach(b=>{b.classList.toggle("active",Number(b.dataset.packSize)===packCount);b.setAttribute("aria-pressed",String(Number(b.dataset.packSize)===packCount))});
 $("packRows").innerHTML=packDraft.map((i,k)=>'<div class="pack-row"><label for="packProduct'+k+'">#'+(k+1)+'</label><select id="packProduct'+k+'" data-pack-item="'+k+'" aria-label="Product '+(k+1)+'">'+catalog.map(p=>'<option value="'+p.id+'" '+(p.id===i.id?"selected":"")+'>'+p.name+' · '+money(p.price)+'</option>').join("")+'</select><select data-pack-fit="'+k+'" aria-label="Size for item '+(k+1)+'"><option value="">Size</option>'+sizes.map(sz=>'<option value="'+sz+'" '+(sz===i.size?"selected":"")+'>'+sz+'</option>').join("")+'</select></div>').join("");
 $("packError").textContent="";updatePackTotals()
}
function updatePackTotals(){const m=packMath(packDraft);$("packBase").textContent=money(m.base);$("packDiscount").textContent=money(m.save);$("packPrice").textContent=money(m.total)}
function addPack(){if(packDraft.length!==packCount||packDraft.some(i=>!sizes.includes(i.size))){$("packError").textContent="Select a size for every item in your pack.";return}packs.push({items:packDraft.map(i=>({id:i.id,size:i.size}))});packDraft=[];counters();renderBag();notify(packCount+"-piece pack added to bag");openOverlay("bagOverlay")}
function applyCoupon(){const status=$("couponStatus");if(couponApplied){couponApplied=false;$("couponInput").value="";status.textContent="Demo promo removed."}else if($("couponInput").value.trim().toUpperCase()==="FITWELCOME"){couponApplied=true;status.textContent="Demo 10% promo applied to singles.";status.classList.remove("invalid")}else{status.textContent="Demo code not recognised. Try FITWELCOME.";status.classList.add("invalid");return}status.classList.remove("invalid");counters();renderBag()}
function validatePin(){const pin=$("pinInput").value.trim();$("pinResult").textContent=/^[1-9][0-9]{5}$/.test(pin)?"Valid PIN format. Live delivery coverage and ETA will be confirmed at launch.":"Enter a valid six-digit Indian PIN code."}
function openCare(kind){const title=$("careTitle"),body=$("careBody");$("careOverlay").querySelector(".care-modal").classList.toggle("fw-track-modal",kind==="track");
 if(kind==="track"){title.textContent="Track your order";body.innerHTML=fwTrackingMarkup();fwTrackStage=2;fwTrackBindForm()}
 else if(kind==="returns"){title.textContent="Returns & exchanges";body.innerHTML='<p>FITWERZ is preparing its returns and exchange process.</p><details open><summary>Innerwear return eligibility</summary><p>Final product hygiene, packaging and eligibility rules will be published before sales begin.</p></details><details><summary>Size exchanges</summary><p>Use the fit guide as a starting point. Final exchange terms and any charges are pending.</p></details><details><summary>How to request assistance</summary><p>A customer-service and order management integration will be required for actual requests. No requests are submitted in this preview.</p></details>'}
 else{title.textContent="FAQs & garment care";body.innerHTML='<p>Helpful information for the proposed FITWERZ menswear collection.</p><details open><summary>Can I place an order?</summary><p>This site is a working storefront preview. Payments, inventory and dispatch are not connected.</p></details><details><summary>How do I find my size?</summary><p>Use the fit finder with your waist or chest measurement. Final size charts will be confirmed with the supplier.</p><button class="outline" data-fit style="margin-top:9px">Open fit finder</button></details><details><summary>How do value packs work?</summary><p>Choose two, three or four pieces and a size for each. The displayed savings are illustrative, not a live offer.</p></details><details><summary>How should I care for my innerwear?</summary><p>Wash with similar colours and follow the garment care label once the products launch.</p></details><details><summary>Can I share FITWERZ with a friend?</summary><p>Share the brand website. Referral rewards are not yet configured.</p><button class="outline" id="shareCare" style="margin-top:9px">Copy brand link</button></details>'}
 openOverlay("careOverlay");
}

// Demonstration only: no real shipment, courier API, customer address, or GPS data.
const fwTrackDemoRef="FW-1001";
const fwTrackSteps=[
 {name:"Order confirmed",short:"Confirmed",desc:"The sample order was received.",location:"Tiruppur · Order desk",icon:"check"},
 {name:"Packed",short:"Packed",desc:"Your sample garment has been packed and labelled.",location:"Tiruppur · Packing facility",icon:"box"},
 {name:"In transit",short:"In transit",desc:"The sample courier has scanned the parcel at a regional hub.",location:"Palakkad · Transit hub",icon:"truck"},
 {name:"Out for delivery",short:"Out for delivery",desc:"The sample parcel is with a local delivery team.",location:"Kochi · Delivery area",icon:"pin"},
 {name:"Delivered",short:"Delivered",desc:"Sample delivery marked complete.",location:"Kochi · Destination",icon:"home"}
];
const fwTrackIcons={
 check:'<path d="M20 11a8 8 0 1 1-4.7-7.3"/><path d="m9 11 3 3 8-9"/>',
 box:'<path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10M7.5 5l9 4"/>',
 truck:'<path d="M2 5h12v12H2zM14 9h4l4 4v4h-8M14 13h8"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
 pin:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.6"/>',
 home:'<path d="m3 11 9-8 9 8M5 10v10h14V10m-10 10v-6h6v6"/>'
};
let fwTrackStage=2,fwTrackDemoOpen=false;
const fwTrackIcon=(name)=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+fwTrackIcons[name]+'</svg>';
function fwTrackingMarkup(){
 return '<p class="fw-track-intro">Follow your parcel from confirmation to delivery. This preview uses sample shipment data; real courier updates are not connected.</p><form class="fw-track-form" id="fwTrackingForm"><div class="fw-track-input-wrap"><label for="trackRef">Order reference</label><input id="trackRef" class="care-input" placeholder="e.g. FW-1001" autocomplete="off" autocapitalize="characters" maxlength="50"></div><button class="primary" id="checkTrack" type="submit">Track order</button></form><button type="button" class="fw-track-demo-link" id="fwTrackExample">View example order FW-1001 →</button><div id="fwTrackMessage" class="fw-track-message fw-track-result" role="status" hidden></div><div id="trackResult" class="fw-track-result" hidden></div>';
}
function fwTrackBindForm(){
 fwTrackDemoOpen=false;
 $("fwTrackingForm").addEventListener("submit",e=>{e.preventDefault();checkTrack()});
}
function fwTrackDate(days,hours,minutes){
 const d=new Date();
 d.setDate(d.getDate()+days);
 d.setHours(hours,minutes,0,0);
 return d;
}
function fwTrackDates(){
 const d=fwTrackDate(-2,10,0);
 const fmt=new Intl.DateTimeFormat("en-IN",{day:"numeric",month:"short",year:"numeric",hour:"numeric",minute:"2-digit",hour12:true});
 const elapsed=[0,3,22,44,49];
 return elapsed.map(hours=>fmt.format(new Date(d.getTime()+hours*3600000)));
}
function fwTrackEta(){
 const fmt=new Intl.DateTimeFormat("en-IN",{weekday:"long",day:"numeric",month:"long"});
 return fmt.format(fwTrackDate(0,18,0));
}
function fwTrackingRender(){
 const result=$("trackResult"),status=fwTrackSteps[fwTrackStage],dates=fwTrackDates(),p=product(1),routeProgress=[0,0,50,91,100][fwTrackStage];
 const timeline=fwTrackSteps.map((step,i)=>'<li class="'+(i<fwTrackStage?'fw-done':i===fwTrackStage?'fw-active':'')+'"'+(i===fwTrackStage?' aria-current="step"':'')+'><span class="fw-track-dot">'+fwTrackIcon(i<fwTrackStage?"check":step.icon)+'</span><span>'+step.short+'</span></li>').join("");
 const events=fwTrackSteps.slice(0,fwTrackStage+1).map((step,i)=>({step,date:dates[i]})).reverse().map(({step,date})=>'<li><strong>'+step.name+' · '+step.location+'</strong><time>'+date+' (sample)</time><p>'+step.desc+'</p></li>').join("");
 result.hidden=false;
 result.innerHTML='<div class="fw-track-board"><div class="fw-track-head"><div><div class="fw-track-order">Order '+fwTrackDemoRef+'</div><div class="fw-track-status" role="status" aria-live="polite">'+status.name+'</div><p class="fw-track-eta">'+(fwTrackStage===4?'Sample delivered on':'Illustrative estimated delivery')+'<strong>'+fwTrackEta()+'</strong></p></div><span class="fw-track-badge">DEMO SHIPMENT</span></div><div class="fw-track-body"><ol class="fw-track-progress" aria-label="Delivery milestones">'+timeline+'</ol><section class="fw-track-route"><div class="fw-track-route-top"><strong>Shipment journey</strong><span>Illustrated route · not GPS</span></div><div class="fw-route-line" style="--fw-progress:'+routeProgress+'%" aria-hidden="true"><div class="fw-route-rail"></div><div class="fw-route-fill"></div><span class="fw-route-node fw-done" style="left:0%"></span><span class="fw-route-node '+(routeProgress>=50?'fw-done':'')+'" style="left:50%"></span><span class="fw-route-node '+(routeProgress===100?'fw-done':'')+'" style="left:100%"></span><span class="fw-route-truck">'+fwTrackIcon(fwTrackStage===4?"check":"truck")+'</span></div><div class="fw-route-labels"><span>Tiruppur</span><span>Palakkad</span><span>Kochi</span></div><p class="fw-route-location"><strong>Last sample update:</strong> '+status.location+'</p></section><div class="fw-track-details"><section><h3>Shipment details</h3><p><strong>Carrier:</strong> Demo courier</p><p><strong>Sample tracking ID:</strong> DEMO-FW-1001</p><p><strong>Destination:</strong> Kochi, Kerala (sample)</p></section><section><h3>Order contents</h3><div class="fw-track-item">'+shot(p)+'<div><strong>'+p.name+'</strong><p>'+p.color+' · M · Qty 1</p></div></div></section></div><section class="fw-track-events"><h3>Shipment updates</h3><ol class="fw-track-event-list">'+events+'</ol></section><div class="fw-track-controls"><button type="button" id="fwTrackAdvance"'+(fwTrackStage===4?' disabled':'')+'>Simulate next stage</button><button type="button" id="fwTrackReset">Reset demo</button><button type="button" id="fwTrackRefresh">Refresh sample</button></div><p class="fw-track-note">All dates, locations and delivery events are illustrative. No amount has been charged and no order has been placed. Real tracking will require an authorized order-management and courier connection.</p></div></div>';
}
function checkTrack(){
 const v=$("trackRef").value.trim().toUpperCase(),message=$("fwTrackMessage"),result=$("trackResult");
 if(v!==fwTrackDemoRef){
  fwTrackDemoOpen=false;
  result.hidden=true;result.innerHTML="";
  message.hidden=false;
  message.textContent=v?'Live tracking is not connected. Only the example order FW-1001 can be viewed in this preview.':'Please enter an order reference, or choose the example order.';
  return false
 }
 fwTrackDemoOpen=true;message.hidden=true;fwTrackStage=2;fwTrackingRender();return true
}
function fwTrackExample(){
 $("trackRef").value=fwTrackDemoRef;checkTrack();
}
function fwTrackAdvance(){
 if(!fwTrackDemoOpen||fwTrackStage>=4)return false;
 fwTrackStage+=1;fwTrackingRender();
 const b=$("fwTrackAdvance");if(b.disabled)$("fwTrackReset").focus({preventScroll:true});else b.focus({preventScroll:true});return true;
}
function fwTrackReset(){
 if(!fwTrackDemoOpen)return false;
 fwTrackStage=0;fwTrackingRender();$("fwTrackAdvance").focus({preventScroll:true});return true;
}
function shareBrand(){const link="https://www.fitwerz.in/";if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(link).then(()=>notify("FITWERZ website link copied")).catch(()=>fallbackCopy(link,"FITWERZ website link copied"))}else fallbackCopy(link,"FITWERZ website link copied")}
function renderSaved(){$("savedItems").innerHTML=saved.length?saved.map(id=>{const p=product(id);return '<div class="drawer-item">'+shot(p)+'<div><h3>'+p.name+'</h3><p>'+p.color+' · '+money(p.price)+'</p><div class="mini-controls"><button data-view="'+p.id+'">View / select size</button><button data-save="'+p.id+'">Remove</button></div></div></div>'}).join(""):'<p class="muted">Save a product using its heart icon to find it here.</p>'}
function fitOpen(cat){$("fitCategory").value=cat==="Vests"?"vest":"underwear";fwFinderUnit="cm";$("measurement").value="";updateFitLabel();openOverlay("fitOverlay")}
function updateFitLabel(){const type=$("fitCategory").value,isVest=type==="vest",unit=fwFinderUnit,ranges=fwSizeRange(type,unit),input=$("measurement");$("measurementLabel").textContent=(isVest?"Chest":"Waist")+" measurement ("+(unit==="cm"?"cm":"inches")+")";$("fwFinderChartLabel").textContent=(isVest?"Chest":"Waist")+" size chart";$("fwFinderChart").innerHTML=fwSizeTable(type,unit);$("fwFinderChart").parentElement.nextElementSibling.textContent=isVest?"Measure around the fullest part of your chest with a comfortably snug tape.":"Measure around your natural waist with a comfortably snug tape.";input.min=ranges[0][0];input.max=ranges[ranges.length-1][1];input.placeholder="e.g. "+(unit==="cm"?(isVest?99:81):(isVest?39:32));document.querySelectorAll("[data-finder-unit]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.finderUnit===unit)));$("fitResult").classList.remove("visible")}
function recommendedSize(type,n,unit="in"){if(!Number.isFinite(n)||n<=0)return null;const cut=fwSizeRange(type,unit);const found=cut.findIndex(r=>n>=r[0]&&n<=r[1]);return found<0?null:sizes[found]}
function showFit(){const result=$("fitResult"),input=$("measurement"),n=Number(input.value),type=$("fitCategory").value,ranges=fwSizeRange(type,fwFinderUnit),sz=recommendedSize(type,n,fwFinderUnit),unit=fwFinderUnit==="cm"?"cm":"in";result.classList.add("visible");if(sz){const i=sizes.indexOf(sz);result.textContent="Suggested size: "+sz+" · "+(type==="vest"?"Chest":"Waist")+" "+ranges[i].join("–")+" "+unit+". Confirm final garment sizing before purchase."}else if(input.value!==""&&n>ranges[0][0]&&n<ranges[ranges.length-1][1]){result.textContent="Your measurement falls between two size ranges in the proposed chart. Recheck the measurement and confirm fit before choosing a size."}else{result.textContent="Enter a measurement between "+ranges[0][0]+" and "+ranges[ranges.length-1][1]+" "+unit+"."}}
function copySummary(){const lines=bag.map(i=>{const p=product(i.id);return p.name+" | "+i.size+" | "+i.qty+" × "+money(p.price)});packs.forEach(p=>lines.push(p.items.length+"-piece pack: "+p.items.map(i=>product(i.id).name+" ("+i.size+")").join(", ")+" · "+money(packMath(p.items).total)));const summary="FITWERZ concept bag\n"+lines.join("\n")+"\nIndicative total: "+$("subtotal").textContent+"\nPreview only; no order placed.";if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(summary).then(()=>notify("Bag summary copied")).catch(()=>fallbackCopy(summary))}else{fallbackCopy(summary)}}
function fallbackCopy(t,message="Bag summary copied"){const ta=document.createElement("textarea");ta.value=t;ta.style.position="fixed";ta.style.opacity="0";document.body.appendChild(ta);ta.select();let ok=false;try{ok=document.execCommand("copy")}catch(e){}ta.remove();if(ok)notify(message);else{window.prompt("Copy this text",t)}}
document.addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;
 if(b.hasAttribute("data-jump")){fwReturnShop(b.dataset.jump,true,false);$(b.dataset.jump).scrollIntoView({behavior:"smooth",block:"start"})}
 else if(b.hasAttribute("data-need"))applyNeed(b.dataset.need);
 else if(b.hasAttribute("data-pack"))showPack(Number(b.dataset.pack));
 else if(b.hasAttribute("data-pack-size")){const n=Number(b.dataset.packSize);const old=packDraft.slice();packCount=n;packDraft=Array.from({length:n},(_,i)=>old[i]||{id:catalog[i%catalog.length].id,size:""});renderPackRows()}
 else if(b.hasAttribute("data-care"))openCare(b.dataset.care);
 else if(b.id==="fwTrackExample")fwTrackExample();
 else if(b.id==="fwTrackAdvance")fwTrackAdvance();
 else if(b.id==="fwTrackReset")fwTrackReset();
 else if(b.id==="fwTrackRefresh"&&fwTrackDemoOpen){fwTrackingRender();$("fwTrackRefresh").focus({preventScroll:true});notify("Sample tracking refreshed · no courier connection.")}
 else if(b.id==="shareCare"||b.id==="shareBrand")shareBrand();
 else if(b.hasAttribute("data-cat"))navigateCategory(b.dataset.cat);
 else if(b.hasAttribute("data-filter")){category=b.dataset.filter;activeNeed="";renderCatalog()}
 else if(b.hasAttribute("data-fabric")){category="All";activeNeed="";$("query").value="";$("colorFilter").value="All";$("fabricFilter").value=b.dataset.fabric;renderCatalog();$("shop").scrollIntoView({behavior:"smooth"})}
 else if(b.hasAttribute("data-fit"))fitOpen(category);
 else if(b.hasAttribute("data-fw-home-colour"))fwHomePick(b.dataset.fwHomeSlot,b.dataset.fwHomeColour);
 else if(b.hasAttribute("data-view"))quickView(b.dataset.view,Boolean(b.closest("#quickColors")));
 else if(b.hasAttribute("data-save"))toggleSaved(b.dataset.save);
 else if(b.hasAttribute("data-close"))closeOverlay(b.dataset.close);
 else if(b.hasAttribute("data-size")){currentSize=b.dataset.size;document.querySelectorAll(".size").forEach(el=>{el.classList.toggle("active",el===b);el.setAttribute("aria-pressed",String(el===b))});$("sizeError").textContent=""}
 else if(b.hasAttribute("data-qty")){const i=Number(b.dataset.qty);if(bag[i]){bag[i].qty=Math.min(99,bag[i].qty+Number(b.dataset.delta));if(bag[i].qty<=0)bag.splice(i,1);counters();renderBag()}}
 else if(b.hasAttribute("data-remove-pack")){packs.splice(Number(b.dataset.removePack),1);counters();renderBag()}
 else if(b.hasAttribute("data-remove")){bag.splice(Number(b.dataset.remove),1);counters();renderBag()}
 else if(b.id==="clearFilters"){category="All";activeNeed="";$("query").value="";$("fabricFilter").value="All";$("colorFilter").value="All";renderCatalog()}
});
document.addEventListener("change",e=>{const n=e.target;if(n.matches("[data-pack-item]")){packDraft[Number(n.dataset.packItem)].id=Number(n.value);updatePackTotals()}else if(n.matches("[data-pack-fit]")){packDraft[Number(n.dataset.packFit)].size=n.value;$("packError").textContent=""}});
document.querySelectorAll(".overlay").forEach(el=>el.addEventListener("click",e=>{if(e.target===el)closeOverlay(el.id)}));
document.addEventListener("keydown",e=>{const el=document.querySelector(".overlay.open");if(!el)return;if(e.key==="Escape"){closeOverlay(el.id);return}if(e.key==="Tab"){const focus=[...el.querySelectorAll("button:not([disabled]),input,select,a[href]")].filter(n=>n.getClientRects().length);if(!focus.length)return;const first=focus[0],last=focus[focus.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}});
$("searchBtn").addEventListener("click",()=>{navigateCategory("All");$("query").focus({preventScroll:true})});
$("bagBtn").addEventListener("click",()=>{renderBag();openOverlay("bagOverlay")});
function openSaved(){renderSaved();openOverlay("savedOverlay")}
$("savedBtn").addEventListener("click",openSaved);$("footerSaved").addEventListener("click",openSaved);
$("query").addEventListener("input",()=>{if(/^fw[-\s]?\d{1,2}$/i.test($("query").value.trim())){category="All";$("fabricFilter").value="All";$("colorFilter").value="All";activeNeed=""}renderCatalog()});$("colorFilter").addEventListener("change",renderCatalog);$("fabricFilter").addEventListener("change",()=>{activeNeed="";renderCatalog()});$("sort").addEventListener("change",renderCatalog);$("addToBag").addEventListener("click",addBag);$("copyBag").addEventListener("click",copySummary);$("quickFit").addEventListener("click",fwOpenSizeGuide);$("fwBackShop").addEventListener("click",()=>fwReturnShop());document.querySelectorAll("[data-guide-unit]").forEach(b=>b.addEventListener("click",()=>{fwGuideUnit=b.dataset.guideUnit;fwRenderGuide()}));$("quickTryFit").addEventListener("click",()=>setTryFitMode(true));$("quickProductView").addEventListener("click",()=>setTryFitMode(false));$("quickTryFitAction").addEventListener("click",()=>{setTryFitMode(!tryFitMode);if(window.matchMedia("(max-width:760px)").matches){$("quickProductView").parentElement.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"})}});$("fitCategory").addEventListener("change",()=>{$("measurement").value="";updateFitLabel()});document.querySelectorAll("[data-finder-unit]").forEach(b=>b.addEventListener("click",()=>{if(fwFinderUnit===b.dataset.finderUnit)return;const input=$("measurement"),n=Number(input.value),had=input.value!==""&&Number.isFinite(n);fwFinderUnit=b.dataset.finderUnit;input.value=had?String(fwFinderUnit==="cm"?Math.round(n*2.54):Math.round(n/2.54*10)/10):"";updateFitLabel()}));$("measurement").addEventListener("input",()=>$("fitResult").classList.remove("visible"));$("fitCalc").addEventListener("click",showFit);$("pinCheck").addEventListener("click",validatePin);$("addPack").addEventListener("click",addPack);$("applyCoupon").addEventListener("click",applyCoupon);
const video=$("heroVideo"),toggle=$("videoToggle");function syncVideo(){toggle.textContent=video.paused?"▶":"Ⅱ";toggle.setAttribute("aria-label",video.paused?"Play video":"Pause video");toggle.setAttribute("aria-pressed",String(video.paused))}
video.addEventListener("play",syncVideo);video.addEventListener("pause",syncVideo);video.addEventListener("timeupdate",()=>{$("progress").style.width=(video.duration?video.currentTime/video.duration*100:0)+"%"});toggle.addEventListener("click",()=>{if(video.paused)video.play().catch(syncVideo);else video.pause()});video.muted=true;if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){video.removeAttribute("autoplay");video.pause()}else video.play().catch(syncVideo);syncVideo();

// Commercial preview only. All storage is local and no live transaction, stock or API is available.
const fwCommercialState={bamboo:false};
try{fwCommercialState.bamboo=localStorage.getItem("fw-bamboo-interest")==="1"}catch(e){}
const fwCommercialBody=$("fwCommercialBody");
function fwCommercialSet(title,html){$("fwCommercialTitle").textContent=title;fwCommercialBody.innerHTML=html;openOverlay("fwCommercialOverlay")}
function fwCommercialOutput(msg){const n=$("fwCommercialOutput");if(n)n.textContent=msg}
const fwConnectionMarkup='<ul class="fw-connection"><li><strong>Cart, pack builder & saved items</strong><span>Local preview</span></li><li><strong>Zoho Inventory / Books</strong><span>Not connected</span></li><li><strong>Payment gateway (e.g. Razorpay)</strong><span>Not connected</span></li><li><strong>Courier & PIN serviceability</strong><span>Not connected</span></li><li><strong>Customer accounts / order history</strong><span>Not connected</span></li><li><strong>WhatsApp Business support</strong><span>Number not configured</span></li></ul>';
const fwSupportText={
 en:{intro:"Choose a topic to get shopping guidance. This is a rule-based preview, not a live agent.",opts:["Find my size","Compare fabrics","Build a value pack","Track an order","Contact support"]},
 ml:{intro:"വാങ്ങൽ സഹായത്തിന് ഒരു വിഷയം തിരഞ്ഞെടുക്കുക. ഇത് ഒരു ഡെമോ മാത്രമാണ്.",opts:["ശരിയായ സൈസ് കണ്ടെത്തുക","ഫാബ്രിക്കുകൾ താരതമ്യം ചെയ്യുക","വാല്യൂ പാക്ക് തിരഞ്ഞെടുക്കുക","ഓർഡർ ട്രാക്ക് ചെയ്യുക","സഹായത്തിനായി ബന്ധപ്പെടുക"]}
};
function fwSupportMarkup(lang="en"){const t=fwSupportText[lang]||fwSupportText.en;return '<p class="fw-cm-note">'+t.intro+'</p><label class="fw-cm-field" for="fwSupportLanguage">Language / ഭാഷ</label><select id="fwSupportLanguage"><option value="en" '+(lang==="en"?"selected":"")+'>English</option><option value="ml" '+(lang==="ml"?"selected":"")+'>മലയാളം</option></select><div class="fw-cm-actions"><button data-fit>'+t.opts[0]+'</button><button data-fw-commercial="fabric">'+t.opts[1]+'</button><button data-pack="3">'+t.opts[2]+'</button><button data-care="track">'+t.opts[3]+'</button></div><div class="fw-cm-box"><strong>'+t.opts[4]+'</strong><p class="fw-cm-note">'+(fwSocialDestination("whatsapp")?"Open our official WhatsApp Business chat, or contact us by email.":"Our WhatsApp Business number will be available after registration. You can contact FITWERZ via email in the meantime.")+'</p><div class="fw-cm-actions">'+(fwSocialDestination("whatsapp")?'<button data-fw-social="whatsapp">Chat on WhatsApp</button>':'<button id="fwCopyInquiry">Copy WhatsApp inquiry</button>')+'<a href="mailto:info@fitwerz.in?subject=FITWERZ%20product%20inquiry">Open email inquiry</a></div></div><div id="fwCommercialOutput" aria-live="polite" class="fw-cm-output"></div>'}
function fwCommercialOpen(kind){
 if(kind==="support"){fwCommercialSet("FITWERZ shopping assistance",fwSupportMarkup());return}
 if(kind==="fabric"){fwCommercialSet("Find your fabric",'<p class="fw-cm-note">Select your priority. Recommendations are based on the proposed collection designs, not certified performance claims.</p><label class="fw-cm-field" for="fwFabricNeed">What matters most to you?</label><select id="fwFabricNeed"><option value="daily">Everyday cotton comfort</option><option value="flex">Stretch & close fit</option><option value="soft">Smooth next-to-skin feel</option><option value="bamboo">Explore bamboo-derived viscose</option></select><label class="fw-cm-field" for="fwFabricType">Product type</label><select id="fwFabricType"><option value="Trunks">Trunk</option><option value="Briefs">Brief</option><option value="Vests">Vest</option></select><button class="primary wide" id="fwFabricRecommend" style="margin-top:12px">Recommend a collection</button><div class="fw-cm-output" id="fwCommercialOutput" aria-live="polite"></div><div id="fwFabricAction" class="fw-cm-actions"></div>');return}
 if(kind==="bamboo"){fwCommercialSet("Bamboo Collection",'<span class="fw-demo-label">IN DEVELOPMENT</span><p class="fw-cm-note">Proposed trunk: 95% bamboo viscose / 5% elastane, 180–200 GSM. Colours, sizing, price and performance await sample approval. Product photography and stock are not yet available.</p><button class="primary wide" id="fwBambooInterest">'+(fwCommercialState.bamboo?'Remove saved interest':'Save collection interest')+'</button><p class="fw-cm-legal">Saved only in this browser. No email, WhatsApp notification or waitlist submission is made.</p><div class="fw-cm-output" id="fwCommercialOutput" aria-live="polite"></div>');return}
 if(kind==="account"){fwCommercialSet("My shopping space",'<span class="fw-demo-label">LOCAL PREVIEW · NO LOGIN</span><p class="fw-cm-note">Your browsing selections are stored locally, not linked to a customer account.</p><div class="fw-cm-box"><div class="fw-cm-row"><span>Saved products</span><strong>'+saved.length+'</strong></div><div class="fw-cm-row"><span>Bag pieces</span><strong>'+$("bagCount").textContent+'</strong></div><div class="fw-cm-row"><span>Bamboo collection interest</span><strong>'+(fwCommercialState.bamboo?'Saved':'Not saved')+'</strong></div></div><div class="fw-cm-actions"><button id="fwAccountSaved">View saved products</button><button id="fwAccountBag">Open bag</button><button data-care="track">Try sample order tracking</button><button data-fw-commercial="bamboo">Manage Bamboo interest</button><button data-fw-commercial="status">Check store connection status</button></div>');return}
 if(kind==="status"){fwCommercialSet("Store connection status",'<p class="fw-cm-note">This standalone HTML is a working storefront demonstration. It does not send orders or payments to any service.</p>'+fwConnectionMarkup+'<p class="fw-cm-legal">Production must use a secure backend for SKU stock checks, payment verification, taxes, shipping, discount authorization and order fulfilment.</p>');return}
}
function fwCheckoutOpen(){
 if(!bag.length&&!packs.length){notify("Add an item to your bag first.");return}
 const totals=bagMath();const lines=bag.map(i=>{const p=product(i.id);return '<div class="fw-cm-row"><span>'+p.name+' · '+p.color+' · '+i.size+' × '+i.qty+'</span><strong>'+money(p.price*i.qty)+'</strong></div>'}).concat(packs.map(p=>'<div class="fw-cm-row"><span>'+p.items.length+'-piece pack · '+p.items.map(i=>product(i.id).name+' ('+i.size+')').join(', ')+'</span><strong>'+money(packMath(p.items).total)+'</strong></div>')).join("");
 fwCommercialSet("Review your checkout",'<span class="fw-demo-label">DEMO · NO ORDER OR PAYMENT</span><p class="fw-cm-note">Review your selections and indicative price. Shipping, GST breakdown and live stock will need backend confirmation. No personal details or payment information are collected.</p><div class="fw-cm-box"><div class="fw-cm-items">'+lines+'</div><div class="fw-cm-row"><span>Items before savings</span><strong>'+money(totals.base)+'</strong></div><div class="fw-cm-row"><span>Pack savings</span><strong>− '+money(totals.packSave)+'</strong></div><div class="fw-cm-row"><span>Promo savings</span><strong>− '+money(totals.promo)+'</strong></div><div class="fw-cm-row fw-cm-total"><span>Indicative item total</span><strong>'+money(totals.total)+'</strong></div><p class="fw-cm-legal">Delivery charges, GST treatment and final total pending verification.</p></div><label class="fw-cm-field" for="fwCheckoutPin">Indian postal PIN (format check only)</label><input id="fwCheckoutPin" maxlength="6" inputmode="numeric" autocomplete="off" placeholder="6-digit PIN"><div class="fw-cm-actions"><button id="fwValidateCheckoutPin">Check PIN format</button><button id="fwReviewDemo">Complete demo review</button><button id="fwAccountBag">Back to bag</button></div><div id="fwCommercialOutput" class="fw-cm-output" aria-live="polite"></div>');
}
document.addEventListener("click",e=>{
 const b=e.target.closest("button");if(!b)return;
 if(b.hasAttribute("data-fw-social"))fwOpenSocial(b.dataset.fwSocial);
 else if(b.hasAttribute("data-fw-commercial"))fwCommercialOpen(b.dataset.fwCommercial);
 else if(b.hasAttribute("data-fw-preview-size")){quickView(b.dataset.fwPreviewId);const item=$("sizeOptions").querySelector('[data-size="'+b.dataset.fwPreviewSize+'"]');if(item)item.click()}
 else if(b.hasAttribute("data-fw-launch-style"))quickView(b.dataset.fwLaunchStyle);
 else if(b.id==="fwTopCompare")fwOpenCompare();
 else if(b.id==="fwCheckout")fwCheckoutOpen();
 else if(b.id==="fwAccountBag"){renderBag();openOverlay("bagOverlay")}
 else if(b.id==="fwAccountSaved")openSaved();
 else if(b.id==="fwCopyInquiry"){fallbackCopy("Hello FITWERZ, I would like assistance with your upcoming innerwear collection, fabric options and size guide.","Inquiry copied. Paste into your chosen messaging app.");fwCommercialOutput("Inquiry ready to copy. No message has been sent.")}
 else if(b.id==="fwBambooInterest"){fwCommercialState.bamboo=!fwCommercialState.bamboo;let ok=true;try{localStorage.setItem("fw-bamboo-interest",fwCommercialState.bamboo?"1":"0")}catch(e){ok=false}b.textContent=fwCommercialState.bamboo?"Remove saved interest":"Save collection interest";fwCommercialOutput(ok?(fwCommercialState.bamboo?"Interest saved in this browser. No notification is scheduled.":"Interest removed."):"Updated for this session only. Browser storage unavailable.")}
 else if(b.id==="fwFabricRecommend"){
  const need=$("fwFabricNeed").value,type=$("fwFabricType").value;let id=type==="Vests"?5:type==="Briefs"?3:need==="soft"?2:1;
  let bamboo=type==="Trunks"&&need==="bamboo";let text=bamboo?"Bamboo Collection · proposed bamboo viscose blend. This collection is in development.":fwLaunchSpec[id].collection+" · "+fwLaunchSpec[id].blend+" · "+fwLaunchSpec[id].gsm+".";
  if(need==="bamboo"&&!bamboo||need==="soft"&&type!=="Trunks")text+=" The requested fabric is not currently planned for this product type; this is the closest proposed alternative.";
  fwCommercialOutput(text+" Confirm final specifications and fit before buying.");
  $("fwFabricAction").innerHTML=bamboo?'<button data-fw-commercial="bamboo">Explore Bamboo plans</button>':'<button data-view="'+id+'">View suggested product</button>';
 }
 else if(b.id==="fwValidateCheckoutPin"||b.id==="fwReviewDemo"){
  const pin=$("fwCheckoutPin").value.trim();if(!/^[1-9][0-9]{5}$/.test(pin)){fwCommercialOutput("Enter a valid six-digit Indian PIN format. No delivery coverage can be verified.");return}
  fwCommercialOutput(b.id==="fwReviewDemo"?"Demo review complete. No order created, payment collected or delivery booked. Your bag is unchanged.":"PIN has a valid format. Serviceability, courier cost and delivery date are not connected.");
 }
});
document.addEventListener("change",e=>{if(e.target.id==="fwSupportLanguage"){fwCommercialBody.innerHTML=fwSupportMarkup(e.target.value);$("fwSupportLanguage").focus()}});

document.querySelectorAll("[data-fw-social]").forEach(b=>{const p=b.dataset.fwSocial;const label=p==="whatsapp"?"WhatsApp":p==="instagram"?"Instagram":"YouTube";b.title=fwSocialDestination(p)?label+" · FITWERZ":label+" · FITWERZ (coming soon)";b.setAttribute("aria-label",fwSocialDestination(p)?"Open FITWERZ "+label:"FITWERZ "+label+" (coming soon)");});
renderCatalog();renderBag();renderSaved();counters();
function fwReadRoute(){const match=location.hash.match(/^#product-(\d+)$/);if(match&&product(match[1])){if($("productOverlay").hidden||current?.id!==Number(match[1]))quickView(match[1],false,false)}else if(!$("productOverlay").hidden){fwDismissOverlays();fwReturnShop(location.hash.slice(1)||"shop",false,true)}}
window.addEventListener("popstate",fwReadRoute);window.addEventListener("hashchange",fwReadRoute);
document.addEventListener("click",e=>{const link=e.target.closest('a[href^="#"]');if(link&&!$("productOverlay").hidden){const dest=link.getAttribute("href").slice(1);if(dest&&!$(dest)?.closest("#productOverlay")){e.preventDefault();fwReturnShop(dest,true,true)}}});
fwReadRoute();
setInterval(fwHomeRotate,4500);
})();
