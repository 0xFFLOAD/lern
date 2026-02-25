import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  padded?: boolean;
}

export const Card: React.FC<CardProps> = ({ children, padded = true, className = '', ...rest }) => {
  return (
    <div className={`w-full bg-bg-secondary border border-border rounded-2xl overflow-hidden ${className}`} {...rest}>
      {padded ? <div className="p-4">{children}</div> : children}
    </div>
  );
};

export default Card;
