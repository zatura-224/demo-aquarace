import React, { useMemo, useState } from 'react';
import {
  AgeCategory,
  Athlete,
  Heat,
  HeatLane,
  RaceNumber,
  Registration,
  RegItem,
  SwimEvent,
  ViewType,
} from '../types';
import {
  calculateAge,
  calculateEventRegistrationFee,
  compressImageFile,
  downloadPDFElement,
  formatDate,
  formatRp,
  parseSwimTime,
} from '../utils/helpers';

// =========================================================================
// HOME VIEW
// =========================================================================
interface HomeViewProps {
  events: SwimEvent[];
  ageCategories: AgeCategory[];
  raceNumbers: RaceNumber[];
  onNavigate: (view: ViewType, payload?: string | null) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  events,
  ageCategories,
  raceNumbers,
  onNavigate,
}) => {
  const activeEvents = useMemo(
    () => events.filter((e) => e.status !== 'Draft'),
    [events]
  );

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 py-8 md:py-12 w-full">
      {/* Hero Banner Junior Sporty: Biru, Hijau & Oranye */}
      <div className="bg-gradient-to-br from-sky-600 via-blue-700 to-emerald-600 rounded-3xl p-8 md:p-12 text-white shadow-2xl shadow-sky-900/15 mb-10 relative overflow-hidden border-b-4 border-orange-500">
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-extrabold bg-orange-500 text-white shadow-md mb-4 uppercase tracking-wider">
            <i className="fas fa-bolt"></i> Junior Sporty Swim Arena
          </span>
          <h1 className="text-3xl md:text-5xl font-black italic tracking-tight mb-3 leading-tight">
            Pendaftaran Atlet &amp; Info Perlombaan
          </h1>
          <p className="text-sky-50 text-sm md:text-base mb-7 leading-relaxed font-medium">
            Daftarkan atlet dari klub atau sekolah Anda secara online sesuai Kelompok Umur yang
            tersedia. Lengkapi data peserta, pilih nomor lomba, dan dapatkan Nomor Registrasi
            beserta E-Ticket instan!
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => onNavigate('userPortal')}
              className="btn-orange font-extrabold text-sm px-6 py-3.5 rounded-2xl transition flex items-center gap-2 cursor-pointer"
            >
              <i className="fas fa-ticket-alt"></i> Cek &amp; Download E-Ticket
            </button>
          </div>
        </div>
        <div className="absolute -bottom-10 -right-10 w-72 h-72 rounded-full bg-emerald-400/20 blur-2xl pointer-events-none"></div>
        <div className="absolute top-6 right-10 w-40 h-40 rounded-full bg-orange-400/20 blur-xl pointer-events-none"></div>
        <i className="fas fa-swimmer text-white/10 text-[190px] absolute -bottom-6 -right-4 pointer-events-none"></i>
      </div>

      <div className="flex items-center justify-between mb-6">
        <div>
          <span className="text-xs font-extrabold text-emerald-600 uppercase tracking-wider">
            <i className="fas fa-flag-checkered mr-1"></i> Jadwal Kejuaraan
          </span>
          <h2 className="text-2xl md:text-3xl font-black text-sky-950">Event Kejuaraan Aktif</h2>
          <p className="text-sm text-slate-600">
            Pilih arena perlombaan di bawah ini untuk mendaftarkan atlet baru.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {activeEvents.length === 0 ? (
          <div className="col-span-full sport-card rounded-3xl p-12 text-center">
            <div className="w-16 h-16 bg-sky-100 text-sky-600 rounded-2xl flex items-center justify-center mx-auto mb-4 text-2xl">
              <i className="fas fa-calendar-times"></i>
            </div>
            <h3 className="text-lg font-extrabold text-sky-950">Belum Ada Event Dibuka</h3>
          </div>
        ) : (
          activeEvents.map((e) => {
            const evRacesCount = raceNumbers.filter((r) => r.event_id === e.id).length;
            const evCatsCount = ageCategories.filter((c) => c.event_id === e.id).length;
            return (
              <div
                key={e.id}
                className="sport-card rounded-3xl overflow-hidden flex flex-col group cursor-default"
              >
                <div className="h-48 relative bg-sky-900 overflow-hidden">
                  {e.bannerUrl ? (
                    <img
                      src={e.bannerUrl}
                      alt={e.name}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                      onError={(ev) => {
                        ev.currentTarget.src =
                          'https://placehold.co/600x400/0284c7/ffffff?text=AQUARACE';
                      }}
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-sky-500 via-blue-600 to-emerald-600 flex items-center justify-center transition-transform duration-700 group-hover:scale-105">
                      <i className="fas fa-swimmer text-8xl text-white/15"></i>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-sky-950/95 via-sky-950/45 to-transparent flex flex-col justify-end p-6">
                    <span
                      className={`absolute top-4 right-4 px-3.5 py-1.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider ${
                        e.status === 'Buka'
                          ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30'
                          : 'bg-slate-700 text-slate-200'
                      }`}
                    >
                      {e.status === 'Buka' ? (
                        <>
                          <i className="fas fa-circle text-[7px] mr-1 animate-pulse"></i>{' '}
                          Pendaftaran Dibuka
                        </>
                      ) : (
                        e.status
                      )}
                    </span>
                    <h3 className="text-xl md:text-2xl font-black text-white leading-tight drop-shadow-lg">
                      {e.name}
                    </h3>
                    <p className="text-xs text-sky-100 mt-1.5 line-clamp-1 drop-shadow font-medium">
                      {e.desc || 'Kejuaraan renang resmi tingkat kelompok umur dan prestasi.'}
                    </p>
                  </div>
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between space-y-6">
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="bg-sky-50/80 p-3.5 rounded-2xl border border-sky-100">
                      <div className="text-[11px] text-sky-700 font-bold uppercase">
                        Tanggal Lomba
                      </div>
                      <div className="font-extrabold text-sky-950 mt-0.5">
                        <i className="far fa-calendar text-orange-500 mr-1"></i> {formatDate(e.date)}
                      </div>
                    </div>
                    <div className="bg-emerald-50/80 p-3.5 rounded-2xl border border-emerald-100">
                      <div className="text-[11px] text-emerald-700 font-bold uppercase">
                        Nomor Lomba
                      </div>
                      <div className="font-extrabold text-emerald-950 mt-0.5">
                        <i className="fas fa-list-ol text-emerald-600 mr-1"></i> {evRacesCount}{' '}
                        Nomor ({evCatsCount} KU)
                      </div>
                    </div>
                    <div className="col-span-2 bg-orange-50/70 p-3.5 rounded-2xl border border-orange-100 flex justify-between items-center">
                      <div>
                        <div className="text-[11px] text-orange-700 font-bold uppercase">
                          Lokasi Arena
                        </div>
                        <div className="font-extrabold text-slate-900 mt-0.5">
                          <i className="fas fa-map-marker-alt text-orange-500 mr-1"></i> {e.location}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[11px] text-slate-500 font-bold uppercase">Biaya</div>
                        <div className="font-black text-sky-700 text-xs">
                          {e.bundleEnabled
                            ? `Paket ${e.bundleMinRaces} No: ${formatRp(e.bundlePrice)}`
                            : `Dasar ${formatRp(e.baseFee)}`}
                        </div>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => onNavigate('register', e.id)}
                    disabled={e.status !== 'Buka'}
                    className={`w-full py-3.5 rounded-2xl font-extrabold text-sm transition flex items-center justify-center gap-2 ${
                      e.status === 'Buka'
                        ? 'btn-orange cursor-pointer'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <i className={`fas ${e.status === 'Buka' ? 'fa-user-plus' : 'fa-lock'}`}></i>
                    <span>
                      {e.status === 'Buka' ? 'Daftar Atlet Sekarang' : 'Pendaftaran Ditutup'}
                    </span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

// =========================================================================
// REGISTER VIEW
// =========================================================================
export interface RegistrationSubmitData {
  eventId: string;
  nama: string;
  gender: 'Putra' | 'Putri';
  dob: string;
  pob: string;
  club: string;
  coach: string;
  parent: string;
  wa: string;
  email: string;
  selectedRaces: {
    raceId: string;
    price: number;
    seedTime: string;
    relayMembers: string[];
  }[];
  subtotal: number;
}

interface RegisterViewProps {
  event: SwimEvent;
  ageCategories: AgeCategory[];
  raceNumbers: RaceNumber[];
  getRaceEnrolledCount: (raceId: string) => number;
  onNavigate: (view: ViewType, payload?: string | null) => void;
  onSubmitRegistration: (data: RegistrationSubmitData) => Promise<void>;
  showToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
}

export const RegisterView: React.FC<RegisterViewProps> = ({
  event,
  ageCategories,
  raceNumbers,
  getRaceEnrolledCount,
  onNavigate,
  onSubmitRegistration,
  showToast,
}) => {
  const [nama, setNama] = useState('');
  const [gender, setGender] = useState<'' | 'Putra' | 'Putri'>('');
  const [dob, setDob] = useState('');
  const [pob, setPob] = useState('');
  const [club, setClub] = useState('');
  const [coach, setCoach] = useState('');
  const [parent, setParent] = useState('');
  const [wa, setWa] = useState('');
  const [email, setEmail] = useState('');
  const [selectedRaceIds, setSelectedRaceIds] = useState<string[]>([]);
  const [seedTimes, setSeedTimes] = useState<Record<string, string>>({});
  const [relayMembers, setRelayMembers] = useState<Record<string, [string, string, string, string]>>({});
  const [submitting, setSubmitting] = useState(false);

  const activeRaces = useMemo(
    () =>
      raceNumbers
        .filter((r) => r.event_id === event.id && r.status === 'Aktif')
        .sort((a, b) => (a.order || 0) - (b.order || 0)),
    [raceNumbers, event.id]
  );

  const eventCategories = useMemo(
    () => ageCategories.filter((c) => c.event_id === event.id),
    [ageCategories, event.id]
  );

  const age = useMemo(
    () => (dob ? calculateAge(dob, event.date) : null),
    [dob, event.date]
  );

  const validRaces = useMemo(() => {
    if (age === null || !gender) return [];
    const validCatIds = eventCategories
      .filter((c) => age >= c.minAge && age <= c.maxAge)
      .map((c) => c.id);
    return activeRaces.filter(
      (r) => validCatIds.includes(r.catId) && (r.gender === gender || r.gender === 'Mix')
    );
  }, [age, gender, eventCategories, activeRaces]);

  const effectiveSelectedRaces = useMemo(
    () => validRaces.filter((r) => selectedRaceIds.includes(r.id)),
    [validRaces, selectedRaceIds]
  );

  const feeResult = useMemo(
    () =>
      calculateEventRegistrationFee(
        event,
        effectiveSelectedRaces.map((r) => Number(r.price) || 0)
      ),
    [event, effectiveSelectedRaces]
  );

  const toggleRace = (raceId: string) => {
    setSelectedRaceIds((prev) =>
      prev.includes(raceId) ? prev.filter((id) => id !== raceId) : [...prev, raceId]
    );
  };

  const setRelayMember = (raceId: string, idx: number, value: string) => {
    setRelayMembers((prev) => {
      const current: [string, string, string, string] = prev[raceId]
        ? [...prev[raceId]] as [string, string, string, string]
        : ['', '', '', ''];
      current[idx] = value;
      return { ...prev, [raceId]: current };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gender) {
      showToast('Pilih jenis kelamin atlet terlebih dahulu!', 'error');
      return;
    }
    if (effectiveSelectedRaces.length === 0) {
      showToast('Pilih minimal 1 nomor perlombaan!', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmitRegistration({
        eventId: event.id,
        nama: nama.trim().toUpperCase(),
        gender,
        dob,
        pob: pob.trim(),
        club: club.trim().toUpperCase(),
        coach: coach.trim(),
        parent: parent.trim(),
        wa: wa.trim(),
        email: email.trim(),
        selectedRaces: effectiveSelectedRaces.map((r) => ({
          raceId: r.id,
          price: Number(r.price) || 0,
          seedTime: (seedTimes[r.id] || '').trim() || 'NT',
          relayMembers: r.isRelay
            ? (relayMembers[r.id] || ['', '', '', ''])
                .map((m) => m.trim().toUpperCase())
                .filter(Boolean)
            : [],
        })),
        subtotal: feeResult.total,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const useRacePrice = event.useRacePrice !== false;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 w-full">
      <div className="sport-card rounded-3xl overflow-hidden">
        <div className="bg-gradient-to-r from-sky-600 via-blue-700 to-emerald-600 p-6 md:p-8 text-white relative border-b-4 border-orange-500">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-2 text-xs font-extrabold bg-white/20 hover:bg-white/30 px-3.5 py-2 rounded-xl mb-4 transition cursor-pointer"
          >
            <i className="fas fa-arrow-left"></i> Kembali ke Beranda
          </button>
          <h2 className="text-2xl md:text-3xl font-black italic">
            Formulir Pendaftaran Atlet / Tim
          </h2>
          <p className="text-sky-100 text-sm mt-1 font-semibold">
            <i className="fas fa-trophy text-orange-300 mr-1"></i> {event.name} • Pelaksanaan:{' '}
            {formatDate(event.date)}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 md:p-8 space-y-6">
          <div>
            <h3 className="text-xs font-black text-sky-700 uppercase tracking-wider mb-4 flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-sky-100 text-sky-700 inline-flex items-center justify-center">
                1
              </span>{' '}
              Identitas Atlet Utama &amp; Klub
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
                  Nama Lengkap Atlet / Nama Tim Estafet *
                </label>
                <input
                  type="text"
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  required
                  maxLength={150}
                  placeholder="Masukkan nama lengkap atlet atau nama tim"
                  className="w-full p-3 bg-sky-50/50 border border-sky-200 rounded-xl focus:ring-2 focus:ring-sky-500 outline-none text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
                  Jenis Kelamin *
                </label>
                <select
                  value={gender}
                  onChange={(e) => {
                    setGender(e.target.value as '' | 'Putra' | 'Putri');
                    setSelectedRaceIds([]);
                  }}
                  required
                  className="w-full p-3 bg-sky-50/50 border border-sky-200 rounded-xl outline-none text-sm font-semibold"
                >
                  <option value="">-- Pilih --</option>
                  <option value="Putra">Putra</option>
                  <option value="Putri">Putri</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
                  Tanggal Lahir *
                </label>
                <input
                  type="date"
                  value={dob}
                  onChange={(e) => {
                    setDob(e.target.value);
                    setSelectedRaceIds([]);
                  }}
                  required
                  className="w-full p-3 bg-sky-50/50 border border-sky-200 rounded-xl outline-none text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
                  Tempat Lahir *
                </label>
                <input
                  type="text"
                  value={pob}
                  onChange={(e) => setPob(e.target.value)}
                  required
                  maxLength={100}
                  className="w-full p-3 bg-sky-50/50 border border-sky-200 rounded-xl outline-none text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
                  Klub / Sekolah *
                </label>
                <input
                  type="text"
                  value={club}
                  onChange={(e) => setClub(e.target.value)}
                  required
                  maxLength={150}
                  className="w-full p-3 bg-sky-50/50 border border-sky-200 rounded-xl outline-none text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
                  Pelatih *
                </label>
                <input
                  type="text"
                  value={coach}
                  onChange={(e) => setCoach(e.target.value)}
                  required
                  maxLength={150}
                  className="w-full p-3 bg-sky-50/50 border border-sky-200 rounded-xl outline-none text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
                  Orang Tua / Wali *
                </label>
                <input
                  type="text"
                  value={parent}
                  onChange={(e) => setParent(e.target.value)}
                  required
                  maxLength={150}
                  className="w-full p-3 bg-sky-50/50 border border-sky-200 rounded-xl outline-none text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
                  No WhatsApp *
                </label>
                <input
                  type="tel"
                  value={wa}
                  onChange={(e) => setWa(e.target.value)}
                  required
                  maxLength={30}
                  className="w-full p-3 bg-sky-50/50 border border-sky-200 rounded-xl outline-none text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  maxLength={150}
                  className="w-full p-3 bg-sky-50/50 border border-sky-200 rounded-xl outline-none text-sm"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-sky-100 pt-6">
            {event.bundleEnabled && (
              <div className="bg-orange-50 border-2 border-orange-200 text-orange-950 p-4 rounded-2xl text-xs mb-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-orange-500 text-white flex items-center justify-center text-base flex-shrink-0 shadow-md">
                  <i className="fas fa-tags"></i>
                </div>
                <div>
                  <div className="font-black uppercase tracking-wider text-orange-600">
                    Promo Paket Bundling Aktif!
                  </div>
                  <p className="mt-0.5 font-medium">
                    Daftar minimal <b>{event.bundleMinRaces} nomor lomba</b> hanya bayar{' '}
                    <b>{formatRp(event.bundlePrice)}</b>
                    {(event.bundleExtraPrice || 0) > 0
                      ? ` (+${formatRp(event.bundleExtraPrice)}/nomor tambahan)`
                      : ''}
                    {event.bundleWaiveBase ? ' (Sudah termasuk Biaya Dasar)' : ''}.
                  </p>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row justify-between gap-2 mb-4">
              <div>
                <h3 className="text-xs font-black text-emerald-700 uppercase tracking-wider flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-700 inline-flex items-center justify-center">
                    2
                  </span>{' '}
                  Pilih Nomor Lomba &amp; Input Seed Time
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Centang nomor lomba yang masih memiliki kuota tersedia.
                </p>
              </div>
              <div className="bg-orange-100 text-orange-800 px-3.5 py-1.5 rounded-xl text-xs font-extrabold border border-orange-200 self-start">
                Usia Atlet: <span>{age !== null ? age : '-'}</span> Tahun
              </div>
            </div>

            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {!dob || !gender ? (
                <div className="p-6 bg-sky-50/60 text-sky-700 font-semibold text-sm rounded-2xl text-center border-2 border-dashed border-sky-200">
                  Isi Jenis Kelamin &amp; Tanggal Lahir terlebih dahulu untuk menampilkan Nomor
                  Lomba.
                </div>
              ) : validRaces.length === 0 ? (
                <div className="p-4 bg-rose-50 text-rose-600 text-xs font-bold rounded-2xl text-center border border-rose-200">
                  Tidak ada nomor lomba pada event ini untuk usia {age} tahun ({gender}).
                </div>
              ) : (
                validRaces.map((r) => {
                  const cat = eventCategories.find((c) => c.id === r.catId);
                  const enrolled = getRaceEnrolledCount(r.id);
                  const maxQ = Number(r.quota) || 0;
                  const isFull = maxQ > 0 && enrolled >= maxQ;
                  const isChecked = selectedRaceIds.includes(r.id);
                  const priceLabel = isFull
                    ? 'PENUH'
                    : useRacePrice
                      ? '+' + formatRp(r.price)
                      : 'Termasuk';
                  const rMembers = relayMembers[r.id] || ['', '', '', ''];

                  return (
                    <div
                      key={r.id}
                      className={`bg-sky-50/70 border border-sky-200 rounded-2xl p-3.5 transition ${
                        isFull ? 'opacity-50' : 'hover:border-orange-400'
                      }`}
                    >
                      <label
                        className={`flex items-center justify-between ${
                          isFull ? 'cursor-not-allowed' : 'cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            disabled={isFull}
                            onChange={() => toggleRace(r.id)}
                            className="w-5 h-5 text-orange-600 rounded"
                          />
                          <div>
                            <p className="font-extrabold text-sky-950 text-sm">
                              #{r.order} {r.name}{' '}
                              {r.isRelay && (
                                <span className="ml-1 px-2 py-0.5 bg-orange-100 text-orange-700 text-[10px] rounded-full font-extrabold">
                                  ESTAFET
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-slate-600 font-semibold">
                              {cat?.name || '-'} • {r.gender}{' '}
                              {maxQ > 0 && (
                                <span
                                  className={`${
                                    isFull ? 'text-rose-600' : 'text-emerald-600'
                                  } font-bold text-xs ml-2`}
                                >
                                  Sisa Kuota: {Math.max(0, maxQ - enrolled)} dari {maxQ}
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`font-black text-sm ${
                            isFull ? 'text-rose-500' : 'text-sky-700'
                          }`}
                        >
                          {priceLabel}
                        </span>
                      </label>

                      {isChecked && (
                        <div className="mt-3 pt-3 border-t border-sky-200/80 space-y-3">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <label className="text-xs font-bold text-slate-700">
                              <i className="fas fa-stopwatch text-orange-500 mr-1"></i> Waktu
                              Prestasi Awal (Seed Time):
                            </label>
                            <input
                              type="text"
                              value={seedTimes[r.id] || ''}
                              onChange={(e) =>
                                setSeedTimes((prev) => ({ ...prev, [r.id]: e.target.value }))
                              }
                              maxLength={32}
                              placeholder="Contoh: 00:32.50 (Kosongkan jika NT)"
                              className="sm:w-56 p-2 bg-white border border-sky-200 rounded-xl text-xs font-mono font-bold outline-none focus:ring-2 focus:ring-orange-500"
                            />
                          </div>
                          {r.isRelay && (
                            <div className="bg-orange-50/80 p-3 rounded-xl border border-orange-200 space-y-2">
                              <div className="text-[11px] font-extrabold text-orange-800 uppercase">
                                <i className="fas fa-users mr-1"></i> Daftar 4 Nama Perenang
                                Estafet:
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {[0, 1, 2, 3].map((idx) => (
                                  <input
                                    key={idx}
                                    type="text"
                                    value={rMembers[idx]}
                                    maxLength={120}
                                    onChange={(e) => setRelayMember(r.id, idx, e.target.value)}
                                    placeholder={`${idx + 1}. Nama Perenang ${
                                      ['Pertama', 'Kedua', 'Ketiga', 'Keempat'][idx]
                                    }`}
                                    className="p-2 bg-white border border-orange-200 rounded-lg text-xs outline-none"
                                  />
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="bg-gradient-to-r from-sky-950 to-slate-900 text-white p-5 md:p-6 rounded-2xl flex flex-col sm:flex-row justify-between items-center gap-4 border-b-4 border-emerald-500">
            <div>
              <p className="text-xs text-sky-200 font-semibold">
                {feeResult.label}
                <span className="text-orange-400 text-[11px] font-bold block">
                  + Kode Unik Pembeda Otomatis
                </span>
              </p>
              <p className="text-2xl md:text-3xl font-black text-emerald-400 mt-0.5">
                {formatRp(feeResult.total)}
              </p>
              {event.bankAccount && (
                <p className="text-[11px] text-sky-200 mt-1">
                  <i className="fas fa-university text-orange-400 mr-1"></i> Transfer:{' '}
                  <b>
                    {event.bankName || 'Bank'} {event.bankAccount}
                  </b>{' '}
                  a/n {event.bankHolder || 'Panitia'}
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto btn-orange px-8 py-3.5 rounded-xl font-extrabold transition cursor-pointer disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <i className="fas fa-spinner fa-spin mr-1"></i> Menyimpan...
                </>
              ) : (
                <>
                  Kirim Pendaftaran <i className="fas fa-paper-plane ml-1"></i>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// =========================================================================
// USER PORTAL LOGIN VIEW
// =========================================================================
interface UserPortalLoginViewProps {
  onLookupRegistration: (regNo: string) => Promise<void>;
}

export const UserPortalLoginView: React.FC<UserPortalLoginViewProps> = ({
  onLookupRegistration,
}) => {
  const [regNo, setRegNo] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await onLookupRegistration(regNo.trim().toUpperCase());
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 w-full">
      <div className="sport-card p-8 rounded-3xl text-center border-t-4 border-orange-500">
        <div className="w-16 h-16 bg-gradient-to-br from-sky-500 to-emerald-500 text-white rounded-2xl flex items-center justify-center text-2xl mx-auto mb-4 shadow-lg shadow-sky-500/25">
          <i className="fas fa-ticket-alt"></i>
        </div>
        <h2 className="text-2xl font-black text-sky-950 mb-2">Cetak E-Ticket &amp; Cek Hasil</h2>
        <p className="text-xs text-slate-600 mb-6 leading-relaxed">
          Masukkan <b>Nomor Registrasi</b> untuk melihat nominal transfer ber-kode unik, rekening
          event, jadwal lintasan, hasil lomba, dan unduh piagam.
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            value={regNo}
            onChange={(e) => setRegNo(e.target.value)}
            placeholder="Contoh: REG-AB12CD"
            required
            className="w-full p-3.5 text-center uppercase font-extrabold tracking-wider bg-sky-50 border-2 border-sky-200 rounded-2xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none text-sky-950"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full btn-orange py-3.5 rounded-2xl font-extrabold transition cursor-pointer disabled:opacity-60"
          >
            {loading ? (
              <>
                <i className="fas fa-spinner fa-spin mr-1"></i> Mencari...
              </>
            ) : (
              <>
                Cari Data Pendaftaran <i className="fas fa-search ml-1"></i>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

// =========================================================================
// USER PORTAL DASHBOARD (E-TICKET) VIEW
// =========================================================================
interface UserPortalDashboardViewProps {
  registration: Registration;
  athlete: Athlete | null;
  event: SwimEvent | null;
  regItems: RegItem[];
  raceNumbers: RaceNumber[];
  heats: Heat[];
  heatLanes: HeatLane[];
  onUploadPayment: (regId: string, compressedUrl: string) => Promise<void>;
  onDownloadCertificate: (
    regId: string,
    raceId: string,
    certType: 'peserta' | 'juara_seri' | 'juara_umum'
  ) => Promise<void>;
  showToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
}

export const UserPortalDashboardView: React.FC<UserPortalDashboardViewProps> = ({
  registration,
  athlete,
  event,
  regItems,
  raceNumbers,
  heats,
  heatLanes,
  onUploadPayment,
  onDownloadCertificate,
  showToast,
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const evId = event?.id || registration.event_id;
  const rItems = useMemo(
    () => regItems.filter((ri) => ri.regId === registration.id),
    [regItems, registration.id]
  );
  const evHeats = useMemo(() => heats.filter((h) => h.event_id === evId), [heats, evId]);
  const evHeatLanes = useMemo(
    () => heatLanes.filter((hl) => hl.event_id === evId),
    [heatLanes, evId]
  );
  const athleteLanes = useMemo(
    () => evHeatLanes.filter((hl) => hl.atlet_id === athlete?.id),
    [evHeatLanes, athlete?.id]
  );

  const stBadge =
    registration.status_bayar === 'Lunas'
      ? 'bg-emerald-500 text-white border-emerald-600'
      : registration.status_bayar === 'Verifikasi'
        ? 'bg-orange-500 text-white border-orange-600'
        : 'bg-rose-500 text-white border-rose-600';

  const bankName = event?.bankName || 'Bank BCA';
  const bankAcc = event?.bankAccount || '8720-1122-33';
  const bankHolder = event?.bankHolder || 'Panitia Akuatik';

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;
    setUploading(true);
    try {
      showToast('Mengompres & mengunggah bukti transfer...', 'info');
      const compressed = await compressImageFile(selectedFile, 800, 0.7);
      await onUploadPayment(registration.id, compressed);
      setSelectedFile(null);
    } catch {
      showToast('Gagal mengunggah bukti transfer', 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 w-full relative">
      <div className="no-print mb-6">
        {event?.waGroupLink && (
          <div className="bg-gradient-to-r from-emerald-500 to-teal-600 p-5 rounded-3xl shadow-lg text-white flex flex-col sm:flex-row justify-between items-center gap-4 mb-4">
            <div>
              <h3 className="font-black text-lg flex items-center gap-2">
                <i className="fab fa-whatsapp text-2xl"></i> Gabung Grup WhatsApp Lomba!
              </h3>
              <p className="text-sm text-emerald-50">
                Dapatkan informasi teknis, jadwal terbaru, dan pengumuman resmi panitia di Grup WA
                peserta.
              </p>
            </div>
            <a
              href={event.waGroupLink}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white text-emerald-700 px-6 py-3 rounded-2xl font-extrabold shadow-md hover:bg-emerald-50 whitespace-nowrap"
            >
              Gabung Grup WA
            </a>
          </div>
        )}
        <div className="flex justify-end gap-3">
          <button
            onClick={() =>
              downloadPDFElement(
                'printable-ticket',
                `Tiket_Pendaftaran_${registration.nomor_registrasi}`,
                showToast
              )
            }
            className="btn-blue px-5 py-2.5 rounded-xl font-extrabold text-sm transition flex items-center gap-2 cursor-pointer"
          >
            <i className="fas fa-file-pdf"></i> Download PDF Tiket
          </button>
        </div>
      </div>

      <div id="printable-ticket" className="sport-card rounded-3xl overflow-hidden relative">
        <div className="bg-gradient-to-r from-sky-600 via-blue-700 to-emerald-600 p-6 md:p-8 text-white flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative border-b-4 border-orange-500">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider bg-orange-500 px-3 py-1 rounded-full inline-block mb-1">
              <i className="fas fa-swimmer mr-1"></i> E-Ticket &amp; Jadwal Resmi
            </span>
            <h2 className="text-2xl font-black italic mt-1">
              {event?.name || 'Kejuaraan Renang'}
            </h2>
            <p className="text-sky-100 text-xs mt-1 font-semibold">
              <i className="far fa-calendar-alt text-orange-300"></i> {formatDate(event?.date)} |{' '}
              <i className="fas fa-map-marker-alt text-emerald-300"></i> {event?.location}
            </p>
          </div>
          <div className="bg-white text-slate-900 px-5 py-3 rounded-2xl border-4 border-orange-400 text-center shadow-xl">
            <p className="text-[10px] font-extrabold uppercase text-sky-700 tracking-widest mb-1">
              Nomor Registrasi
            </p>
            <p className="text-2xl font-black text-orange-600 tracking-wider">
              {registration.nomor_registrasi}
            </p>
          </div>
        </div>

        <div className="p-6 md:p-8 flex flex-col md:flex-row gap-8">
          <div className="flex-1">
            <div className="mb-6 flex gap-4 items-start">
              <div className="w-16 h-16 bg-gradient-to-br from-sky-100 to-emerald-100 text-sky-700 border border-sky-200 rounded-2xl flex items-center justify-center text-3xl">
                <i className={`fas ${athlete?.gender === 'Putri' ? 'fa-female' : 'fa-male'}`}></i>
              </div>
              <div>
                <p className="text-[11px] font-extrabold text-sky-600 uppercase tracking-widest">
                  Nama Lengkap Atlet / Tim
                </p>
                <h3 className="text-2xl font-black text-slate-900 uppercase">
                  {athlete?.nama || '-'}
                </h3>
                <p className="text-sm font-extrabold text-emerald-600">
                  <i className="fas fa-shield-alt"></i> {athlete?.klub || '-'}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <h4 className="text-[11px] font-extrabold text-slate-400 uppercase tracking-widest border-b border-sky-100 pb-1.5 mb-3">
                  Daftar Nomor Lomba, Jadwal Seri &amp; Prestasi Juara
                </h4>
                <ul className="space-y-3">
                  {rItems.map((ri) => {
                    const rn = raceNumbers.find((r) => r.id === ri.raceNumberId);
                    const hl = athleteLanes.find((l) => l.race_id === rn?.id);
                    const heatDoc = hl ? evHeats.find((h) => h.id === hl.heat_id) : null;

                    let pos: number | null = null;
                    if (
                      hl &&
                      hl.waktu &&
                      parseSwimTime(hl.waktu) < Infinity &&
                      (!hl.status_hasil || hl.status_hasil === 'Finish')
                    ) {
                      const rHeats = evHeats.filter((h) => h.race_id === rn?.id);
                      const isPrelim = rn?.system === 'Prelims & Finals';
                      let targetLanes: HeatLane[] = [];
                      if (isPrelim) {
                        const finalH = rHeats.find((h) => h.round === 'Final');
                        targetLanes = finalH
                          ? evHeatLanes.filter((l) => l.heat_id === finalH.id)
                          : evHeatLanes.filter((l) => l.race_id === rn?.id);
                      } else {
                        targetLanes = evHeatLanes.filter((l) => l.race_id === rn?.id);
                      }
                      const ranked = targetLanes
                        .filter(
                          (l) =>
                            l.atlet_id &&
                            (!l.status_hasil || l.status_hasil === 'Finish') &&
                            parseSwimTime(l.waktu) < Infinity
                        )
                        .sort((a, b) => parseSwimTime(a.waktu) - parseSwimTime(b.waktu));
                      const foundIdx = ranked.findIndex((l) => l.id === hl.id);
                      if (foundIdx !== -1) pos = foundIdx + 1;
                    }

                    const hasValidFinish =
                      Boolean(hl && heatDoc && rn) &&
                      Boolean(hl?.waktu) &&
                      parseSwimTime(hl?.waktu) < Infinity &&
                      (!hl?.status_hasil || hl?.status_hasil === 'Finish');

                    let isHeatWinner = false;
                    if (hasValidFinish && hl) {
                      const sameHeatLanes = evHeatLanes
                        .filter(
                          (l) =>
                            l.heat_id === hl.heat_id &&
                            (!l.status_hasil || l.status_hasil === 'Finish') &&
                            parseSwimTime(l.waktu) < Infinity
                        )
                        .sort((a, b) => parseSwimTime(a.waktu) - parseSwimTime(b.waktu));
                      isHeatWinner = sameHeatLanes.length > 0 && sameHeatLanes[0].id === hl.id;
                    }

                    const isTop3 = pos === 1 || pos === 2 || pos === 3;

                    return (
                      <li
                        key={ri.id}
                        className="p-3.5 bg-sky-50/60 border border-sky-100 rounded-2xl space-y-1"
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="font-extrabold text-sky-950 text-sm">
                              Acara #{rn?.order || '-'} • {rn?.name || '-'}{' '}
                              {rn?.isRelay && (
                                <span className="ml-1 px-2 py-0.5 bg-orange-100 text-orange-700 text-[10px] rounded-full font-extrabold">
                                  ESTAFET
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-600 font-semibold">
                              {rn?.gender || '-'} • Seed Time:{' '}
                              <b className="text-sky-800 font-mono">{ri.seedTime || 'NT'}</b>
                            </div>
                            {ri.relayMembers && ri.relayMembers.length > 0 && (
                              <div className="text-[11px] text-emerald-700 font-bold mt-0.5">
                                <i className="fas fa-users mr-1"></i> Anggota:{' '}
                                {ri.relayMembers.join(', ')}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="pt-2 border-t border-sky-200/60">
                          {hl && heatDoc ? (
                            <div className="flex flex-col gap-1 mt-1">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="px-2.5 py-1 bg-sky-100 text-sky-800 rounded-lg text-[11px] font-extrabold">
                                  <i className="fas fa-water mr-1"></i>{' '}
                                  {heatDoc.heat_no === 'FINAL'
                                    ? 'FINAL'
                                    : `Seri ${heatDoc.heat_no}`}{' '}
                                  • Lint {hl.nomor_lintasan}
                                </span>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-xs text-slate-600 font-bold">
                                    Waktu:{' '}
                                    {hl.waktu ? (
                                      <b className="text-emerald-700 font-mono text-xs ml-1 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                        {hl.waktu}
                                      </b>
                                    ) : (
                                      <span className="text-xs text-orange-600 font-bold ml-1">
                                        Belum Start
                                      </span>
                                    )}
                                  </span>
                                  {hl.status_hasil && hl.status_hasil !== 'Finish' && (
                                    <span className="px-2 py-0.5 bg-rose-100 text-rose-700 rounded text-[10px] font-bold ml-1">
                                      {hl.status_hasil}
                                    </span>
                                  )}
                                  {pos === 1 && (
                                    <span className="px-3 py-1 bg-amber-100 text-amber-800 border border-amber-300 rounded-full font-black text-xs inline-flex items-center gap-1">
                                      <i className="fas fa-trophy text-amber-500"></i> Juara 1
                                      (Emas)
                                    </span>
                                  )}
                                  {pos === 2 && (
                                    <span className="px-3 py-1 bg-slate-200 text-slate-800 border border-slate-300 rounded-full font-black text-xs inline-flex items-center gap-1">
                                      <i className="fas fa-medal text-slate-500"></i> Juara 2
                                      (Perak)
                                    </span>
                                  )}
                                  {pos === 3 && (
                                    <span className="px-3 py-1 bg-orange-100 text-orange-800 border border-orange-300 rounded-full font-black text-xs inline-flex items-center gap-1">
                                      <i className="fas fa-medal text-orange-500"></i> Juara 3
                                      (Perunggu)
                                    </span>
                                  )}
                                  {pos !== null && pos > 3 && (
                                    <span className="px-2.5 py-1 bg-sky-100 text-sky-800 rounded-full font-bold text-xs">
                                      Peringkat {pos}
                                    </span>
                                  )}
                                </div>
                              </div>
                              {hasValidFinish && rn && (
                                <div className="flex flex-wrap justify-end gap-2 mt-2 w-full no-print">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onDownloadCertificate(registration.id, rn.id, 'peserta')
                                    }
                                    className="w-full sm:w-auto px-3 py-1.5 rounded-lg text-[11px] font-bold transition flex items-center justify-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 shadow-sm cursor-pointer"
                                  >
                                    <i className="fas fa-scroll text-slate-500"></i> Piagam Peserta
                                  </button>
                                  {isHeatWinner && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onDownloadCertificate(registration.id, rn.id, 'juara_seri')
                                      }
                                      className="w-full sm:w-auto px-3 py-1.5 rounded-lg text-[11px] font-bold transition flex items-center justify-center gap-1.5 bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 shadow-sm cursor-pointer"
                                    >
                                      <i className="fas fa-award text-sky-600"></i> Juara Seri
                                    </button>
                                  )}
                                  {isTop3 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        onDownloadCertificate(registration.id, rn.id, 'juara_umum')
                                      }
                                      className="w-full sm:w-auto px-3 py-1.5 rounded-lg text-[11px] font-bold transition flex items-center justify-center gap-1.5 bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-200 shadow-sm cursor-pointer"
                                    >
                                      <i className="fas fa-medal text-orange-500"></i> Juara Umum
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-500 bg-white px-2.5 py-1 rounded-lg border border-slate-200 font-bold">
                              Jadwal Belum Terbit
                            </span>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>

          <div className="w-full md:w-64 flex flex-col justify-between border-t md:border-t-0 md:border-l border-sky-100 pt-6 md:pt-0 md:pl-6">
            <div className="text-center mb-6">
              <p className="text-[11px] font-extrabold text-slate-400 uppercase tracking-widest mb-1">
                Status Pendaftaran
              </p>
              <div
                className={`px-4 py-2 border-2 rounded-xl font-black text-sm uppercase tracking-wider ${stBadge} shadow-sm`}
              >
                {registration.status_bayar}
              </div>
            </div>

            <div className="no-print">
              <div className="bg-sky-50 p-4 rounded-2xl border-2 border-sky-200 text-center mb-4">
                <p className="text-[11px] text-sky-800 font-extrabold uppercase mb-1">
                  Total Transfer (+ Kode Unik)
                </p>
                <p className="text-2xl font-black text-orange-600 font-mono">
                  {formatRp(registration.total_tagihan)}
                </p>
                <p className="text-[10px] text-sky-700 mt-1 font-bold">
                  Transfer persis hingga 3 digit terakhir
                </p>
              </div>

              {registration.status_bayar === 'Belum Bayar' ||
              registration.status_bayar === 'Ditolak' ? (
                <>
                  <div className="bg-emerald-50/70 p-3.5 rounded-xl border border-emerald-200 mb-4 text-[11px] text-left space-y-1">
                    <p className="font-extrabold text-emerald-900 uppercase tracking-wider text-[10px]">
                      <i className="fas fa-university mr-1"></i> Rekening Event:
                    </p>
                    <p className="text-slate-900 font-bold text-xs">{bankName}</p>
                    <p className="text-sky-700 font-mono font-black text-sm tracking-wide select-all">
                      {bankAcc}
                    </p>
                    <p className="text-slate-800">
                      A/N <b className="font-bold">{bankHolder}</b>
                    </p>
                  </div>
                  <form onSubmit={handlePaymentSubmit} className="space-y-2 text-left">
                    <label className="block text-[10px] font-extrabold text-slate-700 uppercase">
                      Kirim Bukti Transfer
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      required
                      onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                      className="block w-full text-[11px] text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:font-bold file:bg-sky-600 file:text-white cursor-pointer bg-white p-1 rounded-xl border border-sky-200"
                    />
                    <button
                      type="submit"
                      disabled={uploading || !selectedFile}
                      className="w-full btn-green py-2.5 rounded-xl font-extrabold transition text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <i className={`fas ${uploading ? 'fa-spinner fa-spin' : 'fa-upload'}`}></i>{' '}
                      {uploading ? 'Mengunggah...' : 'Unggah Bukti'}
                    </button>
                  </form>
                </>
              ) : (
                <div className="p-4 bg-white rounded-xl border border-sky-100 text-center">
                  <i
                    className={`fas ${
                      registration.status_bayar === 'Lunas'
                        ? 'fa-check-circle text-emerald-500'
                        : 'fa-clock text-orange-500'
                    } text-3xl mb-2`}
                  ></i>
                  <p className="text-xs font-extrabold text-slate-800">
                    {registration.status_bayar === 'Lunas'
                      ? 'Pembayaran Lunas'
                      : 'Sedang Diverifikasi'}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-sky-100 text-center flex flex-col items-center">
              <i className="fas fa-qrcode text-5xl text-sky-200 mb-1"></i>
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                Tunjukkan e-ticket ini
                <br />
                saat daftar ulang
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// =========================================================================
// ADMIN LOGIN VIEW
// =========================================================================
interface AdminLoginViewProps {
  onPasswordLogin: (identifier: string, password: string) => Promise<void>;
  onGoogleLogin: () => Promise<void>;
  loading: boolean;
}

export const AdminLoginView: React.FC<AdminLoginViewProps> = ({
  onPasswordLogin,
  onGoogleLogin,
  loading,
}) => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) return;
    await onPasswordLogin(identifier.trim(), password);
  };

  return (
    <div className="flex-grow flex items-center justify-center p-4">
      <div className="sport-card p-8 rounded-3xl w-full max-w-sm border-t-4 border-orange-500">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-gradient-to-br from-sky-500 via-blue-600 to-emerald-500 text-white rounded-2xl mx-auto flex items-center justify-center text-2xl mb-3 shadow-lg shadow-sky-500/30">
            <i className="fas fa-user-shield"></i>
          </div>
          <h2 className="text-2xl font-black text-sky-950">Login Panitia &amp; Admin</h2>
          <p className="text-xs text-slate-500 mt-1 font-medium">
            Akses Pemilik WebApp, Admin Event, Bendahara, &amp; Juri Waktu
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
              Username / Email
            </label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
              autoComplete="username"
              placeholder="Masukkan Username atau Email..."
              className="w-full p-3 bg-sky-50/70 border border-sky-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none text-sm font-semibold text-sky-950"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
              Kata Sandi / PIN
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                placeholder="••••••••"
                className="w-full p-3 pr-11 bg-sky-50/70 border border-sky-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none text-sm font-semibold text-sky-950"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-sky-600 cursor-pointer p-1"
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
              >
                <i className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full btn-orange py-3.5 rounded-xl font-extrabold transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {loading ? (
              <>
                <i className="fas fa-spinner fa-spin"></i> Memverifikasi Akses...
              </>
            ) : (
              <>
                Masuk ke Panel Arena <i className="fas fa-arrow-right ml-1"></i>
              </>
            )}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px bg-sky-100 flex-1"></div>
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            atau
          </span>
          <div className="h-px bg-sky-100 flex-1"></div>
        </div>

        <button
          type="button"
          onClick={onGoogleLogin}
          disabled={loading}
          className="w-full bg-white hover:bg-sky-50 text-sky-900 border-2 border-sky-200 hover:border-sky-300 py-3 rounded-xl font-extrabold text-sm transition flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
        >
          <i className="fab fa-google text-orange-500 text-base"></i> Masuk dengan Akun Google
        </button>
        <p className="text-[11px] text-slate-400 text-center mt-3 leading-relaxed">
          Pemilik WebApp &amp; panitia yang terdaftar via Google dapat langsung masuk dengan tombol
          Google di atas.
        </p>
      </div>
    </div>
  );
};
