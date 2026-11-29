"use client"

import { motion } from "motion/react"

// template.jsx re-mounts on every navigation, so each page fades in.
// The Navbar lives in layout.jsx and stays put.
export default function Template({ children }) {
    return (
        <motion.div
            className="w-full"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
        >
            {children}
        </motion.div>
    )
}
