import {registerAppearanceSettings, initialiseAppearance} from "./gates-appearance.js";
import {installSceneLinkPrompt} from "./gates-scene-links.js";
import {installEdition} from "./gates-edition-027.js";
import {installWelcomeHooks, reconcileWelcome, repairPlayerFolder} from "./gates-welcome-029.js";
const MODULE_ID = "at-the-gates-of-fennas-drunin";
const LANG_SETTING = "chosenLanguage";
const PENDING_SETTING = "pendingLanguage028";
const SYNC_SETTING = "languageSync028";
const VERSION = "0.1.43";
const WELCOME_SCENE_ID = "hx9CzJabk4CnR1TK";
const isFR = (lang) => lang === "fr";
const msg = (lang,fr,en) => isFR(lang)?fr:en;
const titleFor = lang => msg(lang,"Au Seuil du Garde-Porte","At the Gates of Fennas Drúnin");
const LANGUAGE_NOTICE_SETTING = "frenchLanguageNoticeShownVersion";
const LANGUAGE_NOTICE_VERSION = "0.1.6";
const DP_RESERVE_FLAG = "dpReserve25Applied";
const MENU_017_SETTING = "authorMenu017Applied";
const DP_RESERVE_VALUE = 25;
function registerNpcSettings(){game.settings.register(MODULE_ID,"gatesNpcBilingualImportCompleted",{scope:"world",config:false,type:Boolean,default:false});}
Hooks.once("init", () => {
  registerNpcSettings();
  registerAppearanceSettings();
  game.settings.register(MODULE_ID,PENDING_SETTING,{scope:"world",config:false,type:String,default:""});
  game.settings.register(MODULE_ID,SYNC_SETTING,{scope:"client",config:false,type:String,default:""});
  game.settings.register(MODULE_ID, LANG_SETTING, {
    name: "Adventure language / Langue de l'aventure",
    hint: "Choose once. Only this translation's Journals are installed in the World.",
    scope: "world", config: false, type: String, default: ""
  });
  game.settings.register(MODULE_ID, LANGUAGE_NOTICE_SETTING, {
    name: "French installation information shown / Information d’installation VF affichée",
    scope: "client", config: false, type: String, default: ""
  });
  game.settings.register(MODULE_ID, DP_RESERVE_FLAG, {
    name: "RMU DP Reserve initialised at 25 / Réserve de PD RMU initialisée à 25",
    scope: "world", config: false, type: Boolean, default: false
  });
  game.settings.register(MODULE_ID, MENU_017_SETTING, {
    name: "Author-approved World menu migration / Synchronisation du menu validé",
    scope: "world", config: false, type: Boolean, default: false
  });
});

const FRENCH_SYNC_INFO_FR = "Installation en français : le module synchronise la langue de MERP-ui et celle de l’interface Foundry/RMU. Cette opération peut prendre quelques instants lors du premier chargement (et peut recharger l’interface si la traduction française est disponible).";

/** A blue Foundry info notification, displayed only once per GM client and pilot version.
 * Avoid claiming to reset RMU gameplay settings: only language settings are changed.
 */
async function showFrenchSyncInfoOnce(lang) {
  if (lang !== "fr" || !game.user?.isGM) return false;
  const alreadyShown = game.settings.get(MODULE_ID, LANGUAGE_NOTICE_SETTING);
  if (alreadyShown === LANGUAGE_NOTICE_VERSION) return false;
  ui.notifications.info(`Au Seuil du Garde-Porte — ${FRENCH_SYNC_INFO_FR}`);
  await game.settings.set(MODULE_ID, LANGUAGE_NOTICE_SETTING, LANGUAGE_NOTICE_VERSION);
  return true;
}

async function askLanguage() {
  const title="Au Seuil du Garde-Porte / At the Gates of Fennas Drúnin — Installation";
  const content=`<p>Choose the language for this World. The adventure Journals and MERP-ui content will use the same language. Foundry's interface will switch as well if the translation is available; this may reload your client.</p><p>Choisissez la langue de ce Monde. Les Journaux et MERP-ui utiliseront cette langue. L'interface de Foundry basculera également si sa traduction est installée ; un rechargement peut être nécessaire.</p><aside class="gates-install-language-info" role="note"><strong>ℹ Installation VF / French installation</strong><p>La sélection du français synchronise les réglages de langue de MERP-ui et de l’interface Foundry/RMU. Cette opération peut prendre quelques instants lors du premier chargement.</p><p>Choosing French synchronises MERP-ui content and the Foundry/RMU interface language. The first synchronisation may take a little longer.</p></aside>`;
  if (globalThis.foundry?.applications?.api?.DialogV2?.wait) {
    return foundry.applications.api.DialogV2.wait({window:{title},content,buttons:[
      {action:"fr",label:"Français (VF)",callback:()=>"fr",default:true},
      {action:"en",label:"English (VO)",callback:()=>"en"}
    ],rejectClose:false});
  }
  return new Promise(resolve=>{new Dialog({title,content,buttons:{
    fr:{label:"Français (VF)",callback:()=>resolve("fr")},
    en:{label:"English (VO)",callback:()=>resolve("en")}
  },default:"fr",close:()=>resolve(null)}).render(true);});
}

