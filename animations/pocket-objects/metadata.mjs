import { shareMetadata } from '../share.mjs';

const descriptions = {
  'pocket-wallet': 'Choose a card from a stitched wallet and try a contactless payment at a fictional café.',
  'flight-desk': 'Pick a flight, book a sample trip and watch the itinerary turn into a boarding pass.',
  'parcel-track': 'Follow a little delivery van around a neighborhood from the depot to your doorstep.',
  'cycle-lock': 'Turn three mechanical wheels to line up the combination and release the bicycle lock.',
  'alarm-shift': 'Turn one wheel to move three morning alarms together in five-minute steps.',
  'window-seat': 'Follow the sunset from Lisbon to New York and pick a seat as sunlight moves across the cabin.',
  'month-wheel': 'Spin through the months, then drag across the calendar to select a range of dates.',
  'circular-widgets': 'Explore nine animated dials, from a sweeping radar and a ticking clock to a flight tracker.',
  'opening-hours': 'Drag either end of the opening hours slider and watch the time bubble stretch and snap back.',
  'fare-grid': 'Explore sample round-trip fares from San Francisco to Tokyo by date and length of stay.',
  'hold-to-delete': 'Hold the button to fill it with red or release early to watch the color snap back.',
  'tea-timer': 'Choose a tea, stir the water, then add a squeeze of lemon or a splash of milk.',
  'pill-organizer':
    'Tilt the case to roll the pills around. Tap a lid to empty or refill a compartment.',
  'instant-camera': 'Frame a landscape, snap a picture and shake the print to develop it.',
  'lucky-claw': 'Line up the claw, press Drop and see which plush toy you can catch.',
  'paper-toss': 'Crumple each finished task and toss it into a wire basket.',
  'gull-island': 'Drag the tide curve to uncover a path to Gull Island and walk back by moonlight.',
  workout: 'Set the blue pin, pull the rope to lift the stack and swap attachments between sets.',
  calendar: 'Pick days off in March and watch neighboring dates melt together. Drag across dates to add or remove them.',
  'playful-switches': 'Tuck a sleepy switch under its blanket, or hold Delete and watch a second face try to escape.',
  'weather-dial': 'Spin the dial to explore five forecasts as cities fade and temperatures roll into view.',
  'birds-on-a-wire': 'Six fluffy birds fill the wire. Can they make room for one last orange bird at 99%?',
  'windshield-wiper': 'Sweep the raindrops off the glass once or turn on Auto to keep the windshield clear.',
  'elastic-pinball': 'Fire the ball into a side wall to stretch the cabinet and earn bonus points.',
  'solar-switch': 'Collapse the sun into a black hole and bring it back in a swirl of sparks.',
  matchstick: 'Strike the match, watch the flame flicker and tap again to blow it out.',
  'counting-sheep': 'Help the last sheep over the fence, then scatter the flock.',
  'good-boy': 'Help a retriever carry an oversized stick through the door.',
  'runaway-sushi': 'Catch the last piece of nigiri before it runs off the conveyor.',
  'beam-me-up': 'Pilot a flying saucer and pick up the herd. The last cow has other plans.',
  'spin-cycle': 'Spin the drum and catch the runaway sock when the door swings open.',
  'swinging-passes': 'Set a row of passes swinging, then drag one to spin it around.',
  'isometric-path': 'Tap a platform to send a wave along the floating path.',
  bookshelf: 'Browse the shelf, pull out a book and turn it over.',
  'floating-cards': 'Bring a print forward and swipe through the deck.',
  unboxing: 'Lift the lids and peek inside a row of little cartons.',
  assembly: 'Lift a module to send a pulse through the connected parts.',
  network: 'Drag a node and watch its neighbors move. Pan and zoom to explore the network.',
};

// The standalone players need the same metadata in the initial HTML and after
// in-page navigation. Both use the exact same list of tags.
function sceneHead({ slug, name }) {
  const { title, description, openGraph, twitter } = shareMetadata(
    '/' + slug,
    name,
    descriptions[slug],
  );
  const [image] = openGraph.images;
  return {
    title,
    url: openGraph.url,
    tags: {
      description,
      'og:type': openGraph.type,
      'og:site_name': openGraph.siteName,
      'og:title': openGraph.title,
      'og:description': description,
      'og:url': openGraph.url,
      'og:image': image.url,
      'og:image:type': image.type,
      'og:image:width': image.width,
      'og:image:height': image.height,
      'og:image:alt': image.alt,
      'twitter:card': twitter.card,
      'twitter:title': twitter.title,
      'twitter:description': description,
      'twitter:image': image.url,
      'twitter:image:alt': image.alt,
    },
  };
}

const attribute = (key) => (key.startsWith('og:') ? 'property' : 'name');
const escape = (value) =>
  String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

export function renderHead(scene) {
  const { title, url, tags } = sceneHead(scene);
  return [
    `<title>${escape(title)}</title>`,
    `<link rel="canonical" href="${escape(url)}">`,
    '<link rel="icon" href="/favicon.ico">',
    '<link rel="apple-touch-icon" sizes="256x256" href="/apple-touch-icon.png">',
    ...Object.entries(tags).map(
      ([key, value]) => `<meta ${attribute(key)}="${key}" content="${escape(value)}">`,
    ),
  ].join('\n');
}

export function updateHead(scene) {
  const { title, url, tags } = sceneHead(scene);
  const link = document.querySelector('link[rel="canonical"]');
  document.title = title;
  if (link.href === url) return;
  link.href = url;
  for (const [key, value] of Object.entries(tags)) {
    document.querySelector(`meta[${attribute(key)}="${key}"]`).content = value;
  }
}
