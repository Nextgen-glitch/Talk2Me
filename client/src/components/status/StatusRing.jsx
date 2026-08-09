import React from 'react';

export default function StatusRing({ children, seen = false }) {
  return (
    <div className={`relative p-[3px] rounded-full ${seen ? 'bg-gray-400' : 'bg-primary-500'}`}>
      <div className="rounded-full overflow-hidden">
        {children}
      </div>
    </div>
  );
}
