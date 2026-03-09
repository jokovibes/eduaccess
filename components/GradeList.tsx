
import React, { useState, useMemo, useRef } from 'react';
import { Student, Grade, AcademicYear, KKM, Subject } from '../types';
import { SUBJECTS } from '../constants';
import { calculateSummary, getPredicateColor } from '../utils';
import { Search, Filter, Edit3, MoreHorizontal, FileDown } from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { toast } from 'react-hot-toast';

interface GradeListProps {
  students: Student[];
  grades: Grade[];
  kkms: KKM[];
  activeYear: AcademicYear;
  years: AcademicYear[];
}

const GradeList: React.FC<GradeListProps> = ({ students, grades, kkms, activeYear, years }) => {
  const tableRef = useRef<HTMLDivElement>(null);
  const [filterYear, setFilterYear] = useState(activeYear.id);
  const [filterClass, setFilterClass] = useState('Semua');
  const [search, setSearch] = useState('');
  const [isDownloading, setIsDownloading] = useState(false);

  const kkmObj = kkms.find(k => k.academicYearId === filterYear);
  const kkmScores = kkmObj?.subjectScores || SUBJECTS.reduce((acc, s) => ({ ...acc, [s]: 70 }), {} as Record<Subject, number>);

  const classes = useMemo(() => {
    const cls = Array.from(new Set(students.filter(s => s.academicYearId === filterYear).map(s => s.class)));
    return ['Semua', ...cls.sort()];
  }, [students, filterYear]);

  const tableData = useMemo(() => {
    return students
      .filter(s => s.academicYearId === filterYear)
      .filter(s => filterClass === 'Semua' || s.class === filterClass)
      .filter(s => s.name.toLowerCase().includes(search.toLowerCase()) || s.nis.includes(search))
      .map(s => {
        const grade = grades.find(g => g.studentId === s.id && g.academicYearId === filterYear);
        const summary = grade ? calculateSummary(grade.scores, kkmScores) : null;
        return { student: s, grade, summary };
      });
  }, [students, grades, filterYear, filterClass, search, kkmScores]);

  const downloadPDF = async () => {
    if (!tableRef.current) return;
    
    setIsDownloading(true);
    const toastId = toast.loading('Menyiapkan PDF Daftar Nilai...');

    try {
      const element = tableRef.current;
      
      const canvas = await html2canvas(element, {
        scale: 3,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        windowWidth: 1400,
        onclone: (clonedDoc) => {
          const clonedElement = clonedDoc.getElementById('grade-list-container');
          if (clonedElement) {
            // Hide "Aksi" column (last th and last td of each row)
            const headerCells = clonedElement.querySelectorAll('th');
            if (headerCells.length > 0) {
              (headerCells[headerCells.length - 1] as HTMLElement).style.display = 'none';
            }
            
            const rows = clonedElement.querySelectorAll('tr');
            rows.forEach(row => {
              const cells = row.querySelectorAll('td');
              if (cells.length > 0) {
                (cells[cells.length - 1] as HTMLElement).style.display = 'none';
              }
            });

            // Hide buttons
            const buttons = clonedElement.querySelectorAll('button');
            buttons.forEach(btn => ((btn as HTMLElement).style.display = 'none'));

            clonedElement.style.padding = '40px';
            clonedElement.style.width = '1400px';
          }
        }
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'mm',
        format: 'a4'
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      
      const imgProps = pdf.getImageProperties(imgData);
      const imgWidth = pdfWidth - 20; // 10mm margin
      const imgHeight = (imgProps.height * imgWidth) / imgProps.width;

      // If it exceeds page height, we'll just let it be for now or scale down
      const finalHeight = imgHeight > (pdfHeight - 20) ? (pdfHeight - 20) : imgHeight;
      const finalWidth = imgHeight > (pdfHeight - 20) ? (imgProps.width * finalHeight) / imgProps.height : imgWidth;
      
      const xOffset = (pdfWidth - finalWidth) / 2;

      pdf.addImage(imgData, 'PNG', xOffset, 10, finalWidth, finalHeight);
      
      const yearLabel = years.find(y => y.id === filterYear)?.year || '';
      pdf.save(`Daftar_Nilai_${yearLabel.replace(/\//g, '-')}_Kelas_${filterClass}.pdf`);
      
      toast.success('PDF berhasil diunduh!', { id: toastId });
    } catch (error) {
      console.error('PDF Error:', error);
      toast.error('Gagal mengunduh PDF.', { id: toastId });
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col lg:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Cari NIS atau nama siswa..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-4">
          <button 
            onClick={downloadPDF}
            disabled={isDownloading || tableData.length === 0}
            className="bg-blue-600 text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-blue-700 transition-all disabled:opacity-50"
          >
            {isDownloading ? (
               <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <FileDown size={18} />
            )}
            Unduh PDF
          </button>
          <div className="flex items-center gap-2">
            <Filter size={18} className="text-slate-400" />
            <select 
              className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none min-w-[120px]"
              value={filterYear}
              onChange={e => setFilterYear(e.target.value)}
            >
              {years.map(y => <option key={y.id} value={y.id}>{y.year}</option>)}
            </select>
          </div>
          <select 
            className="px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl outline-none min-w-[100px]"
            value={filterClass}
            onChange={e => setFilterClass(e.target.value)}
          >
            {classes.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      <div id="grade-list-container" ref={tableRef} className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden overflow-x-auto p-4">
        <div className="mb-6 text-center border-b-2 border-slate-100 pb-6">
          <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tight">Laporan Daftar Nilai Siswa</h1>
          <p className="text-slate-500 font-medium mt-1">SD/SMP EduAssess Terpadu</p>
          <div className="flex justify-center gap-6 mt-4">
            <div className="text-left">
              <p className="text-[10px] font-bold text-slate-400 uppercase">Tahun Ajaran</p>
              <p className="text-sm font-bold text-slate-700">{years.find(y => y.id === filterYear)?.year}</p>
            </div>
            <div className="text-left">
              <p className="text-[10px] font-bold text-slate-400 uppercase">Kelas</p>
              <p className="text-sm font-bold text-slate-700">{filterClass}</p>
            </div>
            <div className="text-left">
              <p className="text-[10px] font-bold text-slate-400 uppercase">Tanggal Cetak</p>
              <p className="text-sm font-bold text-slate-700">{new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
            </div>
          </div>
        </div>
        <table className="w-full text-left min-w-[1000px]">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Siswa</th>
              {SUBJECTS.map(s => (
                <th key={s} className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">
                    {s}
                    <span className="block text-[8px] text-slate-300 font-normal mt-0.5">KKM: {kkmScores[s]}</span>
                </th>
              ))}
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">Rata-rata</th>
              <th className="px-4 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center">Predikat</th>
              <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tableData.length > 0 ? tableData.map(({ student, grade, summary }) => (
              <tr key={student.id} className="hover:bg-slate-50/50 transition-colors group">
                <td className="px-6 py-4">
                  <div className="font-bold text-slate-800">{student.name}</div>
                  <div className="text-[10px] text-slate-400 font-mono">{student.nis} • Kelas {student.class}</div>
                </td>
                {SUBJECTS.map(subj => {
                  const val = grade?.scores[subj] || 0;
                  const belowKKM = val < kkmScores[subj] && val > 0;
                  return (
                    <td key={subj} className={`px-4 py-4 text-center font-bold ${belowKKM ? 'text-rose-600 bg-rose-50/30' : 'text-slate-600'}`}>
                      {val || '-'}
                    </td>
                  );
                })}
                <td className="px-4 py-4 text-center">
                  <span className={`font-bold ${summary?.isPassing ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {summary?.average.toFixed(1) || '-'}
                  </span>
                </td>
                <td className="px-4 py-4 text-center">
                  {summary ? (
                    <span className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${getPredicateColor(summary.predicate)}`}>
                      {summary.predicate}
                    </span>
                  ) : '-'}
                </td>
                <td className="px-6 py-4 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <button className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all opacity-0 group-hover:opacity-100">
                      <Edit3 size={16} />
                    </button>
                    <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-all">
                      <MoreHorizontal size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            )) : (
              <tr>
                <td colSpan={SUBJECTS.length + 4} className="px-6 py-20 text-center text-slate-400 italic">
                  Data tidak ditemukan.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default GradeList;