const RMU_DP_RESERVE_KEY = "optionalCarryOverDPToNextLevel";
function dpReserveSettingMatches() {
  const fullKey = `rmu.${RMU_DP_RESERVE_KEY}`;
  const def = game.settings?.settings?.get?.(fullKey);
  if (!def || def.scope !== "world") return [];
  return [{fullKey,namespace:"rmu",key:RMU_DP_RESERVE_KEY,name:def.name,scope:def.scope}];
}
async function ensureDpReserve25(lang=game.settings.get(MODULE_ID,LANG_SETTING)||game.i18n?.lang) {
  if (!game.user?.isGM || game.system?.id !== "rmu") return {status:"not-gm-or-rmu"};
  if (game.settings.get(MODULE_ID,DP_RESERVE_FLAG)) return {status:"already-initialised",target:DP_RESERVE_VALUE};
  const matches = dpReserveSettingMatches();
  if (matches.length !== 1) {
    console.warn(`${MODULE_ID} | RMU DP reserve setting missing: rmu.${RMU_DP_RESERVE_KEY}`);
    ui.notifications?.warn?.(msg(lang,"Au Seuil du Garde-Porte : paramètre RMU « Réserve de Points de Développement » introuvable. Vérifiez manuellement la valeur 25.","At the Gates: RMU Development Point Reserve setting not found. Check the value 25 manually."));
    return {status:"not-found",target:DP_RESERVE_VALUE};
  }
  const {namespace,key,fullKey} = matches[0];
  const before = game.settings.get(namespace,key);
  if (typeof before !== "number" || !Number.isFinite(before)) {
    console.warn(`${MODULE_ID} | Non-numeric RMU reserve`,fullKey,before);
    return {status:"non-numeric",fullKey,before,target:DP_RESERVE_VALUE};
  }
  if (before !== DP_RESERVE_VALUE) await game.settings.set(namespace,key,DP_RESERVE_VALUE);
  const after = game.settings.get(namespace,key);
  if (after !== DP_RESERVE_VALUE) throw new Error(`RMU DP Reserve verification failed: ${fullKey}=${after}`);
  await game.settings.set(MODULE_ID,DP_RESERVE_FLAG,true);
  console.info(`${MODULE_ID} | RMU DP reserve ready`,{fullKey,before,after});
  return {status: before === DP_RESERVE_VALUE ? "already-25" : "updated",key:fullKey,before,after};
}

/** Only change the registered MERP-ui content-language setting, never its private install counters. */
async function syncMerpLanguage(lang) {
  if (!game.modules.get("merp-ui")?.active) return "inactive";
  if (!game.settings.settings?.has?.("merp-ui.contentLanguage")) {
    ui.notifications.warn(msg(lang,"Le réglage de langue de MERP-ui est introuvable. Choisissez Français dans les paramètres du module.","MERP-ui content-language setting was not found; set it manually in Game Settings."));
    return "unavailable";
  }
  const before=game.settings.get("merp-ui","contentLanguage");
  if(before!==lang) await game.settings.set("merp-ui","contentLanguage",lang);
  return before===lang?"already-matched":"updated";
}

/** Foundry core.language is a client preference (not a forced change for every player).
 * Do this LAST: changing it can prompt a page reload.
 */
