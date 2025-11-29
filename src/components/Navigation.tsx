import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import '../styles/navigation.css';

interface MenuItem {
  label: string;
  path: string;
  requiredPermission?: string;
  requiredRole?: string;
}

interface MenuCategory {
  label: string;
  icon: string;
  items: MenuItem[];
  requiredRole?: string;
}

const Navigation: React.FC = () => {
  const { user, logout, isAdmin, hasPermission } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const menuCategories: MenuCategory[] = [
    {
      label: 'ADMIN',
      icon: '',
      requiredRole: 'admin',
      items: [
        { label: 'Dashboard', path: '/admin/dashboard', requiredRole: 'admin' },
        { label: 'Users', path: '/admin/users', requiredRole: 'admin' },
        { label: 'Permissions', path: '/admin/permissions', requiredRole: 'admin' },
        { label: 'Logs', path: '/admin/logs', requiredRole: 'admin' },
        { label: 'Settings', path: '/admin/settings', requiredRole: 'admin' },
      ]
    },
    {
      label: 'PRODUCTS',
      icon: '',
      items: [
        { label: 'Dashboard', path: '/products/dashboard', requiredPermission: 'view_dashboard' },
        { label: 'List', path: '/products/list', requiredPermission: 'view_products' },
        { label: 'Entry', path: '/products/entry', requiredPermission: 'add_products' },
      ]
    },
    {
      label: 'SALES',
      icon: '',
      items: [
        { label: 'New Sale', path: '/sales/exit', requiredPermission: 'make_sales' },
        { label: 'History', path: '/sales/history', requiredPermission: 'view_sales' },
      ]
    },
    {
      label: 'REPORTS',
      icon: '',
      items: [
        { label: 'Sales', path: '/reports/sales', requiredPermission: 'view_sales_reports' },
        { label: 'Profits', path: '/reports/profits', requiredPermission: 'view_profit_reports' },
      ]
    }
  ];

  const canAccessCategory = (category: MenuCategory): boolean => {
    if (category.requiredRole && !isAdmin()) {
      return false;
    }
    return category.items.some(item => canAccessMenuItem(item));
  };

  const canAccessMenuItem = (item: MenuItem): boolean => {
    if (item.requiredRole && !isAdmin()) {
      return false;
    }
    if (item.requiredPermission && !hasPermission(item.requiredPermission)) {
      return false;
    }
    return true;
  };

  const isActive = (path: string): boolean => {
    return location.pathname === path;
  };

  const isCategoryActive = (category: MenuCategory): boolean => {
    return category.items.some(item => location.pathname === item.path);
  };

  if (!user) {
    return null;
  }

  return (
    <nav className="main-navigation">
      <div className="nav-container">
        <div className="nav-brand">
          <h1>Logistics System</h1>
        </div>

        <div className="nav-menu">
          {menuCategories.map((category) => {
            if (!canAccessCategory(category)) return null;

            return (
              <div
                key={category.label}
                className={`nav-dropdown ${isCategoryActive(category) ? 'active' : ''}`}
                onMouseEnter={() => setActiveDropdown(category.label)}
                onMouseLeave={() => setActiveDropdown(null)}
              >
                <button className="nav-category">
                  <span className="nav-label">{category.label}</span>
                  <span className="nav-arrow">▼</span>
                </button>

                <div className={`nav-dropdown-menu ${activeDropdown === category.label ? 'show' : ''}`}>
                  {category.items.map((item) => {
                    if (!canAccessMenuItem(item)) return null;

                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        className={`nav-dropdown-item ${isActive(item.path) ? 'active' : ''}`}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="nav-user">
          <div className="user-info">
            <span className="user-name">{user.username}</span>
            {user.role === 'super_admin' && (
              <span className="user-badge super-admin">Super Admin</span>
            )}
            {user.role === 'admin' && (
              <span className="user-badge admin">Admin</span>
            )}
          </div>
          <button onClick={handleLogout} className="logout-btn">
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navigation;

