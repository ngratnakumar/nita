import { useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Form, Row, Table } from 'react-bootstrap';
import apiClient from '../services/apiClient.js';

function AuditLogsPage() {
  const [filters, setFilters] = useState({ actor: '', resource: '', dateRange: '7d' });
  const [logs, setLogs] = useState([]);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadLogs = async () => {
    setIsLoading(true);
    setError('');
    try {
      const { data } = await apiClient.get('/audit/logs', { params: filters });
      setLogs(data.logs || []);
    } catch (err) {
      setError('Unable to load audit logs.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (field) => (event) => {
    setFilters((current) => ({ ...current, [field]: event.target.value }));
  };

  const severityVariant = (severity) => {
    if (!severity) return 'secondary';
    const normalized = severity.toLowerCase();
    if (normalized === 'high') return 'danger';
    if (normalized === 'medium') return 'warning';
    if (normalized === 'low') return 'success';
    return 'secondary';
  };

  return (
    <div className="d-grid gap-4">
      <Card className="shadow-sm">
        <Card.Header className="bg-white d-flex justify-content-between align-items-center">
          <div>
            <h2 className="h5 mb-0">Audit logs</h2>
            <small className="text-secondary">Immutable trail of every onboarding and resource action.</small>
          </div>
          <Button variant="outline-secondary" size="sm" onClick={loadLogs} disabled={isLoading}>
            Refresh
          </Button>
        </Card.Header>
        <Card.Body>
          <Row className="g-3 align-items-end">
            <Col md={4}>
              <Form.Group>
                <Form.Label>Actor</Form.Label>
                <Form.Control value={filters.actor} onChange={handleChange('actor')} placeholder="Search email or username" />
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group>
                <Form.Label>Resource</Form.Label>
                <Form.Control value={filters.resource} onChange={handleChange('resource')} placeholder="vpn, machine, disk" />
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group>
                <Form.Label>Date range</Form.Label>
                <Form.Select value={filters.dateRange} onChange={handleChange('dateRange')}>
                  <option value="24h">Last 24 hours</option>
                  <option value="7d">Last 7 days</option>
                  <option value="30d">Last 30 days</option>
                  <option value="custom">Custom (via API)</option>
                </Form.Select>
              </Form.Group>
            </Col>
          </Row>
          <div className="d-flex justify-content-end gap-2 mt-3">
            <Button variant="outline-secondary" onClick={() => setFilters({ actor: '', resource: '', dateRange: '7d' })}>
              Reset
            </Button>
            <Button variant="primary" onClick={loadLogs} disabled={isLoading}>
              Apply filters
            </Button>
          </div>
        </Card.Body>
      </Card>
      {error && <Alert variant="danger">{error}</Alert>}
      <Card className="shadow-sm">
        <Table responsive hover className="mb-0">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Actor</th>
              <th>Action</th>
              <th>Resource</th>
              <th>Details</th>
              <th>Severity</th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center text-secondary py-5">
                  {isLoading ? 'Loading logs…' : 'No audit events for this window.'}
                </td>
              </tr>
            ) : (
              logs.map((entry) => (
                <tr key={entry.id}>
                  <td>{entry.timestamp}</td>
                  <td>{entry.actor}</td>
                  <td>{entry.action}</td>
                  <td>{entry.resource}</td>
                  <td>{entry.details}</td>
                  <td>
                    <Badge bg={severityVariant(entry.severity)}>{entry.severity}</Badge>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </Table>
      </Card>
    </div>
  );
}

export default AuditLogsPage;
