"use client"

import {SessionProvider} from "next-auth/react"
import { MotionConfig } from "motion/react"
import { CollectionsProvider } from "@/components/CollectionsProvider"
import { ToastProvider } from "@/components/ToastProvider"

const Provider = ({children, session}) => {
  return (
    <SessionProvider session={session}>
        {/* "user": skip transform/layout animations when the OS asks for reduced motion */}
        <MotionConfig reducedMotion="user">
            <ToastProvider>
                <CollectionsProvider>
                    {children}
                </CollectionsProvider>
            </ToastProvider>
        </MotionConfig>
    </SessionProvider>
  )
}

export default Provider
