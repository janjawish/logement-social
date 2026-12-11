import { useState } from 'react';
import contours from './department-paths.json';
import './map.css';

const bands = [
  { below: 10, label: 'Moins de 10', color: 'var(--map-1)' },
  { below: 20, label: '10 à < 20', color: 'var(--map-2)' },
  { below: 30, label: '20 à < 30', color: 'var(--map-3)' },
  { below: 40, label: '30 à < 40', color: 'var(--map-4)' },
  { below: Infinity, label: '40 et plus', color: 'var(--map-5)' },
];
const changeBands = [
  { below: -1, label: '−2 ou moins', color: 'var(--map-change-down-2)' },
  { below: 0, label: '−1', color: 'var(--map-change-down-1)' },
  { below: 1, label: '0', color: 'var(--map-change-flat)' },
  { below: 2, label: '+1', color: 'var(--map-change-up-1)' },
  { below: Infinity, label: '+2 ou plus', color: 'var(--map-change-up-2)' },
];
const missing = { label: 'Non disponible', color: 'var(--map-missing)' };
const formatMonths = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
const formatChange = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1, signDisplay: 'exceptZero' });
const directions = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };

function delayValue(department, comparing) {
  return comparing ? department.delayChange : department.meanMonths;
}

function bandFor(department, comparing) {
  const value = delayValue(department, comparing);
  return value === null ? missing : (comparing ? changeBands : bands).find(({ below }) => value < below);
}

function delayLabel(department, comparing) {
  const value = delayValue(department, comparing);
  const formatter = comparing ? formatChange : formatMonths;
  return value === null ? missing.label : `${formatter.format(value)} mois`;
}

function accessibleLabel(department, comparing) {
  return `${department.name}, ${department.code}, ${delayLabel(department, comparing)}`;
}

function nearestShape(shapes, origin, [dx, dy]) {
  const [x, y] = origin.centroid;
  let nearest;
  let best = Infinity;

  for (const candidate of shapes) {
    const horizontal = candidate.centroid[0] - x;
    const vertical = candidate.centroid[1] - y;
    const forward = horizontal * dx + vertical * dy;
    if (forward <= 0) continue;

    const sideways = horizontal * dy - vertical * dx;
    const score = Math.hypot(forward, sideways) + 2 * Math.abs(sideways);
    if (score < best) {
      nearest = candidate;
      best = score;
    }
  }

  return nearest;
}

function MapDrawing({ drawing, label, departments, selectedCode, comparing, preview, onPreview, onSelect }) {
  const [focusedCode, setFocusedCode] = useState(null);
  const shapes = drawing.shapes.filter(({ code }) => departments.has(code));
  const selected = shapes.find(({ code }) => code === selectedCode);
  const activeCode = focusedCode ?? selected?.code ?? shapes[0]?.code;
  const highlighted = shapes.find(({ code }) => code === preview);

  function handleKey(event, shape) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect(shape.code);
    } else if (Object.hasOwn(directions, event.key)) {
      event.preventDefault();
      const neighbor = nearestShape(shapes, shape, directions[event.key]);
      if (neighbor) {
        event.currentTarget.ownerSVGElement.querySelector(`[data-department="${neighbor.code}"]`)?.focus();
      }
    }
  }

  return (
    <svg
      className="map-svg"
      viewBox={drawing.viewBox}
      role="group"
      aria-label={label}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setFocusedCode(null);
          onPreview(null);
        }
      }}
    >
      {shapes.map((shape) => {
        const { code, path } = shape;
        const department = departments.get(code);
        return (
          <g
            key={code}
            data-department={code}
            role="button"
            tabIndex={activeCode === code ? 0 : -1}
            aria-label={accessibleLabel(department, comparing)}
            aria-pressed={selectedCode === code}
            onClick={() => onSelect(code)}
            onKeyDown={(event) => handleKey(event, shape)}
            onPointerEnter={(event) => {
              if (event.pointerType !== 'touch') onPreview(code);
            }}
            onPointerLeave={() => onPreview(null)}
            onFocus={() => {
              setFocusedCode(code);
              onPreview(code);
            }}
          >
            <path d={path} fill={bandFor(department, comparing).color} fillRule="evenodd" />
          </g>
        );
      })}
      {highlighted && (
        <path
          className="map-outline map-outline-preview"
          strokeWidth={highlighted.code === selectedCode ? 3.5 : 1.5}
          d={highlighted.path}
          aria-hidden="true"
        />
      )}
      {selected && (
        <path className="map-outline map-outline-selected" d={selected.path} aria-hidden="true" />
      )}
    </svg>
  );
}

export default function DepartmentMap({ departments, selected, onSelect, comparing }) {
  const [previewCode, setPreviewCode] = useState(null);
  const byCode = new Map(departments.map((department) => [department.code, department]));
  const preview = byCode.get(previewCode) ?? selected;
  const drawingProps = { departments: byCode, selectedCode: selected.code, comparing, preview: previewCode, onPreview: setPreviewCode, onSelect };

  return (
    <section className="panel department-map" aria-labelledby="map-title">
      <div className="panel-heading">
        <h2 id="map-title">{comparing ? 'Carte des écarts de délai' : 'Carte des délais'}</h2>
        <span className="axis-unit">{comparing ? '2025 moins 2024 · en mois' : 'En mois'}</span>
      </div>

      <div className="map-readout">
        <span className="department-code">{preview.code}</span>
        <span className="map-readout-name">{preview.name}</span>
        <strong className={delayValue(preview, comparing) === null ? 'unavailable' : undefined}>{delayLabel(preview, comparing)}</strong>
      </div>

      <ul className="map-legend" aria-label={comparing ? 'Légende des écarts en mois' : 'Légende des délais moyens en mois'}>
        {[...(comparing ? changeBands : bands), missing].map(({ color, label }) => (
          <li key={label}><span style={{ backgroundColor: color }} aria-hidden="true" />{label}</li>
        ))}
      </ul>

      <div className="map-diagram">
        <div className="map-main">
          <MapDrawing drawing={contours.metro} label="Départements de France métropolitaine" {...drawingProps} />
        </div>
        <div className="map-inset">
          <div className="map-inset-title">Île-de-France</div>
          <MapDrawing drawing={contours.paris} label="Agrandissement de l’Île-de-France" {...drawingProps} />
        </div>
      </div>

      <div className="map-islands" role="group" aria-label="Départements d’outre-mer">
        {contours.islands.map(({ viewBox, shapes: [{ code, path }] }) => {
          const department = byCode.get(code);
          if (!department) return null;
          return (
            <button
              type="button"
              key={code}
              data-department={code}
              aria-pressed={selected.code === code}
              aria-label={accessibleLabel(department, comparing)}
              onClick={() => onSelect(code)}
              onPointerEnter={(event) => {
                if (event.pointerType !== 'touch') setPreviewCode(code);
              }}
              onPointerLeave={() => setPreviewCode(null)}
              onFocus={() => setPreviewCode(code)}
              onBlur={() => setPreviewCode(null)}
            >
              <svg viewBox={viewBox} aria-hidden="true">
                <path d={path} fill={bandFor(department, comparing).color} fillRule="evenodd" />
              </svg>
              <span>{department.name}</span>
            </button>
          );
        })}
      </div>

    </section>
  );
}
