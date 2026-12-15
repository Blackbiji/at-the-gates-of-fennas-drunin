/** First-use presentation defaults for this adventure, Foundry V14.
 * Separate user-scoped markers: never reset personal choices after successful initialisation.
 * A missing/incompatible setting is left alone and retried on a subsequent connection.
 */
const ID = 'at-the-gates-of-fennas-drunin';
const THEME = 'adventureThemeInitialised035';
const UI = 'lightAppearanceInitialised035';
export function registerAppearanceSettings() {
  for (const key of [THEME, UI]) game.settings.register(ID,key,{scope:'user',config:false,type:Boolean,default:false});
}
const registered = (namespace,key) => game.settings.settings.has(`${namespace}.${key}`);
async function initialiseTheme(){
  if(game.settings.get(ID,THEME))return 'already';
  if(!registered('rmu','themePreset'))return 'missing';
  const target='theme-merp'; // Confirmed in the supplied RMU 1.5.16 world settings.
  const definition=game.settings.settings.get('rmu.themePreset');
  // Avoid writing a removed preset. Some RMU versions populate choices dynamically.
  const choices=definition?.choices;
  if(choices && typeof choices==='object' && Object.keys(choices).length && !Object.hasOwn(choices,target))return 'unavailable';
  if(game.settings.get('rmu','themePreset')!==target)await game.settings.set('rmu','themePreset',target);
  if(game.settings.get('rmu','themePreset')!==target)throw Error('RMU theme preset was not stored');
  await game.settings.set(ID,THEME,true);return 'applied';
}
async function initialiseLight(){
  if(game.settings.get(ID,UI))return 'already';
  if(!registered('core','uiConfig'))return 'missing';
  const previous=game.settings.get('core','uiConfig');
  if(!previous || typeof previous!=='object' || !previous.colorScheme || !Object.hasOwn(previous.colorScheme,'interface') || !Object.hasOwn(previous.colorScheme,'applications'))return 'incompatible';
  const next=foundry.utils.deepClone(previous);
  next.colorScheme.interface='light';next.colorScheme.applications='light';
  if(previous.colorScheme.interface!=='light'||previous.colorScheme.applications!=='light')await game.settings.set('core','uiConfig',next);
  const actual=game.settings.get('core','uiConfig');
  if(actual?.colorScheme?.interface!=='light'||actual?.colorScheme?.applications!=='light')throw Error('Foundry light appearance was not stored');
  await game.settings.set(ID,UI,true);return 'applied';
}
let running;
export async function initialiseAppearance(){
  if(game.system?.id!=='rmu'||!game.modules.get('merp-ui')?.active||!game.settings.get(ID,'chosenLanguage'))return {status:'not-installed'};
  if(running)return running;
  running=(async()=>{
    const result={};
    for(const [key,fn] of [['theme',initialiseTheme],['appearance',initialiseLight]]){
      try{result[key]=await fn();}catch(e){result[key]='failed';console.warn(ID,'Presentation defaults:',key,e);}
    }
    console.info(ID,'Presentation defaults:',result);return result;
  })();
  try{return await running;}finally{running=null;}
}
