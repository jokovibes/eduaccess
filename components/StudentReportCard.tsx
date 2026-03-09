
import React, { useState, useMemo, useRef } from 'react';
import { Student, Grade, AcademicYear, KKM, Subject } from '../types';
import { SUBJECTS } from '../constants';
import { calculateSummary, getPredicateColor } from '../utils';
import { 
  User, Search, Printer, Download, Sparkles, MessageSquare, 
  BarChart2, Save, ArrowLeft, ArrowRight, FileDown
} from 'lucide-react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts';
import { GoogleGenAI } from "@google/genai";
import { toast } from 'react-hot-toast';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

interface StudentReportCardProps {
  students: Student[];
  grades: Grade[];
  setGrades: React.Dispatch<React.SetStateAction<Grade[]>>;
  kkms: KKM[];
  activeYear: AcademicYear;
}

const StudentReportCard: React.FC<StudentReportCardProps> = ({ students, grades, setGrades, kkms, activeYear }) => {
  const reportRef = useRef<HTMLDivElement>(null);
  const [selectedStudentId, setSelectedStudentId] = useState(students[0]?.id || '');
  const [isEditingNote, setIsEditingNote] = useState(false);
  const [tempNote, setTempNote] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const activeYearStudents = students.filter(s => s.academicYearId === activeYear.id);
  const kkmObj = kkms.find(k => k.academicYearId === activeYear.id);
  const kkmScores = kkmObj?.subjectScores || SUBJECTS.reduce((acc, s) => ({ ...acc, [s]: 70 }), {} as Record<Subject, number>);
  
  const selectedStudent = activeYearStudents.find(s => s.id === selectedStudentId);
  const grade = grades.find(g => g.studentId === selectedStudentId && g.academicYearId === activeYear.id);
  const summary = grade ? calculateSummary(grade.scores, kkmScores) : null;

  const chartData = SUBJECTS.map(s => ({
    subject: s,
    score: grade?.scores[s] || 0,
    fullMark: 100
  }));

  const handleSaveNote = () => {
    if (!selectedStudentId) return;
    setGrades(prev => prev.map(g => 
      (g.studentId === selectedStudentId && g.academicYearId === activeYear.id)
        ? { ...g, notes: tempNote }
        : g
    ));
    setIsEditingNote(false);
  };

  const startEditNote = () => {
    setTempNote(grade?.notes || '');
    setIsEditingNote(true);
  };

  const generateAIFeedback = async () => {
    if (!grade || !selectedStudent) {
      toast.error('Data nilai belum diinput untuk siswa ini.');
      return;
    }

    setIsGenerating(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `Bertindaklah sebagai wali kelas profesional. Berikan feedback singkat (maksimal 2 kalimat) dalam Bahasa Indonesia untuk rapor siswa bernama ${selectedStudent.name}. 
      Berikut rincian nilainya: ${Object.entries(grade.scores).map(([s, v]) => `${s}: ${v} (KKM: ${kkmScores[s as Subject]})`).join(', ')}. 
      Rata-rata: ${summary?.average.toFixed(1)}, Predikat: ${summary?.predicate}. 
      Berikan komentar yang memotivasi, sopan, dan konstruktif.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
      });

      const feedback = response.text;
      if (feedback) {
        setGrades(prev => prev.map(g => 
          (g.studentId === selectedStudentId && g.academicYearId === activeYear.id)
            ? { ...g, notes: feedback.trim(), updatedAt: new Date().toISOString() }
            : g
        ));
        toast.success('Feedback AI berhasil dihasilkan!');
      }
    } catch (error) {
      console.error('Gemini API Error:', error);
      toast.error('Gagal menghasilkan feedback otomatis.');
    } finally {
      setIsGenerating(false);
    }
  };

  const navigateStudent = (dir: 'next' | 'prev') => {
    const idx = activeYearStudents.findIndex(s => s.id === selectedStudentId);
    let nextIdx = dir === 'next' ? idx + 1 : idx - 1;
    if (nextIdx < 0) nextIdx = activeYearStudents.length - 1;
    if (nextIdx >= activeYearStudents.length) nextIdx = 0;
    setSelectedStudentId(activeYearStudents[nextIdx].id);
  };

  const downloadPDF = async () => {
    if (!reportRef.current || !selectedStudent) return;
    
    setIsDownloading(true);
    const toastId = toast.loading('Menyiapkan PDF Rapor...');

    try {
      const element = reportRef.current;
      
      const canvas = await html2canvas(element, {
        scale: 3, // Higher scale for better quality
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        windowWidth: 1200,
        onclone: (clonedDoc) => {
          // Hide interactive elements in the PDF
          const clonedElement = clonedDoc.getElementById('report-card-content');
          if (clonedElement) {
            const buttonsToHide = clonedElement.querySelectorAll('button');
            buttonsToHide.forEach(btn => ((btn as HTMLElement).style.display = 'none'));
            
            // Remove blur decorative elements that might cause rendering issues
            const blurElements = clonedElement.querySelectorAll('.blur-3xl');
            blurElements.forEach(el => ((el as HTMLElement).style.display = 'none'));

            // Ensure the container has a clean background and padding for the PDF
            clonedElement.style.padding = '40px';
            clonedElement.style.backgroundColor = '#ffffff';
            clonedElement.style.borderRadius = '0px';
            clonedElement.style.width = '1200px';
            
            // Show the PDF header
            const pdfHeader = clonedElement.querySelector('#pdf-header');
            if (pdfHeader) {
              (pdfHeader as HTMLElement).style.display = 'block';
            }
          }
        }
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      
      const imgProps = pdf.getImageProperties(imgData);
      const imgWidth = pdfWidth - 20; // 10mm margin on each side
      const imgHeight = (imgProps.height * imgWidth) / imgProps.width;

      // Center horizontally, add 10mm top margin
      // If content is too long, we might need to scale it down to fit one page
      const finalHeight = imgHeight > (pdfHeight - 20) ? (pdfHeight - 20) : imgHeight;
      const finalWidth = imgHeight > (pdfHeight - 20) ? (imgProps.width * finalHeight) / imgProps.height : imgWidth;
      
      const xOffset = (pdfWidth - finalWidth) / 2;
      
      pdf.addImage(imgData, 'PNG', xOffset, 10, finalWidth, finalHeight);
      
      pdf.save(`Rapor_${selectedStudent.name.replace(/\s+/g, '_')}_${activeYear.year.replace(/\//g, '-')}.pdf`);
      
      toast.success('PDF berhasil diunduh!', { id: toastId });
    } catch (error) {
      console.error('PDF Error:', error);
      toast.error('Gagal mengunduh PDF.', { id: toastId });
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <select 
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-blue-500 outline-none appearance-none font-semibold text-slate-700"
            value={selectedStudentId}
            onChange={e => setSelectedStudentId(e.target.value)}
          >
            {activeYearStudents.map(s => (
              <option key={s.id} value={s.id}>{s.nis} - {s.name}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
           <button onClick={() => navigateStudent('prev')} className="p-2.5 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-500"><ArrowLeft size={20}/></button>
           <button onClick={() => navigateStudent('next')} className="p-2.5 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 text-slate-500"><ArrowRight size={20}/></button>
           <div className="w-px h-8 bg-slate-200 mx-2" />
           <button 
             onClick={downloadPDF}
             disabled={isDownloading || !selectedStudent}
             className="bg-slate-800 text-white px-5 py-2.5 rounded-xl font-bold flex items-center gap-2 hover:bg-slate-900 transition-all disabled:opacity-50"
           >
             {isDownloading ? (
               <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
             ) : (
               <FileDown size={18} />
             )}
             Unduh PDF
           </button>
        </div>
      </div>

      {!selectedStudent ? (
        <div className="text-center py-20 text-slate-400">Pilih siswa untuk melihat rapor.</div>
      ) : (
        <div id="report-card-content" ref={reportRef} className="grid grid-cols-1 lg:grid-cols-3 gap-8 p-4 bg-slate-50 rounded-[48px]">
          <div className="lg:col-span-2 space-y-8">
            {/* PDF Header (Hidden in UI, visible in PDF) */}
            <div id="pdf-header" className="hidden mb-8 text-center border-b-2 border-slate-100 pb-8">
              <h1 className="text-3xl font-black text-slate-900 uppercase tracking-tighter">Laporan Hasil Belajar Siswa</h1>
              <p className="text-slate-500 font-bold mt-1">SD/SMP EduAssess Terpadu • Semester Ganjil/Genap</p>
              <div className="flex justify-center gap-12 mt-6">
                <div className="text-left">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Tahun Ajaran</p>
                  <p className="text-sm font-bold text-slate-800">{activeYear.year}</p>
                </div>
                <div className="text-left">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Kelas</p>
                  <p className="text-sm font-bold text-slate-800">{selectedStudent.class}</p>
                </div>
                <div className="text-left">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Tanggal</p>
                  <p className="text-sm font-bold text-slate-800">{new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                </div>
              </div>
            </div>

            <div className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm relative overflow-hidden">
               <div className="absolute -top-10 -right-10 w-40 h-40 bg-blue-50 rounded-full blur-3xl opacity-50" />
               
               <div className="flex flex-col md:flex-row justify-between items-start gap-6 relative">
                  <div className="flex gap-5">
                    <div className="w-20 h-20 bg-slate-100 rounded-3xl flex items-center justify-center text-slate-400">
                      <User size={40} />
                    </div>
                    <div>
                      <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">{selectedStudent.name}</h2>
                      <p className="text-lg font-medium text-slate-500 mt-1">NIS: {selectedStudent.nis} • Kelas {selectedStudent.class}</p>
                      <div className="flex gap-2 mt-4">
                        <span className="px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-xs font-bold border border-blue-100">TP {activeYear.year}</span>
                      </div>
                    </div>
                  </div>

                  {summary && (
                    <div className="text-right">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Rata-rata Nilai</p>
                      <div className="text-6xl font-black text-slate-900">{summary.average.toFixed(1)}</div>
                      <div className={`mt-2 inline-block px-4 py-1.5 rounded-xl border-2 font-black text-lg ${getPredicateColor(summary.predicate)}`}>
                        Predikat {summary.predicate}
                      </div>
                    </div>
                  )}
               </div>

               <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                 {SUBJECTS.map(subj => {
                   const score = grade?.scores[subj] || 0;
                   const kkm = kkmScores[subj];
                   const isPassing = score >= kkm;
                   return (
                     <div key={subj} className="p-5 rounded-3xl bg-slate-50 border border-slate-100 flex flex-col items-center text-center">
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">{subj}</p>
                        <div className={`text-4xl font-black ${score === 0 ? 'text-slate-200' : (isPassing ? 'text-slate-800' : 'text-rose-500')}`}>
                          {score || '-'}
                        </div>
                        <div className="mt-2 text-[8px] font-bold text-slate-400 uppercase">KKM: {kkm}</div>
                        <div className={`mt-2 text-[10px] font-bold uppercase ${score === 0 ? 'text-slate-300' : (isPassing ? 'text-emerald-500' : 'text-rose-400')}`}>
                          {score === 0 ? 'Belum Dinilai' : (isPassing ? 'Tuntas' : 'Tidak Tuntas')}
                        </div>
                     </div>
                   );
                 })}
               </div>
            </div>

            <div className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-amber-50 rounded-xl">
                    <MessageSquare size={20} className="text-amber-500" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-800">Catatan Guru</h3>
                </div>
                {!isEditingNote ? (
                  <button onClick={startEditNote} className="flex items-center gap-2 text-xs font-bold text-blue-600 bg-blue-50 px-3 py-1.5 rounded-xl hover:bg-blue-100">
                    Edit Catatan
                  </button>
                ) : (
                  <button onClick={handleSaveNote} className="flex items-center gap-2 text-xs font-bold text-white bg-emerald-600 px-4 py-1.5 rounded-xl">
                    Simpan
                  </button>
                )}
              </div>
              
              {isEditingNote ? (
                <textarea className="w-full h-32 p-4 bg-slate-50 border border-slate-200 rounded-3xl outline-none" value={tempNote} onChange={e => setTempNote(e.target.value)} />
              ) : (
                <div className="bg-slate-50 p-6 rounded-3xl min-h-[100px] border border-dashed border-slate-200">
                  <p className="text-slate-700 italic font-medium leading-relaxed">"{grade?.notes || 'Belum ada catatan.'}"</p>
                </div>
              )}

              <div className="mt-6 flex gap-3">
                 <button onClick={generateAIFeedback} disabled={isGenerating || !grade} className="flex-1 flex items-center justify-center gap-2 py-3 bg-slate-100 hover:bg-slate-200 rounded-2xl text-slate-600 font-bold text-sm">
                   <Sparkles size={16} className={isGenerating ? 'animate-spin' : ''} /> 
                   {isGenerating ? 'Menghasilkan Feedback...' : 'Generate AI Feedback'}
                 </button>
              </div>
            </div>
          </div>

          <div className="space-y-8">
            <div className="bg-white p-8 rounded-[40px] border border-slate-200 shadow-sm h-full">
              <div className="flex items-center gap-2 mb-8">
                <div className="p-2 bg-blue-50 rounded-xl"><BarChart2 size={20} className="text-blue-500" /></div>
                <h3 className="text-lg font-bold text-slate-800">Visualisasi Nilai</h3>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="80%" data={chartData}>
                    <PolarGrid stroke="#e2e8f0" />
                    <PolarAngleAxis dataKey="subject" tick={{ fontSize: 10, fill: '#64748b' }} />
                    <Radar 
                      name="Skor" 
                      dataKey="score" 
                      stroke="#3b82f6" 
                      fill="#3b82f6" 
                      fillOpacity={0.4} 
                      isAnimationActive={false}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentReportCard;
