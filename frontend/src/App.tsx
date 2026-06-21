import { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Header from './components/Header';
import Navigation from './components/Navigation';
import StepProgress from './components/StepProgress';
import Toast from './components/Toast';
import UploadPage from './pages/UploadPage';
import DetectionPage from './pages/DetectionPage';
import CalibrationPage from './pages/CalibrationPage';
import DashboardPage from './pages/DashboardPage';
import WatershedPage from './pages/WatershedPage';

function AppContent() {
  const [currentPage, setCurrentPage] = useState(1);
  const { uploadedImage } = useApp();

  const pages = [
    { id: 1, component: UploadPage },
    { id: 2, component: DetectionPage },
    { id: 3, component: CalibrationPage },
    { id: 4, component: DashboardPage },
    { id: 5, component: WatershedPage },
  ];

  const CurrentPage = pages.find(p => p.id === currentPage)?.component || UploadPage;

  return (
    <div className="flex flex-col h-screen bg-[#0a0f1a] text-gray-100">
      <Header currentPage={currentPage} />
      <StepProgress currentPage={currentPage} hasImage={!!uploadedImage} />
      <Navigation currentPage={currentPage} onNavigate={setCurrentPage} />
      <main className="flex-1 overflow-y-auto lg:overflow-hidden flex flex-col">
        <CurrentPage onNavigate={setCurrentPage} />
      </main>
      <Toast />
    </div>
  );
}

function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
