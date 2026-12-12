Carl Ziegler | carlziegler.space
================================

Preview and upload
------------------
Extract the archive before opening index.html in a modern browser. For GitHub
Pages, place the extracted files and folders at the root of the branch
that serves the site. For browser uploads, drag the images folder first,
then upload the remaining files and folders in a second batch. Keep CNAME and index.html at that same level.
No build, package manager or server configuration is needed. The plotting
script under exoplanets/ is an optional tool, separate from the website.

Observing notebook
------------------
The four entries live in index.html under #notebook, between outreach and
the family section. They display in sequence without JavaScript. With scripts
enabled, use Next note, the tabs or the arrow, Home and End keys.
Link directly to the fourth entry with /#questions. The second entry shows
the team balancing the telescope at Deep Sky West.
The last entry uses the Milky Way panorama from the observing console.

Page not found
--------------
Keep 404.html alongside index.html. It selects the site root for
nested missing URLs and the current folder for local file previews.

Gaia DR4 preprint
------------------
In the root index.html, find GAIA_ARXIV_URL near the top. Paste the full
https://arxiv.org/abs/ address between the empty quotes of the following tag.

<meta name="gaia-arxiv" content="">

That field controls the links in the Gaia station, Research and Publications.
They stay hidden until the tag contains a full arXiv abstract URL. Save and
upload index.html. The submitted status is independent of the preprint link.

Using the sky
-------------
Drag to look around, select a survey point, or enter a TOI or TIC number under
Find a star. Previous and Next move between seven stations. Left and right arrows
do the same unless a form field has focus. On narrow screens, swipe the
labeled strip to reach later stops. The tools menu holds Pause and Reset. R resets the view. Escape closes the
search, evidence or log. The name at the top returns to the opening sky.
Use the card chevron to reveal more sky, including on phones. A visitor can
always scroll to the dossier or use the CV link without playing.

Family constellation
--------------------
From the opening view, slowly drag the sky left to reveal five stars. Select
the house or its Home label. The patch beside Mission Control also leads
there, as does entering home in Find a star and pressing Enter. The latter
two shortcuts work in the 2D fallback as well. These five illustrated stars
are separate from the SOAR catalog and do not affect the observing log.
Home reveals images/home.webp. Off duty uses images/away-mission.webp.

Audio stays off until the visitor requests sound or an audible merger. A silent
merger is available. The red light control changes the palette. The pause control
stops automatic movement. With reduced motion, cameras cut directly between
views, and Step transit advances the planet manually. My log lasts until reload.
The downloadable postcard is drawn in the browser. Nothing is sent to a server.

Taking the telescope
--------------------
Scroll past the opening survey numbers to watch the Kepler-14 loop close. Pause or replay it at
any time. Reduced motion starts with a resolved pair and lets you alternate
between the open and closed loop without animation. Show the physics explains
the optical model. The flight's Sound control also enables telescope cues.

Start an observing shift from this eyepiece, the SOAR TESS III feature or
More in the portfolio navigation. Choose SOAR or Robo-AO. Press N for the
next target or / to search both surveys. Press 1 or 2 to predict the result.
Choose any completed reduction frame to inspect it. Six SOAR targets also
offer measured autocorrelations for comparison. Finish ten observations to
save the illustrated postcard. Escape closes the current dialog or search.
The observing shift and flight log are separate and stay in memory only.

Code map
--------
index.html                      Home page, tour controls and academic profile
atlas/base.css, common.js        Shared navigation, type and keyboard behavior
atlas/flight.css                 Tour, responsive controls and red-light theme
atlas/launch.js, starfield3d.js  Renderer, camera, navigation and interaction
atlas/sky.js                     Catalog projection, picking and sky shaders
atlas/exhibits.js                Seven exhibits, model geometry and light curve
atlas/sound.js                   Web Audio synthesizer
atlas/survey.js, observe.js      SOAR data, 2D chart, evidence and postcard
atlas/home.css, home.js          Dossier, comparison figures and publication links
atlas/seeing.js                  Name focus and seeing:lock camera cue
atlas/ao-eyepiece.js             Visibility-aware live AO instrument
atlas/optics-ui.js, optics-ui.css  Physics dialog and instrument styles
atlas/scope.js, scope-sky.js     Observing session, postcard and telescope sky
atlas/optics*.js                 Fourier optics, Web Worker and local fallback
atlas/astro.js, tz.js            Celestial coordinates and observing clocks
atlas/sky-stars.js, kepler.js    Background stars and Robo-AO catalog
atlas/projects.css               Project pages
soar-tess/, roboao-kepler/       Survey articles and interactive instruments
onehitwonders/                   Project and field journal
labs/                            Candidate screener and exoplanet explorer
CV_condensed.pdf                 One-page CV
carlziegler_CV.pdf               Academic CV

The hosted and local tours both load Three.js 0.160.0 from atlas/vendor/.
The local build omits the upstream deprecation warning.
The Three.js MIT license is in atlas/vendor/THREE-LICENSE.txt.

