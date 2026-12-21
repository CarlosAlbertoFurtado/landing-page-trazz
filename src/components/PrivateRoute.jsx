import { Navigate } from 'react-router-dom';
import { AuthService } from '../services/api';

export default function PrivateRoute({ children }) {
  if (!AuthService.isLoggedIn()) {
    return <Navigate to="/login" replace />;
  }
  return children;
}
