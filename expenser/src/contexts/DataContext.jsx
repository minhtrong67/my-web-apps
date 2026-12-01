import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  doc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
  writeBatch,
  increment,
  serverTimestamp,
  Timestamp,
  getDoc,
  getDocs,
  setDoc,
  limit,
} from 'firebase/firestore';
import { db } from '../firestore';
import { useAuth } from './AuthContext';
import { useT, useI18n } from '../i18n';
import { DEFAULT_EXPENSE_CATEGORIES, DEFAULT_INCOME_CATEGORIES, DEFAULT_WALLETS } from '../utils/defaults';
import { monthKey, dayKey } from '../utils/format';
import { sortByOrder } from '../utils/cafe';
import { sortCategories } from '../utils/categoryOrder';

const DataContext = createContext(null);

const BATCH_SIZE = 400; // Firestore allows 500 writes per batch; keep headroom for wallet updates

function col(uid, name) {
  return collection(db, 'users', uid, name);
}

function toDate(val) {
  if (!val) return new Date();
  if (val instanceof Timestamp) return val.toDate();
  if (val instanceof Date) return val;
  return new Date(val);
}

// Firestore resolves a write's promise only once the SERVER acknowledges it.
// Offline that never happens until reconnect - but the write is already applied
// locally and queued, so don't leave the UI spinning: let it continue and sync later.
function settle(promise) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    promise.catch((e) => console.error('Queued write failed', e));
    return Promise.resolve();
  }
  return promise;
}

const getWalletName = (wallets, id) => wallets.find((w) => w.id === id)?.name.toLowerCase() || '';
const getCategoryName = (categories, id) => categories.find((c) => c.id === id)?.name.toLowerCase() || '';

function nextOrder(list) {
  return list.reduce((m, x) => (Number.isFinite(x.order) ? Math.max(m, x.order) : m), -1) + 1;
}

function cafeLogData(c) {
  return {
    shopId: c.shopId || '',
    drinkId: c.drinkId || '',
    imageUrl: (c.imageUrl || '').trim(),
    updatedAt: serverTimestamp(),
  };
}

