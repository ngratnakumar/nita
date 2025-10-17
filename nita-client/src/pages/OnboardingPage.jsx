import { useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Col, ListGroup, Row } from 'react-bootstrap';
import StatusProgress from '../components/StatusProgress.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import apiClient from '../services/apiClient.js';

function OnboardingPage() {
  const { user, onboardingStatus, fetchProfile } = useAuth();
  const [timeline, setTimeline] = useState([]);
  const [isResending, setIsResending] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const loadTimeline = async () => {
      try {
        const { data } = await apiClient.get('/user/onboarding-timeline');
        setTimeline(data.events);
      } catch (error) {
        setTimeline([]);
      }
    };
    loadTimeline();
  }, []);

  const progress = buildProgress(onboardingStatus);

  const handleResendVerification = async () => {
    setIsResending(true);
    setToast(null);
    try {
      await apiClient.post('/user/resend-verification');
      setToast({ type: 'success', message: 'Verification email sent. Check your inbox.' });
    } catch (error) {
      setToast({ type: 'danger', message: 'Unable to send verification email right now.' });
    } finally {
      setIsResending(false);
    }
  };

  const handleRefresh = async () => {
    setToast(null);
    await fetchProfile();
  };

  return (
    <Row className="gy-4">
      <Col lg={8}>
        <Card className="shadow-sm">
          <Card.Body>
            <div className="d-flex justify-content-between align-items-center">
              <div>
                <h2 className="h4 mb-1">Onboarding status</h2>
                <p className="text-secondary mb-0">Track verification, approval, and account activation.</p>
              </div>
              <Badge bg={progress.badgeVariant} className="text-uppercase">
                {progress.badgeText}
              </Badge>
            </div>
            <div className="mt-4">
              <StatusProgress steps={progress.steps} />
            </div>
            {toast && <Alert variant={toast.type} className="mt-4 mb-0">{toast.message}</Alert>}
          </Card.Body>
        </Card>
        <Card className="shadow-sm mt-4">
          <Card.Header className="bg-transparent border-0 d-flex align-items-center justify-content-between">
            <span className="fw-semibold">Timeline</span>
            <Button size="sm" variant="outline-secondary" onClick={handleRefresh}>
              Refresh
            </Button>
          </Card.Header>
          <Card.Body>
            {timeline.length === 0 ? (
              <p className="text-secondary mb-0">We will populate your onboarding timeline as actions occur.</p>
            ) : (
              <ListGroup variant="flush">
                {timeline.map((event) => (
                  <ListGroup.Item key={event.id} className="d-flex justify-content-between align-items-start gap-3">
                    <div>
                      <div className="fw-semibold">{event.title}</div>
                      <div className="small text-secondary">{event.details}</div>
                    </div>
                    <small className="text-nowrap text-secondary">{event.timestamp}</small>
                  </ListGroup.Item>
                ))}
              </ListGroup>
            )}
          </Card.Body>
        </Card>
      </Col>
      <Col lg={4}>
        <Card className="shadow-sm">
          <Card.Body className="d-grid gap-3">
            <div>
              <h3 className="h5">What happens next?</h3>
              <p className="text-secondary mb-0">
                Your assigned authority will review your request. Once approved, your LDAP credentials become active and
                resource requests unlock.
              </p>
            </div>
            <div className="border rounded p-3 bg-body-tertiary">
              <div className="fw-semibold">Account summary</div>
              <ul className="list-unstyled small mb-0">
                <li>Email: {user?.email}</li>
                <li>Role: {user?.role}</li>
                <li>Status: {onboardingStatus}</li>
              </ul>
            </div>
            <div className="d-grid gap-2">
              <Button variant="outline-primary" onClick={handleResendVerification} disabled={isResending}>
                {isResending ? 'Sending…' : 'Resend verification email'}
              </Button>
              <Button href="mailto:it-support@ncra.tifr.res.in" variant="link" className="text-start px-0">
                Contact onboarding support
              </Button>
            </div>
          </Card.Body>
        </Card>
      </Col>
    </Row>
  );
}

function buildProgress(state) {
  const steps = [
    { label: 'Profile created', status: 'complete', caption: 'Submitted registration' },
    { label: 'Email verified', status: 'pending', caption: 'Awaiting email confirmation' },
    { label: 'Administrator review', status: 'pending', caption: 'Admin assigns username and validity' },
    { label: 'Authority approval', status: 'pending', caption: 'Authority finalises onboarding' },
  ];

  if (state === 'verified' || state === 'awaiting_approval') {
    steps[1].status = 'complete';
    steps[2].status = 'current';
  }
  if (state === 'awaiting_authority') {
    steps[1].status = 'complete';
    steps[2].status = 'complete';
    steps[3].status = 'current';
  }
  if (state === 'approved') {
    steps.forEach((step) => {
      step.status = 'complete';
    });
  }
  if (state === 'rejected') {
    steps[2].status = 'rejected';
  }

  return {
    steps,
    badgeVariant: state === 'approved' ? 'success' : state === 'rejected' ? 'danger' : 'warning',
    badgeText: state ? state.replace(/_/g, ' ') : 'pending',
  };
}

export default OnboardingPage;
