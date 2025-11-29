import React from 'react';
import '../styles/skeleton.css';

interface SkeletonProps {
  type?: 'text' | 'title' | 'card' | 'table' | 'stat';
  count?: number;
}

export const Skeleton: React.FC<SkeletonProps> = ({ type = 'text', count = 1 }) => {
  const renderSkeleton = () => {
    switch (type) {
      case 'title':
        return <div className="skeleton skeleton-title"></div>;
      case 'card':
        return (
          <div className="skeleton-card">
            <div className="skeleton skeleton-title"></div>
            <div className="skeleton skeleton-text"></div>
            <div className="skeleton skeleton-text"></div>
          </div>
        );
      case 'stat':
        return (
          <div className="skeleton-stat-card">
            <div className="skeleton skeleton-text" style={{ width: '60%' }}></div>
            <div className="skeleton skeleton-title" style={{ width: '40%' }}></div>
          </div>
        );
      case 'table':
        return (
          <div className="skeleton-table">
            <div className="skeleton-table-header">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="skeleton skeleton-text"></div>
              ))}
            </div>
            {[...Array(5)].map((_, i) => (
              <div key={i} className="skeleton-table-row">
                {[...Array(5)].map((_, j) => (
                  <div key={j} className="skeleton skeleton-text"></div>
                ))}
              </div>
            ))}
          </div>
        );
      default:
        return <div className="skeleton skeleton-text"></div>;
    }
  };

  return (
    <>
      {[...Array(count)].map((_, index) => (
        <div key={index}>{renderSkeleton()}</div>
      ))}
    </>
  );
};

export const TableSkeleton: React.FC = () => (
  <div className="skeleton-table-container">
    <Skeleton type="table" />
  </div>
);

export const CardSkeleton: React.FC<{ count?: number }> = ({ count = 3 }) => (
  <div className="skeleton-cards-grid">
    {[...Array(count)].map((_, i) => (
      <Skeleton key={i} type="card" />
    ))}
  </div>
);

export const StatsSkeleton: React.FC = () => (
  <div className="skeleton-stats-grid">
    {[...Array(3)].map((_, i) => (
      <Skeleton key={i} type="stat" />
    ))}
  </div>
);

export default Skeleton;

