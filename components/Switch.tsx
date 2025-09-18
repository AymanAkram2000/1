import React from 'react';

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
}

export const Switch: React.FC<SwitchProps> = ({ checked, onChange, label }) => {
  const handleChange = () => {
    onChange(!checked);
  };

  return (
    <label className="flex items-center cursor-pointer select-none">
      {label && <span className="mr-2 text-sm font-medium text-gray-700">{label}</span>}
      <div className="relative">
        <input type="checkbox" className="sr-only" checked={checked} onChange={handleChange} />
        <div className={`block w-12 h-7 rounded-full transition-colors duration-300 ease-in-out ${checked ? 'bg-primary-500' : 'bg-gray-200'}`}></div>
        <div className={`dot absolute left-1 top-1 bg-white w-5 h-5 rounded-full transition-transform duration-300 ease-in-out ${checked ? 'translate-x-5' : ''}`}></div>
      </div>
    </label>
  );
};
