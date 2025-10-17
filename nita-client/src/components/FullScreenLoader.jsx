import Spinner from 'react-bootstrap/Spinner';

function FullScreenLoader() {
  return (
    <div className="d-flex align-items-center justify-content-center vh-100 bg-body-secondary">
      <div className="text-center">
        <Spinner animation="border" role="status" variant="primary" />
        <p className="mt-3 text-secondary">Preparing your workspace...</p>
      </div>
    </div>
  );
}

export default FullScreenLoader;
