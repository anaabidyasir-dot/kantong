/* Kantong Supabase client and per-user cloud data access. */
(() => {
  'use strict';
  const config = window.KANTONG_SUPABASE_CONFIG || {};
  const url = String(config.url || '').trim();
  const key = String(config.publishableKey || '').trim();
  const ready = !!url && /^https:\/\//.test(url) &&
    !!key && !key.includes('PASTE_YOUR_') &&
    window.supabase && typeof window.supabase.createClient === 'function';

  if (!ready) {
    window.KantongCloud = {
      configured: false,
      isAuthenticated: () => false,
      setupMessage: 'Konfigurasi Supabase belum lengkap. Isi Project URL dan Publishable key di supabase-config.js.'
    };
    return;
  }

  const client = window.supabase.createClient(url, key, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true
    },
    realtime: { params: { eventsPerSecond: 5 } }
  });

  const getUser = async () => {
    const { data, error } = await client.auth.getUser();
    if (error) throw error;
    if (!data.user) throw new Error('Sesi login berakhir. Silakan masuk kembali.');
    return data.user;
  };

  const parseJSON = value => {
    try { return JSON.parse(value); } catch (_) { return null; }
  };
  const localFinanceKey = userId => 'kantong.v1.user.' + userId;
  const pendingFinanceKey = userId => 'kantong.v1.pending.' + userId;
  const lastLocalFinanceWrite = new Map();
  const legacyFinanceMigrationKey = 'kantong.v1.legacy-migration';
  const hasFinance = value => !!value && typeof value === 'object' &&
    ['tx', 'bud', 'goals', 'debts', 'tasks'].some(k =>
      Array.isArray(value[k]) ? value[k].length > 0 :
      value[k] && typeof value[k] === 'object' ? Object.keys(value[k]).length > 0 : false
    ) || !!(value && value.next);

  let saveTimer = null;
  let pendingFinance = null;
  let pendingFinanceUserId = null;
  let saveWaiters = [];

  let activeFlush=Promise.resolve();
  function flushFinance(){const run=activeFlush.catch(()=>{}).then(flushOnce);activeFlush=run;return run;}
  async function flushOnce() {
    if (!pendingFinance || !pendingFinanceUserId) return;
    const snapshot = pendingFinance;
    const queuedUserId = pendingFinanceUserId;
    const waiters = saveWaiters.slice();
    pendingFinance = null;
    pendingFinanceUserId = null;
    saveWaiters = [];
    try {
      const user = await getUser();
      if (user.id !== queuedUserId) {
        throw new Error('Akun berubah sebelum sinkronisasi selesai. Data tetap disimpan pada cache akun asal; masuk kembali ke akun tersebut untuk menyinkronkannya.');
      }
      const updatedAt = new Date().toISOString();
      const { error } = await client.from('user_data').upsert({
        user_id: queuedUserId,
        data: snapshot,
        updated_at: updatedAt
      }, { onConflict: 'user_id' });
      if (error) throw error;
      lastLocalFinanceWrite.set(queuedUserId, updatedAt);
      if (!pendingFinance || pendingFinanceUserId !== queuedUserId) {
        localStorage.removeItem(pendingFinanceKey(queuedUserId));
      }
      waiters.forEach(w => w.resolve());
    } catch (error) {
      if (!pendingFinance) {
        pendingFinance = snapshot;
        pendingFinanceUserId = queuedUserId;
      }
      waiters.forEach(w => w.reject(error));
      throw error;
    }
  }

  async function loadFinance(initialData) {
    const user = await getUser();
    const keyName = localFinanceKey(user.id);
    const cached = parseJSON(localStorage.getItem(keyName));
    const { data, error } = await client
      .from('user_data')
      .select('data, updated_at')
      .eq('user_id', user.id)
      .maybeSingle();
    if (error) throw error;

    if (data && data.data) {
      const hasPendingLocalWrite = localStorage.getItem(pendingFinanceKey(user.id)) === '1' && !!cached;
      if (hasPendingLocalWrite) {
        const updatedAt = new Date().toISOString();
        const { error: pendingError } = await client.from('user_data').upsert({
          user_id: user.id,
          data: cached,
          updated_at: updatedAt
        }, { onConflict: 'user_id' });
        if (pendingError) throw pendingError;
        localStorage.removeItem(pendingFinanceKey(user.id));
        lastLocalFinanceWrite.set(user.id, updatedAt);
        if (JSON.stringify(pendingFinance) === JSON.stringify(cached)) pendingFinance = null;
        return cached;
      }
      localStorage.setItem(keyName, JSON.stringify(data.data));
      return data.data;
    }

    let initial = cached || null;
    let acceptedLegacyMigration = false;
    if (!initial && !localStorage.getItem(legacyFinanceMigrationKey)) {
      const legacy = parseJSON(localStorage.getItem('kantong.v1')) || initialData;
      if (hasFinance(legacy)) {
        const shouldImport = window.confirm(
          'Ditemukan data Kantong lama di browser ini. Pindahkan data lama ke akun yang sedang digunakan?\n\nPilih "Batal" bila data tersebut bukan milik akun ini. Data lama tidak akan ditawarkan ke akun lain pada browser ini.'
        );
        if (shouldImport) {
          initial = legacy;
          acceptedLegacyMigration = true;
        } else {
          localStorage.setItem(legacyFinanceMigrationKey, 'skipped');
        }
      }
    }

    if (!initial) initial = { tx: [], bud: {}, goals: [], debts: [], tasks: [], next: '' };
    const { error: insertError } = await client.from('user_data').upsert({
      user_id: user.id,
      data: initial,
      updated_at: new Date().toISOString()
    }, { onConflict: 'user_id' });
    if (insertError) throw insertError;
    if (acceptedLegacyMigration) localStorage.setItem(legacyFinanceMigrationKey, user.id);
    localStorage.setItem(keyName, JSON.stringify(initial));
    localStorage.removeItem(pendingFinanceKey(user.id));
    return initial;
  }

  function saveFinance(data) {
    const userId = window.KANTONG_CURRENT_USER && window.KANTONG_CURRENT_USER.id;
    if (!userId) return Promise.reject(new Error('Tidak ada pengguna yang sedang login.'));
    const snapshot = JSON.parse(JSON.stringify(data));
    localStorage.setItem(localFinanceKey(userId), JSON.stringify(snapshot));
    localStorage.setItem(pendingFinanceKey(userId), '1');

    if (pendingFinance && pendingFinanceUserId !== userId) {
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = null;
      const accountChangedError = new Error('Akun berubah sebelum sinkronisasi selesai. Data akun sebelumnya tetap berada di cache akun asal.');
      saveWaiters.forEach(w => w.reject(accountChangedError));
      saveWaiters = [];
      pendingFinance = null;
      pendingFinanceUserId = null;
    }

    pendingFinance = snapshot;
    pendingFinanceUserId = userId;
    if (saveTimer) clearTimeout(saveTimer);
    const promise = new Promise((resolve, reject) => saveWaiters.push({ resolve, reject }));
    saveTimer = setTimeout(() => {
      saveTimer = null;
      flushFinance().catch(error => {
        console.error('Kantong cloud save failed:', error);
        window.dispatchEvent(new CustomEvent('kantong-cloud-error', { detail: { message: error.message } }));
      });
    }, 300);
    return promise;
  }

  function subscribeFinance(onChange) {
    const userId = window.KANTONG_CURRENT_USER && window.KANTONG_CURRENT_USER.id;
    if (!userId) return null;
    return client.channel('kantong-finance-' + userId)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'user_data',
        filter: 'user_id=eq.' + userId
      }, payload => {
        if (!payload.new || !payload.new.data || (pendingFinance && pendingFinanceUserId === userId) || localStorage.getItem(pendingFinanceKey(userId)) === '1') return;
        if (payload.new.updated_at && payload.new.updated_at === lastLocalFinanceWrite.get(userId)) return;
        onChange(payload.new.data, payload.new.updated_at);
      })
      .subscribe();
  }

  window.KantongCloud = {
    configured: true,
    client,
    isAuthenticated: () => !!window.KANTONG_CURRENT_USER,
    getUser,
    loadFinance,
    saveFinance,
    subscribeFinance,
    flushFinance
  };

  window.addEventListener('online', () => {
    const user = window.KANTONG_CURRENT_USER;
    if (user && pendingFinance && pendingFinanceUserId === user.id) {
      flushFinance().catch(error => console.error(error));
    }
  });
})();
