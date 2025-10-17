import { useState } from 'react';
import { Alert, Button, Card, Col, Form, Row, ToggleButton, ToggleButtonGroup } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [mode, setMode] = useState('email');
  const [formState, setFormState] = useState({ identifier: '', password: '' });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (field) => (event) => {
    setFormState((current) => ({ ...current, [field]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      await login({ ...formState, method: mode });
      navigate('/dashboard');
    } catch (err) {
      const message = err.response?.data?.message || 'Unable to sign in. Please try again.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const identifierLabel = mode === 'email' ? 'Email' : 'LDAP Username';

  return (
    <div className="auth-screen">
      <Card className="shadow-lg p-4 p-md-5 auth-card">
        <Row className="g-4 align-items-center">
          <Col md={6} className="border-end d-none d-md-block">
            <div>
              <h1 className="display-6 fw-semibold">NCRA-TIFR Access Console</h1>
              <p className="text-secondary">
                Sign in to manage onboarding workflows, resource requests, and secure access tokens.
              </p>
              <ul className="text-secondary small">
                <li>Email-based access during onboarding</li>
                <li>LDAP single sign-on post approval</li>
                <li>Granular audit logging for every action</li>
              </ul>
              <p className="mt-4 small">
                Need an account?{' '}
                <Link to="/register" className="fw-semibold">
                  Start the onboarding request
                </Link>
              </p>
            </div>
          </Col>
          <Col md={6}>
            <Form onSubmit={handleSubmit} className="d-grid gap-3">
              <ToggleButtonGroup
                type="radio"
                name="auth-mode"
                value={mode}
                onChange={setMode}
                className="w-100"
              >
                <ToggleButton id="login-email" value="email" variant={mode === 'email' ? 'primary' : 'outline-primary'}>
                  Email Access
                </ToggleButton>
                <ToggleButton id="login-ldap" value="ldap" variant={mode === 'ldap' ? 'primary' : 'outline-primary'}>
                  LDAP Login
                </ToggleButton>
              </ToggleButtonGroup>
              {error && <Alert variant="danger">{error}</Alert>}
              <Form.Group>
                <Form.Label>{identifierLabel}</Form.Label>
                <Form.Control
                  value={formState.identifier}
                  onChange={handleChange('identifier')}
                  type="text"
                  autoComplete={mode === 'email' ? 'email' : 'username'}
                  required
                />
              </Form.Group>
              <Form.Group>
                <Form.Label>Password</Form.Label>
                <Form.Control
                  value={formState.password}
                  onChange={handleChange('password')}
                  type="password"
                  autoComplete={mode === 'email' ? 'current-password' : 'password'}
                  required
                />
                {mode === 'email' && (
                  <Form.Text className="text-secondary">Use the temporary password sent during onboarding.</Form.Text>
                )}
              </Form.Group>
              <Button type="submit" size="lg" disabled={isLoading}>
                {isLoading ? 'Signing in…' : 'Sign in'}
              </Button>
            </Form>
          </Col>
        </Row>
      </Card>
    </div>
  );
}

export default LoginPage;
