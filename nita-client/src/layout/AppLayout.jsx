import { useMemo, useState } from 'react';
import { Badge, Button, Container, Nav, Navbar, Offcanvas } from 'react-bootstrap';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

function AppLayout() {
  const { user, logout, onboardingStatus } = useAuth();
  const location = useLocation();
  const [showMenu, setShowMenu] = useState(false);

  const navItems = useMemo(() => {
    const items = [
      { to: '/dashboard', label: 'Dashboard', icon: 'bi-speedometer2', roles: ['user', 'admin', 'authority'] },
      { to: '/resources', label: 'Resources', icon: 'bi-hdd-network', roles: ['user', 'admin', 'authority'] },
      { to: '/notifications', label: 'Notifications', icon: 'bi-bell', roles: ['user', 'admin', 'authority'] },
      { to: '/audit', label: 'Audit Logs', icon: 'bi-journal-text', roles: ['admin', 'authority'] },
      { to: '/settings', label: 'Admin Settings', icon: 'bi-sliders2', roles: ['admin'] },
    ];
    return items.filter((item) => item.roles.includes(user?.role ?? 'user'));
  }, [user]);

  const activeTitle = useMemo(() => {
    const current = navItems.find((item) => location.pathname.startsWith(item.to));
    return current?.label || 'Workspace';
  }, [location.pathname, navItems]);

  const badgeVariant = onboardingStatus === 'approved' ? 'success' : onboardingStatus === 'rejected' ? 'danger' : 'warning';
  const badgeLabel = onboardingStatus ? onboardingStatus.replace(/_/g, ' ') : 'profile';

  return (
    <div className="bg-body-tertiary min-vh-100">
      <Navbar bg="white" expand="lg" className="border-bottom shadow-sm" fixed="top">
        <Container fluid>
          <Navbar.Brand className="fw-semibold text-primary">NCRA-TIFR Access Console</Navbar.Brand>
          <Nav className="d-none d-lg-flex gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `nav-link px-3 py-2 rounded ${isActive ? 'active text-primary fw-semibold' : 'text-secondary'}`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </Nav>
          <div className="d-flex align-items-center gap-3">
            <div className="d-none d-md-flex flex-column text-end">
              <span className="fw-semibold text-dark">{user?.displayName || user?.email}</span>
              <small className="text-muted text-uppercase">{user?.role}</small>
            </div>
            {onboardingStatus && (
              <Badge bg={badgeVariant} className="text-uppercase">
                {badgeLabel}
              </Badge>
            )}
            <Button variant="outline-secondary" size="sm" onClick={logout}>
              Sign out
            </Button>
            <Navbar.Toggle aria-controls="app-sidebar" onClick={() => setShowMenu(true)} className="d-lg-none" />
          </div>
        </Container>
      </Navbar>
      <Navbar.Offcanvas
        id="app-sidebar"
        aria-labelledby="app-sidebar"
        placement="start"
        show={showMenu}
        onHide={() => setShowMenu(false)}
        className="bg-white"
      >
        <Offcanvas.Header closeButton>
          <Offcanvas.Title>Navigation</Offcanvas.Title>
        </Offcanvas.Header>
        <Offcanvas.Body>
          <Nav className="flex-column gap-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `nav-link rounded py-2 px-3 ${isActive ? 'active bg-primary text-white' : 'text-secondary'}`
                }
                onClick={() => setShowMenu(false)}
              >
                <span className={`me-2 bi ${item.icon}`} aria-hidden="true" />
                {item.label}
              </NavLink>
            ))}
          </Nav>
        </Offcanvas.Body>
      </Navbar.Offcanvas>
      <main className="pt-5">
        <Container fluid className="pt-4 pb-5 px-4 px-lg-5">
          <header className="mb-4">
            <h1 className="h3 mb-0">{activeTitle}</h1>
            <p className="text-muted mt-1">Secure, workflow-driven access to NCRA resources.</p>
          </header>
          <Outlet />
        </Container>
      </main>
    </div>
  );
}

export default AppLayout;
