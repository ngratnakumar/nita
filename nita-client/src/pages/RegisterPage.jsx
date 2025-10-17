import { useState } from 'react';
import { Alert, Button, Card, Col, Form, ListGroup, ProgressBar, Row } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const complianceChecklist = [
  'I will safeguard data as per NCRA information security policy.',
  'I will never share my credentials or identity tokens.',
  'I have completed the mandatory cyber awareness capsule.',
  'I understand the anti-spam and anti-blackmail guidelines.',
  'I accept the facility Terms & Conditions and usage norms.',
];

function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [step, setStep] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [formState, setFormState] = useState({
    email: '',
    fullName: '',
    department: '',
    phone: '',
    justification: '',
    needsMachines: true,
    needsVpn: false,
    needsDisk: false,
    compliance: {},
  });

  const progressValue = ((step + 1) / 3) * 100;

  const handleChange = (field) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value;
    setFormState((current) => ({ ...current, [field]: value }));
  };

  const handleChecklistToggle = (item) => (event) => {
    const checked = event.target.checked;
    setFormState((current) => ({
      ...current,
      compliance: {
        ...current.compliance,
        [item]: checked,
      },
    }));
  };

  const canAdvance = () => {
    if (step === 0) {
      return Boolean(formState.email && formState.fullName && formState.department);
    }
    if (step === 1) {
      return Boolean(formState.justification && formState.phone);
    }
    return complianceChecklist.every((item) => formState.compliance[item]);
  };

  const nextStep = () => {
    if (step < 2) {
      setStep((current) => current + 1);
    }
  };

  const previousStep = () => {
    if (step > 0) {
      setStep((current) => current - 1);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!canAdvance()) {
      return;
    }
    setError('');
    setIsLoading(true);
    try {
      await register(formState);
      setSuccess(true);
      setTimeout(() => navigate('/login'), 2500);
    } catch (err) {
      const message = err.response?.data?.message || 'Unable to submit registration right now.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-screen">
      <Card className="shadow-lg p-4 p-md-5 auth-card">
        <Row className="g-4">
          <Col md={4} className="border-end d-none d-md-flex flex-column justify-content-between">
            <div>
              <h2 className="fw-semibold">Request access</h2>
              <p className="text-secondary">Complete the onboarding workflow to receive your approval token.</p>
            </div>
            <div>
              <ProgressBar now={progressValue} label={`${Math.round(progressValue)}%`} variant="primary" animated />
              <p className="small text-secondary mt-3">
                After submitting, check your inbox for verification. Activation links expire in 24 hours and accounts in 10 days.
              </p>
              <Link to="/login" className="fw-semibold small">
                Already verified? Sign in
              </Link>
            </div>
          </Col>
          <Col md={8}>
            <Form onSubmit={handleSubmit} className="d-grid gap-4">
              {error && <Alert variant="danger">{error}</Alert>}
              {success && <Alert variant="success">Registration submitted. Redirecting to sign-in...</Alert>}
              {step === 0 && (
                <section>
                  <h3 className="h5">Account details</h3>
                  <Form.Group className="mb-3">
                    <Form.Label>Official email</Form.Label>
                    <Form.Control type="email" value={formState.email} onChange={handleChange('email')} required />
                  </Form.Group>
                  <Form.Group className="mb-3">
                    <Form.Label>Full name</Form.Label>
                    <Form.Control type="text" value={formState.fullName} onChange={handleChange('fullName')} required />
                  </Form.Group>
                  <Form.Group>
                    <Form.Label>Department / Affiliation</Form.Label>
                    <Form.Control type="text" value={formState.department} onChange={handleChange('department')} required />
                  </Form.Group>
                </section>
              )}
              {step === 1 && (
                <section>
                  <h3 className="h5">Usage requirements</h3>
                  <Row className="g-3">
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Primary contact number</Form.Label>
                        <Form.Control type="tel" value={formState.phone} onChange={handleChange('phone')} required />
                      </Form.Group>
                    </Col>
                    <Col md={6}>
                      <Form.Group>
                        <Form.Label>Machines access</Form.Label>
                         <Form.Select
                           value={formState.needsMachines ? 'yes' : 'no'}
                           onChange={(event) =>
                             setFormState((current) => ({
                               ...current,
                               needsMachines: event.target.value === 'yes',
                             }))
                           }
                         >
                          <option value="yes">Yes, lab workstation access required</option>
                          <option value="no">No machine access required</option>
                        </Form.Select>
                      </Form.Group>
                    </Col>
                  </Row>
                  <Form.Group className="mb-3">
                    <Form.Label>Justification</Form.Label>
                    <Form.Control
                      as="textarea"
                      rows={4}
                      value={formState.justification}
                      onChange={handleChange('justification')}
                      placeholder="Describe the scope of work and resources needed."
                      required
                    />
                  </Form.Group>
                  <ListGroup horizontal className="flex-wrap gap-2">
                    <ListGroup.Item action active={formState.needsVpn} onClick={() => setFormState((current) => ({ ...current, needsVpn: !current.needsVpn }))}>
                      VPN Access
                    </ListGroup.Item>
                    <ListGroup.Item action active={formState.needsDisk} onClick={() => setFormState((current) => ({ ...current, needsDisk: !current.needsDisk }))}>
                      Disk Allocation
                    </ListGroup.Item>
                  </ListGroup>
                </section>
              )}
              {step === 2 && (
                <section>
                  <h3 className="h5">Mandatory compliance</h3>
                  <ListGroup variant="flush" className="border rounded">
                    {complianceChecklist.map((item) => (
                      <ListGroup.Item key={item}>
                        <Form.Check
                          type="checkbox"
                          label={item}
                          checked={Boolean(formState.compliance[item])}
                          onChange={handleChecklistToggle(item)}
                          required
                        />
                      </ListGroup.Item>
                    ))}
                  </ListGroup>
                </section>
              )}
              <div className="d-flex justify-content-between">
                <Button variant="outline-secondary" disabled={step === 0} onClick={previousStep}>
                  Back
                </Button>
                {step < 2 ? (
                  <Button variant="primary" disabled={!canAdvance()} onClick={nextStep}>
                    Continue
                  </Button>
                ) : (
                  <Button type="submit" variant="primary" disabled={!canAdvance() || isLoading}>
                    {isLoading ? 'Submitting…' : 'Submit request'}
                  </Button>
                )}
              </div>
            </Form>
          </Col>
        </Row>
      </Card>
    </div>
  );
}

export default RegisterPage;
