
import React from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { Student, Grade, Subject, KKM, AcademicYear } from '../types';
import { calculateSummary } from '../utils';
import { SUBJECTS } from '../constants';
import { Users, CheckCircle2, AlertCircle, TrendingUp } from 'lucide-react';

interface DashboardProps {
  students: Student[];
  grades: Grade[];
  kkms: KKM[];
  activeYear: AcademicYear;
}

const Dashboard: React.FC<DashboardProps> = ({ students, grades, kkms, activeYear }) => {
  const currentKKMObj = kkms.find(k => k.academicYearId === activeYear.id);
  const kkmScores = currentKKMObj?.subjectScores || SUBJECTS.reduce((acc, s) => ({ ...acc, [s]: 70 }), {} as Record<Subject, number>);
  
  const activeGrades = grades.filter(g => g.academicYearId === activeYear.id);
  const activeStudents = students.filter(s => s.academicYearId === activeYear.id);

  // Statistics
  const totalStudents = activeStudents.length;
  const gradedCount = activeGrades.length;
  const summarized = activeGrades.map(g => calculateSummary(g.scores, kkmScores));
  
  const passedCount = summarized.filter(s => s.isPassing).length;
  const failedCount = gradedCount - passedCount;

  const predicateDistribution = [
    { name: 'Predikat A', value: summarized.filter(s => s.predicate === 'A').length, color: '#10b981' },
    { name: 'Predikat B', value: summarized.filter(s => s.predicate === 'B').length, color: '#3b82f6' },
    { name: 'Predikat C', value: summarized.filter(s => s.predicate === 'C').length, color: '#f59e0b' },
    { name: 'Predikat D', value: summarized.filter(s => s.predicate === 'D').length, color: '#ef4444' },
  ];

  const subjectAverages = SUBJECTS.map(subj => {
    const total = activeGrades.reduce((acc, g) => acc + g.scores[subj], 0);
    return {
      name: subj,
      average: gradedCount > 0 ? Number((total / gradedCount).toFixed(1)) : 0,
      kkm: kkmScores[subj]
    };
  });

  const StatCard = ({ icon: Icon, label, value, subtext, color }: any) => (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex items-start gap-4">
      <div className={`p-3 rounded-xl ${color}`}>
        <Icon size={24} className="text-white" />
      </div>
      <div>
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <h3 className="text-2xl font-bold text-slate-800">{value}</h3>
        <p className="text-xs text-slate-400 mt-1">{subtext}</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-8">
      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          icon={Users} 
          label="Total Siswa" 
          value={totalStudents} 
          subtext={`Tahun Ajaran ${activeYear.year}`} 
          color="bg-indigo-500" 
        />
        <StatCard 
          icon={CheckCircle2} 
          label="Siswa Tuntas" 
          value={passedCount} 
          subtext={`${((passedCount / Math.max(gradedCount, 1)) * 100).toFixed(0)}% dari siswa dinilai`} 
          color="bg-emerald-500" 
        />
        <StatCard 
          icon={AlertCircle} 
          label="Belum Tuntas" 
          value={failedCount} 
          subtext="Berdasarkan rata-rata KKM" 
          color="bg-rose-500" 
        />
        <StatCard 
          icon={TrendingUp} 
          label="Rata-rata Kelas" 
          value={summarized.length > 0 ? (summarized.reduce((a, b) => a + b.average, 0) / summarized.length).toFixed(1) : '0'} 
          subtext="Semua Mata Pelajaran" 
          color="bg-blue-500" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h4 className="font-bold text-slate-800 text-lg">Rata-rata per Mata Pelajaran</h4>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectAverages} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                <Tooltip 
                  cursor={{ fill: '#f8fafc' }}
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}
                />
                <Bar dataKey="average" fill="#3b82f6" radius={[6, 6, 0, 0]} barSize={40} />
                <Bar dataKey="kkm" fill="#cbd5e1" radius={[6, 6, 0, 0]} barSize={10} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
          <h4 className="font-bold text-slate-800 text-lg mb-8">Distribusi Predikat</h4>
          <div className="h-80 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={predicateDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={80}
                  outerRadius={120}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {predicateDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none' }} />
                <Legend verticalAlign="bottom" height={36}/>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
