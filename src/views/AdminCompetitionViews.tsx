import React, { useEffect, useState } from 'react';
import {
  AgeCategory,
  Athlete,
  Heat,
  HeatLane,
  RaceNumber,
  Registration,
  RegItem,
  SwimEvent,
} from '../types';
import {
  calculateAge,
  downloadPDFElement,
  formatDate,
  generateSplitTimes,
  parseSwimTime,
} from '../utils/helpers';

// =========================================================================
// ADMIN HEATS (BUKU ACARA & RUNDOWN) VIEW
// =========================================================================
export const AdminHeatsView: React.FC<{
  event: SwimEvent;
  evHeats: Heat[];
  evHeatLanes: HeatLane[];
  evRaces: RaceNumber[];
  evCats: AgeCategory[];
  evRegs: Registration[];
  regItems: RegItem[];
  athletes: Athlete[];
  rundownStart: string;
  rundownGap: number;
  canManageEventSettings: boolean;
  onChangeRundownStart: (val: string) => void;
  onChangeRundownGap: (val: number) => void;
  onGenerateHeats: () => Promise<void>;
  showToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
}> = ({
  event,
  evHeats,
  evHeatLanes,
  evRaces,
  evCats,
  evRegs,
  regItems,
  athletes,
  rundownStart,
  rundownGap,
  canManageEventSettings,
  onChangeRundownStart,
  onChangeRundownGap,
  onGenerateHeats,
  showToast,
}) => {
  const [generating, setGenerating] = useState(false);
  const maxLanes = event.lanes || 8;

  const sortedHeats = [...evHeats].sort(
    (a, b) =>
      a.race_id.localeCompare(b.race_id) ||
      (a.heat_no === 'FINAL' ? 99 : Number(a.heat_no)) -
        (b.heat_no === 'FINAL' ? 99 : Number(b.heat_no))
  );

  const racesGroup = [...new Set(sortedHeats.map((h) => h.race_id))].sort((a, b) => {
    const rnA = evRaces.find((r) => r.id === a);
    const rnB = evRaces.find((r) => r.id === b);
    return (rnA?.order || 0) - (rnB?.order || 0);
  });

  // Pre-compute rundown schedule
  const currentRundownTime = new Date(`2026-01-01T${rundownStart || '08:00'}:00`);
  const raceSections = racesGroup.map((rId, index) => {
    if (index > 0 && rundownGap > 0) {
      currentRundownTime.setMinutes(currentRundownTime.getMinutes() + rundownGap);
    }
    const rn = evRaces.find((r) => r.id === rId);
    const cat = evCats.find((c) => c.id === rn?.catId);
    const rHeats = sortedHeats.filter((h) => h.race_id === rId);
    const dist = Number(rn?.distance || 50);
    const heatDuration = dist >= 200 ? 5 : dist >= 100 ? 3 : 2;

    const orderedGroup = [
      ...rHeats.filter((h) => h.round === 'Penyisihan'),
      ...rHeats.filter((h) => h.round === 'Final'),
    ].map((h) => {
      const timeString = currentRundownTime.toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      });
      currentRundownTime.setMinutes(currentRundownTime.getMinutes() + heatDuration);
      return { heat: h, timeString };
    });

    return { rId, rn, cat, orderedGroup };
  });

  // Club participant list
  const validRegs = evRegs.filter((r) => r.status_bayar === 'Lunas');
  const validRegIds = new Set(validRegs.map((r) => r.id));
  const validItems = regItems.filter((ri) => validRegIds.has(ri.regId));
  const athleteRacesMap: Record<string, number[]> = {};
  validItems.forEach((ri) => {
    const reg = validRegs.find((r) => r.id === ri.regId);
    if (!reg) return;
    const rn = evRaces.find((r) => r.id === ri.raceNumberId);
    if (!rn) return;
    if (!athleteRacesMap[reg.atlet_id]) athleteRacesMap[reg.atlet_id] = [];
    athleteRacesMap[reg.atlet_id].push(rn.order);
  });

  const clubGroups: Record<
    string,
    { name: string; gender: string; birthYear: string; races: string }[]
  > = {};
  Object.keys(athleteRacesMap).forEach((athId) => {
    const ath = athletes.find((a) => a.id === athId);
    if (!ath) return;
    const clubName = (ath.klub || 'TANPA KLUB').toUpperCase();
    if (!clubGroups[clubName]) clubGroups[clubName] = [];
    clubGroups[clubName].push({
      name: ath.nama,
      gender: ath.gender === 'Putra' ? 'L' : 'P',
      birthYear: ath.tgl_lahir ? ath.tgl_lahir.split('-')[0] : '-',
      races: athleteRacesMap[athId]
        .sort((a, b) => a - b)
        .map((o) => `#${o}`)
        .join(', '),
    });
  });
  const sortedClubs = Object.keys(clubGroups).sort();

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      await onGenerateHeats();
    } finally {
      setGenerating(false);
    }
  };

  return (
    <>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 no-print">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-orange-600">
            {event.name}
          </span>
          <h1 className="text-2xl font-black text-sky-950">Cetak Buku Acara &amp; Rundown</h1>
          <p className="text-sm text-slate-600">
            Otomatis mengurutkan Seed Time (perenang unggulan di seri terakhir &amp; lintasan
            tengah).
          </p>
        </div>
        <button
          onClick={() =>
            downloadPDFElement(
              'print-area-heats',
              `Buku_Acara_${event.name.replace(/\s+/g, '_')}`,
              showToast
            )
          }
          className="btn-orange px-5 py-3 rounded-xl text-sm font-extrabold transition flex items-center gap-2 cursor-pointer"
        >
          <i className="fas fa-file-pdf"></i> Download PDF Buku Acara
        </button>
      </div>

      <div className="sport-card p-6 rounded-3xl mb-6 flex flex-col md:flex-row items-stretch md:items-end justify-between gap-4 no-print">
        <div className="flex flex-wrap items-end gap-4">
          <div className="w-36">
            <label className="block text-xs font-extrabold text-sky-800 uppercase mb-1.5">
              <i className="far fa-clock text-orange-500"></i> Jam Mulai
            </label>
            <input
              type="time"
              value={rundownStart || '08:00'}
              onChange={(e) => onChangeRundownStart(e.target.value)}
              className="w-full p-3 bg-sky-50 border border-sky-200 rounded-xl font-bold text-sm text-sky-950 outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div className="w-36">
            <label className="block text-xs font-extrabold text-sky-800 uppercase mb-1.5">
              <i className="fas fa-hourglass-half text-emerald-500"></i> Jeda (Mnt)
            </label>
            <input
              type="number"
              value={rundownGap}
              min={0}
              onChange={(e) => onChangeRundownGap(parseInt(e.target.value, 10) || 0)}
              title="Jeda istirahat antar Acara (Nomor Lomba)"
              className="w-full p-3 bg-sky-50 border border-sky-200 rounded-xl font-bold text-sm text-sky-950 outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>
        {canManageEventSettings && (
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="btn-blue px-6 py-3 rounded-xl font-extrabold text-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <i className={`fas ${generating ? 'fa-spinner fa-spin' : 'fa-magic'}`}></i>{' '}
            {generating ? 'Menyusun Seri...' : `Generate Seri Baru (${event.lanes} Lintasan)`}
          </button>
        )}
      </div>

      <div
        id="print-area-heats"
        className="bg-white p-8 md:p-10 rounded-none md:rounded-3xl border-0 md:border border-sky-100 shadow-none md:shadow-sm"
      >
        <div className="text-center mb-6 font-sans">
          <h1 className="text-xl font-bold text-slate-900 uppercase">{event.name}</h1>
          <p className="text-[13px] text-slate-800 uppercase mt-0.5">{event.location}</p>
          <p className="text-[13px] text-slate-800 uppercase mt-0.5">{formatDate(event.date)}</p>
          <h2 className="text-2xl font-bold text-slate-900 mt-4 tracking-widest">BUKU ACARA</h2>
        </div>

        {sortedHeats.length === 0 ? (
          <div className="p-12 text-center bg-sky-50/60 border-2 border-dashed border-sky-200 rounded-2xl text-slate-500">
            <div className="w-16 h-16 bg-white shadow text-sky-500 rounded-2xl flex items-center justify-center mx-auto mb-4 text-2xl">
              <i className="fas fa-water"></i>
            </div>
            <h3 className="text-base font-extrabold text-sky-950">
              Belum Ada Seri Terbentuk pada {event.name}
            </h3>
            <p className="text-xs mt-1">
              Pastikan peserta sudah berstatus Lunas, lalu klik tombol Generate Seri Baru.
            </p>
          </div>
        ) : (
          raceSections.map(({ rId, rn, cat, orderedGroup }) => {
            const rcName = rn?.isRelay
              ? rn.name.toUpperCase()
              : `${rn?.distance || 50}M ${(rn?.stroke || 'BEBAS').toUpperCase()}`;
            return (
              <div key={rId} className="mb-6 page-break-inside-avoid w-full font-sans">
                <div className="flex justify-between items-end border-b-2 border-slate-800 pb-1 mb-2">
                  <div className="text-lg font-bold text-slate-900 w-1/4">
                    Acara {rn?.order || '-'}
                  </div>
                  <div className="text-base font-bold text-slate-900 uppercase tracking-widest text-center w-2/4">
                    {rcName} {rn?.gender}
                  </div>
                  <div className="text-base font-bold text-slate-900 uppercase text-right w-1/4">
                    {cat?.name || '-'}
                  </div>
                </div>
                {orderedGroup.map(({ heat: h, timeString }) => {
                  const lanes = evHeatLanes.filter((l) => l.heat_id === h.id);
                  const rows = Array.from({ length: maxLanes }, (_, idx) => idx + 1);
                  return (
                    <div key={h.id} className="mb-4 page-break-inside-avoid w-full font-sans">
                      <div className="font-semibold text-xs text-slate-800 mb-0.5 flex justify-between">
                        <span>{h.heat_no === 'FINAL' ? 'FINAL' : `Seri ${h.heat_no}`}</span>
                        <span className="text-xs text-slate-500 font-normal">
                          Est: {timeString}
                        </span>
                      </div>
                      <table className="w-full text-xs text-left border-collapse border-slate-800">
                        <thead>
                          <tr className="border-t-2 border-b-2 border-slate-800 text-slate-900">
                            <th className="py-1 px-2 w-10 text-center font-bold">Lint</th>
                            <th className="py-1 px-2 font-bold">Nama Lengkap Atlet / Tim</th>
                            <th className="py-1 px-2 w-16 text-center font-bold">Lahir</th>
                            <th className="py-1 px-2 w-1/3 font-bold">Tim/ Club</th>
                            <th className="py-1 px-2 w-20 text-center font-bold">Prestasi</th>
                            <th className="py-1 px-2 w-24 text-center font-bold">Hasil</th>
                          </tr>
                        </thead>
                        <tbody className="text-slate-800">
                          {rows.map((laneNum) => {
                            const l = lanes.find((x) => x.nomor_lintasan === laneNum);
                            const ath = l?.atlet_id
                              ? athletes.find((a) => a.id === l.atlet_id)
                              : null;
                            const birthYear = ath?.tgl_lahir ? ath.tgl_lahir.split('-')[0] : '-';
                            const seedStr = ath ? l?.seed_time || 'NT' : '-';
                            return (
                              <tr key={laneNum} className="border-b border-slate-300">
                                <td className="py-1.5 px-2 text-center text-slate-800">
                                  {laneNum}
                                </td>
                                <td className="py-1.5 px-2 text-slate-900 uppercase">
                                  <div>{ath?.nama || '-'}</div>
                                  {l?.relay_members && l.relay_members.length > 0 && (
                                    <div className="text-[10px] text-slate-600 font-normal mt-0.5">
                                      ({l.relay_members.join(', ')})
                                    </div>
                                  )}
                                </td>
                                <td className="py-1.5 px-2 text-center text-slate-800">
                                  {birthYear}
                                </td>
                                <td className="py-1.5 px-2 text-slate-800 uppercase">
                                  {ath?.klub || '-'}
                                </td>
                                <td className="py-1.5 px-2 text-center text-slate-800 font-mono">
                                  {seedStr}
                                </td>
                                <td className="py-1.5 px-2"></td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  );
                })}
              </div>
            );
          })
        )}

        {sortedClubs.length > 0 && sortedHeats.length > 0 && (
          <div style={{ pageBreakBefore: 'always' }} className="pt-8 font-sans">
            <div className="text-center mb-6 border-b-4 border-slate-900 pb-4">
              <h2 className="text-xl font-bold text-slate-900 uppercase tracking-widest">
                DAFTAR PESERTA PER KLUB / TIM
              </h2>
              <p className="text-[13px] text-slate-800 uppercase mt-0.5">{event.name}</p>
            </div>
            {sortedClubs.map((club) => {
              const clubAthletes = [...clubGroups[club]].sort((a, b) =>
                a.name.localeCompare(b.name)
              );
              return (
                <div key={club} className="mb-6 page-break-inside-avoid">
                  <h3 className="font-bold text-sm text-slate-900 bg-slate-200 px-3 py-1.5 border-l-4 border-slate-800 mb-2">
                    {club} ({clubAthletes.length} Atlet)
                  </h3>
                  <table className="w-full text-xs text-left border-collapse border-slate-800 mb-2">
                    <thead>
                      <tr className="border-b-2 border-slate-800 text-slate-900">
                        <th className="py-1 px-2 w-10 text-center font-bold">No</th>
                        <th className="py-1 px-2 font-bold">Nama Lengkap Atlet / Tim</th>
                        <th className="py-1 px-2 w-12 text-center font-bold">L/P</th>
                        <th className="py-1 px-2 w-16 text-center font-bold">Lahir</th>
                        <th className="py-1 px-2 w-1/3 font-bold">Nomor Acara</th>
                      </tr>
                    </thead>
                    <tbody className="text-slate-800 divide-y divide-slate-300">
                      {clubAthletes.map((a, i) => (
                        <tr key={`${club}-${i}`}>
                          <td className="py-1 px-2 text-center">{i + 1}</td>
                          <td className="py-1 px-2 font-semibold uppercase">{a.name}</td>
                          <td className="py-1 px-2 text-center">{a.gender}</td>
                          <td className="py-1 px-2 text-center">{a.birthYear}</td>
                          <td className="py-1 px-2 font-mono text-[11px] font-bold">{a.races}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
};

// =========================================================================
// ADMIN RESULTS (INPUT WAKTU & BUKU HASIL) VIEW
// =========================================================================
export const AdminResultsView: React.FC<{
  event: SwimEvent;
  evHeats: Heat[];
  evHeatLanes: HeatLane[];
  evRaces: RaceNumber[];
  evCats: AgeCategory[];
  athletes: Athlete[];
  rundownStart: string;
  rundownGap: number;
  resultViewMode: 'input' | 'book';
  canManageEventSettings: boolean;
  onSetResultViewMode: (mode: 'input' | 'book') => void;
  onSaveTime: (
    laneId: string,
    waktu: string,
    status: 'Finish' | 'DNS' | 'DNF' | 'DSQ'
  ) => Promise<void>;
  onGenerateFinalHeat: (raceId: string, evId: string) => Promise<void>;
  showToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
}> = ({
  event,
  evHeats,
  evHeatLanes,
  evRaces,
  evCats,
  athletes,
  rundownStart,
  rundownGap,
  resultViewMode,
  canManageEventSettings,
  onSetResultViewMode,
  onSaveTime,
  onGenerateFinalHeat,
  showToast,
}) => {
  const [timeDrafts, setTimeDrafts] = useState<Record<string, string>>({});
  const [statusDrafts, setStatusDrafts] = useState<
    Record<string, 'Finish' | 'DNS' | 'DNF' | 'DSQ'>
  >({});

  useEffect(() => {
    const tMap: Record<string, string> = {};
    const sMap: Record<string, 'Finish' | 'DNS' | 'DNF' | 'DSQ'> = {};
    evHeatLanes.forEach((l) => {
      tMap[l.id] = l.waktu || '';
      sMap[l.id] = l.status_hasil || 'Finish';
    });
    setTimeDrafts(tMap);
    setStatusDrafts(sMap);
  }, [evHeatLanes]);

  const sortedHeats = [...evHeats].sort(
    (a, b) =>
      a.race_id.localeCompare(b.race_id) ||
      (a.heat_no === 'FINAL' ? 99 : Number(a.heat_no)) -
        (b.heat_no === 'FINAL' ? 99 : Number(b.heat_no))
  );

  const racesGroup = [...new Set(sortedHeats.map((h) => h.race_id))].sort((a, b) => {
    const rnA = evRaces.find((r) => r.id === a);
    const rnB = evRaces.find((r) => r.id === b);
    return (rnA?.order || 0) - (rnB?.order || 0);
  });

  const calculateRankMap = (lanesToRank: HeatLane[]) => {
    const ranked = [...lanesToRank]
      .filter(
        (l) =>
          l.atlet_id &&
          (!l.status_hasil || l.status_hasil === 'Finish') &&
          parseSwimTime(l.waktu) < Infinity
      )
      .sort((a, b) => parseSwimTime(a.waktu) - parseSwimTime(b.waktu));
    const rMap: Record<string, number> = {};
    ranked.forEach((l, idx) => {
      rMap[l.id] = idx + 1;
    });
    return rMap;
  };

  const sortByHeatAndLane = (a: HeatLane, b: HeatLane) => {
    const hA = sortedHeats.find((h) => h.id === a.heat_id);
    const hB = sortedHeats.find((h) => h.id === b.heat_id);
    const numA = hA?.heat_no === 'FINAL' ? 999 : Number(hA?.heat_no) || 0;
    const numB = hB?.heat_no === 'FINAL' ? 999 : Number(hB?.heat_no) || 0;
    if (numA !== numB) return numA - numB;
    return (Number(a.nomor_lintasan) || 0) - (Number(b.nomor_lintasan) || 0);
  };

  const renderTableRows = (
    lanes: HeatLane[],
    rankMap: Record<string, number>,
    isFinalRound: boolean,
    allRaceLanes: HeatLane[]
  ) =>
    lanes.map((l) => {
      const ath = l.atlet_id ? athletes.find((a) => a.id === l.atlet_id) : null;
      const hDoc = sortedHeats.find((h) => h.id === l.heat_id);
      const rk = rankMap[l.id];

      const heatLanes = allRaceLanes.filter((x) => x.heat_id === l.heat_id);
      const heatRankMap = calculateRankMap(heatLanes);
      const hRank = heatRankMap[l.id];

      if (!ath) {
        return (
          <tr key={l.id}>
            <td className="p-3.5 font-bold text-slate-400 text-xs">
              {hDoc?.heat_no === 'FINAL' ? 'FINAL' : `Seri ${hDoc?.heat_no}`}
              <br />
              Lint {l.nomor_lintasan}
            </td>
            <td className="p-3.5 text-slate-400 italic">KOSONG</td>
            <td colSpan={5}></td>
          </tr>
        );
      }

      return (
        <tr key={l.id} className="hover:bg-sky-50/40 transition">
          <td className="p-3.5 font-bold text-slate-700 text-xs">
            {hDoc?.heat_no === 'FINAL' ? 'FINAL' : `Seri ${hDoc?.heat_no}`}
            <br />
            <span className="text-sky-600 font-extrabold">Lint {l.nomor_lintasan}</span>
          </td>
          <td className="p-3.5">
            <div className="font-extrabold text-sky-950">{ath.nama}</div>
            <div className="text-[11px] text-slate-500">
              {ath.klub || '-'} • Seed: <span className="font-mono">{l.seed_time || 'NT'}</span>
            </div>
            {l.relay_members && l.relay_members.length > 0 && (
              <div className="text-[10px] text-orange-600 font-bold mt-0.5">
                <i className="fas fa-users"></i> {l.relay_members.join(', ')}
              </div>
            )}
          </td>
          <td className="p-3.5">
            <input
              type="text"
              value={timeDrafts[l.id] ?? ''}
              onChange={(e) => setTimeDrafts((prev) => ({ ...prev, [l.id]: e.target.value }))}
              placeholder="00:34.50"
              maxLength={32}
              className="w-full p-2 bg-sky-50 border border-sky-200 rounded-xl font-mono text-sm font-extrabold outline-none focus:ring-2 focus:ring-orange-500 focus:bg-white transition"
            />
          </td>
          <td className="p-3.5">
            <select
              value={statusDrafts[l.id] || 'Finish'}
              onChange={(e) =>
                setStatusDrafts((prev) => ({
                  ...prev,
                  [l.id]: e.target.value as 'Finish' | 'DNS' | 'DNF' | 'DSQ',
                }))
              }
              className="w-full p-2 bg-sky-50 border border-sky-200 rounded-xl text-xs font-bold outline-none"
            >
              <option value="Finish">Finish</option>
              <option value="DNS">DNS</option>
              <option value="DNF">DNF</option>
              <option value="DSQ">DSQ</option>
            </select>
          </td>
          <td className="p-3.5 text-center">
            {l.status_hasil && l.status_hasil !== 'Finish' ? (
              '-'
            ) : hRank ? (
              <span className="font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded text-[11px]">
                Juara Seri #{hRank}
              </span>
            ) : (
              <span className="text-slate-400 text-xs">-</span>
            )}
          </td>
          <td className="p-3.5 text-center">
            {l.status_hasil && l.status_hasil !== 'Finish' ? (
              <span className="px-2.5 py-1 bg-rose-50 text-rose-600 rounded font-bold text-xs">
                {l.status_hasil}
              </span>
            ) : isFinalRound ? (
              rk === 1 ? (
                <span className="px-3 py-1 bg-amber-100 text-amber-800 border border-amber-300 rounded-full font-extrabold text-xs shadow-sm">
                  <i className="fas fa-trophy text-amber-500 mr-1"></i>Emas (1)
                </span>
              ) : rk === 2 ? (
                <span className="px-3 py-1 bg-slate-200 text-slate-700 border border-slate-300 rounded-full font-bold text-xs shadow-sm">
                  <i className="fas fa-medal text-slate-500 mr-1"></i>Perak (2)
                </span>
              ) : rk === 3 ? (
                <span className="px-3 py-1 bg-orange-100 text-orange-800 border border-orange-300 rounded-full font-bold text-xs shadow-sm">
                  <i className="fas fa-medal text-orange-500 mr-1"></i>Perunggu (3)
                </span>
              ) : rk ? (
                <span className="font-bold text-slate-500 text-xs">Peringkat {rk}</span>
              ) : (
                <span className="text-slate-400 text-xs">-</span>
              )
            ) : rk && rk <= (event.lanes || 8) ? (
              <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded font-bold text-xs">
                <i className="fas fa-check-circle mr-1"></i>Lolos ({rk})
              </span>
            ) : rk ? (
              <span className="font-bold text-slate-400 text-xs">#{rk}</span>
            ) : (
              <span className="text-slate-400 text-xs">-</span>
            )}
          </td>
          <td className="p-3.5 text-right no-print">
            <button
              onClick={() =>
                onSaveTime(l.id, (timeDrafts[l.id] || '').trim(), statusDrafts[l.id] || 'Finish')
              }
              className="btn-green px-3.5 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer"
            >
              <i className="fas fa-save"></i>
            </button>
          </td>
        </tr>
      );
    });

  // Official book data
  const currentClock = new Date(`2026-01-01T${rundownStart || '08:00'}:00`);
  const formattedEventDateUpper = event.date
    ? new Date(event.date)
        .toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
        .toUpperCase()
    : '-';

  const officialBookSections = racesGroup.map((rId, index) => {
    if (index > 0 && rundownGap > 0) {
      currentClock.setMinutes(currentClock.getMinutes() + rundownGap);
    }
    const rn = evRaces.find((r) => r.id === rId);
    const cat = evCats.find((c) => c.id === rn?.catId);
    const rHeats = sortedHeats.filter((h) => h.race_id === rId);
    const allRaceLanes = evHeatLanes.filter((l) => l.race_id === rId && l.atlet_id);

    const timeStamp = currentClock
      .toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
      .replace('.', ':');
    const dist = Number(rn?.distance || 50);
    const heatDur = dist >= 200 ? 5 : dist >= 100 ? 3 : 2;
    currentClock.setMinutes(currentClock.getMinutes() + rHeats.length * heatDur);

    const isPrelim = rn?.system === 'Prelims & Finals';
    const prelimHeatIds = rHeats.filter((h) => h.round === 'Penyisihan').map((h) => h.id);
    const finalHeat = rHeats.find((h) => h.round === 'Final');

    const athleteMap: Record<
      string,
      {
        atlet_id: string;
        seedTime: string;
        relayMembers: string[];
        prelimTime: string;
        finalTime: string;
        status_hasil: string;
      }
    > = {};

    allRaceLanes.forEach((l) => {
      if (!l.atlet_id) return;
      if (!athleteMap[l.atlet_id]) {
        athleteMap[l.atlet_id] = {
          atlet_id: l.atlet_id,
          seedTime: l.seed_time || 'NT',
          relayMembers: l.relay_members || [],
          prelimTime: '',
          finalTime: '',
          status_hasil: l.status_hasil || 'Finish',
        };
      }
      if (isPrelim) {
        if (prelimHeatIds.includes(l.heat_id)) {
          athleteMap[l.atlet_id].prelimTime = l.waktu || '';
          if (l.status_hasil && l.status_hasil !== 'Finish') {
            athleteMap[l.atlet_id].status_hasil = l.status_hasil;
          }
        }
        if (finalHeat && l.heat_id === finalHeat.id) {
          athleteMap[l.atlet_id].finalTime = l.waktu || '';
          athleteMap[l.atlet_id].status_hasil = l.status_hasil || 'Finish';
        }
      } else {
        athleteMap[l.atlet_id].finalTime = l.waktu || '';
        athleteMap[l.atlet_id].status_hasil = l.status_hasil || 'Finish';
      }
    });

    const rowsData = Object.values(athleteMap)
      .map((item) => {
        const effectiveTime = item.finalTime || item.prelimTime || '';
        const ms = item.status_hasil === 'Finish' ? parseSwimTime(effectiveTime) : Infinity;
        return { ...item, effectiveTime, ms };
      })
      .sort((a, b) => {
        if (a.ms !== b.ms) return a.ms - b.ms;
        if (a.status_hasil === 'Finish' && b.status_hasil !== 'Finish') return -1;
        if (a.status_hasil !== 'Finish' && b.status_hasil === 'Finish') return 1;
        return 0;
      });

    let shortKu = 'OPEN';
    if (cat?.name) {
      const matchKu = cat.name.match(/^(KU\s*\d+|KU\s*[A-Za-z0-9]+)/i);
      shortKu = matchKu ? matchKu[1].toUpperCase() : cat.name.split('(')[0].trim().toUpperCase();
    }

    const strokeUpper = (rn?.stroke || 'BEBAS').toUpperCase();
    const strokeLabel =
      strokeUpper.includes('GAYA') ||
      strokeUpper.includes('KICKING') ||
      strokeUpper.includes('FINS') ||
      strokeUpper.includes('PAPAN')
        ? strokeUpper
        : `GAYA ${strokeUpper}`;
    const raceTitleUpper = rn?.isRelay
      ? `${rn.name.toUpperCase()} ${(rn?.gender || '').toUpperCase()}, LCM`
      : `${rn?.distance || 50} M ${strokeLabel} ${(rn?.gender || 'PUTRA').toUpperCase()}, LCM`;

    return { rId, rn, dist, timeStamp, isPrelim, shortKu, raceTitleUpper, rowsData };
  });

  return (
    <>
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6 no-print">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-orange-600">
            {event.name}
          </span>
          <h1 className="text-2xl font-black text-sky-950">Hasil Perlombaan &amp; Buku Hasil</h1>
          <p className="text-sm text-slate-600">
            Input waktu perlombaan atau unduh Buku Hasil Resmi untuk event <b>{event.name}</b>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="bg-sky-100 p-1 rounded-xl flex items-center text-xs font-extrabold">
            <button
              onClick={() => onSetResultViewMode('input')}
              className={`px-3.5 py-2 rounded-lg transition cursor-pointer ${
                resultViewMode !== 'book'
                  ? 'bg-white text-sky-700 shadow-sm'
                  : 'text-sky-700/70 hover:text-sky-950'
              }`}
            >
              <i className="fas fa-keyboard mr-1"></i> Input Waktu
            </button>
            <button
              onClick={() => onSetResultViewMode('book')}
              className={`px-3.5 py-2 rounded-lg transition cursor-pointer ${
                resultViewMode === 'book'
                  ? 'bg-white text-sky-700 shadow-sm'
                  : 'text-sky-700/70 hover:text-sky-950'
              }`}
            >
              <i className="fas fa-book-open mr-1"></i> Pratinjau Buku Hasil
            </button>
          </div>
          <button
            onClick={() => {
              onSetResultViewMode('book');
              setTimeout(() => {
                downloadPDFElement(
                  'print-area-official-results',
                  `Buku_Hasil_${event.name.replace(/\s+/g, '_')}`,
                  showToast
                );
              }, 250);
            }}
            className="btn-orange px-4 py-2.5 rounded-xl text-xs font-extrabold transition flex items-center gap-2 cursor-pointer"
          >
            <i className="fas fa-file-pdf"></i> Download PDF Buku Hasil
          </button>
        </div>
      </div>

      {resultViewMode === 'book' ? (
        <div
          id="print-area-official-results"
          className="bg-white p-6 md:p-10 rounded-none md:rounded-3xl border-0 md:border border-sky-100 shadow-none md:shadow-sm max-w-5xl mx-auto"
        >
          <div className="text-center border-b border-transparent pb-2 mb-6 font-sans">
            <h1 className="text-base md:text-lg font-medium text-slate-900">{event.name}</h1>
            <p className="text-xs md:text-sm text-slate-800 mt-0.5">{event.location}</p>
            <p className="text-xs text-slate-800 mt-0.5 uppercase">{formattedEventDateUpper}</p>
            <h2 className="text-base md:text-lg font-bold text-slate-900 mt-2 tracking-wide uppercase font-serif">
              HASIL PERLOMBAAN
            </h2>
          </div>

          {sortedHeats.length === 0 ? (
            <div className="p-12 text-center text-slate-400">
              Belum ada data hasil perlombaan untuk ditampilkan.
            </div>
          ) : (
            officialBookSections.map((sec) => {
              let rankCounter = 1;
              return (
                <div
                  key={sec.rId}
                  className="mb-8 page-break-inside-avoid font-sans text-slate-900"
                >
                  <div className="flex justify-between items-end border-b-[3px] border-double border-slate-900 pb-0.5 mb-1">
                    <div className="w-1/3">
                      <div className="text-base md:text-lg font-bold font-serif leading-tight">
                        Acara {sec.rn?.order || '-'}
                      </div>
                      <div className="text-[11px] font-bold text-slate-900">
                        {formattedEventDateUpper} &nbsp; {sec.timeStamp}
                      </div>
                    </div>
                    <div className="w-1/3 text-center text-xs md:text-sm font-medium uppercase pb-0.5">
                      {sec.raceTitleUpper}
                    </div>
                    <div className="w-1/3 text-right text-sm md:text-base font-normal uppercase pb-0.5">
                      AKHIR
                    </div>
                  </div>

                  <table className="w-full text-[11px] text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-800">
                        <th className="py-1 px-1 w-8 text-center font-normal">Pos</th>
                        <th className="py-1 px-1 w-14 font-normal">ID</th>
                        <th className="py-1 px-1 font-normal">Nama Atlet</th>
                        <th className="py-1 px-1 w-10 text-center font-normal">Ket</th>
                        <th className="py-1 px-1 w-16 text-center font-normal">Lahir</th>
                        <th className="py-1 px-2 w-14 text-center font-normal">KU</th>
                        <th className="py-1 px-2 font-normal">Nama Tim</th>
                        <th className="py-1 px-2 w-16 text-right font-normal">Prestasi</th>
                        <th className="py-1 px-2 w-16 text-right font-normal">Penyisihan</th>
                        <th className="py-1 px-1 w-16 text-right font-normal">Akhir</th>
                      </tr>
                      <tr className="text-slate-800">
                        <td colSpan={2} className="py-1 px-1 text-[10px]">
                          Limit Perlombaan
                        </td>
                        <td colSpan={8} className="py-1 px-1 text-[10px]">
                          NO LIMIT ({sec.shortKu})
                        </td>
                      </tr>
                    </thead>
                    <tbody>
                      {sec.rowsData.map((row) => {
                        const ath = athletes.find((a) => a.id === row.atlet_id);
                        if (!ath) return null;
                        let numId = 10000;
                        for (let c = 0; c < ath.id.length; c++) {
                          numId += ath.id.charCodeAt(c) * (c + 13);
                        }
                        numId = (numId % 89999) + 10000;

                        const birthYear = ath.tgl_lahir ? ath.tgl_lahir.split('-')[0] : '-';
                        const age = calculateAge(ath.tgl_lahir, event.date);
                        const lahirStr = birthYear !== '-' ? `${birthYear} (${age})` : '-';
                        const isFinished =
                          (!row.status_hasil || row.status_hasil === 'Finish') &&
                          row.ms < Infinity;
                        const posRank = isFinished ? rankCounter++ : null;
                        const splitText = isFinished
                          ? generateSplitTimes(row.effectiveTime, sec.dist)
                          : '';
                        const akhirStr = isFinished
                          ? row.effectiveTime
                          : row.status_hasil !== 'Finish'
                            ? row.status_hasil
                            : '-';

                        return (
                          <tr key={row.atlet_id} className="align-top">
                            <td className="pt-1.5 pb-0.5 px-1 text-center">
                              {!isFinished ? (
                                <span className="text-[11px] font-bold text-rose-600">
                                  {row.status_hasil !== 'Finish' ? row.status_hasil : '-'}
                                </span>
                              ) : posRank !== null && posRank <= 3 ? (
                                <span className="text-emerald-700 font-bold text-sm leading-none">
                                  {posRank}
                                </span>
                              ) : (
                                <span className="text-slate-800 font-normal text-xs">
                                  {posRank}
                                </span>
                              )}
                            </td>
                            <td className="pt-1.5 pb-0.5 px-1 text-slate-900">{numId}</td>
                            <td className="pt-1.5 pb-0.5 px-1 font-medium text-slate-900 uppercase">
                              <div>{ath.nama}</div>
                              {row.relayMembers && row.relayMembers.length > 0 && (
                                <div className="text-[10px] text-slate-700 font-normal">
                                  Anggota: {row.relayMembers.join(', ')}
                                </div>
                              )}
                              {splitText && (
                                <div className="text-[10px] text-slate-600 font-normal tracking-tight mt-0.5">
                                  {splitText}
                                </div>
                              )}
                            </td>
                            <td className="pt-1.5 pb-0.5 px-1 text-center text-slate-700">
                              {row.status_hasil !== 'Finish' ? row.status_hasil : ''}
                            </td>
                            <td className="pt-1.5 pb-0.5 px-1 text-center text-slate-900 whitespace-nowrap">
                              {lahirStr}
                            </td>
                            <td className="pt-1.5 pb-0.5 px-2 text-center text-slate-900">
                              {sec.shortKu}
                            </td>
                            <td className="pt-1.5 pb-0.5 px-2 text-slate-900 uppercase">
                              {ath.klub || '-'}
                            </td>
                            <td className="pt-1.5 pb-0.5 px-2 text-right text-slate-900 whitespace-nowrap">
                              {row.seedTime || 'NT'}
                            </td>
                            <td className="pt-1.5 pb-0.5 px-2 text-right text-slate-900 whitespace-nowrap">
                              {sec.isPrelim ? row.prelimTime || '' : ''}
                            </td>
                            <td className="pt-1.5 pb-0.5 px-1 text-right font-medium text-slate-900 whitespace-nowrap">
                              {akhirStr}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div>
          {sortedHeats.length === 0 ? (
            <div className="p-12 text-center sport-card rounded-3xl text-slate-500">
              <i className="fas fa-stopwatch text-4xl text-sky-300 mb-3 block"></i>
              <b className="text-sky-950">Belum Ada Seri Terbentuk pada {event.name}</b>
              <p className="text-xs mt-1">
                Silakan minta Admin Event membuat seri terlebih dahulu.
              </p>
            </div>
          ) : (
            racesGroup.map((rId) => {
              const rn = evRaces.find((r) => r.id === rId);
              const cat = evCats.find((c) => c.id === rn?.catId);
              const rHeats = sortedHeats.filter((h) => h.race_id === rId);
              const allRaceLanes = evHeatLanes.filter((l) => l.race_id === rId);
              const isPrelim = rn?.system === 'Prelims & Finals';
              const prelimHeats = rHeats.filter((h) => h.round === 'Penyisihan');
              const finalHeat = rHeats.find((h) => h.round === 'Final');

              return (
                <div
                  key={rId}
                  className="sport-card rounded-3xl overflow-hidden mb-8 page-break-inside-avoid"
                >
                  <div className="bg-gradient-to-r from-sky-800 to-emerald-800 text-white px-6 py-4 flex justify-between items-center border-b-2 border-orange-500">
                    <div className="font-black text-sm md:text-base">
                      #{rn?.order || '-'} {rn?.name || '-'} ({rn?.gender || '-'})
                    </div>
                    <div className="flex gap-2 items-center flex-wrap">
                      {rn?.isRelay && (
                        <span className="text-xs font-extrabold bg-orange-500 px-2.5 py-1 rounded-lg text-white">
                          Estafet
                        </span>
                      )}
                      <span className="text-xs font-bold bg-white/15 px-2.5 py-1 rounded-lg text-sky-100">
                        {rn?.system || 'Timed Finals'}
                      </span>
                      <span className="text-xs font-extrabold bg-emerald-500/30 border border-emerald-300/40 px-3 py-1 rounded-full">
                        {cat?.name || '-'}
                      </span>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    {isPrelim ? (
                      <>
                        <div className="px-6 py-2 bg-sky-50 border-b text-xs font-extrabold text-sky-800 uppercase flex justify-between items-center">
                          <span>Babak Penyisihan (Prelims)</span>
                          {!finalHeat ? (
                            canManageEventSettings && (
                              <button
                                onClick={() => onGenerateFinalHeat(rId, event.id)}
                                className="btn-green px-3 py-1 rounded-lg text-xs transition no-print cursor-pointer"
                              >
                                <i className="fas fa-forward mr-1"></i> Tarik Top{' '}
                                {event.lanes || 8} ke Final
                              </button>
                            )
                          ) : (
                            <span className="text-emerald-600">
                              <i className="fas fa-check"></i> Final Terbentuk
                            </span>
                          )}
                        </div>
                        <table className="w-full text-sm text-left">
                          <thead className="bg-slate-50 text-xs uppercase text-slate-400 font-bold border-b border-slate-100">
                            <tr>
                              <th className="p-3.5 w-24">Jadwal</th>
                              <th className="p-3.5">Atlet / Tim</th>
                              <th className="p-3.5 w-36">Waktu</th>
                              <th className="p-3.5 w-24">Status</th>
                              <th className="p-3.5 w-28 text-center">Posisi Seri</th>
                              <th className="p-3.5 w-32 text-center">Hasil Penyisihan</th>
                              <th className="p-3.5 w-16 text-right no-print">Aksi</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {(() => {
                              const pLanes = allRaceLanes
                                .filter((l) => prelimHeats.some((h) => h.id === l.heat_id))
                                .sort(sortByHeatAndLane);
                              return renderTableRows(
                                pLanes,
                                calculateRankMap(pLanes),
                                false,
                                allRaceLanes
                              );
                            })()}
                          </tbody>
                        </table>
                        {finalHeat && (
                          <>
                            <div className="px-6 py-2 bg-orange-100 border-b border-t text-xs font-extrabold text-orange-800 uppercase flex justify-between items-center">
                              <span>Babak Final (Penentuan Juara)</span>
                            </div>
                            <table className="w-full text-sm text-left">
                              <thead className="bg-orange-50 text-xs uppercase text-orange-700 font-bold border-b border-orange-200">
                                <tr>
                                  <th className="p-3.5 w-24">Jadwal</th>
                                  <th className="p-3.5">Atlet / Tim</th>
                                  <th className="p-3.5 w-36">Waktu Final</th>
                                  <th className="p-3.5 w-24">Status</th>
                                  <th className="p-3.5 w-28 text-center">Posisi Seri</th>
                                  <th className="p-3.5 w-32 text-center">Juara Umum</th>
                                  <th className="p-3.5 w-16 text-right no-print">Aksi</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-orange-100 bg-orange-50/10">
                                {(() => {
                                  const fLanes = allRaceLanes
                                    .filter((l) => l.heat_id === finalHeat.id)
                                    .sort(sortByHeatAndLane);
                                  return renderTableRows(
                                    fLanes,
                                    calculateRankMap(fLanes),
                                    true,
                                    allRaceLanes
                                  );
                                })()}
                              </tbody>
                            </table>
                          </>
                        )}
                      </>
                    ) : (
                      <table className="w-full text-sm text-left">
                        <thead className="bg-sky-50 text-xs uppercase text-sky-800 font-extrabold border-b border-sky-100">
                          <tr>
                            <th className="p-3.5 w-24">Jadwal</th>
                            <th className="p-3.5">Atlet / Tim</th>
                            <th className="p-3.5 w-36">Waktu</th>
                            <th className="p-3.5 w-24">Status</th>
                            <th className="p-3.5 w-28 text-center">Posisi Seri</th>
                            <th className="p-3.5 w-32 text-center">Juara Umum</th>
                            <th className="p-3.5 w-16 text-right no-print">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-sky-50">
                          {renderTableRows(
                            [...allRaceLanes].sort(sortByHeatAndLane),
                            calculateRankMap(allRaceLanes),
                            true,
                            allRaceLanes
                          )}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </>
  );
};

// =========================================================================
// ADMIN STANDINGS (KLASEMEN MEDALI & BEST SWIMMER) VIEW
// =========================================================================
export const AdminStandingsView: React.FC<{
  event: SwimEvent;
  evHeats: Heat[];
  evHeatLanes: HeatLane[];
  evRaces: RaceNumber[];
  evCats: AgeCategory[];
  athletes: Athlete[];
  showToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
}> = ({ event, evHeats, evHeatLanes, evRaces, evCats, athletes, showToast }) => {
  const racesGroup = [...new Set(evHeats.map((h) => h.race_id))];

  const clubMedals: Record<
    string,
    { club: string; gold: number; silver: number; bronze: number; total: number }
  > = {};
  const swimmerStats: Record<
    string,
    {
      ath: Athlete;
      catId: string;
      catName: string;
      gender: string;
      gold: number;
      silver: number;
      bronze: number;
      bestTimeMs: number;
    }
  > = {};

  racesGroup.forEach((rId) => {
    const rn = evRaces.find((r) => r.id === rId);
    if (!rn) return;
    const cat = evCats.find((c) => c.id === rn.catId);
    const rHeats = evHeats.filter((h) => h.race_id === rId);
    const isPrelim = rn.system === 'Prelims & Finals';

    let targetLanes: HeatLane[] = [];
    if (isPrelim) {
      const finalHeat = rHeats.find((h) => h.round === 'Final');
      if (finalHeat) targetLanes = evHeatLanes.filter((l) => l.heat_id === finalHeat.id);
    } else {
      targetLanes = evHeatLanes.filter((l) => l.race_id === rId);
    }

    const validRanked = targetLanes
      .filter(
        (l) =>
          l.atlet_id &&
          (!l.status_hasil || l.status_hasil === 'Finish') &&
          parseSwimTime(l.waktu) < Infinity
      )
      .sort((a, b) => parseSwimTime(a.waktu) - parseSwimTime(b.waktu));

    validRanked.slice(0, 3).forEach((lane, idx) => {
      const ath = athletes.find((a) => a.id === lane.atlet_id);
      if (!ath) return;
      const clubName = (ath.klub || 'TANPA KLUB').toUpperCase();
      if (!clubMedals[clubName]) {
        clubMedals[clubName] = { club: clubName, gold: 0, silver: 0, bronze: 0, total: 0 };
      }

      if (idx === 0) clubMedals[clubName].gold++;
      else if (idx === 1) clubMedals[clubName].silver++;
      else if (idx === 2) clubMedals[clubName].bronze++;
      clubMedals[clubName].total++;

      if (!rn.isRelay) {
        const key = `${rn.catId}_${ath.gender}_${ath.id}`;
        if (!swimmerStats[key]) {
          swimmerStats[key] = {
            ath,
            catId: rn.catId,
            catName: cat?.name || 'Umum',
            gender: ath.gender,
            gold: 0,
            silver: 0,
            bronze: 0,
            bestTimeMs: Infinity,
          };
        }
        if (idx === 0) swimmerStats[key].gold++;
        else if (idx === 1) swimmerStats[key].silver++;
        else if (idx === 2) swimmerStats[key].bronze++;
        const ms = parseSwimTime(lane.waktu);
        if (ms < swimmerStats[key].bestTimeMs) swimmerStats[key].bestTimeMs = ms;
      }
    });
  });

  const clubList = Object.values(clubMedals).sort(
    (a, b) => b.gold - a.gold || b.silver - a.silver || b.bronze - a.bronze
  );

  const bestSwimmersByGroup: Record<string, (typeof swimmerStats)[string][]> = {};
  Object.values(swimmerStats).forEach((s) => {
    const gKey = `${s.catName} • ${s.gender}`;
    if (!bestSwimmersByGroup[gKey]) bestSwimmersByGroup[gKey] = [];
    bestSwimmersByGroup[gKey].push(s);
  });

  const topSwimmers = Object.entries(bestSwimmersByGroup).map(([groupTitle, list]) => {
    list.sort(
      (a, b) =>
        b.gold - a.gold ||
        b.silver - a.silver ||
        b.bronze - a.bronze ||
        a.bestTimeMs - b.bestTimeMs
    );
    return { groupTitle, winner: list[0] };
  });

  return (
    <>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 no-print">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-orange-600">
            {event.name}
          </span>
          <h1 className="text-2xl font-black text-sky-950">
            Klasemen Medali Klub &amp; Best Swimmer
          </h1>
          <p className="text-sm text-slate-600">
            Rekapitulasi otomatis Juara Umum Klub dan Perenang Terbaik pada event{' '}
            <b>{event.name}</b>.
          </p>
        </div>
        <button
          onClick={() =>
            downloadPDFElement(
              'print-area-standings',
              `Klasemen_${event.name.replace(/\s+/g, '_')}`,
              showToast
            )
          }
          className="btn-orange px-5 py-2.5 rounded-xl text-xs font-extrabold transition flex items-center gap-2 cursor-pointer"
        >
          <i className="fas fa-file-pdf"></i> Download PDF Klasemen
        </button>
      </div>

      <div id="print-area-standings" className="space-y-8">
        <div className="sport-card p-6 md:p-8 rounded-3xl">
          <div className="text-center border-b border-sky-100 pb-5 mb-6">
            <span className="px-3.5 py-1 rounded-full bg-orange-100 text-orange-700 border border-orange-200 text-xs font-extrabold uppercase tracking-wider">
              <i className="fas fa-trophy text-orange-500 mr-1"></i> Klasemen Kejuaraan
            </span>
            <h2 className="text-xl md:text-2xl font-black text-sky-950 mt-2 uppercase">
              {event.name}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {event.location || '-'} • {formatDate(event.date)}
            </p>
          </div>

          <h3 className="text-base font-black text-sky-950 mb-4 flex items-center gap-2">
            <i className="fas fa-shield-alt text-sky-600"></i> 1. Tabel Perolehan Medali Klub
            (Juara Umum)
          </h3>
          <div className="overflow-x-auto mb-8">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-gradient-to-r from-sky-900 to-emerald-900 text-white text-xs uppercase font-extrabold">
                <tr>
                  <th className="p-3.5 w-16 text-center rounded-tl-xl">Peringkat</th>
                  <th className="p-3.5">Nama Klub / Perkumpulan</th>
                  <th className="p-3.5 w-28 text-center bg-amber-500/25 text-amber-200">
                    <i className="fas fa-medal text-amber-400 mr-1"></i> Emas
                  </th>
                  <th className="p-3.5 w-28 text-center bg-slate-500/25 text-slate-200">
                    <i className="fas fa-medal text-slate-300 mr-1"></i> Perak
                  </th>
                  <th className="p-3.5 w-28 text-center bg-orange-500/25 text-orange-200">
                    <i className="fas fa-medal text-orange-400 mr-1"></i> Perunggu
                  </th>
                  <th className="p-3.5 w-28 text-center rounded-tr-xl">Total Medali</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100">
                {clubList.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400">
                      Belum ada perolehan medali tercatat pada event ini.
                    </td>
                  </tr>
                ) : (
                  clubList.map((c, idx) => (
                    <tr
                      key={c.club}
                      className={idx === 0 ? 'bg-orange-50/50 font-bold' : 'hover:bg-sky-50/40'}
                    >
                      <td
                        className={`p-3.5 text-center font-black ${
                          idx === 0 ? 'text-orange-600 text-base' : 'text-slate-600'
                        }`}
                      >
                        {idx + 1}
                      </td>
                      <td className="p-3.5 font-extrabold text-sky-950 uppercase flex items-center gap-2">
                        {idx === 0 && <i className="fas fa-crown text-orange-500"></i>}
                        <span>{c.club}</span>
                        {idx === 0 && (
                          <span className="ml-2 px-2 py-0.5 bg-orange-500 text-white text-[10px] rounded-full font-extrabold">
                            JUARA UMUM
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 text-center font-extrabold text-amber-700 text-base">
                        {c.gold}
                      </td>
                      <td className="p-3.5 text-center font-bold text-slate-600 text-base">
                        {c.silver}
                      </td>
                      <td className="p-3.5 text-center font-bold text-orange-700 text-base">
                        {c.bronze}
                      </td>
                      <td className="p-3.5 text-center font-black text-sky-700 text-base bg-sky-50/60">
                        {c.total}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <h3 className="text-base font-black text-sky-950 mb-4 flex items-center gap-2">
            <i className="fas fa-star text-orange-500"></i> 2. Daftar Perenang Terbaik (Best
            Swimmer per KU &amp; Gender)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {topSwimmers.length === 0 ? (
              <div className="col-span-full p-8 text-center bg-sky-50/50 rounded-2xl text-slate-400 text-sm">
                Belum ada data Best Swimmer pada event ini.
              </div>
            ) : (
              topSwimmers.map((item) => (
                <div
                  key={item.groupTitle}
                  className="p-4 rounded-2xl border-2 border-orange-200/80 bg-gradient-to-br from-orange-50/60 via-white to-sky-50/50 flex items-center justify-between gap-4 shadow-sm"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 text-white flex items-center justify-center text-xl shadow-md shadow-orange-500/25 flex-shrink-0">
                      <i className="fas fa-award"></i>
                    </div>
                    <div>
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-orange-700 bg-orange-100 px-2.5 py-0.5 rounded-full">
                        {item.groupTitle}
                      </span>
                      <h4 className="text-base font-black text-sky-950 uppercase mt-1">
                        {item.winner.ath.nama}
                      </h4>
                      <p className="text-xs font-extrabold text-emerald-600">
                        {item.winner.ath.klub || '-'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0 bg-white px-3.5 py-2 rounded-xl border border-sky-100">
                    <div className="text-xs font-black text-orange-600">
                      {item.winner.gold} Emas
                    </div>
                    <div className="text-[11px] text-slate-500 font-bold">
                      {item.winner.silver} Perak • {item.winner.bronze} Perunggu
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </>
  );
};
