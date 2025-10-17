import { useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Form, ListGroup } from 'react-bootstrap';
import apiClient from '../services/apiClient.js';

function NotificationsPage() {
  const [filter, setFilter] = useState('all');
  const [notifications, setNotifications] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadNotifications = async () => {
      try {
        const { data } = await apiClient.get('/notifications', { params: { filter } });
        setNotifications(data.notifications || []);
      } catch (err) {
        setError('Unable to load notifications.');
      }
    };
    loadNotifications();
  }, [filter]);

  const handleMarkAll = async () => {
    try {
      await apiClient.post('/notifications/mark-read', { scope: filter });
      setNotifications((current) => current.map((notif) => ({ ...notif, isRead: true })));
    } catch (err) {
      setError('Failed to update notifications.');
    }
  };

  const unread = notifications.filter((notif) => !notif.isRead).length;

  return (
    <Card className="shadow-sm">
      <Card.Header className="bg-white d-flex justify-content-between align-items-center">
        <div className="d-flex align-items-center gap-2">
          <h2 className="h5 mb-0">Notifications</h2>
          {unread > 0 && <Badge bg="danger">{unread}</Badge>}
        </div>
        <div className="d-flex gap-2">
          <Form.Select value={filter} onChange={(event) => setFilter(event.target.value)} size="sm">
            <option value="all">All</option>
            <option value="unread">Unread</option>
            <option value="system">System</option>
            <option value="workflow">Workflow</option>
          </Form.Select>
          <Button variant="outline-secondary" size="sm" onClick={handleMarkAll}>
            Mark all as read
          </Button>
        </div>
      </Card.Header>
      <Card.Body className="p-0">
        {error && <Alert variant="danger" className="m-3">{error}</Alert>}
        {notifications.length === 0 ? (
          <div className="text-center text-secondary py-5">No notifications yet.</div>
        ) : (
          <ListGroup variant="flush">
            {notifications.map((notif) => (
              <ListGroup.Item key={notif.id} className={notif.isRead ? 'bg-white' : 'bg-body-tertiary'}>
                <div className="d-flex justify-content-between align-items-start gap-3">
                  <div>
                    <div className="fw-semibold">{notif.title}</div>
                    <div className="small text-secondary">{notif.message}</div>
                  </div>
                  <div className="text-end">
                    <Badge bg="light" text="dark" className="text-uppercase small">{notif.type}</Badge>
                    <div className="small text-secondary">{notif.timestamp}</div>
                  </div>
                </div>
              </ListGroup.Item>
            ))}
          </ListGroup>
        )}
      </Card.Body>
    </Card>
  );
}

export default NotificationsPage;
