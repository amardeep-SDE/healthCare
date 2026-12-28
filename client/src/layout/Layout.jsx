import React from "react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import AiClinicChatbot from "../components/AiClinicChatbot";
import { CartDrawer } from "../views/medicine/CartDrawer";
import { Outlet } from "react-router-dom";

export const Layout = () => {
  return (
    <div className="min-h-screen flex flex-col w-full overflow-x-hidden bg-white dark:bg-slate-950 text-gray-900 dark:text-gray-100">
      <Header />

      {/* Main content area grows to take available space */}
      <main className="flex-grow w-full">
        <Outlet />
      </main>

      <Footer />
      <CartDrawer />
      <AiClinicChatbot />
    </div>
  );
};

export default Layout;
