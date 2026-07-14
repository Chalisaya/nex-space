import { io } from 'socket.io-client';

const serverUrl = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:3000'
    : `http://${window.location.hostname}:3000`;

export const socket = io(serverUrl, {
    autoConnect: true
});
