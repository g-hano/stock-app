import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import { Toast } from './components/Toast';
import Login from './pages/Login';
import AdminDashboard from './pages/admin/Dashboard';
import AdminUsers from './pages/admin/UsersEnhanced';
import AdminPermissions from './pages/admin/Permissions';
import AdminLogs from './pages/admin/Logs';
import AdminSettings from './pages/admin/Settings';
import ProductEntry from './pages/products/Entry';
import ProductList from './pages/products/ListEnhanced';
import ProductDashboard from './pages/products/Dashboard';
import SalesExit from './pages/sales/Exit';
import SalesHistory from './pages/sales/HistoryEnhanced';
import SalesReport from './pages/reports/Sales';
import ProfitsReport from './pages/reports/Profits';

const App: React.FC = () => {
  return (
    <AuthProvider>
      <Toast />
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          
          {/* Admin Routes */}
          <Route path="/admin/dashboard" element={
            <ProtectedRoute requiredRole="admin">
              <AdminDashboard />
            </ProtectedRoute>
          } />
          <Route path="/admin/users" element={
            <ProtectedRoute requiredRole="admin">
              <AdminUsers />
            </ProtectedRoute>
          } />
          <Route path="/admin/permissions" element={
            <ProtectedRoute requiredRole="admin">
              <AdminPermissions />
            </ProtectedRoute>
          } />
          <Route path="/admin/logs" element={
            <ProtectedRoute requiredRole="admin">
              <AdminLogs />
            </ProtectedRoute>
          } />
          <Route path="/admin/settings" element={
            <ProtectedRoute requiredRole="admin">
              <AdminSettings />
            </ProtectedRoute>
          } />
          
          {/* Product Routes */}
          <Route path="/products/entry" element={
            <ProtectedRoute requiredPermission="add_products">
              <ProductEntry />
            </ProtectedRoute>
          } />
          <Route path="/products/list" element={
            <ProtectedRoute requiredPermission="view_products">
              <ProductList />
            </ProtectedRoute>
          } />
          <Route path="/products/dashboard" element={
            <ProtectedRoute requiredPermission="view_dashboard">
              <ProductDashboard />
            </ProtectedRoute>
          } />
          
          {/* Sales Routes */}
          <Route path="/sales/exit" element={
            <ProtectedRoute requiredPermission="make_sales">
              <SalesExit />
            </ProtectedRoute>
          } />
          <Route path="/sales/history" element={
            <ProtectedRoute requiredPermission="view_sales">
              <SalesHistory />
            </ProtectedRoute>
          } />
          
          {/* Report Routes */}
          <Route path="/reports/sales" element={
            <ProtectedRoute requiredPermission="view_sales_reports">
              <SalesReport />
            </ProtectedRoute>
          } />
          <Route path="/reports/profits" element={
            <ProtectedRoute requiredPermission="view_profit_reports">
              <ProfitsReport />
            </ProtectedRoute>
          } />
          
          <Route path="/" element={<Navigate to="/login" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
};

export default App;

