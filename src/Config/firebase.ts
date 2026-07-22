import admin from 'firebase-admin';
import path from 'path';

const serviceAccountPath = path.resolve(__dirname, '../../OrbitDesk_ServiceAccount_Keys.json');
const serviceAccount = require(serviceAccountPath);

admin.initializeApp({
    credential: admin.cert(serviceAccount),
});

export default admin;
