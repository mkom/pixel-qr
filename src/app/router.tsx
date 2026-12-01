import {createBrowserRouter, Navigate} from "react-router-dom";
import HomePage from "../pages/home/HomePage";
import {RouteErrorPage} from "./RouteErrorPage";

export const router = createBrowserRouter([
  {
    errorElement: <RouteErrorPage />,
    children: [
      {
        path: "/",
        element: <HomePage />
      },
      {
        path: "/create",
        lazy: async () => {
          const module = await import("../pages/create/CreateRoute");
          return { Component: module.default };
        }
      },
      {
        path: "/lab",
        lazy: async () => {
          const module = await import("../pages/lab/LabPage");
          return { Component: module.LabPage };
        }
      },
      { path: '*', element: <Navigate to="/" replace /> }
    ]
  }
])