import { downloadDataset } from '../../utils/fileExporter.js';

export function ExportPanel({ headers, rows, baseFileName }) {
  return (
    <div className={`card`}>
      <h3 style={{ marginTop: 0 }}>Export</h3>
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          className="btn btn-primary"
          onClick={() => downloadDataset(rows, headers, 'xlsx', `${baseFileName}-deduplicated`)}
        >
          Download as .xlsx
        </button>
        <button
          className="btn btn-secondary"
          onClick={() => downloadDataset(rows, headers, 'csv', `${baseFileName}-deduplicated`)}
        >
          Download as .csv
        </button>
      </div>
    </div>
  );
}
