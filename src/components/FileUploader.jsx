import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { HiOutlineCloudUpload, HiOutlineDocument, HiOutlineX } from 'react-icons/hi';
import { formatFileSize } from '../utils/format';

/**
 * Drag-and-drop file uploader component
 */
export default function FileUploader({ file, onFileSelect, onFileClear, disabled }) {
  const onDrop = useCallback((acceptedFiles) => {
    if (acceptedFiles.length > 0) {
      onFileSelect(acceptedFiles[0]);
    }
  }, [onFileSelect]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    disabled,
    accept: {
      'application/pdf': ['.pdf'],
      'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp'],
      'application/dicom': ['.dcm'],
      'text/plain': ['.txt'],
      'application/json': ['.json'],
    },
  });

  if (file) {
    return (
      <div className="file-selected animate-fadeIn">
        <div className="file-icon">
          <HiOutlineDocument />
        </div>
        <div className="file-info">
          <div className="file-name">{file.name}</div>
          <div className="file-size">{formatFileSize(file.size)}</div>
        </div>
        {!disabled && (
          <button
            className="btn btn-ghost btn-icon"
            onClick={(e) => { e.stopPropagation(); onFileClear(); }}
            title="Remove file"
          >
            <HiOutlineX />
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      {...getRootProps()}
      className={`file-dropzone ${isDragActive ? 'active' : ''}`}
      id="file-dropzone"
    >
      <input {...getInputProps()} id="file-input" />
      <div className="dropzone-icon">
        <HiOutlineCloudUpload />
      </div>
      <div className="dropzone-text">
        {isDragActive
          ? 'Drop the file here...'
          : 'Drag & drop a medical file here, or click to browse'}
      </div>
      <div className="dropzone-hint">
        Supported: PDF, Images, DICOM, TXT, JSON — Max 50MB
      </div>
    </div>
  );
}
