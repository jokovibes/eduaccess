
import React, { useState, useEffect } from 'react';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import AcademicYearManager from './components/AcademicYearManager';
import StudentManager from './components/StudentManager';
import GradeEntry from './components/GradeEntry';
import GradeList from './components/GradeList';
import StudentReportCard from './components/StudentReportCard';
import KKMSettings from './components/KKMSettings';
import { AcademicYear, Student, Grade, KKM } from './types';
import { Toaster, toast } from 'react-hot-toast';
import { supabase } from './supabaseClient';
import { Loader2, AlertCircle } from 'lucide-react';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [kkms, setKkms] = useState<KKM[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const fetchData = async () => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const [
        { data: yearsData, error: yearsErr },
        { data: kkmsData, error: kkmsErr },
        { data: studentsData, error: studentsErr },
        { data: gradesData, error: gradesErr }
      ] = await Promise.all([
        supabase.from('academic_years').select('*').order('year', { ascending: false }),
        supabase.from('kkms').select('*'),
        supabase.from('students').select('*'),
        supabase.from('grades').select('*')
      ]);

      // Logging detail jika terjadi error pada salah satu tabel
      if (yearsErr) console.error('Error Academic Years:', yearsErr);
      if (kkmsErr) console.error('Error KKMs:', kkmsErr);
      if (studentsErr) console.error('Error Students:', studentsErr);
      if (gradesErr) console.error('Error Grades:', gradesErr);

      if (yearsErr || kkmsErr || studentsErr || gradesErr) {
        const errorMsg = yearsErr?.message || kkmsErr?.message || studentsErr?.message || gradesErr?.message || 'Gagal terhubung ke tabel database.';
        throw new Error(errorMsg);
      }

      setYears(yearsData || []);
      setKkms(kkmsData || []);
      setStudents(studentsData || []);
      setGrades(gradesData || []);
    } catch (err: any) {
      console.error('Fetch error:', err);
      setFetchError(err.message);
      toast.error(`Database Error: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const activeYear = years.find(y => y.isActive) || (years.length > 0 ? years[0] : { id: 'default', year: '-', isActive: false });

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="flex flex-col items-center justify-center h-[60vh] gap-4 text-center">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin" />
          <div>
            <p className="text-slate-800 font-bold text-lg">Menghubungkan ke Database</p>
            <p className="text-slate-500 text-sm animate-pulse">Mengambil data kurikulum dan siswa...</p>
          </div>
        </div>
      );
    }

    if (fetchError) {
      return (
        <div className="flex flex-col items-center justify-center h-[60vh] gap-6 text-center max-w-md mx-auto">
          <div className="p-4 bg-rose-50 rounded-full">
            <AlertCircle size={48} className="text-rose-500" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">Gagal Memuat Data</h3>
            <p className="text-slate-500 text-sm mb-6 leading-relaxed">
              Sistem tidak dapat mengambil data dari Supabase. Pastikan tabel sudah dibuat di SQL Editor dan kebijakan RLS sudah aktif.
            </p>
            <div className="p-3 bg-slate-100 rounded-xl mb-6 text-xs font-mono text-slate-600 break-all">
              Error: {fetchError}
            </div>
            <button 
              onClick={fetchData}
              className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-2.5 rounded-xl font-bold transition-all shadow-lg shadow-blue-100"
            >
              Coba Lagi
            </button>
          </div>
        </div>
      );
    }

    switch (activeTab) {
      case 'dashboard':
        return <Dashboard students={students} grades={grades} kkms={kkms} activeYear={activeYear} />;
      case 'years':
        return <AcademicYearManager years={years} setYears={setYears} setStudents={setStudents} setGrades={setGrades} />;
      case 'students':
        return <StudentManager students={students} setStudents={setStudents} years={years} activeYear={activeYear} setGrades={setGrades} />;
      case 'input-grades':
        return <GradeEntry students={students} grades={grades} setGrades={setGrades} activeYear={activeYear} />;
      case 'grade-list':
        return <GradeList students={students} grades={grades} kkms={kkms} activeYear={activeYear} years={years} />;
      case 'report-card':
        return <StudentReportCard students={students} grades={grades} setGrades={setGrades} kkms={kkms} activeYear={activeYear} />;
      case 'kkm':
        return <KKMSettings kkms={kkms} setKkms={setKkms} years={years} activeYear={activeYear} />;
      default:
        return <Dashboard students={students} grades={grades} kkms={kkms} activeYear={activeYear} />;
    }
  };

  return (
    <>
      <Toaster />
      <Layout 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        activeYearLabel={activeYear.year}
      >
        {renderContent()}
      </Layout>
    </>
  );
};

export default App;
