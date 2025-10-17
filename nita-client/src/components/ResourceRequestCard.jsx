import { Button, Card, ListGroup, OverlayTrigger, Tooltip } from 'react-bootstrap';

function ResourceRequestCard({ title, description, actions = [], items = [] }) {
  return (
    <Card className="shadow-sm h-100">
      <Card.Body className="d-grid gap-3">
        <div>
          <Card.Title className="h5 mb-1">{title}</Card.Title>
          <Card.Text className="text-secondary">{description}</Card.Text>
        </div>
        <div className="flex-grow-1">
          {items.length === 0 ? (
            <p className="text-secondary mb-0">No records yet.</p>
          ) : (
            <ListGroup variant="flush" className="border rounded small">
              {items.map((item) => (
                <ListGroup.Item key={item.id} className="d-flex justify-content-between align-items-center">
                  <div>
                    <div className="fw-semibold">{item.label}</div>
                    <div className="text-secondary">{item.subLabel}</div>
                  </div>
                  <span className={`badge text-bg-${item.statusVariant || 'secondary'}`}>{item.status}</span>
                </ListGroup.Item>
              ))}
            </ListGroup>
          )}
        </div>
        {actions.length > 0 && (
          <div className="d-flex flex-wrap gap-2">
            {actions.map((action) => {
              const button = (
                <Button key={action.label} variant={action.variant || 'primary'} onClick={action.onClick}>
                  {action.label}
                </Button>
              );
              if (!action.tooltip) {
                return button;
              }
              return (
                <OverlayTrigger key={action.label} placement="top" overlay={<Tooltip>{action.tooltip}</Tooltip>}>
                  {button}
                </OverlayTrigger>
              );
            })}
          </div>
        )}
      </Card.Body>
    </Card>
  );
}

export default ResourceRequestCard;
