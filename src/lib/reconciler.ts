import { parse, isSameDay } from 'date-fns';
import { Transaction, ReconciliationResult } from '../types';

/**
 * Fuzzy name matching:
 * Checks if names are identical, or if one contains the other (e.g., "김철수(박지민)" vs "박지민")
 */
function isNameMatch(name1: string, name2: string): boolean {
  const n1 = name1.replace(/\s+/g, '').toLowerCase();
  const n2 = name2.replace(/\s+/g, '').toLowerCase();
  
  if (n1 === n2) return true;
  
  // Check for parentheses pattern: 김철수(박지민) -> 박지민
  const extractFromParentheses = (s: string) => {
    const match = s.match(/\(([^)]+)\)/);
    return match ? match[1].replace(/\s+/g, '').toLowerCase() : null;
  };

  const p1 = extractFromParentheses(n1);
  const p2 = extractFromParentheses(n2);

  if (p1 && p1 === n2) return true;
  if (p2 && p2 === n1) return true;
  
  // General containment (optional, but requested for "김철수(박지민)" matching "박지민")
  if (n1.includes(n2) || n2.includes(n1)) return true;

  return false;
}

export function reconcile(storeRecords: Transaction[], bankRecords: Transaction[]): ReconciliationResult[] {
  const results: ReconciliationResult[] = [];
  const matchedBankIds = new Set<string>();

  // Sort store records by date
  const sortedStore = [...storeRecords].sort((a, b) => a.date.getTime() - b.date.getTime());
  const sortedBank = [...bankRecords].sort((a, b) => a.date.getTime() - b.date.getTime());

  sortedStore.forEach(store => {
    // Find potential matches in bank records
    // Criteria: Same day and Name match (fuzzy)
    const potentialMatches = sortedBank.filter(bank => 
      !matchedBankIds.has(bank.id) &&
      isSameDay(bank.date, store.date) &&
      isNameMatch(bank.name, store.name)
    );

    if (potentialMatches.length > 0) {
      // If there are multiple, pick the one with the same amount if possible
      let bestMatch = potentialMatches.find(m => m.amount === store.amount);
      
      // If no exact amount match, pick the first one (since it's the same day/name)
      if (!bestMatch) {
        bestMatch = potentialMatches[0];
      }

      matchedBankIds.add(bestMatch.id);
      
      const diffAmount = bestMatch.amount - store.amount;
      
      results.push({
        storeRecord: store,
        bankRecord: bestMatch,
        status: diffAmount === 0 ? 'matched' : 'mismatched',
        diffAmount: diffAmount
      });
    } else {
      results.push({
        storeRecord: store,
        bankRecord: null,
        status: 'missing_bank'
      });
    }
  });

  // Add remaining bank records as missing in store
  sortedBank.forEach(bank => {
    if (!matchedBankIds.has(bank.id)) {
      results.push({
        storeRecord: null,
        bankRecord: bank,
        status: 'missing_store'
      });
    }
  });

  return results;
}

export function parseCSVData(csvText: string, type: 'store' | 'bank'): Transaction[] {
  if (!csvText.trim()) return [];
  
  const lines = csvText.trim().split(/\r?\n/);
  return lines.map((line, index) => {
    const trimmedLine = line.trim();
    if (!trimmedLine) return null;
    
    // Expected format: Date, Amount, Name
    const parts = trimmedLine.split(',').map(p => p.trim());
    if (parts.length < 3) return null;
    
    const [dateStr, amountStr, name] = parts;
    try {
      const date = parse(dateStr, 'yyyy-MM-dd', new Date());
      if (isNaN(date.getTime())) throw new Error('Invalid date');
      
      return {
        id: `${type}-${index}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        date,
        amount: parseInt(amountStr.replace(/[^0-9]/g, ''), 10),
        name,
        rawDate: dateStr
      };
    } catch (e) {
      console.warn('Failed to parse line:', line, e);
      return null;
    }
  }).filter((t): t is Transaction => t !== null);
}
