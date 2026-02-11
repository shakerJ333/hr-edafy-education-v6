
import React, { useState } from 'react';
import { NavItem } from '../types';

interface ActionButtonProps {
  item: NavItem;
  onClick: (item: NavItem) => void;
  darkMode?: boolean;
}

const ActionButton: React.FC<ActionButtonProps> = ({ item, onClick, darkMode }) => {
  const [ripple, setRipple] = useState<{ x: number; y: number; id: number } | null>(null);

  const colorParts = item.color.split(' ');
  const fromColor = colorParts[0].replace('from-', '');

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setRipple({ x, y, id: Date.now() });
    
    setTimeout(() => {
      onClick(item);
      setRipple(null);
    }, 200);
  };

  const getIconColorClass = (base: string) => {
    if (base.startsWith('slate')) return 'text-slate-800';
    if (base.startsWith('blue')) return 'text-blue-600';
    if (base.startsWith('pink')) return 'text-rose-600';
    if (base.startsWith('emerald')) return 'text-emerald-600';
    if (base.startsWith('amber')) return 'text-amber-600';
    return `text-${base}`;
  };

  return (
    <button
      onClick={handleClick}
      className={`group relative w-full flex flex-col items-center justify-center p-8 rounded-[2.5rem] transition-all duration-500 hover:scale-[1.05] hover:-translate-y-2 active:scale-95 active:translate-y-1 shadow-xl hover:shadow-2xl hover:shadow-indigo-500/20 overflow-hidden focus:outline-none h-full ${darkMode ? 'bg-slate-900 border border-slate-800' : 'bg-white border-none'}`}
    >
      {ripple && (
        <span 
          className="absolute bg-white/20 rounded-full pointer-events-none animate-ripple z-30"
          style={{
            left: ripple.x,
            top: ripple.y,
            width: '20px',
            height: '20px',
            marginTop: '-10px',
            marginLeft: '-10px',
          }}
        />
      )}

      <div 
        className={`absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity duration-700 bg-gradient-to-br ${item.color}`}
      />

      <div 
        className={`relative z-10 w-24 h-24 rounded-[2rem] flex items-center justify-center transition-all duration-500 ease-out mb-6 shadow-inner group-hover:shadow-2xl group-hover:scale-110 group-hover:rotate-3 ${getIconColorClass(fromColor)} ${darkMode ? 'bg-slate-800 group-hover:bg-slate-700' : 'bg-slate-50 group-hover:bg-white'}`}
      >
        <div className="transition-transform duration-500">
          {item.icon}
        </div>
        <div className={`absolute inset-0 rounded-[2rem] border-2 border-current opacity-0 group-hover:opacity-20 transition-opacity group-hover:scale-125 duration-700 pointer-events-none`}></div>
      </div>

      <div className="relative z-10 text-center w-full">
        <h3 className={`text-xl font-black mb-2 transition-all duration-300 tracking-tighter truncate px-2 ${darkMode ? 'text-white' : 'text-slate-900'}`}>
          {item.label}
        </h3>
        <div className="flex items-center justify-center gap-2">
          <span className={`w-1 h-1 rounded-full ${darkMode ? 'bg-slate-700' : 'bg-slate-300'} group-hover:bg-indigo-500 transition-colors`}></span>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest group-hover:text-slate-600 transition-colors">
            سجلات النظام
          </p>
          <span className={`w-1 h-1 rounded-full ${darkMode ? 'bg-slate-700' : 'bg-slate-300'} group-hover:bg-indigo-500 transition-colors`}></span>
        </div>
      </div>

      <div className={`absolute bottom-4 left-1/2 -translate-x-1/2 w-8 h-1 rounded-full opacity-20 group-hover:opacity-100 group-hover:w-20 transition-all duration-500 bg-gradient-to-r ${item.color}`}></div>
    </button>
  );
};

export default ActionButton;
