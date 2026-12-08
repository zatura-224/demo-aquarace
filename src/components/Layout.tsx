import React from 'react';
import { AdminSession, ROLE_CONFIG, SwimEvent, ToastState, ViewType } from '../types';

interface NavbarProps {
  adminSession: AdminSession | null;
  onNavigate: (view: ViewType, payload?: string | null) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ adminSession, onNavigate }) => {
  const roleInfo = adminSession ? ROLE_CONFIG[adminSession.role] : null;
  return (
    <>
      <div className="sport-stripe w-full no-print"></div>
      <nav className="glass sticky top-0 z-40 px-4 md:px-8 py-3.5 flex justify-between items-center shadow-sm no-print">
        <div
          className="flex items-center gap-3 cursor-pointer group"
          onClick={() => onNavigate('home')}
        >
          <div className="w-11 h-11 bg-gradient-to-br from-sky-500 via-blue-600 to-emerald-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-sky-500/30 group-hover:scale-105 transition">
            <i className="fas fa-swimmer text-xl"></i>
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xl font-black italic tracking-tight text-sky-950 leading-none">
                AQUA<span className="text-orange-500">RACE</span>
              </span>
              <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-700 text-[9px] font-extrabold rounded-md uppercase">
                Junior
              </span>
            </div>
            <span className="text-[11px] font-bold text-sky-600/80 block mt-0.5">
              Swim Competition Arena
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 md:gap-3">
          {adminSession && roleInfo ? (
            <button
              onClick={() => onNavigate(roleInfo.defaultView)}
              className="text-xs md:text-sm font-extrabold text-white btn-orange px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer"
            >
              <i className="fas fa-th-large"></i>
              <span>Panel {roleInfo.label}</span>
            </button>
          ) : (
            <>
              <button
                onClick={() => onNavigate('userPortal')}
                className="text-xs md:text-sm font-bold text-sky-900 bg-sky-100/80 hover:bg-emerald-100 hover:text-emerald-800 px-3.5 py-2.5 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
              >
                <i className="fas fa-ticket-alt text-orange-500"></i>
                <span>Cek Pendaftaran</span>
              </button>
              <button
                onClick={() => onNavigate('adminLogin')}
                className="text-xs md:text-sm font-extrabold text-white btn-blue px-4 py-2.5 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
              >
                <i className="fas fa-user-shield"></i>
                <span className="hidden sm:inline">Login Panitia</span>
              </button>
            </>
          )}
        </div>
      </nav>
    </>
  );
};

