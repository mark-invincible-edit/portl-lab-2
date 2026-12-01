/**
 * Scripted Level Event Runner.
 * Fires spatial triggers, button-completion reactions, and Chamber 10's
 * green completion lighting transition.
 */
export class StoryEventManager {
  constructor(dialogueManager) {
    this.dialogue = dialogueManager;
    this.triggers = [];
  }

  loadForLevel(levelDef) {
    this.triggers = (levelDef.events || []).map((ev) => ({
      ...ev,
      fired: false
    }));
    if (levelDef.introDialogue) {
      this.dialogue.playKey(levelDef.introDialogue, true);
    }
  }

  update(playerFootPos, levelLoader) {
    for (let i = 0; i < this.triggers.length; i++) {
      const ev = this.triggers[i];
      if (ev.fired) continue;

      let shouldFire = false;
      if (ev.type === 'zone' && ev.pos) {
        const dx = playerFootPos.x - ev.pos[0];
        const dy = playerFootPos.y - ev.pos[1];
        const dz = playerFootPos.z - ev.pos[2];
        if (Math.hypot(dx, dy, dz) <= (ev.radius || 2.5)) {
          shouldFire = true;
        }
      } else if (ev.type === 'signal' && ev.signalId) {
        if (levelLoader.signalMap.get(ev.signalId)) {
          shouldFire = true;
        }
      }

      if (shouldFire) {
        ev.fired = true;
        if (ev.dialogueKey) {
          this.dialogue.playKey(ev.dialogueKey, true);
        }
        if (ev.turnLightsGreen) {
          for (let l = 0; l < levelLoader.lights.length; l++) {
            levelLoader.lights[l].color.setHex(0x66ff99);
          }
        }
      }
    }
  }
}
