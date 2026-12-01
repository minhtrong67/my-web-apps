import Papa from 'papaparse';
import { formatDate, formatTime } from './format';
import { renderPieDataUrl, toPieSlices } from './pieChart';
import { buildImageReport } from './imageReport';

// Period report (Statistics page): a PNG image summary or a CSV of the period's transactions.
// Every user-facing string goes through the `t` function passed in by the caller, so reports follow the app language.

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const typeLabel = (type, t) => (type === 'income' ? t('export.type.income') : type === 'expense' ? t('export.type.expense') : t('export.type.transfer'));

// Category totals for one type -> [{ name, color, count, total, pct }] sorted desc
function categoryBreakdown(txs, type, getCategory, t) {
  const map = {};
  txs.filter((x) => x.type === type).forEach((x) => {
    map[x.categoryId] ||= { total: 0, count: 0 };
    map[x.categoryId].total += x.amount;
    map[x.categoryId].count += 1;
  });
  const sum = Object.values(map).reduce((s, v) => s + v.total, 0);
  return Object.entries(map)
    .map(([id, v]) => {
      const cat = getCategory(id);
      return { name: cat?.name || t('common.other'), color: cat?.color || '#94A3B8', count: v.count, total: v.total, pct: sum ? Math.round((v.total / sum) * 100) : 0 };
    })
    .sort((a, b) => b.total - a.total);
}

export async function exportRangeReport({ title, start, end, transactions, getCategory, getWallet, format = 'image', t }) {
  const rangeTx = transactions.filter((x) => x.type !== 'transfer' && x.date >= start && x.date <= end);
  const income = rangeTx.filter((x) => x.type === 'income').reduce((s, x) => s + x.amount, 0);
  const expense = rangeTx.filter((x) => x.type === 'expense').reduce((s, x) => s + x.amount, 0);
  const expenseRows = categoryBreakdown(rangeTx, 'expense', getCategory, t);
  const incomeRows = categoryBreakdown(rangeTx, 'income', getCategory, t);
  const expenseSlices = toPieSlices(expenseRows.map((x) => ({ name: x.name, value: x.total, color: x.color })), t('common.other'));
  const incomeSlices = toPieSlices(incomeRows.map((x) => ({ name: x.name, value: x.total, color: x.color })), t('common.other'));
  // Income vs expense share (image report): two slices, zero values dropped.
  const compareSlices = toPieSlices(
    [
      { name: t('export.type.income'), value: income, color: '#15803D' },
      { name: t('export.type.expense'), value: expense, color: '#DC2626' },
    ].filter((x) => x.value > 0),
    t('common.other'),
  );
  const ctx = {
    title,
    subtitle: t('export.subtitle', { from: formatDate(start), to: formatDate(end), date: formatDate(new Date()) }),
    income,
    expense,
    count: rangeTx.length,
    expenseRows,
    incomeRows,
    expenseSlices,
    incomeSlices,
    expensePie: expenseSlices.length ? renderPieDataUrl(expenseSlices) : null,
    incomePie: incomeSlices.length ? renderPieDataUrl(incomeSlices) : null,
    compareSlices,
    comparePie: compareSlices.length ? renderPieDataUrl(compareSlices) : null,
    rangeTx,
    getCategory,
    getWallet,
    t,
  };
  const fname = `expenser-report-${formatDate(start).replaceAll('/', '-')}_${formatDate(end).replaceAll('/', '-')}`;

  if (format === 'csv') {
    const rows = rangeTx
      .slice()
      .sort((x, y) => y.date - x.date)
      .map((x) => ({
        [t('export.col.date')]: formatDate(x.date),
        [t('export.col.time')]: formatTime(x.date),
        [t('export.col.type')]: typeLabel(x.type, t),
        [t('export.col.category')]: getCategory(x.categoryId)?.name || '',
        [t('export.col.wallet')]: getWallet(x.walletId)?.name || '',
        [t('export.col.amount')]: x.amount,
        [t('export.col.note')]: x.note || '',
      }));
    downloadBlob(new Blob([`\uFEFF${Papa.unparse(rows)}`], { type: 'text/csv;charset=utf-8;' }), `${fname}.csv`);
  } else {
    downloadBlob(await buildImageReport(ctx), `${fname}.png`);
  }
}
