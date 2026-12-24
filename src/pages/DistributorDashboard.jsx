import { useAuth } from "../context/AuthContext";
import { isTrueDistributor } from "../utils/orderRules";
import DistributorHome from "../components/dash/DistributorHome";
import SalesRepHome from "../components/dash/SalesRepHome";

// Sales reps and distributors share one kind of account on the server, but do
// very different jobs, so each gets its own dashboard.
export default function DistributorDashboard() {
  const { user } = useAuth();
  return isTrueDistributor(user) ? <DistributorHome user={user} /> : <SalesRepHome user={user} />;
}
