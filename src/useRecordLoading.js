import { useRef, useState } from 'react';
import { getStoredUser } from './appState';

export default function useRecordLoading() {
  const [recordsLoading, setRecordsLoading] = useState(() => Boolean(getStoredUser()?.token));
  const recordLoadCount = useRef(0);

  const runRecordLoad = async (load, showLoading = true) => {
    if (showLoading) {
      recordLoadCount.current += 1;
      setRecordsLoading(true);
    }
    try {
      return await load();
    } finally {
      if (showLoading) {
        recordLoadCount.current = Math.max(0, recordLoadCount.current - 1);
        if (recordLoadCount.current === 0) setRecordsLoading(false);
      }
    }
  };

  return { recordsLoading, setRecordsLoading, recordLoadCount, runRecordLoad };
}