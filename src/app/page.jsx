import * as motion from "motion/react-client"
import Feed from "@/components/Feed"
import Onboarding from "@/components/onboarding/Onboarding"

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
                Find the Prompt
                <br className="max-md:hidden" />
                <span className="orange_gradient text-center"> That Gets It Right</span>
            </motion.h1>
            <motion.p variants={fadeUp} className="desc text-center">
                Discover prompts the community stars most, save the ones you use, and share your own: a single prompt or a whole collection for multi-step workflows and side-by-side versions.
            </motion.p>

            <Feed/>
            <Onboarding />

        </motion.section>
    )
}
