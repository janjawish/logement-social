import { mkdir, readFile, writeFile } from 'node:fs/promises';

const [territoryFile, sourceFile] = await Promise.all([
  readFile(new URL('../data/territoires.csv', import.meta.url), 'utf8'),
  readFile(new URL('../data/sources.json', import.meta.url), 'utf8'),
]);

function readRows(file, expectedHeader) {
  const [header, ...lines] = file.trim().split(/\r?\n/);
  if (header !== expectedHeader) throw new Error(`En-tête CSV attendu : ${expectedHeader}`);

  return lines.map((line, index) => {
    const cells = line.split(';');
    if (cells.length !== expectedHeader.split(';').length) {
      throw new Error(`Nombre de champs invalide à la ligne ${index + 2} : ${line}`);
    }

    return cells;
  });
}

function parseNumber(value, pattern, code) {
  if (value === '') return null;

  const number = Number(value);
  if (!pattern.test(value) || !Number.isFinite(number)) {
    throw new Error(`Valeur invalide pour le département ${code} : ${value}`);
  }
  return number;
}

const { catalog, geography, portal, editions } = JSON.parse(sourceFile);
if (!Array.isArray(editions) || !editions.length || new Set(editions.map(({ year }) => year)).size !== editions.length) {
  throw new Error('Millésimes SNE absents ou dupliqués.');
}

const territories = new Map();
for (const [code, name, region] of readRows(territoryFile, 'code;departement;region')) {
  if (!/^(?:\d{2}|2[AB]|97[1-46])$/.test(code) || territories.has(code) || !name.trim() || !region.trim()) {
    throw new Error(`Département invalide ou dupliqué : ${code}`);
  }
  territories.set(code, { code, name, region });
}

if (!territories.size) throw new Error('Référentiel départemental vide.');

async function buildEdition({ year, snapshotDate, national, portal: editionPortal }) {
  if (!Number.isInteger(year) || snapshotDate !== `${year}-12-31` || !Number.isFinite(national?.meanMonths) || national.meanMonths < 0) {
    throw new Error(`Millésime, date du stock ou délai national invalide : ${year}.`);
  }

  const indicatorFile = await readFile(new URL(`../data/indicateurs-${year}.csv`, import.meta.url), 'utf8');
  const indicators = new Map();
  const header = 'code;rapport_regional_sne;demandes_en_attente;attributions;delai_moyen_mois';

  for (const [code, reportRegion, pendingText, attributedText, meanText] of readRows(indicatorFile, header)) {
    if (!territories.has(code) || indicators.has(code) || !reportRegion.trim()) {
      throw new Error(`Indicateurs sans département, sans source ou dupliqués : ${year}, ${code}.`);
    }

    const pending = parseNumber(pendingText, /^\d+$/, code);
    const attributed = parseNumber(attributedText, /^\d+$/, code);
    const meanMonths = parseNumber(meanText, /^\d+(?:\.\d+)?$/, code);

    if ((pending !== null && !Number.isSafeInteger(pending))
      || (attributed !== null && !Number.isSafeInteger(attributed))
      || (attributed === 0 && meanMonths !== null)) {
      throw new Error(`Effectifs ou délai incohérents pour le département ${code} en ${year}.`);
    }

    indicators.set(code, { reportRegion, pending, attributed, meanMonths });
  }

  const departments = Array.from(territories.values(), (territory) => ({
    ...territory,
    ...(indicators.get(territory.code) ?? { reportRegion: null, pending: null, attributed: null, meanMonths: null }),
  }));

  const complete = departments.filter(({ pending, meanMonths }) => pending !== null && meanMonths !== null).length;
  console.log(`SNE ${year} : ${complete}/${departments.length} départements avec les deux indicateurs.`);
  return { year, snapshotDate, portal: { ...portal, ...editionPortal }, national, departments };
}

const ordered = editions.toSorted((a, b) => b.year - a.year);
const [latest, ...archives] = await Promise.all(ordered.map(buildEdition));
const dataset = { ...latest, catalog, geography, archives };
const directory = new URL('../public/data/', import.meta.url);
await mkdir(directory, { recursive: true });
await writeFile(new URL('sne.json', directory), JSON.stringify(dataset) + '\n');