import React, { useMemo, useState } from 'react';
import {
  AgeCategory,
  Athlete,
  RaceNumber,
  Registration,
  RegItem,
  StaffAccount,
  SwimEvent,
} from '../types';
import {
  calculateAge,
  calculateEventRegistrationFee,
  compressImageFile,
  formatRp,
} from '../utils/helpers';

// =========================================================================
// EVENT MODAL
// =========================================================================
export interface EventFormValues {
  name: string;
  desc: string;
  date: string;
  location: string;
  baseFee: number;
  useRacePrice: boolean;
  bundleEnabled: boolean;
  bundleMinRaces: number;
  bundlePrice: number;
  bundleExtraPrice: number;
  bundleWaiveBase: boolean;
  lanes: number;
  status: 'Draft' | 'Buka' | 'Ditutup' | 'Selesai';
  bankName: string;
  bankAccount: string;
  bankHolder: string;
  waGroupLink: string;
  bannerUrl: string;
}

export const EventModalContent: React.FC<{
  ev: SwimEvent | null;
  onClose: () => void;
  onSave: (values: EventFormValues, existingId?: string) => Promise<void>;
  showToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
}> = ({ ev, onClose, onSave, showToast }) => {
  const [name, setName] = useState(ev?.name || '');
  const [desc, setDesc] = useState(ev?.desc || '');
  const [date, setDate] = useState(ev?.date || '');
  const [location, setLocation] = useState(ev?.location || '');
  const [lanes, setLanes] = useState(ev?.lanes ?? 8);
  const [status, setStatus] = useState<'Draft' | 'Buka' | 'Ditutup' | 'Selesai'>(
    ev?.status || 'Buka'
  );
  const [baseFee, setBaseFee] = useState(ev?.baseFee ?? 50000);
  const [useRacePrice, setUseRacePrice] = useState(ev ? ev.useRacePrice !== false : true);
  const [bundleEnabled, setBundleEnabled] = useState(Boolean(ev?.bundleEnabled));
  const [bundleMinRaces, setBundleMinRaces] = useState(ev?.bundleMinRaces ?? 3);
  const [bundlePrice, setBundlePrice] = useState(ev?.bundlePrice ?? 100000);
  const [bundleExtraPrice, setBundleExtraPrice] = useState(ev?.bundleExtraPrice ?? 0);
  const [bundleWaiveBase, setBundleWaiveBase] = useState(Boolean(ev?.bundleWaiveBase));
  const [bankName, setBankName] = useState(ev?.bankName || 'Bank BCA');
  const [bankAccount, setBankAccount] = useState(ev?.bankAccount || '');
  const [bankHolder, setBankHolder] = useState(ev?.bankHolder || '');
  const [waGroupLink, setWaGroupLink] = useState(ev?.waGroupLink || '');
  const [bannerUrl, setBannerUrl] = useState(ev?.bannerUrl || '');
  const [saving, setSaving] = useState(false);

  const handleBannerChange = async (file?: File) => {
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 1000, 0.72);
      setBannerUrl(compressed);
    } catch {
      showToast('Gagal memproses gambar banner', 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(
        {
          name: name.trim(),
          desc: desc.trim(),
          date,
          location: location.trim(),
          baseFee: Number(baseFee) || 0,
          useRacePrice,
          bundleEnabled,
          bundleMinRaces: Number(bundleMinRaces) || 3,
          bundlePrice: Number(bundlePrice) || 0,
          bundleExtraPrice: Number(bundleExtraPrice) || 0,
          bundleWaiveBase,
          lanes: Number(lanes) || 8,
          status,
          bankName: bankName.trim(),
          bankAccount: bankAccount.trim(),
          bankHolder: bankHolder.trim(),
          waGroupLink: waGroupLink.trim(),
          bannerUrl,
        },
        ev?.id
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="flex justify-between items-center mb-5 border-b border-sky-100 pb-3">
        <h3 className="text-lg font-black text-sky-950">
          {ev ? 'Edit Event & Skema Biaya' : 'Buat Event Kejuaraan Baru'}
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="text-slate-400 hover:text-orange-500 cursor-pointer"
        >
          <i className="fas fa-times"></i>
        </button>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4 text-sm max-h-[75vh] overflow-y-auto pr-2">
        <div>
          <label className="block font-bold text-slate-700 mb-1">Nama Event Kejuaraan *</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={200}
            placeholder="Contoh: Junior Swim Cup 2026"
            className="w-full p-2.5 bg-sky-50 border border-sky-200 rounded-xl outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>
        <div>
          <label className="block font-bold text-slate-700 mb-1">Tagline / Deskripsi Event</label>
          <input
            type="text"
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            maxLength={500}
            placeholder="Penjelasan singkat event"
            className="w-full p-2.5 bg-sky-50 border border-sky-200 rounded-xl outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Tanggal Pelaksanaan *</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full p-2.5 bg-sky-50 border border-sky-200 rounded-xl outline-none"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Lokasi Kolam *</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              required
              maxLength={200}
              placeholder="Nama Kolam & Kota"
              className="w-full p-2.5 bg-sky-50 border border-sky-200 rounded-xl outline-none"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Jml Lintasan *</label>
            <input
              type="number"
              value={lanes}
              onChange={(e) => setLanes(parseInt(e.target.value, 10) || 8)}
              required
              min={2}
              max={12}
              className="w-full p-2.5 bg-sky-50 border border-sky-200 rounded-xl outline-none"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Status *</label>
            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as 'Draft' | 'Buka' | 'Ditutup' | 'Selesai')
              }
              className="w-full p-2.5 bg-sky-50 border border-sky-200 rounded-xl outline-none"
            >
              <option value="Draft">Draft</option>
              <option value="Buka">Buka</option>
              <option value="Ditutup">Ditutup</option>
              <option value="Selesai">Selesai</option>
            </select>
          </div>
        </div>

        <div className="p-4 bg-orange-50/80 border border-orange-200 rounded-2xl space-y-3">
          <div className="text-xs font-extrabold text-orange-900 uppercase tracking-wider flex items-center gap-1.5">
            <i className="fas fa-tags text-orange-600"></i> Pengaturan Biaya Pendaftaran &amp;
            Bundling
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Biaya Dasar (Rp) *
              </label>
              <input
                type="number"
                value={baseFee}
                onChange={(e) => setBaseFee(parseInt(e.target.value, 10) || 0)}
                required
                min={0}
                className="w-full p-2 bg-white border border-orange-200 rounded-xl text-xs font-bold outline-none"
              />
            </div>
            <div className="flex items-center pt-4">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={useRacePrice}
                  onChange={(e) => setUseRacePrice(e.target.checked)}
                  className="w-4 h-4 text-orange-600 rounded"
                />
                <span>Hitung Biaya Per Nomor Lomba</span>
              </label>
            </div>
          </div>
          <div className="pt-2 border-t border-orange-200/70">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-extrabold text-orange-900">
              <input
                type="checkbox"
                checked={bundleEnabled}
                onChange={(e) => setBundleEnabled(e.target.checked)}
                className="w-4 h-4 text-orange-600 rounded"
              />
              <span>Aktifkan Harga Paket Bundling</span>
            </label>
            {bundleEnabled && (
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-white p-3 rounded-xl border border-orange-200">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Minimal Nomor
                  </label>
                  <input
                    type="number"
                    value={bundleMinRaces}
                    onChange={(e) => setBundleMinRaces(parseInt(e.target.value, 10) || 3)}
                    min={2}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Harga Paket (Rp)
                  </label>
                  <input
                    type="number"
                    value={bundlePrice}
                    onChange={(e) => setBundlePrice(parseInt(e.target.value, 10) || 0)}
                    min={0}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Tambahan/No (Rp)
                  </label>
                  <input
                    type="number"
                    value={bundleExtraPrice}
                    onChange={(e) => setBundleExtraPrice(parseInt(e.target.value, 10) || 0)}
                    min={0}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold outline-none"
                  />
                </div>
                <div className="sm:col-span-3 pt-1">
                  <label className="flex items-center gap-2 cursor-pointer text-[11px] font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={bundleWaiveBase}
                      onChange={(e) => setBundleWaiveBase(e.target.checked)}
                      className="w-4 h-4 text-orange-600 rounded"
                    />
                    <span>Bebaskan Biaya Dasar (Rp 0) jika memenuhi paket bundling</span>
                  </label>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="p-4 bg-sky-50/80 border border-sky-200 rounded-2xl space-y-3">
          <div className="text-xs font-extrabold text-sky-900 uppercase tracking-wider flex items-center gap-1.5">
            <i className="fas fa-university text-sky-600"></i> Rekening Pembayaran Event Ini
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nama Bank / Metode *
              </label>
              <input
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                required
                maxLength={100}
                className="w-full p-2 bg-white border border-sky-200 rounded-xl text-xs font-bold outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nomor Rekening *
              </label>
              <input
                type="text"
                value={bankAccount}
                onChange={(e) => setBankAccount(e.target.value)}
                required
                maxLength={100}
                className="w-full p-2 bg-white border border-sky-200 rounded-xl text-xs font-mono font-bold outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Atas Nama Pemilik Rekening (A/N) *
              </label>
              <input
                type="text"
                value={bankHolder}
                onChange={(e) => setBankHolder(e.target.value)}
                required
                maxLength={150}
                className="w-full p-2 bg-white border border-sky-200 rounded-xl text-xs font-bold outline-none"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              <i className="fab fa-whatsapp text-emerald-500"></i> Link Grup WA (Opsional)
            </label>
            <input
              type="url"
              value={waGroupLink}
              onChange={(e) => setWaGroupLink(e.target.value)}
              maxLength={500}
              placeholder="https://chat.whatsapp.com/..."
              className="w-full p-2.5 bg-sky-50 border border-sky-200 rounded-xl text-xs outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              <i className="fas fa-image text-sky-500"></i> Upload Banner Event
            </label>
            {bannerUrl && (
              <img
                src={bannerUrl}
                alt="Preview Banner"
                className="w-full h-20 object-cover rounded-xl mb-2 border border-sky-200"
              />
            )}
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleBannerChange(e.target.files?.[0])}
              className="block w-full text-[11px] text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:font-bold file:bg-sky-600 file:text-white cursor-pointer bg-sky-50 p-1 rounded-xl border border-sky-200"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t border-sky-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 text-slate-600 font-bold cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="btn-orange px-5 py-2 rounded-xl font-extrabold transition flex items-center justify-center gap-2 min-w-[140px] cursor-pointer disabled:opacity-60"
          >
            <i className={`fas ${saving ? 'fa-circle-notch fa-spin' : 'fa-save'}`}></i>
            <span>{saving ? 'Menyimpan...' : 'Simpan Event'}</span>
          </button>
        </div>
      </form>
    </>
  );
};

