/** GATES 0.1.29 — localized welcome guide, duplicate welcome cleanup and PC folder name. */
const MID="at-the-gates-of-fennas-drunin";
const GUIDE_JOURNAL="f3f7ca853ecb961a", GUIDE_PAGE="35e722feae919b1f";
const PC_FOLDER="W4XRqspe0I13rQoe";
const contentLang=()=>game.settings.get(MID,"chosenLanguage")||game.settings.get(MID,"pendingLanguage028")||"";
const isWelcome=m=>m?.getFlag?.("merp-ui","welcomeChat")===true;
const cardLang=m=>m?.getFlag?.("merp-ui","language");
const docs=c=>c?.contents??Array.from(c??[]);
let queue=Promise.resolve(),installed=false;
export function reconcileWelcome(lang=contentLang()){
  const run=async()=>{
    if(!game.user?.isGM||!["fr","en"].includes(lang))return {removed:0};
    // Never remove a user's other chat messages, even if the title looks similar.
    const cards=docs(game.messages).filter(isWelcome);
    const correct=cards.filter(m=>cardLang(m)===lang);
    const keep=correct.at(-1);
    if(!keep)return {removed:0,reason:"no-localized-card-yet"};
    const redundant=cards.filter(m=>m.id!==keep.id).map(m=>m.id);
    if(redundant.length)await ChatMessage.deleteDocuments(redundant);
    return {removed:redundant.length,kept:keep.id,language:lang};
  };
  const result=queue.then(run,run);queue=result.catch(e=>console.warn(MID,"Welcome cleanup",e));return result;
}
async function openFrenchGuide(){
  const journal=game.journal?.get(GUIDE_JOURNAL);
  const page=journal?.pages?.get(GUIDE_PAGE);
  if(page?.sheet?.render){await page.sheet.render({force:true});return;}
  // During installation or if the guide was removed deliberately, open the
  // module's image directly in a read-only dialog, without recreating documents.
  const Dialog=foundry?.applications?.api?.DialogV2;
  if(!Dialog)throw Error("Guide VF indisponible");
  const src=foundry.utils.getRoute?.(`modules/${MID}/assets/images/MERP-UI%20Installation%20Guide%20FR.webp`)??`modules/${MID}/assets/images/MERP-UI%20Installation%20Guide%20FR.webp`;
  const dialog=new Dialog({window:{title:"Guide d’installation et de configuration de MERP-UI"},content:`<img src="${src}" alt="Guide de réglages MERP-UI" style="width:100%;height:auto;display:block">`,position:{width:900,height:"auto"},buttons:[{action:"close",label:"Fermer",default:true}],modal:false});
  await dialog.render({force:true});
}
export function installWelcomeHooks(){
  if(installed)return;installed=true;
  // Capture phase wins over MERP-ui's existing bubble-phase button handler.
  // Only intercept this exact action inside a MERP-ui welcome card in a VF World.
  document.addEventListener("click",event=>{
    if(contentLang()!=="fr")return;
    const button=event.target?.closest?.('[data-merp-ui-action="show-settings-guide"]');
    if(!button?.closest?.(".merp-ui-welcome-chat-card"))return;
    event.preventDefault();event.stopImmediatePropagation();
    openFrenchGuide().catch(e=>{console.error(MID,e);ui.notifications.error("Le guide de réglages VF n’a pas pu être ouvert.");});
  },true);
  Hooks.on("createChatMessage",message=>{if(isWelcome(message))void reconcileWelcome();});
}
export async function repairPlayerFolder(lang){
  if(!game.user?.isGM||!["fr","en"].includes(lang))return "skipped";
  const old=lang==="fr"?"Personnage":"Character", name=lang==="fr"?"Personnages Joueurs":"Player Characters";
  const roots=docs(game.folders).filter(f=>f.type==="Actor"&&!f.folder);
  const exact=roots.find(f=>f.id===PC_FOLDER);
  const existing=roots.filter(f=>f.name===name),legacy=roots.filter(f=>f.name===old);
  if(existing.length)return existing.length===1&&(!exact||exact.id===existing[0].id)?"already-renamed":"conflict";
  // Only an old known name on the expected ID (or unique root reused by 0.1.28).
  const target=exact?.name===old?exact:!exact&&legacy.length===1?legacy[0]:null;
  if(!target||legacy.length!==1)return "not-renamed";
  await target.update({name});return "renamed";
}
