// "How these numbers are made", at the end of the page. Only what holds for the resort is there.
import { t, gap } from "./lang-c0a8f30c3c.js";
import { metres } from "./units-f105caccd4.js";
import { measuredBy, snowPlace } from "./api-1351289f89.js";

export function about(resort) {
  const { station: s, gauge, history, streams, space } = resort, near = snowPlace(resort), end = history && metres(history.endsAt), values = s && { place: s.name, height: metres(s.m), word: s.word, end };
  const link = (href, name) => `<a href="${href}">${name}</a>`;
  return [
    t("<b>Forecast:</b> {source} (CC BY 4.0), with the finest weather model it has for each hour. Cloud, wind, visibility and total precipitation are one value for an area about 5 km wide, so exposed ridges can be snowier and windier than shown. After about four days the models are coarser.", { source: link("https://open-meteo.com/", "Open-Meteo.com") }),
    s && gauge ? t("<b>Measured:</b> before now, rain is a reading of the {agency}’s gauge at {place} ({height}), nearer to the slopes. Gauges miss part of the snow, so snow, slush and wind speed come from the station in {far} ({low}). What neither measures, such as fog, gusts and visibility, is the past forecast.", { agency: measuredBy(resort), place: gauge.name, height: metres(gauge.m), far: s.name, low: metres(s.m) })
        + gap + (s.far ? t("The past forecast’s temperature at the gauge tells which of the two an hour shows.") : t("The station’s temperature tells which of the two an hour shows."))
      : s ? t("<b>Measured:</b> before now, rain, snow and wind speed are readings from the {agency}’s station in {place} ({height}). What it doesn’t measure, such as fog, gusts and visibility, is the past forecast.", { ...values, agency: measuredBy(resort) })
      : t("<b>Before now:</b> the past forecast, because no station that measures the weather near this resort is connected. Rain, snow and temperature show “Unavailable for now”."),
    near && t("<b>Snow depth:</b> read every morning by the {center} at Hasuike ({height}). It says that its place gets less snow than other parts of Shiga Kogen.", { center: link(near.link, t("visitor center")), height: metres(near.m) }),
    ...(history ? [
      t("<b>Temperature now and before:</b> the {word} reading, adjusted for the height with the forecast. The higher up, the less the reading counts: from {end} up it is mostly the forecast, because cold air in the valley often doesn’t reach that high.", values),
      t("<b>Temperature ahead:</b> the forecast, corrected by its usual error in the {word} in past winters. The correction shrinks with the height and ends at {end}. The latest reading counts too, less and less over 36 hours.", values),
    ] : [(resort.done?.temperature && s?.far ? t("<b>Temperature:</b> the forecast for each altitude. It isn’t corrected, because the nearest station that measures it, in {place} ({height}), says little about the slopes.", values) : resort.done?.temperature ? t("<b>Temperature:</b> the forecast for each altitude. It isn’t corrected, because it was right on average in a test against readings of past winters.") : t("<b>Temperature:</b> the forecast for each altitude, not corrected yet.")) + (s ? gap + t("Past hours in the table show the station’s own reading.") : "")]),
    t("<b>Min and Max:</b> 8 in 10 of the 51 runs of the European ensemble (ECMWF) fall in this range. It is laid around the page’s own forecast and is equally wide at every altitude."),
    t("<b>Rain or snow:</b> worked out from temperature and humidity at each altitude, because snow can fall a little above freezing in dry air. Colder snow is counted as fluffier."),
    t("<b>Snow on the ground:</b> an estimate, also for past days. It adds up the season’s snowfall at each altitude and lets it settle and melt. It leaves out grooming, snowmaking, drifting and skiers."),
    t("<b>Fog:</b> an estimate from the cloud and humidity in a Japanese and an American weather model, matched to 10 days of readings at seven mountain stations. Visibility is a separate forecast, so the two can disagree."),
    t("<b>Sun and moon:</b> the circle is 24 hours, and the arc above the horizon is daylight. A body’s place shows how much of its time in the sky has passed, not its height. Moon times are for a flat horizon, good to a few minutes. The large moon is drawn from NASA’s {kit}, with north up.", { kit: link("https://svs.gsfc.nasa.gov/4720", "CGI Moon Kit") }),
    streams && t("<b>Cameras:</b> the resort’s own live streams, played by YouTube. This page keeps no pictures."),
    space && t("<b>Satellite:</b> the picture is from Sentinel-2, 10 m for each dot, found through {search}, and brightened to suit snow. It contains modified Copernicus Sentinel data.", { search: link("https://element84.com/earth-search/", "Earth Search") }),
    t("<b>This is not avalanche or safety advice.</b> Check with the resort for open lifts and runs."),
  ].filter(Boolean).map((words) => `<p>${words}</p>`).join("\n    ");
}
