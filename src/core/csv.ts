export function toCsv(rows: readonly (readonly string[])[]) {
  return rows.map((row) => row.map((field) => {
    // Neutralize spreadsheet formulas while preserving the original field text.
    const text = /^[\t\r\n]|^\s*[=+\-@＝＋－＠]/u.test(field) ? `'${field}` : field;
    return `"${text.replaceAll('"', '""')}"`;
  }).join(',')).join('\r\n');
}

export function downloadCsv(name: string, rows: readonly (readonly string[])[]) {
  const blob = new Blob(['\uFEFF', toCsv(rows)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
