/** GATES 1.0.1 — GM choice for the two adventure scenes linked in journals.
 * Do not change the native interaction for other documents, players, or
 * modifier-clicks. No journals or persisted settings need to be rewritten. */
const MODULE_ID = "at-the-gates-of-fennas-drunin";
const SCENE_IDS = new Set(["zbmB5Xn4XaVEMj3L", "JlfSUOQAhLs06uvP"]);
let installed = false;
let prompting = false;

function sceneId(anchor) {
  const d = anchor.dataset;
  const uuid = d.uuid;
  if (uuid) {
    const m = /^Scene\.([A-Za-z0-9]{16})$/.exec(uuid);
    return m && SCENE_IDS.has(m[1]) ? m[1] : null;
  }
  // Support Foundry content links that provide the document type and id
  // separately, without treating another document type as a Scene.
  const type = d.type ?? d.documentType ?? d.entity;
  const id = d.id ?? d.documentId;
  return type === "Scene" && SCENE_IDS.has(id) ? id : null;
}
function language() {
  const stored = game.settings.get(MODULE_ID, "chosenLanguage");
  return (stored || game.i18n?.lang || "en").startsWith("fr") ? "fr" : "en";
}
const escapeHTML = value => String(value).replace(/[&<>"']/g, ch =>
  ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[ch]);
async function offerScene(scene) {
  const fr = language() === "fr";
  const label = (f, e) => fr ? f : e;
  const choice = await foundry.applications.api.DialogV2.wait({
    window: {title: label("Ouvrir une scène", "Open a scene")},
    content: `<p><strong>${escapeHTML(scene.name)}</strong></p><p>${label(
      "Souhaites-tu afficher la scène uniquement pour toi ou y emmener tous les joueurs ?",
      "Would you like to view this scene privately or take all players to it?"
    )}</p>`,
    buttons: [
      {action: "view", label: label("Afficher pour moi", "View for me"), default: true},
      {action: "activate", label: label("Activer pour tous", "Activate for everyone")},
      {action: "cancel", label: label("Annuler", "Cancel")}
    ],
    rejectClose: false
  });
  // Recheck the permission and document after the asynchronous prompt.
  if (!game.user?.isGM || game.scenes.get(scene.id) !== scene) return;
  if (choice === "view") await scene.view();
  else if (choice === "activate") await scene.activate({pullUsers: true});
}
function handleClick(event) {
  if (!game.user?.isGM || event.defaultPrevented || event.button !== 0 ||
      event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  const anchor = event.target?.closest?.("a.content-link");
  if (!anchor) return;
  const id = sceneId(anchor);
  if (!id) return;
  const scene = game.scenes.get(id);
  if (!scene || !foundry.applications.api.DialogV2?.wait) return;
  // Intercept before the native Foundry content-link handler.
  event.preventDefault();
  event.stopImmediatePropagation();
  if (prompting) return;
  prompting = true;
  void offerScene(scene).catch(error => {
    console.error(MODULE_ID, "Scene link:", error);
    const fr = language() === "fr";
    ui.notifications.error(fr ? "Impossible d’ouvrir cette scène." : "Unable to open this scene.");
  }).finally(() => { prompting = false; });
}
export function installSceneLinkPrompt() {
  if (installed || !game.user?.isGM) return;
  window.addEventListener("click", handleClick, {capture: true});
  installed = true;
}
