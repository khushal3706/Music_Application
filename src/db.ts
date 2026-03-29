import { openDB } from 'idb'

export interface Track {
  id: string;
  name: string;
  artist: string;
  duration?: number;
  blob: File | Blob;
}

const DB_NAME = 'music-player-db'
const STORE_NAME = 'tracks'

export const initDB = async () => {
  return openDB(DB_NAME, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' })
      }
    },
  })
}

export const addTrack = async (track: Track) => {
  const db = await initDB()
  await db.put(STORE_NAME, track)
}

export const getAllTracks = async (): Promise<Track[]> => {
  const db = await initDB()
  return db.getAll(STORE_NAME)
}

export const deleteTrack = async (id: string) => {
  const db = await initDB()
  await db.delete(STORE_NAME, id)
}

export const clearTracks = async () => {
  const db = await initDB()
  await db.clear(STORE_NAME)
}
