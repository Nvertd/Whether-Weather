// "How these numbers are made", at the end of the page. Only what holds for the resort is there.
import { metres } from "./units-1275b4359a.js";
import { measuredBy } from "./api-dfaa6cbcac.js";

export function about(resort) {
  const { station: s, history, streams, space } = resort, where = s && `${s.name} (${metres(s.m)})`, end = history && metres(history.endsAt);
  return [
    `<b>Forecast:</b> <a href="https://open-meteo.com/">Open-Meteo.com</a> (CC BY 4.0), with the finest weather model it has for each hour. Cloud, wind, visibility and total precipitation are one value for an area about 5 km wide, so exposed ridges can be snowier and windier than shown. After about four days the models are coarser.`,
    s ? `<b>Measured:</b> before now, rain, snow and wind speed are readings from the ${measuredBy(resort)}’s station in ${where}. What it doesn’t measure, such as fog, gusts and visibility, is the past forecast.`
      : "<b>Before now:</b> the past forecast, because no station that measures the weather near this resort is connected. Rain, snow and temperature show “Unavailable for now”.",
    ...(history ? [
      `<b>Temperature now and before:</b> the ${s.word} reading, adjusted for the height with the forecast. The higher up, the less the reading counts: from ${end} up it is mostly the forecast, because cold air in the valley often doesn’t reach that high.`,
      `<b>Temperature ahead:</b> the forecast, corrected by its usual error in the ${s.word} in past winters. The correction shrinks with the height and ends at ${end}. The latest reading counts too, less and less over 36 hours.`,
    ] : [`<b>Temperature:</b> the forecast for each altitude, not corrected yet.${s ? " Past hours in the table show the station’s own reading." : ""}`]),
    `<b>Min and Max:</b> 8 in 10 of the 51 runs of the European ensemble (ECMWF) fall in this range. It is laid around the page’s own forecast and is equally wide at every altitude.`,
    `<b>Rain or snow:</b> worked out from temperature and humidity at each altitude, because snow can fall a little above freezing in dry air. Colder snow is counted as fluffier.`,
    `<b>Snow on the ground:</b> an estimate, also for past days. It adds up the season’s snowfall at each altitude and lets it settle and melt. It leaves out grooming, snowmaking, drifting and skiers.`,
    `<b>Fog:</b> an estimate from the cloud and humidity in a Japanese and an American weather model, matched to 10 days of readings at seven mountain stations. Visibility is a separate forecast, so the two can disagree.`,
    `<b>Sun and moon:</b> the circle is 24 hours, and the arc above the horizon is daylight. A body’s place shows how much of its time in the sky has passed, not its height. Moon times are for a flat horizon, good to a few minutes. The large moon is drawn from NASA’s <a href="https://svs.gsfc.nasa.gov/4720">CGI Moon Kit</a>, with north up.`,
    ...(streams || space ? [`<b>${[streams && "Cameras", space && "satellite"].filter(Boolean).join(" and ").replace("sat", streams ? "sat" : "Sat")}:</b>${streams ? " the resort’s own live streams, played by YouTube. This page keeps no pictures." : ""}${space ? " The satellite picture is from Sentinel-2, 10 m for each dot, found through <a href=\"https://element84.com/earth-search/\">Earth Search</a>, and brightened to suit snow. It contains modified Copernicus Sentinel data." : ""}`] : []),
    "<b>This is not avalanche or safety advice.</b> Check with the resort for open lifts and runs.",
  ].map((words) => `<p>${words}</p>`).join("\n    ");
}
