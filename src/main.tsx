import { QueryClient } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";
import { AppWrapper } from "./AppWrapper";
import "./index.css";
import { ErrorPage } from "./pages/error/ErrorPage";
import { ExamplePage1 } from "./pages/example-page-1/Example-page-1";
import GamePage from "./pages/game/GamePage";
import Home from "./pages/home/Home";
import LobbyPage from "./pages/lobby/LobbyPage";
import { NotFoundPage } from "./pages/error/NotFoundPage";
import ResultsPage from "./pages/results/ResultsPage";

const queryClient = new QueryClient();

const router = createBrowserRouter([
  {
    path: "/",
    element: <AppWrapper queryClient={queryClient} />,
    errorElement: <ErrorPage />,
    hydrateFallbackElement: <div>Loading...</div>,
    children: [
      {
        index: true,
        element: <Home />,
      },
      {
        path: "/lobby/:joinCode",
        element: <LobbyPage />,
        errorElement: <ErrorPage />,
      },
      {
        path: "/lobby/:joinCode/game",
        element: <GamePage />,
        errorElement: <ErrorPage />,
      },
      {
        path: "/lobby/:joinCode/results",
        element: <ResultsPage />,
        errorElement: <ErrorPage />,
      },
      {
        path: "/example-page-1",
        element: <ExamplePage1 />,
        errorElement: <ErrorPage />,
      },
      {
        path: "*",
        element: <NotFoundPage />,
      },
    ],
  },
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
