import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Provider from "@/components/Provider";

const geistSans = Geist({
    variable: "--font-geist-sans",
    subsets: ["latin"],
});

const geistMono = Geist_Mono({
    variable: "--font-geist-mono",
    subsets: ["latin"],
});

export const metadata = {
    title: "Prompt Hub",
    description: "Discover, save and share AI prompts and prompt collections",
};

export default function RootLayout({ children }) {
    return (
        // suppressHydrationWarning: browser extensions (Grammarly, ColorZilla, password managers...)
        // add attributes to <html>/<body> before React hydrates. Only affects these two elements' attributes.
        <html lang="en" suppressHydrationWarning>
            <body
                className={`${geistSans.variable} ${geistMono.variable} antialiased`}
                suppressHydrationWarning
            >
                <div className="main">
                    <div className="gradient" />
                </div>


                <Provider>
                    <main className="app">
                        <Navbar />
                        {children}
                    </main>
                </Provider>

                
            </body>
        </html>
    );
}
