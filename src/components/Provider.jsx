"use client"

import {SessionProvider} from "next-auth/react"
import { MotionConfig } from "motion/react"

const Provider = ({children, session}) => {
  return (
    <SessionProvider session={session}>
        {/* "user": skip transform/layout animations when the OS asks for reduced motion */}
        <MotionConfig reducedMotion="user">
            {children}
        </MotionConfig>
    </SessionProvider>
  )
}

export default Provider