interface AdminLayoutProps {
  adminSession: AdminSession;
  activeView: ViewType;
  events: SwimEvent[];
  activeEventId: string;
  activeEvent: SwimEvent | null;
  onNavigate: (view: ViewType, payload?: string | null) => void;
  onChangeActiveEvent: (evId: string) => void;
  onOpenCreateFirstEvent: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  adminSession,
  activeView,
  events,
  activeEventId,
  activeEvent,
  onNavigate,
  onChangeActiveEvent,
  onOpenCreateFirstEvent,
  onLogout,
  children,
}) => {
  const isOwner = adminSession.role === 'owner';
  const roleInfo = ROLE_CONFIG[adminSession.role];

  const allMenus: { id: ViewType; icon: string; label: string }[] = [
    { id: 'adminDashboard', icon: 'fa-chart-pie', label: 'Dashboard' },
    { id: 'adminEvents', icon: 'fa-calendar-check', label: 'Daftar Event' },
    { id: 'adminCategories', icon: 'fa-users-cog', label: 'Kategori Usia' },
    { id: 'adminRaces', icon: 'fa-list-ol', label: 'Nomor Lomba' },
    { id: 'adminRegs', icon: 'fa-id-card', label: 'Pendaftaran' },
    { id: 'adminPayments', icon: 'fa-wallet', label: 'Pembayaran' },
    { id: 'adminHeats', icon: 'fa-water', label: 'Seri (Heats)' },
    { id: 'adminResults', icon: 'fa-stopwatch', label: 'Hasil & Juara' },
    { id: 'adminStandings', icon: 'fa-medal', label: 'Klasemen & Best' },
    {
      id: 'adminAccounts',
      icon: 'fa-user-lock',
      label: isOwner ? 'Kelola Akun' : 'Akun Panitia',
    },
    { id: 'adminCertificates', icon: 'fa-certificate', label: 'Desain Piagam' },
  ];

  const menus = allMenus.filter((m) => roleInfo.allowedViews.includes(m.id));

  return (
    <>
      <div className="sport-stripe w-full no-print"></div>
      <div className="flex min-h-screen flex-col md:flex-row">
        <aside className="sidebar-sporty admin-sidebar no-print">
          <div className="p-6 desktop-brand flex items-center gap-3 border-b border-sky-400/20">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center text-white font-bold shadow-lg shadow-orange-500/30">
              <i className="fas fa-swimmer"></i>
            </div>
            <div>
              <div className="text-base font-black italic text-white tracking-wide leading-none">
                AQUA<span className="text-orange-400">RACE</span>
              </div>
              <div className="text-[11px] font-bold text-emerald-300 mt-1 truncate max-w-[160px]">
                {adminSession.name || roleInfo.label}
              </div>
            </div>
          </div>
          <div className="admin-sidebar-menu">
            {menus.map((m) => {
              const isActive = activeView === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onNavigate(m.id)}
                  className={`admin-nav-item cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-lg shadow-orange-500/30 font-extrabold'
                      : 'text-sky-100/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <i
                    className={`fas ${m.icon} md:mr-3 w-5 text-center ${
                      isActive ? 'text-white' : 'text-emerald-300'
                    }`}
                  ></i>
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>
        </aside>

        <div className="flex-1 flex flex-col min-w-0">
          <header className="bg-white/90 backdrop-blur-md border-b border-sky-100 px-4 md:px-8 py-3.5 flex flex-wrap justify-between items-center gap-3 sticky top-0 z-30 no-print">
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-500 to-emerald-500 text-white flex items-center justify-center md:hidden shadow-md">
                <i className="fas fa-swimmer text-sm"></i>
              </div>
              <span
                className={`px-3 py-1 rounded-xl text-[11px] font-extrabold uppercase tracking-wider ${roleInfo.badgeClass}`}
              >
                {roleInfo.label}
              </span>
              {isOwner ? (
                events.length > 0 ? (
                  <div className="flex items-center gap-2 bg-sky-50 border-2 border-sky-200 px-3.5 py-1.5 rounded-2xl">
                    <span className="text-[11px] font-extrabold text-sky-700 uppercase tracking-wider whitespace-nowrap">
                      <i className="fas fa-trophy text-orange-500 mr-1"></i>Event Aktif:
                    </span>
                    <select
                      value={activeEventId}
                      onChange={(e) => onChangeActiveEvent(e.target.value)}
                      className="bg-transparent font-extrabold text-xs md:text-sm text-sky-950 outline-none cursor-pointer max-w-[200px] sm:max-w-xs truncate"
                    >
                      {events.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.name} ({e.status})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <button
                    onClick={onOpenCreateFirstEvent}
                    className="bg-orange-50 border border-orange-200 text-orange-800 px-3.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                  >
                    <i className="fas fa-exclamation-triangle text-orange-500"></i> Belum Ada Event
                  </button>
                )
              ) : (
                <div className="flex items-center gap-2 bg-sky-50 border border-sky-200 px-3.5 py-1.5 rounded-xl">
                  <i className="fas fa-lock text-emerald-600 text-xs"></i>
                  <span className="text-xs font-extrabold text-sky-950 truncate max-w-[220px] sm:max-w-xs">
                    {activeEvent ? activeEvent.name : 'Event Belum Ditugaskan'}
                  </span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => onNavigate('home')}
                className="text-xs font-bold text-sky-700 hover:text-emerald-700 bg-sky-50 hover:bg-emerald-50 border border-sky-200/70 px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 cursor-pointer"
              >
                <i className="fas fa-external-link-alt"></i>
                <span className="hidden sm:inline">Portal Publik</span>
              </button>
              <button
                onClick={onLogout}
                className="text-xs font-extrabold text-white bg-orange-500 hover:bg-orange-600 px-3.5 py-2 rounded-xl shadow-sm transition flex items-center gap-1.5 cursor-pointer"
              >
                <i className="fas fa-sign-out-alt"></i>
                <span>Keluar</span>
              </button>
            </div>
          </header>
          <main className="flex-1 p-4 md:p-8 admin-main max-w-7xl w-full mx-auto">{children}</main>
        </div>
      </div>
    </>
  );
};

export const NoActiveEventWarning: React.FC<{
  isOwner: boolean;
  onCreateFirst: () => void;
}> = ({ isOwner, onCreateFirst }) => (
  <div className="sport-card rounded-3xl p-12 text-center">
    <div className="w-16 h-16 bg-orange-100 text-orange-600 rounded-2xl flex items-center justify-center mx-auto mb-4 text-2xl">
      <i className="fas fa-calendar-plus"></i>
    </div>
    <h3 className="text-lg font-extrabold text-sky-950">Belum Ada Event Kejuaraan</h3>
    <p className="text-xs text-slate-500 mt-1 mb-6 max-w-md mx-auto">
      {isOwner
        ? 'Silakan buat Event Kejuaraan terlebih dahulu sebelum mengelola Kategori Usia, Nomor Lomba, Pendaftaran, maupun Seri.'
        : 'Akun Anda belum ditugaskan ke Event yang aktif. Hubungi Pemilik WebApp.'}
    </p>
    {isOwner && (
      <button
        onClick={onCreateFirst}
        className="btn-orange px-6 py-3 rounded-xl text-sm font-extrabold transition inline-flex items-center gap-2 cursor-pointer"
      >
        <i className="fas fa-plus"></i> Buat Event Pertama
      </button>
    )}
  </div>
);

export const Toast: React.FC<{ toast: ToastState }> = ({ toast }) => {
  const borderClass =
    toast.type === 'success'
      ? 'border-emerald-500'
      : toast.type === 'error'
        ? 'border-orange-500'
        : 'border-sky-600';
  const iconClass =
    toast.type === 'success'
      ? 'fas fa-check-circle text-emerald-500'
      : toast.type === 'error'
        ? 'fas fa-exclamation-circle text-orange-600'
        : 'fas fa-info-circle text-sky-600';

  return (
    <div
      className={`fixed top-4 right-4 z-50 transform transition-all duration-300 bg-white rounded-2xl shadow-2xl border-l-4 ${borderClass} p-4 flex items-center gap-3 max-w-sm no-print ${
        toast.visible ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-full pointer-events-none'
      }`}
    >
      <i className={`text-xl ${iconClass}`}></i>
      <div className="text-sm font-bold text-slate-800">{toast.msg}</div>
    </div>
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ open, onClose, children }) => {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 bg-sky-950/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto no-print"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 md:p-8 shadow-2xl border-2 border-sky-100 my-8">
        {children}
      </div>
    </div>
  );
};