// =========================================================================
// CATEGORY MODAL
// =========================================================================
export const CategoryModalContent: React.FC<{
  cat: AgeCategory | null;
  onClose: () => void;
  onSave: (values: { name: string; minAge: number; maxAge: number }, existingId?: string) => Promise<void>;
}> = ({ cat, onClose, onSave }) => {
  const [name, setName] = useState(cat?.name || '');
  const [minAge, setMinAge] = useState(cat?.minAge ?? 7);
  const [maxAge, setMaxAge] = useState(cat?.maxAge ?? 8);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({ name: name.trim(), minAge: Number(minAge) || 0, maxAge: Number(maxAge) || 99 }, cat?.id);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="flex justify-between items-center mb-6 border-b border-sky-100 pb-3">
        <h3 className="text-lg font-black text-sky-950">
          {cat ? 'Edit Kategori Usia' : 'Tambah Kategori Usia'}
        </h3>
        <button type="button" onClick={onClose} className="text-slate-400 cursor-pointer">
          <i className="fas fa-times"></i>
        </button>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4 text-sm">
        <div>
          <label className="block font-bold text-slate-700 mb-1">Nama Kategori *</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={150}
            className="w-full p-2.5 bg-sky-50 border border-sky-200 rounded-xl outline-none"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Usia Minimal *</label>
            <input
              type="number"
              value={minAge}
              onChange={(e) => setMinAge(parseInt(e.target.value, 10) || 0)}
              required
              min={0}
              max={120}
              className="w-full p-2.5 bg-sky-50 border border-sky-200 rounded-xl outline-none"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Usia Maksimal *</label>
            <input
              type="number"
              value={maxAge}
              onChange={(e) => setMaxAge(parseInt(e.target.value, 10) || 99)}
              required
              min={0}
              max={150}
              className="w-full p-2.5 bg-sky-50 border border-sky-200 rounded-xl outline-none"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 text-slate-600 font-bold cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="btn-orange px-5 py-2 rounded-xl font-extrabold cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Menyimpan...' : 'Simpan'}
          </button>
        </div>
      </form>
    </>
  );
};

