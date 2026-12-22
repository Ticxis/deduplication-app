import { useMemo, useState } from 'react';
import { FileUpload } from './components/FileUpload/FileUpload.jsx';
import { SheetSelect } from './components/SheetSelect/SheetSelect.jsx';
import { HeaderConfirm } from './components/HeaderConfirm/HeaderConfirm.jsx';
import { PreviewTable } from './components/PreviewTable/PreviewTable.jsx';
import { ColumnSelector } from './components/ColumnSelector/ColumnSelector.jsx';
import { DuplicatePreview } from './components/DuplicatePreview/DuplicatePreview.jsx';
import { CrossSheetMapper } from './components/CrossSheetMapper/CrossSheetMapper.jsx';
import { CrossSheetDuplicatePreview } from './components/CrossSheetDuplicatePreview/CrossSheetDuplicatePreview.jsx';
import { ExportPanel } from './components/common/ExportPanel.jsx';
import { useFileData } from './hooks/useFileData.js';
import { useDedupeConfig } from './hooks/useDedupeConfig.js';
import { useCrossSheetConfig } from './hooks/useCrossSheetConfig.js';
import { findDuplicateGroups, resolveDuplicates, findCrossSheetDuplicateGroups, resolveCrossSheetDuplicates } from './utils/dedupe.js';
import { downloadWorkbook } from './utils/fileExporter.js';
import { shapeSheetRows } from './utils/fileParser.js';

const STAGE = {
  UPLOAD: 'upload',
  CONFIGURE: 'configure',
  PREVIEW_DUPLICATES: 'previewDuplicates',
  DONE: 'done',
  ALL_DONE: 'allDone',
  CROSS_MAP: 'crossMap',
  CROSS_PREVIEW: 'crossPreview',
  CROSS_DONE: 'crossDone',
};

// Rough overall-progress feel for the slim progress bar — not a precise
// step tracker (the three modes have different-length flows), just enough
// motion to signal "getting closer to done."
const STAGE_PROGRESS = {
  [STAGE.UPLOAD]: 6,
  [STAGE.CONFIGURE]: 45,
  [STAGE.PREVIEW_DUPLICATES]: 75,
  [STAGE.DONE]: 100,
  [STAGE.ALL_DONE]: 100,
  [STAGE.CROSS_MAP]: 45,
  [STAGE.CROSS_PREVIEW]: 75,
  [STAGE.CROSS_DONE]: 100,
};

