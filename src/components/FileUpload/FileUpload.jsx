import { useRef, useState } from 'react';
import { isSupportedFile } from '../../utils/fileParser.js';
import styles from './FileUpload.module.css';

export function FileUpload({ onFileAccepted, isLoading, error }) {
  const inputRef = useRef(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const [localError, setLocalError] = useState(null);

  function handleFiles(fileList) {
    const file = fileList?.[0];
    if (!file) return;

    if (!isSupportedFile(file)) {
      setLocalError('Unsupported file type. Please upload a .xlsx, .xls, or .csv file.');
      return;
    }
    setLocalError(null);
    onFileAccepted(file);
  }

  return (
    <div
      className={`${styles.dropzone} ${isDragActive ? styles.active : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragActive(true);
      }}
      onDragLeave={() => setIsDragActive(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragActive(false);
        handleFiles(e.dataTransfer.files);
      }}
      onClick={() => inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        hidden
        onChange={(e) => handleFiles(e.target.files)}
      />
      {isLoading ? (
        <div className={`${styles.spinnerLg} animate-pop`} />
      ) : (
        <div className={`${styles.icon} ${isDragActive ? styles.iconActive : ''}`}>📄</div>
      )}
      <p className={styles.title}>
        {isLoading ? 'Reading your file…' : 'Drag a spreadsheet here, or click to browse'}
      </p>
      {!isLoading && <p className={styles.subtitle}>Accepts .xlsx, .xls, and .csv files</p>}
      {(localError || error) && (
        <p className={`${styles.error} animate-in`}>{localError || 'Could not read this file — it may be corrupted.'}</p>
      )}
    </div>
  );
}
