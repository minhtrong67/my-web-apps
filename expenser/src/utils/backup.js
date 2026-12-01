import Papa from 'papaparse';

// Full data backup: every management list (wallets, categories, transactions incl. transfers,
// cafe shops, cafe drinks and each cafe recap) in ONE file - JSON or CSV - and the way back in.
//
// Records refer to each other by NAME (not by database id), so a backup can be restored into any
// account. Importing only adds what is missing: re-importing the same file never duplicates data.

const FORMAT = 'expenser-backup';
const VERSION = 2;

const isoDate = (d) => (d instanceof Date ? d : new Date(d)).toISOString();
const text = (v) => (v === null || v === undefined ? '' : String(v).trim());
const num = (v) => {
  const n = Number(String(v ?? '').replace(/[^0-9.+-]/g, ''));
  return Number.isFinite(n) ? n : 0;
};
const isHex = (v) => /^#[0-9a-fA-F]{6}$/.test(v);

function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Collects everything into plain, id-free records. */
export function buildBackup({ transactions, categories, wallets, cafeShops, cafeDrinks, cafeLogs }) {
  const catById = new Map(categories.map((c) => [c.id, c]));
  const walletById = new Map(wallets.map((w) => [w.id, w]));
  const shopById = new Map(cafeShops.map((s) => [s.id, s]));
  const drinkById = new Map(cafeDrinks.map((d) => [d.id, d]));
  const logById = new Map(cafeLogs.map((l) => [l.id, l]));

  // Opening balance = what the wallet held before any transaction, so a restore rebuilds balances exactly.
  const delta = new Map();
  const bump = (id, n) => delta.set(id, (delta.get(id) || 0) + n);
  transactions.forEach((tx) => {
    if (tx.type === 'transfer') {
      bump(tx.fromWalletId, -tx.amount);
      bump(tx.toWalletId, tx.amount);
    } else {
      bump(tx.walletId, tx.type === 'income' ? tx.amount : -tx.amount);
    }
  });

  return {
    format: FORMAT,
    version: VERSION,
    exportedAt: new Date().toISOString(),
    wallets: wallets.map((w) => ({
      name: w.name,
      icon: w.icon || 'account_balance_wallet',
      color: w.color || '#64748B',
      openingBalance: (Number(w.balance) || 0) - (delta.get(w.id) || 0),
    })),
    categories: categories.map((c) => ({ name: c.name, type: c.type, emoji: c.emoji || '', color: c.color || '' })),
    cafeShops: cafeShops.map((s) => ({
      name: s.name,
      address: s.address || '',
      mapUrl: s.mapUrl || '',
      imageUrl: s.imageUrl || '',
      description: s.description || '',
      rating: Number(s.rating) || 0,
    })),
    cafeDrinks: cafeDrinks.map((d) => ({ name: d.name, imageUrl: d.imageUrl || '', description: d.description || '' })),
    transactions: transactions.map((tx) => {
      const base = { type: tx.type, date: isoDate(tx.date), amount: tx.amount, note: tx.note || '' };
      if (tx.type === 'transfer') {
        return { ...base, fromWallet: walletById.get(tx.fromWalletId)?.name || '', toWallet: walletById.get(tx.toWalletId)?.name || '' };
      }
      const rec = { ...base, category: catById.get(tx.categoryId)?.name || '', wallet: walletById.get(tx.walletId)?.name || '' };
      const log = logById.get(tx.id);
      if (log) {
        rec.cafe = { shop: shopById.get(log.shopId)?.name || '', drink: drinkById.get(log.drinkId)?.name || '', imageUrl: log.imageUrl || '' };
      }
      return rec;
    }),
  };
}

// ---- CSV layout: one flat table, the `record` column says what each row is -------------------------------
const CSV_COLUMNS = [
  'record', 'name', 'type', 'emoji', 'color', 'icon', 'opening_balance',
  'date', 'amount', 'category', 'wallet', 'to_wallet', 'note',
  'address', 'map_url', 'image_url', 'description', 'rating', 'shop', 'drink',
];

function backupToRows(b) {
  const rows = [];
  b.wallets.forEach((w) => rows.push({ record: 'wallet', name: w.name, icon: w.icon, color: w.color, opening_balance: w.openingBalance }));
  b.categories.forEach((c) => rows.push({ record: 'category', name: c.name, type: c.type, emoji: c.emoji, color: c.color }));
  b.cafeShops.forEach((s) => rows.push({ record: 'cafe_shop', name: s.name, address: s.address, map_url: s.mapUrl, image_url: s.imageUrl, description: s.description, rating: s.rating }));
  b.cafeDrinks.forEach((d) => rows.push({ record: 'cafe_drink', name: d.name, image_url: d.imageUrl, description: d.description }));
  b.transactions.forEach((tx) =>
    rows.push({
      record: 'transaction',
      type: tx.type,
      date: tx.date,
      amount: tx.amount,
      category: tx.category,
      wallet: tx.type === 'transfer' ? tx.fromWallet : tx.wallet,
      to_wallet: tx.toWallet,
      note: tx.note,
      shop: tx.cafe?.shop,
      drink: tx.cafe?.drink,
      image_url: tx.cafe?.imageUrl,
    }),
  );
  return rows;
}

