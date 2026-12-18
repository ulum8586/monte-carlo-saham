const { contextBridge } = require("electron");

const apiBase = process.env.QUANTARA_API_BASE || "http://127.0.0.1:8080";

contextBridge.exposeInMainWorld("__QUANTARA_API_BASE__", apiBase);
contextBridge.exposeInMainWorld("__QUANTARA_PLATFORM__", {
  runtime: "electron",
  os: process.platform,
});
