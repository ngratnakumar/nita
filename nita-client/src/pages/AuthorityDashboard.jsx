import { useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Row, Table } from 'react-bootstrap';
import NotificationCenter from '../components/NotificationCenter.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import apiClient from '../services/apiClient.js';

function AuthorityDashboard() {
  const { user } = useAuth();
  const [queue, setQueue] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadData = async () => {
      try {
        const [{ data: approvals }, { data: notificationData }] = await Promise.all([
          apiClient.get('/authority/queue'),
          apiClient.get('/notifications?scope=authority'),
        ]);
        setQueue(approvals.queue || []);
        setNotifications(notificationData.notifications);
      } catch (err) {
        setError('Unable to load approval queue right now.');
      }
    };
    loadData();
  }, []);

  const handleDecision = async (requestId, decision) => {
    try {
      await apiClient.post('/authority/decision', { requestId, decision });
      setQueue((current) => current.filter((item) => item.id !== requestId));
    } catch (err) {
      setError('Failed to submit decision.');
    }
  };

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
        <Col xl={8}>
          <Card className="shadow-sm">
            <Card.Header className="bg-white d-flex justify-content-between align-items-center">
              <div>
                <h2 className="h5 mb-0">Approval queue</h2>
                <small className="text-secondary">Requests mapped to your authority scope.</small>
              </div>
              <Badge bg="warning" text="dark">
                {queue.length} pending
              </Badge>
            </Card.Header>
            <Card.Body className="p-0">
              {queue.length === 0 ? (
                <div className="text-center text-secondary py-5">No pending approvals. Enjoy the quiet time.</div>
              ) : (
                <Table responsive hover className="mb-0">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Resource</th>
                      <th>Requested on</th>
                      <th>Recommendation</th>
                      <th className="text-end">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {queue.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="fw-semibold">{item.requester}</div>
                          <div className="small text-secondary">{item.email}</div>
                        </td>
                        <td>
                          <div className="fw-semibold text-capitalize">{item.type}</div>
                          <div className="small text-secondary">{item.details}</div>
                        </td>
                        <td>{item.submittedAt}</td>
                        <td>{item.recommendation || '—'}</td>
                        <td className="text-end">
                          <div className="d-inline-flex gap-2">
                            <Button size="sm" variant="outline-success" onClick={() => handleDecision(item.id, 'approve')}>
                              Approve
                            </Button>
                            <Button size="sm" variant="outline-danger" onClick={() => handleDecision(item.id, 'reject')}>
                              Reject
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
        </Col>
        <Col xl={4} className="d-grid gap-4">
          <NotificationCenter notifications={notifications} onMarkAll={handleMarkNotifications} title="Authority notifications" />
          <Card className="shadow-sm">
            <Card.Header className="bg-white fw-semibold">Your scope</Card.Header>
            <Card.Body>
              <p className="text-secondary small mb-2">Authority: {user?.displayName}</p>
              <ul className="small text-secondary mb-0">
                <li>Linked departments: {user?.assignedDepartments?.join(', ') || 'N/A'}</li>
                <li>Resource categories: {user?.resourceScopes?.join(', ') || 'All'}</li>
                <li>Escalation contact: {user?.escalationContact || 'it-admin@ncra.tifr.res.in'}</li>
              </ul>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </div>
  );
}

export default AuthorityDashboard;
