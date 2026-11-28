import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import ErrorBoundary from './components/ErrorBoundary';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { PropertyProvider } from './context/PropertyContext';
import HomePage from './pages/HomePage';
import AdminDashboard from './pages/AdminDashboard';

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <LanguageProvider>
          <AuthProvider>
            <PropertyProvider>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/admin-log" element={<AdminDashboard />} />
                <Route path="/admin" element={<AdminDashboard />} />
              </Routes>
            </PropertyProvider>
          </AuthProvider>
        </LanguageProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
