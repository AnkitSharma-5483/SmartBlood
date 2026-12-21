import "./globals.css";
import DashboardLayout from "@/components/layout/dashboardlayout";
import { Toaster } from "sonner";

export const metadata = {
  title: "SmartBlood",
  description: "Hospital Blood Bank Management System",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <body className="min-h-full flex flex-col">
        <DashboardLayout>
          {children}

          <Toaster
            position="top-right"
            richColors
            closeButton
            duration={3000}
          />
        </DashboardLayout>
      </body>
    </html>
  );
}
