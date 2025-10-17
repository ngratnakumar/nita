import { useEffect, useState } from 'react';
import { Alert, Button, Card, Col, Form, Row } from 'react-bootstrap';
import apiClient from '../services/apiClient.js';

function SettingsPage() {
  const [ldap, setLdap] = useState({ server: '', port: 389, baseDn: '', bindDn: '', bindPassword: '', encryption: 'starttls' });
  const [tokenPolicies, setTokenPolicies] = useState({ defaultExpiry: 8, enableMfa: true });
  const [emailSettings, setEmailSettings] = useState({ sender: '', approvals: true, onboarding: true });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const { data } = await apiClient.get('/admin/settings');
        setLdap(data.ldap || ldap);
        setTokenPolicies(data.tokenPolicies || tokenPolicies);
        setEmailSettings(data.email || emailSettings);
      } catch (err) {
        setError('Unable to load settings.');
      }
    };
    loadSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      await apiClient.post('/admin/settings', { ldap, tokenPolicies, email: emailSettings });
      setMessage('Settings saved successfully.');
    } catch (err) {
      setError('Unable to save settings.');
    }
  };

  return (
    <Form className="d-grid gap-4" onSubmit={handleSubmit}>
      {message && <Alert variant="success">{message}</Alert>}
      {error && <Alert variant="danger">{error}</Alert>}
      <Card className="shadow-sm">
        <Card.Header className="bg-white fw-semibold">LDAP configuration</Card.Header>
        <Card.Body>
          <Row className="g-3">
            <Col md={6}>
              <Form.Group>
                <Form.Label>Server</Form.Label>
                <Form.Control value={ldap.server} onChange={(event) => setLdap((current) => ({ ...current, server: event.target.value }))} required />
              </Form.Group>
            </Col>
            <Col md={3}>
              <Form.Group>
                <Form.Label>Port</Form.Label>
                <Form.Control
                  type="number"
                  value={ldap.port}
                  onChange={(event) => setLdap((current) => ({ ...current, port: Number(event.target.value) }))}
                  required
                />
              </Form.Group>
            </Col>
            <Col md={3}>
              <Form.Group>
                <Form.Label>Encryption</Form.Label>
                <Form.Select value={ldap.encryption} onChange={(event) => setLdap((current) => ({ ...current, encryption: event.target.value }))}>
                  <option value="starttls">StartTLS</option>
                  <option value="ldaps">LDAPS</option>
                  <option value="none">None</option>
                </Form.Select>
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group>
                <Form.Label>Base DN</Form.Label>
                <Form.Control value={ldap.baseDn} onChange={(event) => setLdap((current) => ({ ...current, baseDn: event.target.value }))} required />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group>
                <Form.Label>Bind DN</Form.Label>
                <Form.Control value={ldap.bindDn} onChange={(event) => setLdap((current) => ({ ...current, bindDn: event.target.value }))} required />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group>
                <Form.Label>Bind password</Form.Label>
                <Form.Control
                  type="password"
                  value={ldap.bindPassword}
                  autoComplete="new-password"
                  onChange={(event) => setLdap((current) => ({ ...current, bindPassword: event.target.value }))}
                />
                <Form.Text className="text-secondary">Leave blank to keep existing secret.</Form.Text>
              </Form.Group>
            </Col>
          </Row>
        </Card.Body>
      </Card>
      <Card className="shadow-sm">
        <Card.Header className="bg-white fw-semibold">API token policies</Card.Header>
        <Card.Body>
          <Row className="g-3">
            <Col md={6}>
              <Form.Group>
                <Form.Label>Default expiry (hours)</Form.Label>
                <Form.Control
                  type="number"
                  min={1}
                  value={tokenPolicies.defaultExpiry}
                  onChange={(event) =>
                    setTokenPolicies((current) => ({ ...current, defaultExpiry: Number(event.target.value) }))
                  }
                  required
                />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="d-flex align-items-center gap-3 mt-4">
                <Form.Check
                  type="switch"
                  id="token-mfa"
                  label="Require MFA for privileged APIs"
                  checked={tokenPolicies.enableMfa}
                  onChange={(event) => setTokenPolicies((current) => ({ ...current, enableMfa: event.target.checked }))}
                />
              </Form.Group>
            </Col>
          </Row>
        </Card.Body>
      </Card>
      <Card className="shadow-sm">
        <Card.Header className="bg-white fw-semibold">Email notifications</Card.Header>
        <Card.Body>
          <Row className="g-3">
            <Col md={6}>
              <Form.Group>
                <Form.Label>Sender address</Form.Label>
                <Form.Control
                  type="email"
                  value={emailSettings.sender}
                  onChange={(event) => setEmailSettings((current) => ({ ...current, sender: event.target.value }))}
                  required
                />
              </Form.Group>
            </Col>
            <Col md={6} className="d-grid gap-2">
              <Form.Check
                type="switch"
                id="email-approvals"
                label="Notify on approvals"
                checked={emailSettings.approvals}
                onChange={(event) => setEmailSettings((current) => ({ ...current, approvals: event.target.checked }))}
              />
              <Form.Check
                type="switch"
                id="email-onboarding"
                label="Notify onboarding status"
                checked={emailSettings.onboarding}
                onChange={(event) => setEmailSettings((current) => ({ ...current, onboarding: event.target.checked }))}
              />
            </Col>
          </Row>
        </Card.Body>
      </Card>
      <div className="d-flex justify-content-end">
        <Button type="submit" variant="primary">
          Save changes
        </Button>
      </div>
    </Form>
  );
}

export default SettingsPage;
