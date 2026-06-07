import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore, enableMultiTabIndexedDbPersistence } from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId); /* CRITICAL: The app will break without this line */
export const auth = getAuth();

// Enable offline persistence for extreme high-speed local queries and real-time responsiveness
enableMultiTabIndexedDbPersistence(db).catch((err) => {
  console.warn('[Firebase Cache] Offline persistence disabled or not supported in this frame:', err.message);
});
