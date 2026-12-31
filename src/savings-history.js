'use strict';

function updateSavingsEntry(id, amount, date, time) {
  const entry = S.tx.find(item => item.id === id && item.savingsDeposit === true);
  if (!entry) return { error: 'Riwayat setoran tidak ditemukan.' };

  const value = num(amount);
  const normalizedDate = dt(date);
  const normalizedTime = time === undefined ? tm(entry.time) : tm(time);
  if (!value || !normalizedDate || (time && !normalizedTime)) {
    return { error: 'Isi nominal, tanggal, dan jam dengan benar.' };
  }

  const goal = S.goals.find(item => item.id === entry.goalId);
  const delta = value - entry.amt;
  if (goal && delta > balance()) {
    return { error: 'Tambahan setoran melebihi saldo tersedia.' };
  }
  if (goal && (
    goal.saved + delta < 0 ||
    goal.funded + delta < 0 ||
    goal.saved + delta > 1e12 ||
    goal.funded + delta > 1e12
  )) {
    return { error: 'Perubahan setoran melewati batas data target tabungan.' };
  }

  const previousEntry = { ...entry };
  const previousGoal = goal ? { saved: goal.saved, funded: goal.funded } : null;

  entry.amt = value;
  entry.date = normalizedDate;
  if (time !== undefined) {
    if (normalizedTime) entry.time = normalizedTime;
    else delete entry.time;
  }
  if (goal) {
    goal.saved += delta;
    goal.funded += delta;
  }

  if (!save()) {
    Object.assign(entry, previousEntry);
    if (goal && previousGoal) Object.assign(goal, previousGoal);
    return { error: 'Perubahan belum tersimpan. Coba lagi.' };
  }

  return { ok: true, goalName: goal?.name || null, amount: value };
}

function deleteSavingsEntry(id) {
  const index = S.tx.findIndex(item => item.id === id && item.savingsDeposit === true);
  if (index < 0) return { error: 'Riwayat setoran tidak ditemukan.' };

  const entry = S.tx[index];
  const goal = S.goals.find(item => item.id === entry.goalId);
  const previousGoal = goal ? { saved: goal.saved, funded: goal.funded } : null;

  S.tx.splice(index, 1);
  if (goal) {
    goal.saved = Math.max(0, goal.saved - entry.amt);
    goal.funded = Math.max(0, goal.funded - entry.amt);
  }

  if (!save()) {
    S.tx.splice(index, 0, entry);
    if (goal && previousGoal) Object.assign(goal, previousGoal);
    return { error: 'Riwayat belum terhapus. Coba lagi.' };
  }

  return { ok: true, goalName: goal?.name || null, amount: entry.amt };
}
