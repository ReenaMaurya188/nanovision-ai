import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 60000,
});

export async function pingBackend() {
  const response = await api.get('/');
  return response.data;
}

export async function uploadImage(file, onUploadProgress) {
  const formData = new FormData();
  formData.append('file', file);
  const response = await api.post('/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress,
  });
  return response.data;
}

export async function detectParticles(fileId, threshold, minArea, maxArea) {
  const response = await api.post('/detect', {
    file_id: fileId,
    threshold,
    min_area: minArea,
    max_area: maxArea,
  });
  return response.data;
}

export async function runWatershed(fileId) {
  const response = await api.post('/watershed', {
    file_id: fileId
  });
  return response.data;
}

export async function detectParticlesML(fileId, confidence) {
  const response = await api.post('/detect/ml', {
    file_id: fileId,
    confidence
  });
  return response.data;
}
