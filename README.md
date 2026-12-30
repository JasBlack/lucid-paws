# LUCID PAWS by JAS.BLACK

**A 3D cat parkour game across the rooftops of Istanbul.** Someone took your dinner. The way to it leads over tiles, cables, boats and snow. Mind the catnip: the world does not stay the way it was. By [JAS.BLACK](https://jas.black).

**[Play it: lucid.jas.black](https://lucid.jas.black)**

![The menu of Lucid Paws](docs/menu.jpg)

Free, no account needed. Your stars, hats and times are kept in your own browser.

## What is in it

- Nine levels, each with its own activity, and Endless Roofs. Every level has a secret road, a fast road and a relic
- Nine cats, each with a power of its own, and nine lives to spend
- A different catnip trip in almost every level, with paths that only exist while it lasts
- Two bosses: the Gull King and Kartopu the snowball
- A dare every day, a challenge every week and 39 cat crimes
- A wardrobe of 31 things to win, from a moustache to butterfly wings. You choose what your cat wears
- Ghost codes: send one to a friend and let them race you

![Bosses and trips](docs/bosses-and-trips.jpg)

**Please note:** the trips have strong moving patterns and colour. Choose the gentle trip in the menu if those affect you.

## The levels

| Level | What happens there |
| --- | --- |
| Painted Roofs | Chase Haydut, the thief, across the houses of Balat |
| Morning Catch | Steal breakfast from the gulls and the Gull King |
| Snow Day | Snowmen that only move when you look away, then a ride on a baking tray |
| Grand Bazaar | After closing time: hunt eight mice, one of them a king, and stay out of the light of the owls |
| Duckling Domes | Bring seven lost ducklings home |
| Balloon Dawn | Fly through rings of wind |
| The Last Tram | Play tag with five street dogs |
| Big Red | The vacuum. Pull the plug |
| The Ninth Life | Your own shadow repeats every move you made |

## Controls

| Key | Action |
| --- | --- |
| W A S D | Run |
| Space | Jump, again and again |
| E in the air | A different trick every time, and others with a direction |
| E on a wall or a swing bar | Flip off it |
| E at a full run | Paw spring or catwheel |
| F or click | Pounce |
| C | Slide, or roll out of a landing |
| Shift | Zoomies: tap once the bar is filled. Faster, points count double, until the bar is empty |
| Q | Meow, starfish in the air |
| R | Last checkpoint, hold to start over |
| V / P | Look behind / slow motion without the screen text. Slow motion with the controls on is in the pause menu, also on phones |

Gamepad and touch work too.

## Run it on your computer

It is plain JavaScript with no build step. With Node installed:

```bash
node tools/serve.mjs 8080
```

Then open http://localhost:8080 in a current browser with WebGL 2.

## World leaderboard

Off by default. [server/README.md](server/README.md) explains how to switch it on.

## Where things are

| Folder | What |
| --- | --- |
| `js/` | The game: cat, movement, levels, bosses, sound |
| `js/world/levels/` | One set of files per level |
| `js/fx/` | Trips and sound effects made in code, and the music player |
| `assets/music/` | Recorded public-domain music, one piece per level (see [CREDITS.md](CREDITS.md)) |
| `assets/` | Cat model, trip statue, level pictures, and 55 objects modelled with Hyper3D Rodin (relics, landmarks, neighbours, street, things to wear) |
| `server/` | Optional world leaderboard |
| `tools/` | The robots and checks used to test the game |

Credits: [CREDITS.md](CREDITS.md). Rights: [LICENSE](LICENSE).
