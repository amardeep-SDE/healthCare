// src/App.jsx
import React, { lazy, Suspense, useEffect } from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import Layout from "./layout/Layout";
import ProtectedRoute from "./routes/ProtectedRoute";
import ScrollToTopButton from "./components/ScrollToTopButton";
import WhatsAppButton from "./components/WhatsAppButton";
import PwaInstallPrompt from "./components/PwaInstallPrompt";
import { useAuthStore } from "./store/useAuthStore";
import {
  installSessionFetchInterceptor,
  subscribeCrossTabSession,
  verifyActiveSession,
} from "./utils/sessionSync";
import { Toaster } from "react-hot-toast";

// Code splitting with React.lazy
const Landing = lazy(() => import("./views/Landing"));
const AppointmentBooking = lazy(() => import("./views/appointment/AppointmentBooking"));
const PatientDashboard = lazy(() => import("./views/patient/PatientDashboard"));
const MyAppointments = lazy(() => import("./views/patient/MyAppointments"));
const DoctorDashboard = lazy(() => import("./views/doctor/DoctorDashboard"));
const DoctorPatientsDirectory = lazy(() => import("./views/doctor/DoctorPatientsDirectory"));
const DoctorOrdersManagement = lazy(() => import("./views/doctor/DoctorOrdersManagement"));
const MedicineStore = lazy(() => import("./views/medicine/MedicineStore"));
const OrderTracking = lazy(() => import("./views/medicine/OrderTracking"));
const PatientProfile = lazy(() => import("./views/patient/PatientProfile"));
const ConsultationRoom = lazy(() => import("./views/consultation/ConsultationRoom"));
const Login = lazy(() => import("./views/auth/Login"));
const Register = lazy(() => import("./views/auth/Register"));
const ForgotPassword = lazy(() => import("./views/auth/ForgotPassword"));
const NotFound = lazy(() => import("./views/NotFound"));

// Fast medical loader fallback
const PageLoader = () => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
    <div className="animate-spin rounded-full h-10 w-10 border-4 border-indigo-200 border-t-indigo-600" />
    <span className="text-xs font-semibold text-gray-500">Loading Clinic Portal...</span>
  </div>
);

const withSuspense = (Component, requiredRole = undefined) => {
  const page = (
    <Suspense fallback={<PageLoader />}>
      <Component />
    </Suspense>
  );

  if (requiredRole === undefined) {
    return page;
  }

  return <ProtectedRoute requiredRole={requiredRole}>{page}</ProtectedRoute>;
};

const appRouter = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    children: [
      {
        path: "/",
        element: withSuspense(Landing),
      },
      {
        path: "/appointment",
        element: withSuspense(AppointmentBooking),
      },
      {
        path: "/patient/dashboard",
        element: withSuspense(PatientDashboard, "patient"),
      },
      {
        path: "/my-appointments",
        element: withSuspense(MyAppointments, "patient"),
      },
      {
        path: "/consultation/:id",
        element: withSuspense(ConsultationRoom, null),
      },
      {
        path: "/doctor/dashboard",
        element: withSuspense(DoctorDashboard, "doctor"),
      },
      {
        path: "/doctor/patients",
        element: withSuspense(DoctorPatientsDirectory, "doctor"),
      },
      {
        path: "/doctor/orders",
        element: withSuspense(DoctorOrdersManagement, "doctor"),
      },
      {
        path: "/medicines",
        element: withSuspense(MedicineStore),
      },
      {
        path: "/orders",
        element: withSuspense(OrderTracking, "patient"),
      },
      {
        path: "/patient/profile",
        element: withSuspense(PatientProfile, "patient"),
      },
      {
        path: "/profile",
        element: withSuspense(PatientProfile, "patient"),
      },
      {
        path: "/login",
        element: withSuspense(Login),
      },
      {
        path: "/register",
        element: withSuspense(Register),
      },
      {
        path: "/forgot-password",
        element: withSuspense(ForgotPassword),
      },
      {
        path: "*",
        element: withSuspense(NotFound),
      },
    ],
  },
]);

installSessionFetchInterceptor(() => {
  appRouter.navigate("/login", { replace: true });
});

const App = () => {
  const token = useAuthStore((s) => s.token);

  useEffect(() => {
    const goToLogin = () => {
      appRouter.navigate("/login", { replace: true });
    };

    const unsubscribeStorage = subscribeCrossTabSession(goToLogin);

    if (!token) {
      return () => unsubscribeStorage();
    }

    const handleFocusOrVisible = () => {
      if (document.visibilityState !== "hidden") {
        verifyActiveSession();
      }
    };

    verifyActiveSession();
    window.addEventListener("focus", handleFocusOrVisible);
    document.addEventListener("visibilitychange", handleFocusOrVisible);
    const intervalId = window.setInterval(verifyActiveSession, 25000);

    return () => {
      unsubscribeStorage();
      window.removeEventListener("focus", handleFocusOrVisible);
      document.removeEventListener("visibilitychange", handleFocusOrVisible);
      window.clearInterval(intervalId);
    };
  }, [token]);

  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            borderRadius: "16px",
            background: "#1e1b4b",
            color: "#fff",
            fontSize: "13px",
            fontWeight: "600",
          },
        }}
      />
      <RouterProvider router={appRouter} />
      <PwaInstallPrompt />
      <ScrollToTopButton />
      <WhatsAppButton />
    </>
  );
};

export default App;
