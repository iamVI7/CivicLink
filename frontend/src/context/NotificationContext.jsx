// frontend/src/context/NotificationContext.jsx
// This file re-exports everything from NotificationPopup for easy imports

import NotificationPopup, {
  NotificationProvider,
  useNotification,
  notifyGlobal,
  NOTIFICATION_TYPES,
  NotificationContext
} from "../components/Layout/NotificationPopup";

/* eslint-disable react-refresh/only-export-components */
// Export everything for easy imports elsewhere
export {
  NotificationProvider,
  useNotification,
  notifyGlobal,
  NOTIFICATION_TYPES,
  NotificationContext
};
/* eslint-enable react-refresh/only-export-components */

// Default export for the popup component itself
export default NotificationPopup;