// =========================================================================
// RACE NUMBER MODAL
// =========================================================================
export const RaceModalContent: React.FC<{
  race: RaceNumber | null;
  categories: AgeCategory[];
  nextOrder: number;
  onClose: () => void;
  onSave: (
    values: Omit<RaceNumber, 'id' | 'event_id'>,
    existingId?: string
  ) => Promise<void>;
}> = ({ race, categories, nextOrder, onClose, onSave }) => {
  const [order, setOrder] = useState(race?.order ?? nextOrder);
  const [distance, setDistance] = useState(race?.distance ?? 50);
  const [stroke, setStroke] = useState(race?.stroke || 'Bebas');
  const [isRelay, setIsRelay] = useState(Boolean(race?.isRelay));
  const [name, setName] = useState(race?.name || '50m Gaya Bebas');
  const [catId, setCatId] = useState(race?.catId || categories[0]?.id || '');
  const [gender, setGender] = useState<'Putra' | 'Putri' | 'Mix'>(race?.gender || 'Putra');
  const [system, setSystem] = useState<'Timed Finals' | 'Prelims & Finals'>(
    race?.system || 'Timed Finals'
  );
  const [price, setPrice] = useState(race?.price ?? 35000);
  const [quota, setQuota] = useState(race?.quota ?? 0);
  const [saving, setSaving] = useState(false);

  const computeAutoName = (d: number, s: string, relay: boolean) => {
    const sClean = s.trim() || 'Bebas';
    const sLower = sClean.toLowerCase();
    const hasPrefix =
      sLower.includes('gaya') ||
      sLower.includes('kicking') ||
      sLower.includes('fins') ||
      sLower.includes('papan');
    const formattedStroke = hasPrefix ? sClean : `Gaya ${sClean}`;
    return relay
      ? `4x${Math.floor(d / 4) || 25}m Estafet ${formattedStroke}`
      : `${d}m ${formattedStroke}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave(
        {
          order: Number(order) || 101,
          name: name.trim(),
          distance: Number(distance) || 50,
          stroke: stroke.trim(),
          catId,
          gender,
          system,
          price: Number(price) || 0,
          quota: Number(quota) || 0,
          isRelay,
          status: 'Aktif',
        },
        race?.id
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="flex justify-between items-center mb-6 border-b border-sky-100 pb-3">
        <h3 className="text-lg font-black text-sky-950">
          {race ? 'Edit Nomor Lomba' : 'Tambah Nomor Lomba'}
        </h3>
        <button type="button" onClick={onClose} className="text-slate-400 cursor-pointer">
          <i className="fas fa-times"></i>
        </button>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4 text-sm max-h-[75vh] overflow-y-auto pr-2">
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block font-bold text-slate-700 mb-1">No. Acara *</label>
            <input
              type="number"
              value={order}
              onChange={(e) => setOrder(parseInt(e.target.value, 10) || 101)}
              required
              min={1}
              className="w-full p-2.5 bg-sky-50 border border-sky-200 rounded-xl outline-none"
            />
          </div>
          <div className="col-span-2">
            <label className="block font-bold text-slate-700 mb-1">Nama Nomor Lomba *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              maxLength={150}
              className="w-full p-2.5 bg-sky-50 border border-sky-200 rounded-xl outline-none"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Jarak (M) *</label>
            <input
              type="number"
              value={distance}
              min={1}
              required
              onChange={(e) => {
                const d = parseInt(e.target.value, 10) || 50;
                setDistance(d);
                setName(computeAutoName(d, stroke, isRelay));
              }}
              className="w-full p-2.5 bg-sky-50 border border-sky-200 rounded-xl outline-none"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Gaya Renang *</label>
            <input
              type="text"
              value={stroke}
              required
              maxLength={100}
              onChange={(e) => {
                const s = e.target.value;
                setStroke(s);
                setName(computeAutoName(distance, s, isRelay));
              }}
              className="w-full p-2.5 bg-sky-50 border border-sky-200 rounded-xl outline-none"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Kategori Usia *</label>
            <select
              value={catId}
              onChange={(e) => setCatId(e.target.value)}
              required
              className="w-full p-2.5 bg-sky-50 border border-sky-200 rounded-xl outline-none"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Gender *</label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as 'Putra' | 'Putri' | 'Mix')}
              className="w-full p-2.5 bg-sky-50 border border-sky-200 rounded-xl outline-none"
            >
              <option value="Putra">Putra</option>
              <option value="Putri">Putri</option>
              <option value="Mix">Mix</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Sistem Lomba *</label>
            <select
              value={system}
              onChange={(e) =>
                setSystem(e.target.value as 'Timed Finals' | 'Prelims & Finals')
              }
              className="w-full p-2.5 bg-sky-50 border border-sky-200 rounded-xl outline-none"
            >
              <option value="Timed Finals">Timed Finals</option>
              <option value="Prelims & Finals">Penyisihan &amp; Final</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Harga (Rp) *</label>
            <input
              type="number"
              value={price}
              onChange={(e) => setPrice(parseInt(e.target.value, 10) || 0)}
              required
              min={0}
              className="w-full p-2.5 bg-sky-50 border border-sky-200 rounded-xl outline-none"
            />
          </div>
        </div>
        <div>
          <label className="block font-bold text-slate-700 mb-1">Kuota Maksimal Peserta</label>
          <input
            type="number"
            value={quota}
            onChange={(e) => setQuota(parseInt(e.target.value, 10) || 0)}
            min={0}
            className="w-full p-2.5 bg-sky-50 border border-sky-200 rounded-xl outline-none text-xs"
            placeholder="Isi 0 jika tanpa batas kuota"
          />
        </div>
        <div className="p-3 bg-orange-50 border border-orange-200 rounded-xl flex items-center justify-between">
          <div className="font-extrabold text-orange-900 text-xs">Nomor Lomba Estafet</div>
          <input
            type="checkbox"
            checked={isRelay}
            onChange={(e) => {
              const checked = e.target.checked;
              setIsRelay(checked);
              setName(computeAutoName(distance, stroke, checked));
            }}
            className="w-5 h-5 text-orange-600 rounded"
          />
        </div>
        <div className="flex justify-end gap-2 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 text-slate-600 font-bold cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="btn-orange px-5 py-2 rounded-xl font-extrabold cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Menyimpan...' : 'Simpan'}
          </button>
        </div>
      </form>
    </>
  );
};

// =========================================================================
// EDIT REGISTRATION MODAL
// =========================================================================
export const EditRegModalContent: React.FC<{
  reg: Registration;
  ath: Athlete;
  event: SwimEvent;
  eventCategories: AgeCategory[];
  eventRaces: RaceNumber[];
  existingItems: RegItem[];
  getRaceEnrolledCount: (raceId: string) => number;
  onClose: () => void;
  onSave: (payload: {
    regId: string;
    athId: string;
    nama: string;
    klub: string;
    gender: 'Putra' | 'Putri';
    dob: string;
    selectedRaces: { raceId: string; seedTime: string; relayMembers: string[] }[];
    newTotalTagihan: number;
  }) => Promise<void>;
  showToast: (msg: string, type?: 'info' | 'success' | 'error') => void;
}> = ({
  reg,
  ath,
  event,
  eventCategories,
  eventRaces,
  existingItems,
  getRaceEnrolledCount,
  onClose,
  onSave,
  showToast,
}) => {
  const [nama, setNama] = useState(ath.nama);
  const [klub, setKlub] = useState(ath.klub);
  const [gender, setGender] = useState<'Putra' | 'Putri'>(ath.gender);
  const [dob, setDob] = useState(ath.tgl_lahir);
  const [selectedRaceIds, setSelectedRaceIds] = useState<string[]>(
    existingItems.map((ri) => ri.raceNumberId)
  );
  const [seedMap, setSeedMap] = useState<Record<string, string>>(() => {
    const m: Record<string, string> = {};
    existingItems.forEach((ri) => {
      m[ri.raceNumberId] = ri.seedTime !== 'NT' ? ri.seedTime : '';
    });
    return m;
  });
  const [relayMap, setRelayMap] = useState<Record<string, [string, string, string, string]>>(() => {
    const m: Record<string, [string, string, string, string]> = {};
    existingItems.forEach((ri) => {
      const rm = ri.relayMembers || [];
      m[ri.raceNumberId] = [rm[0] || '', rm[1] || '', rm[2] || '', rm[3] || ''];
    });
    return m;
  });
  const [saving, setSaving] = useState(false);

  const age = calculateAge(dob, event.date);
  const validRaces = useMemo(() => {
    const validCatIds = eventCategories
      .filter((c) => age >= c.minAge && age <= c.maxAge)
      .map((c) => c.id);
    return [...eventRaces]
      .sort((a, b) => a.order - b.order)
      .filter((r) => validCatIds.includes(r.catId) && (r.gender === gender || r.gender === 'Mix'));
  }, [age, gender, eventCategories, eventRaces]);

  const toggleRace = (raceId: string) => {
    setSelectedRaceIds((prev) =>
      prev.includes(raceId) ? prev.filter((id) => id !== raceId) : [...prev, raceId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validSelected = validRaces.filter((r) => selectedRaceIds.includes(r.id));
    if (validSelected.length === 0) {
      showToast('Pilih minimal 1 nomor perlombaan!', 'error');
      return;
    }
    const feeCalc = calculateEventRegistrationFee(
      event,
      validSelected.map((r) => Number(r.price) || 0)
    );
    const uniqueCode = (reg.total_tagihan || 0) % 1000;
    const newTotalTagihan = feeCalc.total + uniqueCode;

    setSaving(true);
    try {
      await onSave({
        regId: reg.id,
        athId: ath.id,
        nama: nama.trim().toUpperCase(),
        klub: klub.trim().toUpperCase(),
        gender,
        dob,
        selectedRaces: validSelected.map((r) => ({
          raceId: r.id,
          seedTime: (seedMap[r.id] || '').trim() || 'NT',
          relayMembers: r.isRelay
            ? (relayMap[r.id] || ['', '', '', ''])
                .map((m) => m.trim().toUpperCase())
                .filter(Boolean)
            : [],
        })),
        newTotalTagihan,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="flex justify-between items-center mb-4 border-b border-sky-100 pb-3">
        <h3 className="font-black text-lg text-sky-950">Edit Data Pendaftaran</h3>
        <button
          type="button"
          onClick={onClose}
          className="text-slate-400 hover:text-orange-500 cursor-pointer"
        >
          <i className="fas fa-times"></i>
        </button>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4 text-sm max-h-[70vh] overflow-y-auto pr-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Nama Lengkap / Tim *
            </label>
            <input
              type="text"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              required
              maxLength={150}
              className="w-full p-2 bg-sky-50 border border-sky-200 rounded-xl outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">Klub / Sekolah *</label>
            <input
              type="text"
              value={klub}
              onChange={(e) => setKlub(e.target.value)}
              required
              maxLength={150}
              className="w-full p-2 bg-sky-50 border border-sky-200 rounded-xl outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Jenis Kelamin *</label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as 'Putra' | 'Putri')}
              required
              className="w-full p-2 bg-sky-50 border border-sky-200 rounded-xl outline-none"
            >
              <option value="Putra">Putra</option>
              <option value="Putri">Putri</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal Lahir *</label>
            <input
              type="date"
              value={dob}
              onChange={(e) => setDob(e.target.value)}
              required
              className="w-full p-2 bg-sky-50 border border-sky-200 rounded-xl outline-none"
            />
          </div>
        </div>
        <div>
          <div className="flex justify-between items-center mb-2 pt-3 border-t border-sky-100">
            <label className="block text-xs font-bold text-slate-700">
              Data Perlombaan (Bisa Ditambah/Hapus)
            </label>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {validRaces.length === 0 ? (
              <div className="p-4 bg-rose-50 text-rose-600 text-xs font-bold rounded-2xl text-center border border-rose-200">
                Tidak ada nomor lomba untuk usia {age} tahun ({gender}).
              </div>
            ) : (
              validRaces.map((r) => {
                const cat = eventCategories.find((c) => c.id === r.catId);
                const isChecked = selectedRaceIds.includes(r.id);
                const enrolled = getRaceEnrolledCount(r.id);
                const maxQ = Number(r.quota) || 0;
                const isFull = maxQ > 0 && enrolled >= maxQ && !isChecked;
                const rMembers = relayMap[r.id] || ['', '', '', ''];
                return (
                  <div
                    key={r.id}
                    className={`p-3 bg-sky-50/70 border border-sky-200 rounded-xl mb-3 transition ${
                      isFull ? 'opacity-50' : ''
                    }`}
                  >
                    <label
                      className={`flex items-center justify-between ${
                        isFull ? 'cursor-not-allowed' : 'cursor-pointer'
                      } mb-2`}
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
                          <div className="font-extrabold text-xs text-sky-950">
                            #{r.order} {r.name}{' '}
                            {r.isRelay && (
                              <span className="ml-1 px-2 py-0.5 bg-orange-100 text-orange-700 text-[10px] rounded-full font-extrabold">
                                ESTAFET
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-600">
                            {cat?.name || '-'} • {r.gender}{' '}
                            {maxQ > 0 && (
                              <span
                                className={`${
                                  isFull ? 'text-rose-600' : 'text-emerald-600'
                                } font-bold text-[10px] ml-2`}
                              >
                                Sisa: {Math.max(0, maxQ - enrolled)}/{maxQ}
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`font-extrabold text-xs ${
                          isFull ? 'text-rose-500' : 'text-sky-700'
                        }`}
                      >
                        {isFull ? 'PENUH' : '+' + formatRp(r.price)}
                      </span>
                    </label>
                    {isChecked && (
                      <div className="mt-2 pt-2 border-t border-sky-200/80">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                          <label className="text-[11px] font-bold text-slate-700">
                            Waktu Prestasi (Seed Time):
                          </label>
                          <input
                            type="text"
                            value={seedMap[r.id] || ''}
                            onChange={(e) =>
                              setSeedMap((prev) => ({ ...prev, [r.id]: e.target.value }))
                            }
                            placeholder="NT / 00:00.00"
                            className="p-1.5 border border-sky-200 rounded-lg text-xs font-mono w-full sm:w-32 outline-none"
                          />
                        </div>
                        {r.isRelay && (
                          <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {[0, 1, 2, 3].map((idx) => (
                              <input
                                key={idx}
                                type="text"
                                value={rMembers[idx]}
                                onChange={(e) => {
                                  const next: [string, string, string, string] = [...rMembers] as [
                                    string,
                                    string,
                                    string,
                                    string,
                                  ];
                                  next[idx] = e.target.value;
                                  setRelayMap((prev) => ({ ...prev, [r.id]: next }));
                                }}
                                placeholder={`Perenang ${idx + 1}`}
                                className="p-2 bg-white border border-sky-200 rounded-lg text-xs outline-none"
                              />
                            ))}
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
        <div className="flex justify-end gap-2 pt-4 border-t border-sky-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 text-slate-600 font-bold cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="btn-orange px-5 py-2 rounded-xl font-extrabold cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </div>
      </form>
    </>
  );
};

// =========================================================================
// STAFF ACCOUNT MODAL
// =========================================================================
export interface AccountFormValues {
  name: string;
  authType: 'password' | 'google';
  username: string;
  email: string;
  password: string;
  role: 'event_admin' | 'treasurer' | 'timekeeper';
  event_id: string;
}

export const AccountModalContent: React.FC<{
  acc: StaffAccount | null;
  isOwner: boolean;
  events: SwimEvent[];
  activeEventId: string;
  onClose: () => void;
  onSave: (values: AccountFormValues, existingId?: string) => Promise<boolean>;
}> = ({ acc, isOwner, events, activeEventId, onClose, onSave }) => {
  const initialAuthType: 'password' | 'google' = acc
    ? acc.authType === 'password'
      ? 'password'
      : 'google'
    : 'password';
  const [authType, setAuthType] = useState<'password' | 'google'>(initialAuthType);
  const [name, setName] = useState(acc?.name || '');
  const [username, setUsername] = useState(acc?.username || '');
  const [email, setEmail] = useState(acc?.email || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<'event_admin' | 'treasurer' | 'timekeeper'>(
    acc?.role || (isOwner ? 'event_admin' : 'treasurer')
  );
  const [eventId, setEventId] = useState(acc?.event_id || activeEventId || events[0]?.id || '');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const ok = await onSave(
        {
          name: name.trim(),
          authType,
          username: username.trim().toLowerCase(),
          email: email.trim().toLowerCase(),
          password,
          role,
          event_id: isOwner ? eventId : activeEventId,
        },
        acc?.id
      );
      if (ok) onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="flex justify-between items-center mb-5 border-b border-sky-100 pb-3">
        <h3 className="text-lg font-black text-sky-950">
          {acc ? 'Edit Akun Panitia' : 'Buat Akun Akses Baru'}
        </h3>
        <button type="button" onClick={onClose} className="text-slate-400 cursor-pointer">
          <i className="fas fa-times"></i>
        </button>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4 text-sm">
        {!acc && (
          <div>
            <label className="block font-bold text-slate-700 mb-1.5">Metode Login Petugas *</label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-sky-50 border border-sky-200 rounded-xl">
              <button
                type="button"
                onClick={() => setAuthType('password')}
                className={`py-2 px-3 rounded-lg text-xs font-extrabold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  authType === 'password'
                    ? 'bg-orange-500 text-white shadow-sm'
                    : 'text-slate-600 hover:text-sky-900'
                }`}
              >
                <i className="fas fa-key"></i> Username &amp; Password
              </button>
              <button
                type="button"
                onClick={() => setAuthType('google')}
                className={`py-2 px-3 rounded-lg text-xs font-extrabold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                  authType === 'google'
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-sky-900'
                }`}
              >
                <i className="fab fa-google"></i> Akun Google
              </button>
            </div>
          </div>
        )}

        <div>
          <label className="block font-bold text-slate-700 mb-1">Nama Petugas *</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={150}
            placeholder="Contoh: Budi Santoso (Juri 1)"
            className="w-full p-2.5 bg-sky-50 border border-sky-200 rounded-xl outline-none"
          />
        </div>

        {authType === 'password' ? (
          <>
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Username Login *
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                disabled={Boolean(acc)}
                maxLength={100}
                placeholder="Contoh: juri1 atau admin_cup"
                className="w-full p-2.5 bg-sky-50 border border-sky-200 rounded-xl outline-none disabled:opacity-60 font-mono"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                {acc
                  ? 'Username tidak dapat diubah. Hapus & buat ulang akun jika ingin mengganti username atau kata sandi.'
                  : 'Gunakan huruf, angka, titik, underscore, atau email. Tanpa spasi.'}
              </p>
            </div>
            {!acc && (
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Kata Sandi / PIN (Min. 6 Karakter) *
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    maxLength={100}
                    placeholder="Minimal 6 karakter"
                    className="w-full p-2.5 pr-10 bg-sky-50 border border-sky-200 rounded-xl outline-none font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-sky-600 cursor-pointer"
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  >
                    <i className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Email Akun Google Panitia *
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={Boolean(acc)}
              maxLength={150}
              placeholder="panitia@gmail.com"
              className="w-full p-2.5 bg-sky-50 border border-sky-200 rounded-xl outline-none disabled:opacity-60"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              Petugas login ke panel menggunakan Akun Google dengan email ini.
            </p>
          </div>
        )}

        <div>
          <label className="block font-bold text-slate-700 mb-1">Level Akses (Role) *</label>
          <select
            value={role}
            onChange={(e) =>
              setRole(e.target.value as 'event_admin' | 'treasurer' | 'timekeeper')
            }
            required
            className="w-full p-2.5 bg-sky-50 border border-sky-200 rounded-xl outline-none"
          >
            {isOwner && <option value="event_admin">Admin Event</option>}
            <option value="treasurer">Bendahara</option>
            <option value="timekeeper">Juri Waktu</option>
          </select>
        </div>
        {isOwner && (
          <div>
            <label className="block font-bold text-slate-700 mb-1">Ditugaskan pada Event *</label>
            <select
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
              required
              className="w-full p-2.5 bg-sky-50 border border-sky-200 rounded-xl outline-none"
            >
              {events.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="flex justify-end gap-2 pt-4 border-t border-sky-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 text-slate-600 font-bold cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="btn-orange px-5 py-2 rounded-xl font-extrabold cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Menyimpan...' : 'Simpan Akun'}
          </button>
        </div>
      </form>
    </>
  );
};

// =========================================================================
// COPY FROM EVENT MODAL
// =========================================================================
export const CopyFromEventModalContent: React.FC<{
  mode: 'categories' | 'races';
  otherEvents: SwimEvent[];
  ageCategories: AgeCategory[];
  onClose: () => void;
  onCopy: (sourceEventId: string, mode: 'categories' | 'races') => Promise<void>;
}> = ({ mode, otherEvents, ageCategories, onClose, onCopy }) => {
  const [sourceEvId, setSourceEvId] = useState(otherEvents[0]?.id || '');
  const [copying, setCopying] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceEvId) return;
    setCopying(true);
    try {
      await onCopy(sourceEvId, mode);
      onClose();
    } finally {
      setCopying(false);
    }
  };

  return (
    <>
      <div className="flex justify-between items-center mb-5 border-b border-sky-100 pb-3">
        <h3 className="text-lg font-black text-sky-950">Salin dari Event Lain</h3>
        <button type="button" onClick={onClose} className="text-slate-400 cursor-pointer">
          <i className="fas fa-times"></i>
        </button>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4 text-sm">
        <div>
          <label className="block font-bold text-slate-700 mb-1">Pilih Event Sumber *</label>
          <select
            value={sourceEvId}
            onChange={(e) => setSourceEvId(e.target.value)}
            required
            className="w-full p-3 bg-sky-50 border border-sky-200 rounded-xl font-bold outline-none"
          >
            {otherEvents.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name} ({ageCategories.filter((c) => c.event_id === e.id).length} KU)
              </option>
            ))}
          </select>
        </div>
        <div className="flex justify-end gap-2 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 text-slate-600 font-bold cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={copying}
            className="btn-blue px-5 py-2 rounded-xl font-extrabold cursor-pointer disabled:opacity-60"
          >
            {copying ? 'Menyalin...' : 'Salin Sekarang'}
          </button>
        </div>
      </form>
    </>
  );
};

// =========================================================================
// PAYMENT PROOF MODAL
// =========================================================================
export const PaymentProofModalContent: React.FC<{
  reg: Registration;
  onApprove: () => Promise<void>;
  onClose: () => void;
}> = ({ reg, onApprove, onClose }) => (
  <>
    <div className="flex justify-between items-center mb-4 border-b border-sky-100 pb-3">
      <h3 className="text-base font-black text-sky-950">
        Bukti Transfer • {reg.nomor_registrasi}
      </h3>
      <button type="button" onClick={onClose} className="text-slate-400 cursor-pointer">
        <i className="fas fa-times"></i>
      </button>
    </div>
    <div className="bg-sky-50 p-3 rounded-2xl mb-4 max-h-96 overflow-y-auto flex justify-center">
      {reg.bukti_bayar_url && (
        <img
          src={reg.bukti_bayar_url}
          alt="Bukti Transfer"
          className="max-w-full h-auto rounded-xl"
        />
      )}
    </div>
    <div className="flex justify-end gap-2">
      <button
        type="button"
        onClick={async () => {
          await onApprove();
          onClose();
        }}
        className="btn-green px-5 py-2.5 rounded-xl text-xs font-extrabold cursor-pointer"
      >
        Setujui Lunas
      </button>
    </div>
  </>
);

// =========================================================================
// DELETE EVENT CONFIRMATION MODAL
// =========================================================================
export const DeleteEventModalContent: React.FC<{
  ev: SwimEvent;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}> = ({ ev, onConfirm, onClose }) => {
  const [deleting, setDeleting] = useState(false);
  return (
    <div className="text-center">
      <h3 className="text-lg font-black text-sky-950 mb-2">Hapus Event &ldquo;{ev.name}&rdquo;?</h3>
      <p className="text-xs text-slate-500 mb-6">
        Seluruh data event (KU, Nomor Lomba, Pendaftaran, Seri) akan dihapus permanen.
      </p>
      <div className="flex gap-2 justify-center">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold text-sm cursor-pointer"
        >
          Batal
        </button>
        <button
          type="button"
          disabled={deleting}
          onClick={async () => {
            setDeleting(true);
            try {
              await onConfirm();
              onClose();
            } finally {
              setDeleting(false);
            }
          }}
          className="px-5 py-2 rounded-xl bg-rose-600 text-white font-extrabold text-sm cursor-pointer disabled:opacity-60"
        >
          {deleting ? 'Menghapus...' : 'Ya, Hapus Semua'}
        </button>
      </div>
    </div>
  );
};
