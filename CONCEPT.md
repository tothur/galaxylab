# GalaxyLab: concept

**One continuous journey from a planet's orbit to the whole Milky Way, in which you can always tell
what has been measured, how well, and what is only a model.**

The reference (labs.sntx.co/galaxy) is a beautiful poster you can move through. This is meant to be an
instrument: just as beautiful, but you can ask it questions.

## What the reference does, and what changes here

| | Reference | GalaxyLab |
|---|---|---|
| Stars | 265,000 from Gaia DR4 (G < 10) plus 109,000 HYG | All of DR4 to G = 11.5 with good distances, **plus every star it resolves within 100 pc** (red and white dwarfs too), plus hot luminous stars that trace the arms |
| Brightness | Absolute magnitude | Dust removed star by star with the 3D dust map, then brightness computed for wherever you are |
| Uncertainty | Not shown | Error bar along the sight line for any star; colour the whole map by distance error |
| Model and data | Blended | The galaxy's shape is rebuilt from Gaia's pulsating stars; one switch shows only the part Gaia measures |
| Planets | None | All confirmed planets round their real stars, orbits to scale; Gaia's own DR4 candidates kept apart |
| Analysis | None | A live Hertzsprung-Russell diagram and a planet diagram: draw a box, the 3D map filters |
| Navigation | Orbit an anchor; reach only stars inside a sphere | Grab and move, zoom to the cursor, click any star, scale ladder, locator map, back button |

## Principles

1. **Nothing invented passes as data.** A dot is a catalogued star. Light is smooth, and what Gaia did not measure can be switched off, and so can the illustrated texture.
2. **Every number carries its error and its source.**
3. **The camera never moves by itself.** It moves when you move it, or fly somewhere.
4. **The map is the page.** Panels are small, closed by default, and fold away.

## Navigation

One rule: **what is in the middle is what you turn round, and what zooming leads to.** The place name by the locator
always says what that is ("Around the Sun").

| To do | Finger | Mouse |
|---|---|---|
| Turn round the middle | Drag, or left stick sideways | Drag, left stick sideways, or ← → |
| Zoom | Pinch, or tap twice and drag with one finger | Wheel |
| Fly level | Right stick | Right stick, or W A S D |
| Fly up and down | Left stick | Left stick, or E and Q |
| Flying speed | Settings | Settings, or the comma and full stop keys |
| Slide | Two fingers | Right-drag or Shift-drag |
| Bring something to the middle | Tap it | Click it |
| Go there | Tap it twice | Double-click |
| Back to the Sun | Sun, first in the tools; again for the Solar System | The same, or N and H |
| Back out | Two-finger tap | Two-finger tap on a touch screen, or the wheel |

- While an object is in the middle, zooming cannot lose it. Sliding lets go of it.
- With nothing held, a pinch keeps the place under the fingers, and zooming in stops at 0.3 pc, so nobody ends in empty space.
- Zooming out past 9 kpc eases the galaxy back to the middle.
- **Two sticks** of the same size: the right one flies forward, back, left and right, always level with the disc. The left one flies
  up and down, and turns the view when pushed sideways. Turning alone keeps hold of what is in the middle. Both can be used at once, and the view turns with a finger on the map. Pushing further is faster.
- **Speed**: in Settings, from ⅛× to 4×, kept between visits. 1× fits the scale of the view.
- Flying glides to a stop, and Back returns to where the flight began.
- Tapping empty disc marks a spot, which can then be the middle.
- **Ruler** (right edge): scale in powers of ten. Drag it to zoom, tap it to jump.
- **Places** (pin button) and search fly to a place. Back and forward step through the flights.
- **Locator** (top right): the galaxy from above; tap it to go to that part.
- **Distances** are in parsecs or light-years. Tap the distance by the locator, press U, or choose in Settings. Cards show the
  other unit in small print. Inside a planetary system distances stay in au.
- The camera glides on briefly after a flick and never moves on its own otherwise.

## Layout

One rule for every screen: **top left is for finding and reading, top right says where you are, the bottom corners fly, the
bottom middle holds the tools.** The sticks never move, whatever opens.

| Screen | How it is used | So |
|---|---|---|
| Phone, closed iPhone Duo | Two thumbs, little room | The sticks own the corners, with one tools button between them. Star cards open at the top, and the view recentres in the part the card leaves free |
| iPhone Duo, open sideways | A hand on each side, fold down the middle | Controls in the corners, tools in the left half, panels in the right half, nothing across the fold |
| iPhone Duo, open upright | Held, or half folded like a laptop | Everything to touch while flying is in the lower half, the card in the upper half |
| iPad | Held at the sides | Sticks and ruler at the edges, raised to where the thumbs are |
| Mouse | One pointer, keyboard | Both sticks in one corner, marked with their keys; the left side stays free |

