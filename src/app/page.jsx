import * as motion from "motion/react-client"
import Feed from "@/components/Feed"

const container = {
    hidden: {},
    show: { transition: { staggerChildren: 0.12 } },
}

const fadeUp = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } },
}

export default function Home() {
    return (
        <motion.section
            className="w-full flex-center flex-col"
            variants={container}
            initial="hidden"
            animate="show"
        >
            <motion.h1 variants={fadeUp} className="head_text text-center">
                Discover & Share
                <br className="max-md:hidden" />
                <span className="orange_gradient text-center">AI-Powered Prompts</span>
            </motion.h1>
            <motion.p variants={fadeUp} className="desc text-center">
                Prompt Hub is an open-source AI prompting tool for modern world to discover, create and share creative prompts
            </motion.p>

            <Feed/>

        </motion.section>
    )
}
