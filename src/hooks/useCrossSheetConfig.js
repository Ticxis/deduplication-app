import { useCallback, useState } from 'react';

/**
 * Owns the ordered list of "matching fields" used for cross-sheet
 * deduplication. Unlike useDedupeConfig (one column per field, since it
 * only ever applies to a single sheet), each field here maps to a
 * *different* column per sheet — sheets aren't assumed to share column
 * names. mapping[sheetName] is a column name, or null if that field isn't
 * used for that sheet (that sheet's rows then carry a blank value for it).
 */
export function useCrossSheetConfig() {
  const [roles, setRoles] = useState([]); // [{ id, removeSpaces, mapping: { [sheetName]: string|null } }]

  const addRole = useCallback((sheetNames) => {
    setRoles((prev) => [
      ...prev,
      {
        id: `role-${Date.now()}-${prev.length}`,
        removeSpaces: false,
        mapping: Object.fromEntries(sheetNames.map((name) => [name, null])),
      },
    ]);
  }, []);

  const removeRole = useCallback((id) => {
    setRoles((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const setMapping = useCallback((id, sheetName, column) => {
    setRoles((prev) =>
      prev.map((r) => (r.id === id ? { ...r, mapping: { ...r.mapping, [sheetName]: column || null } } : r))
    );
  }, []);

  const toggleRemoveSpaces = useCallback((id) => {
    setRoles((prev) => prev.map((r) => (r.id === id ? { ...r, removeSpaces: !r.removeSpaces } : r)));
  }, []);

  const moveRoleUp = useCallback((index) => {
    if (index <= 0) return;
    setRoles((prev) => {
      const next = [...prev];
      [next[index - 1], next[index]] = [next[index], next[index - 1]];
      return next;
    });
  }, []);

  const moveRoleDown = useCallback((index) => {
    setRoles((prev) => {
      if (index >= prev.length - 1) return prev;
      const next = [...prev];
      [next[index], next[index + 1]] = [next[index + 1], next[index]];
      return next;
    });
  }, []);

  const clearRoles = useCallback(() => setRoles([]), []);

  return {
    roles,
    addRole,
    removeRole,
    setMapping,
    toggleRemoveSpaces,
    moveRoleUp,
    moveRoleDown,
    clearRoles,
  };
}
