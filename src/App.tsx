import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Layout from "@/components/Layout";
import Home from "@/pages/Home";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import SkillMarket from "@/pages/SkillMarket";
import SkillDetail from "@/pages/SkillDetail";
import PublishSkill from "@/pages/PublishSkill";
import TaskHall from "@/pages/TaskHall";
import TaskDetail from "@/pages/TaskDetail";
import PublishTask from "@/pages/PublishTask";
import OrderCenter from "@/pages/OrderCenter";
import OrderDetail from "@/pages/OrderDetail";
import SmartMatch from "@/pages/SmartMatch";
import Profile from "@/pages/Profile";
import EditProfile from "@/pages/EditProfile";
import Wallet from "@/pages/Wallet";
import { useAuthStore } from "@/stores/authStore";

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" />;
}

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/skills" element={<SkillMarket />} />
          <Route path="/skills/new" element={<PrivateRoute><PublishSkill /></PrivateRoute>} />
          <Route path="/skills/:id" element={<SkillDetail />} />
          <Route path="/tasks" element={<TaskHall />} />
          <Route path="/tasks/new" element={<PrivateRoute><PublishTask /></PrivateRoute>} />
          <Route path="/tasks/:id" element={<TaskDetail />} />
          <Route path="/orders" element={<PrivateRoute><OrderCenter /></PrivateRoute>} />
          <Route path="/orders/:id" element={<PrivateRoute><OrderDetail /></PrivateRoute>} />
          <Route path="/match" element={<PrivateRoute><SmartMatch /></PrivateRoute>} />
          <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
          <Route path="/profile/edit" element={<PrivateRoute><EditProfile /></PrivateRoute>} />
          <Route path="/users/:userId" element={<Profile />} />
          <Route path="/wallet" element={<PrivateRoute><Wallet /></PrivateRoute>} />
        </Route>
      </Routes>
    </Router>
  );
}
