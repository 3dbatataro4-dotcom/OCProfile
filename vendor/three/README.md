# Three.js 0.180.0

Vendored from the npm package `three@0.180.0`, under its MIT license.

- `three.module.min.js` and `three.core.min.js`: upstream ES module builds.
- `OrbitControls.js` and `RoomEnvironment.js`: upstream addons. Their `from 'three'` imports were changed to `from './three.module.min.js'` for this static site. Mixed space/tab indentation in the RoomEnvironment import list was normalized.
- `LICENSE.txt`: upstream license.

Loaded only when the merchandise app is opened; also listed in the site's offline application shell. No reference-site application code or artwork is bundled here.
