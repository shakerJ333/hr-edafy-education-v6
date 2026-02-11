
import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import DataTable from './DataTable';
import * as XLSX from 'xlsx';

const SUBJECTS = [
  "اللغة العربية", "اللغة الإنجليزية", "التربية الإسلامية", "الاجتماعيات", 
  "التاريخ", "الجغرافيا", "الرياضيات", "العلوم", "الاحياء", "الكيمياء", 
  "الفيزياء", "علوم الأرض", "الحاسوب", "التربية المهنية", "التربية الرياضية", 
  "التربية الفنية", "معلم صف", "تربية طفل", "الثقافة المالية", "التجميل", "التربية الخاصة",
  "علم الاجتماع", "علم النفس", "رعاية صحية"
];

const DEFAULT_COLUMNS = ["الرقم", "الاسم", "الرقم الوطني", "اللواء", "المنطقة", "المؤهل العلمي", "التخصص", "دبلوم تأهيل", "علامة الامتحان", "سنة التخرج", "علامة المؤهل", "الحالة الاجتماعية", "رقم الهاتف1", "رقم الهاتف2", "المدرسة", "سبب التكليف", "تاريخ المباشرة", "تاريخ الانفكاك", "قبل عامين", "قبل عام", "أيام العمل", "أيام العمل الكلي"];
const STORAGE_KEY_PREFIX = 'bawabat_qasr_faqqu_v2_';
const FONT_SETTINGS_KEY = 'bawabat_font_settings_v1';
const SPEC_COLUMNS_KEY = 'bawabat_spec_columns_v1';

const formatExcelDate = (value: any): string => {
  if (!value) return "";
  let date: Date;
  if (value instanceof Date) date = value;
  else if (typeof value === 'number') date = new Date(Math.round((value - 25569) * 86400 * 1000));
  else {
    const d = new Date(value);
    if (!isNaN(d.getTime())) date = d;
    else return String(value);
  }
  return date.toISOString().split('T')[0];
};

const calculateWorkDays = (start: string, end: string): string => {
  if (!start || !end) return "0";
  const startDate = new Date(start);
  const endDate = new Date(end);
  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) return "0";
  const diffDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  return diffDays > 0 ? String(diffDays) : "0";
};

interface SpecializationViewProps {
  title: string;
  color?: string;
  initialSubject?: string;
  initialSearch?: string;
  columnWidths: Record<string, number>;
  onColumnWidthChange: (newWidths: Record<string, number>) => void;
  onBack: () => void;
  showGrid?: boolean;
  darkMode?: boolean;
}

