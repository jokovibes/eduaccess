
import React, { useState } from 'react';
import { Student, AcademicYear, Gender, Grade } from '../types';
import { UserPlus, Search, User, Trash2 } from 'lucide-react';
import { supabase } from '../supabaseClient';
import { toast } from 'react-hot-toast';

interface StudentManagerProps {
  students: Student[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  years: AcademicYear[];
  activeYear: AcademicYear;
  setGrades: React.Dispatch<React.SetStateAction<Grade[]>>;
}

const StudentManager: React.FC<StudentManagerProps> = ({ students, setStudents, years, activeYear, setGrades }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    nis: '',
    name: '',
    class: '',
    gender: 'L' as Gender,
    academicYearId: activeYear.id
  });
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    if (students.some(s => s.nis === formData.nis && s.academicYearId === formData.academicYearId)) {
      setError('NIS sudah terdaftar untuk tahun ajaran ini.');
      setIsSubmitting(false);
      return;
    }

    const newStudent: Student = {
      ...formData,
      id: Math.random().toString(36).substr(2, 9)
    };

    try {
      const { error: dbError } = await supabase.from('students').insert([newStudent]);
      if (dbError) throw dbError;

      setStudents([...students, newStudent]);
      setFormData({ ...formData, nis: '', name: '', class: '' });
      setShowForm(false);
      toast.success('Data siswa berhasil disimpan ke database.');
    } catch (err: any) {
      console.error(err);
      toast.error('Gagal menyimpan ke database: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const deleteStudent = async (id: string) => {
    if (!confirm('Yakin ingin menghapus data siswa ini? Semua nilai terkait juga akan terhapus.')) return;
    try {
      // 1. Delete grades first (cascading)
      const { error: gradeError } = await supabase.from('grades').delete().eq('studentId', id);
      if (gradeError) throw gradeError;

      // 2. Delete student
      const { error } = await supabase.from('students').delete().eq('id', id);
      if (error) throw error;

      // 3. Update local state
      setStudents(students.filter(s => s.id !== id));
      setGrades(prev => prev.filter(g => g.studentId !== id));
      
      toast.success('Siswa dan nilai terkait berhasil dihapus.');
    } catch (err: any) {
      console.error(err);
      toast.error('Gagal menghapus data: ' + err.message);
    }
  };

  const filteredStudents = students.filter(s => {
    const matchesSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         s.nis.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  }).sort((a, b) => {
    // Sort by year first (desc), then name
    const yearA = years.find(y => y.id === a.academicYearId)?.year || '';
    const yearB = years.find(y => y.id === b.academicYearId)?.year || '';
    if (yearA !== yearB) return yearB.localeCompare(yearA);
    return a.name.localeCompare(b.name);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Cari siswa (Nama/NIS)..." 
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        <button 
          onClick={() => setShowForm(!showForm)}
          className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl flex items-center justify-center gap-2 font-semibold shadow-lg shadow-blue-200 transition-all"
        >
          <UserPlus size={18} /> {showForm ? 'Batal' : 'Tambah Siswa'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-8 rounded-3xl border border-blue-100 shadow-xl shadow-blue-50/50 space-y-6">
          <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <User className="text-blue-600" /> Profil Siswa Baru
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-600">Nomor Induk Siswa (NIS)</label>
              <input 
                required
                type="text"
                className="w-full px-4 py-2 border border-slate-200 rounded-xl outline-none"
                value={formData.nis}
                onChange={e => setFormData({ ...formData, nis: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-600">Nama Lengkap</label>
              <input 
                required
                type="text"
                className="w-full px-4 py-2 border border-slate-200 rounded-xl outline-none"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-600">Kelas</label>
              <input 
                required
                type="text"
                className="w-full px-4 py-2 border border-slate-200 rounded-xl outline-none"
                value={formData.class}
                onChange={e => setFormData({ ...formData, class: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-600">Jenis Kelamin</label>
              <select 
                className="w-full px-4 py-2 border border-slate-200 rounded-xl outline-none"
                value={formData.gender}
                onChange={e => setFormData({ ...formData, gender: e.target.value as Gender })}
              >
                <option value="L">Laki-laki</option>
                <option value="P">Perempuan</option>
              </select>
            </div>
          </div>
          {error && <p className="text-rose-500 text-sm font-medium">{error}</p>}
          <div className="flex justify-end gap-3 pt-4">
             <button disabled={isSubmitting} type="submit" className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-2.5 rounded-xl font-bold transition-all disabled:opacity-50 flex items-center gap-2">
               {isSubmitting && <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />}
               Simpan Data Siswa
             </button>
          </div>
        </form>
      )}

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-50/80 border-b border-slate-200">
            <tr>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">NIS</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Nama Lengkap</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Kelas</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Tahun Ajaran</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredStudents.length > 0 ? filteredStudents.map(s => (
              <tr key={s.id} className="hover:bg-slate-50/50 transition-colors group">
                <td className="px-6 py-4 font-mono text-slate-500 text-sm">{s.nis}</td>
                <td className="px-6 py-4 font-bold text-slate-800">{s.name}</td>
                <td className="px-6 py-4 text-slate-600 font-medium">{s.class}</td>
                <td className="px-6 py-4">
                  <span className="px-2 py-1 bg-slate-100 text-slate-600 rounded-lg text-xs font-bold">
                    {years.find(y => y.id === s.academicYearId)?.year || '-'}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                   <button 
                    onClick={() => deleteStudent(s.id)} 
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                    title="Hapus Siswa"
                   >
                     <Trash2 size={18} />
                   </button>
                </td>
              </tr>
            )) : (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-slate-400 italic">Belum ada data siswa.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default StudentManager;
