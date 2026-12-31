# Planet Caldera

![Caldera faces the Imperial Extraction Corps](assets/caldera.webp)

Caldera is the name of a planet and its guardian. The Empire is drilling the planet's crystal seams and harvesting the same minerals from the guardian's hide. They share a single life bar. Protect both through five waves, ending with the **Ironside Extraction Ark**.

卡爾德拉是這顆星球的名字，也是守護它的巨獸之名。帝國採掘軍盯上了地底的晶脈和巨獸背上的礦石。星球與巨獸共用一條生命值，守住五波攻勢，擊落鐵甲號採掘方舟。

## Play

Open `index.html` from the checked-out repository with the `assets` and `vendor` directories beside it. The game uses WebGL 2 and runs without network access. To make a single file for another device, run `python3 build.py` and open `Planet-Caldera.html`.

Use **繁** on the title screen for Traditional Chinese. The field guide includes portraits of all six Imperial units.

| Input | Action |
| --- | --- |
| WASD, arrows or left stick | Move. Sidestep charged shots and collect glowing shards to recover life. |
| Click or tap an enemy | Lock on and fire. Click open ground to return to automatic targeting. |
| 1 · Roar | Stun the Corps, interrupt the railguns and dislodge Core-Ticks. |
| 2 · Ground slam | Crush nearby ground units. |
| 3 · Tail sweep | Knock attackers back and scatter nearby projectiles. |
| 4 or Space · Magma burst | Hold for repeated attacks against ground and air targets. |
| Esc or P | Pause, open the guide or return to the menu. |

All four attacks also have on-screen controls. Choose one upgrade after each of the first four waves. On defeat you can restart that wave with your upgrades and at least 60 shared life. The Ark takes double damage while venting after a cannon shot or an interruption.

## Build and test

The Python 3 build uses only the standard library. It regenerates the repository entry point and exports the self-contained player. The portable edition embeds Three.js, fonts, art, the figure and shaders. The game synthesizes sound effects at runtime.

To run the campaign test, install Playwright and Chromium first.

```sh
python3 build.py
node tests/campaign.cjs
```

Set `CHROMIUM_PATH` to use a specific Chromium executable. The test renders the opening, runs a fixed-step campaign with scripted movement and attacks, and checks pause, defeat, retry, upgrade selection, the Ark's cannon cycle, victory, replay and tick removal.

## Source

- [Window Playing · Vol. IX](https://github.com/jaychtw/window-playing-vol-9/tree/981045a42b5e3ea87723e196b772fed1da2a4c14) supplies the original 27-part Caldera figure, rig and animation curves. `src/joints.json` is the unmodified geometry and pivot graph. `src/rig.js` adapts its basalt shader, actions and effects to moving targets. The original Blender project stays in Vol. IX.
- `src/corps.js`, `src/ark.js` and `src/terrain.js` build the invasion force and volcanic basin. `src/battle.js`, `src/play.js` and `src/stage.js` handle combat, controls, camera and effects.
- `src/page.html`, `src/ui.js`, `src/style.css` and `src/hud.css` contain the bilingual interface. The title and horizon illustrations are original generated artwork based on the project direction and supplied references.
- Third-party notices for Three.js r160, Barlow Condensed, DM Sans and DM Mono are in `vendor` and both builds.
