
import React, { useState, useEffect, useMemo, useRef, useCallback, useDeferredValue } from 'react';

const REASON_OPTIONS = ["", "شاغر", "لجان", "تخفيف", "بدون راتب", "امومة"];

const calculateWorkDays = (start: string, end: string): string => {
  if (!start || !end || start === "" || end === "") return "0";
  const startDate = new Date(start);
  const endDate = new Date(end);
  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) return "0";
  const diffTime = endDate.getTime() - startDate.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  return diffDays > 0 ? String(diffDays) : "0";
};

const calculateTotalWorkDays = (row: any): string => {
  const g1 = parseInt(row["قبل عامين"]) || 0;
  const g2 = parseInt(row["قبل عام"]) || 0;
  const current = parseInt(row["أيام العمل"]) || 0;
  const total = g1 + g2 + current;
  return total > 0 ? String(total) : "0";
};

/**
 * Optimized Input Component to prevent lag during typing
 */
const CellInput = ({ value, onChange, isReadOnly, isScore, className, style }: any) => {
  const [localValue, setLocalValue] = useState(value || '');
  
  useEffect(() => {
    setLocalValue(value || '');
  }, [value]);

  const handleBlur = () => {
    if (localValue !== value) {
      onChange(localValue);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    let val = e.target.value;
    if (isScore) {
      val = val.replace(/[^0-9]/g, '').slice(0, 2);
    }
    setLocalValue(val);
  };

  if (className?.includes('textarea')) {
    return (
      <textarea
        value={localValue}
        onChange={handleChange}
        onBlur={handleBlur}
        className={className}
        style={style}
      />
    );
  }

  return (
    <input
      type="text"
      value={localValue}
      readOnly={isReadOnly}
      onChange={handleChange}
      onBlur={handleBlur}
      className={className}
      style={style}
    />
  );
};

const DataRow = React.memo(({ 
  row, 
  columns,
  isSelected,
  onSelect,
  onCellChange, 
  onInsertRow,
  onDeleteRow,
  onCopyRow,
  onContextMenu,
  showGrid,
  showSelection,
  onRowMouseDown,
  onRowMouseEnter,
  isMinService
}: any) => {
  const [copied, setCopied] = useState(false);
  const [hoveredCell, setHoveredCell] = useState<string | null>(null);

  const isExceededService = useMemo(() => {
    const totalDays = parseInt(row["أيام العمل الكلي"]) || 0;
    return totalDays >= 280;
  }, [row["أيام العمل الكلي"]]);

  const isOnDuty = useMemo(() => {
    const start = row["تاريخ المباشرة"]?.trim();
    const end = row["تاريخ الانفكاك"]?.trim();
    return start && (!end || end === "");
  }, [row["تاريخ المباشرة"], row["تاريخ الانفكاك"]]);

  const borderClass = showGrid ? 'border-b border-l border-black' : 'border-b border-transparent';

  const handleQuickCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    onCopyRow(row);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <tr 
      data-row-id={row.id}
      onContextMenu={(e) => onContextMenu(e, row)}
      onMouseDown={(e) => onRowMouseDown(e, row.id)}
      onMouseEnter={() => onRowMouseEnter(row.id)}
      className={`group transition-colors duration-75 ${isSelected ? 'bg-indigo-100 dark:bg-indigo-900/60' : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'}`}
    >
      <td className={`sticky right-0 z-20 ${borderClass} flex items-center justify-center gap-2 h-10 px-3 min-w-[210px] bg-inherit shadow-[2px_0_5px_rgba(0,0,0,0.05)] select-none relative`}>
         
         {isMinService && (
            <>
              <div className="absolute top-0 right-0 z-[60] group/min-indicator cursor-help">
                <div className="bg-cyan-500 w-7 h-7 flex items-center justify-center rounded-bl-2xl shadow-sm transition-all duration-300 hover:scale-110 hover:bg-cyan-600 hover:shadow-cyan-500/30">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 text-white animate-pulse" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                </div>
                <div className="absolute top-full right-[-10px] mt-1.5 opacity-0 group-hover/min-indicator:opacity-100 transition-all duration-300 pointer-events-none z-[70] min-w-max translate-y-2 group-hover/min-indicator:translate-y-0">
                  <div className="bg-slate-800 text-white text-[10px] font-bold px-4 py-2 rounded-xl shadow-2xl border border-slate-700/50 backdrop-blur-sm flex flex-col items-center gap-1.5">
                    <div className="flex items-center gap-2">
                       <span className="text-cyan-400 text-xs">★</span>
                       <span className="font-black tracking-tight">صاحب أقل خدمة فعلية</span>
                    </div>
                    <div className="w-full h-px bg-gradient-to-r from-transparent via-slate-600 to-transparent"></div>
                    <span className="text-[9px] text-slate-300 font-medium">المرشح الأول للتعيين (أولوية قصوى)</span>
                    <div className="absolute bottom-full right-4 w-2.5 h-2.5 bg-slate-800 border-l border-t border-slate-700 rotate-45 transform translate-y-1.5 rounded-tl-sm"></div>
                  </div>
                </div>
              </div>
              <div className="absolute inset-0 border border-cyan-500/20 bg-cyan-50/10 pointer-events-none animate-pulse"></div>
            </>
         )}

         {showSelection && (
           <input type="checkbox" checked={isSelected} onChange={() => onSelect(row.id)} className="w-4 h-4 rounded border-slate-300 text-indigo-600 cursor-pointer" />
         )}
         <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity relative z-10 print:hidden">
           <button onClick={handleQuickCopy} className={`p-1 rounded transition-all ${copied ? 'bg-emerald-500 text-white' : 'hover:bg-indigo-100 dark:hover:bg-indigo-900 text-indigo-500'}`} title="نسخ الصف">
             {copied ? <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 pointer-events-none" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg> : <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" /></svg>}
           </button>
           <button onClick={(e) => { e.stopPropagation(); onInsertRow(row.id); }} className="p-1 rounded hover:bg-emerald-100 dark:hover:bg-emerald-900 text-emerald-500" title="إدراج سجل">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
           </button>
           <button onClick={(e) => { e.stopPropagation(); onDeleteRow(row.id); }} className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-900 text-rose-600" title="حذف السجل">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
           </button>
         </div>
         <span className={`text-[10px] font-black min-w-[20px] text-center ${isMinService ? 'text-cyan-600 dark:text-cyan-400' : 'text-slate-500'}`}>{row.id}</span>
      </td>

      {columns.slice(1).map((col: string, idx: number) => {
        const isCalculatedCol = col === "أيام العمل" || col === "أيام العمل الكلي";
        const isTotalDaysCol = col === "أيام العمل الكلي";
        const isMagnifiedCol = col === "الاسم" || col === "رقم الهاتف1" || col === "رقم الهاتف2" || col === "أيام العمل الكلي";
        const isMonthCol = col.startsWith("شهر");
        const isSchoolCol = col === "المدرسة";
        const isQualificationScore = col === "علامة المؤهل";
        const isPhoneCol = col === "رقم الهاتف1" || col === "رقم الهاتف2";
        const isNameCol = col === "الاسم";

        const getDynamicCellStyle = () => {
          if (!isTotalDaysCol) return {};
          const val = parseInt(row[col]) || 0;
          if (val === 0 && !row[col]) return {};
          if (val <= 50) return { backgroundColor: '#15803d', color: '#ffffff' }; 
          if (val <= 150) return { backgroundColor: '#facc15', color: '#000000' }; 
          return { backgroundColor: '#fee2e2', color: '#991b1b' }; 
        };

        const cellStyle = getDynamicCellStyle();
        
        const getColumnBackgroundClass = () => {
          if (isSelected) return ''; 
          if (col === "الاسم" || col === "التخصص") return 'bg-green-50 dark:bg-green-900/20';
          if (col === "تاريخ المباشرة" || col === "تاريخ الانفكاك") return 'bg-blue-50 dark:bg-blue-900/20';
          if (isPhoneCol) return 'bg-orange-100 dark:bg-orange-900/20';
          return '';
        };

        const getTextColorClass = () => {
          if (isNameCol && isOnDuty) return 'text-red-600 dark:text-red-500';
          if (isPhoneCol) return 'text-red-800 dark:text-red-300';
          if (isCalculatedCol) {
            return isTotalDaysCol ? 'inherit' : 'text-indigo-600 dark:text-indigo-400';
          }
          return '';
        };

        return (
          <td 
            key={col} 
            className={`p-0 ${borderClass} relative h-10 transition-colors cell-dynamic-width-${idx} select-text ${getColumnBackgroundClass()}`} 
            style={{ width: `var(--col-width-${idx})`, ...cellStyle }}
            onMouseEnter={() => isMagnifiedCol && row[col] && setHoveredCell(col)}
            onMouseLeave={() => isMagnifiedCol && setHoveredCell(null)}
          >
            {isMagnifiedCol && hoveredCell === col && row[col] && (
              <div className="absolute bottom-full right-1/2 translate-x-1/2 mb-4 z-[999] pointer-events-none print:hidden">
                <div className="bg-slate-500 text-white text-3xl font-black px-6 py-3 rounded-2xl shadow-2xl border border-slate-400 whitespace-nowrap animate-zoom-fast relative flex flex-col items-center">
                  {row[col]}
                  <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-l-[12px] border-l-transparent border-r-[12px] border-r-transparent border-t-[12px] border-t-slate-500 shadow-sm"></div>
                </div>
              </div>
            )}

            {isNameCol && isOnDuty && (
              <div className="absolute top-0 left-0 z-50 pointer-events-none flex items-center justify-center p-0.5 print:hidden">
                <span className="bg-red-600 text-white text-[7px] px-1 rounded-sm font-black shadow-sm" title="الموظف على رأس عمله">على رأس عمله</span>
              </div>
            )}

            {isTotalDaysCol && isExceededService && (
              <div className="absolute inset-x-0 -bottom-1 z-50 flex justify-center pointer-events-none print:hidden">
                <span className="bg-rose-600 text-white text-[7px] px-1 py-0.5 rounded-full font-black animate-bounce shadow-sm">تجاوز الخدمة</span>
              </div>
            )}

            {isMonthCol ? (
               <div className="flex items-center justify-center h-full">
                 <input 
                   type="checkbox" 
                   checked={row[col] === 'true' || row[col] === '1'} 
                   onChange={(e) => onCellChange(row.id, col, e.target.checked.toString())} 
                   className="w-4 h-4 rounded border-slate-300 text-indigo-600 cursor-pointer transition-transform hover:scale-125" 
                 />
               </div>
            ) : col === "سبب التكليف" ? (
              <select value={row[col] || ''} onChange={(e) => onCellChange(row.id, col, e.target.value)} className="w-full h-full px-2 bg-transparent outline-none text-center font-bold table-cell-text appearance-none cursor-pointer dark:text-white">
                {REASON_OPTIONS.map(opt => <option key={opt} value={opt} className="text-black">{opt || "—"}</option>)}
              </select>
            ) : isSchoolCol ? (
              <CellInput 
                value={row[col] || ''} 
                onChange={(val: string) => onCellChange(row.id, col, val)} 
                className="w-full h-full px-1 bg-transparent outline-none text-center font-bold table-cell-text textarea resize-none whitespace-normal leading-[1.1] flex flex-col justify-center pt-2.5 overflow-hidden" 
                style={{ 
                   color: cellStyle.color,
                   fontSize: (row[col]?.length > 25) ? '10px' : (row[col]?.length > 15) ? '11px' : 'inherit'
                }}
              />
            ) : (
              <CellInput 
                value={row[col] || ''} 
                isReadOnly={isCalculatedCol} 
                isScore={isQualificationScore}
                onChange={(val: string) => onCellChange(row.id, col, val)}
                className={`w-full h-full px-2 bg-transparent outline-none text-center font-bold table-cell-text selection:bg-indigo-200 dark:selection:bg-indigo-900 ${getTextColorClass()}`} 
                style={{ color: cellStyle.color }}
              />
            )}
          </td>
        );
      })}
    </tr>
  );
});

