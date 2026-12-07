import { Link } from 'react-router';
import { PageHeading } from './a11y/PageHeading';

export function NotFoundPage() {
  return (
    <>
      <PageHeading title="Página no encontrada" />
      <p className="lead">Esta dirección no existe.</p>
      <p>
        <Link className="button" to="/">
          Ir al inicio
        </Link>
      </p>
    </>
  );
}
