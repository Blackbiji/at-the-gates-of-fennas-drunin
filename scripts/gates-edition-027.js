/** GATES 0.1.33, data schema 0.1.27. Fresh-world import, create-only.
 * Restore the omissions from the archived World test without overwriting
 * the translated journal files or the existing 65 NPC catalogues. */
const MID='at-the-gates-of-fennas-drunin', VERSION='0.1.27';
const ARCHIVE_SHA='8a0eab80541d78c44dd8ead6dd424aa69213a912a483a6f322e2127aae3843cf';
const docs=c=>c.contents??Array.from(c);
const parent=d=>typeof d.folder==='string'?d.folder:d.folder?.id??null;
const clone=o=>foundry.utils.deepClone(o);
async function data(file){const r=await fetch(foundry.utils.getRoute?.(`modules/${MID}/data/${file}`)??`modules/${MID}/data/${file}`,{cache:'no-store'});if(!r.ok)throw Error(`Missing ${file}: ${r.status}`);return r.json();}
// Remove the two obsolete inline ink values identified in the World test.
// This does not reserialize HTML or alter Secret markup, IDs or content.
function neutralInk(html){return html.replace(/\bstyle\s*=\s*(["'])(.*?)\1/gi,(all,q,body)=>{
 const clean=body.replace(/(^|;)\s*color\s*:\s*(?:black|rgb\(\s*15\s*,\s*71\s*,\s*97\s*\))\s*(?:!important\s*)?(?=;|$)/gi,'$1').replace(/;\s*;/g,';').trim();
 return clean.replace(/;/g,'').trim()?`style=${q}${clean}${q}`:'';
});}
function payload(spec,folder){const d=clone(spec);delete d._stats;d.folder=folder;d.ownership={default:d.ownership?.default??0};if(d.pages)for(const p of d.pages){delete p._stats;p.ownership={default:p.ownership?.default??-1};if(['aa5609cd75838100','Hy56oGjktNxt4hWX'].includes(p._id)&&typeof p.text?.content==='string')p.text.content=neutralInk(p.text.content);}return d;}
function folderSpec(f){return {_id:f.id,name:f.path.at(-1),type:'JournalEntry',folder:f.parent,sort:f.sort,sorting:f.sorting,color:f.color};}
function findFolder(type,name,folder){return docs(game.folders).filter(f=>f.type===type&&f.name===name&&parent(f)===folder);}
function collision(c,name,id,folder){return docs(c).find(d=>d.id!==id&&d.name===name&&parent(d)===folder);}
function parentFirst(folders){const todo=[...folders],result=[],seen=new Set();while(todo.length){const i=todo.findIndex(f=>!f.folder||seen.has(f.folder));if(i<0)throw Error('Missing or cyclic Item folder parent');const [f]=todo.splice(i,1);result.push(f);seen.add(f._id);}return result;}
function assertUnique(arr,key,label){if(new Set(arr.map(x=>x[key])).size!==arr.length)throw Error(`Duplicate ${label}`);}
const order=['hx9CzJabk4CnR1TK','zbmB5Xn4XaVEMj3L','JlfSUOQAhLs06uvP'];
function setOrder(scenes){for(const [i,id] of order.entries()){const s=scenes.find(s=>s._id===id);if(!s)throw Error(`Missing expected Scene ${id}`);s.sort=(i+1)*100000;s.navOrder=i;}return scenes.sort((a,b)=>a.sort-b.sort);}
async function manualSceneMode(){if(!game.settings.settings?.has?.('core.collectionSortingModes')){console.warn('GATES: manual Scene directory sorting unavailable; select manual sorting in Scenes.');return 'unavailable';}const old=game.settings.get('core','collectionSortingModes');if(!old||typeof old!=='object'||Array.isArray(old))return 'unsupported';const key=game.scenes?.documentName||'Scene';if(old[key]!=='m')await game.settings.set('core','collectionSortingModes',{...old,[key]:'m'});ui.scenes?.render?.();return 'manual';}
async function sortExistingScenes(){if(!game.user?.isGM||game.system?.id!=='rmu')throw Error('GM and RMU required');const scenes=order.map(id=>game.scenes.get(id));if(scenes.some(s=>!s))throw Error('The three GATES scenes must already exist');for(const [i,s] of scenes.entries()){const update={sort:(i+1)*100000,navOrder:i};if(s.sort!==update.sort||s.navOrder!==update.navOrder)await s.update(update);}return manualSceneMode();}
// Explicit opt-in for an existing test World. No journal/actor/item reimport.
globalThis.GATES_PATCH_033=Object.freeze({sortScenes:sortExistingScenes});
async function textureExists(src){try{const route=foundry.utils.getRoute?.(src)??src;const r=await fetch(route,{method:'HEAD',cache:'no-store'});return r.ok;}catch(_){return false;}}
let busy=false;
export async function installEdition(lang){
 if(!['fr','en'].includes(lang)||!game.user?.isGM||game.system?.id!=='rmu'||!game.modules.get('merp-ui')?.active)throw Error('Valid language, GM, RMU and MERP-ui required');
 if(busy)throw Error('Install already running');busy=true;
 try{
  const [idx,fix]=await Promise.all([data('edition-027.json'),data('world-test-restoration-033.json')]);
  if(idx.version!==VERSION||fix.schema!=='gates-world-test-restoration-033'||fix.archiveSHA256!==ARCHIVE_SHA)throw Error('Edition or restoration source mismatch');
  const ff=[...idx.folders[lang]].sort((a,b)=>a.path.length-b.path.length||a.sort-b.sort).map(folderSpec);
  const af=idx.actorFolders[lang].map(clone);const entries=idx.entries[lang].map(e=>({...e}));const cache=new Map();
  const a=await data(`npcs/actors.${lang}.json`),it=await data(idx.items[lang]);const counts=idx.counts[lang];
  if(a.version!==VERSION||a.language!==lang||it.version!==VERSION||it.language!==lang||it.sourceArchiveSHA256!==ARCHIVE_SHA||counts.actors!==fix.base.actors||counts.items!==fix.base.items||a.entries.length!==counts.actors||entries.length!==counts.journals||it.items.length!==fix.expected.items||it.itemFolders?.length!==fix.expected.itemFolders)throw Error('Base or restored source count mismatch');
  const ifolders=parentFirst(it.itemFolders.map(clone));
  const folders=[...ff,...af,...ifolders];const folderIds=new Set(folders.map(f=>f._id));if(folderIds.size!==folders.length)throw Error('Duplicate folder IDs');
  for(const e of entries){if(!cache.has(e.file))cache.set(e.file,await data(e.file));const s=cache.get(e.file);if(s.version!==VERSION||s.language!==lang)throw Error(`Bad source ${e.file}`);e.doc=(s.journals??s.entries.map(x=>x.doc)).find(j=>j._id===e.id);if(!e.doc||!folderIds.has(e.folder))throw Error(`Missing journal/folder ${e.id}`);}
  // The missing NPC is loaded as an archive-derived supplemental source.
  const toran=clone(fix.toran[lang]);if(!toran?.doc||toran.doc.name!=='Toran'||toran.doc.items.length!==58||a.entries.some(e=>e.doc.name==='Toran'||e.doc._id===toran.doc._id))throw Error('Unexpected Toran source');
  const intendedTexture=toran.doc.prototypeToken.texture.src;
  if(!await textureExists(intendedTexture)){
    if(!await textureExists(fix.fallbackToranTexture))throw Error('Toran token and portrait unavailable');
    toran.doc.prototypeToken.texture.src=fix.fallbackToranTexture;
  }
  a.entries.push(toran);
  const actors=a.entries.map(e=>e.doc);assertUnique(actors,'_id','Actor IDs');assertUnique(actors,'name','Actor names');assertUnique(it.items,'_id','Item IDs');
  if(actors.length!==fix.expected.actors||JSON.stringify(actors.map(x=>x.name).sort())!==JSON.stringify([...fix.sourceActorNames].sort()))throw Error('Actor roster differs from archived World test');
  const scenes=await Promise.all(idx.scenes[lang].map(data));if(scenes.length!==counts.scenes)throw Error('Scene count mismatch');setOrder(scenes);
  const camp=scenes.find(x=>x._id===fix.campId),dim=fix.campDimensions;
  if(!camp||camp.width!==dim.width||camp.height!==dim.height||camp.grid.size!==dim.gridSize||camp.tokens.length!==fix.expected.sceneTokens||camp.walls.length!==fix.validatedCamp.walls)throw Error('Validated Camp scene mismatch');
  const actorByName=new Map(actors.map(d=>[d.name,d]));
  for(const token of camp.tokens){const actor=actorByName.get(token.name);if(!actor||token.actorId!==actor._id||!camp.levels.some(l=>l._id===token.level))throw Error(`Missing or mismatched Actor or level for ${token.name}`);if(!await textureExists(token.texture.src))throw Error(`Missing Camp token texture: ${token.name}`);}
  assertUnique(camp.tokens,'_id','Camp tokens');assertUnique(camp.walls,'_id','Camp walls');
  const conflicts=[];const actual=new Map();const planned=[];
  // Preflight ALL folders/documents, including the recovered Item hierarchy.
  for(const f of folders){
   if(f.folder&&!actual.has(f.folder)){conflicts.push(`Unknown folder parent: ${f.name}`);continue;}
   const parentId=f.folder?actual.get(f.folder):null;const old=game.folders.get(f._id);const matches=findFolder(f.type,f.name,parentId);
   if(old&&(old.type!==f.type||old.name!==f.name||parent(old)!==parentId)){conflicts.push(`Folder identity: ${f.name}`);continue;}
   if(matches.length>1){conflicts.push(`Ambiguous folder: ${f.name}`);continue;}
   const match=matches[0];if(match&&match.id!==f._id&&f.type!=='Actor'){conflicts.push(`Folder collision: ${f.name}`);continue;}
   const id=match?.id??f._id;actual.set(f._id,id);planned.push({...f,_id:id,folder:parentId});
  }
  function check(c,d,f){const old=c.get(d._id);if(old&&(old.name!==d.name||parent(old)!==f)||!old&&collision(c,d.name,d._id,f))conflicts.push(`${d.name} (${d._id})`);}
  for(const e of entries)check(game.journal,e.doc,e.folder);
  for(const e of a.entries){if(!actual.has(e.doc.folder))conflicts.push(`Unknown Actor folder: ${e.doc.name}`);check(game.actors,e.doc,actual.get(e.doc.folder));}
  for(const d of it.items){if(!actual.has(d.folder))conflicts.push(`Unknown Item folder: ${d.name}`);check(game.items,d,actual.get(d.folder));}
  for(const s of scenes)check(game.scenes,s,s.folder??null);
  if(conflicts.length){console.table(conflicts);throw Error(`${conflicts.length} conflicts; nothing modified. Use a fresh World.`);}
  const result={language:lang,journalFolders:0,actorFolders:0,itemFolders:0,actors:0,journals:0,items:0,scenes:0};
  for(const f of planned)if(!game.folders.get(f._id)){await Folder.create(clone(f),{keepId:true});result[f.type==='Actor'?'actorFolders':f.type==='Item'?'itemFolders':'journalFolders']++;}
  for(const e of a.entries)if(!game.actors.get(e.doc._id)){await Actor.create(payload(e.doc,actual.get(e.doc.folder)),{keepId:true,keepEmbeddedIds:true});result.actors++;}
  for(const d of it.items)if(!game.items.get(d._id)){await Item.create(payload(d,actual.get(d.folder)),{keepId:true,keepEmbeddedIds:true});result.items++;}
  for(const e of entries)if(!game.journal.get(e.id)){await JournalEntry.create(payload(e.doc,e.folder),{keepId:true,keepEmbeddedIds:true});result.journals++;}
  for(const s of scenes)if(!game.scenes.get(s._id)){await Scene.create(clone(s),{keepId:true,keepEmbeddedIds:true});result.scenes++;}
  try{await manualSceneMode();}catch(e){console.warn('GATES: unable to set manual Scene ordering',e);}
  await game.settings.set(MID,'gatesNpcBilingualImportCompleted',true);console.info('GATES 0.1.33',result);return result;
 }finally{busy=false;}
}
