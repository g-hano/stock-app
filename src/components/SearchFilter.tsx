import React, { useState, useEffect } from 'react';
import '../styles/search-filter.css';

interface SearchFilterProps {
  onSearch: (term: string) => void;
  onFilter?: (filters: any) => void;
  placeholder?: string;
  filters?: FilterOption[];
  showClearButton?: boolean;
}

interface FilterOption {
  name: string;
  label: string;
  type: 'select' | 'number' | 'date';
  options?: { value: string; label: string }[];
  min?: number;
  max?: number;
}

const SearchFilter: React.FC<SearchFilterProps> = ({
  onSearch,
  onFilter,
  placeholder = 'Search...',
  filters = [],
  showClearButton = true,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterValues, setFilterValues] = useState<any>({});
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      onSearch(searchTerm);
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm, onSearch]);

  const handleFilterChange = (name: string, value: any) => {
    const newFilters = { ...filterValues, [name]: value };
    setFilterValues(newFilters);
    if (onFilter) {
      onFilter(newFilters);
    }
  };

  const handleClear = () => {
    setSearchTerm('');
    setFilterValues({});
    onSearch('');
    if (onFilter) {
      onFilter({});
    }
  };

  return (
    <div className="search-filter-container">
      <div className="search-bar-container">
        <div className="search-input-wrapper">
          <input
            type="text"
            className="search-input"
            placeholder={placeholder}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button
              className="clear-search-btn"
              onClick={() => setSearchTerm('')}
              aria-label="Clear search"
            >
              ✕
            </button>
          )}
        </div>
        
        {filters.length > 0 && (
          <button
            className="filter-toggle-btn"
            onClick={() => setShowFilters(!showFilters)}
          >
            <span>🔍 Filters</span>
            {Object.keys(filterValues).length > 0 && (
              <span className="filter-badge">{Object.keys(filterValues).length}</span>
            )}
          </button>
        )}

        {showClearButton && (searchTerm || Object.keys(filterValues).length > 0) && (
          <button className="clear-all-btn" onClick={handleClear}>
            Clear All
          </button>
        )}
      </div>

      {showFilters && filters.length > 0 && (
        <div className="filters-panel">
          {filters.map((filter) => (
            <div key={filter.name} className="filter-item">
              <label>{filter.label}</label>
              {filter.type === 'select' && (
                <select
                  value={filterValues[filter.name] || ''}
                  onChange={(e) => handleFilterChange(filter.name, e.target.value)}
                >
                  <option value="">All</option>
                  {filter.options?.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              )}
              {filter.type === 'number' && (
                <input
                  type="number"
                  value={filterValues[filter.name] || ''}
                  onChange={(e) => handleFilterChange(filter.name, e.target.value)}
                  min={filter.min}
                  max={filter.max}
                  placeholder={`Min: ${filter.min}, Max: ${filter.max}`}
                />
              )}
              {filter.type === 'date' && (
                <input
                  type="date"
                  value={filterValues[filter.name] || ''}
                  onChange={(e) => handleFilterChange(filter.name, e.target.value)}
                />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SearchFilter;

