export interface Transaction {
  id: string;
  date: Date;
  amount: number;
  name: string;
  rawDate: string;
}

export interface ReconciliationResult {
  storeRecord: Transaction | null;
  bankRecord: Transaction | null;
  status: 'matched' | 'mismatched' | 'missing_bank' | 'missing_store';
  diffAmount?: number;
}
