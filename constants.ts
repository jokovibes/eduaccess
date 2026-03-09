
import { Subject, AcademicYear, Student, Grade, KKM } from './types';

export const SUBJECTS: Subject[] = [
  Subject.IPA,
  Subject.IPS,
  Subject.INDONESIAN,
  Subject.MATH,
  Subject.ENGLISH
];

export const INITIAL_ACADEMIC_YEARS: AcademicYear[] = [
  { id: '1', year: '2023/2024', isActive: false },
  { id: '2', year: '2024/2025', isActive: true }
];

export const INITIAL_KKM: KKM[] = [
  { 
    academicYearId: '1', 
    subjectScores: {
      [Subject.IPA]: 70,
      [Subject.IPS]: 70,
      [Subject.INDONESIAN]: 75,
      [Subject.MATH]: 65,
      [Subject.ENGLISH]: 70
    }
  },
  { 
    academicYearId: '2', 
    subjectScores: {
      [Subject.IPA]: 75,
      [Subject.IPS]: 75,
      [Subject.INDONESIAN]: 78,
      [Subject.MATH]: 70,
      [Subject.ENGLISH]: 75
    }
  }
];

export const INITIAL_STUDENTS: Student[] = [
  { id: 's1', nis: '1001', name: 'Budi Santoso', class: '7A', academicYearId: '2', gender: 'L' },
  { id: 's2', nis: '1002', name: 'Siti Aminah', class: '7A', academicYearId: '2', gender: 'P' },
  { id: 's3', nis: '1003', name: 'Andi Wijaya', class: '7B', academicYearId: '2', gender: 'L' },
  { id: 's4', nis: '1004', name: 'Lani Marlina', class: '7B', academicYearId: '2', gender: 'P' },
];

export const INITIAL_GRADES: Grade[] = [
  {
    studentId: 's1',
    academicYearId: '2',
    scores: {
      [Subject.IPA]: 85,
      [Subject.IPS]: 78,
      [Subject.INDONESIAN]: 90,
      [Subject.MATH]: 72,
      [Subject.ENGLISH]: 88
    },
    notes: 'Pertahankan prestasi di mata pelajaran bahasa.',
    updatedAt: new Date().toISOString()
  },
  {
    studentId: 's2',
    academicYearId: '2',
    scores: {
      [Subject.IPA]: 65,
      [Subject.IPS]: 70,
      [Subject.INDONESIAN]: 75,
      [Subject.MATH]: 58,
      [Subject.ENGLISH]: 60
    },
    notes: 'Perlu bimbingan ekstra di mata pelajaran eksakta.',
    updatedAt: new Date().toISOString()
  }
];
