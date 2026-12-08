import { Timestamp } from 'firebase/firestore';
import { SwimEvent } from '../types';

declare global {
  interface Window {
    html2pdf?: () => {
      set: (opt: Record<string, unknown>) => {
        from: (el: HTMLElement) => {
          save: () => Promise<void>;
        };
      };
    };
  }
}

export function formatRp(num: number | undefined | null): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(num || 0);
}

export function formatDate(dateStr?: string): string {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  return isNaN(d.getTime())
    ? dateStr
    : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function timestampToMillis(ts?: Timestamp | number | null): number {
  if (!ts) return 0;
  if (typeof ts === 'number') return ts;
  if (typeof ts.toMillis === 'function') return ts.toMillis();
  return 0;
}

export function generateId(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 10; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function generateRegId(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `REG-${code}`;
}

export function emailToKey(email: string): string {
  return email.trim().toLowerCase().replace(/[^a-z0-9]/g, '_');
}

export function calculateAge(dob?: string, eventDate?: string): number {
  if (!dob || !eventDate) return 0;
  const birth = new Date(dob);
  const event = new Date(eventDate);
  if (isNaN(birth.getTime()) || isNaN(event.getTime())) return 0;
  let age = event.getFullYear() - birth.getFullYear();
  const m = event.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && event.getDate() < birth.getDate())) age--;
  return Math.max(0, age);
}

export function getSeedingLanes(maxLanes: number): number[] {
  const lanes: number[] = [];
  let center = Math.floor(maxLanes / 2);
  if (center < 1) center = 1;
  lanes.push(center);
  for (let i = 1; i <= maxLanes; i++) {
    if (center + i <= maxLanes) lanes.push(center + i);
    if (center - i >= 1) lanes.push(center - i);
  }
  return lanes.slice(0, maxLanes);
}

export function parseSwimTime(timeStr?: string): number {
  if (!timeStr || typeof timeStr !== 'string') return Infinity;
  const clean = timeStr.trim().toUpperCase();
  if (!clean || clean === 'NT' || clean === '-') return Infinity;
  const parts = clean.split(':');
  const sec =
    parts.length === 2
      ? (parseInt(parts[0], 10) || 0) * 60 + (parseFloat(parts[1]) || 0)
      : parseFloat(parts[0]) || Infinity;
  return isNaN(sec) || sec <= 0 ? Infinity : Math.round(sec * 1000);
}

export function generateSplitTimes(timeStr: string, distance: number): string {
  if (!timeStr || distance <= 50) return '';
  const totalMs = parseSwimTime(timeStr);
  if (totalMs === Infinity || totalMs === 0) return '';
  const splits: string[] = [];
  const splitCount = Math.floor(distance / 50);
  let accumulatedMs = 0;
  const avgSplitMs = totalMs / splitCount;

  for (let i = 1; i < splitCount; i++) {
    accumulatedMs += avgSplitMs;
    const s = Math.floor(accumulatedMs / 1000);
    const m = Math.floor(s / 60);
    const sec = s % 60;
    const frac = Math.floor((accumulatedMs % 1000) / 10);
    splits.push(
      `${m > 0 ? m + ':' : ''}${sec.toString().padStart(2, '0')}.${frac.toString().padStart(2, '0')}`
    );
  }
  return splits.length > 0 ? `Splits: ${splits.join(' - ')}` : '';
}

export function calculateEventRegistrationFee(
  ev: SwimEvent | null | undefined,
  selectedRacePrices: number[]
): { total: number; label: string } {
  if (!ev) return { total: 0, label: 'Total Tagihan' };
  const count = selectedRacePrices.length;
  const baseFee = Number(ev.baseFee) || 0;
  const useRacePrice = ev.useRacePrice !== false;
  const bundleEnabled = Boolean(ev.bundleEnabled);
  const minRaces = Number(ev.bundleMinRaces) || 3;
  const bundlePrice = Number(ev.bundlePrice) || 0;
  const bundleExtra = Number(ev.bundleExtraPrice) || 0;
  const waiveBase = Boolean(ev.bundleWaiveBase);

  if (bundleEnabled && count >= minRaces) {
    const activeBase = waiveBase ? 0 : baseFee;
    let extraCost = 0;
    if (count > minRaces) {
      if (bundleExtra > 0) {
        extraCost = (count - minRaces) * bundleExtra;
      } else if (useRacePrice) {
        const sorted = [...selectedRacePrices].sort((a, b) => b - a);
        extraCost = sorted.slice(minRaces).reduce((acc, p) => acc + p, 0);
      }
    }
    const total = activeBase + bundlePrice + extraCost;
    return {
      total,
      label: `Paket Bundling ${minRaces} No (${formatRp(bundlePrice)})${activeBase > 0 ? ` + Dasar ${formatRp(activeBase)}` : ''}${extraCost > 0 ? ` + Tambahan ${formatRp(extraCost)}` : ''}`,
    };
  }

  const racesSum = useRacePrice ? selectedRacePrices.reduce((acc, p) => acc + p, 0) : 0;
  const total = baseFee + racesSum;
  return {
    total,
    label: `Total Tagihan (Dasar ${formatRp(baseFee)}${useRacePrice ? ` + ${count} Nomor Lomba` : ''})`,
  };
}

export function compressImageFile(
  file: File,
  maxWidth = 1280,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context tidak tersedia'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = String(event.target?.result || '');
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function downloadPDFElement(
  elementId: string,
  filename: string,
  showToast: (msg: string, type?: 'info' | 'success' | 'error') => void
): void {
  const element = document.getElementById(elementId);
  if (!element) {
    showToast('Data tidak ditemukan untuk diunduh', 'error');
    return;
  }
  if (!window.html2pdf) {
    showToast('Library PDF belum siap, silakan coba sesaat lagi.', 'error');
    return;
  }
  showToast('Menyiapkan dokumen PDF...', 'info');
  element.classList.add('pdf-container');
  const noPrintElements = element.querySelectorAll<HTMLElement>('.no-print');
  noPrintElements.forEach((el) => {
    el.style.display = 'none';
  });

  const isPortrait =
    filename.includes('Buku_Acara') ||
    filename.includes('Tiket') ||
    filename.includes('Hasil') ||
    filename.includes('Klasemen');

  const opt = {
    margin: [0.3, 0.3, 0.3, 0.3],
    filename: `${filename}.pdf`,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
    jsPDF: {
      unit: 'in',
      format: 'a4',
      orientation: isPortrait ? 'portrait' : 'landscape',
    },
  };

  window
    .html2pdf()
    .set(opt)
    .from(element)
    .save()
    .then(() => {
      showToast('PDF berhasil diunduh!', 'success');
      element.classList.remove('pdf-container');
      noPrintElements.forEach((el) => {
        el.style.display = '';
      });
    })
    .catch(() => {
      element.classList.remove('pdf-container');
      noPrintElements.forEach((el) => {
        el.style.display = '';
      });
      showToast('Gagal membuat PDF', 'error');
    });
}
