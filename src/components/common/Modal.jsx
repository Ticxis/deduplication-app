import styles from './Modal.module.css';

/**
 * Minimal reusable modal used for confirmations throughout the app
 * (header-row decision, duplicate-removal confirmation). Kept dependency-free
 * since this project doesn't use an external UI/alert library.
 */
export function Modal({ title, children, onClose, actions }) {
  return (
    <div className={styles.overlay} role="dialog" aria-modal="true">
      <div className={styles.modal}>
        <div className={styles.header}>
          <h3 className={styles.title}>{title}</h3>
          {onClose && (
            <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
              ×
            </button>
          )}
        </div>
        <div className={styles.body}>{children}</div>
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
    </div>
  );
}
