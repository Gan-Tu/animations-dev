export const products = [
  { slug: 'pocket-wallet', name: 'Pocket Wallet', tab: 'Wallet', field: 'wallet', color: '#ece9e3', duration: 10 },
  { slug: 'flight-desk', name: 'Flight Desk', tab: 'Flight', field: 'flight', color: '#dde8ee', duration: 12 },
  { slug: 'parcel-track', name: 'Parcel Track', tab: 'Parcel', field: 'parcel', color: '#e3ebdb', duration: 12 },
  { slug: 'cycle-lock', name: 'Cycle Lock', tab: 'Lock', field: 'lock', color: '#e6e9ed', duration: 10 },
]

// The first six phone scenes have desktop pairs. Workout is a single phone.
// Entries with a field open on a full canvas in their own color scheme.
export const demos = [
  { slug: 'tea-timer', name: 'Tea Timer', tab: 'Tea' },
  { slug: 'pill-organizer', name: 'Pill Organizer', tab: 'Pills' },
  { slug: 'instant-camera', name: 'Instant Camera', tab: 'Camera' },
  { slug: 'lucky-claw', name: 'Lucky Claw', tab: 'Claw' },
  { slug: 'paper-toss', name: 'Paper Toss', tab: 'Paper' },
  { slug: 'gull-island', name: 'Gull Island', tab: 'Tides' },
  { slug: 'workout', name: 'Cable Workout', tab: 'Lift' },
  { slug: 'solar-switch', name: 'Solar Switch', tab: 'Solar', field: 'solar', color: '#efe7d6' },
  { slug: 'matchstick', name: 'Matchstick', tab: 'Match', field: 'match', color: '#101220' },
  {
    slug: 'counting-sheep',
    name: 'Counting Sheep',
    tab: 'Sheep',
    field: 'flock',
    color: '#f1e9d7',
  },
  { slug: 'good-boy', name: 'Good Boy', tab: 'Dog', field: 'dog', color: '#f6ebd7' },
  { slug: 'runaway-sushi', name: 'Runaway Sushi', tab: 'Sushi', field: 'sushi', color: '#f8e9df' },
  { slug: 'beam-me-up', name: 'Beam Me Up', tab: 'UFO', field: 'ufo', color: '#141930' },
  { slug: 'spin-cycle', name: 'Spin Cycle', tab: 'Wash', field: 'laundry', color: '#e0eef5' },
  { slug: 'calendar', name: 'Liquid Calendar', tab: 'Dates', field: 'calendar', color: '#f9f9f9' },
  { slug: 'playful-switches', name: 'Playful Switches', tab: 'Faces', field: 'faces', color: '#ddded9' },
  { slug: 'weather-dial', name: 'Weather Dial', tab: 'Weather', field: 'weather', color: '#fafafa' },
  { slug: 'birds-on-a-wire', name: 'Birds on a Wire', tab: 'Birds', field: 'birds', color: '#c0dbfa', duration: 9.75 },
  { slug: 'windshield-wiper', name: 'Windshield Wiper', tab: 'Wiper', field: 'wiper', color: '#eff1f0', duration: 8.8 },
  { slug: 'elastic-pinball', name: 'Elastic Pinball', tab: 'Pinball', field: 'pinball', color: '#e5e8f0' },
  { slug: 'alarm-shift', name: 'Alarm Shift', tab: 'Alarms', field: 'alarms', color: '#0d0d10', duration: 8.5 },
  { slug: 'window-seat', name: 'Window Seat', tab: 'Seat', field: 'cabin', color: '#f0f0f0', duration: 16.25 },
  { slug: 'month-wheel', name: 'Month Wheel', tab: 'Month', field: 'months', color: '#ececed', duration: 10 },
  { slug: 'circular-widgets', name: 'Circular Widgets', tab: 'Widgets', field: 'widgets', color: '#fff', duration: 8 },
  { slug: 'opening-hours', name: 'Opening Hours', tab: 'Hours', field: 'hours', color: '#c7c9ca', duration: 10.83 },
  { slug: 'fare-grid', name: 'Fare Grid', tab: 'Fares', field: 'fares', color: '#f0efec', duration: 18.28 },
  { slug: 'hold-to-delete', name: 'Hold to Delete', tab: 'Hold', field: 'hold', color: '#fafafa', duration: 5.4 },
  ...products,
]

// These full-screen studies share a continuous motion player and an optional reel.
export const studies = [
  { slug: 'swinging-passes', name: 'Swinging Passes', tab: 'Passes' },
  { slug: 'isometric-path', name: 'Isometric Path', tab: 'Path' },
  { slug: 'bookshelf', name: 'Bookshelf', tab: 'Books' },
  { slug: 'floating-cards', name: 'Floating Cards', tab: 'Float' },
  { slug: 'unboxing', name: 'Unboxing', tab: 'Boxes' },
  { slug: 'assembly', name: 'Assembly', tab: 'Assembly' },
  { slug: 'network', name: 'Network', tab: 'Network' },
]

// Share the homepage order with both mobile pickers. Desktop keyboard shortcuts
// and the two-device pairing still follow the order of their own player.
const [tea, pills, camera, claw, paper, island, workout, solar, match, sheep, dog, sushi, ufo, laundry,
  calendar, faces, weather, birds, wiper, pinball, alarms, seat, months, widgets, hours, fares, hold] = demos
const [passes, path, books, float, boxes, assembly, network] = studies
export const galleryRows = [
  ['phone', [tea, pills, camera, claw]],
  ['phone', [paper, island, workout, calendar]],
  ['compact', [alarms, seat, months, widgets]],
  ['compact', [solar, match, faces, weather]],
  ['scene', [hours, fares, hold]],
  ['compact', [wiper, pinball, passes, books]],
  ['compact', products],
  ['scene', [network, path, float]],
  ['scene', [boxes, assembly, birds]],
  ['scene', [sushi, ufo, laundry]],
  ['wide', [dog, sheep]],
]
