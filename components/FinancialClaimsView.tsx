
import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import DataTable from './DataTable';
import * as XLSX from 'xlsx';

// Requirement: Sorted alphabetically
export const SCHOOLS = [ 
  "اريحا وأبو ترابة المختلطة", "اريحا وأبو ترابة للبنين", "العالية الأساسية المختلطة", "مغير الأساسية المختلطة", 
  "مغير الثانوية للبنات", "مغير الثانوية للبنين", "مغير الأساسية للبنين", "مسعر الأساسية المختلطة", 
  "عمر بن الخطاب الثانوية", "الجدعا الأساسية للبنين", "الجدعا الثانوية للبنات", "الجدعا الأساسية المختلطة", 
  "ام سلمة الأساسية المختلطة", "المنصورة الأساسية المختلطة", "شيحان الأساسية المختلطة", "عبدالله بن توفيق للبنين", 
  "القصرالأساسية الثانية", "عبد الوهاب المجالي الثانوية", "القصر الثانوية للبنات", "القصر الأساسية الاولى", 
  "صفية بنت عبد المطلب الأساسية المختلطة", "الخنساء الأساسية المختلطة", "حي مشهور الأساسية المختلطة", 
  "حي مشهور الأساسية للبنين", "المستقبل المهنية الشاملة", "داوود الثانوية للبنين", "الياروت الأساسية المختلطة", 
  "الياروت الثانوية للبنات", "دمنة الأساسية المختلطة", "دمنة الثانوية للبنين", "خديجة بنت خويلد المختلطة", 
  "عثمان بن عفان الأساسية للبنين", "الربة الأساسية للبنين", "الربة الثانوية للبنين", "الأمير زيد بن الحسين المهنية", 
  "الربة الثانوية للبنات", "الربة الأساسية المختلطة الأولى", "الربة الأساسية المختلطة الثانية", "الربة الغربية الثانوية للبنات", 
  "ذات النطاقين الأساسية المختلطة", "الروضة الأساسية المختلطة", "الروضة الأساسية للبنين", "عائشة بنت ابي بكر المختلطة", 
  "حمود الثانوية للبنين", "حمود الأساسية المختلطة", "السماكية الأساسية للبنين", "مصعب بن عمير الأساسية للبنين", 
  "السماكية الثانوية للبنات", "الرشايدة الأساسية المختلطة", "فقوع الأساسية للبنين", "فقوع الأساسية المختلطة", 
  "خالد بن الوليد الثانوية", "ام سدرة الأساسية المختلطة", "ام هلال الأساسية المختلطة", "أسماء بنت ابي بكر المختلطة", 
  "فقوع الثانوية للبنات", "آمنة بنت وهب المختلطة", "الزهراء الثانوية للبنين", "الزهراء الثانوية للبنات", 
  "امرع الأساسية المختلطة", "امرع الثانوية للبنات", "امرع الثانوية للبنين", "شحتور الأساسية المختلطة", 
  "صرفا الأساسية المختلطة", "صرفا الثانوية للبنات", "صرفا لثانوية للبنين", "صرفا الأساسية للبنين", 
  "رفيدة الاسلمية المختلطة", "النويعم الأساسية المختلطة", "فاطمة الزهراء المختلطة", "رابعة العدوية المختلطة" 
].sort((a, b) => a.localeCompare(b, 'ar'));

const INITIAL_FINANCIAL_COLUMNS = [ "الرقم", "الاسم", "الرقم الوطني", "اللواء", "التخصص", "المدرسة", "سبب التكليف", "تاريخ المباشرة", "تاريخ الانفكاك", "شهر 2", "شهر 3", "شهر 4", "شهر 5", "شهر 6" ];
const STORAGE_KEY = 'bawabat_financial_claims_v1_store';
const COLUMNS_STORAGE_KEY = 'bawabat_financial_columns_v2';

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

