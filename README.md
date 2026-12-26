# GalaxyLab

A 3D map of the Milky Way in the browser, built from Gaia DR4: about 2.3 million stars, the galaxy's bar, warp and arms
rebuilt from Cepheids and Miras, known exoplanets and Gaia's planet candidates, and the black hole Sagittarius A*.

**Open it: https://tothur.github.io/galaxylab/**

Turn by dragging, zoom by pinching or scrolling, fly with the two sticks (or W A S D, E Q and the arrow keys).
Works on phones, tablets and computers with WebGL2. Distances in parsecs or light-years.

It is also a web app: on an iPhone or iPad open it in Safari and choose Add to Home Screen. After that it opens full screen,
carries on where you left it, and works without a connection with everything already loaded.

The fine clouds and dust threads in the "Picture" look are illustration; the page says what is measured and what is not.
More in [CONCEPT.md](CONCEPT.md).

To run a copy, serve this folder with any static web server. There is no build step.

## Data and credits

- Stars, Cepheids, Miras, planet candidates: ESA/Gaia/DPAC, Gaia DR4, [CC BY-NC 3.0 IGO](https://creativecommons.org/licenses/by-nc/3.0/igo/). Selected, converted and combined here, so **the data in this repository is not for commercial use**.
- Confirmed planets: this research has made use of the NASA Exoplanet Archive, which is operated by the California Institute of Technology, under contract with the National Aeronautics and Space Administration under the Exoplanet Exploration Program.
- Catalogues through VizieR (CDS, Strasbourg): Hipparcos (van Leeuwen 2007), clusters (Hunt & Reffert 2023), masers (Reid et al. 2019), 20 pc census (Kirkpatrick et al. 2024), S-stars (Gillessen et al. 2017), star names (Kostjuk 2004)
- Globular clusters: Baumgardt & Vasiliev 2021. Dust: Vergely, Lallement & Cox 2022. Mira brightness: 2MASS. Star names: IAU
- Constellation figures: d3-celestial, © 2015 Olaf Frohn, see [THIRD_PARTY.txt](THIRD_PARTY.txt)

The full list is in the page under Settings.
