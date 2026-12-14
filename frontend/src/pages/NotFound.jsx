import { Link } from 'react-router-dom';
import useTitle from '../routes/useTitle';

export default function NotFound({ message = 'This route leads nowhere. The trail may have been removed.' }) {
  useTitle('Not found');
  return (
    <section className="container stack" aria-labelledby="nf-title">
      <p className="mono caption">ERROR 404 — OFF TRAIL</p>
      <h1 id="nf-title" className="display big-number">404</h1>
      <p>{message}</p>
      <p>
        <Link to="/trips" className="btn">
          Back to trips
        </Link>
      </p>
    </section>
  );
}
