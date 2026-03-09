
import React from 'react';
import { 
  LayoutDashboard, 
  Users, 
  BookOpen, 
  Settings, 
  Calendar, 
  FileText, 
  GraduationCap,
  ChevronRight
} from 'lucide-react';

interface SidebarItemProps {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
}

const SidebarItem: React.FC<SidebarItemProps> = ({ icon, label, active, onClick }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
      active 
        ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' 
        : 'text-slate-600 hover:bg-slate-100 hover:text-blue-600'
    }`}
  >
    {icon}
    <span className="font-medium flex-1 text-left">{label}</span>
    {active && <ChevronRight size={16} />}
  </button>
);

interface LayoutProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  children: React.ReactNode;
  activeYearLabel: string;
}

const Layout: React.FC<LayoutProps> = ({ activeTab, setActiveTab, children, activeYearLabel }) => {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
    { id: 'years', label: 'Tahun Ajaran', icon: <Calendar size={20} /> },
    { id: 'kkm', label: 'Pengaturan KKM', icon: <Settings size={20} /> },
    { id: 'students', label: 'Data Siswa', icon: <Users size={20} /> },
    { id: 'input-grades', label: 'Input Nilai', icon: <BookOpen size={20} /> },
    { id: 'grade-list', label: 'Daftar Nilai', icon: <FileText size={20} /> },
    { id: 'report-card', label: 'Kartu Nilai', icon: <GraduationCap size={20} /> },
  ];

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sidebar */}
      <aside className="w-72 bg-white border-r border-slate-200 hidden lg:flex flex-col p-6 sticky top-0 h-screen">
        <div className="flex items-center gap-3 mb-10 px-2">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-xl">
            E
          </div>
          <div>
            <h1 className="font-bold text-slate-800 text-lg leading-tight">EduAssess</h1>
            <p className="text-xs text-slate-400">Panel Evaluasi Guru</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1">
          {menuItems.map((item) => (
            <SidebarItem
              key={item.id}
              icon={item.icon}
              label={item.label}
              active={activeTab === item.id}
              onClick={() => setActiveTab(item.id)}
            />
          ))}
        </nav>

        <div className="mt-auto p-4 bg-slate-50 rounded-2xl border border-slate-100">
          <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold mb-1">Tahun Ajaran Aktif</p>
          <div className="flex items-center gap-2 text-slate-700">
            <Calendar size={14} className="text-blue-500" />
            <span className="text-sm font-semibold">{activeYearLabel}</span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 h-screen overflow-y-auto">
        <header className="bg-white/80 backdrop-blur-md border-b border-slate-200 px-8 py-4 sticky top-0 z-10 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              {menuItems.find(m => m.id === activeTab)?.label}
            </h2>
            <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
              <span>Sistem Penilaian</span>
              <span>/</span>
              <span className="text-blue-500 font-medium">{menuItems.find(m => m.id === activeTab)?.label}</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
             <div className="text-right hidden sm:block">
                <p className="text-sm font-semibold text-slate-800">Guru Pengajar</p>
                <p className="text-xs text-slate-500">Administrator Sistem</p>
             </div>
             <img src="https://picsum.photos/40/40" alt="Avatar" className="w-10 h-10 rounded-full border-2 border-slate-100" />
          </div>
        </header>

        <div className="p-8 pb-12">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;
