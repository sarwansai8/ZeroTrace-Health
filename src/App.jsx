import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { WalletProvider, useWallet } from './context/WalletContext';
import Navbar from './components/Navbar';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import PatientRecords from './pages/PatientRecords';
import UploadRecord from './pages/UploadRecord';
import AccessControl from './pages/AccessControl';
import AuditLog from './pages/AuditLog';
import RegisterDoctor from './pages/RegisterDoctor';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { motion, AnimatePresence } from 'framer-motion';

function ProtectedRoute({ children }) {
  const { account } = useWallet();
  if (!account) {
    return <Navigate to="/" replace />;
  }
  return children;
}

function AppRoutes() {
  const { account } = useWallet();
  const location = useLocation();

  return (
    <div className="app-container">
      <Navbar />
      <AnimatePresence mode="wait">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          style={{ flex: 1, display: 'flex', flexDirection: 'column' }}
        >
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={account ? <Navigate to="/dashboard" replace /> : <Landing />} />
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/records" element={<ProtectedRoute><PatientRecords /></ProtectedRoute>} />
            <Route path="/upload" element={<ProtectedRoute><UploadRecord /></ProtectedRoute>} />
            <Route path="/access" element={<ProtectedRoute><AccessControl /></ProtectedRoute>} />
            <Route path="/audit" element={<ProtectedRoute><AuditLog /></ProtectedRoute>} />
            <Route path="/register-doctor" element={<RegisterDoctor />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function ToasterWrapper() {
  const { theme } = useTheme();
  
  return (
    <Toaster
      position="bottom-right"
      toastOptions={{
        className: 'blockhealth-toast',
        style: {
          background: 'var(--color-bg-card)',
          color: 'var(--color-text-primary)',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-md)',
          fontFamily: "var(--font-sans)",
          fontSize: '0.9rem',
          backdropFilter: 'blur(20px)',
        },
        success: {
          iconTheme: { primary: 'var(--color-success)', secondary: 'var(--color-bg-primary)' },
        },
        error: {
          iconTheme: { primary: 'var(--color-danger)', secondary: 'var(--color-bg-primary)' },
        },
      }}
    />
  );
}

export default function App() {
  return (
    <Router>
      <ThemeProvider>
        <WalletProvider>
          <AppRoutes />
          <ToasterWrapper />
        </WalletProvider>
      </ThemeProvider>
    </Router>
  );
}
