import { Modal } from '../common/Modal.jsx';
import styles from './HeaderConfirm.module.css';

/**
 * Always asks the user to confirm the header-row decision, even when the
 * auto-detection heuristic is confident — a wrong silent guess here would
 * mislabel a real data row as column headers. The suggestion is shown as
 * a starting point, not applied automatically.
 */
export function HeaderConfirm({ firstRow, secondRow, suggestion, onConfirm }) {
  const confidencePercent = Math.round((suggestion?.confidence ?? 0.5) * 100);

  return (
    <Modal
      title="Does the first row contain column headings?"
      actions={
        <>
          <button className="btn btn-secondary" onClick={() => onConfirm(false)}>
            No, it's data
          </button>
          <button className="btn btn-primary" onClick={() => onConfirm(true)}>
            Yes, use as headings
          </button>
        </>
      }
    >
      <p className={styles.suggestion}>
        {suggestion?.likelyHeader
          ? `This looks like a header row (${confidencePercent}% confidence).`
          : `This doesn't look like a typical header row (${confidencePercent}% confidence) — but you know your data best.`}
      </p>

      <div className={styles.preview}>
        <div className={styles.row}>
          <span className={styles.rowLabel}>Row 1</span>
          <span className={styles.rowValues}>{firstRow.join(' | ')}</span>
        </div>
        {secondRow && (
          <div className={styles.row}>
            <span className={styles.rowLabel}>Row 2</span>
            <span className={styles.rowValues}>{secondRow.join(' | ')}</span>
          </div>
        )}
      </div>
    </Modal>
  );
}
