
import { GradeSummary, GradePredicate, Subject } from './types';

export const calculateSummary = (scores: Record<Subject, number>, kkmScores: Record<Subject, number>): GradeSummary => {
  const vals = Object.values(scores);
  const average = vals.reduce((a, b) => a + b, 0) / vals.length;
  
  let predicate: GradePredicate = 'D';
  if (average >= 86) predicate = 'A';
  else if (average >= 71) predicate = 'B';
  else if (average >= 56) predicate = 'C';

  // Average KKM to determine overall passing status
  const kkmVals = Object.values(kkmScores);
  const averageKKM = kkmVals.reduce((a, b) => a + b, 0) / kkmVals.length;
  const isPassing = average >= averageKKM;

  return { average, predicate, isPassing };
};

export const getPredicateColor = (predicate: GradePredicate) => {
  switch (predicate) {
    case 'A': return 'text-emerald-600 bg-emerald-50 border-emerald-200';
    case 'B': return 'text-blue-600 bg-blue-50 border-blue-200';
    case 'C': return 'text-amber-600 bg-amber-50 border-amber-200';
    case 'D': return 'text-rose-600 bg-rose-50 border-rose-200';
  }
};
