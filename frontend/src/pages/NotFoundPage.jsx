import { Link } from 'react-router-dom';

function NotFoundPage() {
  return (
    <main className="container">
      <h1>Page not found</h1>
      <p>
        <Link to="/">Go to your readings</Link>
      </p>
    </main>
  );
}

export default NotFoundPage;