The closed Duo opened from the Home Screen is 458 x 667 px and reports 83 px at the right as taken, for a status strip that ends
at 225 px (seen on a real one, 2026-12-26). Only what lies beside the strip keeps clear of it; sticks and ruler use the true edge.

`layout()` in `js/app.js` names the screen in `body[data-ui]` (phone, duo, tablet, desk); `style.css` places things from there.
The kind of pointer decides between desk and touch.

## Scales

| Width of view | What you see | Source |
|---|---|---|
| 0.01-1000 au | Planet orbits, habitable zone, the star to scale | NASA Exoplanet Archive; Kopparapu et al. |
| 1-100 pc | Nearly complete neighbourhood, constellations bending as you leave | Gaia DR4, Hipparcos |
| 100 pc-3 kpc | Clusters, dust, hot stars | Gaia DR4, Hunt & Reffert 2023, Vergely et al. 2022 |
| 3-100 kpc | Arms, bar, warp, globular clusters | Gaia DR4 Cepheids and Miras, Reid et al. 2019, Baumgardt & Vasiliev 2021 |

## The shape of the galaxy

| Part | Result | From |
|---|---|---|
| Bar | 28° ± 7° from our line of sight, about a third as wide as long | 5,486 Miras, distances from 2MASS |
| Warp | Rim about 0.8 kpc up on one side, as far down on the other | 3,211 Cepheids |
| Flare | Typical height of young stars 60 pc inside, 400 pc at the edge | Cepheids |
| Arms | Two clear ones; pitch about 12° inside and 22° outside, changing at 7.5-9 kpc | Cepheids, hot stars within 3.5 kpc |

Checked against data not used in the fits: the Sagittarius-Carina arm stays within 0.8 kpc of the radio arm where both
are measured. The other crosses the radio Perseus arm but lies about 2 kpc outside it behind the Sun, so it is labelled
"Perseus arm?" and the page says why. Gaia sees about half of the disc. The rest follows the
radio arms of Reid et al. 2019. The old disc is a published model, and it is bent like the young one, which is an assumption.

### The picture

From far away the galaxy is drawn as a photograph would show it, in the spirit of ESA's artist's impression (January 2025,
ESA/Gaia/DPAC, Stefan Payne-Wardenaar), without using any of that image. The arms, bar, warp and thickness are the
reconstruction, here with Gaia and radio arms combined and carried on round the far side. Feathers, dust threads, clusters
and pink nebulae are procedural illustration (`js/rich.js`). They fade out between 6.5 and 1.7 kpc of zoom, where the real stars
take over, and are never used in the sky view. "Smooth" and "Only measured" in the Shape panel leave them out.

## Neighbours that Gaia lacks

Gaia misses very bright stars, close companions and cool brown dwarfs. The 20 pc census of Kirkpatrick et al. 2024 fills the
gap: 855 bodies added (422 brown dwarfs, 404 companions, 29 white dwarfs), among them Luhman 16, WISE 0855-0714 and Procyon B.
Where only the distance of a companion is known, not its direction, its place next to the main star is schematic, and the card
says so. The brightness of most brown dwarfs in visible light is estimated from their type. Three were left out for lack of any type or mass.

## Sagittarius A*

| Part | Basis |
|---|---|
| Mass, distance, place | Measured (GRAVITY) |
| 39 stars and their orbits | Measured (Gillessen et al. 2017, GRAVITY 2022); S2 checked against 57 measured places, 2 mas rms |
| Size of the shadow, bent light, brighter approaching side | Computed: light rays through a Kerr black hole on the graphics chip (`js/hole.js`) |
| Spin 0.9, tilt of the gas | Assumed, among the values the Event Horizon Telescope favours; not measured |
| Streaks and orange colour of the gas | Illustration. The gas shines in radio waves, which have no visible colour |

The ray tracer was checked against exact results in `pipeline/kerr_check.py`: the shadow is right to 0.5%.

## Interface: Liquid Glass

- The glass is one layer for controls. The map, labels and plots are never glass.
- It is real optics, not a blur filter: each control is a lens drawn after the scene, which bends, scatters and slightly
  splits the light behind it, and its highlights face the brightest thing in view (`js/glass.js`).
- Panels grow out of the button that opened them, and neighbouring glass flows together.
- Panels with text use a denser glass that keeps the background below a fixed brightness. A tinted version can be chosen
  in About, and is the default when the system asks for less transparency or more contrast.

## Ways to look

- **Colour by**: true colour, distance error, speed towards or away from the Sun, sideways speed.
- **Time**: straight-line motion of the stars, limited to the span in which that is a fair approximation.
- **Sky from here**: stand at any star; the sky is computed from there, with the Sun as one more star.

## Known limits, stated in the page

- A brightness-limited sample thins out with distance; that is the survey, not the galaxy.
- For most systems the direction in which the orbits lean on the sky is unknown; they are drawn in a common plane.
- Gaia candidates are not planets until confirmed.
