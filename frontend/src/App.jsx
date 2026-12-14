import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Loader } from './design';
import Layout from './routes/Layout';
import ProtectedRoute from './routes/ProtectedRoute';
import Landing from './pages/Landing';
import Trips from './pages/Trips';
import TripDetail from './pages/TripDetail';
import Login from './pages/Login';
import Register from './pages/Register';
import NotFound from './pages/NotFound';

const MyExpeditions = lazy(() => import('./pages/MyExpeditions'));
const GuideStudio = lazy(() => import('./pages/GuideStudio'));
const TripForm = lazy(() => import('./pages/TripForm'));
const Admin = lazy(() => import('./pages/Admin'));

export default function App() {
  return (
    <Suspense fallback={<Loader />}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Landing />} />
          <Route path="trips" element={<Trips />} />
          <Route path="trips/:id" element={<TripDetail />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route element={<ProtectedRoute />}>
            <Route path="me" element={<MyExpeditions />} />
          </Route>
          <Route element={<ProtectedRoute roles={['GUIDE', 'ADMIN']} />}>
            <Route path="studio" element={<GuideStudio />} />
            <Route path="studio/new" element={<TripForm />} />
            <Route path="studio/trips/:id/edit" element={<TripForm />} />
          </Route>
          <Route element={<ProtectedRoute roles={['ADMIN']} />}>
            <Route path="admin" element={<Admin />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
