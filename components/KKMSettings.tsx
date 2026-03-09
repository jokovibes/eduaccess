
import React, { useState } from 'react';
import { KKM, AcademicYear, Subject } from '../types';
import { SUBJECTS } from '../constants';
import { Target, Save, Book, Loader2 } from 'lucide-react';
import { supabase } from '../supabaseClient';
import { toast } from 'react-hot-toast';

interface KKMSettingsProps {
  kkms: KKM[];
  setKkms: React.Dispatch<React.SetStateAction<KKM[]>>;
  years: AcademicYear[];
  activeYear: AcademicYear;
}

const KKMSettings: React.FC<KKMSettingsProps> = ({ kkms, setKkms, years, activeYear }) => {
  const [isSaving, setIsSaving] = useState(false);
  const [editingKKMs, setEditingKKMs] = useState<Record<string, Record<Subject, number>>>(
    years.reduce((acc, y) => {
      const existing = kkms.find(k => k.academicYearId === y.id);
      acc[y.id] = existing?.subjectScores || SUBJECTS.reduce((sAcc, s) => ({ ...sAcc, [s]: 70 }), {} as Record<Subject, number>);
      return acc;
    }, {} as Record<string, Record<Subject, number>>)
  );

  const updateKKM = (yearId: string, subject: Subject, val: string) => {
    const score = Math.min(100, Math.max(0, parseInt(val) || 0));
    setEditingKKMs({
      ...editingKKMs,
      [yearId]: {
        ...editingKKMs[yearId],
        [subject]: score
      }
    });
  };

  const handleSave = async () => {
    setIsSaving(true);
    const newKkms = Object.entries(editingKKMs).map(([academicYearId, subjectScores]) => ({
      academicYearId,
      subjectScores
    }));

    try {
      const { error } = await supabase.from('kkms').upsert(newKkms, { onConflict: 'academicYearId' });
      if (error) throw error;
      
      setKkms(newKkms);
      toast.success('Konfigurasi KKM berhasil disimpan ke database.');
    } catch (err: any) {
      toast.error('Gagal menyimpan KKM: ' + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-3 mb-8">
          <div className="p-3 bg-indigo-50 rounded-2xl">
            <Target size={24} className="text-indigo-600" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-800">Pengaturan KKM Per Mata Pelajaran</h3>
            <p className="text-sm text-slate-500">Tentukan standar kompetensi minimal untuk setiap mata pelajaran.</p>
          </div>
        </div>

        <div className="space-y-10">
          {years.map(y => {
            // Fix: Use explicit type and safer accumulation for average KKM calculation to resolve TS arithmetic error.
            // This replaces the previous Object.values approach which caused type inference issues.
            const currentYearScores = editingKKMs[y.id] || ({} as Record<Subject, number>);
            const totalKKMSum = SUBJECTS.reduce((acc: number, subj: Subject) => {
              const val = currentYearScores[subj];
              return acc + (Number(val) || 0);
            }, 0);
            const averageKKMDisplay = (totalKKMSum / Math.max(SUBJECTS.length, 1)).toFixed(1);

            return (
              <div key={y.id} className={`p-8 rounded-[32px] border transition-all ${y.isActive ? 'bg-indigo-50/30 border-indigo-200' : 'bg-slate-50 border-slate-100'}`}>
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <p className="text-lg font-bold text-slate-800">Tahun Ajaran {y.year}</p>
                  </div>
                  <div className="text-right">
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Rata-rata KKM</p>
                      <p className="text-xl font-black text-slate-700">
                          {averageKKMDisplay}
                      </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
                  {SUBJECTS.map(subj => (
                    <div key={subj} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center text-center">
                      <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400 mb-3">
                          < Book size={18} />
                      </div>
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">{subj}</label>
                      <input 
                        type="number"
                        className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-center font-bold text-slate-700"
                        value={editingKKMs[y.id][subj]}
                        onChange={e => updateKKM(y.id, subj, e.target.value)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-12 flex justify-end">
          <button 
            onClick={handleSave}
            disabled={isSaving}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-12 py-4 rounded-2xl font-bold flex items-center gap-3 shadow-xl shadow-indigo-100 transition-all disabled:opacity-50"
          >
            {isSaving ? <Loader2 size={20} className="animate-spin" /> : <Save size={20} />} 
            Simpan Semua Konfigurasi
          </button>
        </div>
      </div>
    </div>
  );
};

export default KKMSettings;
