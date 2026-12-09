import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../components/ui/StatusBadge';
import './Pages.css';

export function UnauthorizedPage() {
  return (
    <section className="panel empty-stage" aria-labelledby="unauthorized-heading">
      <div className="empty-stage__icon" aria-hidden="true">
        <ShieldAlert size={22} color="#991b1b" />
      </div>
      <StatusBadge variant="danger">403 · Access Restricted</StatusBadge>
      <h2 id="unauthorized-heading" className="empty-stage__title">
        You do not have permission to view this page
      </h2>
      <p className="empty-stage__desc">
        Your current account role does not permit access to this administrative or operational
        section. Return to your authorized service desk workspace.
      </p>
      <Link to="/incidents" className="btn btn-primary">
        Return to Incidents
      </Link>
    </section>
  );
}
