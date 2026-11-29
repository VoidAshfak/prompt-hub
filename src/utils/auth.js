import { getServerSession } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { connectToDB } from "@/utils/db";
import User from "@/models/user.model";

export const authOptions = {
    providers: [
        GoogleProvider({
            clientId: process.env.GOOGLE_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        }),
    ],
    callbacks: {
        async session({ session }) {
            await connectToDB();
            const sessionUser = await User.findOne({ email: session.user.email });
            if (sessionUser) {
                session.user.id = sessionUser._id.toString();
            }
            return session;
        },

        async signIn({ profile }) {
            try {
                await connectToDB();
                // check if user already exists
                const userExists = await User.findOne({ email: profile.email });

                // if not, create a new user
                if (!userExists) {
                    await User.create({
                        email: profile.email,
                        username: profile.name.replace(" ", "").toLowerCase(),
                        image: profile.picture,
                    });
                }

                return true;
            } catch (error) {
                console.error("Error checking if user exists: ", error);
                return false;
            }
        },
    },

    session: {
        maxAge: 24 * 60 * 60,
    },
};

// Server-side session helper for route handlers and server components.
export const auth = () => getServerSession(authOptions);
