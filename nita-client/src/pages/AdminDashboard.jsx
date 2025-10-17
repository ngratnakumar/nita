import { useEffect, useMemo, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Row, Table } from 'react-bootstrap';
import NotificationCenter from '../components/NotificationCenter.jsx';
import ResourceRequestCard from '../components/ResourceRequestCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import apiClient from '../services/apiClient.js';

function AdminDashboard() {
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [{ data: adminData }, { data: notificationData }] = await Promise.all([
          apiClient.get('/admin/overview'),
          apiClient.get('/notifications?scope=admin'),
        ]);
        setOverview(adminData);
        setNotifications(notificationData.notifications);
      } catch (err) {
        setError('Unable to load administrator overview.');
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, []);

  const pendingOnboarding = overview?.pendingOnboarding ?? [];
  const pendingResources = overview?.pendingResources ?? [];
  const ldapConfig = overview?.ldap ?? null;
  const auditHighlights = overview?.auditHighlights ?? [];

  const resourceBuckets = useMemo(() => {
    return [
      {
        title: 'Machine requests',
        description: 'Assign lab workstations and attach validity windows.',
        items: pendingResources
          .filter((request) => request.type === 'machine')
          .map((request) => ({
            id: request.id,
            label: `${request.hostname || 'Unassigned'} • ${request.requester}`,
            subLabel: request.justification,
            status: request.status,
            statusVariant: mapStatus(request.status),
          })),
      },
      {
        title: 'VPN access',
        description: 'Validate remote access justifications and scopes.',
        items: pendingResources
          .filter((request) => request.type === 'vpn')
          .map((request) => ({
            id: request.id,
            label: `${request.requester} • ${request.networkSegment}`,
            subLabel: request.justification,
            status: request.status,
            statusVariant: mapStatus(request.status),
          })),
      },
      {
        title: 'Disk allocation',
        description: 'Provision storage pools and track expiry actions.',
        items: pendingResources
          .filter((request) => request.type === 'disk')
          .map((request) => ({
            id: request.id,
            label: `${request.pool} • ${request.size} GB`,
            subLabel: request.requester,
            status: request.status,
            statusVariant: mapStatus(request.status),
          })),
      },
    ];
  }, [pendingResources]);

  const handleMarkNotifications = async () => {
    try {
      await apiClient.post('/notifications/mark-read');
      setNotifications((current) => current.map((notif) => ({ ...notif, isRead: true })));
    } catch (err) {
      setError('Failed to update notifications.');
    }
  };

  return (
    <div className="d-grid gap-4">
      {error && <Alert variant="danger">{error}</Alert>}
      <Row className="gy-4">
        <Col xl={8} className="d-grid gap-4">
          <Card className="shadow-sm">
            <Card.Header className="bg-white d-flex justify-content-between align-items-center">
              <div>
                <h2 className="h5 mb-0">Pending onboarding</h2>
                <small className="text-secondary">Review submissions and assign usernames.</small>
              </div>
              <Badge bg="warning" text="dark">
                {pendingOnboarding.length} awaiting
              </Badge>
            </Card.Header>
            <Card.Body className="p-0">
              {pendingOnboarding.length === 0 ? (
                <div className="text-center text-secondary py-5">No pending onboarding requests.</div>
              ) : (
                <Table responsive className="mb-0">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Submitted</th>
                      <th>Authority</th>
                      <th>Status</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingOnboarding.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="fw-semibold">{item.fullName}</div>
                          <div className="small text-secondary">{item.email}</div>
                        </td>
                        <td>{item.submittedAt}</td>
                        <td>{item.authority}</td>
                        <td>
                          <Badge bg={mapStatus(item.status)}>{item.status}</Badge>
                        </td>
                        <td className="text-end">
                          <div className="d-inline-flex gap-2">
                            <Button size="sm" variant="outline-primary">
                              Review
                            </Button>
                            <Button size="sm" variant="outline-success">
                              Approve
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card.Body>
          </Card>
          <Row className="g-4">
            {resourceBuckets.map((bucket) => (
              <Col md={4} key={bucket.title}>
                <ResourceRequestCard
                  title={bucket.title}
                  description={bucket.description}
                  items={bucket.items}
                  actions={[{ label: 'Open queue', variant: 'outline-primary', onClick: () => {} }]}
                />
              </Col>
            ))}
          </Row>
        </Col>
        <Col xl={4} className="d-grid gap-4">
          <NotificationCenter notifications={notifications} onMarkAll={handleMarkNotifications} title="Admin notifications" />
          <Card className="shadow-sm">
            <Card.Header className="bg-white fw-semibold">LDAP configuration</Card.Header>
            <Card.Body className="d-grid gap-2">
              {ldapConfig ? (
                <>
                  <span className="small text-secondary">Server</span>
                  <span className="fw-semibold">{ldapConfig.host}:{ldapConfig.port}</span>
                  <span className="small text-secondary">Base DN</span>
                  <span>{ldapConfig.baseDn}</span>
                  <span className="small text-secondary">Bind DN</span>
                  <span>{ldapConfig.bindDn}</span>
                  <Button variant="outline-primary" size="sm" className="mt-2">
                    Manage LDAP settings
                  </Button>
                </>
              ) : (
                <p className="text-secondary mb-0">LDAP settings not configured. Configure to enable hybrid login.</p>
              )}
            </Card.Body>
          </Card>
          <Card className="shadow-sm">
            <Card.Header className="bg-white fw-semibold">Audit spotlight</Card.Header>
            <Card.Body className="d-grid gap-3">
              {auditHighlights.length === 0 ? (
                <p className="text-secondary mb-0">No unusual activity detected.</p>
              ) : (
                auditHighlights.map((entry) => (
                  <div key={entry.id} className="border rounded p-3">
                    <div className="d-flex justify-content-between">
                      <span className="fw-semibold">{entry.title}</span>
                      <small className="text-secondary">{entry.timestamp}</small>
                    </div>
                    <p className="small text-secondary mb-0">{entry.details}</p>
                  </div>
                ))
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
      {!isLoading && overview && (
        <Card className="shadow-sm">
          <Card.Body className="d-flex flex-wrap align-items-center justify-content-between gap-3">
            <div>
              <h3 className="h6 text-uppercase text-secondary mb-1">API tokens</h3>
              <p className="mb-0 text-secondary small">Generate time-bound tokens for automation and integrations.</p>
            </div>
            <Button variant="primary">Issue new token</Button>
          </Card.Body>
        </Card>
      )}
    </div>
  );
}

function mapStatus(status) {
  if (!status) return 'secondary';
  const normalized = status.toLowerCase();
  if (['pending', 'awaiting', 'review'].some((term) => normalized.includes(term))) return 'warning';
  if (['approved', 'complete', 'active'].includes(normalized)) return 'success';
  if (['rejected', 'revoked', 'escalated'].includes(normalized)) return 'danger';
  return 'secondary';
}

export default AdminDashboard;
