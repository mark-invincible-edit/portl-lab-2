# PortalLab Asset Manifest

PortalLab uses only original generated art/audio plus optional user-provided GLB character and tool models. Every room and effect has a runtime fallback so the campaign can boot without those two optional models. The 18 PNG texture files below are bundled and are original procedural tiles/sprites, not ripped or copied game assets. The 24 MP3 files are original synthesized cues and ambience loops.

## Textures (18)

| File | Size | Use / generation prompt |
|---|---:|---|
| `panel_portalable_albedo.png` | 1024², tileable | Original off-white ceramic composite wall panel; subtle square grid, restrained seams, clean neutral laboratory surface, no logos or text. |
| `panel_portalable_normal.png` | 512², tileable | Shallow repeating stamped ceramic panel relief with low-amplitude beveled grid detail; tangent-space normal map, no deep grooves. |
| `panel_metal_dark_albedo.png` | 1024², tileable | Original charcoal industrial sheet metal with fine brushed grain, tiny scuffs and low-contrast tonal variation, no markings. |
| `panel_metal_dark_normal.png` | 512², tileable | Subtle brushed alloy grain and shallow service-panel relief; tangent-space normal map with periodic edges. |
| `floor_tile_lab_albedo.png` | 1024², tileable | Grey-blue laboratory floor plates, broad square seams, gentle wear and low contrast for readable gameplay. |
| `concrete_maintenance_albedo.png` | 1024², tileable | Aged warm-grey poured concrete with fine aggregate and faint staining; no text, decals or recognizable real-world marks. |
| `hazard_stripe_albedo.png` | 512², tileable | Industrial amber-yellow and graphite diagonal safety striping with even spacing and crisp edges. |
| `toxic_sludge_albedo.png` | 512², tileable | Opaque olive-green chemical waste surface with subtle ripples, murky variation and no recognizable symbols. |
| `cube_weighted_albedo.png` | 512² | Original pale-grey weighted test cube material with dark inset border and understated central face detail. |
| `cube_reflector_albedo.png` | 512² | Original cool-metal optical relay cube material with blue reflective facets and restrained highlight bands. |
| `machinery_metal_albedo.png` | 512², tileable | Mid-grey industrial machinery alloy with fine brushed grain, darker recesses and subtle manufacturing wear. |
| `glass_observation_albedo.png` | 512², tileable | Semi-transparent cool blue-grey observation glass with faint reflective streaks and a restrained border. |
| `nature_terrain_albedo.png` | 1024², tileable | Original muted green-brown hillside ground with soft soil and grass mottling; stylized but natural, no objects. |
| `foliage_bark_albedo.png` | 512², tileable | Muted bark and evergreen foliage color variation for low-poly original trees; earthy green-brown palette. |
| `vfx_spark_sprite.png` | 256² RGBA | Soft white-to-warm-orange radial spark sprite, brightest at center and fully transparent at the edge. |
| `vfx_smoke_sprite.png` | 256² RGBA | Soft neutral-grey translucent smoke puff with irregular low-contrast clouding and transparent edge. |
| `decal_scorch_sprite.png` | 256² RGBA | Original dark brown-black scorch mark, softly mottled center and feathered transparent edge. |
| `blob_shadow_sprite.png` | 256² RGBA | Soft neutral black radial contact shadow with a dense center and fully transparent outer edge. |

## 3D models (2)

| File | State | Notes |
|---|---|---|
| `assets/playermodel.glb` | Optional external file; not present in this package | Add a Mixamo-compatible humanoid GLB with case-insensitive Mixamo suffix bones. The rig hides the head mesh, applies two-bone arm IK and a procedural walk cycle, and preserves embedded materials. If absent, the game creates a procedural body proxy. |
| `assets/portalgun.glb` | Optional external file; not present in this package | Add an original portal-tool GLB. The loader normalizes its bounds and uses a child named `muzzle` if available, otherwise the configured muzzle offset. If absent, a procedural tool is created. |

Do not use third-party branded characters, dialogue, logos or copied game artwork. Keep filenames lowercase and paths relative.

## Audio (24 MP3s)

All files are original procedural synthesis, 22.05 kHz mono. Ambience/alarm/laser/elevator entries are looped by the runtime. WebAudio synthesis remains available as a fallback if a clip cannot be decoded.

| File | Runtime use |
|---|---|
| `portal_fire_blue.mp3` | Blue portal shot, short descending spatial-energy sweep. |
| `portal_fire_orange.mp3` | Orange portal shot, distinct lower descending sweep. |
| `portal_open.mp3` | Portal aperture forming. |
| `portal_close.mp3` | Portal aperture collapse. |
| `portal_reject.mp3` | Invalid surface feedback. |
| `portal_enter.mp3` | Portal transit. |
| `cube_pickup.mp3` | Object pickup confirmation. |
| `cube_impact.mp3` | Object drop/impact and claw drop accent. |
| `button_press.mp3` | Pressure button activation. |
| `button_release.mp3` | Pressure button release. |
| `door_move.mp3` | Sliding bulkhead and mechanical movement. |
| `fizzler_disintegrate.mp3` | Emancipation field effect. |
| `laser_hum.mp3` | Optical beam loop. |
| `turret_alert.mp3` | Turret acquisition warning. |
| `turret_fire.mp3` | Security turret shot. |
| `turret_disable.mp3` | Turret shutdown. |
| `footstep.mp3` | Player footstep cadence. |
| `alarm_security.mp3` | Security lockdown alarm loop. |
| `ambience_lab.mp3` | Sterile test facility ambience loop. |
| `ambience_industrial.mp3` | Maintenance/disposal facility ambience loop. |
| `ambience_outside.mp3` | Quiet outdoor surface ambience loop. |
| `boss_damage.mp3` | MORROW core damage accent. |
| `elevator_ride.mp3` | Surface elevator loop. |
| `ui_click.mp3` | Menu interaction click. |

## Font (1)

| File | License | Notes |
|---|---|---|
| `assets/fonts/noto-mono-regular.woff2` | SIL Open Font License 1.1; see `assets/fonts/ofl-1.1.txt` | Bundled Noto Mono Regular used for the industrial UI. It is an OFL-licensed substitute for IBM Plex Mono; CSS retains other monospace fallbacks. |
