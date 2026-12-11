import { mkdir, readFile, writeFile } from 'node:fs/promises';

const [csv, sourceFile] = await Promise.all([
  readFile(new URL('../data/departements.csv', import.meta.url), 'utf8'),
  readFile(new URL('../data/sources.json', import.meta.url), 'utf8'),
]);

const metadata = JSON.parse(sourceFile);
const [header, ...lines] = csv.trim().split(/\r?\n/);
const expectedHeader = 'code;departement;demandes_en_attente;attributions;delai_moyen_mois';

if (header !== expectedHeader || !lines.length) {
  throw new Error('Données départementales absentes ou en-tête CSV invalide.');
}

const codes = new Set();
const departments = lines.map((line, index) => {
  const columns = line.split(';');
  const [code, name, pending, attributed, mean] = columns;
  const validCode = /^(?:\d{2}|2[AB]|97[1-6])$/.test(code);
  const validCounts = [pending, attributed].every((value) => /^\d+$/.test(value) && Number.isSafeInteger(Number(value)));
  const validMean = /^\d+(?:\.\d+)?$/.test(mean) && Number.isFinite(Number(mean));

  if (columns.length !== 5 || !validCode || codes.has(code) || !name.trim() || !validCounts || !validMean || Number(attributed) === 0) {
    throw new Error(`Données invalides à la ligne ${index + 2} du CSV.`);
  }

  codes.add(code);
  return { code, name, pending: Number(pending), attributed: Number(attributed), meanMonths: Number(mean) };
});

const { national, year, snapshotDate } = metadata;
if (!Number.isInteger(year) || snapshotDate !== `${year}-12-31` || !Number.isInteger(national?.meanDays) || national.meanDays <= 0) {
  throw new Error('Millésime, date du stock ou délai national invalide.');
}

// Moyenne de la durée du mois dans le calendrier grégorien.
const daysPerMonth = 365.2425 / 12;
const dataset = {
  ...metadata,
  national: { ...national, meanMonths: national.meanDays / daysPerMonth },
  departments,
};

const directory = new URL('../public/data/', import.meta.url);
await mkdir(directory, { recursive: true });
await writeFile(new URL('sne.json', directory), JSON.stringify(dataset) + '\n');
console.log(`SNE ${year} : ${departments.length} départements, JSON statique généré.`);