const SpecializationView: React.FC<SpecializationViewProps> = ({ 
  title, color, initialSubject, initialSearch, columnWidths, onColumnWidthChange, onBack, showGrid = true, darkMode 
}) => {
  const [selectedSubject, setSelectedSubject] = useState<string>(initialSubject || SUBJECTS[0]);
  const [searchQuery, setSearchQuery] = useState<string>(initialSearch || '');
  const [specFilter, setSpecFilter] = useState<string>('');
  const [selectedRowIds, setSelectedRowIds] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(new Date());
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [fontSize, setFontSize] = useState<number>(() => {
    const saved = localStorage.getItem(`${FONT_SETTINGS_KEY}_size`);
    return saved ? parseInt(saved) : 13;
  });
  const [fontColor, setFontColor] = useState<string>(() => {
    const saved = localStorage.getItem(`${FONT_SETTINGS_KEY}_color`);
    return saved ? saved : '#1e293b';
  });

  const [columns] = useState<string[]>(() => {
    const saved = localStorage.getItem(SPEC_COLUMNS_KEY);
    return saved ? JSON.parse(saved) : DEFAULT_COLUMNS;
  });

  const storageKey = `${STORAGE_KEY_PREFIX}${title}`;
  const dataRef = useRef<Record<string, any[]>>({});
  
  const [dataStore, setDataStore] = useState<Record<string, any[]>>(() => {
    const savedData = localStorage.getItem(storageKey);
    return savedData ? JSON.parse(savedData) : {};
  });

  useEffect(() => {
    dataRef.current = dataStore;
  }, [dataStore]);

  const performSave = useCallback(() => {
    setIsSaving(true);
    localStorage.setItem(storageKey, JSON.stringify(dataRef.current));
    setLastSaved(new Date());
    setTimeout(() => setIsSaving(false), 500);
  }, [storageKey]);

  const handleDataChange = useCallback((newRows: any[]) => {
    setDataStore(prev => {
      const next = { ...prev, [selectedSubject]: newRows };
      performSave();
      return next;
    });
  }, [selectedSubject, performSave]);

  const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary', cellDates: true });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rawData = XLSX.utils.sheet_to_json(ws);
        const newRows = rawData.map((row: any, index: number) => {
          const mappedRow: any = { id: String(index + 1) };
          columns.forEach(col => {
            if (col === "الرقم") mappedRow[col] = String(index + 1);
            else if (row[col] !== undefined) mappedRow[col] = col.includes("تاريخ") ? formatExcelDate(row[col]) : String(row[col]);
            else mappedRow[col] = "";
          });
          const start = mappedRow["تاريخ المباشرة"];
          const end = mappedRow["تاريخ الانفكاك"];
          mappedRow["أيام العمل"] = calculateWorkDays(start, end);
          mappedRow["أيام العمل الكلي"] = String((parseInt(mappedRow["قبل عامين"]) || 0) + (parseInt(mappedRow["قبل عام"]) || 0) + (parseInt(mappedRow["أيام العمل"]) || 0));
          return mappedRow;
        });
        handleDataChange(newRows);
        alert(`تم استيراد ${newRows.length} سجل بنجاح!`);
      } catch (err) { alert("خطأ في استيراد الملف."); }
    };
    reader.readAsBinaryString(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const currentRows = useMemo(() => dataStore[selectedSubject] || Array.from({ length: 200 }, (_, i) => ({ id: String(i + 1), ...Object.fromEntries(columns.slice(1).map(col => [col, ''])) })), [dataStore, selectedSubject, columns]);

  const customFilter = useCallback((row: any) => {
    if (!specFilter.trim()) return true;
    const q = specFilter.toLowerCase().trim();
    return String(row["التخصص"] || "").toLowerCase().includes(q);
  }, [specFilter]);

  return (
    <div className={`flex flex-col h-[calc(100vh-80px)] overflow-hidden ${darkMode ? 'text-slate-100' : 'text-slate-900'}`}>
      <input type="file" ref={fileInputRef} onChange={handleImportExcel} accept=".xlsx, .xls, .csv" className="hidden" />
      
      {/* Header Controls - Hidden on Print */}
      <div className={`${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} border-b px-6 py-3 flex flex-col lg:flex-row items-center justify-between shadow-sm z-30 gap-4 print:hidden`}>
        <div className="flex items-center gap-4 w-full lg:w-auto">
          <button onClick={onBack} className={`p-2 rounded-xl text-slate-400 transition-colors ${darkMode ? 'hover:bg-slate-800' : 'hover:bg-slate-100'}`}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
          </button>
          <div>
            <h2 className={`text-lg font-black leading-tight flex items-center gap-2`}>
              <span className={`w-2 h-6 rounded-full bg-gradient-to-b ${color || 'from-indigo-500 to-indigo-700'}`}></span>
              {title}
            </h2>
            <div className="flex items-center gap-1">
               <div className={`w-1.5 h-1.5 rounded-full ${isSaving ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500'}`}></div>
               <span className="text-[9px] text-slate-400 font-black uppercase tracking-widest">{isSaving ? 'مزامنة...' : `محفوظ: ${lastSaved?.toLocaleTimeString()}`}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          {/* زر الطباعة */}
          <button 
            onClick={() => window.print()} 
            className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-800 text-white rounded-xl text-xs font-black shadow-lg shadow-slate-300 transition-all active:scale-95 border border-slate-600"
            title="طباعة الجدول"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
            <span>طباعة</span>
          </button>

          {/* زر استيراد البيانات */}
          <button 
            onClick={() => fileInputRef.current?.click()} 
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black shadow-lg shadow-emerald-200 transition-all active:scale-95 border border-emerald-500"
            title="استيراد بيانات من ملف Excel"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <span>استيراد من Excel</span>
          </button>

          <div className="relative group">
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-indigo-500">
               <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" /></svg>
            </div>
            <input 
              type="text" 
              placeholder="تصفية بالتخصص..." 
              value={specFilter} 
              onChange={(e) => setSpecFilter(e.target.value)} 
              className={`w-40 border text-[11px] font-black pr-9 pl-4 py-2 rounded-xl transition-all outline-none border-indigo-200 focus:ring-2 focus:ring-indigo-500/20 ${darkMode ? 'bg-slate-800 text-white placeholder-slate-500' : 'bg-indigo-50 text-indigo-900 placeholder-indigo-300'}`} 
            />
          </div>

          <div className="relative flex-1 lg:flex-none lg:w-48">
            <input type="text" placeholder="بحث بالاسم/الوطني..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className={`w-full border text-sm font-bold pr-10 pl-4 py-2 rounded-xl outline-none ${darkMode ? 'bg-slate-800 border-slate-700 text-white focus:bg-slate-700' : 'bg-slate-100 border-slate-200 focus:bg-white'}`} />
          </div>

          <div className={`flex items-center rounded-xl p-1 border ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-200'}`}>
            <select value={selectedSubject} onChange={(e) => setSelectedSubject(e.target.value)} className={`bg-transparent font-black py-1 px-3 text-xs outline-none cursor-pointer ${darkMode ? 'text-white' : 'text-slate-700'}`}>
              {SUBJECTS.map((subject) => ( <option key={subject} value={subject} className={darkMode ? 'bg-slate-800' : ''}>{subject}</option> ))}
            </select>
          </div>
        </div>
      </div>

      <div className="hidden print:block text-center mb-4 mt-2">
         <h1 className="text-2xl font-black text-black">{title}</h1>
         <h2 className="text-xl font-bold text-slate-700 mt-1">{selectedSubject}</h2>
      </div>

      <main className={`flex-1 p-3 overflow-hidden flex flex-col print:h-auto print:overflow-visible ${darkMode ? 'bg-slate-900' : 'bg-slate-50/50 print:bg-white'}`}>
        <div className={`flex-1 rounded-3xl shadow-xl border overflow-hidden relative print:border-none print:shadow-none ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
          <DataTable specialization={selectedSubject} columns={columns} initialRows={currentRows} onRowsChange={handleDataChange} searchQuery={searchQuery} customFilter={customFilter} columnWidths={columnWidths} onColumnWidthChange={onColumnWidthChange} onSelectionChange={setSelectedRowIds} fontSize={fontSize} fontColor={fontColor} showGrid={showGrid} enableSelection={false} />
        </div>
      </main>
    </div>
  );
};

export default SpecializationView;
