/** GATES 0.1.29 (data schema 0.1.27) — create-only import of the selected language. No existing document updates. */
const MID='at-the-gates-of-fennas-drunin', VERSION='0.1.27';
const docs=c=>c.contents??Array.from(c);
const parent=d=>typeof d.folder==='string'?d.folder:d.folder?.id??null;
const clone=o=>foundry.utils.deepClone(o);
async function data(file){const r=await fetch(foundry.utils.getRoute?.(`modules/${MID}/data/${file}`)??`modules/${MID}/data/${file}`,{cache:'no-store'});if(!r.ok)throw Error(`Missing ${file}: ${r.status}`);return r.json();}
function payload(spec,folder){const d=clone(spec);delete d._stats;d.folder=folder;d.ownership={default:d.ownership?.default??0};if(d.pages)for(const p of d.pages){delete p._stats;p.ownership={default:p.ownership?.default??-1};}return d;}
function folderSpec(f){return {_id:f.id,name:f.path.at(-1),type:'JournalEntry',folder:f.parent,sort:f.sort,sorting:f.sorting,color:f.color};}
function findFolder(type,name,folder){return docs(game.folders).filter(f=>f.type===type&&f.name===name&&parent(f)===folder);}
function collision(c,name,id,folder){return docs(c).find(d=>d.id!==id&&d.name===name&&parent(d)===folder);}
let busy=false;
export async function installEdition(lang){
 if(!['fr','en'].includes(lang)||!game.user?.isGM||game.system?.id!=='rmu'||!game.modules.get('merp-ui')?.active)throw Error('Valid language, GM, RMU and MERP-ui required');
 if(busy)throw Error('Install already running');busy=true;
 try{
  const idx=await data('edition-027.json');if(idx.version!==VERSION)throw Error('Edition version mismatch');
  const ff=[...idx.folders[lang]].sort((a,b)=>a.path.length-b.path.length||a.sort-b.sort).map(folderSpec);
  // Stored in parent-first order; retain World IDs even for empty Actor folders.
  const af=idx.actorFolders[lang].map(clone);const folders=[...ff,...af];const folderIds=new Set(folders.map(f=>f._id));
  if(folderIds.size!==folders.length)throw Error('Duplicate folder IDs');
  const entries=idx.entries[lang].map(e=>({...e}));const cache=new Map();
  for(const e of entries){if(!cache.has(e.file))cache.set(e.file,await data(e.file));const s=cache.get(e.file);if(s.version!==VERSION||s.language!==lang)throw Error(`Bad source ${e.file}`);e.doc=(s.journals??s.entries.map(x=>x.doc)).find(j=>j._id===e.id);if(!e.doc||!folderIds.has(e.folder))throw Error(`Missing journal/folder ${e.id}`);}
  const a=await data(`npcs/actors.${lang}.json`), it=await data(idx.items[lang]);const counts=idx.counts[lang];
  if(a.version!==VERSION||a.language!==lang||it.version!==VERSION||it.language!==lang||a.entries.length!==counts.actors||entries.length!==counts.journals||it.items.length!==counts.items)throw Error('Source mismatch');
  const scenes=await Promise.all(idx.scenes[lang].map(data));if(scenes.length!==counts.scenes)throw Error('Scene count mismatch');
  const conflicts=[];
  // RMU and other modules may have created Actor folders already. Reuse a
  // unique matching Actor folder by type/name/parent; never rename or delete it.
  const actual=new Map(); const planned=[];
  for(const f of folders){
    if(f.folder&&!actual.has(f.folder)){conflicts.push(`Unknown folder parent: ${f.name}`);continue;}
    const parentId=f.folder?actual.get(f.folder):null;
    const old=game.folders.get(f._id);
    const matches=findFolder(f.type,f.name,parentId);
    if(old&&(old.type!==f.type||old.name!==f.name||parent(old)!==parentId)){conflicts.push(`Folder identity: ${f.name}`);continue;}
    if(matches.length>1){conflicts.push(`Ambiguous folder: ${f.name}`);continue;}
    const match=matches[0];
    if(match&&match.id!==f._id&&f.type!=='Actor'){conflicts.push(`Folder collision: ${f.name}`);continue;}
    const id=match?.id??f._id;
    actual.set(f._id,id); planned.push({...f,_id:id,folder:parentId});
  }
  function check(c,d,f){const old=c.get(d._id);if(old&&(old.name!==d.name||parent(old)!==f)||!old&&collision(c,d.name,d._id,f))conflicts.push(`${d.name} (${d._id})`);}
  for(const e of entries)check(game.journal,e.doc,e.folder);
  for(const e of a.entries){if(!folderIds.has(e.doc.folder))conflicts.push(`Unknown Actor folder: ${e.doc.name}`);check(game.actors,e.doc,actual.get(e.doc.folder));}
  for(const d of it.items)check(game.items,d,d.folder??null);
  for(const s of scenes)check(game.scenes,s,s.folder??null);
  if(conflicts.length){console.table(conflicts);throw Error(`${conflicts.length} conflicts; nothing modified. Use a fresh World.`);}
  const result={language:lang,journalFolders:0,actorFolders:0,actors:0,journals:0,items:0,scenes:0};
  for(const f of planned)if(!game.folders.get(f._id)){await Folder.create(clone(f),{keepId:true});result[f.type==='Actor'?'actorFolders':'journalFolders']++;}
  for(const e of a.entries)if(!game.actors.get(e.doc._id)){await Actor.create(payload(e.doc,actual.get(e.doc.folder)),{keepId:true,keepEmbeddedIds:true});result.actors++;}
  for(const d of it.items)if(!game.items.get(d._id)){await Item.create(payload(d,d.folder??null),{keepId:true,keepEmbeddedIds:true});result.items++;}
  for(const e of entries)if(!game.journal.get(e.id)){await JournalEntry.create(payload(e.doc,e.folder),{keepId:true,keepEmbeddedIds:true});result.journals++;}
  for(const s of scenes)if(!game.scenes.get(s._id)){await Scene.create(clone(s),{keepId:true,keepEmbeddedIds:true});result.scenes++;}
  await game.settings.set(MID,'gatesNpcBilingualImportCompleted',true);console.info('GATES 0.1.29',result);return result;
 }finally{busy=false;}
}
