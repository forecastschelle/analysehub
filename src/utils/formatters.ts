import { format, parseISO } from 'date-fns';

export const formatDateDE = (dateString: string): string => {
  if (!dateString) return '';
  try {
    const date = parseISO(dateString);
    if (Number.isNaN(date.getTime())) return '';
    return format(date, 'dd.MM.yyyy');
  } catch {
    return '';
  }
};

export const formatCurrencyEUR = (value: number): string => {
  return new Intl.NumberFormat('de-DE', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
};
