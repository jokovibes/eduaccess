
import React, { useState } from 'react';
import { AcademicYear, Student, Grade } from '../types';
import { Plus, Trash2, CheckCircle, Loader2 } from 'lucide-react';
import { supabase } from '../supabaseClient';
import { toast } from 'react-hot-toast';

interface AcademicYearManagerProps {
  years: AcademicYear[];
  setYears: React.Dispatch<React.SetStateAction<AcademicYear[]>>;
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  setGrades: React.Dispatch<React.SetStateAction<Grade[]>>;
}

const AcademicYearManager: React.FC<AcademicYearManagerProps> = ({ years, setYears, setStudents, setGrades }) => {
  const [newYear, setNewYear] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const addYear = async () => {
    if (!newYear.trim()) return;
    setIsProcessing(true);
    const id = Math.random().toString(36).substr(2, 9);
    const isFirst = years.length === 0;

    try {
      const { error } = await supabase.from('academic_years').insert([{
        id,
        year: newYear,
        isActive: isFirst
      }]);
      if (error) throw error;

      setYears([...years, { id, year: newYear, isActive: isFirst }]);
      setNewYear('');
      toast.success('Tahun ajaran baru ditambahkan.');
    } catch (err: any) {
      toast.error('Gagal menambah: ' + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const deleteYear = async (id: string) => {
    if (!confirm('PERINGATAN: Menghapus tahun ajaran akan menghapus SEMUA data siswa, nilai, dan KKM yang terkait dengan tahun ini. Lanjutkan?')) return;
    setIsProcessing(true);
    try {
      // 1. Delete grades
      const { error: gradeErr } = await supabase.from('grades').delete().eq('academicYearId', id);
      if (gradeErr) throw gradeErr;

      // 2. Delete students
      const { error: studentErr } = await supabase.from('students').delete().eq('academicYearId', id);
      if (studentErr) throw studentErr;

      // 3. Delete KKMs
      const { error: kkmErr } = await supabase.from('kkms').delete().eq('academicYearId', id);
      if (kkmErr) throw kkmErr;

      // 4. Delete year
      const { error } = await supabase.from('academic_years').delete().eq('id', id);
      if (error) throw error;

      // 5. Update local state
      setYears(years.filter(y => y.id !== id));
      setStudents(prev => prev.filter(s => s.academicYearId !== id));
      setGrades(prev => prev.filter(g => g.academicYearId !== id));
      
      toast.success('Tahun ajaran dan semua data terkait berhasil dihapus.');
    } catch (err: any) {
      console.error(err);
      toast.error('Gagal menghapus: ' + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const toggleActive = async (id: string) => {
    setIsProcessing(true);
    try {
      // 1. Nonaktifkan semua (menggunakan filter yang selalu benar untuk bypass batasan update-all)
      const { error: resetErr } = await supabase.from('academic_years').update({ isActive: false }).not('id', 'is', null);
      if (resetErr) throw resetErr;

      // 2. Aktifkan yang dipilih
      const { error: setErr } = await supabase.from('academic_years').update({ isActive: true }).eq('id', id);
      if (setErr) throw setErr;

      setYears(years.map(y => ({ ...y, isActive: y.id === id })));
      toast.success('Tahun ajaran aktif diubah.');
    } catch (err: any) {
      toast.error('Gagal mengubah status: ' + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h3 className="font-bold text-slate-800 mb-4">Tambah Tahun Ajaran Baru</h3>
        <div className="flex gap-3">
          <input 
            type="text" 
            placeholder="Contoh: 2025/2026"
            className="flex-1 border border-slate-200 rounded-xl px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none"
            value={newYear}
            onChange={(e) => setNewYear(e.target.value)}
          />
          <button 
            onClick={addYear}
            disabled={isProcessing}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-xl flex items-center gap-2 font-medium transition-colors disabled:opacity-50"
          >
            {isProcessing ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />} Tambah
          </button>
        </div>
      </div>

      <div className="bg-white overflow-hidden rounded-2xl border border-slate-200 shadow-sm">
        <table className="w-full text-left">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Tahun Ajaran</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-center">Status Aktif</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {years.map((y) => (
              <tr key={y.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-6 py-4 font-semibold text-slate-700">{y.year}</td>
                <td className="px-6 py-4 text-center">
                  <button 
                    disabled={isProcessing}
                    onClick={() => toggleActive(y.id)}
                    className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold transition-all ${
                      y.isActive 
                        ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' 
                        : 'bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200'
                    }`}
                  >
                    {y.isActive ? <CheckCircle size={14} /> : null}
                    {y.isActive ? 'Aktif' : 'Atur Aktif'}
                  </button>
                </td>
                <td className="px-6 py-4 text-right">
                  {!y.isActive && (
                    <button 
                      disabled={isProcessing}
                      onClick={() => deleteYear(y.id)}
                      className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                      title="Hapus Tahun Ajaran"
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AcademicYearManager;
