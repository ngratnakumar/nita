import { useEffect, useState } from 'react';
import { Alert, Button, Col, Row } from 'react-bootstrap';
import NotificationCenter from '../components/NotificationCenter.jsx';
import ResourceRequestCard from '../components/ResourceRequestCard.jsx';
import StatusProgress from '../components/StatusProgress.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import apiClient from '../services/apiClient.js';

function UserDashboard() {
  const { user, onboardingStatus } = useAuth();
  const [overview, setOverview] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadData = async () => {
      try {
        const [{ data: resourceData }, { data: notificationData }] = await Promise.all([
          apiClient.get('/user/resources/overview'),
          apiClient.get('/notifications?scope=self'),
        ]);
        setOverview(resourceData);
        setNotifications(notificationData.notifications);
      } catch (err) {
        setError('Unable to load dashboard data right now.');
      }
    };
    loadData();
  }, []);

  const steps = buildPostApprovalProgress(overview?.resourceProgress || {});

  const handleMarkNotifications = async () => {
    try {
      await apiClient.post('/notifications/mark-read');
      setNotifications((current) => current.map((notif) => ({ ...notif, isRead: true })));
    } catch (err) {
      setError('Failed to update notifications.');
    }
  };

  return (
    <Row className="gy-4">
      <Col lg={8} className="d-grid gap-4">
        {error && <Alert variant="danger">{error}</Alert>}
        <div className="d-grid gap-4">
          <ResourceRequestCard
            title="Machine access"
            description="Request or view assigned observatory machines and workstations."
            actions={[{ label: 'Request machine', onClick: () => {} }]}
            items={(overview?.machines || []).map((machine) => ({
              id: machine.id,
              label: machine.hostname,
              subLabel: machine.validUntil ? `Valid until ${machine.validUntil}` : 'Pending assignment',
              status: machine.status,
              statusVariant: statusVariant(machine.status),
            }))}
          />
          <ResourceRequestCard
            title="VPN accounts"
            description="Secure remote access to the internal network with justification tracking."
            actions={[{ label: 'Request VPN', onClick: () => {} }]}
            items={(overview?.vpn || []).map((item) => ({
              id: item.id,
              label: item.hostname,
              subLabel: item.justification,
              status: item.status,
              statusVariant: statusVariant(item.status),
            }))}
          />
          <ResourceRequestCard
            title="Disk quotas"
            description="Manage storage allocations, returns, and data retention approvals."
            actions={[{ label: 'Request disk', onClick: () => {} }]}
            items={(overview?.disk || []).map((item) => ({
              id: item.id,
              label: item.pool,
              subLabel: `${item.size} GB allocated` + (item.validUntil ? ` • valid until ${item.validUntil}` : ''),
              status: item.status,
              statusVariant: statusVariant(item.status),
            }))}
          />
        </div>
      </Col>
      <Col lg={4} className="d-grid gap-4">
        <StatusProgress steps={steps} />
        <NotificationCenter notifications={notifications} onMarkAll={handleMarkNotifications} />
        <div className="card shadow-sm">
          <div className="card-body">
            <h3 className="h6 text-uppercase text-secondary">Profile snapshot</h3>
            <ul className="list-unstyled small mb-0">
              <li>Name: {user?.displayName}</li>
              <li>Email: {user?.email}</li>
              <li>Role: {user?.role}</li>
              <li>Status: {onboardingStatus}</li>
            </ul>
            <Button variant="link" className="px-0 mt-3">
              View detailed history
            </Button>
          </div>
        </div>
      </Col>
    </Row>
  );
}

function buildPostApprovalProgress(progress) {
  const statuses = [progress.account, progress.resources, progress.tokens];
  return [
    { label: 'Account active', caption: 'LDAP authentication enabled' },
    { label: 'Resources provisioned', caption: 'Machines, VPN, storage ready' },
    { label: 'Access tokens issued', caption: 'API tokens issued' },
  ].map((step, index) => ({
    ...step,
    status: mapStepStatus(statuses[index], index),
  }));
}

function statusVariant(status) {
  if (!status) return 'secondary';
  const normalized = status.toLowerCase();
  if (['approved', 'active', 'complete'].includes(normalized)) return 'success';
  if (['pending', 'awaiting', 'review'].some((value) => normalized.includes(value))) return 'warning';
  if (['rejected', 'revoked', 'expired'].includes(normalized)) return 'danger';
  return 'secondary';
}

function mapStepStatus(value, index) {
  if (!value) {
    return index === 0 ? 'complete' : index === 1 ? 'current' : 'pending';
  }
  const normalized = value.toLowerCase();
  if (['complete', 'approved', 'active', 'issued'].includes(normalized)) {
    return 'complete';
  }
  if (['in_progress', 'current', 'provisioning'].some((term) => normalized.includes(term))) {
    return 'current';
  }
  if (['pending', 'awaiting', 'requested'].some((term) => normalized.includes(term))) {
    return 'pending';
  }
  if (['blocked', 'revoked', 'rejected', 'expired'].includes(normalized)) {
    return 'pending';
  }
  return index === 0 ? 'complete' : index === 1 ? 'current' : 'pending';
}

export default UserDashboard;
