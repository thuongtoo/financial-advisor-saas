import React from 'react';

interface CardProps {
  children: React.ReactNode;
  title?: string;
  className?: string;
  style?: React.CSSProperties;
}

export function Card({ children, title, className = '', style }: CardProps) {
  return (
    <div className={`card-component ${className}`} style={{
      backgroundColor: 'var(--panel-bg)',
      borderRadius: 'var(--radius-lg)',
      padding: '1.5rem',
      boxShadow: 'var(--shadow-md)',
      border: '1px solid var(--border-color)',
      ...style
    }}>
      {title && <h3 className="text-lg font-bold" style={{ marginBottom: '1rem' }}>{title}</h3>}
      {children}
    </div>
  );
}
