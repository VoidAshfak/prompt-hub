"use client"

import { useCallback, useSyncExternalStore } from "react"
import { createPortal } from "react-dom"
import { AnimatePresence } from "motion/react"
import WelcomeModal from "./WelcomeModal"
import CoachTour from "./CoachTour"
import { useToast } from "@/components/ToastProvider"
import { getStage, setStage, subscribe } from "@/utils/onboarding"

// First-run tour on the home page: welcome video modal, then coach marks.
// Stage lives in localStorage (`src/utils/onboarding.js`); the server renders nothing.
// Portaled to <body>: `app/template.jsx` transforms the page, which breaks `fixed`.
const noop = () => () => {};

const Onboarding = () => {
    const stage = useSyncExternalStore(subscribe, getStage, () => "done");
    // false during SSR and hydration, so the portal is only created in the browser
    const mounted = useSyncExternalStore(noop, () => true, () => false);
    const { toast } = useToast();

    const startTour = useCallback(() => setStage("tour"), []);
    const skip = useCallback(() => setStage("done"), []);
    const finish = useCallback((completed) => {
        // the tour can still get keys while it fades out
        if (getStage() !== "tour") return;
        setStage("done");
        toast({
            id: "tour",
            variant: "success",
            title: completed ? "You're all set" : "Tour skipped",
            description: completed ? "Happy prompting." : "Everything we'd have shown is on this page.",
        });
    }, [toast]);

    if (!mounted) return null;

    return createPortal(
        <>
            <AnimatePresence>
                {stage === "welcome" && <WelcomeModal key="welcome" onClose={startTour} onSkip={skip} />}
            </AnimatePresence>
            <AnimatePresence>
                {stage === "tour" && <CoachTour key="tour" onDone={finish} />}
            </AnimatePresence>
        </>,
        document.body,
    );
};

export default Onboarding