interface DataTableProps {
  specialization: string;
  columns: string[];
  initialRows: any[];
  onRowsChange: (rows: any[]) => void;
  searchQuery?: string;
  customFilter?: (row: any) => boolean;
  columnWidths: Record<string, number>;
  onColumnWidthChange: (newWidths: Record<string, number>) => void;
  onSelectionChange?: (selectedIds: string[]) => void;
  fontSize?: number;
  onFontSizeChange?: (size: number) => void;
  fontColor?: string;
  onFontColorChange?: (color: string) => void;
  showGrid?: boolean;
  enableSelection?: boolean;
}

const DataTable: React.FC<DataTableProps> = ({ 
  columns, initialRows, onRowsChange, searchQuery = '', customFilter, columnWidths, onColumnWidthChange, 
  onSelectionChange, fontSize = 11, fontColor = '#1e293b', showGrid = true, enableSelection = false
}) => {
  const [rows, setRows] = useState(initialRows);
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [contextMenu, setContextMenu] = useState<{ x: number, y: number, row: any } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  
  const [isDragging, setIsDragging] = useState(false);
  const [dragStartId, setDragStartId] = useState<string | null>(null);
  
  const deferredSearch = useDeferredValue(searchQuery.toLowerCase().trim());
  const tableRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setRows(initialRows); }, [initialRows]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }, []);

  const minServiceDays = useMemo(() => {
    const eligibleRows = rows.filter(r => {
      const hasStart = r["تاريخ المباشرة"] && r["تاريخ المباشرة"].trim() !== "";
      const hasEnd = r["تاريخ الانفكاك"] && r["تاريخ الانفكاك"].trim() !== "";
      const isCurrentlyWorking = hasStart && !hasEnd;
      return !isCurrentlyWorking;
    });

    if (eligibleRows.length === 0) return -1;
    const values = eligibleRows.map(r => parseInt(r["أيام العمل الكلي"]) || 0);
    return Math.min(...values);
  }, [rows]);

  const handleCellChange = useCallback((rowId: string, colName: string, value: string) => {
    setRows(prev => {
      const rowIndex = prev.findIndex(r => r.id === rowId);
      if (rowIndex === -1) return prev;
      
      const updatedRow = { ...prev[rowIndex], [colName]: value };
      
      if (colName === "تاريخ المباشرة" || colName === "تاريخ الانفكاك") {
        updatedRow["أيام العمل"] = calculateWorkDays(updatedRow["تاريخ المباشرة"], updatedRow["تاريخ الانفكاك"]);
      }
      if (["تاريخ المباشرة", "تاريخ الانفكاك", "قبل عام", "قبل عامين", "أيام العمل"].includes(colName)) {
        updatedRow["أيام العمل الكلي"] = calculateTotalWorkDays(updatedRow);
      }
      
      const newRows = [...prev];
      newRows[rowIndex] = updatedRow;
      return newRows;
    });
  }, []);

  const processPasteData = useCallback((text: string, targetRowId?: string) => {
    if (!text) return;
    const cleanCell = (cell: string) => {
      let content = cell.trim();
      if (content.startsWith('"') && content.endsWith('"')) {
        content = content.substring(1, content.length - 1);
        content = content.replace(/""/g, '"');
      }
      return content;
    };

    const lines = text.split(/\r?\n/).filter(line => line.trim() !== "");
    if (lines.length === 0) return;

    const newParsedData = lines.map(line => line.split('\t').map(cleanCell));
    const dataColumns = columns.slice(1); 

    setRows(prev => {
      let updatedRows = [...prev];
      let startIndex = targetRowId ? updatedRows.findIndex(r => r.id === targetRowId) : -1;
      
      if (startIndex === -1 && selectedRows.size > 0) {
          const firstSelectedId = Array.from(selectedRows)[0];
          startIndex = updatedRows.findIndex(r => r.id === firstSelectedId);
      }
      if (startIndex === -1) startIndex = 0;

      newParsedData.forEach((cells, i) => {
        const rowIndex = startIndex + i;
        if (rowIndex < updatedRows.length) {
          const updatedRow = { ...updatedRows[rowIndex] };
          cells.forEach((cell, cellIdx) => {
            if (cellIdx < dataColumns.length) {
              const colName = dataColumns[cellIdx];
              updatedRow[colName] = cell.trim();
            }
          });
          updatedRow["أيام العمل"] = calculateWorkDays(updatedRow["تاريخ المباشرة"], updatedRow["تاريخ الانفكاك"]);
          updatedRow["أيام العمل الكلي"] = calculateTotalWorkDays(updatedRow);
          updatedRows[rowIndex] = updatedRow;
        } else {
          const newRow: any = { id: String(updatedRows.length + 1) };
          dataColumns.forEach((col, idx) => {
            newRow[col] = (cells[idx] || "").trim();
          });
          newRow["أيام العمل"] = calculateWorkDays(newRow["تاريخ المباشرة"], newRow["تاريخ الانفكاك"]);
          newRow["أيام العمل الكلي"] = calculateTotalWorkDays(newRow);
          updatedRows.push(newRow);
        }
      });

      const finalRows = updatedRows.map((r, i) => ({ ...r, id: String(i + 1) }));
      return finalRows;
    });
    showToast(`تم لصق ${lines.length} سجل بنجاح ✅`);
  }, [columns, selectedRows, showToast]);

  const handleOnPaste = useCallback((e: React.ClipboardEvent) => {
    const text = e.clipboardData.getData('text');
    if (!text) return;

    const isTabularData = text.includes('\t') || text.includes('\n') || text.includes('\r');

    if (isTabularData) {
        e.preventDefault(); 
        
        let targetRowId: string | undefined;
        if (document.activeElement && tableRef.current?.contains(document.activeElement)) {
           const rowElement = document.activeElement.closest('tr') as HTMLTableRowElement | null;
           if (rowElement && rowElement.dataset.rowId) {
             targetRowId = rowElement.dataset.rowId;
           }
        }
        if (!targetRowId && selectedRows.size > 0) {
           targetRowId = Array.from(selectedRows)[0] as string;
        }

        processPasteData(text, targetRowId);
    }
  }, [processPasteData, selectedRows]);

  const handleDeleteRow = useCallback((id: string) => {
    if (window.confirm('⚠️ تنبيه: هل أنت متأكد من حذف هذا السجل نهائياً؟')) {
      setRows(prev => {
        const filtered = prev.filter(r => r.id !== id);
        const updated = filtered.map((row, index) => ({ ...row, id: String(index + 1) }));
        return updated;
      });
    }
  }, []);

  const handleInsertRow = useCallback((afterId: string) => {
    setRows(prev => {
      const index = prev.findIndex(r => r.id === afterId);
      const newRow = { id: '', ...Object.fromEntries(columns.slice(1).map(col => [col, ''])) };
      const next = [...prev];
      next.splice(index + 1, 0, newRow);
      const updated = next.map((row, index) => ({ ...row, id: String(index + 1) }));
      return updated;
    });
  }, [columns]);

  const handleCopyRow = useCallback((row: any) => {
    const rowContent = columns.slice(1).map(col => {
      const val = row[col];
      return (val === 'true' ? 'نعم' : val === 'false' ? 'لا' : val) || "";
    }).join("\t");
    navigator.clipboard.writeText(rowContent).then(() => showToast("تم نسخ البيانات ✅")).catch(() => {});
  }, [columns, showToast]);

  const handleContextMenu = (e: React.MouseEvent, row: any) => {};

  useEffect(() => {
    const h = () => setContextMenu(null);
    window.addEventListener('click', h);
    return () => window.removeEventListener('click', h);
  }, []);

  const handleResizeStart = (e: React.MouseEvent, colName: string) => {
    e.preventDefault();
    const startX = e.pageX;
    const startWidth = columnWidths[colName] || 110;
    const onMouseMove = (me: MouseEvent) => {
      const delta = me.pageX - startX;
      onColumnWidthChange({ ...columnWidths, [colName]: Math.max(50, startWidth + delta) });
    };
    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  const handleRowMouseDown = useCallback((e: React.MouseEvent, id: string) => {
    setIsDragging(true);
    setDragStartId(id);
    if ((e.target as HTMLElement).getAttribute('type') === 'checkbox') return;

    if (e.ctrlKey) {
      setSelectedRows(prev => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id); else next.add(id);
        onSelectionChange?.(Array.from(next));
        return next;
      });
    } else if (e.shiftKey) {
       setSelectedRows(new Set([id]));
       onSelectionChange?.([id]);
    } else {
      setSelectedRows(new Set([id]));
      onSelectionChange?.([id]);
    }
  }, [onSelectionChange]);

  const handleRowMouseEnter = useCallback((id: string) => {
    if (isDragging && dragStartId) {
      const startIdx = rows.findIndex(r => r.id === dragStartId);
      const endIdx = rows.findIndex(r => r.id === id);

      if (startIdx !== -1 && endIdx !== -1) {
        const min = Math.min(startIdx, endIdx);
        const max = Math.max(startIdx, endIdx);
        const newSelection = new Set<string>();
        for (let i = min; i <= max; i++) {
          newSelection.add(rows[i].id);
        }
        setSelectedRows(newSelection);
        onSelectionChange?.(Array.from(newSelection));
      }
    }
  }, [isDragging, dragStartId, rows, onSelectionChange]);

  useEffect(() => {
    const handleMouseUp = () => {
      setIsDragging(false);
      setDragStartId(null);
    };
    window.addEventListener('mouseup', handleMouseUp);
    return () => window.removeEventListener('mouseup', handleMouseUp);
  }, []);

  // Optimized saving - only fires after substantial changes
  useEffect(() => {
    const timer = setTimeout(() => {
      if (JSON.stringify(rows) !== JSON.stringify(initialRows)) {
        onRowsChange(rows);
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [rows, initialRows, onRowsChange]);

  useEffect(() => {
    if (tableRef.current) {
      columns.slice(1).forEach((col, idx) => {
        tableRef.current?.style.setProperty(`--col-width-${idx}`, `${columnWidths[col] || 110}px`);
      });
      tableRef.current?.style.setProperty(`--table-font-size`, `${fontSize}px`);
      tableRef.current?.style.setProperty(`--table-font-color`, fontColor);
    }
  }, [columns, columnWidths, fontSize, fontColor]);

  const filteredRows = useMemo(() => {
    let res = rows;
    if (customFilter) {
      res = res.filter(customFilter);
    }
    if (deferredSearch) {
       res = res.filter(r => String(r["الاسم"] || "").toLowerCase().includes(deferredSearch) || String(r["الرقم الوطني"] || "").includes(deferredSearch));
    }
    return res;
  }, [rows, deferredSearch, customFilter]);

  const onSelect = useCallback((id: string) => {
    setSelectedRows(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      onSelectionChange?.(Array.from(next));
      return next;
    });
  }, [onSelectionChange]);

  return (
    <div ref={tableRef} onPaste={handleOnPaste} tabIndex={0} className="flex flex-col h-full bg-slate-50 dark:bg-slate-900 relative gpu-layer overflow-hidden rounded-xl border border-slate-200 dark:border-slate-700 outline-none focus:ring-2 focus:ring-indigo-500/20 print:border-none print:shadow-none print:h-auto print:overflow-visible">
      <style>{`
        .table-cell-text { font-size: var(--table-font-size); color: var(--table-font-color); }
        .resize-handle { position: absolute; left: 0; top: 0; bottom: 0; width: 4px; cursor: col-resize; z-index: 50; transition: background 0.2s; }
        .resize-handle:hover { background: #ef4444; width: 6px; }
        .header-title { white-space: normal; line-height: 1.1; display: flex; flex-direction: column; justify-content: center; min-height: 54px; word-break: break-word; padding: 4px; }
        .select-text { user-select: text !important; -webkit-user-select: text !important; }
        .toast-popup { position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%); background: #1e293b; color: white; padding: 8px 16px; border-radius: 9999px; font-size: 12px; font-weight: 700; z-index: 2000; box-shadow: 0 10px 25px rgba(0,0,0,0.2); animation: slide-up 0.3s ease-out; }
        @keyframes slide-up { from { bottom: 0; opacity: 0; } to { bottom: 24px; opacity: 1; } }
      `}</style>

      {toast && <div className="toast-popup print:hidden">{toast}</div>}

      <div className={`overflow-auto flex-1 custom-scrollbar ${isDragging ? 'select-none cursor-cell' : ''} print:overflow-visible`}>
        <table className="border-separate border-spacing-0 w-max print:w-full">
          <thead className="sticky top-0 z-[100] shadow-sm print:static print:shadow-none">
            <tr className="bg-emerald-800 text-white print:bg-white print:text-black print:border-b-2 print:border-black">
              <th className="sticky right-0 z-[110] bg-emerald-800 p-3 w-[210px] text-center border-b border-l border-emerald-700 print:bg-white print:text-black print:border-black print:border">
                 {enableSelection && (
                    <input type="checkbox" checked={selectedRows.size > 0 && selectedRows.size === rows.length} onChange={() => setSelectedRows(selectedRows.size === rows.length ? new Set() : new Set(rows.map(r => r.id)))} className="w-4 h-4 rounded border-white/50 accent-indigo-600 print:hidden" />
                 )}
                 <span className="hidden print:inline-block">الرقم</span>
              </th>
              {columns.slice(1).map((col, idx) => (
                <th key={col} className="font-bold border-b border-l border-emerald-700 text-center relative group/header transition-colors text-xs print:bg-white print:text-black print:border-black print:border" style={{ width: `var(--col-width-${idx})` }}>
                  <div className="header-title">{col}</div>
                  <div className="resize-handle print:hidden" onMouseDown={(e) => handleResizeStart(e, col)}></div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-slate-900 print:bg-white">
            {filteredRows.length === 0 ? (
               <tr>
                 <td colSpan={columns.length} className="text-center py-8 text-slate-400 font-bold bg-slate-50 dark:bg-slate-800">
                   لا توجد بيانات مطابقة للبحث
                 </td>
               </tr>
            ) : (
              filteredRows.map(row => {
                 const hasStart = row["تاريخ المباشرة"] && row["تاريخ المباشرة"].trim() !== "";
                 const hasEnd = row["تاريخ الانفكاك"] && row["تاريخ الانفكاك"].trim() !== "";
                 const isCurrentlyWorking = hasStart && !hasEnd;
                 const isMin = !isCurrentlyWorking && (parseInt(row["أيام العمل الكلي"]) || 0) === minServiceDays;

                 return (
                    <DataRow 
                      key={row.id} 
                      row={row} 
                      columns={columns} 
                      isSelected={selectedRows.has(row.id)} 
                      onSelect={onSelect} 
                      onCellChange={handleCellChange} 
                      onInsertRow={handleInsertRow} 
                      onDeleteRow={handleDeleteRow} 
                      onCopyRow={handleCopyRow} 
                      onContextMenu={handleContextMenu} 
                      showGrid={showGrid} 
                      showSelection={enableSelection}
                      onRowMouseDown={handleRowMouseDown}
                      onRowMouseEnter={handleRowMouseEnter}
                      isMinService={isMin}
                    />
                 );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default DataTable;
