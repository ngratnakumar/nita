import { useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Form, Modal, Row, Tab, Tabs, Table } from 'react-bootstrap';
import apiClient from '../services/apiClient.js';

function ResourceRequestsPage() {
  const [activeTab, setActiveTab] = useState('machines');
  const [resources, setResources] = useState({ machines: [], vpn: [], disk: [] });
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [formState, setFormState] = useState({ type: 'machines', hostname: '', justification: '', machines: [], size: 50, validity: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const loadResources = async () => {
      try {
        const { data } = await apiClient.get('/resource/requests');
        setResources({
          machines: data.machines || [],
          vpn: data.vpn || [],
          disk: data.disk || [],
        });
      } catch (err) {
        setError('Unable to load resource requests.');
      }
    };
    loadResources();
  }, []);

  const handleOpenModal = (type) => {
    setFormState({ type, hostname: '', justification: '', machines: [], size: 50, validity: '' });
    setShowModal(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    setError('');
    try {
      await apiClient.post('/resource/request', formState);
      setShowModal(false);
      const { data } = await apiClient.get('/resource/requests');
      setResources({
        machines: data.machines || [],
        vpn: data.vpn || [],
        disk: data.disk || [],
      });
    } catch (err) {
      const message = err.response?.data?.message || 'Unable to submit request.';
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="d-grid gap-4">
      {error && <Alert variant="danger">{error}</Alert>}
      <Card className="shadow-sm">
        <Card.Header className="bg-white d-flex justify-content-between align-items-center">
          <div>
            <h2 className="h5 mb-0">Resource requests</h2>
            <small className="text-secondary">Track VPN, machine, and disk requests with approval stages.</small>
          </div>
          <div className="d-flex gap-2">
            <Button variant="outline-primary" onClick={() => handleOpenModal(activeTab)}>
              New request
            </Button>
          </div>
        </Card.Header>
        <Card.Body>
          <Tabs activeKey={activeTab} onSelect={(key) => setActiveTab(key || 'machines')} className="mb-3">
            <Tab eventKey="machines" title="Machines">
              <ResourceTable data={resources.machines} type="machine" />
            </Tab>
            <Tab eventKey="vpn" title="VPN">
              <ResourceTable data={resources.vpn} type="vpn" />
            </Tab>
            <Tab eventKey="disk" title="Disk">
              <ResourceTable data={resources.disk} type="disk" />
            </Tab>
          </Tabs>
        </Card.Body>
      </Card>
      <Modal show={showModal} onHide={() => setShowModal(false)} size="lg" centered>
        <Form onSubmit={handleSubmit}>
          <Modal.Header closeButton>
            <Modal.Title>Request {formState.type}</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Row className="g-3">
              <Col md={6}>
                <Form.Group>
                  <Form.Label>Justification</Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={4}
                    value={formState.justification}
                    onChange={(event) => setFormState((current) => ({ ...current, justification: event.target.value }))}
                    required
                  />
                </Form.Group>
              </Col>
              <Col md={6}>
                {formState.type === 'machines' && (
                  <Form.Group className="mb-3">
                    <Form.Label>Preferred hostname</Form.Label>
                    <Form.Control
                      value={formState.hostname}
                      onChange={(event) => setFormState((current) => ({ ...current, hostname: event.target.value }))}
                      placeholder="Optional"
                    />
                  </Form.Group>
                )}
                {formState.type === 'vpn' && (
                  <Form.Group className="mb-3">
                    <Form.Label>Machines requiring VPN access</Form.Label>
                    <Form.Control
                      as="textarea"
                      rows={3}
                      value={formState.machines.join('\n')}
                      placeholder="Hostname per line"
                      onChange={(event) =>
                        setFormState((current) => ({
                          ...current,
                          machines: event.target.value.split('\n').filter(Boolean),
                        }))
                      }
                    />
                  </Form.Group>
                )}
                {formState.type === 'disk' && (
                  <>
                    <Form.Group className="mb-3">
                      <Form.Label>Requested size (GB)</Form.Label>
                      <Form.Control
                        type="number"
                        min={10}
                        step={10}
                        value={formState.size}
                        onChange={(event) => setFormState((current) => ({ ...current, size: Number(event.target.value) }))}
                        required
                      />
                    </Form.Group>
                    <Form.Group>
                      <Form.Label>Retention / validity</Form.Label>
                      <Form.Control
                        type="date"
                        value={formState.validity}
                        onChange={(event) => setFormState((current) => ({ ...current, validity: event.target.value }))}
                      />
                    </Form.Group>
                  </>
                )}
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={isSubmitting}>
              {isSubmitting ? 'Submitting…' : 'Submit request'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
}

function ResourceTable({ data, type }) {
  if (!data || data.length === 0) {
    return <p className="text-secondary mb-0">No {type} requests yet.</p>;
  }
  return (
    <Table responsive hover>
      <thead>
        <tr>
          <th>Identifier</th>
          <th>Justification</th>
          <th>Status</th>
          <th>Updated</th>
          <th>Authority</th>
        </tr>
      </thead>
      <tbody>
        {data.map((item) => (
          <tr key={item.id}>
            <td>{item.identifier}</td>
            <td>{item.justification}</td>
            <td>
              <Badge bg={statusVariant(item.status)}>{item.status}</Badge>
            </td>
            <td>{item.updatedAt}</td>
            <td>{item.authority}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

function statusVariant(status) {
  if (!status) return 'secondary';
  const normalized = status.toLowerCase();
  if (['pending', 'awaiting', 'review'].some((value) => normalized.includes(value))) return 'warning';
  if (['approved', 'active', 'completed'].includes(normalized)) return 'success';
  if (['rejected', 'revoked', 'expired'].includes(normalized)) return 'danger';
  return 'secondary';
}

export default ResourceRequestsPage;