If WebGL 2 is unavailable or the context is lost, the chart in observe.js takes
over. With JavaScript off, visitors can read the portfolio and see a static
survey chart. The print view omits the 3D tour.

What is measured
----------------
SOAR TESS Survey III, accepted by The Astronomical Journal, arXiv 2608.26250,
supplies 2,982 distinct TIC targets. The cumulative catalog contains 731 source
measurements around 689 targets. Table 9 supplies more precise values where
matched. The sky uses measured directions in degrees. Display depth is seeded
from TIC, and point size, color, dust, orbits and movement are illustrative.
The 2D chart uses a south-pole azimuthal equidistant projection.

The 1.2 arcsecond seeing and 0.04 arcsecond HRCam views illustrate resolution.
The second view enlarges each system for readability. Initial position angles
use the catalog when available and a schematic placement otherwise. The six
autocorrelation PNGs are actual SOAR panels for TOI-131, 1035, 1968, 1973, 3544
and 4245. Another target prioritizes these examples. It is a curated tour.
An unresolved image cannot establish that a star is single, and a resolved
neighbor need not be bound. The model transit is an illustration, including
for targets with no confirmed planet. The chart uses the projected overlap
of a uniform disk and a planet with radius ratio 0.145. Blended depth assumes
a transit on the primary with the light from the neighbors within 3 arcseconds
included, using their I-band contrasts.

An Imaging Benchmark for Gaia DR4 Recovery of Close Stellar Companions is
submitted to The Astrophysical Journal Letters. The 0.32 arcsecond pair in the
second station illustrates the empirical 50 percent threshold in arcseconds,
0.184 + (delta magnitude / 6.35)^3.27. The badge describes which side of the
threshold the model pair is on. The comparison in the first station uses
Table 1 counts for similar SOAR TESS pairs. Neither gives a catalog match for
an individual target. The 12 of 983 statistic includes both SOAR samples.

Robo-AO shows a schematic Palomar dome, a false-color laser and a wavefront
flattening as the loop closes. The eyepiece below uses Fourier optics.
The One Hit Wonders orbit is illustrative. Its example assumes two consecutive
transits 240 days apart. After capture, the planet continues around the orbit.
The Young Stars plot uses the same projected track as the planet. Disk overlap
and a simple limb-darkening law set the dip. A synthetic variability term adds
rotation and flare signals. Filtering does not restart the transit. With reduced
motion, use Step orbit or Step transit to advance manually. Neither example
is a fit to a specific planet. Sizes and the time scale are illustrative.

Gravitas shows an illustrative inspiral with a synthesized frequency sweep.
The student constellation groups program outcomes, with no individual student
identities assigned to stars. The SOAR photograph is credited on the site to
CTIO/NOIRLab/NSF/AURA/T. Slovinský. Remaining photography comes from Carl's
site. Font licenses are included in atlas/OFL.txt.


Observing console data and model
--------------------------------
When hosted, the telescope runs reductions in a Web Worker. File previews
use short main-thread time slices and a copy of atlas/milkyway.jpg embedded
in atlas/vendor/file-milkyway.js. The 3D starfield still uses atlas/sky.js.

Robo-AO Kepler targets and companions: target lists and companion tables of Law et al.
(2014, ApJ 791, 35), Baranec et al. (2016, AJ 152, 18), Ziegler et al. (2017, AJ 153, 66)
and Ziegler et al. (2018, AJ 155, 161), parsed from the published tables. 3,842 of the
3,857 KOIs appear in those target lists; 624 companion measurements around 571 KOIs, 358
of them at 5 sigma or more ("likely" detections are labeled as such). Rows continued from
a KOI's first line in Paper II Tables 2-3 inherit that KOI. KOI coordinates and Kepler
magnitudes come from the NASA Exoplanet Archive cumulative KOI table.

Optics: annular pupil, von Karman turbulence (outer scale 25 m) in frozen flow, PSF =
|FFT(P exp(i phi))|^2, binary = PSF + f PSF(shifted), f = 10^(-0.4 dm), photon noise.
Speckle: mean power spectrum divided by an independent reference -> fringes -> inverse
FFT -> autocorrelation. Laser AO: removal of the phase a 12x12 deformable mirror can fit
(gain 0.68) plus tip-tilt; Strehl is measured live. Seeing labels use the outer-scale-
corrected FWHM (Tokovinin 2002). The final panel is the diffraction-limited image of the
measured system. The radius factor assumes the planet transits the brighter star and all
light is blended. Gaia DR4 comparisons use Table 1 of the submitted imaging benchmark
(SOAR TESS bins) or its 50% recovery fit (Robo-AO targets; imaging band, approximate).

Sky: stars to V = 6 from XHIP (Anderson & Francis 2012) and IAU constellation lines,
via d3-celestial by Olaf Frohn (BSD-3-Clause). Time-zone coordinates from IANA tzdata.
