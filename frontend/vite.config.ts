import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vite.dev/config/
// const FROTEND_URL = import.meta.env.VITE_BACKEND_URL
// const env = loadEnv('PROD', process.cwd())
// export default defineConfig({
//   plugins: [react()],
//   server: {
//     proxy: {
//       // '/api': "http://localhost:3000",
//       '/api': "https://2eb5-41-90-172-134.ngrok-free.app",
//       // 'api': import.meta.env.VITE_BACKEND_URL
//     },
//     allowedHosts: ["c890-41-90-172-134.ngrok-free.app", "http://10.0.0.180:5173"],
//     // host: true,
//     // hmr: {
//     //   clientPort: 443
//     // }
//   }
// })

export default defineConfig(({mode}) => {
  //loadEnv used to load env values to config file
  const env = loadEnv(mode, path.resolve(__dirname, "../"))
  // const env = loadEnv(mode, __dirname)
  console.log("app mode", env)
  return {
    //envDir used to change directory for reading env
    envDir: path.resolve(__dirname, "../"),
    plugins: [react()],
    server: {
      proxy: {
        '/api': env.VITE_BACKEND_URL_LOCALHOST,
        // '/api': env.VITE_BACKEND_URL,
      },
      allowedHosts: [env.VITE_FRONTEND_URL_SHORT, "http://10.0.0.180:5173", "http://localhost:5173"],
      // host: true,
      // hmr: {
      //   clientPort: 443
      // }
    }
  }
})
