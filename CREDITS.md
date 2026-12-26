# Credits

## World (rooftops, city, sky, water, props, birds)

Everything in `js/world.js` and `js/world/` is generated in code when the game loads: geometry, textures, sky, clouds and cloth.
It contains no third-party models, photographs, textures or HDRIs, so there is nothing to attribute.

The course is an imagined stretch of Istanbul. The tower and mosques are original models inspired by the city's architecture, not copies of surveyed buildings.

## Libraries

| Library | Version | Licence |
| --- | --- | --- |
| [three.js](https://threejs.org) (with addons) | 0.188 | MIT |
| [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) | 0.10 | MIT |

## Cats

The cat model (`assets/cat-data.js`, `assets/cat.json`) was sculpted in code for this game by `tools/sculpt_cat.py`. The eight breeds are shaped from it in `js/breeds.js`. Fur, coat patterns, skeleton and movement are also generated in code.

## Sound

Every sound and all music is synthesised in the browser by `js/audio.js` and `js/fx/`. No recordings are used.

## Relics, bosses and trips

The eleven relics on the secret roads (`js/world/relic-stand.js`), the Gull King and Kartopu (`js/play/creatures/`) and the trips of the levels (`js/fx/`) are made in code too.

## Hyper3D

The great marble cat that rises during a catnip trip (`assets/statue-data.js`) was modelled with Hyper3D Rodin Gen-2.5 from an image prompt, then reduced from 12.3 MB to 2 MB with `tools/pack_model.mjs`.
