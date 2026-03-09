
export enum Subject {
  IPA = 'IPA',
  IPS = 'IPS',
  INDONESIAN = 'Bahasa Indonesia',
  MATH = 'Matematika',
  ENGLISH = 'Bahasa Inggris'
}

export type Gender = 'L' | 'P';

export interface AcademicYear {
  id: string;
  year: string;
  isActive: boolean;
}

export interface KKM {
  academicYearId: string;
  subjectScores: Record<Subject, number>;
}

export interface Student {
  id: string;
  nis: string;
  name: string;
  class: string;
  academicYearId: string;
  gender: Gender;
}

export interface Grade {
  studentId: string;
  academicYearId: string;
  scores: Record<Subject, number>;
  notes: string;
  updatedAt: string;
}

export type GradePredicate = 'A' | 'B' | 'C' | 'D';

export interface GradeSummary {
  average: number;
  predicate: GradePredicate;
  isPassing: boolean;
}