export function DataProvider({ children }) {
  const { user } = useAuth();
  const t = useT();
  const { locale } = useI18n();
  const uid = user?.uid || null;

  const [transactions, setTransactions] = useState([]);
  const [rawCategories, setCategories] = useState([]);
  const [wallets, setWallets] = useState([]);
  // Cafe mini-module: shops, drinks and the per-transaction cafe details (doc id = transaction id).
  const [cafeShops, setCafeShops] = useState([]);
  const [cafeDrinks, setCafeDrinks] = useState([]);
  const [cafeLogs, setCafeLogs] = useState([]);
  const [cafeReady, setCafeReady] = useState({ shops: false, drinks: false, logs: false });
  const [ready, setReady] = useState({ tx: false, cat: false, wal: false });
  // Manual order first, then alphabetical: the one order every list and dropdown in the app shows.
  const categories = useMemo(() => sortCategories(rawCategories, locale), [rawCategories, locale]);
  const tRef = useRef(t);
  useEffect(() => {
    tRef.current = t;
  }, [t]);

  // Seed default categories + wallets exactly once per account. A `seeded` flag
  // on the user document means deleting every category later doesn't bring the
  // defaults back, and returning users skip two extra reads on every launch.
  useEffect(() => {
    if (!uid) return;
    let cancelled = false;
    (async () => {
      try {
        const userRef = doc(db, 'users', uid);
        const userSnap = await getDoc(userRef);
        if (cancelled || userSnap.data()?.seeded) return;
        const [catSnap, walSnap] = await Promise.all([
          getDocs(query(col(uid, 'categories'), limit(1))),
          getDocs(query(col(uid, 'wallets'), limit(1))),
        ]);
        if (cancelled) return;
        const tr = tRef.current;
        const batch = writeBatch(db);
        if (catSnap.empty) {
          DEFAULT_EXPENSE_CATEGORIES.forEach(({ key, ...c }) => {
            batch.set(doc(col(uid, 'categories')), { ...c, name: tr(key), type: 'expense', createdAt: serverTimestamp() });
          });
          DEFAULT_INCOME_CATEGORIES.forEach(({ key, ...c }) => {
            batch.set(doc(col(uid, 'categories')), { ...c, name: tr(key), type: 'income', createdAt: serverTimestamp() });
          });
        }
        if (walSnap.empty) {
          DEFAULT_WALLETS.forEach(({ key, ...w }) => {
            batch.set(doc(col(uid, 'wallets')), { ...w, name: tr(key), createdAt: serverTimestamp() });
          });
        }
        batch.set(userRef, { seeded: true }, { merge: true });
        await batch.commit();
      } catch (e) {
        console.error('Seed error', e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [uid]);

  useEffect(() => {
    if (!uid) return undefined;
    const mark = (k) => setReady((r) => (r[k] ? r : { ...r, [k]: true }));
    const unsubs = [
      onSnapshot(
        query(col(uid, 'transactions'), orderBy('date', 'desc')),
        (snap) => {
          setTransactions(snap.docs.map((d) => ({ id: d.id, ...d.data(), date: toDate(d.data().date) })));
          mark('tx');
        },
        () => mark('tx'),
      ),
      onSnapshot(
        col(uid, 'categories'),
        (snap) => {
          setCategories(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
          mark('cat');
        },
        () => mark('cat'),
      ),
      onSnapshot(
        col(uid, 'wallets'),
        (snap) => {
          setWallets(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
          mark('wal');
        },
        () => mark('wal'),
      ),
    ];
    return () => {
      unsubs.forEach((u) => u());
      setReady({ tx: false, cat: false, wal: false });
    };
  }, [uid]);

  // Cafe collections are listened to separately so they never delay the main app's loading state.
  useEffect(() => {
    if (!uid) return undefined;
    const mark = (k) => setCafeReady((r) => (r[k] ? r : { ...r, [k]: true }));
    const listen = (name, setter, key) =>
      onSnapshot(
        col(uid, name),
        (snap) => {
          setter(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
          mark(key);
        },
        () => mark(key),
      );
    const unsubs = [listen('cafeShops', (l) => setCafeShops(sortByOrder(l)), 'shops'), listen('cafeDrinks', (l) => setCafeDrinks(sortByOrder(l)), 'drinks'), listen('cafeLogs', setCafeLogs, 'logs')];
    return () => {
      unsubs.forEach((u) => u());
      setCafeReady({ shops: false, drinks: false, logs: false });
    };
  }, [uid]);

  const loading = !!uid && !(ready.tx && ready.cat && ready.wal);
  const cafeLoading = !!uid && !(cafeReady.shops && cafeReady.drinks && cafeReady.logs);

  // ---------- Transactions ----------
  // Each write combines the transaction + wallet balance update into a single
  // writeBatch: one network round-trip instead of several sequential awaits.
  const addTransaction = useCallback(
    async (payload) => {
      if (!uid) return;
      const batch = writeBatch(db);
      const ref = doc(col(uid, 'transactions'));
      batch.set(ref, {
        type: payload.type,
        amount: Number(payload.amount),
        categoryId: payload.categoryId,
        walletId: payload.walletId,
        date: Timestamp.fromDate(new Date(payload.date)),
        note: (payload.note || '').trim(),
        createdAt: serverTimestamp(),
      });
      if (payload.cafe) batch.set(doc(col(uid, 'cafeLogs'), ref.id), cafeLogData(payload.cafe));
      const sign = payload.type === 'income' ? 1 : -1;
      batch.update(doc(db, 'users', uid, 'wallets', payload.walletId), {
        balance: increment(sign * Number(payload.amount)),
      });
      await settle(batch.commit());
      return ref.id;
    },
    [uid],
  );

  const updateTransaction = useCallback(
    async (id, payload, previous) => {
      if (!uid) return;
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', uid, 'transactions', id), {
        type: payload.type,
        amount: Number(payload.amount),
        categoryId: payload.categoryId,
        walletId: payload.walletId,
        date: Timestamp.fromDate(new Date(payload.date)),
        note: (payload.note || '').trim(),
      });
      // Cafe details live in their own document; keep it in step with the transaction.
      const logRef = doc(db, 'users', uid, 'cafeLogs', id);
      if (payload.cafe) batch.set(logRef, cafeLogData(payload.cafe));
      else batch.delete(logRef);
      // Net the balance change per wallet so a same-wallet edit is one increment.
      const deltas = {};
      if (previous) {
        const prevSign = previous.type === 'income' ? -1 : 1;
        deltas[previous.walletId] = (deltas[previous.walletId] || 0) + prevSign * Number(previous.amount);
      }
      const sign = payload.type === 'income' ? 1 : -1;
      deltas[payload.walletId] = (deltas[payload.walletId] || 0) + sign * Number(payload.amount);
      Object.entries(deltas).forEach(([walletId, delta]) => {
        if (delta !== 0) batch.update(doc(db, 'users', uid, 'wallets', walletId), { balance: increment(delta) });
      });
      await settle(batch.commit());
    },
    [uid],
  );

  const deleteTransaction = useCallback(
    async (tx) => {
      if (!uid) return;
      const batch = writeBatch(db);
      batch.delete(doc(db, 'users', uid, 'transactions', tx.id));
      batch.delete(doc(db, 'users', uid, 'cafeLogs', tx.id));
      batch.update(doc(db, 'users', uid, 'wallets', tx.walletId), {
        balance: increment((tx.type === 'income' ? -1 : 1) * Number(tx.amount)),
      });
      await settle(batch.commit());
    },
    [uid],
  );

  /**
   * Restores a backup (see utils/backup.js). Only adds what is missing: wallets, categories, shops and
   * drinks are matched by name; transactions already present (same type, time, amount, category, wallet, note)
   * are skipped. Returns how many records of each kind were added.
   */
  const importBackup = useCallback(
    async (data) => {
      const added = { transactions: 0, categories: 0, wallets: 0, cafeShops: 0, cafeDrinks: 0, skipped: 0 };
      if (!uid) return added;

      const catIds = new Map(categories.map((c) => [`${c.type}:${c.name.toLowerCase()}`, c.id]));
      const walletIds = new Map(wallets.map((w) => [w.name.toLowerCase(), w.id]));
      const shopIds = new Map(cafeShops.map((x) => [x.name.toLowerCase(), x.id]));
      const drinkIds = new Map(cafeDrinks.map((x) => [x.name.toLowerCase(), x.id]));

      // 1) Missing reference records, written in chunks.
      const setup = [];
      const queue = (ref, payload) => setup.push([ref, payload]);
      const addMissing = (list, ids, keyOf, collectionName, build, counter) => {
        list.forEach((rec) => {
          const key = keyOf(rec);
          if (ids.has(key)) return;
          const ref = doc(col(uid, collectionName));
          queue(ref, { ...build(rec), createdAt: serverTimestamp() });
          ids.set(key, ref.id);
          added[counter] += 1;
        });
      };
      addMissing(data.categories, catIds, (c) => `${c.type}:${c.name.toLowerCase()}`, 'categories', (c) => ({ name: c.name, type: c.type, emoji: c.emoji, color: c.color }), 'categories');
      addMissing(data.wallets, walletIds, (w) => w.name.toLowerCase(), 'wallets', (w) => ({ name: w.name, icon: w.icon, color: w.color, balance: w.openingBalance || 0 }), 'wallets');
      addMissing(data.cafeShops, shopIds, (x) => x.name.toLowerCase(), 'cafeShops', (x) => ({ ...x, order: shopIds.size }), 'cafeShops');
      addMissing(data.cafeDrinks, drinkIds, (x) => x.name.toLowerCase(), 'cafeDrinks', (x) => ({ ...x, order: drinkIds.size }), 'cafeDrinks');

      // Transactions may name a category / wallet / shop / drink the file did not list: create those too.
      const ensure = (ids, key, collectionName, payload) => {
        if (ids.has(key)) return;
        const ref = doc(col(uid, collectionName));
        queue(ref, { ...payload, createdAt: serverTimestamp() });
        ids.set(key, ref.id);
      };
      data.transactions.forEach((tx) => {
        if (tx.type === 'transfer') {
          [tx.fromWallet, tx.toWallet].forEach((n) => ensure(walletIds, n.toLowerCase(), 'wallets', { name: n, icon: 'account_balance_wallet', color: '#64748B', balance: 0 }));
          return;
        }
        ensure(catIds, `${tx.type}:${tx.category.toLowerCase()}`, 'categories', { name: tx.category, type: tx.type, emoji: '🏷️', color: '#64748B' });
        ensure(walletIds, tx.wallet.toLowerCase(), 'wallets', { name: tx.wallet, icon: 'account_balance_wallet', color: '#64748B', balance: 0 });
        if (tx.cafe?.shop) ensure(shopIds, tx.cafe.shop.toLowerCase(), 'cafeShops', { name: tx.cafe.shop, address: '', mapUrl: '', imageUrl: '', description: '', rating: 0, order: shopIds.size });
        if (tx.cafe?.drink) ensure(drinkIds, tx.cafe.drink.toLowerCase(), 'cafeDrinks', { name: tx.cafe.drink, imageUrl: '', description: '', order: drinkIds.size });
      });
      for (let i = 0; i < setup.length; i += BATCH_SIZE) {
        const batch = writeBatch(db);
        setup.slice(i, i + BATCH_SIZE).forEach(([ref, payload]) => batch.set(ref, payload));
        await settle(batch.commit());
      }

      // 2) Transactions: skip the ones already there, apply wallet balance changes per chunk.
      const sig = (type, ms, amount, a, b, note) => [type, Math.floor(ms / 60000), amount, a, b, note].join('|');
      const existing = new Set(
        transactions.map((x) =>
          x.type === 'transfer'
            ? sig('transfer', toDate(x.date).getTime(), x.amount, getWalletName(wallets, x.fromWalletId), getWalletName(wallets, x.toWalletId), x.note || '')
            : sig(x.type, toDate(x.date).getTime(), x.amount, getCategoryName(categories, x.categoryId), getWalletName(wallets, x.walletId), x.note || ''),
        ),
      );
      const fresh = [];
      data.transactions.forEach((tx) => {
        const key =
          tx.type === 'transfer'
            ? sig('transfer', tx.date.getTime(), tx.amount, tx.fromWallet.toLowerCase(), tx.toWallet.toLowerCase(), tx.note)
            : sig(tx.type, tx.date.getTime(), tx.amount, tx.category.toLowerCase(), tx.wallet.toLowerCase(), tx.note);
        if (existing.has(key)) {
          added.skipped += 1;
          return;
        }
        existing.add(key);
        fresh.push(tx);
      });

      const CHUNK = 150; // up to 2 writes per transaction (+ wallet updates) stays under the 500 limit
      for (let i = 0; i < fresh.length; i += CHUNK) {
        const batch = writeBatch(db);
        const deltas = {};
        const bump = (id, n) => {
          deltas[id] = (deltas[id] || 0) + n;
        };
        fresh.slice(i, i + CHUNK).forEach((tx) => {
          const ref = doc(col(uid, 'transactions'));
          if (tx.type === 'transfer') {
            const from = walletIds.get(tx.fromWallet.toLowerCase());
            const to = walletIds.get(tx.toWallet.toLowerCase());
            batch.set(ref, { type: 'transfer', amount: tx.amount, fromWalletId: from, toWalletId: to, date: Timestamp.fromDate(tx.date), note: tx.note, createdAt: serverTimestamp() });
            bump(from, -tx.amount);
            bump(to, tx.amount);
            return;
          }
          const walletId = walletIds.get(tx.wallet.toLowerCase());
          batch.set(ref, {
            type: tx.type,
            amount: tx.amount,
            categoryId: catIds.get(`${tx.type}:${tx.category.toLowerCase()}`),
            walletId,
            date: Timestamp.fromDate(tx.date),
            note: tx.note,
            createdAt: serverTimestamp(),
          });
          if (tx.cafe) {
            batch.set(doc(col(uid, 'cafeLogs'), ref.id), cafeLogData({ shopId: shopIds.get(tx.cafe.shop.toLowerCase()), drinkId: drinkIds.get(tx.cafe.drink.toLowerCase()), imageUrl: tx.cafe.imageUrl }));
          }
          bump(walletId, (tx.type === 'income' ? 1 : -1) * tx.amount);
        });
        Object.entries(deltas).forEach(([walletId, delta]) => batch.update(doc(db, 'users', uid, 'wallets', walletId), { balance: increment(delta) }));
        await settle(batch.commit());
        added.transactions += Math.min(CHUNK, fresh.length - i);
      }
      return added;
    },
    [uid, categories, wallets, cafeShops, cafeDrinks, transactions],
  );

  // ---------- Categories ----------
  const addCategory = useCallback(
    async (payload) => {
      if (!uid) return;
      const ref = doc(col(uid, 'categories'));
      // The new category goes to the END of its type's list. Categories that were never ordered
      // (older data) get their current position written first so the list keeps looking the same.
      const siblings = categories.filter((c) => c.type === payload.type);
      const batch = writeBatch(db);
      siblings.forEach((c, i) => {
        if (c.order !== i) batch.update(doc(db, 'users', uid, 'categories', c.id), { order: i });
      });
      batch.set(ref, {
        name: payload.name.trim(),
        type: payload.type,
        emoji: payload.emoji || '🏷️',
        color: payload.color || '#64748B',
        order: siblings.length,
        createdAt: serverTimestamp(),
      });
      await settle(batch.commit());
      return ref.id;
    },
    [uid, categories],
  );

  // Persist a manual category order: item i of `ids` (one type's categories) gets order i.
  const reorderCategories = useCallback(
    async (ids) => {
      if (!uid) return;
      const batch = writeBatch(db);
      ids.forEach((id, i) => batch.update(doc(db, 'users', uid, 'categories', id), { order: i }));
      await settle(batch.commit());
    },
    [uid],
  );

  const updateCategory = useCallback(
    async (id, payload) => {
      if (!uid) return;
      await settle(
        updateDoc(doc(db, 'users', uid, 'categories', id), {
          name: payload.name.trim(),
          type: payload.type,
          emoji: payload.emoji || '🏷️',
          color: payload.color,
        }),
      );
    },
    [uid],
  );

  const deleteCategory = useCallback(
    async (id) => {
      if (!uid) return;
      await settle(deleteDoc(doc(db, 'users', uid, 'categories', id)));
    },
    [uid],
  );

  // ---------- Wallets ----------
  const addWallet = useCallback(
    async (payload) => {
      if (!uid) return;
      const ref = doc(col(uid, 'wallets'));
      await settle(
        setDoc(ref, {
          name: payload.name.trim(),
          icon: payload.icon || 'account_balance_wallet',
          color: payload.color || '#64748B',
          balance: Number(payload.balance) || 0,
          createdAt: serverTimestamp(),
        }),
      );
      return ref.id;
    },
    [uid],
  );

  const updateWallet = useCallback(
    async (id, payload) => {
      if (!uid) return;
      await settle(updateDoc(doc(db, 'users', uid, 'wallets', id), { name: payload.name.trim(), icon: payload.icon, color: payload.color }));
    },
    [uid],
  );

  const deleteWallet = useCallback(
    async (id) => {
      if (!uid) return;
      await settle(deleteDoc(doc(db, 'users', uid, 'wallets', id)));
    },
    [uid],
  );

  const transferBetweenWallets = useCallback(
    async ({ fromWalletId, toWalletId, amount, note, date }) => {
      if (!uid) return;
      const batch = writeBatch(db);
      const amt = Number(amount);
      batch.update(doc(db, 'users', uid, 'wallets', fromWalletId), { balance: increment(-amt) });
      batch.update(doc(db, 'users', uid, 'wallets', toWalletId), { balance: increment(amt) });
      batch.set(doc(col(uid, 'transactions')), {
        type: 'transfer',
        amount: amt,
        fromWalletId,
        toWalletId,
        date: Timestamp.fromDate(new Date(date || Date.now())),
        note: (note || '').trim(),
        createdAt: serverTimestamp(),
      });
      await settle(batch.commit());
    },
    [uid],
  );

  // ---------- Cafe: shops & drinks ----------
  const addCafeShop = useCallback(
    async (p) => {
      if (!uid) return;
      const ref = doc(col(uid, 'cafeShops'));
      await settle(
        setDoc(ref, {
          name: p.name.trim(),
          address: (p.address || '').trim(),
          mapUrl: (p.mapUrl || '').trim(),
          imageUrl: (p.imageUrl || '').trim(),
          description: (p.description || '').trim(),
          rating: Number(p.rating) || 0,
          order: nextOrder(cafeShops),
          createdAt: serverTimestamp(),
        }),
      );
      return ref.id;
    },
    [uid, cafeShops],
  );

  const updateCafeShop = useCallback(
    async (id, p) => {
      if (!uid) return;
      await settle(
        updateDoc(doc(db, 'users', uid, 'cafeShops', id), {
          name: p.name.trim(),
          address: (p.address || '').trim(),
          mapUrl: (p.mapUrl || '').trim(),
          imageUrl: (p.imageUrl || '').trim(),
          description: (p.description || '').trim(),
          rating: Number(p.rating) || 0,
        }),
      );
    },
    [uid],
  );

  const deleteCafeShop = useCallback(
    async (id) => {
      if (!uid) return;
      await settle(deleteDoc(doc(db, 'users', uid, 'cafeShops', id)));
    },
    [uid],
  );

  const addCafeDrink = useCallback(
    async (p) => {
      if (!uid) return;
      const ref = doc(col(uid, 'cafeDrinks'));
      await settle(
        setDoc(ref, {
          name: p.name.trim(),
          imageUrl: (p.imageUrl || '').trim(),
          description: (p.description || '').trim(),
          order: nextOrder(cafeDrinks),
          createdAt: serverTimestamp(),
        }),
      );
      return ref.id;
    },
    [uid, cafeDrinks],
  );

  const updateCafeDrink = useCallback(
    async (id, p) => {
      if (!uid) return;
      await settle(
        updateDoc(doc(db, 'users', uid, 'cafeDrinks', id), {
          name: p.name.trim(),
          imageUrl: (p.imageUrl || '').trim(),
          description: (p.description || '').trim(),
        }),
      );
    },
    [uid],
  );

  const deleteCafeDrink = useCallback(
    async (id) => {
      if (!uid) return;
      await settle(deleteDoc(doc(db, 'users', uid, 'cafeDrinks', id)));
    },
    [uid],
  );

  // Persist a manual order: item i of `ids` gets order i (one batch).
  const reorderCafe = useCallback(
    async (name, ids) => {
      if (!uid) return;
      const batch = writeBatch(db);
      ids.forEach((id, i) => batch.update(doc(db, 'users', uid, name, id), { order: i }));
      await settle(batch.commit());
    },
    [uid],
  );
  const reorderCafeShops = useCallback((ids) => reorderCafe('cafeShops', ids), [reorderCafe]);
  const reorderCafeDrinks = useCallback((ids) => reorderCafe('cafeDrinks', ids), [reorderCafe]);

  // ---------- Derived selectors ----------
  const currentMonthKey = monthKey(new Date());

  const stats = useMemo(() => {
    const realTx = transactions.filter((tx) => tx.type === 'income' || tx.type === 'expense');
    const totalBalance = wallets.reduce((sum, w) => sum + (Number(w.balance) || 0), 0);
    const now = new Date();
    // Build the previous month from its first day - setMonth(-1) overflows on the 29th-31st.
    const lastMonthKey = monthKey(new Date(now.getFullYear(), now.getMonth() - 1, 1));
    const todayKey = dayKey(now);

    const thisMonth = [];
    const sums = { lastIncome: 0, lastExpense: 0, todayIncome: 0, todayExpense: 0, monthIncome: 0, monthExpense: 0 };
    realTx.forEach((tx) => {
      const mk = monthKey(tx.date);
      const isIncome = tx.type === 'income';
      if (mk === currentMonthKey) {
        thisMonth.push(tx);
        sums[isIncome ? 'monthIncome' : 'monthExpense'] += tx.amount;
        if (dayKey(tx.date) === todayKey) sums[isIncome ? 'todayIncome' : 'todayExpense'] += tx.amount;
      } else if (mk === lastMonthKey) {
        sums[isIncome ? 'lastIncome' : 'lastExpense'] += tx.amount;
      }
    });

    return {
      totalBalance,
      monthIncome: sums.monthIncome,
      monthExpense: sums.monthExpense,
      lastMonthIncome: sums.lastIncome,
      lastMonthExpense: sums.lastExpense,
      todayIncome: sums.todayIncome,
      todayExpense: sums.todayExpense,
      thisMonthTx: thisMonth,
    };
  }, [transactions, wallets, currentMonthKey]);

  const categoryById = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const walletById = useMemo(() => new Map(wallets.map((w) => [w.id, w])), [wallets]);
  const getCategory = useCallback((id) => categoryById.get(id), [categoryById]);
  const getWallet = useCallback((id) => walletById.get(id), [walletById]);

  const cafeLogById = useMemo(() => new Map(cafeLogs.map((l) => [l.id, l])), [cafeLogs]);
  const cafeShopById = useMemo(() => new Map(cafeShops.map((x) => [x.id, x])), [cafeShops]);
  const cafeDrinkById = useMemo(() => new Map(cafeDrinks.map((x) => [x.id, x])), [cafeDrinks]);

  const value = useMemo(
    () => ({
      transactions,
      categories,
      wallets,
      loading,
      cafeShops,
      cafeDrinks,
      cafeLogs,
      cafeLoading,
      cafeLogById,
      cafeShopById,
      cafeDrinkById,
      reorderCafeShops,
      reorderCafeDrinks,
      addCafeShop,
      updateCafeShop,
      deleteCafeShop,
      addCafeDrink,
      updateCafeDrink,
      deleteCafeDrink,
      stats,
      getCategory,
      getWallet,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      importBackup,
      addCategory,
      reorderCategories,
      updateCategory,
      deleteCategory,
      addWallet,
      updateWallet,
      deleteWallet,
      transferBetweenWallets,
    }),
    [
      transactions, categories, wallets, loading, stats, getCategory, getWallet,
      cafeShops, cafeDrinks, cafeLogs, cafeLoading, cafeLogById, cafeShopById, cafeDrinkById,
      addCafeShop, updateCafeShop, deleteCafeShop, addCafeDrink, updateCafeDrink, deleteCafeDrink,
      reorderCafeShops, reorderCafeDrinks,
      addTransaction, updateTransaction, deleteTransaction, importBackup,
      addCategory, reorderCategories, updateCategory, deleteCategory, addWallet, updateWallet, deleteWallet, transferBetweenWallets,
    ],
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
