import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import DepartmentMap from './DepartmentMap.jsx';
import { exportComparison } from './exportComparison.js';
import './style.css';

const count = new Intl.NumberFormat('fr-FR');
const months = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
const signedMonths = new Intl.NumberFormat('fr-FR', {
  signDisplay: 'exceptZero', maximumFractionDigits: 1,
});
const signedPercent = new Intl.NumberFormat('fr-FR', {
  style: 'percent', signDisplay: 'exceptZero', maximumFractionDigits: 1,
});
const longDate = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'UTC' });
const nameOrder = new Intl.Collator('fr-FR');

function difference(current, previous) {
  return current === null || previous === null ? null : current - previous;
}

function Icon({ name }) {
  const paths = {
    calendar: 'M6 2v3m8-3v3M3 8h14M3 4h14v13H3z',
    clock: 'M10 3a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm0 3v4l3 2',
    list: 'M7 5h10M7 10h10M7 15h10M3 5h1M3 10h1M3 15h1',
    flag: 'M4 17V3m0 1c4-3 7 3 12 0v8c-5 3-8-3-12 0',
    compare: 'M3 5h10M3 10h14M3 15h7',
    download: 'M10 3v10m-3-3 3 3 3-3M4 13v4h12v-4',
    chevron: 'm6 8 4 4 4-4',
    arrow: 'M6 14 14 6M7 6h7v7',
  };

  return (
    <svg className="icon" viewBox="0 0 20 20" fill="none" stroke="currentColor"
      strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}

function Header({ year, comparing }) {
  return (
    <header className="topbar">
      <div className="shell topbar-inner">
        <div className="brand">
          <img src="/logo.svg" alt="" width="32" height="32" />
          <span>Logement social</span>
        </div>
        {year && <span className="period"><Icon name="calendar" /> {comparing ? 'Comparaison 2024 / 2025' : `Millésime ${year}`}</span>}
      </div>
    </header>
  );
}

function Metric({ label, value, unit, icon, accent }) {
  return (
    <div className={accent ? 'metric metric-accent' : 'metric'}>
      <dt>{label} <Icon name={icon} /></dt>
      <dd className={value === null ? 'unavailable' : undefined}>
        {value ?? 'Non disponible'}{value !== null && unit && <span className="unit">{unit}</span>}
      </dd>
    </div>
  );
}

function TerritoryTable({ departments, selected, onSelect, comparing }) {
  const delayKey = comparing ? 'delayChange' : 'meanMonths';
  const pendingKey = comparing ? 'pendingChange' : 'pending';
  const delayFormat = comparing ? signedMonths : months;
  const pendingFormat = comparing ? signedMonths : count;
  const ranked = departments.toSorted((a, b) => (
    (b[delayKey] ?? -Infinity) - (a[delayKey] ?? -Infinity) || nameOrder.compare(a.name, b.name)
  ));

  return (
    <section className={comparing ? 'panel territories territories-compare' : 'panel territories'} aria-labelledby="territories-title">
      <div className="panel-heading">
        <h2 id="territories-title">{selected.region}</h2>
        <span className="total-count" aria-label={`${departments.length} départements`}>{departments.length}</span>
      </div>
      <table aria-labelledby="territories-title">
        <thead>
          <tr>
            <th scope="col">Département</th>
            <th scope="col">{comparing ? 'Écart demandes' : 'En attente'}</th>
            <th scope="col" aria-sort="descending">{comparing ? 'Écart délai' : 'Délai'} <span className="sort-arrow"><Icon name="chevron" /></span></th>
          </tr>
        </thead>
        <tbody>
          {ranked.map((department) => {
            const active = selected.code === department.code;
            const pending = department[pendingKey];
            const delay = department[delayKey];
            return (
              <tr key={department.code} className={active ? 'is-selected' : undefined}>
                <th scope="row">
                  <button type="button" aria-pressed={active} onClick={() => onSelect(department.code)}>
                    <span className="department-code">{department.code}</span>
                    <span>{department.name}</span>
                  </button>
                </th>
                <td className={pending === null ? 'unavailable' : undefined}>
                  {pending === null ? 'Non disponible' : pendingFormat.format(pending)}
                </td>
                <td className={delay === null ? 'unavailable' : undefined}>
                  {delay === null
                    ? 'Non disponible'
                    : <>{delayFormat.format(delay)} <span className="cell-unit">mois</span></>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

function Comparison({ selected, national, maximum, comparing }) {
  const ticks = Array.from({ length: 5 }, (_, i) => i * maximum / 4);
  const delta = comparing ? selected.delayChange : difference(selected.meanMonths, national.meanMonths);
  const rows = comparing
    ? [
      { label: '2024', value: selected.previousDelay },
      { label: '2025', value: selected.meanMonths, accent: true },
    ]
    : [
      { label: selected.name, value: selected.meanMonths, accent: true },
      { label: national.scope, value: national.meanMonths },
    ];

  return (
    <section className="panel comparison" aria-labelledby="comparison-title">
      <div className="panel-heading">
        <h2 id="comparison-title">{comparing ? 'Délais d’attribution par année' : 'Comparaison nationale'}</h2>
        <span className="axis-unit">En mois</span>
      </div>
      <div className="chart">
        <div className="chart-plot">
          <div className="chart-grid" aria-hidden="true">
            {ticks.map((tick) => <span key={tick} />)}
          </div>
          {rows.map(({ label, value, accent }) => (
            <div key={label} className={accent ? 'chart-row local-row' : 'chart-row national-row'}>
              <div className="chart-label">
                <span>{label}</span>
                {value === null
                  ? <span className="unavailable">Non disponible</span>
                  : <strong>{months.format(value)}</strong>}
              </div>
              {value !== null && (
                <div className="bar-track" aria-hidden="true">
                  <span className="bar" style={{ width: `${value / maximum * 100}%` }} />
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="chart-axis" aria-hidden="true">
          {ticks.map((tick) => (
            <span key={tick} style={{ left: `${tick / maximum * 100}%` }}>{count.format(tick)}</span>
          ))}
        </div>
      </div>
      <div className="delta">
        <span>{comparing ? 'Écart de délai · 2025 moins 2024' : 'Écart avec la moyenne nationale'}</span>
        {delta === null
          ? <span className="unavailable">{comparing ? 'Non disponible' : 'Non calculable'}</span>
          : <strong>{signedMonths.format(delta)} <span>mois</span></strong>}
      </div>
    </section>
  );
}

function Sources({ data }) {
  return (
    <footer className="shell footer">
      <div className="source-list">
        <span>Sources</span>
        <a href={data.portal.url}>Portail officiel du SNE <Icon name="arrow" /></a>
        <a href={data.catalog.url}>data.gouv.fr <Icon name="arrow" /></a>
        <a href={data.geography.boundariesUrl}>Contours Sandre et IGN <Icon name="arrow" /></a>
      </div>
      <span className="credit">Jan Jawish</span>
    </footer>
  );
}

function Dashboard({ data }) {
  const [selection, setSelection] = useState(() => {
    const params = new URLSearchParams(location.search);
    return {
      year: Number(params.get('annee')),
      code: params.get('departement'),
      comparing: params.get('mode') === 'comparaison',
      mapIndicator: params.get('carte') === 'demandes' ? 'demandes' : 'delai',
    };
  });
  const editions = [data, ...(data.archives ?? [])];
  const edition = editions.find(({ year }) => year === selection.year) ?? data;
  const baseline = editions.find(({ year }) => year === 2024);
  const recent = editions.find(({ year }) => year === 2025);
  const canCompare = Boolean(baseline && recent);
  const comparing = canCompare && selection.comparing;
  const { national, snapshotDate, portal, year } = edition;
  let departments = edition.departments;
  if (comparing) {
    const baselineByCode = new Map(baseline.departments.map((department) => [department.code, department]));
    departments = recent.departments.map((department) => {
      const previous = baselineByCode.get(department.code);
      const previousPending = previous?.pending ?? null;
      const previousDelay = previous?.meanMonths ?? null;
      const pendingChange = difference(department.pending, previousPending);
      return {
        ...department,
        previousPending,
        previousDelay,
        pendingChange,
        pendingRate: pendingChange !== null && previousPending > 0 ? pendingChange / previousPending : null,
        delayChange: difference(department.meanMonths, previousDelay),
      };
    });
  }

  const selected = departments.find(({ code }) => code === selection.code)
    ?? departments.find(({ code }) => code === '13')
    ?? departments[0];
  const percentChange = comparing && selected.pendingRate !== null
    ? signedPercent.format(selected.pendingRate)
    : 'Non disponible';
  const regions = Map.groupBy(departments, ({ region }) => region);
  const regionNames = Array.from(regions.keys()).sort(nameOrder.compare);
  const delays = editions.flatMap(({ departments, national }) => [
    national.meanMonths,
    ...departments.map(({ meanMonths }) => meanMonths ?? 0),
  ]);
  const maximum = Math.ceil(Math.max(10, ...delays) / 10) * 10;

  function updateSelection(nextYear, nextCode, nextComparing = comparing, mapIndicator = selection.mapIndicator) {
    setSelection({ year: nextYear, code: nextCode, comparing: nextComparing, mapIndicator });
    const url = new URL(location.href);
    url.searchParams.set('annee', nextYear);
    url.searchParams.set('departement', nextCode);
    if (nextComparing) url.searchParams.set('mode', 'comparaison');
    else url.searchParams.delete('mode');
    if (nextComparing && mapIndicator === 'demandes') url.searchParams.set('carte', 'demandes');
    else url.searchParams.delete('carte');
    history.replaceState(null, '', url);
  }

  function selectDepartment(nextCode) {
    updateSelection(year, nextCode);
  }

  return (
    <>
      <Header year={year} comparing={comparing} />
      <main className="shell dashboard">
        <div className="page-heading">
          <h1>Délais d’attribution</h1>
          <span className="coverage"><span className="status-dot" aria-hidden="true" /> France · {count.format(departments.length)} départements</span>
        </div>

        <div className="toolbar">
          <div className={comparing ? 'toolbar-controls toolbar-controls-compare' : 'toolbar-controls'}>
            <div className="territory-field">
              <label htmlFor="department">Département</label>
              <div className="select-shell">
                <select id="department" value={selected.code} onChange={(event) => selectDepartment(event.target.value)}>
                  {regionNames.map((region) => (
                    <optgroup key={region} label={region}>
                      {regions.get(region).map(({ code: optionCode, name }) => (
                        <option key={optionCode} value={optionCode}>{optionCode} · {name}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <Icon name="chevron" />
              </div>
            </div>
            {!comparing && (
              <div className="territory-field year-field">
                <label htmlFor="year">Année</label>
                <div className="select-shell">
                  <select id="year" value={year} onChange={(event) => updateSelection(Number(event.target.value), selected.code)}>
                    {editions.map(({ year: optionYear }) => <option key={optionYear} value={optionYear}>{optionYear}</option>)}
                  </select>
                  <Icon name="chevron" />
                </div>
              </div>
            )}
          </div>
          <div className="toolbar-actions">
            {comparing
              ? <p>Stocks au 31 décembre de chaque année</p>
              : <p>Demandes au <time dateTime={snapshotDate}>{longDate.format(new Date(snapshotDate))}</time></p>}
            {canCompare && (
              <div className="toolbar-buttons">
                <button
                  type="button"
                  className="toolbar-button compare-toggle"
                  aria-pressed={comparing}
                  onClick={() => updateSelection(year, selected.code, !comparing)}
                >
                  <Icon name="compare" />
                  Comparer 2024 et 2025
                </button>
                {comparing && (
                  <button type="button" className="toolbar-button" onClick={() => exportComparison(departments)}>
                    <Icon name="download" />
                    Exporter en CSV
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <section aria-label={`Indicateurs ${comparing ? '2024 et 2025' : year} pour ${selected.name}`} aria-live="polite">
          {comparing ? (
            <dl className="metrics">
              <Metric label="Demandes en attente · 2024" value={selected.previousPending === null ? null : count.format(selected.previousPending)} icon="list" />
              <Metric label="Demandes en attente · 2025" value={selected.pending === null ? null : count.format(selected.pending)} icon="list" />
              <Metric label="Évolution des demandes" value={selected.pendingChange === null ? null : signedMonths.format(selected.pendingChange)} unit={percentChange} icon="compare" accent />
            </dl>
          ) : (
            <dl className="metrics">
              <Metric label="Délai moyen d’attribution" value={selected.meanMonths === null ? null : months.format(selected.meanMonths)} unit="mois" icon="clock" accent />
              <Metric label="Demandes en attente" value={selected.pending === null ? null : count.format(selected.pending)} icon="list" />
              <Metric label="Moyenne nationale" value={months.format(national.meanMonths)} unit="mois" icon="flag" />
            </dl>
          )}
        </section>

        <div className="analysis-grid">
          <DepartmentMap
            departments={departments}
            selected={selected}
            onSelect={selectDepartment}
            comparing={comparing}
            indicator={selection.mapIndicator}
            onIndicatorChange={(indicator) => updateSelection(year, selected.code, comparing, indicator)}
          />
          <div className="analysis-details">
            <Comparison selected={selected} national={national} maximum={maximum} comparing={comparing} />
            <TerritoryTable departments={regions.get(selected.region)} selected={selected} onSelect={selectDepartment} comparing={comparing} />
          </div>
        </div>
        <div className="reading-note">
          <p>Moyennes publiques observées, sans valeur de prédiction individuelle.</p>
          {comparing
            ? <p>Extractions SNE des <time dateTime={baseline.portal.extractedAt}>{longDate.format(new Date(baseline.portal.extractedAt))}</time> et <time dateTime={recent.portal.extractedAt}>{longDate.format(new Date(recent.portal.extractedAt))}</time></p>
            : <p>Extraction SNE du <time dateTime={portal.extractedAt}>{longDate.format(new Date(portal.extractedAt))}</time></p>}
        </div>
      </main>
      <Sources data={data} />
    </>
  );
}

function App() {
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${import.meta.env.BASE_URL}data/sne.json`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then(setData)
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });

    return () => controller.abort();
  }, [attempt]);

  if (data) return <Dashboard data={data} />;

  return (
    <>
      <Header />
      <main className="shell state">
        <h1>Délais d’attribution</h1>
        {failed ? (
          <div role="alert">
            <p>Les données sont temporairement indisponibles.</p>
            <button type="button" onClick={() => { setFailed(false); setAttempt(attempt + 1); }}>Réessayer</button>
          </div>
        ) : <p role="status">Chargement des données…</p>}
      </main>
    </>
  );
}

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);
