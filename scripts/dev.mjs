import { spawn, spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL("../", import.meta.url));
require("@next/env").loadEnvConfig(root, true);
const backend = new URL(process.env.CODEIGNITER_URL || "http://127.0.0.1:8080");
const healthUrl = `${backend.href.replace(/\/$/, "")}/api/v1/health`;
let api;
let frontend;
let stopping = false;

async function healthy() {
    try {
        const response = await fetch(healthUrl, { signal: AbortSignal.timeout(2000) });
        return response.ok && (await response.json()).ok === true;
    } catch {
        return false;
    }
}

function stop(code) {
    if (stopping) return;
    stopping = true;
    for (const child of [frontend, api]) {
        if (!child || child.exitCode !== null) continue;
        if (process.platform === "win32") {
            spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore", windowsHide: true });
        } else {
            child.kill("SIGTERM");
        }
    }
    process.exit(code);
}

process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));

try {
    const running = await healthy();
    if (running && backend.origin === "http://127.0.0.1:8080" && backend.pathname === "/" && process.platform === "win32") {
        // Apply upgrades even when an older API process is already running.
        console.log("Checking the local backend and applying database migrations...");
        api = spawn("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", "backend/start.ps1", "-CheckOnly"], {
            cwd: root, stdio: "inherit", windowsHide: true,
        });
        await new Promise((resolve, reject) => {
            api.once("error", reject);
            api.once("exit", (code) => code === 0 ? resolve() : reject(new Error("Backend checks failed. Resolve the diagnostics above and retry npm run dev.")));
        });
        if (!(await healthy())) throw new Error("Backend stopped during startup. Retry npm run dev.");
    }
    if (!running) {
        if (backend.origin !== "http://127.0.0.1:8080" || backend.pathname !== "/") {
            throw new Error(`Configured backend is unavailable: ${healthUrl}. Start that backend or correct CODEIGNITER_URL.`);
        }
        if (process.platform !== "win32") {
            throw new Error("Start the backend with PHP on port 8080, then run npm run dev again.");
        }
        console.log("Starting HouseNest backend and checking MySQL...");
        api = spawn("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", "backend/start.ps1"], {
            cwd: root, stdio: "inherit", windowsHide: true,
        });
        api.on("error", (error) => { console.error(error.message); stop(1); });
        const deadline = Date.now() + 60000;
        while (!(await healthy())) {
            if (api.exitCode !== null || Date.now() >= deadline) {
                throw new Error("Backend failed to become ready. Resolve the diagnostics above (including WAMP MySQL), then retry npm run dev.");
            }
            await delay(500);
        }
        api.on("exit", async () => {
            // A concurrent launcher may have started the API first and been reused.
            if (!stopping && !(await healthy())) { console.error("Backend stopped unexpectedly. Restart npm run dev."); stop(1); }
        });
    }
    console.log(`Backend ready: ${healthUrl}`);
    frontend = spawn(process.execPath, [require.resolve("next/dist/bin/next"), "dev", ...process.argv.slice(2)], {
        cwd: root, stdio: "inherit", windowsHide: true,
    });
    frontend.on("error", (error) => { console.error(error.message); stop(1); });
    frontend.on("exit", (code) => stop(code ?? 1));
} catch (error) {
    console.error(error.message);
    stop(1);
}
