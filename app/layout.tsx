import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata={title:"FounderSignal — Find founders worth knowing",description:"Founder discovery and thoughtful personalised outreach for India startups."};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>;}