export default function App() {
  const {
    fileName,
    dataset,
    sheetNames,
    selectedSheet,
    headerSuggestion,
    rawRows,
    hasHeaderRow,
    isLoading,
    error,
    loadFile,
    confirmSheetSelection,
    confirmHeaderDecision,
    reset,
  } = useFileData();

  const {
    columnConfigs,
    addColumn,
    removeColumn,
    toggleRemoveSpaces,
    moveColumnUp,
    moveColumnDown,
    clearColumns,
  } = useDedupeConfig();

  const {
    roles: crossRoles,
    addRole: addCrossRole,
    removeRole: removeCrossRole,
    setMapping: setCrossMapping,
    toggleRemoveSpaces: toggleCrossRemoveSpaces,
    moveRoleUp: moveCrossRoleUp,
    moveRoleDown: moveCrossRoleDown,
    clearRoles: clearCrossRoles,
  } = useCrossSheetConfig();

  const [stage, setStage] = useState(STAGE.UPLOAD);
  const [duplicateGroups, setDuplicateGroups] = useState([]);
  const [finalResult, setFinalResult] = useState(null); // { cleanedRows, removedCount }
  const [sheetMode, setSheetMode] = useState(null); // null | 'single' | 'all' | 'cross'
  const [completedSheets, setCompletedSheets] = useState([]); // [{ name, headers, rows, removedCount }], 'all' mode only
  const [crossSheetDatasets, setCrossSheetDatasets] = useState([]); // [{ name, headers, rows }], collected during 'cross' mode's header loop
  const [crossDuplicateGroups, setCrossDuplicateGroups] = useState([]);
  const [crossResults, setCrossResults] = useState([]); // [{ name, headers, cleanedRows, removedCount }], after cross removal

  const showSheetModal = sheetNames.length > 1 && selectedSheet === null;
  const showHeaderModal = rawRows && hasHeaderRow === null;

  const duplicateRowIndices = useMemo(() => {
    const removed = new Set();
    const kept = new Set();
    duplicateGroups.forEach((group) => {
      kept.add(group.keepIndex);
      group.removeIndices.forEach((i) => removed.add(i));
    });
    return { removed, kept };
  }, [duplicateGroups]);

  async function handleFileAccepted(file) {
    try {
      await loadFile(file);
      clearColumns();
      clearCrossRoles();
      setStage(STAGE.UPLOAD);
      setFinalResult(null);
      setSheetMode(null);
      setCompletedSheets([]);
      setCrossSheetDatasets([]);
      setCrossDuplicateGroups([]);
      setCrossResults([]);
    } catch (_err) {
      // error state is surfaced via the hook's `error` and shown in FileUpload
    }
  }

  function handleSheetSelectSingle(sheetName) {
    setSheetMode('single');
    confirmSheetSelection(sheetName);
  }

  function handleSheetSelectAll() {
    setSheetMode('all');
    setCompletedSheets([]);
    confirmSheetSelection(sheetNames[0]);
  }

  function handleSheetSelectCross() {
    setSheetMode('cross');
    setCrossSheetDatasets([]);
    setCrossDuplicateGroups([]);
    setCrossResults([]);
    clearCrossRoles();
    confirmSheetSelection(sheetNames[0]); // kicks off the per-sheet header-confirm loop
  }

  function handleHeaderConfirm(useFirstRowAsHeader) {
    confirmHeaderDecision(useFirstRowAsHeader);

    if (sheetMode === 'cross') {
      // rawRows is still the sheet that was just confirmed — confirmSheetSelection
      // below is what advances it, so shape synchronously here rather than
      // waiting a render for the hook's own `dataset` to catch up.
      const shaped = shapeSheetRows(rawRows, useFirstRowAsHeader);
      const updated = [...crossSheetDatasets, { name: selectedSheet, headers: shaped.headers, rows: shaped.rows }];
      setCrossSheetDatasets(updated);

      const nextSheetName = sheetNames[sheetNames.indexOf(selectedSheet) + 1];
      if (nextSheetName) {
        confirmSheetSelection(nextSheetName);
      } else {
        setStage(STAGE.CROSS_MAP);
      }
      return;
    }

    setStage(STAGE.CONFIGURE);
  }

  function handleFindDuplicates() {
    if (!dataset) return;
    const groups = findDuplicateGroups(dataset.rows, columnConfigs);
    setDuplicateGroups(groups);
    setStage(STAGE.PREVIEW_DUPLICATES);
  }

  function handleConfirmRemoval() {
    const { cleanedRows, removedCount } = resolveDuplicates(dataset.rows, duplicateGroups);

    if (sheetMode === 'all') {
      const sheetResult = { name: selectedSheet, headers: dataset.headers, rows: cleanedRows, removedCount };
      const nextSheetName = sheetNames[sheetNames.indexOf(selectedSheet) + 1];

      setCompletedSheets((prev) => [...prev, sheetResult]);
      setDuplicateGroups([]);
      clearColumns();

      if (nextSheetName) {
        confirmSheetSelection(nextSheetName); // resets header decision, prompts confirm for the next sheet
        setStage(STAGE.CONFIGURE);
      } else {
        setStage(STAGE.ALL_DONE);
      }
      return;
    }

    setFinalResult({ cleanedRows, removedCount });
    setStage(STAGE.DONE);
  }

  function handleDownloadWorkbook() {
    downloadWorkbook(
      completedSheets.map(({ name, headers, rows }) => ({ name, headers, rows })),
      `${fileName.replace(/\.[^/.]+$/, '')}-deduplicated`
    );
  }

  function handleFindCrossDuplicates() {
    const groups = findCrossSheetDuplicateGroups(crossSheetDatasets, crossRoles);
    setCrossDuplicateGroups(groups);
    setStage(STAGE.CROSS_PREVIEW);
  }

  function handleCrossConfirmRemoval() {
    const results = resolveCrossSheetDuplicates(crossSheetDatasets, crossDuplicateGroups);
    setCrossResults(results);
    setStage(STAGE.CROSS_DONE);
  }

  function handleDownloadCrossWorkbook() {
    downloadWorkbook(
      crossResults.map(({ name, headers, cleanedRows }) => ({ name, headers, rows: cleanedRows })),
      `${fileName.replace(/\.[^/.]+$/, '')}-deduplicated`
    );
  }

  function handleStartOver() {
    reset();
    clearColumns();
    clearCrossRoles();
    setDuplicateGroups([]);
    setFinalResult(null);
    setSheetMode(null);
    setCompletedSheets([]);
    setCrossSheetDatasets([]);
    setCrossDuplicateGroups([]);
    setCrossResults([]);
    setStage(STAGE.UPLOAD);
  }

  const progressPercent = STAGE_PROGRESS[stage] ?? 0;

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto', padding: '24px 16px 64px' }}>
      <header
        className="animate-in"
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: 'linear-gradient(135deg, var(--color-accent), var(--color-accent-hover))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 18,
              flexShrink: 0,
              boxShadow: '0 4px 12px rgba(47, 111, 94, 0.25)',
            }}
          >
            🧹
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 22 }}>Deduplication App</h1>
            <p style={{ margin: '4px 0 0', color: 'var(--color-text-muted)', fontSize: 13 }}>
              Upload a spreadsheet, choose which columns define a duplicate, review, and remove.
            </p>
          </div>
        </div>
        {dataset && (
          <button className="btn btn-secondary" onClick={handleStartOver}>
            Start over
          </button>
        )}
      </header>

      <div
        style={{
          height: 4,
          background: 'var(--color-border)',
          borderRadius: 999,
          overflow: 'hidden',
          marginBottom: 24,
        }}
      >
        <div
          style={{
            height: '100%',
            width: `${progressPercent}%`,
            background: 'linear-gradient(90deg, var(--color-accent), var(--color-accent-hover))',
            borderRadius: 999,
            transition: 'width 500ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        />
      </div>

      {!dataset && (
        <div className="animate-in">
          <FileUpload onFileAccepted={handleFileAccepted} isLoading={isLoading} error={error} />
        </div>
      )}

      {showSheetModal && (
        <SheetSelect
          sheetNames={sheetNames}
          onConfirmSingle={handleSheetSelectSingle}
          onConfirmAll={handleSheetSelectAll}
          onConfirmCross={handleSheetSelectCross}
        />
      )}

      {showHeaderModal && (
        <HeaderConfirm
          firstRow={rawRows[0]}
          secondRow={rawRows[1]}
          suggestion={headerSuggestion}
          onConfirm={handleHeaderConfirm}
        />
      )}

      {dataset && sheetMode === 'all' && (stage === STAGE.CONFIGURE || stage === STAGE.PREVIEW_DUPLICATES) && (
        <p className="animate-fade" style={{ margin: '0 0 4px', fontSize: 13, color: 'var(--color-text-muted)' }}>
          Sheet <strong>{completedSheets.length + 1}</strong> of <strong>{sheetNames.length}</strong>: "{selectedSheet}"
        </p>
      )}

      {dataset && stage === STAGE.CONFIGURE && (
        <div className="animate-in" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Preview</h3>
            <PreviewTable headers={dataset.headers} rows={dataset.rows} limit={100} />
          </div>

          <div className="card">
            <h3 style={{ marginTop: 0 }}>Choose columns for deduplication</h3>
            <ColumnSelector
              headers={dataset.headers}
              columnConfigs={columnConfigs}
              onAddColumn={addColumn}
              onRemoveColumn={removeColumn}
              onToggleRemoveSpaces={toggleRemoveSpaces}
              onMoveUp={moveColumnUp}
              onMoveDown={moveColumnDown}
              onFindDuplicates={handleFindDuplicates}
              canFindDuplicates={columnConfigs.length > 0}
            />
          </div>
        </div>
      )}

      {dataset && stage === STAGE.PREVIEW_DUPLICATES && (
        <div className="animate-in">
          <DuplicatePreview
            headers={dataset.headers}
            columnConfigs={columnConfigs}
            duplicateGroups={duplicateGroups}
            onConfirmRemoval={handleConfirmRemoval}
            onCancel={() => setStage(STAGE.CONFIGURE)}
          />
        </div>
      )}

      {dataset && stage === STAGE.DONE && finalResult && (
        <div className="animate-in" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div className="card animate-pop">
            <p style={{ marginTop: 0 }}>
              <span style={{ marginRight: 6 }}>✅</span>
              Removed <strong>{finalResult.removedCount}</strong> duplicate row
              {finalResult.removedCount === 1 ? '' : 's'}. {finalResult.cleanedRows.length} rows remain.
            </p>
          </div>
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Result preview</h3>
            <PreviewTable headers={dataset.headers} rows={finalResult.cleanedRows} limit={100} />
          </div>
          <ExportPanel
            headers={dataset.headers}
            rows={finalResult.cleanedRows}
            baseFileName={dataset.fileName.replace(/\.[^/.]+$/, '')}
          />
        </div>
      )}

      {stage === STAGE.ALL_DONE && (
        <div className="animate-in" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div className="card animate-pop">
            <h3 style={{ marginTop: 0 }}>✅ All {completedSheets.length} sheets processed</h3>
            <ul style={{ margin: 0, paddingLeft: 20 }}>
              {completedSheets.map((sheet) => (
                <li key={sheet.name}>
                  <strong>{sheet.name}</strong> — removed {sheet.removedCount} duplicate row
                  {sheet.removedCount === 1 ? '' : 's'}, {sheet.rows.length} rows remain.
                </li>
              ))}
            </ul>
          </div>
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Export</h3>
            <p style={{ marginTop: 0, color: 'var(--color-text-muted)', fontSize: 13 }}>
              Downloads one .xlsx workbook containing all sheets above, each deduplicated
              independently. A .csv can only hold one table, so it isn't offered here.
            </p>
            <button className="btn btn-primary" onClick={handleDownloadWorkbook}>
              Download workbook (.xlsx)
            </button>
          </div>
        </div>
      )}

      {dataset && stage === STAGE.CROSS_MAP && (
        <div className="card animate-in">
          <h3 style={{ marginTop: 0 }}>Match columns across sheets</h3>
          <CrossSheetMapper
            sheetDatasets={crossSheetDatasets}
            roles={crossRoles}
            onAddRole={() => addCrossRole(sheetNames)}
            onRemoveRole={removeCrossRole}
            onSetMapping={setCrossMapping}
            onToggleRemoveSpaces={toggleCrossRemoveSpaces}
            onMoveUp={moveCrossRoleUp}
            onMoveDown={moveCrossRoleDown}
            onFindDuplicates={handleFindCrossDuplicates}
            canFindDuplicates={crossRoles.length > 0}
          />
        </div>
      )}

      {stage === STAGE.CROSS_PREVIEW && (
        <div className="animate-in">
          <CrossSheetDuplicatePreview
            roleConfigs={crossRoles}
            duplicateGroups={crossDuplicateGroups}
            onConfirmRemoval={handleCrossConfirmRemoval}
            onCancel={() => setStage(STAGE.CROSS_MAP)}
          />
        </div>
      )}

      {stage === STAGE.CROSS_DONE && (
        <div className="animate-in" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div className="card animate-pop">
            <h3 style={{ marginTop: 0 }}>✅ Cross-sheet duplicates removed</h3>
            <ul style={{ margin: 0, paddingLeft: 20 }}>
              {crossResults.map((sheet) => (
                <li key={sheet.name}>
                  <strong>{sheet.name}</strong> — removed {sheet.removedCount} duplicate row
                  {sheet.removedCount === 1 ? '' : 's'}, {sheet.cleanedRows.length} rows remain.
                </li>
              ))}
            </ul>
          </div>
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Export</h3>
            <p style={{ marginTop: 0, color: 'var(--color-text-muted)', fontSize: 13 }}>
              Downloads one .xlsx workbook with every sheet's original structure intact, minus the
              rows removed as cross-sheet duplicates. Your original file is never modified —
              this is always a fresh download.
            </p>
            <button className="btn btn-primary" onClick={handleDownloadCrossWorkbook}>
              Download workbook (.xlsx)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