/** Downloads the whole backup as `format` = 'json' | 'csv'. */
export function exportBackup(data, format) {
  const backup = buildBackup(data);
  const stamp = new Date().toISOString().slice(0, 10);
  if (format === 'csv') {
    const csv = Papa.unparse({ fields: CSV_COLUMNS, data: backupToRows(backup) });
    download(new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' }), `expenser-backup-${stamp}.csv`);
  } else {
    download(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json;charset=utf-8;' }), `expenser-backup-${stamp}.json`);
  }
}

// ---- Import --------------------------------------------------------------------------------------------
const empty = () => ({ wallets: [], categories: [], cafeShops: [], cafeDrinks: [], transactions: [] });

function normalizeTx(r, line, errors, t) {
  const type = ['income', 'expense', 'transfer'].includes(text(r.type).toLowerCase()) ? text(r.type).toLowerCase() : '';
  const amount = num(r.amount);
  const date = new Date(r.date);
  const wallet = text(r.wallet ?? r.fromWallet);
  const toWallet = text(r.toWallet ?? r.to_wallet);
  const category = text(r.category);
  const bad = !type || amount <= 0 || Number.isNaN(date.getTime()) || !wallet || (type === 'transfer' ? !toWallet || toWallet === wallet : !category);
  if (bad) {
    errors.push(t('import.badRow', { line }));
    return null;
  }
  const tx = { type, amount, date, note: text(r.note) };
  if (type === 'transfer') return { ...tx, fromWallet: wallet, toWallet };
  const out = { ...tx, category, wallet };
  const cafe = r.cafe || (r.shop || r.drink ? { shop: r.shop, drink: r.drink, imageUrl: r.image_url } : null);
  if (cafe && (text(cafe.shop) || text(cafe.drink))) out.cafe = { shop: text(cafe.shop), drink: text(cafe.drink), imageUrl: text(cafe.imageUrl) };
  return out;
}

/** Turns parsed JSON (new backup format) or flat CSV rows into one normalised data set. */
function normalize(parsed, t) {
  const out = empty();
  const errors = [];
  const seen = new Set();
  const once = (list, key, rec) => {
    if (seen.has(key)) return;
    seen.add(key);
    list.push(rec);
  };

  const addWallet = (w, line) => {
    const name = text(w.name);
    if (!name) return errors.push(t('import.badRow', { line }));
    return once(out.wallets, `w:${name.toLowerCase()}`, { name, icon: text(w.icon) || 'account_balance_wallet', color: isHex(text(w.color)) ? text(w.color) : '#64748B', openingBalance: num(w.openingBalance ?? w.opening_balance) });
  };
  const addCategory = (c, line) => {
    const name = text(c.name);
    const type = text(c.type).toLowerCase() === 'income' ? 'income' : text(c.type).toLowerCase() === 'expense' ? 'expense' : '';
    if (!name || !type || name.length > 40) return errors.push(t('import.badRow', { line }));
    return once(out.categories, `c:${type}:${name.toLowerCase()}`, { name, type, emoji: text(c.emoji) || '🏷️', color: isHex(text(c.color)) ? text(c.color) : '#64748B' });
  };
  const addShop = (s, line) => {
    const name = text(s.name);
    if (!name) return errors.push(t('import.badRow', { line }));
    return once(out.cafeShops, `s:${name.toLowerCase()}`, {
      name, address: text(s.address), mapUrl: text(s.mapUrl ?? s.map_url), imageUrl: text(s.imageUrl ?? s.image_url), description: text(s.description), rating: Math.min(5, Math.max(0, num(s.rating))),
    });
  };
  const addDrink = (d, line) => {
    const name = text(d.name);
    if (!name) return errors.push(t('import.badRow', { line }));
    return once(out.cafeDrinks, `d:${name.toLowerCase()}`, { name, imageUrl: text(d.imageUrl ?? d.image_url), description: text(d.description) });
  };
  const addTx = (r, line) => {
    const tx = normalizeTx(r, line, errors, t);
    if (tx) out.transactions.push(tx);
  };

  if (Array.isArray(parsed)) {
    // CSV: flat rows with a `record` column
    parsed.forEach((r, i) => {
      const line = i + 2;
      const kind = text(r.record).toLowerCase();
      if (kind === 'wallet') addWallet(r, line);
      else if (kind === 'category') addCategory(r, line);
      else if (kind === 'cafe_shop') addShop(r, line);
      else if (kind === 'cafe_drink') addDrink(r, line);
      else if (kind === 'transaction') addTx(r, line);
      else if (Object.values(r).some((v) => text(v))) errors.push(t('import.badRow', { line }));
    });
  } else {
    (parsed.wallets || []).forEach((w, i) => addWallet(w, i + 1));
    (parsed.categories || []).forEach((c, i) => addCategory(c, i + 1));
    (parsed.cafeShops || []).forEach((s, i) => addShop(s, i + 1));
    (parsed.cafeDrinks || []).forEach((d, i) => addDrink(d, i + 1));
    (parsed.transactions || []).forEach((r, i) => addTx(r, i + 1));
  }
  return { data: out, errors };
}

/** Reads a .json / .csv backup. Resolves to { data, errors } or { error } when the file can't be used. */
export async function parseBackupFile(file, t) {
  const name = file.name.toLowerCase();
  try {
    let parsed;
    if (name.endsWith('.json')) {
      parsed = JSON.parse(await file.text());
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { error: t('import.invalid') };
    } else if (name.endsWith('.csv')) {
      const res = Papa.parse(await file.text(), { header: true, skipEmptyLines: true });
      if (!res.meta.fields?.includes('record')) return { error: t('import.invalid') };
      parsed = res.data;
    } else {
      return { error: t('import.unsupported') };
    }
    const { data, errors } = normalize(parsed, t);
    const total = Object.values(data).reduce((s, list) => s + list.length, 0);
    if (total === 0 && errors.length === 0) return { error: t('import.empty') };
    return { data, errors };
  } catch (err) {
    console.error(err);
    return { error: t('import.invalid') };
  }
}