const FinancialClaimsView: React.FC<any> = ({ columnWidths, onColumnWidthChange, onBack, darkMode, showGrid }) => {
  const [selectedSchool, setSelectedSchool] = useState<string>(SCHOOLS[0]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [schoolSearchQuery, setSchoolSearchQuery] = useState<string>(''); // Sidebar search
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(new Date());
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [columns, setColumns] = useState<string[]>(() => {
    const saved = localStorage.getItem(COLUMNS_STORAGE_KEY);
    return saved ? JSON.parse(saved) : INITIAL_FINANCIAL_COLUMNS;
  });
  
  const dataRef = useRef<Record<string, any[]>>({});
  const [dataStore, setDataStore] = useState<Record<string, any[]>>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : {};
  });

  useEffect(() => { dataRef.current = dataStore; }, [dataStore]);

  const performSave = useCallback((updatedStore?: Record<string, any[]>) => {
    setIsSaving(true);
    const storeToSave = updatedStore || dataRef.current;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(storeToSave));
    setLastSaved(new Date());
    setTimeout(() => setIsSaving(false), 500);
  }, []);

  const handleDataChange = useCallback((newRows: any[]) => {
    setDataStore(prev => {
      const next = { ...prev, [selectedSchool]: newRows };
      performSave(next);
      return next;
    });
  }, [selectedSchool, performSave]);

  const handleImportExcel = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const wb = XLSX.read(evt.target?.result, { type: 'binary', cellDates: true });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rawData = XLSX.utils.sheet_to_json(ws);
        const newRows = rawData.map((row: any, index: number) => {
          const mappedRow: any = { id: String(index + 1) };
          columns.forEach(col => {
            if (col === "الرقم") mappedRow[col] = String(index + 1);
            else if (row[col] !== undefined) mappedRow[col] = col.includes("تاريخ") ? formatExcelDate(row[col]) : String(row[col]);
            else mappedRow[col] = "";
          });
          return mappedRow;
        });
        handleDataChange(newRows);
      } catch (err) { alert("خطأ في استيراد الملف."); }
    };
    reader.readAsBinaryString(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const currentRows = useMemo(() => dataStore[selectedSchool] || Array.from({ length: 50 }, (_, i) => ({ id: String(i + 1), ...Object.fromEntries(columns.slice(1).map(col => [col, ''])) })), [dataStore, selectedSchool, columns]);

  const filteredSchools = useMemo(() => {
    if (!schoolSearchQuery.trim()) return SCHOOLS;
    return SCHOOLS.filter(s => s.toLowerCase().includes(schoolSearchQuery.toLowerCase().trim()));
  }, [schoolSearchQuery]);

  return (
    <div className={`flex h-[calc(100vh-80px)] overflow-hidden ${darkMode ? 'bg-slate-900 text-white' : 'bg-slate-50 text-slate-900'}`}>
      <input type="file" ref={fileInputRef} onChange={handleImportExcel} accept=".xlsx, .xls, .csv" className="hidden" />
      
      {/* Sidebar - Hidden on print */}
      <aside className={`w-72 border-l flex flex-col shadow-xl z-20 print:hidden ${darkMode ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
        <div className="p-5 border-b bg-gradient-to-br from-indigo-700 to-black text-white">
          <div className="flex items-center gap-3 mb-4">
            <button onClick={onBack} className="p-1.5 hover:bg-white/10 rounded-lg transition-all"><svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 rotate-180" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg></button>
            <h2 className="font-black text-lg">المطالبات المالية</h2>
          </div>
          
          {/* Requirement: School Search in sidebar */}
          <div className="relative">
            <input 
              type="text" 
              placeholder="ابحث عن مدرسة..." 
              value={schoolSearchQuery} 
              onChange={(e) => setSchoolSearchQuery(e.target.value)}
              className="w-full bg-white/10 border border-white/20 rounded-xl py-2 px-4 text-xs font-bold outline-none placeholder-white/50 focus:bg-white/20 transition-all"
            />
          </div>

          <div className="flex items-center gap-2 mt-3">
            <div className={`w-1.5 h-1.5 rounded-full ${isSaving ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'}`}></div>
            <span className="text-[9px] font-black uppercase text-white/60">{isSaving ? 'مزامنة...' : `آخر حفظ: ${lastSaved?.toLocaleTimeString()}`}</span>
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto custom-scrollbar p-2">
          {filteredSchools.length > 0 ? (
            filteredSchools.map((school) => (
              <button key={school} onClick={() => setSelectedSchool(school)} className={`w-full text-right px-4 py-3 rounded-xl text-[11px] font-bold transition-all mb-1 ${selectedSchool === school ? (darkMode ? 'bg-indigo-900/30 text-indigo-400 border border-indigo-800/50 shadow-inner' : 'bg-indigo-50 text-indigo-700 border border-indigo-100 shadow-sm') : (darkMode ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-100')}`}>
                <span className="truncate">{school}</span>
              </button>
            ))
          ) : (
            <div className="text-center py-10 text-slate-400 text-xs font-black">لا توجد مدارس مطابقة</div>
          )}
        </div>
      </aside>
      
      <main className="flex-1 flex flex-col overflow-hidden p-4 space-y-4 print:space-y-0 print:p-0 print:block">
        
        {/* Toolbar - Hidden on print */}
        <div className="flex items-center gap-3 bg-white p-3 rounded-2xl shadow-sm border border-slate-100 dark:bg-slate-800 dark:border-slate-700 print:hidden">
           {/* Print Button */}
           <button onClick={() => window.print()} className="flex items-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-800 text-white rounded-xl text-[11px] font-black shadow-lg shadow-slate-300 transition-all active:scale-95 border border-slate-600 whitespace-nowrap">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
             </svg>
             <span>طباعة</span>
           </button>

           <button onClick={() => fileInputRef.current?.click()} className="flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[11px] font-black shadow-lg shadow-emerald-200 transition-all active:scale-95 border border-emerald-500 whitespace-nowrap">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
             <span>استيراد Excel</span>
           </button>
           
           <input type="text" placeholder="بحث بالاسم/الوطني داخل الجدول..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className={`flex-1 border text-sm font-bold pr-4 pl-4 py-2 rounded-xl outline-none ${darkMode ? 'bg-slate-900 border-slate-700 text-white' : 'bg-slate-100 border-slate-200'}`} />
        </div>

        {/* Print Title - Visible only on print */}
        <div className="hidden print:block text-center mb-4 mt-2">
            <h1 className="text-2xl font-black text-black">كشف المطالبات المالية</h1>
            <h2 className="text-xl font-bold text-slate-700 mt-1">{selectedSchool}</h2>
        </div>

        <div className={`flex-1 rounded-[2rem] shadow-2xl border overflow-hidden print:border-none print:shadow-none print:h-auto print:overflow-visible ${darkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
          <DataTable specialization={selectedSchool} columns={columns} initialRows={currentRows} onRowsChange={handleDataChange} searchQuery={searchQuery} columnWidths={columnWidths} onColumnWidthChange={onColumnWidthChange} fontSize={13} fontColor={darkMode ? '#f1f5f9' : '#1e293b'} showGrid={showGrid} enableSelection={true} />
        </div>
      </main>
    </div>
  );
};

export default FinancialClaimsView;
