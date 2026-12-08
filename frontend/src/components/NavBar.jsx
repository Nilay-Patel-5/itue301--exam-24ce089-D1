import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const linkClass = (path) =>
    `nav-link${location.pathname === path ? ' active' : ''}`;

  return (
    <header className="navbar">
      <Link to="/" className="navbar-brand">
        SwiftParcel
      </Link>

      <nav className="navbar-links">
        {!token && (
          <Link to="/" className={linkClass('/')}>
            Login
          </Link>
        )}

        {token && (
          <>
            {role === 'agent' ? (
              <Link to="/agent" className={linkClass('/agent')}>
                Agent Panel
              </Link>
            ) : (
              <>
                <Link to="/book" className={linkClass('/book')}>
                  Book Parcel
                </Link>
                <Link to="/my-parcels" className={linkClass('/my-parcels')}>
                  My Parcels
                </Link>
              </>
            )}
            <span className="nav-user">
              {customer?.name ? `${customer.name} (${role})` : role}
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleLogout}
            >
              Logout
            </button>
          </>
        )}
      </nav>
    </header>
  );
}
