import { io, Socket } from "socket.io-client";

const URL = 'http://localhost:3000'
// const URL = import.meta.env.VITE_BACKEND_URL
// console.log("env", import.meta.env)
export const socket: Socket = io(URL, {
    autoConnect: false,
    withCredentials: true,
    extraHeaders: {
        // ngrok header to skip tunnel warning page
        "ngrok-skip-browser-warning": "true"
    }
})