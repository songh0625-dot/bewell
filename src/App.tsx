import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Upload, 
  CheckCircle2, 
  AlertCircle, 
  Search, 
  ArrowRightLeft, 
  Download,
  Trash2,
  Clock,
  User,
  CreditCard,
  History
} from 'lucide-react';
import { format } from 'date-fns';
import { Transaction, ReconciliationResult } from './types';
import { reconcile, parseCSVData } from './lib/reconciler';
import { cn } from './lib/utils';

const SAMPLE_STORE_DATA = `2024-02-23, 15000, 김철수(박지민)
2024-02-23, 25000, 이영희
2024-02-23, 10000, 박지민
2024-02-23, 50000, 김철수
2024-02-23, 30000, 최유진`;

const SAMPLE_BANK_DATA = `2024-02-23, 15000, 박지민
2024-02-23, 23000, 이영희
2024-02-23, 10000, 박지민
2024-02-23, 30000, 최유진
2024-02-23, 45000, 정우성`;

export default function App() {
  const [storeInput, setStoreInput] = useState('');
  const [bankInput, setBankInput] = useState('');
  const [activeTab, setActiveTab] = useState<'input' | 'result'>('input');

  const storeTransactions = useMemo(() => parseCSVData(storeInput, 'store'), [storeInput]);
  const bankTransactions = useMemo(() => parseCSVData(bankInput, 'bank'), [bankInput]);

  const reconciliationResults = useMemo(() => {
    if (storeTransactions.length === 0 && bankTransactions.length === 0) return [];
    return reconcile(storeTransactions, bankTransactions);
  }, [storeTransactions, bankTransactions]);

  const stats = useMemo(() => {
    const total = reconciliationResults.length;
    const matched = reconciliationResults.filter(r => r.status === 'matched').length;
    const mismatched = reconciliationResults.filter(r => r.status === 'mismatched').length;
    const missingBank = reconciliationResults.filter(r => r.status === 'missing_bank').length;
    const missingStore = reconciliationResults.filter(r => r.status === 'missing_store').length;
    return { total, matched, mismatched, missingBank, missingStore };
  }, [reconciliationResults]);

  const handleLoadSample = () => {
    setStoreInput(SAMPLE_STORE_DATA);
    setBankInput(SAMPLE_BANK_DATA);
  };

  const handleClear = () => {
    setStoreInput('');
    setBankInput('');
    setActiveTab('input');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-6 py-4 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2 rounded-lg">
              <ArrowRightLeft className="text-white w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">입출금 대조기</h1>
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Transaction Reconciler</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <button 
              onClick={handleLoadSample}
              className="text-sm font-medium text-indigo-600 hover:text-indigo-700 transition-colors"
            >
              샘플 데이터 불러오기
            </button>
            <button 
              onClick={handleClear}
              className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-all"
              title="초기화"
            >
              <Trash2 size={20} />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-6 space-y-6">
        {/* Navigation Tabs */}
        <div className="flex bg-slate-200/50 p-1 rounded-xl w-fit">
          <button
            onClick={() => setActiveTab('input')}
            className={cn(
              "px-6 py-2 rounded-lg text-sm font-semibold transition-all duration-200",
              activeTab === 'input' ? "bg-white text-indigo-600 shadow-sm" : "text-slate-600 hover:text-slate-900"
            )}
          >
            데이터 입력
          </button>
          <button
            onClick={() => setActiveTab('result')}
            className={cn(
              "px-6 py-2 rounded-lg text-sm font-semibold transition-all duration-200",
              activeTab === 'result' ? "bg-white text-indigo-600 shadow-sm" : "text-slate-600 hover:text-slate-900"
            )}
          >
            대조 결과
          </button>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'input' ? (
            <motion.div
              key="input"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-6"
            >
              {/* Store Input */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
                <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <History className="w-4 h-4 text-indigo-500" />
                    <h2 className="font-semibold text-slate-800">매장 출금 기록</h2>
                  </div>
                  <span className="text-xs font-mono text-slate-400">{storeTransactions.length} records</span>
                </div>
                <div className="p-5 flex-1 flex flex-col space-y-3">
                  <p className="text-xs text-slate-500">형식: 날짜(YYYY-MM-DD), 금액, 이름</p>
                  <textarea
                    value={storeInput}
                    onChange={(e) => setStoreInput(e.target.value)}
                    placeholder="2024-02-23, 15000, 김철수..."
                    className="flex-1 min-h-[300px] w-full p-4 font-mono text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all resize-none"
                  />
                </div>
              </div>

              {/* Bank Input */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col">
                <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-emerald-500" />
                    <h2 className="font-semibold text-slate-800">은행 입금 내역</h2>
                  </div>
                  <span className="text-xs font-mono text-slate-400">{bankTransactions.length} records</span>
                </div>
                <div className="p-5 flex-1 flex flex-col space-y-3">
                  <p className="text-xs text-slate-500">형식: 날짜(YYYY-MM-DD), 금액, 이름</p>
                  <textarea
                    value={bankInput}
                    onChange={(e) => setBankInput(e.target.value)}
                    placeholder="2024-02-23, 15000, 김철수..."
                    className="flex-1 min-h-[300px] w-full p-4 font-mono text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-transparent outline-none transition-all resize-none"
                  />
                </div>
              </div>

              {/* Action Card */}
              <div className="md:col-span-2 bg-indigo-50 rounded-2xl p-6 border border-indigo-100 flex flex-col md:flex-row items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                  <div className="bg-white p-3 rounded-xl shadow-sm">
                    <Search className="text-indigo-600 w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="font-bold text-indigo-900">데이터 대조 분석</h3>
                    <p className="text-sm text-indigo-700">날짜와 이름(부분 일치 포함)을 기준으로 입출금 내역을 비교합니다.</p>
                  </div>
                </div>
                <button
                  onClick={() => setActiveTab('result')}
                  disabled={storeTransactions.length === 0 && bankTransactions.length === 0}
                  className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 disabled:opacity-50 disabled:shadow-none transition-all flex items-center gap-2"
                >
                  대조 시작하기
                  <ArrowRightLeft size={18} />
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="result"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="space-y-6"
            >
              {/* Stats Grid */}
              <div className="flex items-center justify-between gap-4">
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 flex-1">
                  <StatCard label="전체 항목" value={stats.total} icon={<Search size={20} />} color="slate" />
                  <StatCard label="정상 대조" value={stats.matched} icon={<CheckCircle2 size={20} />} color="emerald" />
                  <StatCard label="금액 불일치" value={stats.mismatched} icon={<AlertCircle size={20} />} color="amber" />
                  <StatCard label="은행 누락" value={stats.missingBank} icon={<AlertCircle size={20} />} color="amber" />
                  <StatCard label="매장 누락" value={stats.missingStore} icon={<AlertCircle size={20} />} color="rose" />
                </div>
                <button
                  onClick={() => {
                    const headers = "상태,매장_날짜,매장_금액,매장_이름,은행_날짜,은행_금액,은행_이름,차액\n";
                    const rows = reconciliationResults.map(r => {
                      return [
                        r.status,
                        r.storeRecord?.rawDate || '',
                        r.storeRecord?.amount || '',
                        r.storeRecord?.name || '',
                        r.bankRecord?.rawDate || '',
                        r.bankRecord?.amount || '',
                        r.bankRecord?.name || '',
                        r.diffAmount || 0
                      ].join(',');
                    }).join('\n');
                    const blob = new Blob(["\uFEFF" + headers + rows], { type: 'text/csv;charset=utf-8;' });
                    const link = document.createElement("a");
                    link.href = URL.createObjectURL(blob);
                    link.download = `reconciliation_${format(new Date(), 'yyyyMMdd_HHmm')}.csv`;
                    link.click();
                  }}
                  className="hidden md:flex flex-col items-center justify-center gap-2 p-4 bg-white border border-slate-200 rounded-2xl hover:bg-slate-50 transition-all text-slate-600"
                >
                  <Download size={24} />
                  <span className="text-xs font-bold uppercase tracking-wider">CSV 저장</span>
                </button>
              </div>

              {/* Results Table */}
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100">
                        <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">상태</th>
                        <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">매장 기록 (출금)</th>
                        <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">은행 내역 (입금)</th>
                        <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-wider">금액 차이</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {reconciliationResults.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-6 py-12 text-center text-slate-400 italic">
                            대조할 데이터가 없습니다. 먼저 데이터를 입력해주세요.
                          </td>
                        </tr>
                      ) : (
                        reconciliationResults.map((result, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                            <td className="px-6 py-4">
                              <StatusBadge status={result.status} />
                            </td>
                            <td className="px-6 py-4">
                              {result.storeRecord ? (
                                <TransactionInfo transaction={result.storeRecord} />
                              ) : (
                                <span className="text-slate-300 italic text-sm">-</span>
                              )}
                            </td>
                            <td className="px-6 py-4">
                              {result.bankRecord ? (
                                <TransactionInfo transaction={result.bankRecord} />
                              ) : (
                                <span className="text-slate-300 italic text-sm">-</span>
                              )}
                            </td>
                            <td className="px-6 py-4">
                              {result.diffAmount !== undefined && (
                                <div className="flex flex-col">
                                  <span className={cn(
                                    "text-sm font-bold font-mono",
                                    result.diffAmount === 0 ? "text-emerald-600" : 
                                    result.diffAmount > 0 ? "text-blue-600" : "text-rose-600"
                                  )}>
                                    {result.diffAmount === 0 ? "0원" : 
                                      `${result.diffAmount > 0 ? '+' : ''}${result.diffAmount.toLocaleString()}원`}
                                  </span>
                                  {result.diffAmount !== 0 && (
                                    <span className="text-[10px] text-slate-400">
                                      {result.diffAmount > 0 ? "은행 입금이 더 많음" : "은행 입금이 더 적음"}
                                    </span>
                                  )}
                                </div>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-slate-400 text-sm">
          <p>© 2024 입출금 대조 시스템. 정확한 대조를 위해 데이터 형식을 확인해주세요.</p>
          <div className="flex items-center gap-6">
            <a href="#" className="hover:text-indigo-600 transition-colors">도움말</a>
            <a href="#" className="hover:text-indigo-600 transition-colors">데이터 보안</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

function StatCard({ label, value, icon, color }: { label: string, value: number, icon: React.ReactNode, color: string }) {
  const colors: Record<string, string> = {
    slate: "bg-slate-50 text-slate-600 border-slate-200",
    emerald: "bg-emerald-50 text-emerald-600 border-emerald-100",
    amber: "bg-amber-50 text-amber-600 border-amber-100",
    rose: "bg-rose-50 text-rose-600 border-rose-100",
  };

  return (
    <div className={cn("p-4 rounded-2xl border flex items-center gap-4 bg-white shadow-sm", colors[color])}>
      <div className={cn("p-2 rounded-xl", colors[color].split(' ')[0], "bg-white shadow-inner")}>
        {icon}
      </div>
      <div>
        <p className="text-xs font-bold opacity-70 uppercase tracking-wider">{label}</p>
        <p className="text-2xl font-black font-mono">{value}</p>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: ReconciliationResult['status'] }) {
  const configs = {
    matched: { label: "일치", color: "bg-emerald-100 text-emerald-700 border-emerald-200" },
    mismatched: { label: "불일치", color: "bg-amber-100 text-amber-700 border-amber-200" },
    missing_bank: { label: "은행 누락", color: "bg-amber-100 text-amber-700 border-amber-200" },
    missing_store: { label: "매장 누락", color: "bg-rose-100 text-rose-700 border-rose-200" },
  };

  const config = configs[status];

  return (
    <span className={cn("px-2.5 py-1 rounded-full text-[10px] font-bold border uppercase tracking-tight", config.color)}>
      {config.label}
    </span>
  );
}

function TransactionInfo({ transaction }: { transaction: Transaction }) {
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <span className="font-mono font-bold text-slate-900">{transaction.amount.toLocaleString()}원</span>
        <span className="text-xs text-slate-400">|</span>
        <span className="text-xs font-medium text-slate-600 flex items-center gap-1">
          <User size={10} />
          {transaction.name}
        </span>
      </div>
      <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono">
        <span>{transaction.rawDate}</span>
      </div>
    </div>
  );
}
