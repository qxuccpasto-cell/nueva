import React from 'react';

interface OutputSectionProps {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}

const OutputSection: React.FC<OutputSectionProps> = ({ icon, title, children }) => (
  <div className="bg-slate-800 p-6 rounded-lg shadow-sm border border-slate-700 mb-6">
    <div className="flex items-center mb-4">
      <div className="text-blue-400 mr-3">{icon}</div>
      <h3 className="text-xl font-semibold text-slate-100">{title}</h3>
    </div>
    <div className="prose prose-slate max-w-none text-slate-300 prose-p:my-2 prose-ul:my-2 prose-li:my-1">
      {children}
    </div>
  </div>
);

export default OutputSection;