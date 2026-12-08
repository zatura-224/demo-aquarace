import React, { useEffect, useState } from 'react';
import {
  AgeCategory,
  Athlete,
  EventTemplate,
  Heat,
  RaceNumber,
  Registration,
  RegItem,
  ROLE_CONFIG,
  StaffAccount,
  SwimEvent,
  ViewType,
} from '../types';
import {
  compressImageFile,
  downloadPDFElement,
  formatDate,
  formatRp,
} from '../utils/helpers';

// =========================================================================
// ADMIN DASHBOARD VIEW
// =========================================================================
export const AdminDashboardView: React.FC<{
  event: SwimEvent;
  evCats: AgeCategory[];
  evRaces: RaceNumber[];
  evRegs: Registration[];
  evHeats: Heat[];
  athletes: Athlete[];
  canManageEventSettings: boolean;
  onBackup: (evId: string) => void;
  onOpenEditEvent: (evId: string) => void;
  onNavigate: (view: ViewType) => void;
}> = ({
  event,
  evCats,
  evRaces,
  evRegs,
  evHeats,
  athletes,
  canManageEventSettings,
  onBackup,
  onOpenEditEvent,
  onNavigate,
}) => {
  const totalLunas = evRegs
    .filter((r) => r.status_bayar === 'Lunas')
    .reduce((a, b) => a + (b.total_tagihan || 0), 0);

  const stats = [
    { label: 'Kategori Usia (KU)', val: evCats.length, icon: 'fa-users-cog', bg: 'bg-sky-100', text: 'text-sky-600', border: 'border-sky-200' },
    { label: 'Pendaftar Event Ini', val: evRegs.length, icon: 'fa-swimmer', bg: 'bg-blue-100', text: 'text-blue-600', border: 'border-blue-200' },
    { label: 'Nomor Perlombaan', val: evRaces.length, icon: 'fa-list-ol', bg: 'bg-orange-100', text: 'text-orange-600', border: 'border-orange-200' },
    { label: 'Seri Terbentuk', val: evHeats.length, icon: 'fa-water', bg: 'bg-cyan-100', text: 'text-cyan-600', border: 'border-cyan-200' },
    { label: 'Sudah Lunas', val: evRegs.filter((r) => r.status_bayar === 'Lunas').length, icon: 'fa-check-circle', bg: 'bg-emerald-100', text: 'text-emerald-600', border: 'border-emerald-200' },
    { label: 'Menunggu Verifikasi', val: evRegs.filter((r) => r.status_bayar === 'Verifikasi').length, icon: 'fa-clock', bg: 'bg-amber-100', text: 'text-amber-600', border: 'border-amber-200' },
    { label: 'Belum Lunas', val: evRegs.filter((r) => r.status_bayar === 'Belum Bayar').length, icon: 'fa-exclamation-circle', bg: 'bg-rose-100', text: 'text-rose-600', border: 'border-rose-200' },
    { label: 'Kas Masuk Event', val: formatRp(totalLunas), icon: 'fa-wallet', bg: 'bg-emerald-100', text: 'text-emerald-700', border: 'border-emerald-200' },
  ];

  return (
    <>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-orange-600">
            <i className="fas fa-bolt mr-1"></i> Scoreboard Event Aktif
          </span>
          <h1 className="text-2xl md:text-3xl font-black text-sky-950">{event.name}</h1>
          <p className="text-xs text-slate-600 mt-0.5 font-medium">
            <i className="fas fa-university text-sky-600 mr-1"></i> Rekening Event:{' '}
            <b>
              {event.bankName || '-'} {event.bankAccount || '-'}
            </b>{' '}
            (A/N {event.bankHolder || '-'})
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canManageEventSettings && (
            <button
              onClick={() => onBackup(event.id)}
              className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-4 py-2.5 rounded-xl text-xs font-extrabold transition flex items-center gap-2 cursor-pointer"
            >
              <i className="fas fa-download"></i> Backup JSON
            </button>
          )}
          {canManageEventSettings && (
            <button
              onClick={() => onOpenEditEvent(event.id)}
              className="btn-blue px-4 py-2.5 rounded-xl text-xs font-extrabold transition flex items-center gap-2 cursor-pointer"
            >
              <i className="fas fa-cog"></i> Pengaturan Event
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((s) => (
          <div
            key={s.label}
            className={`sport-card p-5 rounded-2xl border ${s.border} flex items-center gap-4`}
          >
            <div
              className={`w-12 h-12 rounded-2xl ${s.bg} ${s.text} flex items-center justify-center text-xl flex-shrink-0`}
            >
              <i className={`fas ${s.icon}`}></i>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-500 font-bold truncate">{s.label}</p>
              <p className="text-lg md:text-xl font-black text-sky-950 truncate mt-0.5">{s.val}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="sport-card rounded-3xl overflow-hidden">
        <div className="p-5 md:p-6 border-b border-sky-100 flex justify-between items-center bg-sky-50/50">
          <h2 className="text-base font-black text-sky-950">
            Pendaftaran Terbaru ({event.name})
          </h2>
          <button
            onClick={() => onNavigate('adminRegs')}
            className="text-xs font-extrabold text-orange-600 hover:underline cursor-pointer"
          >
            Lihat Semua &rarr;
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-sky-800 bg-sky-50 uppercase font-extrabold">
              <tr>
                <th className="px-6 py-3.5">No. Reg</th>
                <th className="px-6 py-3.5">Nama Atlet / Tim</th>
                <th className="px-6 py-3.5">Klub</th>
                <th className="px-6 py-3.5">Total Tagihan (Inc. Kode Unik)</th>
                <th className="px-6 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-50">
              {evRegs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400 font-semibold">
                    Belum ada data pendaftaran atlet pada event ini.
                  </td>
                </tr>
              ) : (
                evRegs.slice(0, 6).map((r) => {
                  const ath = athletes.find((a) => a.id === r.atlet_id);
                  const stColor =
                    r.status_bayar === 'Lunas'
                      ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                      : r.status_bayar === 'Verifikasi'
                        ? 'text-orange-700 bg-orange-50 border-orange-200'
                        : 'text-rose-700 bg-rose-50 border-rose-200';
                  return (
                    <tr key={r.id} className="hover:bg-sky-50/40">
                      <td className="px-6 py-3.5 font-black text-sky-600">
                        {r.nomor_registrasi}
                      </td>
                      <td className="px-6 py-3.5 font-bold text-slate-800">{ath?.nama || '-'}</td>
                      <td className="px-6 py-3.5 text-slate-600 font-semibold">
                        {ath?.klub || '-'}
                      </td>
                      <td className="px-6 py-3.5 font-extrabold text-slate-800 font-mono">
                        {formatRp(r.total_tagihan)}
                      </td>
                      <td className="px-6 py-3.5">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-extrabold border ${stColor}`}
                        >
                          {r.status_bayar}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
};

// =========================================================================
// ADMIN EVENTS VIEW
// =========================================================================
export const AdminEventsView: React.FC<{
  events: SwimEvent[];
  activeEventId: string;
  ageCategories: AgeCategory[];
  raceNumbers: RaceNumber[];
  registrations: Registration[];
  onManageEvent: (evId: string) => void;
  onOpenEventModal: (evId?: string) => void;
  onOpenDeleteEvent: (ev: SwimEvent) => void;
}> = ({
  events,
  activeEventId,
  ageCategories,
  raceNumbers,
  registrations,
  onManageEvent,
  onOpenEventModal,
  onOpenDeleteEvent,
}) => (
  <>
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
      <div>
        <h1 className="text-2xl font-black text-sky-950">Daftar Event Kejuaraan</h1>
        <p className="text-sm text-slate-600">
          Setiap event memiliki Kategori Usia, Nomor Lomba, Pendaftaran, Rekening Bank, dan Akun
          Panitia masing-masing.
        </p>
      </div>
      <button
        onClick={() => onOpenEventModal()}
        className="btn-orange px-5 py-2.5 rounded-xl text-sm font-extrabold transition flex items-center gap-2 cursor-pointer"
      >
        <i className="fas fa-plus"></i> Buat Event Baru
      </button>
    </div>

    <div className="sport-card rounded-3xl overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="bg-sky-50 text-sky-800 uppercase text-xs font-extrabold border-b border-sky-100">
          <tr>
            <th className="p-4">Nama Event &amp; Grup WA</th>
            <th className="p-4">Pelaksanaan &amp; Lokasi</th>
            <th className="p-4">Rekening Pembayaran</th>
            <th className="p-4 text-center">Data Lomba</th>
            <th className="p-4">Status</th>
            <th className="p-4 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-sky-50">
          {events.length === 0 ? (
            <tr>
              <td colSpan={6} className="p-8 text-center text-slate-400">
                Belum ada event dibuat. Klik tombol Buat Event Baru di kanan atas.
              </td>
            </tr>
          ) : (
            events.map((e) => {
              const isCurrent = e.id === activeEventId;
              const cCount = ageCategories.filter((c) => c.event_id === e.id).length;
              const rCount = raceNumbers.filter((r) => r.event_id === e.id).length;
              const regCount = registrations.filter((r) => r.event_id === e.id).length;
              return (
                <tr
                  key={e.id}
                  className={`${isCurrent ? 'bg-sky-50/70' : 'hover:bg-sky-50/30'} transition`}
                >
                  <td className="p-4">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-black text-sky-950 text-base">{e.name}</span>
                      {isCurrent && (
                        <span className="px-2.5 py-0.5 bg-orange-500 text-white text-[10px] rounded-full font-extrabold uppercase">
                          Aktif Dikelola
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      Dasar: <b className="text-slate-800">{formatRp(e.baseFee)}</b>{' '}
                      {e.useRacePrice === false ? '• Tanpa Harga/Nomor' : '• +Harga/Nomor'}{' '}
                      {e.bundleEnabled && (
                        <>
                          •{' '}
                          <span className="text-orange-600 font-extrabold">
                            Bundling {e.bundleMinRaces} No: {formatRp(e.bundlePrice)}
                          </span>
                        </>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {e.waGroupLink ? (
                        <>
                          <i className="fab fa-whatsapp text-emerald-500"></i> {e.waGroupLink}
                        </>
                      ) : (
                        'Belum ada link Grup WA'
                      )}
                    </div>
                  </td>
                  <td className="p-4 text-slate-600">
                    <div className="font-bold text-slate-800">{formatDate(e.date)}</div>
                    <div className="text-xs text-slate-500">{e.location}</div>
                  </td>
                  <td className="p-4">
                    {e.bankAccount ? (
                      <>
                        <div className="text-xs font-extrabold text-slate-800">
                          {e.bankName || 'Bank'}
                        </div>
                        <div className="text-xs font-mono font-black text-sky-600">
                          {e.bankAccount}
                        </div>
                        <div className="text-[11px] text-slate-500">a/n {e.bankHolder || '-'}</div>
                      </>
                    ) : (
                      <span className="text-xs text-rose-500 font-bold">
                        <i className="fas fa-exclamation-circle mr-1"></i>Belum diatur
                      </span>
                    )}
                  </td>
                  <td className="p-4 text-center">
                    <div className="inline-flex flex-col text-xs bg-sky-100/70 px-3 py-1.5 rounded-xl font-extrabold text-sky-900">
                      <span>
                        {cCount} KU • {rCount} Nomor
                      </span>
                      <span className="text-[11px] text-emerald-700">{regCount} Pendaftar</span>
                    </div>
                  </td>
                  <td className="p-4">
                    <span
                      className={`px-3 py-1 ${
                        e.status === 'Buka'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      } text-xs rounded-full font-extrabold`}
                    >
                      {e.status}
                    </span>
                  </td>
                  <td className="p-4 text-right whitespace-nowrap space-x-1">
                    {!isCurrent && (
                      <button
                        onClick={() => onManageEvent(e.id)}
                        className="btn-green px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer"
                      >
                        <i className="fas fa-check-circle mr-1"></i> Kelola
                      </button>
                    )}
                    <button
                      onClick={() => onOpenEventModal(e.id)}
                      className="text-sky-600 hover:bg-sky-50 p-2 rounded-lg cursor-pointer"
                      title="Edit Event & Rekening"
                    >
                      <i className="fas fa-edit"></i>
                    </button>
                    <button
                      onClick={() => onOpenDeleteEvent(e)}
                      className="text-rose-500 hover:bg-rose-50 p-2 rounded-lg cursor-pointer"
                      title="Hapus Event"
                    >
                      <i className="fas fa-trash"></i>
                    </button>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  </>
);

// =========================================================================
// ADMIN CATEGORIES VIEW
// =========================================================================
export const AdminCategoriesView: React.FC<{
  event: SwimEvent;
  evCats: AgeCategory[];
  isOwner: boolean;
  hasOtherEventsWithCats: boolean;
  onOpenCopyModal: () => void;
  onOpenCategoryModal: (cat?: AgeCategory) => void;
  onDeleteCategory: (catId: string) => Promise<void>;
}> = ({
  event,
  evCats,
  isOwner,
  hasOtherEventsWithCats,
  onOpenCopyModal,
  onOpenCategoryModal,
  onDeleteCategory,
}) => {
  const sorted = [...evCats].sort((a, b) => a.minAge - b.minAge);
  return (
    <>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-orange-600">
            {event.name}
          </span>
          <h1 className="text-2xl font-black text-sky-950">Kategori Usia (KU)</h1>
          <p className="text-sm text-slate-600">
            Daftar kelompok umur khusus untuk event <b>{event.name}</b>.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isOwner && hasOtherEventsWithCats && (
            <button
              onClick={onOpenCopyModal}
              className="bg-sky-100 hover:bg-sky-200 text-sky-800 px-4 py-2.5 rounded-xl text-xs font-extrabold transition flex items-center gap-2 cursor-pointer"
            >
              <i className="fas fa-copy"></i> Salin KU dari Event Lain
            </button>
          )}
          <button
            onClick={() => onOpenCategoryModal()}
            className="btn-orange px-5 py-2.5 rounded-xl text-sm font-extrabold transition flex items-center gap-2 cursor-pointer"
          >
            <i className="fas fa-plus"></i> Tambah Kategori
          </button>
        </div>
      </div>

      <div className="sport-card rounded-3xl overflow-hidden max-w-4xl">
        <table className="w-full text-sm text-left">
          <thead className="bg-sky-50 text-sky-800 uppercase text-xs font-extrabold border-b border-sky-100">
            <tr>
              <th className="p-4">Nama Kelompok Usia</th>
              <th className="p-4">Usia Minimal</th>
              <th className="p-4">Usia Maksimal</th>
              <th className="p-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sky-50">
            {sorted.length === 0 ? (
              <tr>
                <td colSpan={4} className="p-8 text-center text-slate-400">
                  Belum ada Kategori Usia (KU) pada event <b>{event.name}</b>.
                </td>
              </tr>
            ) : (
              sorted.map((c) => (
                <tr key={c.id} className="hover:bg-sky-50/40">
                  <td className="p-4 font-extrabold text-sky-950">{c.name}</td>
                  <td className="p-4 font-semibold">{c.minAge} Tahun</td>
                  <td className="p-4 font-semibold">
                    {c.maxAge >= 90 ? 'Senior / Open' : `${c.maxAge} Tahun`}
                  </td>
                  <td className="p-4 text-right">
                    <button
                      onClick={() => onOpenCategoryModal(c)}
                      className="text-sky-600 p-2 cursor-pointer"
                    >
                      <i className="fas fa-edit"></i>
                    </button>
                    <button
                      onClick={() => onDeleteCategory(c.id)}
                      className="text-rose-500 p-2 cursor-pointer"
                    >
                      <i className="fas fa-trash"></i>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  );
};

// =========================================================================
// ADMIN RACES VIEW
// =========================================================================
export const AdminRacesView: React.FC<{
  event: SwimEvent;
  evRaces: RaceNumber[];
  evCats: AgeCategory[];
  isOwner: boolean;
  hasOtherEventsWithRaces: boolean;
  getRaceEnrolledCount: (raceId: string) => number;
  onOpenCopyModal: () => void;
  onOpenRaceModal: (race?: RaceNumber) => void;
  onDeleteRace: (raceId: string) => Promise<void>;
}> = ({
  event,
  evRaces,
  evCats,
  isOwner,
  hasOtherEventsWithRaces,
  getRaceEnrolledCount,
  onOpenCopyModal,
  onOpenRaceModal,
  onDeleteRace,
}) => {
  const sorted = [...evRaces].sort((a, b) => a.order - b.order);
  return (
    <>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-orange-600">
            {event.name}
          </span>
          <h1 className="text-2xl font-black text-sky-950">
            Pengaturan Nomor Perlombaan &amp; Kuota
          </h1>
          <p className="text-sm text-slate-600">
            Daftar nomor acara perlombaan beserta batas kuota peserta pada event{' '}
            <b>{event.name}</b>.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isOwner && hasOtherEventsWithRaces && (
            <button
              onClick={onOpenCopyModal}
              className="bg-sky-100 hover:bg-sky-200 text-sky-800 px-4 py-2.5 rounded-xl text-xs font-extrabold transition flex items-center gap-2 cursor-pointer"
            >
              <i className="fas fa-copy"></i> Salin KU &amp; Nomor Lomba
            </button>
          )}
          <button
            onClick={() => onOpenRaceModal()}
            className="btn-orange px-5 py-2.5 rounded-xl text-sm font-extrabold transition flex items-center gap-2 cursor-pointer"
          >
            <i className="fas fa-plus"></i> Tambah Nomor Lomba
          </button>
        </div>
      </div>

      <div className="sport-card rounded-3xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-sky-50 text-sky-800 uppercase text-xs font-extrabold border-b border-sky-100">
            <tr>
              <th className="p-4 w-20 text-center">Acara</th>
              <th className="p-4">Nama Nomor Lomba</th>
              <th className="p-4">Kategori &amp; Gender</th>
              <th className="p-4">Sistem &amp; Tipe</th>
              <th className="p-4 text-center">Kuota Peserta</th>
              <th className="p-4">Biaya</th>
              <th className="p-4 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sky-50">
            {sorted.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-slate-400">
                  Belum ada Nomor Perlombaan pada event <b>{event.name}</b>.
                </td>
              </tr>
            ) : (
              sorted.map((r) => {
                const cat = evCats.find((c) => c.id === r.catId);
                const enrolled = getRaceEnrolledCount(r.id);
                const maxQ = Number(r.quota) || 0;
                const isFull = maxQ > 0 && enrolled >= maxQ;
                return (
                  <tr key={r.id} className="hover:bg-sky-50/40">
                    <td className="p-4 font-black text-sky-600 text-center">#{r.order}</td>
                    <td className="p-4 font-extrabold text-sky-950">{r.name}</td>
                    <td className="p-4 text-slate-600 font-semibold">
                      {cat?.name || '-'}
                      <br />
                      <span className="text-xs font-bold text-orange-600">{r.gender}</span>
                    </td>
                    <td className="p-4 space-x-1">
                      <span className="px-2.5 py-1 bg-sky-100 text-sky-800 rounded-lg text-xs font-extrabold">
                        {r.system || 'Timed Finals'}
                      </span>
                      {r.isRelay && (
                        <span className="px-2.5 py-1 bg-orange-100 text-orange-700 rounded-lg text-xs font-extrabold">
                          <i className="fas fa-users mr-1"></i>Estafet
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-center">
                      {maxQ > 0 ? (
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-extrabold border ${
                            isFull
                              ? 'bg-rose-100 text-rose-700 border-rose-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}
                        >
                          {enrolled} / {maxQ} {isFull ? '(PENUH)' : 'Terisi'}
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600">
                          {enrolled} Pendaftar (Tanpa Batas)
                        </span>
                      )}
                    </td>
                    <td className="p-4 font-extrabold text-slate-800">{formatRp(r.price)}</td>
                    <td className="p-4 text-right">
                      <button
                        onClick={() => onOpenRaceModal(r)}
                        className="text-sky-600 p-2 cursor-pointer"
                      >
                        <i className="fas fa-edit"></i>
                      </button>
                      <button
                        onClick={() => onDeleteRace(r.id)}
                        className="text-rose-500 p-2 cursor-pointer"
                      >
                        <i className="fas fa-trash"></i>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </>
  );
};

// =========================================================================
// ADMIN REGISTRATIONS VIEW
// =========================================================================
export const AdminRegsView: React.FC<{
  event: SwimEvent;
  evRegs: Registration[];
  evRaces: RaceNumber[];
  athletes: Athlete[];
  regItems: RegItem[];
  canManageEventSettings: boolean;
  onViewTicket: (regId: string) => void;
  onOpenEditReg: (reg: Registration) => void;
  onDeleteReg: (regId: string) => Promise<void>;
  showToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
}> = ({
  event,
  evRegs,
  evRaces,
  athletes,
  regItems,
  canManageEventSettings,
  onViewTicket,
  onOpenEditReg,
  onDeleteReg,
  showToast,
}) => (
  <div id="print-area-regs">
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
      <div>
        <span className="text-xs font-extrabold uppercase tracking-wider text-orange-600">
          {event.name}
        </span>
        <h1 className="text-2xl font-black text-sky-950">Data Pendaftaran &amp; Atlet</h1>
        <p className="text-sm text-slate-600">
          Daftar peserta yang mendaftar pada event <b>{event.name}</b> ({evRegs.length} pendaftar).
        </p>
      </div>
      <button
        onClick={() =>
          downloadPDFElement(
            'print-area-regs',
            `Data_Atlet_${event.name.replace(/\s+/g, '_')}`,
            showToast
          )
        }
        className="btn-blue px-4 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2 no-print cursor-pointer"
      >
        <i className="fas fa-download"></i> Download Data Atlet
      </button>
    </div>

    <div className="sport-card rounded-3xl overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="bg-sky-50 text-sky-800 uppercase text-xs font-extrabold border-b border-sky-100">
          <tr>
            <th className="p-4">No. Reg</th>
            <th className="p-4">Nama Atlet / Tim</th>
            <th className="p-4">Klub</th>
            <th className="p-4">Nomor Lomba &amp; Seed Time</th>
            <th className="p-4">Tagihan</th>
            <th className="p-4">Status</th>
            <th className="p-4 text-right no-print">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-sky-50">
          {evRegs.length === 0 ? (
            <tr>
              <td colSpan={7} className="p-8 text-center text-slate-400">
                Belum ada atlet terdaftar pada event <b>{event.name}</b>.
              </td>
            </tr>
          ) : (
            evRegs.map((reg) => {
              const ath = athletes.find((a) => a.id === reg.atlet_id);
              const items = regItems.filter((ri) => ri.regId === reg.id);
              const sc =
                reg.status_bayar === 'Lunas'
                  ? 'text-emerald-700 bg-emerald-50'
                  : reg.status_bayar === 'Verifikasi'
                    ? 'text-orange-700 bg-orange-50'
                    : 'text-rose-700 bg-rose-50';

              return (
                <tr key={reg.id} className="hover:bg-sky-50/40">
                  <td className="p-4 font-black text-sky-600">{reg.nomor_registrasi}</td>
                  <td className="p-4">
                    <div className="font-extrabold text-sky-950">{ath?.nama || '-'}</div>
                    <div className="text-xs text-slate-500">
                      {ath?.gender || '-'} • {ath?.tgl_lahir || '-'}
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="font-bold text-emerald-700">{ath?.klub || '-'}</div>
                  </td>
                  <td className="p-4 max-w-md">
                    {items.length === 0
                      ? '-'
                      : items.map((ri) => {
                          const rn = evRaces.find((r) => r.id === ri.raceNumberId);
                          if (!rn) return null;
                          return (
                            <div
                              key={ri.id}
                              className="inline-block bg-sky-50 text-sky-900 text-xs px-2.5 py-1 rounded-lg font-bold mr-1 mb-1 border border-sky-200"
                            >
                              #{rn.order} {rn.name}{' '}
                              <span className="font-mono text-[11px] bg-white px-1.5 py-0.5 rounded text-slate-700 ml-1">
                                {ri.seedTime || 'NT'}
                              </span>
                              {ri.relayMembers && ri.relayMembers.length > 0 && (
                                <div className="text-[10px] text-orange-700 font-bold mt-0.5">
                                  <i className="fas fa-users"></i> {ri.relayMembers.join(', ')}
                                </div>
                              )}
                            </div>
                          );
                        })}
                  </td>
                  <td className="p-4 font-extrabold text-slate-800 font-mono">
                    {formatRp(reg.total_tagihan)}
                  </td>
                  <td className="p-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-extrabold ${sc}`}>
                      {reg.status_bayar}
                    </span>
                  </td>
                  <td className="p-4 text-right whitespace-nowrap no-print">
                    <button
                      onClick={() => onViewTicket(reg.id)}
                      className="text-sky-600 p-2 cursor-pointer"
                      title="Lihat Tiket"
                    >
                      <i className="fas fa-ticket-alt"></i>
                    </button>
                    {canManageEventSettings && (
                      <>
                        <button
                          onClick={() => onOpenEditReg(reg)}
                          className="text-orange-500 p-2 cursor-pointer"
                          title="Edit Data"
                        >
                          <i className="fas fa-edit"></i>
                        </button>
                        <button
                          onClick={() => onDeleteReg(reg.id)}
                          className="text-rose-500 p-2 cursor-pointer"
                          title="Hapus Pendaftaran"
                        >
                          <i className="fas fa-trash"></i>
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  </div>
);

// =========================================================================
// ADMIN PAYMENTS VIEW
// =========================================================================
export const AdminPaymentsView: React.FC<{
  event: SwimEvent;
  evRegs: Registration[];
  athletes: Athlete[];
  canManageEventSettings: boolean;
  onOpenEditEvent: (evId: string) => void;
  onPreviewProof: (reg: Registration) => void;
  onUpdateStatus: (regId: string, status: 'Lunas' | 'Ditolak') => Promise<void>;
}> = ({
  event,
  evRegs,
  athletes,
  canManageEventSettings,
  onOpenEditEvent,
  onPreviewProof,
  onUpdateStatus,
}) => (
  <>
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
      <div>
        <span className="text-xs font-extrabold uppercase tracking-wider text-orange-600">
          {event.name}
        </span>
        <h1 className="text-2xl font-black text-sky-950">Verifikasi Pembayaran</h1>
        <p className="text-sm text-slate-600">
          Periksa nominal tagihan (pastikan kode unik 3 digit sesuai mutasi) ke rekening{' '}
          <b>
            {event.bankName || '-'} {event.bankAccount || '-'}
          </b>
          .
        </p>
      </div>
      {canManageEventSettings && (
        <button
          onClick={() => onOpenEditEvent(event.id)}
          className="bg-white border border-sky-200 hover:bg-sky-50 text-sky-800 px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
        >
          <i className="fas fa-university text-orange-500"></i> Ubah Rekening Event
        </button>
      )}
    </div>

    <div className="sport-card rounded-3xl overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="bg-sky-50 text-sky-800 uppercase text-xs font-extrabold border-b border-sky-100">
          <tr>
            <th className="p-4">No. Reg</th>
            <th className="p-4">Atlet &amp; Klub</th>
            <th className="p-4">Tagihan (Inc. Kode Unik)</th>
            <th className="p-4">Bukti Transfer</th>
            <th className="p-4">Status</th>
            <th className="p-4 text-right">Verifikasi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-sky-50">
          {evRegs.length === 0 ? (
            <tr>
              <td colSpan={6} className="p-8 text-center text-slate-400">
                Belum ada transaksi pembayaran pada event <b>{event.name}</b>.
              </td>
            </tr>
          ) : (
            evRegs.map((reg) => {
              const ath = athletes.find((a) => a.id === reg.atlet_id);
              const sc =
                reg.status_bayar === 'Lunas'
                  ? 'bg-emerald-100 text-emerald-700'
                  : reg.status_bayar === 'Verifikasi'
                    ? 'bg-orange-100 text-orange-700'
                    : 'bg-rose-50 text-rose-600';
              return (
                <tr key={reg.id} className="hover:bg-sky-50/40">
                  <td className="p-4 font-black text-sky-600">{reg.nomor_registrasi}</td>
                  <td className="p-4">
                    <div className="font-extrabold text-sky-950">{ath?.nama || '-'}</div>
                    <div className="text-xs text-slate-500">{ath?.klub || '-'}</div>
                  </td>
                  <td className="p-4 font-black text-orange-600 font-mono text-base">
                    {formatRp(reg.total_tagihan)}
                  </td>
                  <td className="p-4">
                    {reg.bukti_bayar_url ? (
                      <button
                        onClick={() => onPreviewProof(reg)}
                        className="px-3 py-1.5 bg-sky-100 text-sky-700 rounded-xl text-xs font-extrabold cursor-pointer"
                      >
                        <i className="fas fa-image mr-1"></i> Lihat Bukti
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400">Belum unggah</span>
                    )}
                  </td>
                  <td className="p-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-extrabold ${sc}`}>
                      {reg.status_bayar}
                    </span>
                  </td>
                  <td className="p-4 text-right whitespace-nowrap space-x-1">
                    <button
                      onClick={() => onUpdateStatus(reg.id, 'Lunas')}
                      className="btn-green px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer"
                    >
                      <i className="fas fa-check mr-1"></i> Set Lunas
                    </button>
                    <button
                      onClick={() => onUpdateStatus(reg.id, 'Ditolak')}
                      className="px-3 py-1.5 bg-rose-50 text-rose-600 rounded-xl text-xs font-extrabold cursor-pointer"
                    >
                      Tolak
                    </button>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  </>
);

// =========================================================================
// ADMIN ACCOUNTS VIEW
// =========================================================================
export const AdminAccountsView: React.FC<{
  isOwner: boolean;
  canManageEventSettings: boolean;
  accounts: StaffAccount[];
  events: SwimEvent[];
  onOpenAccountModal: (acc?: StaffAccount) => void;
  onDeleteAccount: (accId: string) => Promise<void>;
}> = ({
  isOwner,
  canManageEventSettings,
  accounts,
  events,
  onOpenAccountModal,
  onDeleteAccount,
}) => (
  <>
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
      <div>
        <span className="text-xs font-extrabold uppercase tracking-wider text-orange-600">
          Akses Sistem
        </span>
        <h1 className="text-2xl font-black text-sky-950">
          {isOwner ? 'Kelola Akun Panitia' : 'Akun Panitia Event'}
        </h1>
        <p className="text-sm text-slate-600">
          Manajemen akses login (Username &amp; Password atau Google) untuk Admin Event, Bendahara,
          dan Juri Waktu.
        </p>
      </div>
      {canManageEventSettings && (
        <button
          onClick={() => onOpenAccountModal()}
          className="btn-orange px-5 py-2.5 rounded-xl text-sm font-extrabold transition flex items-center gap-2 cursor-pointer"
        >
          <i className="fas fa-user-plus"></i> Buat Akun Baru
        </button>
      )}
    </div>

    <div className="sport-card rounded-3xl overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead className="bg-sky-50 text-sky-800 uppercase text-xs font-extrabold border-b border-sky-100">
          <tr>
            <th className="p-4">Nama Petugas</th>
            <th className="p-4">Username / Email Login</th>
            <th className="p-4">Level Akses (Role)</th>
            <th className="p-4">Ditugaskan Pada</th>
            <th className="p-4 text-right">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-sky-50">
          {accounts.length === 0 ? (
            <tr>
              <td colSpan={5} className="p-8 text-center text-slate-400">
                Belum ada akun panitia yang dibuat.
              </td>
            </tr>
          ) : (
            accounts.map((acc) => {
              const accEv = events.find((e) => e.id === acc.event_id);
              const roleMeta = ROLE_CONFIG[acc.role];
              const isPasswordAcc = acc.authType === 'password';
              return (
                <tr key={acc.id} className="hover:bg-sky-50/40">
                  <td className="p-4 font-extrabold text-sky-950">{acc.name}</td>
                  <td className="p-4">
                    <div className="font-bold text-sky-600 font-mono">
                      {isPasswordAcc ? acc.username : acc.email}
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                      {isPasswordAcc ? (
                        <>
                          <i className="fas fa-key text-orange-500"></i> Username &amp; Password
                        </>
                      ) : (
                        <>
                          <i className="fab fa-google text-sky-500"></i> Login via Google Auth
                        </>
                      )}
                    </div>
                  </td>
                  <td className="p-4">
                    <span
                      className={`px-2.5 py-1 rounded-md text-xs font-extrabold ${
                        roleMeta?.badgeClass || 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {roleMeta?.label || acc.role}
                    </span>
                  </td>
                  <td className="p-4 text-slate-700 font-bold">
                    {accEv ? (
                      accEv.name
                    ) : (
                      <span className="text-rose-500 text-xs">Event Terhapus</span>
                    )}
                  </td>
                  <td className="p-4 text-right whitespace-nowrap">
                    {canManageEventSettings && (
                      <>
                        <button
                          onClick={() => onOpenAccountModal(acc)}
                          className="text-sky-600 p-2 cursor-pointer"
                        >
                          <i className="fas fa-edit"></i>
                        </button>
                        <button
                          onClick={() => onDeleteAccount(acc.id)}
                          className="text-rose-500 p-2 cursor-pointer"
                        >
                          <i className="fas fa-trash"></i>
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  </>
);

// =========================================================================
// ADMIN CERTIFICATES VIEW
// =========================================================================
export const AdminCertificatesView: React.FC<{
  event: SwimEvent;
  templates: EventTemplate[];
  onSaveTemplates: (
    eventId: string,
    payload: { juara_umum: string; juara_seri: string; peserta: string }
  ) => Promise<void>;
  showToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
}> = ({ event, templates, onSaveTemplates, showToast }) => {
  const existingJuaraUmum =
    templates.find((t) => t.event_id === event.id && t.type === 'juara_umum')?.imageUrl || '';
  const existingJuaraSeri =
    templates.find((t) => t.event_id === event.id && t.type === 'juara_seri')?.imageUrl || '';
  const existingPeserta =
    templates.find((t) => t.event_id === event.id && t.type === 'peserta')?.imageUrl || '';

  const [tpl1, setTpl1] = useState(existingJuaraUmum);
  const [tpl2, setTpl2] = useState(existingJuaraSeri);
  const [tpl3, setTpl3] = useState(existingPeserta);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setTpl1(existingJuaraUmum);
    setTpl2(existingJuaraSeri);
    setTpl3(existingPeserta);
  }, [event.id, existingJuaraUmum, existingJuaraSeri, existingPeserta]);

  const handleFile = async (file: File | undefined, setter: (val: string) => void) => {
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 1400, 0.78);
      setter(compressed);
    } catch {
      showToast('Gagal memproses gambar piagam', 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveTemplates(event.id, {
        juara_umum: tpl1,
        juara_seri: tpl2,
        peserta: tpl3,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-orange-600">
            {event.name}
          </span>
          <h1 className="text-2xl font-black text-sky-950">Desain Sertifikat &amp; Piagam</h1>
          <p className="text-sm text-slate-600">
            Unggah template piagam kosong (Tanpa Nama/Teks Tengah) ukuran 1600x1130px khusus untuk
            event <b>{event.name}</b>.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 max-w-5xl">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="sport-card rounded-3xl p-5 border-t-4 border-orange-500">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center">
                <i className="fas fa-medal"></i>
              </div>
              <h3 className="font-extrabold text-sky-950 text-sm">Piagam Juara Umum</h3>
            </div>
            <p className="text-[11px] text-slate-500 mb-4">
              Untuk Juara 1, 2, dan 3 (Emas, Perak, Perunggu) secara keseluruhan.
            </p>
            <img
              src={tpl1 || 'https://placehold.co/1600x1130/f0f9ff/0284c7?text=1600x1130+px'}
              alt="Template Juara Umum"
              className="w-full h-32 object-cover rounded-xl mb-3 border border-sky-100"
            />
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleFile(e.target.files?.[0], setTpl1)}
              className="block w-full text-[11px] text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:font-bold file:bg-orange-500 file:text-white cursor-pointer bg-sky-50 p-1 rounded-xl border border-sky-200"
            />
          </div>

          <div className="sport-card rounded-3xl p-5 border-t-4 border-sky-500">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center">
                <i className="fas fa-award"></i>
              </div>
              <h3 className="font-extrabold text-sky-950 text-sm">Piagam Juara Seri</h3>
            </div>
            <p className="text-[11px] text-slate-500 mb-4">
              Untuk perenang yang menjadi Juara 1 di serinya (Heat) masing-masing.
            </p>
            <img
              src={tpl2 || 'https://placehold.co/1600x1130/f0f9ff/0284c7?text=1600x1130+px'}
              alt="Template Juara Seri"
              className="w-full h-32 object-cover rounded-xl mb-3 border border-sky-100"
            />
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleFile(e.target.files?.[0], setTpl2)}
              className="block w-full text-[11px] text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:font-bold file:bg-sky-600 file:text-white cursor-pointer bg-sky-50 p-1 rounded-xl border border-sky-200"
            />
          </div>

          <div className="sport-card rounded-3xl p-5 border-t-4 border-emerald-500">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <i className="fas fa-scroll"></i>
              </div>
              <h3 className="font-extrabold text-sky-950 text-sm">Sertifikat Peserta</h3>
            </div>
            <p className="text-[11px] text-slate-500 mb-4">
              Untuk semua atlet yang berhasil menyelesaikan perlombaan (Status Finish).
            </p>
            <img
              src={tpl3 || 'https://placehold.co/1600x1130/f0f9ff/0284c7?text=1600x1130+px'}
              alt="Template Peserta"
              className="w-full h-32 object-cover rounded-xl mb-3 border border-sky-100"
            />
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleFile(e.target.files?.[0], setTpl3)}
              className="block w-full text-[11px] text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:font-bold file:bg-emerald-600 file:text-white cursor-pointer bg-sky-50 p-1 rounded-xl border border-sky-200"
            />
          </div>
        </div>

        <div className="flex justify-end mt-4">
          <button
            type="submit"
            disabled={saving}
            className="btn-green px-6 py-3 rounded-xl font-extrabold transition flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <i className={`fas ${saving ? 'fa-spinner fa-spin' : 'fa-save'}`}></i>{' '}
            {saving ? 'Menyimpan...' : 'Simpan Desain Piagam'}
          </button>
        </div>
      </form>
    </>
  );
};
