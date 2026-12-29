import { mix, ramp } from './timeline.js';

export const morning = 9 * 60 + 41;
export const crossing = 13 * 60 + 8;
export const returnTrip = 25 * 60 + 34;
export const endTime = returnTrip + 180;

export function formatTime(minutes, suffix = true) {
  const hour = Math.floor(minutes / 60);
  const clock = (hour % 12 || 12) + ':' + String(minutes % 60).padStart(2, '0');
  return suffix ? clock + (hour % 24 >= 12 ? ' PM' : ' AM') : clock;
}

export function tideDemo(t) {
  const evening = ramp(t, 5.03, 6.98);
  const late = ramp(t, 7.71, 8.96);
  const minutes = morning + 269 * ramp(t, 0.58, 1.89) + 401 * evening + 351 * late;
  return Math.round(mix(minutes, morning, ramp(t, 10.63, 11.76)));
}

export function tideAt(minutes) {
  const day = minutes >= crossing && minutes <= crossing + 180;
  const night = minutes >= returnTrip && minutes <= endTime;
  const delay = crossing - minutes;
  const low = Math.min(Math.abs(minutes - crossing - 90), Math.abs(minutes - returnTrip - 90));
  const heading =
    delay > 0 ? 'Opens at 1:08' : day ? 'Walk across' : night ? 'Walk back' : 'Staying over';
  const subtitle =
    delay > 0
      ? 'Gull Island, ' +
        (delay >= 60 ? Math.floor(delay / 60) + ' h ' : '') +
        (delay % 60) +
        ' min from now'
      : day || night
        ? 'Open until ' + formatTime(day ? crossing + 180 : endTime)
        : 'Next way back, 1:34 AM';
  return {
    heading,
    subtitle,
    high: ramp(low, 34, 177),
    dusk: ramp(minutes, 1030, 1240) * (1 - ramp(minutes, 1250, 1375)),
    dark: ramp(minutes, 1140, 1380),
    walk: day ? (minutes - crossing) / 180 : night ? 1 - (minutes - returnTrip) / 180 : null,
  };
}
