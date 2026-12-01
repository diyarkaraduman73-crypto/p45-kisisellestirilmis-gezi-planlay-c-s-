// Bütçe Optimizasyon Modülü (Hafta 11): tahmini maliyet, bütçe durumu ve sınırı aşınca öneriler.
// Yalnızca rota sahibine gösterilir (paylaşım sayfasında yok). Rakamlar sunucudan gelir; burada hesap yapılmaz.
import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';

export const tl = (n) => `${Math.round(Number(n) || 0).toLocaleString('tr-TR')} TL`;
const signature = (s) => `${s.type}:${s.from.poi_id}:${s.to?.poi_id ?? ''}`;
const STATUS_CLASS = { limitsiz: 'neutral', uygun: 'ok', sinirda: 'warn', asim: 'over' };

export default function BudgetPanel({ tripId, onApplied }) {
  const [data, setData] = useState(null);
  const [form, setForm] = useState({ limit: '', travelers: 1 });
  const [keep, setKeep] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const show = useCallback((d) => {
    setData(d);
    setForm({ limit: d.settings.limit ?? '', travelers: d.settings.travelers });
  }, []);

  useEffect(() => {
    api.tripBudget(tripId, keep).then(show).catch((e) => setError(e.message));
  }, [tripId, keep, show]);

  const run = async (fn, okMsg) => {
    setBusy(true); setError(''); setMsg('');
    try { await fn(); if (okMsg) setMsg(okMsg); } catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  const save = (e) => {
    e.preventDefault();
    run(async () => show(await api.setTripBudget(tripId, {
      limit: form.limit === '' ? null : Number(form.limit), travelers: Number(form.travelers), keep,
    })), 'Bütçe kaydedildi.');
  };

  const apply = (count) => {
    const steps = data.optimization.steps.slice(0, count).map(signature);
    if (!window.confirm(`${count} öneri uygulansın mı? Gün planı değişecek ve kişisel rehber silinecek.`)) return;
    run(async () => {
      const r = await api.applyTripBudget(tripId, steps, keep);
      show(r.budget);
      onApplied?.(r.trip);
    }, `${count} öneri uygulandı.`).catch(() => {});
  };

  if (!data) {
    return (
      <section className="budget card-lite" aria-busy="true">
        <h2>💰 Bütçe</h2>
        {error ? <p className="error" role="alert">{error}</p> : <p className="muted">Hesaplanıyor…</p>}
      </section>
    );
  }

  const { cost, optimization: opt, assumptions: a, settings } = data;
  const pct = settings.limit ? Math.min(100, Math.round((cost.total / settings.limit) * 100)) : null;

  return (
    <section className="budget card-lite" aria-labelledby="budget-title">
      <h2 id="budget-title">💰 Bütçe</h2>

      <form className="budget-form" onSubmit={save}>
        <label>Toplam bütçe (TL)
          <input type="number" min="1" step="1" inputMode="numeric" placeholder="Sınır yok"
                 value={form.limit} onChange={(e) => setForm({ ...form, limit: e.target.value })} />
        </label>
        <label>Kişi
          <input type="number" min="1" max="20" step="1" value={form.travelers}
                 onChange={(e) => setForm({ ...form, travelers: e.target.value })} />
        </label>
        <button className="ghost" disabled={busy}>Kaydet</button>
      </form>

      <div className={`budget-status ${STATUS_CLASS[cost.status.code]}`} aria-live="polite">
        <p>
          <strong>{tl(cost.total)}</strong> tahmini toplam
          {settings.limit ? <> / {tl(settings.limit)}</> : null}
          {settings.travelers > 1 && <small className="muted"> · kişi başı {tl(cost.per_person)}</small>}
        </p>
        {pct !== null && (
          <div className="meter" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}
               aria-label="Bütçenin kullanılan kısmı">
            <span style={{ width: `${pct}%` }} />
          </div>
        )}
        <p className="status-label">{cost.status.label}</p>
      </div>

      <dl className="budget-cats">
        {Object.entries(cost.categories).map(([k, v]) => (
          <div key={k}><dt>{a.category_labels[k]}</dt><dd>{tl(v)}</dd></div>
        ))}
      </dl>
      <details>
        <summary>Gün gün</summary>
        <ul className="budget-days">
          {cost.days.map((d) => <li key={d.day_number}><span>{d.day_number}. gün</span><span>{tl(d.total)}</span></li>)}
        </ul>
      </details>

      {opt.steps.length > 0 && (
        <div className="budget-steps">
          <h3>Bütçeye indirmek için öneriler</h3>
          <p className="muted small">
            Öneriler sırayla birbirine bağlı: her biri bir öncekinin uygulandığı plana göre hesaplandı.
            {opt.reachable ? ` Hepsi uygulanınca toplam ${tl(opt.total_after)} olur.` : ` Hepsi uygulansa bile toplam ${tl(opt.total_after)}; sınırı yükseltmeyi veya kişi sayısını gözden geçirmeyi düşün.`}
          </p>
          <ol>
            {opt.steps.map((s) => (
              <li key={signature(s)}>
                <span className={`step-type ${s.type}`}>{s.type === 'degistir' ? 'Değiştir' : 'Çıkar'}</span>
                <small className="muted"> · {s.day_number}. gün</small>
                <p>{s.text}</p>
                <div className="row">
                  <button className="ghost" disabled={busy} onClick={() => apply(s.step)}>
                    {s.step === 1 ? 'Uygula' : `İlk ${s.step} öneriyi uygula`}
                  </button>
                  <button className="link-btn" disabled={busy} onClick={() => setKeep((k) => [...k, s.from.poi_id])}
                          title="Bu durağa dokunmadan yeni öneri iste">“{s.from.name}” kalsın</button>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}
      {keep.length > 0 && (
        <p className="small">
          Korunanlar: {keep.length} durak · <button className="link-btn" onClick={() => setKeep([])}>Temizle</button>
        </p>
      )}

      {msg && <p className="info" role="status">{msg}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      <p className="muted small">
        Tahminidir: giriş ücreti mekânın fiyat seviyesinden, toplu taşıma {a.transitFare.toLocaleString('tr-TR')} TL/biniş,
        günde bir öğle yemeği bütçe tercihine göre ({a.version}). Gitmeden güncel ücretleri kontrol et.
      </p>
    </section>
  );
}
