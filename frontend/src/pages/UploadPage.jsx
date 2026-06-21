import { useState, useRef, useCallback } from 'react';
import { Upload, Image as ImageIcon, FileImage, AlertCircle } from 'lucide-react';
import { uploadImage } from '../api/client';
import { useApp } from '../context/AppContext';

export default function UploadPage({ onNavigate }) {
  const {
    setUploadedImage, setImageFilename, setImageWidth, setImageHeight, setFileId,
    addToast, uploadedImage, imageFilename, imageWidth, imageHeight,
  } = useApp();

  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState(null);
  const [localPreview, setLocalPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const inputRef = useRef();

  const handleFile = (f) => {
    if (!f) return;
    const allowed = ['image/png', 'image/jpeg', 'image/tiff'];
    if (!allowed.includes(f.type) && !f.name.match(/\.(tif|tiff|png|jpg|jpeg)$/i)) {
      setError('Only PNG, JPG, and TIFF files are accepted.');
      return;
    }
    setError('');
    setFile(f);
    const reader = new FileReader();
    reader.onload = (e) => {
      setLocalPreview(e.target.result);
      const img = new Image();
      img.onload = () => {
        // Store local dimensions for preview
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(f);
  };

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    handleFile(f);
  }, []);

  const onDragOver = (e) => { e.preventDefault(); setDragging(true); };
  const onDragLeave = () => setDragging(false);

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setProgress(0);
    setError('');
    try {
      const data = await uploadImage(file, (e) => {
        if (e.total) setProgress(Math.round((e.loaded / e.total) * 100));
      });
      setUploadedImage(`data:image/png;base64,${data.image_base64}`);
      setImageFilename(data.filename);
      setImageWidth(data.width);
      setImageHeight(data.height);
      setFileId(data.file_id);
      addToast('Image uploaded successfully', 'success');
      setTimeout(() => onNavigate(2), 800);
    } catch {
      setError('Backend not reachable. Make sure FastAPI is running.');
      addToast('Upload failed — backend not reachable', 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-4 md:p-6 gap-8 overflow-y-auto min-h-0">
      <div className="w-full max-w-2xl space-y-6 my-auto">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-white mb-1">Upload Microscopy Image</h2>
          <p className="text-sm text-gray-500">Supports SEM and TEM grayscale images</p>
        </div>

        {/* Drop Zone */}
        <div
          onDrop={onDrop}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onClick={() => inputRef.current?.click()}
          className={`relative border-2 border-dashed rounded-xl p-12 flex flex-col items-center justify-center gap-4 cursor-pointer transition-all duration-200 ${
            dragging
              ? 'border-cyan-500 bg-cyan-500/5 scale-[1.01]'
              : file
              ? 'border-cyan-500/40 bg-cyan-500/5'
              : 'border-gray-700 bg-[#111827] hover:border-gray-500 hover:bg-gray-800/50'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".png,.jpg,.jpeg,.tif,.tiff,image/png,image/jpeg,image/tiff"
            className="hidden"
            onChange={e => handleFile(e.target.files[0])}
          />

          {file ? (
            <FileImage size={40} className="text-cyan-400" />
          ) : (
            <span className="text-5xl">🔬</span>
          )}

          <div className="text-center">
            {file ? (
              <>
                <p className="text-cyan-400 font-medium">{file.name}</p>
                <p className="text-sm text-gray-500 mt-1 font-mono">
                  {(file.size / 1024).toFixed(1)} KB
                  {imageWidth > 0 && ` · ${imageWidth}×${imageHeight}px`}
                </p>
              </>
            ) : (
              <>
                <p className="text-gray-300 font-medium">Drop SEM / TEM Image Here</p>
                <p className="text-sm text-gray-600 mt-1">or click to browse</p>
                <p className="text-xs text-gray-700 mt-2 font-mono">PNG · JPG · TIFF</p>
              </>
            )}
          </div>

          {dragging && (
            <div className="absolute inset-0 bg-cyan-500/10 rounded-xl flex items-center justify-center">
              <p className="text-cyan-400 font-semibold">Release to upload</p>
            </div>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-start gap-3 p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
            <AlertCircle size={16} className="text-red-400 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-red-400">{error}</p>
          </div>
        )}

        {/* Progress Bar */}
        {uploading && (
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-gray-400">
              <span>Uploading...</span>
              <span className="font-mono">{progress}%</span>
            </div>
            <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-cyan-500 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Upload Button */}
        <button
          onClick={handleUpload}
          disabled={!file || uploading}
          className="w-full py-3 bg-cyan-600 hover:bg-cyan-500 disabled:bg-gray-800 disabled:text-gray-600 text-black font-semibold rounded-lg transition-all duration-200 flex items-center justify-center gap-2"
        >
          {uploading ? (
            <>
              <div className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
              Uploading...
            </>
          ) : (
            <>
              <Upload size={16} />
              Upload &amp; Analyze
            </>
          )}
        </button>

        {/* Already uploaded preview */}
        {uploadedImage && (
          <div className="border border-[#1f2937] rounded-xl overflow-hidden">
            <div className="bg-[#111827] px-4 py-2 flex items-center gap-2 border-b border-[#1f2937]">
              <ImageIcon size={14} className="text-cyan-400" />
              <span className="text-xs text-gray-400">Last Uploaded: </span>
              <span className="text-xs font-mono text-gray-300">{imageFilename}</span>
              <span className="text-xs text-gray-600 ml-auto font-mono">{imageWidth}×{imageHeight}</span>
            </div>
            <img
              src={uploadedImage}
              alt="Uploaded"
              className="w-full max-h-64 object-contain bg-black"
            />
          </div>
        )}
      </div>
    </div>
  );
}
