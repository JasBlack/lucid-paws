# Credits

## World (rooftops, city, sky, water, props, birds)

Everything in `js/world.js` and `js/world/` is generated in code when the game loads: geometry, textures, sky, clouds and cloth.
It contains no photographs, no HDRIs and no models from a library. The only modelled objects are the ones made with Hyper3D for this game, listed below.

The course is an imagined stretch of Istanbul. The tower and mosques are original models inspired by the city's architecture, not copies of surveyed buildings.

## Libraries

| Library | Version | Licence |
| --- | --- | --- |
| [three.js](https://threejs.org) (with addons) | 0.188 | MIT |
| [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) | 0.10 | MIT |

## Cats

The cat model (`assets/cat-data.js`, `assets/cat.json`) was sculpted in code for this game by `tools/sculpt_cat.py`. The twelve breeds are shaped from it in `js/breeds.js`. Fur, coat patterns, skeleton and movement are also generated in code.

## Music

The music (`assets/music/`) is recorded music released under CC0 1.0 (public domain) on [FreePD.com](https://web.archive.org/web/20251202191130/https://freepd.com/legal.php), taken from [an archive of that site](https://huggingface.co/datasets/Youmiel/FreePD-Data). Each piece was cut into a seamless loop and levelled by `tools/music/cut.py`. Thank you to the people who made it:

| Where | Piece | By |
| --- | --- | --- |
| Painted Roofs | Hold on a Sec | Bryan Teoh |
| Grand Bazaar | A Good Bass for Gambling | Komiku |
| Morning Catch | Sunday Dub | Kevin MacLeod |
| Galata at Dusk | 3 am West End | statusq |
| Snow Day | Kalimba Relaxation Music | Kevin MacLeod |
| Duckling Domes | Bass Meant Jazz | Kevin MacLeod |
| Night Bazaar | Study and Relax | Kevin MacLeod |
| Balloon Dawn | City Sunshine | Kevin MacLeod |
| The Last Tram | Martini Sunset | anonymous |
| The Ninth Life | Soundtrack From the Starcourt Mall | Bryan Teoh |
| Big Red | Funkeriffic | Kevin MacLeod |
| Endless Roofs | Downtown Boogie | Bryan Teoh |
| Catnip trips | Infinite Wonder | Kevin MacLeod |
| Chases | Patron Saint of Heists | Bryan Teoh |

The song of the film was made for it by Jas Black.

## Sound effects

Every sound effect is synthesised in the browser by `js/audio.js` and `js/fx/`.

## Relics, bosses and trips

Five of the eleven relics on the secret roads (`js/world/relic-stand.js`), the Gull King and Kartopu (`js/play/creatures/`) and the trips of the levels (`js/fx/`) are made in code too.

## Hyper3D

The great marble cat that rises during a catnip trip (`assets/statue-data.js`) was modelled with Hyper3D Rodin Gen-2.5 from an image prompt, then reduced from 12.3 MB to 2 MB with `tools/pack_model.mjs`.

All of these were modelled with Hyper3D Rodin Gen-2.5 for this game, then reduced with `tools/pack_relic.mjs` and given small movements in the shader (`js/world/relic-model.js`):

- Six relics (`assets/relics`): turban, chaise longue, trophy, teapot, sardine tin, mask.
- One landmark in every level (`assets/landmarks`): cat fountain, gull statue, spice cart, cat telescope, wooden boat, fortune teller, snow cat, lucky cat, rock cat, cat moon, vacuum king.
- The neighbours: sleeping dog, stork nest, pigeon in the bath, octopus on its crates, pelican captain, crow band, dog waiting for the tram, pilot camel, dust monster.
- The dreams: whale with a town on its back, winged sphinx, giant koi.
- The catnip plant and the dinner at the end of every level.
- The street, which stands quite still (`assets/landmarks`): simit cart, tea table, cat house, flower pots, scooter, gramophone. One to four of them in ten levels.
- Eighteen things to wear (`assets/wear`, fitted to each cat by `js/play/wear.js`): spiral glasses, heart shades, aviator goggles, moustache, catnip wreath, magic mushroom, clingy octopus, snail, tulip bonnet, blue eye crown, bell collar, bow tie, court ruff, sardine jet, butterfly wings, wind-up key, sneakers, tail bow.
