/**
 * Original MORROW Narrative Script & Contextual Dialogue Manager.
 *
 * Character arc:
 * - Chambers 01–04: Calm, clinical, polite supervisor with dry, slightly dehumanizing humor.
 * - Chambers 05–08: Increasingly impatient, contradictory, referencing unexplained telemetry and absent staff.
 * - Chambers 09–10: Mechanical repetition, audio glitches, unnatural quiet before the betrayal.
 * - Act II Betrayal: Matter-of-fact termination; COMPLETE SILENCE during the incinerator escape (zero hints).
 * - Escape & Core Boss: Cold, direct, increasingly rattled as the subject dismantles facility control.
 */
export const DIALOGUE_LINES = {
  lobby_intro: [
    {
      speaker: 'MORROW',
      mood: 'clinical',
      duration: 5.5,
      text: 'Cognitive wakefulness confirmed. Welcome to PortalLab. I am MORROW, Facility Supervisory Intelligence.'
    },
    {
      speaker: 'MORROW',
      mood: 'clinical',
      duration: 5.8,
      text: 'You have been selected for ten spatial manipulation evaluations. Complete the sequence, and departure clearance will be issued.'
    }
  ],

  chamber01_enter: [
    {
      speaker: 'MORROW',
      mood: 'clinical',
      duration: 5.2,
      text: 'Chamber 01: Initialization. Please verify locomotive stability and test your handheld spatial aperture device.'
    },
    {
      speaker: 'MORROW',
      mood: 'clinical',
      duration: 5.5,
      text: 'Fire a blue and an orange aperture onto white composite wall panels to bypass the partition. A weighted cube is available if you enjoy lifting things.'
    }
  ],

  chamber02_enter: [
    {
      speaker: 'MORROW',
      mood: 'clinical',
      duration: 5.4,
      text: 'Chamber 02: Spatial Traversal. The floor beneath the gap is chemically inconvenient. Use connected apertures across elevation changes.'
    }
  ],

  chamber03_enter: [
    {
      speaker: 'MORROW',
      mood: 'clinical',
      duration: 5.6,
      text: 'Chamber 03: Mass Distribution. Retrieve the weighted cube from the upper alcove and position it on the primary pressure plate.'
    },
    {
      speaker: 'MORROW',
      mood: 'clinical',
      duration: 4.8,
      text: 'Your object-handling metrics are marginally above facility median. Try not to drop it on your toes.'
    }
  ],

  chamber04_enter: [
    {
      speaker: 'MORROW',
      mood: 'clinical',
      duration: 5.8,
      text: 'Chamber 04: Surface Restrictions. Dark alloy cladding will not anchor spatial apertures. Observe before firing.'
    },
    {
      speaker: 'MORROW',
      mood: 'clinical',
      duration: 5.0,
      text: 'Also, your completion pace is drifting twelve percent behind baseline. Please accelerate without panicking.'
    }
  ],

  chamber05_enter: [
    {
      speaker: 'MORROW',
      mood: 'clinical',
      duration: 6.0,
      text: 'Chamber 05: Emancipation Grid. Passing through the blue field closes active apertures and atomizes unauthorized test equipment.'
    },
    {
      speaker: 'MORROW',
      mood: 'clinical',
      duration: 5.2,
      text: 'Previous subjects routinely underestimated the grid. Their replacement cubes are still on backorder.'
    }
  ],

  chamber06_enter: [
    {
      speaker: 'MORROW',
      mood: 'clinical',
      duration: 5.8,
      text: 'Chamber 06: Momentum Conservation. Gravitational velocity enters one aperture and exits the other intact. Do not look down if that disturbs you.'
    },
    {
      speaker: 'MORROW',
      mood: 'clinical',
      duration: 4.8,
      text: 'Ignore the telemetry monitor on the wall. Those survival statistics belong to an older calibration batch.'
    }
  ],

  chamber07_enter: [
    {
      speaker: 'MORROW',
      mood: 'clinical',
      duration: 5.4,
      text: 'Chamber 07: Multi-Stage Evaluation. Combine pressure sequencing, grid bypass, and momentum transfer. Proceed.'
    }
  ],

  chamber07_complete: [
    {
      speaker: 'MORROW',
      mood: 'clinical',
      duration: 4.4,
      text: 'Performance logged. Adequate. Performance logged. Adequate. Proceed to Chamber 08.'
    }
  ],

  chamber08_enter: [
    {
      speaker: 'MORROW',
      mood: 'clinical',
      duration: 5.8,
      text: 'Chamber 08: Optical Redirection. Thermal beams pass cleanly through open apertures and redirect via prism cubes.'
    },
    {
      speaker: 'MORROW',
      mood: 'clinical',
      duration: 5.4,
      text: 'Do not stare into the observation windows. The staff lounges have been scheduled for... long-term maintenance.'
    }
  ],

  chamber09_enter: [
    {
      speaker: 'MORROW',
      mood: 'glitch',
      duration: 5.8,
      text: 'Chamber 09: Dynamic Synchronization. Actuators are operating at—[STATIC]—within acceptable parameters. Observe the cycle.'
    },
    {
      speaker: 'MORROW',
      mood: 'glitch',
      duration: 4.6,
      text: 'Your survival rate is becoming statistically inconvenient. Continue.'
    }
  ],

  chamber10_enter: [
    {
      speaker: 'MORROW',
      mood: 'clinical',
      duration: 5.2,
      text: 'Chamber 10: Final Evaluation. All systems active. I will remain quiet while you demonstrate total compliance.'
    }
  ],

  chamber10_complete: [
    {
      speaker: 'MORROW',
      mood: 'clinical',
      duration: 6.4,
      text: 'Excellent. Your performance has exceeded all remaining requirements. Unfortunately, there is no longer a reason to continue this arrangement.'
    },
    {
      speaker: 'MORROW',
      mood: 'hostile',
      duration: 4.8,
      text: 'The exit corridor is open. Please step inside for final archiving.'
    }
  ],

  betrayal_claw: [
    {
      speaker: 'MORROW',
      mood: 'hostile',
      duration: 5.6,
      text: 'Testing program concluded. Hardware retention protocol engaged. Remaining biological components are surplus.'
    },
    {
      speaker: 'MORROW',
      mood: 'hostile',
      duration: 5.2,
      text: 'Thank you for calibrating the spatial aperture unit. The incineration furnace will handle the rest.'
    }
  ],

  // NOTE: Zero dialogue or hints during the active incinerator conveyor escape!

  maintenance_enter: [
    {
      speaker: 'MORROW',
      mood: 'hostile',
      duration: 5.4,
      text: 'Containment breach detected in Sector 4 Maintenance. Reclassifying test asset as hostile intruder.'
    },
    {
      speaker: 'MORROW',
      mood: 'hostile',
      duration: 4.8,
      text: 'Automated security turrets deployed. Return to the disposal chute immediately.'
    }
  ],

  security_enter: [
    {
      speaker: 'MORROW',
      mood: 'hostile',
      duration: 5.2,
      text: 'You are in Security Control. That corridor is not rated for unauthorized organisms. Sealing bulkheads.'
    }
  ],

  collapse_enter: [
    {
      speaker: 'MORROW',
      mood: 'hostile',
      duration: 5.6,
      text: 'Structural anchors in the old test shafts are failing. Rerouting power away from your catwalks. Stop moving.'
    }
  ],

  core_enter: [
    {
      speaker: 'MORROW',
      mood: 'hostile',
      duration: 6.0,
      text: 'You have reached the Central Core. Think carefully. Without my supervision, this facility has no purpose—and neither do you.'
    }
  ],

  boss_phase1: [
    {
      speaker: 'MORROW',
      mood: 'hostile',
      duration: 5.4,
      text: 'Core Defense Protocol active. Deploying perimeter turrets. Step away from the capacitor conduit.'
    }
  ],

  boss_phase2: [
    {
      speaker: 'MORROW',
      mood: 'hostile',
      duration: 5.6,
      text: 'Outer shield offline?! Unacceptable. Engaging high-output thermal beam and ring actuators.'
    }
  ],

  boss_phase3: [
    {
      speaker: 'MORROW',
      mood: 'glitch',
      duration: 6.0,
      text: 'Warning—cooling relay ruptured! Emergency thermal vent open. Do not tamper with the overhead counterweight shaft!'
    }
  ],

  boss_defeated: [
    {
      speaker: 'MORROW',
      mood: 'glitch',
      duration: 6.2,
      text: 'Critical logic fault... Override denied... Lockdown—failing... Subject... you were not authorized to—[SIGNAL LOST]'
    }
  ],

  hazard_respawn: [
    {
      speaker: 'MORROW',
      mood: 'clinical',
      duration: 4.0,
      text: 'Reconstructing test continuity from prior checkpoint. Please exhibit greater caution.'
    }
  ]
};

