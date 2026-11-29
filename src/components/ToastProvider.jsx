"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import { AnimatePresence, motion } from "motion/react"

// App-wide toasts, stacked at the bottom right.
//
//   const { toast, dismiss } = useToast();
//   toast({
//       title: "Saved",                       // required
//       description: "Find it under Saved.",  // optional
//       variant: "success",                   // "success" | "error" | "info" (default "success")
//       icon: <BookmarkIcon filled />,        // optional, replaces the variant's icon
//       tone: "orange",                       // optional icon colour: amber|orange|green|red|gray
//       action: { label: "Undo", onClick },   // optional button; the toast closes after it runs
//       id: `save-${promptId}`,               // optional: a toast with the same id is replaced,
//                                             //   not stacked (e.g. starring/unstarring quickly)
//       duration: 4000,                       // optional, ms
//   });
//
// Hovering a toast pauses its timer; swiping it right or the close button dismisses it.

const DEFAULT_DURATION = 4000;
const MAX_TOASTS = 4;

const TONES = {
    amber: "bg-amber-100 text-amber-600",
    orange: "bg-orange-100 text-orange-600",
    green: "bg-green-100 text-green-600",
    red: "bg-red-100 text-red-600",
    gray: "bg-gray-100 text-gray-600",
};

const VARIANT_TONE = { success: "green", error: "red", info: "gray" };

const VariantIcon = ({ variant }) => (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
        {variant === "error" ? (
            <path d="M12 8v5M12 16.5v.01M10.3 3.9 2.4 17.5A2 2 0 0 0 4.1 20.5h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
        ) : variant === "info" ? (
            <>
                <circle cx="12" cy="12" r="9" />
                <path d="M12 11v5M12 8v.01" />
            </>
        ) : (
            <path d="M20 6 9 17l-5-5" />
        )}
    </svg>
);

const ToastContext = createContext(null);

const ToastItem = ({ toast, onDismiss }) => {
    const [paused, setPaused] = useState(false);
    const remaining = useRef(toast.duration);
    const version = useRef(toast.version);

    // auto-dismiss; pausing keeps the time left, replacing the toast restarts it
    useEffect(() => {
        if (version.current !== toast.version) {
            version.current = toast.version;
            remaining.current = toast.duration;
        }
        if (paused) return;
        const startedAt = Date.now();
        const timer = setTimeout(() => onDismiss(toast.id), remaining.current);
        return () => {
            clearTimeout(timer);
            remaining.current = Math.max(0, remaining.current - (Date.now() - startedAt));
        };
    }, [paused, toast.id, toast.version, toast.duration, onDismiss]);

    const tone = TONES[toast.tone ?? VARIANT_TONE[toast.variant]] ?? TONES.gray;

    return (
        <motion.li
            layout
            role={toast.variant === "error" ? "alert" : "status"}
            className="pointer-events-auto relative w-full overflow-hidden rounded-xl border border-gray-200 bg-white/95 shadow-xl shadow-black/5 backdrop-blur-lg"
            initial={{ opacity: 0, x: 48, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: "110%", transition: { duration: 0.2, ease: "easeIn" } }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={{ left: 0.05, right: 0.7 }}
            onDragEnd={(_, info) => {
                if (info.offset.x > 80 || info.velocity.x > 500) onDismiss(toast.id);
            }}
            onPointerEnter={() => setPaused(true)}
            onPointerLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
        >
            <div className="flex items-start gap-3 p-4 pr-10">
                <motion.span
                    key={toast.version}
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${tone}`}
                    initial={{ scale: 0.5, rotate: -20 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: "spring", stiffness: 500, damping: 18 }}
                >
                    {toast.icon ?? <VariantIcon variant={toast.variant} />}
                </motion.span>
                <div className="min-w-0 flex-1 pt-0.5">
                    <p className="text-sm font-semibold text-gray-900">{toast.title}</p>
                    {toast.description && <p className="mt-0.5 text-sm text-gray-500">{toast.description}</p>}
                </div>
                {toast.action && (
                    <button
                        type="button"
                        onClick={() => {
                            toast.action.onClick();
                            onDismiss(toast.id);
                        }}
                        className="shrink-0 cursor-pointer self-center rounded-full px-3 py-1 text-sm font-semibold text-orange-600 transition-colors hover:bg-orange-50"
                    >
                        {toast.action.label}
                    </button>
                )}
            </div>

            <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="Dismiss notification"
                className="absolute right-2 top-2 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
            >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-3.5 w-3.5">
                    <path d="M18 6 6 18M6 6l12 12" />
                </svg>
            </button>

            {/* time left; restarts when the toast is replaced, pauses on hover */}
            <span
                key={toast.version}
                aria-hidden="true"
                className="toast_progress absolute inset-x-0 bottom-0 h-0.5 origin-left bg-gradient-to-r from-amber-400 to-orange-500"
                style={{ animationDuration: `${toast.duration}ms`, animationPlayState: paused ? "paused" : "running" }}
            />
        </motion.li>
    );
};

export const ToastProvider = ({ children }) => {
    const [toasts, setToasts] = useState([]);
    const nextId = useRef(0);

    const dismiss = useCallback((id) => {
        setToasts((list) => list.filter((t) => t.id !== id));
    }, []);

    const toast = useCallback((options) => {
        const id = options.id ?? `toast-${++nextId.current}`;
        setToasts((list) => {
            const existing = list.find((t) => t.id === id);
            const next = {
                variant: "success",
                duration: DEFAULT_DURATION,
                ...options,
                id,
                version: (existing?.version ?? 0) + 1,
            };
            if (existing) return list.map((t) => (t.id === id ? next : t));
            return [...list, next].slice(-MAX_TOASTS);
        });
        return id;
    }, []);

    const value = useMemo(() => ({ toast, dismiss }), [toast, dismiss]);

    return (
        <ToastContext.Provider value={value}>
            {children}
            <section aria-label="Notifications" className="pointer-events-none fixed inset-x-4 bottom-4 z-[100] sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-96">
                <ol className="flex flex-col items-end gap-2">
                    <AnimatePresence initial={false}>
                        {toasts.map((t) => (
                            <ToastItem key={t.id} toast={t} onDismiss={dismiss} />
                        ))}
                    </AnimatePresence>
                </ol>
            </section>
        </ToastContext.Provider>
    );
};

export const useToast = () => {
    const context = useContext(ToastContext);
    if (!context) throw new Error("useToast must be used inside <ToastProvider>");
    return context;
};