async function syncFoundryLanguage(lang) {
  const definition=game.settings.settings?.get?.("core.language");
  const supported=globalThis.CONFIG?.supportedLanguages;
  const keys=x=>Array.isArray(x)?x.map(v=>typeof v==="string"?v:v?.id??v?.lang).filter(Boolean):x instanceof Map?Array.from(x.keys()):x instanceof Set?Array.from(x):x&&typeof x==="object"?Object.keys(x):[];
  const languageBase=value=>String(value??"").toLowerCase().split(/[.\-_]/)[0];
  const options=keys(definition?.choices);
  const candidates=options.length?options:keys(supported);
  const target=candidates.includes(lang)?lang:candidates.find(v=>languageBase(v)===lang)??(!candidates.length?lang:null);
  if(!definition||!target){
    ui.notifications.warn(msg(lang,"Traduction de l’interface Foundry indisponible : activez Translation: French [Core] (fr-core), puis choisissez Français dans les réglages.","Foundry interface language unavailable; select English in Game Settings."));
    return {status:"unavailable",reload:false};
  }
  if(lang==="fr"&&!game.modules.get("fr-core")?.active&&languageBase(game.i18n?.lang)!=="fr"){
    ui.notifications.warn("Pour traduire l’interface native de Foundry, activez Translation: French [Core] (fr-core) ou une traduction du core équivalente. MERP-ui seul ne traduit pas tous les menus.");
  }
  const before=game.settings.get("core","language");
  if(before!==target)await game.settings.set("core","language",target);
  const after=game.settings.get("core","language");
  const active=game.i18n?.lang;
  console.info(MODULE_ID,"Foundry language",{requested:lang,target,before,stored:after,active,available:candidates});
  return {status:after===target?"stored":"not-stored",reload:after===target&&!!active&&languageBase(active)!==lang,target,active};
}

/** Foundry's Journal sidebar has its OWN alphabetic/manual display mode.
 * Folder.sort alone does not beat an alphabetic sidebar preference.
 * This is a per-client core setting; preserve every OTHER directory's mode.
 * Foundry V13/V14 uses the collection's documentName (JournalEntry) as the key.
 */
async function ensureManualJournalSidebarSorting(lang=game.settings.get(MODULE_ID,LANG_SETTING)||game.i18n?.lang) {
  if(!game.settings.settings?.has?.("core.collectionSortingModes")) {
    ui.notifications.warn(msg(lang,"Répertoire des Journaux : choisissez le tri manuel avec le bouton de tri près de la recherche.","Journal directory: choose manual sorting with the sort button beside the search box."));
    return "unavailable";
  }
  try {
    const existing=game.settings.get("core","collectionSortingModes");
    if(!existing || typeof existing!=="object" || Array.isArray(existing)) {
      ui.notifications.warn(msg(lang,"Format de tri inattendu : choisissez le tri manuel dans le répertoire des Journaux.","Journal sorting preference has an unexpected format; select Manual in the Journal directory."));
      return "unsupported";
    }
    const key=game.journal?.documentName || "JournalEntry";
    const actorKey=game.actors?.documentName || "Actor";
    if(existing[key]!=="m" || existing[actorKey]!=="m") {
      await game.settings.set("core","collectionSortingModes",{...existing,[key]:"m",[actorKey]:"m"});
      ui.journal?.render?.();
      ui.actors?.render?.();
      return "updated";
    }
    return "already-manual";
  } catch(error) {
    console.warn(`${MODULE_ID} | Cannot enable manual Journal directory ordering`,error);
    ui.notifications.warn(msg(lang,"Choisissez le tri manuel dans le répertoire des Journaux (icône de tri près de la recherche).","Select Manual sorting in the Journal directory (sort icon beside the search box)."));
    return "failed";
  }
}


