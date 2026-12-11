import { readFile, writeFile } from 'node:fs/promises';
import { geoArea, geoConicConformal, geoMercator, geoPath } from 'd3-geo';

const input = process.argv[2];
if (!input) throw new Error('Indiquer le chemin du GeoJSON simplifié du Sandre.');

const [geojsonText, territories] = await Promise.all([
  readFile(input, 'utf8'),
  readFile(new URL('../data/territoires.csv', import.meta.url), 'utf8'),
]);

const features = new Map(JSON.parse(geojsonText).features.map((feature) => [feature.properties.CdDepartement, feature]));
const continental = [];
const francilien = [];
const overseas = [];

for (const line of territories.trim().split(/\r?\n/).slice(1)) {
  const [code, , region] = line.split(';');
  const feature = features.get(code);
  if (!feature) throw new Error(`Contour absent pour le département ${code}.`);

  // D3 attend les anneaux extérieurs dans le sens horaire.
  if (geoArea(feature) > 2 * Math.PI) {
    const { type, coordinates } = feature.geometry;
    const polygons = type === 'Polygon' ? [coordinates] : coordinates;
    for (const polygon of polygons) {
      for (const ring of polygon) ring.reverse();
    }
  }

  if (code.length === 3) overseas.push(feature);
  else continental.push(feature);
  if (region === 'Île-de-France') francilien.push(feature);
}

function project(features, projection, width, height, margin) {
  projection.fitExtent([[margin, margin], [width - margin, height - margin]], {
    type: 'FeatureCollection',
    features,
  });

  const draw = geoPath(projection).digits(1);
  const shapes = features.map((feature) => {
    const code = feature.properties.CdDepartement;
    const path = draw(feature);
    const centroid = draw.centroid(feature).map((value) => Number(value.toFixed(1)));
    if (!path || centroid.some((value) => !Number.isFinite(value))) throw new Error(`Contour invalide : ${code}.`);
    return { code, path, centroid };
  });

  return { viewBox: `0 0 ${width} ${height}`, shapes };
}

const metro = project(continental, geoConicConformal().parallels([44, 49]).rotate([-3, 0]), 480, 440, 9);
const paris = project(francilien, geoConicConformal().parallels([44, 49]).rotate([-3, 0]), 128, 100, 4);
const islands = overseas.map((feature) => project([feature], geoMercator(), 54, 42, 3));
await writeFile(new URL('../src/department-paths.json', import.meta.url), JSON.stringify({ metro, paris, islands }) + '\n');