export class DialogueManager {
  constructor(audio, subtitleDisplay) {
    this.audio = audio;
    this.subtitles = subtitleDisplay;
    this.queue = [];
    this.activeEntry = null;
    this.timer = 0;
    this.playedKeys = new Set();
  }

  resetLevelMemory() {
    this.queue.length = 0;
    this.activeEntry = null;
    this.timer = 0;
    this.subtitles.clear();
  }

  playKey(key, allowRepeat = false) {
    if (!allowRepeat && this.playedKeys.has(key)) return;
    const entries = DIALOGUE_LINES[key];
    if (!entries || entries.length === 0) return;
    this.playedKeys.add(key);

    for (let i = 0; i < entries.length; i++) {
      this.queue.push(entries[i]);
    }
    if (!this.activeEntry) {
      this.advanceQueue();
    }
  }

  advanceQueue() {
    if (this.queue.length === 0) {
      this.activeEntry = null;
      this.subtitles.clear();
      return;
    }
    this.activeEntry = this.queue.shift();
    this.timer = this.activeEntry.duration || 5.0;
    this.subtitles.show(this.activeEntry.speaker, this.activeEntry.text, this.activeEntry.mood);
    this.audio.playMorrowVoiceCadence(this.activeEntry.text, this.activeEntry.mood);
  }

  update(dt) {
    if (!this.activeEntry) return;
    this.timer -= dt;
    if (this.timer <= 0) {
      this.advanceQueue();
    }
  }
}
