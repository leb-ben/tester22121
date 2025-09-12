import { useState, useEffect, useCallback } from 'react';

type SetStateAction<T> = T | ((prevState: T) => T);

export function usePersistentState<T>(
  key: string,
  defaultValue: T
): [T, (value: SetStateAction<T>) => void] {
  // Initialize state from localStorage or default value
  const [state, setState] = useState<T>(() => {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch (error) {
      console.warn(`Failed to parse localStorage value for key "${key}":`, error);
      return defaultValue;
    }
  });

  // Update localStorage whenever state changes
  const setPersistentState = useCallback((value: SetStateAction<T>) => {
    try {
      // Handle functional updates
      const newValue = typeof value === 'function' 
        ? (value as (prevState: T) => T)(state)
        : value;

      setState(newValue);
      localStorage.setItem(key, JSON.stringify(newValue));
    } catch (error) {
      console.error(`Failed to save to localStorage for key "${key}":`, error);
      // Still update state even if localStorage fails
      setState(value as T);
    }
  }, [key, state]);

  // Listen for storage events from other tabs/windows
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === key && e.newValue !== null) {
        try {
          const newValue = JSON.parse(e.newValue);
          setState(newValue);
        } catch (error) {
          console.warn(`Failed to parse storage event value for key "${key}":`, error);
        }
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [key]);

  // Provide a way to reset to default value
  const resetToDefault = useCallback(() => {
    setState(defaultValue);
    localStorage.setItem(key, JSON.stringify(defaultValue));
  }, [key, defaultValue]);

  // Enhanced return with additional utilities
  const enhancedSetState = useCallback((value: SetStateAction<T>) => {
    setPersistentState(value);
  }, [setPersistentState]);

  // Add reset method to the setter function
  (enhancedSetState as any).reset = resetToDefault;

  return [state, enhancedSetState];
}

// Hook for managing complex persistent state with partial updates
export function usePersistentObjectState<T extends Record<string, any>>(
  key: string,
  defaultValue: T
): [T, (updates: Partial<T>) => void, () => void] {
  const [state, setState] = usePersistentState(key, defaultValue);

  const updateState = useCallback((updates: Partial<T>) => {
    setState(prevState => ({ ...prevState, ...updates }));
  }, [setState]);

  const resetState = useCallback(() => {
    setState(defaultValue);
  }, [setState, defaultValue]);

  return [state, updateState, resetState];
}

// Hook for managing arrays in persistent state
export function usePersistentArrayState<T>(
  key: string,
  defaultValue: T[] = []
): [T[], {
  add: (item: T) => void;
  remove: (index: number) => void;
  update: (index: number, item: T) => void;
  clear: () => void;
  set: (items: T[]) => void;
}] {
  const [state, setState] = usePersistentState(key, defaultValue);

  const add = useCallback((item: T) => {
    setState(prev => [...prev, item]);
  }, [setState]);

  const remove = useCallback((index: number) => {
    setState(prev => prev.filter((_, i) => i !== index));
  }, [setState]);

  const update = useCallback((index: number, item: T) => {
    setState(prev => prev.map((existingItem, i) => i === index ? item : existingItem));
  }, [setState]);

  const clear = useCallback(() => {
    setState([]);
  }, [setState]);

  const set = useCallback((items: T[]) => {
    setState(items);
  }, [setState]);

  return [state, { add, remove, update, clear, set }];
}
