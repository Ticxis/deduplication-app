import { useState } from 'react';
import { Modal } from '../common/Modal.jsx';
import styles from './SheetSelect.module.css';

/**
 * Shown whenever the uploaded workbook has more than one sheet. Never
 * defaults silently to the first sheet — the user must explicitly pick
 * which one to run deduplication on, process every sheet independently, or
 * check for duplicates that span multiple sheets.
 *
 * "Process all sheets" runs the full single-sheet flow (header confirm →
 * column selection → duplicate review) once per sheet, independently.
 * "Check for duplicates across sheets" instead pools rows from every sheet
 * into one matching pass — see CrossSheetMapper for how columns that differ
 * by sheet name get reconciled. Neither assumes sheets share columns.
 */
export function SheetSelect({ sheetNames, onConfirmSingle, onConfirmAll, onConfirmCross }) {
  const [selected, setSelected] = useState(sheetNames[0]);

  return (
    <Modal
      title="Which sheet do you want to deduplicate?"
      actions={
        <div className={styles.actionStack}>
          <button className="btn btn-primary" onClick={() => onConfirmSingle(selected)}>
            Use this sheet only
          </button>
          <button className="btn btn-secondary" onClick={onConfirmAll}>
            Process all {sheetNames.length} sheets independently
          </button>
          <button className="btn btn-secondary" onClick={onConfirmCross}>
            Check for duplicates across sheets
          </button>
        </div>
      }
    >
      <p className={styles.helpText}>
        This workbook has {sheetNames.length} sheets. Process one now, work through all of them
        independently and download one cleaned workbook, or check for rows that duplicate each
        other across different sheets (e.g. the same phone number listed twice, in two sheets).
      </p>

      <ul className={styles.list}>
        {sheetNames.map((name) => (
          <li key={name}>
            <label className={styles.option}>
              <input
                type="radio"
                name="sheet"
                value={name}
                checked={selected === name}
                onChange={() => setSelected(name)}
              />
              {name}
            </label>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
