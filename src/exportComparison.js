const csvNumber = new Intl.NumberFormat('fr-FR', { useGrouping: false, maximumFractionDigits: 1 });

function csvCell(value) {
  const text = value === null ? 'Non disponible' : typeof value === 'number' ? csvNumber.format(value) : value;
  return /[;"\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function exportComparison(departments) {
  const header = [
    'Code département',
    'Département',
    'Région',
    'Délai moyen 2024 (mois)',
    'Délai moyen 2025 (mois)',
    'Écart de délai (mois)',
    'Demandes en attente 2024',
    'Demandes en attente 2025',
    'Écart de demandes',
    'Évolution des demandes (%)',
  ];
  const rows = departments.map((department) => [
    department.code,
    department.name,
    department.region,
    department.previousDelay,
    department.meanMonths,
    department.delayChange,
    department.previousPending,
    department.pending,
    department.pendingChange,
    department.pendingRate === null ? null : department.pendingRate * 100,
  ]);
  const csv = [header, ...rows].map((row) => row.map(csvCell).join(';')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv, '\r\n'], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'comparaison-logement-social-2024-2025.csv';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
