# LUCID PAWS by JAS.BLACK

**A 3D cat parkour game across the rooftops of Istanbul.** Someone took your dinner. Chase it over tiles, cables, boats and snow, and mind the catnip: the world does not stay the way it was. By [JAS.BLACK](https://jas.black).

**[Play it: lucid.jas.black](https://lucid.jas.black)**

![The menu of Lucid Paws](docs/menu.jpg)

Free, no account needed. Your stars, hats and times are kept in your own browser.

## What is in it

- Eleven levels and Endless Roofs, with secret roads, fast roads and relics
- Twelve cats, each with a power of its own
- A different catnip trip in almost every level, with paths that only exist while it lasts
- Two bosses: the Gull King and Kartopu the snowball
- A dare every day, a challenge every week and 32 cat crimes
- A wardrobe of 31 things to win, from a moustache to butterfly wings. You choose what your cat wears
- Ghost codes: send one to a friend and let them race you

![Bosses and trips](docs/bosses-and-trips.jpg)

**Please note:** the trips have strong moving patterns and colour. Choose the gentle trip in the menu if those affect you.

## Controls

| Key | Action |
| --- | --- |
| W A S D | Run |
| Space | Jump, again and again |
| E in the air | Trick. With a direction: flip or helicat |
| F or click | Pounce |
| C | Slide, or roll out of a landing |
| Shift | Zoomies: tap once the bar is filled. Faster, points count double, until the bar is empty |
| Q | Meow, starfish in the air |
| R | Last checkpoint, hold to start over |
| V / P | Look behind / slow motion |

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
