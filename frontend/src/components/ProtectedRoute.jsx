
import { Navigate, Outlet, useLocation } from "react-router-dom";

function ProtectedRoute() {
  const location = useLocation();

  const token = localStorage.getItem("token");

  if (!token) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          message: "Please login to access this page.",
          from: location,
        }}
      />
    );
  }

  return <Outlet />;
}

export default ProtectedRoute;
