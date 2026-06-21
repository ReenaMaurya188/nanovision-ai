import { createContext, useContext, useState } from 'react';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [uploadedImage, setUploadedImage] = useState(null);
  const [fileId, setFileId] = useState(null);
  const [imageFilename, setImageFilename] = useState('');
  const [imageWidth, setImageWidth] = useState(0);
  const [imageHeight, setImageHeight] = useState(0);

  const [detectedParticles, setDetectedParticles] = useState([]);
  const [processedImage, setProcessedImage] = useState(null);
  const [selectedParticleId, setSelectedParticleId] = useState(null);

  const [scaleFactor, setScaleFactor] = useState(null);
  const [scaleUnit, setScaleUnit] = useState('nm');

  const [watershedResult, setWatershedResult] = useState(null);
  const [watershedParticleCount, setWatershedParticleCount] = useState(null);

  const [toasts, setToasts] = useState([]);

  const addToast = (message, type = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const resetDetection = () => {
    setDetectedParticles([]);
    setProcessedImage(null);
    setSelectedParticleId(null);
  };

  const resetCalibration = () => {
    setScaleFactor(null);
    setScaleUnit('nm');
  };

  return (
    <AppContext.Provider value={{
      uploadedImage, setUploadedImage,
      fileId, setFileId,
      imageFilename, setImageFilename,
      imageWidth, setImageWidth,
      imageHeight, setImageHeight,
      detectedParticles, setDetectedParticles,
      processedImage, setProcessedImage,
      selectedParticleId, setSelectedParticleId,
      scaleFactor, setScaleFactor,
      scaleUnit, setScaleUnit,
      watershedResult, setWatershedResult,
      watershedParticleCount, setWatershedParticleCount,
      toasts, addToast, removeToast,
      resetDetection, resetCalibration,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
