import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Sidebar } from "@/components/Sidebar";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
    title: "Brobot – Painel Pessoal",
    description: "Agenda, histórico e Redmine integrado",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="pt-BR">
            <body className={inter.className} style={{ margin: 0, display: 'flex', minHeight: '100vh' }}>
                <Sidebar />
                {/* offset from the fixed sidebar (240px) */}
                <main style={{ marginLeft: '240px', flex: 1, minHeight: '100vh', background: 'rgb(var(--bg-primary))' }}>
                    {children}
                </main>
            </body>
        </html>
    );
}
