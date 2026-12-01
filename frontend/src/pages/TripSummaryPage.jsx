// Gezi Özeti (Hafta 12): planın toplu görünümü, tüm günler tek haritada, gün gün tablo, dağılımlar,
// veri kalitesi uyarıları ve dışa aktarma (CSV, takvim .ics, JSON, yazdır/PDF).
// id verilirse sahibinin özeti (maliyet dahil), code verilirse herkese açık özet (maliyet yok).
import { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import RouteMap, { dayColor } from '../components/RouteMap.jsx';
import { tl } from '../components/BudgetPanel.jsx';

export const fmtMin = (m) => {
  if (m === null || m === undefined) return '—';
  const h = Math.floor(m / 60);
  const r = m % 60;
  return h ? `${h} sa${r ? ` ${r} dk` : ''}` : `${r} dk`;
};
const fmtKm = (k) => `${Number(k).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} km`;
const fmtDate = (iso) => (iso ? new Date(`${iso}T00:00:00Z`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', timeZone: 'UTC' }) : '');

function Stat({ label, value, detail }) {
  return (
    <div className="stat">
      <dt>{label}</dt>
      <dd>{value}{detail && <small>{detail}</small>}</dd>
    </div>
  );
}

// Erişilebilir yatay çubuk: değer hem çubukta hem metin olarak var (renge bağımlı değil)
function Bars({ rows, unit }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <ul className="bars">
      {rows.map((r) => (
        <li key={r.name}>
          <span className="bar-label">{r.name}</span>
          <span className="bar-track" aria-hidden="true"><span style={{ width: `${(r.count / max) * 100}%` }} /></span>
          <span className="bar-value">{r.count} {unit}{r.share !== undefined ? ` · %${r.share}` : ''}</span>
        </li>
      ))}
    </ul>
  );
}

export default function TripSummaryPage({ id, code }) {
  const [s, setS] = useState(null);
  const [error, setError] = useState('');
  const [reminder, setReminder] = useState(30);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const shared = !id;
  const back = shared ? `#/paylasim/${code}` : `#/rota/${id}`;

  useEffect(() => {
    (shared ? api.sharedSummary(code) : api.tripSummary(id)).then(setS).catch((e) => setError(e.message));
  }, [id, code, shared]);

  const exportAs = async (format) => {
    setBusy(format); setMsg(''); setError('');
    try {
      const name = shared ? await api.exportShared(code, format, reminder) : await api.exportTrip(id, format, reminder);
      setMsg(`${name} indirildi.`);
    } catch (e) { setError(e.message); } finally { setBusy(''); }
  };

  if (error && !s) return <main className="page narrow"><p className="error" role="alert">{error}</p><a href={back}>← Rotaya dön</a></main>;
  if (!s) return <main className="page"><p className="muted" role="status">Özet hazırlanıyor…</p></main>;

  const { trip, metrics: m, days, highlights: hl, cost } = s;
  return (
    <main className="page summary-page" id="ana-icerik">
      <div className="page-head">
        <div>
          <a href={back} className="link-btn back no-print">← Rotaya dön</a>
          <h1>{trip.title} · Gezi özeti</h1>
          <p className="muted">
            {trip.city} · {trip.day_count} gün
            {trip.start_date && ` · ${fmtDate(trip.start_date)}${trip.end_date !== trip.start_date ? ` – ${fmtDate(trip.end_date)}` : ''}`}
            {trip.pace && ` · ${trip.pace} tempo`}{trip.day_start && `, ${trip.day_start}–${trip.day_end}`}
          </p>
        </div>
        <button className="ghost no-print" onClick={() => window.print()}>🖨 Yazdır / PDF</button>
      </div>

      {s.warnings.length > 0 && (
        <section className="warn summary-warn" aria-label="Veri uyarıları">
          <strong>Bu özeti okurken:</strong>
          <ul>{s.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
        </section>
      )}

      <dl className="stats">
        <Stat label="Durak" value={m.stops} detail={`günde ort. ${m.avg_stops_per_day.toLocaleString('tr-TR')}`} />
        <Stat label="Planlı gün" value={`${m.planned_days}/${m.days}`} />
        <Stat label="Toplam yol" value={fmtKm(m.km)} detail={`${fmtKm(m.walk_km)} yürüyüş · ${fmtKm(m.transit_km)} toplu taşıma`} />
        <Stat label="Gezme süresi" value={fmtMin(m.visit_minutes)} detail={`+ ${fmtMin(m.travel_minutes)} yolda`} />
        <Stat label="Toplu taşıma" value={`${m.transit_rides} biniş`} />
        {cost && <Stat label="Tahmini maliyet" value={tl(cost.total)}
                       detail={`${cost.travelers} kişi${cost.limit ? ` · bütçe ${tl(cost.limit)}` : ''} · ${cost.status.label}`} />}
      </dl>

      <section className="summary-map card" aria-label="Tüm günler haritada">
        <div className="map-box"><RouteMap days={s.map_days} start={s.start} activeDay={null} /></div>
        <ul className="legend">
          {days.filter((d) => d.stops).map((d) => (
            <li key={d.day_number}><span className="swatch" style={{ background: dayColor(d.day_number) }} />{d.day_number}. gün</li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2>Gün gün</h2>
        <div className="table-scroll">
          <table className="table summary-table">
            <caption className="sr-only">Günlere göre durak, saat, yol ve süre</caption>
            <thead>
              <tr>
                <th scope="col">Gün</th><th scope="col">Duraklar</th><th scope="col">Saat</th>
                <th scope="col">Yol</th><th scope="col">Ziyaret</th>{cost && <th scope="col">Maliyet</th>}
              </tr>
            </thead>
            <tbody>
              {days.map((d) => (
                <tr key={d.day_number}>
                  <th scope="row">
                    <span className="swatch" style={{ background: dayColor(d.day_number) }} /> {d.day_number}. gün
                    {d.date && <small className="muted block">{fmtDate(d.date)}, {d.weekday}</small>}
                  </th>
                  <td>{d.stops ? d.names.join(' → ') : <span className="muted">Plan yok</span>}</td>
                  <td className="num">{d.first_start ? `${d.first_start}–${d.last_end}` : '—'}</td>
                  <td className="num">{fmtKm(d.km)}{d.transit_rides ? <small className="muted block">{d.transit_rides} biniş</small> : null}</td>
                  <td className="num">{fmtMin(d.visit_minutes)}</td>
                  {cost && <td className="num">{d.cost !== null ? tl(d.cost) : '—'}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="summary-grid">
        <section className="card">
          <h2>İlgi alanına göre</h2>
          {s.by_interest.length ? <Bars rows={s.by_interest} unit="durak" /> : <p className="muted">Durak yok.</p>}
        </section>
        <section className="card">
          <h2>Semtlere göre</h2>
          {s.by_district.length ? <Bars rows={s.by_district} unit="durak" /> : <p className="muted">Durak yok.</p>}
        </section>
        <section className="card">
          <h2>Öne çıkanlar</h2>
          <ul className="plain">
            {hl.busiest_day && <li>En dolu gün: <strong>{hl.busiest_day.day_number}. gün</strong> ({hl.busiest_day.stops} durak)</li>}
            {hl.longest_visit && <li>En uzun ziyaret: <strong>{hl.longest_visit.name}</strong> ({fmtMin(hl.longest_visit.minutes)})</li>}
            {hl.longest_leg && <li>En uzun yolculuk: {hl.longest_leg.from} → <strong>{hl.longest_leg.to}</strong> ({fmtKm(hl.longest_leg.km)}, {hl.longest_leg.mode === 'toplu-tasima' ? 'toplu taşıma' : 'yürüyüş'})</li>}
            {hl.top_interest && <li>Ağırlık: <strong>{hl.top_interest.name}</strong></li>}
            {cost && (
              <li>Maliyet: giriş {tl(cost.categories.giris)} · ulaşım {tl(cost.categories.ulasim)} · yemek {tl(cost.categories.yemek)}
                <small className="muted block">tahmini ({cost.assumptions_version})</small></li>
            )}
          </ul>
        </section>
      </div>

      <section className="card export-box no-print" aria-labelledby="export-title">
        <h2 id="export-title">Dışa aktar</h2>
        <div className="row wrap">
          <button className="ghost" disabled={!!busy} onClick={() => exportAs('csv')}>{busy === 'csv' ? 'Hazırlanıyor…' : '📊 Excel (CSV)'}</button>
          <span className="row ics-row">
            <button className="ghost" disabled={!!busy || !s.exportable.ics} onClick={() => exportAs('ics')}
                    aria-describedby={!s.exportable.ics ? 'ics-why' : undefined}>
              {busy === 'ics' ? 'Hazırlanıyor…' : '📅 Takvime ekle (.ics)'}
            </button>
            <label className="inline-label">Hatırlatma
              <select value={reminder} onChange={(e) => setReminder(Number(e.target.value))} disabled={!s.exportable.ics}>
                <option value={0}>Yok</option><option value={15}>15 dk önce</option>
                <option value={30}>30 dk önce</option><option value={60}>1 saat önce</option>
              </select>
            </label>
          </span>
          <button className="ghost" disabled={!!busy} onClick={() => exportAs('json')}>{busy === 'json' ? 'Hazırlanıyor…' : '{ } JSON'}</button>
        </div>
        {!s.exportable.ics && <p id="ics-why" className="muted small">Takvim dosyası için rotanın başlangıç tarihi ve tüm durakların saati gerekli.</p>}
        <p className="muted small">Takvim dosyası Google Takvim, Outlook ve telefon takvimine eklenebilir; her durak için seçtiğin sürede bildirim gelir.</p>
        <div aria-live="polite">
          {msg && <p className="info">{msg}</p>}
          {error && <p className="error" role="alert">{error}</p>}
        </div>
      </section>
    </main>
  );
}