// Settings are independent: failure of an optional setting must not prevent
// the import or the remaining language synchronisation. Core language is last.
async function optional(lang,label,fn){
 try{return await fn();}catch(error){console.warn(MODULE_ID,label,error);ui.notifications.warn(`${titleFor(lang)} — ${label} : ${error.message}`);return "failed";}
}
async function synchronise(lang,{initial=false,force=false}={}){
 if(initial)await optional(lang,msg(lang,"Réserve de PD","DP reserve"),()=>ensureDpReserve25(lang));
 if(initial)await optional(lang,msg(lang,"Tri des dossiers","Folder sorting"),()=>ensureManualJournalSidebarSorting(lang));
 await optional(lang,msg(lang,"Dossier des PJ","Player character folder"),()=>repairPlayerFolder(lang));
 // Check the live language, not merely a once-per-version marker.
 const merp=await optional(lang,msg(lang,"Langue de MERP-ui","MERP-ui language"),()=>syncMerpLanguage(lang));
 await optional(lang,msg(lang,"Carte de bienvenue","Welcome card"),()=>reconcileWelcome(lang));
 const core=await optional(lang,msg(lang,"Langue de Foundry","Foundry language"),()=>syncFoundryLanguage(lang));
 if(core?.status==="stored")await game.settings.set(MODULE_ID,SYNC_SETTING,`${game.world.id}:${lang}:${VERSION}`);
 if(core?.status==="stored"&&!core.reload){
   try{sessionStorage.removeItem(`${MODULE_ID}:reload:${game.world.id}:${core.target}:${VERSION}`);}catch(_){}
 }
 if(core?.reload){
   // A programmatic settings write does not necessarily reload the client.
   // One guarded attempt per session; do not loop on a missing core translation.
   const key=`${MODULE_ID}:reload:${game.world.id}:${core.target}:${VERSION}`;
   try{
     if(!sessionStorage.getItem(key)){
       sessionStorage.setItem(key,"1");
       window.location.reload();
     }else ui.notifications.warn(msg(lang,"Langue enregistrée, mais interface encore en anglais. Vérifiez que la traduction française du core est active, puis rechargez Foundry.","Language saved but not active. Check core translation and reload Foundry."));
   }catch(error){console.warn(MODULE_ID,"Reload unavailable",error);ui.notifications.warn(msg(lang,"Rechargez Foundry pour appliquer la langue.","Reload Foundry to apply the language."));}
 }
 return {merp,core};
}
let installing=false;
async function applyLanguage(lang){
 if(!["fr","en"].includes(lang)||!game.user?.isGM||game.system?.id!=="rmu"||!game.modules.get("merp-ui")?.active)throw Error(msg(lang,"Meneur, RMU et MERP-ui requis.","GM, RMU and MERP-ui required."));
 const previous=game.settings.get(MODULE_ID,LANG_SETTING),pending=game.settings.get(MODULE_ID,PENDING_SETTING);
 if((previous&&previous!==lang)||(pending&&pending!==lang))throw Error(msg(lang,"La langue de ce Monde est fixée. Créez un nouveau Monde pour l’autre version.","Language is fixed for this World. Create a fresh World for the other edition."));
 if(installing)throw Error(msg(lang,"Installation déjà en cours.","Installation already running."));
 installing=true;
 try{
  if(!previous)await game.settings.set(MODULE_ID,PENDING_SETTING,lang);
  ui.notifications.info(`${titleFor(lang)} — ${msg(lang,"Installation en cours…","Installing…")}`);
  const result=await installEdition(lang);
  // Activate the welcome scene only on the initial installation, before any
  // language reload. Never force a scene change in an established campaign.
  if(!previous){
   const welcome=game.scenes.get(WELCOME_SCENE_ID);
   if(!welcome)throw Error(msg(lang,"Scène Accueil introuvable.","Welcome scene not found."));
   if(!welcome.active)await welcome.activate();
   if(!welcome.active)throw Error(msg(lang,"La scène Accueil n’a pas été activée.","Welcome scene was not activated."));
  }
  // Commit only after ALL document creations and initial activation have succeeded.
  await game.settings.set(MODULE_ID,LANG_SETTING,lang);
  await game.settings.set(MODULE_ID,PENDING_SETTING,"");
  ui.notifications.info(`${titleFor(lang)} — ${msg(lang,"Installation terminée. Bienvenue à Fennas Drúnin !","Installation complete. Welcome to Fennas Drúnin!")}`);
  await initialiseAppearance();
  await synchronise(lang,{initial:!previous,force:!previous});
  return result;
 }finally{installing=false;}
}
Hooks.once("ready",async()=>{
 installWelcomeHooks();
 if(game.system?.id!=="rmu")return;
 await initialiseAppearance();
 if(!game.user?.isGM)return;
 installSceneLinkPrompt();
 let lang=game.settings.get(MODULE_ID,LANG_SETTING)||game.settings.get(MODULE_ID,PENDING_SETTING)||"";
 if(!game.modules.get("merp-ui")?.active){ui.notifications.warn(msg(lang||game.i18n?.lang,"Au Seuil du Garde-Porte nécessite MERP-ui actif.","At the Gates requires MERP-ui to be active."));return;}
 try{
  if(game.settings.get(MODULE_ID,LANG_SETTING)){
   // Existing Worlds: no adventure import; repair only the PC folder and MERP-ui welcome cards.
   await synchronise(lang);return;
  }
  if(!lang)lang=await askLanguage();
  if(!["fr","en"].includes(lang))return;
  await applyLanguage(lang);
 }catch(e){console.error(MODULE_ID,e);ui.notifications.error(`${titleFor(lang)} — ${msg(lang,"Échec de l’installation. Détails dans F12 :","Installation failed. Details in F12:")} ${e.message}`);}
});
globalThis.GATES_PILOT=Object.freeze({install:applyLanguage,status:()=>({version:VERSION,language:game.settings.get(MODULE_ID,LANG_SETTING),pending:game.settings.get(MODULE_ID,PENDING_SETTING),actors:game.actors.size,journals:game.journal.size,scenes:game.scenes.size,items:game.items.size}),repairJournalSorting:ensureManualJournalSidebarSorting,syncLanguage:()=>{const lang=game.settings.get(MODULE_ID,LANG_SETTING);if(!game.user?.isGM||!["fr","en"].includes(lang))throw Error("GATES: language not selected / langue non sélectionnée");return synchronise(lang,{force:true});}});
