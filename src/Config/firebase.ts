import { initializeApp, cert, App } from 'firebase-admin/app';
import path from 'path';

const serviceAccountPath = path.resolve(__dirname, '../../OrbitDesk_ServiceAccount_Keys.json');
const serviceAccount = require(serviceAccountPath);
const firebaseApp: App = initializeApp({
    credential: cert(serviceAccount),
});

export default firebaseApp;
