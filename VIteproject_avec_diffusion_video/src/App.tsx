import { Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Home from "./pages/Home";
import Wallet from "./pages/Wallet";
import Tickets from "./pages/Tickets";
import DrawDetails from "./pages/DrawDetails";
import LiveDrawPage from "./pages/LiveDrawPage";
import Results from "./pages/Results";
import ProtectedRoute from "./components/ProtectedRoute";

export default function App() {
  return (
    <div className="min-h-dvh bg-white">
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/home" element={
          <ProtectedRoute>
            <Home />
          </ProtectedRoute>
        } />
        <Route path="/wallet" element={
          <ProtectedRoute>
            <Wallet />
          </ProtectedRoute>
        } />
        <Route path="/tickets" element={
          <ProtectedRoute>
            <Tickets />
          </ProtectedRoute>
        } />
        <Route path="/draw/:id" element={
          <ProtectedRoute>
            <DrawDetails />
          </ProtectedRoute>
        } />
        {/* Route avec paramètre drawId */}
        <Route path="/live-draw/:drawId" element={
          <ProtectedRoute>
            <LiveDrawPage />
          </ProtectedRoute>
        } />
        {/* Route de redirection pour l'ancienne URL */}
        <Route path="/live-draw" element={
          <ProtectedRoute>
            <LiveDrawPage />
          </ProtectedRoute>
        } />
        <Route path="/results" element={
          <ProtectedRoute>
            <Results />
          </ProtectedRoute>
        } />

      </Routes>
    </div>
  );
}