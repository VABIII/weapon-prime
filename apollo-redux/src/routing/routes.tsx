import { createBrowserRouter, Navigate } from 'react-router-dom';
import { RootLayout } from '../layouts/RootLayout';
import { VenueLayout } from '../layouts/VenueLayout';
import { HomePage } from '../pages/HomePage';
import { VenuesPage } from '../pages/VenuesPage';
import { VenueShowsPage } from '../pages/VenueShowsPage';
import { VenueCommunityPage } from '../pages/VenueCommunityPage';
import { EventDetailPage } from '../pages/EventDetailPage';
import { EventCommunityPage } from '../pages/EventCommunityPage';
import { AboutPage } from '../pages/AboutPage';
import { LoginPage } from '../pages/LoginPage';
import { MessagesPage } from '../pages/MessagesPage';
import { RequireAuth } from '../guards/RequireAuth';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'about', element: <AboutPage /> },
      { path: 'login', element: <LoginPage /> },
      { path: 'venues', element: <VenuesPage /> },
      {
        path: 'messages',
        element: (
          <RequireAuth>
            <MessagesPage />
          </RequireAuth>
        ),
      },
      {
        path: 'messages/:conversationId',
        element: (
          <RequireAuth>
            <MessagesPage />
          </RequireAuth>
        ),
      },
      {
        path: 'venues/:slug',
        element: <VenueLayout />,
        children: [
          { index: true, element: <VenueShowsPage /> },
          { path: 'events/:eventId', element: <EventDetailPage /> },
          { path: 'community', element: <VenueCommunityPage /> },
          { path: 'events/:eventId/community', element: <EventCommunityPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]);
