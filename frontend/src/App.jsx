
import { createBrowserRouter, RouterProvider } from "react-router-dom";

import MainLayout from "@/components/MainLayout";
import Signup from "@/components/Signup";
import Login from "@/components/Login";
import Home from "@/components/Home";
import Profile from "@/components/Profile";
import EditProfile from "@/components/EditProfile";
import Explore from "@/components/Explore";
import ChatPage from "@/components/ChatPage";
import Settings from "@/components/Settings";
import Create from "@/components/Create";
import ProtectedRoutes from "@/components/ProtectedRoutes";

import { Toaster } from "@/components/ui/sonner";

const browserRouter = createBrowserRouter([
  {
    path: "/",
    element: (
      <ProtectedRoutes>
        <MainLayout />
      </ProtectedRoutes>
    ),
    children: [
      {
        index: true,
        element: <Home />,
      },
      {
        path: "profile/:id",
        element: <Profile />,
      },
      {
        path: "account/edit",
        element: <EditProfile />,
      },
      {
        path: "explore",
        element: <Explore />,
      },
      {
        path: "chat",
        element: <ChatPage />,
      },
      {
        path: "settings",
        element: <Settings />,
      },
      {
        path: "create",
        element: <Create />,
      },
      {
        path: "create/post",
        element: <Create />,
      },
    ],
  },
  {
    path: "/signup",
    element: <Signup />,
  },
  {
    path: "/login",
    element: <Login />,
  },
]);

function App() {
  return (
    <>
      <RouterProvider router={browserRouter} />
      <Toaster position="top-right" richColors />
    </>
  );
}

export default App;
