import { useEffect, useState } from 'react';
import { collection, documentId, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../firebase';

interface ResponderLocation {
  lat: number;
  lng: number;
  accuracy: number;
  updatedAt: string;
}

const FIRESTORE_IN_LIMIT = 30;

export function useResponderLocations(userId: string | undefined, responderIds: string[]) {
  const idsKey = JSON.stringify([...new Set(responderIds)].sort());
  const [locations, setLocations] = useState<Record<string, ResponderLocation>>({});

  useEffect(() => {
    setLocations({});
    if (!userId) return;
    const ids: string[] = JSON.parse(idsKey);
    const unsubscribers: Array<() => void> = [];
    for (let offset = 0; offset < ids.length; offset += FIRESTORE_IN_LIMIT) {
      const group = ids.slice(offset, offset + FIRESTORE_IN_LIMIT);
      const responders = query(
        collection(db, 'users'),
        where('availableForHelp', '==', true),
        where(documentId(), 'in', group)
      );
      const replaceGroup = (incoming: Record<string, ResponderLocation>) => {
        setLocations((previous) => {
          const next = { ...previous };
          for (const id of group) delete next[id];
          return { ...next, ...incoming };
        });
      };
      unsubscribers.push(onSnapshot(responders, (snapshot) => {
        const incoming: Record<string, ResponderLocation> = {};
        snapshot.forEach((entry) => {
          if (!group.includes(entry.id)) return;
          const { lat, lng, updatedAt, accuracy } = entry.data();
          if (Number.isFinite(lat) && Number.isFinite(lng) &&
              Number.isFinite(accuracy) && accuracy >= 0 && typeof updatedAt === 'string') {
            incoming[entry.id] = { lat, lng, accuracy, updatedAt };
          }
        });
        replaceGroup(incoming);
      }, () => replaceGroup({})));
    }
    return () => unsubscribers.forEach((unsubscribe) => unsubscribe());
  }, [userId, idsKey]);

  return locations;
}
