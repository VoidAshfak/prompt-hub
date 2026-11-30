// Where a visitor is in the first-run tour, kept per browser in localStorage:
// "welcome" (never seen it: show the video modal), "tour" (modal closed: show the
// coach marks), "done". Read it with useSyncExternalStore(subscribe, getStage, () => "done").
const KEY = "prompthub:onboarding";
const STAGES = ["welcome", "tour", "done"];

const listeners = new Set();
// used when storage is blocked, so the tour still runs once per page load
let memory = null;

export const getStage = () => {
    try {
        const value = localStorage.getItem(KEY);
        return STAGES.includes(value) ? value : "welcome";
    } catch {
        return memory ?? "done";
    }
};

export const setStage = (stage) => {
    memory = stage;
    try {
        localStorage.setItem(KEY, stage);
    } catch {
        // storage blocked: `memory` covers this page load
    }
    listeners.forEach((listener) => listener());
};

export const subscribe = (listener) => {
    listeners.add(listener);
    // another tab finished or reset the tour
    const onStorage = (e) => e.key === KEY && listener();
    window.addEventListener("storage", onStorage);
    return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", onStorage);
    };
};

// Show the welcome video and tour again (e.g. from a "Take the tour" link).
export const restartOnboarding = () => setStage("welcome");
