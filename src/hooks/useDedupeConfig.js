import { useCallback, useState } from 'react';

/**
 * Owns the ordered list of columns chosen for deduplication, each with its
 * own "remove spaces" setting. Order in the array = priority order:
 * index 0 is primary (the only one that determines a match), the rest are
 * context-only (see utils/dedupe.js).
 */
export function useDedupeConfig() {
  const [columnConfigs, setColumnConfigs] = useState([]); // [{ column, removeSpaces }]

  const addColumn = useCallback((column) => {
    setColumnConfigs((prev) => {
      if (prev.some((c) => c.column === column)) return prev;
      return [...prev, { column, removeSpaces: false }];
    });
  }, []);

  const removeColumn = useCallback((column) => {
    setColumnConfigs((prev) => prev.filter((c) => c.column !== column));
  }, []);

  const toggleRemoveSpaces = useCallback((column) => {
    setColumnConfigs((prev) =>
      prev.map((c) => (c.column === column ? { ...c, removeSpaces: !c.removeSpaces } : c))
    );
  }, []);

  const reorderColumns = useCallback((fromIndex, toIndex) => {
    setColumnConfigs((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  }, []);

  const moveColumnUp = useCallback((index) => {
    if (index <= 0) return;
    setColumnConfigs((prev) => {
      const next = [...prev];
      [next[index - 1], next[index]] = [next[index], next[index - 1]];
      return next;
    });
  }, []);

  const moveColumnDown = useCallback((index) => {
    setColumnConfigs((prev) => {
      if (index >= prev.length - 1) return prev;
      const next = [...prev];
      [next[index], next[index + 1]] = [next[index + 1], next[index]];
      return next;
    });
  }, []);

  const clearColumns = useCallback(() => setColumnConfigs([]), []);

  return {
    columnConfigs,
    addColumn,
    removeColumn,
    toggleRemoveSpaces,
    reorderColumns,
    moveColumnUp,
    moveColumnDown,
    clearColumns,
  };
}
