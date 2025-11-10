import "./globals.css";

export const metadata = {
  title: "SeoulMate - Find Your Perfect K-Drama Match 💕",
  description: "SeoulMate — discover the freshest Korean dramas airing now.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <head>
        <script src="https://cdn.tailwindcss.com"></script>
      </head>
      <body className="bg-slate-900 text-slate-100 min-h-screen">
        {children}
      </body>
    </html>
  );
}
