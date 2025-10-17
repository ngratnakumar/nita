import { Badge, Button, Card, ListGroup } from 'react-bootstrap';

function NotificationCenter({ notifications = [], onMarkAll, title = 'Notifications' }) {
  const unread = notifications.filter((notif) => !notif.isRead).length;
  return (
    <Card className="shadow-sm">
      <Card.Header className="bg-white d-flex justify-content-between align-items-center">
        <div className="d-flex align-items-center gap-2">
          <span className="fw-semibold">{title}</span>
          {unread > 0 && <Badge bg="danger">{unread}</Badge>}
        </div>
        {notifications.length > 0 && (
          <Button variant="link" className="px-0" onClick={onMarkAll}>
            Mark all as read
          </Button>
        )}
      </Card.Header>
      <Card.Body className="p-0">
        {notifications.length === 0 ? (
          <div className="text-center text-secondary py-5">You are all caught up.</div>
        ) : (
          <ListGroup variant="flush">
            {notifications.map((notif) => (
              <ListGroup.Item key={notif.id} className="d-flex flex-column gap-1">
                <div className="d-flex justify-content-between">
                  <span className="fw-semibold">{notif.title}</span>
                  <small className="text-secondary">{notif.timestamp}</small>
                </div>
                <span className="text-secondary small">{notif.message}</span>
              </ListGroup.Item>
            ))}
          </ListGroup>
        )}
      </Card.Body>
    </Card>
  );
}

export default NotificationCenter;
