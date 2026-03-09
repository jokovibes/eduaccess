
import React, { useState, useMemo } from 'react';
import { Student, Grade, AcademicYear, Subject } from '../types';
import { SUBJECTS } from '../constants';
import { Search, Save, CheckCircle2, Loader2 } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { supabase } from '../supabaseClient';

interface GradeEntryProps {
  students: Student[];
  grades: Grade[];
  setGrades: React.Dispatch<React.SetStateAction<Grade[]>>;
  activeYear: AcademicYear;
}

const GradeEntry: React.FC<GradeEntryProps> = ({ students, grades, setGrades, activeYear }) => {
  const [selectedClass, setSelectedClass] = useState('Semua');
  const [searchTerm, setSearchTerm] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const classes = useMemo(() => {
    const cls = Array.from(new Set(students.filter(s => s.academicYearId === activeYear.id).map(s => s.class)));
    return ['Semua', ...cls.sort()];
  }, [students, activeYear]);

  const filteredStudents = students.filter(s => {
    const matchesClass = selectedClass === 'Semua' || s.class === selectedClass;
    const matchesSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase()) || s.nis.includes(searchTerm);
    return s.academicYearId === activeYear.id && matchesClass && matchesSearch;
  });

  const handleScoreChange = (studentId: string, subject: Subject, value: string) => {
    const score = Math.min(100, Math.max(0, parseInt(value) || 0));
    
    setGrades(prev => {
      const existing = prev.find(g => g.studentId === studentId && g.academicYearId === activeYear.id);
      if (existing) {
        return prev.map(g => (g.studentId === studentId && g.academicYearId === activeYear.id) 
          ? { ...g, scores: { ...g.scores, [subject]: score }, updatedAt: new Date().toISOString() } 
          : g
        );
      } else {
        const newScores = SUBJECTS.reduce((acc, subj) => ({ ...acc, [subj]: 0 }), {} as Record<Subject, number>);
        newScores[subject] = score;
        return [...prev, {
          studentId,
          academicYearId: activeYear.id,
          scores: newScores,
          notes: '',
          updatedAt: new Date().toISOString()
        }];
      }
    });
  };

  const saveToDatabase = async () => {
    setIsSaving(true);
    try {
      // Filter only grades for current academic year to avoid accidental cross-year data write
      const gradesToSync = grades.filter(g => g.academicYearId === activeYear.id);
      
      const { error } = await supabase.from('grades').upsert(
        gradesToSync.map(g => ({
          studentId: g.studentId,
          academicYearId: g.academicYearId,
          scores: g.scores,
          notes: g.notes,
          updatedAt: g.updatedAt
        })),
        { onConflict: 'studentId,academicYearId' }
      );

      if (error) throw error;

      toast.success('Semua nilai berhasil disinkronisasi ke database.', {
        position: 'bottom-right',
        style: { borderRadius: '12px', background: '#0f172a', color: '#fff' }
      });
    } catch (err: any) {
      console.error(err);
      toast.error('Gagal menyimpan nilai: ' + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 items-end">
        <div className="flex-1 space-y-2 w-full">
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Cari Nama / NIS</label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
              placeholder="Ketik nama siswa..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        <div className="space-y-2 w-full md:w-48">
          <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Filter Kelas</label>
          <select 
            className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none"
            value={selectedClass}
            onChange={e => setSelectedClass(e.target.value)}
          >
            {classes.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <button 
          onClick={saveToDatabase}
          disabled={isSaving}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-2.5 rounded-xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-emerald-100 disabled:opacity-50"
        >
          {isSaving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />} 
          Simpan Semua
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden overflow-x-auto">
        <table className="w-full text-left min-w-[800px]">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase w-64">Nama Siswa</th>
              {SUBJECTS.map(s => (
                <th key={s} className="px-4 py-4 text-xs font-bold text-slate-500 uppercase text-center">{s}</th>
              ))}
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-center">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredStudents.map(s => {
              const grade = grades.find(g => g.studentId === s.id && g.academicYearId === activeYear.id);
              const isFilled = grade && Object.values(grade.scores).some((v: any) => v > 0);

              return (
                <tr key={s.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-bold text-slate-800">{s.name}</div>
                    <div className="text-xs text-slate-400">NIS: {s.nis} | Kelas: {s.class}</div>
                  </td>
                  {SUBJECTS.map(subj => (
                    <td key={subj} className="px-4 py-4 text-center">
                      <input 
                        type="number" 
                        min="0"
                        max="100"
                        className="w-16 h-10 text-center border border-slate-200 rounded-lg outline-none font-bold"
                        value={grade?.scores[subj] || ''}
                        onChange={e => handleScoreChange(s.id, subj, e.target.value)}
                        placeholder="-"
                      />
                    </td>
                  ))}
                  <td className="px-6 py-4 text-center">
                    {isFilled ? (
                      <span className="inline-flex items-center gap-1 text-emerald-600 font-bold text-xs bg-emerald-50 px-2 py-1 rounded-lg">
                        <CheckCircle2 size={12} /> Terisi
                      </span>
                    ) : (
                      <span className="text-slate-300 font-medium text-xs italic">Kosong</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default GradeEntry;
