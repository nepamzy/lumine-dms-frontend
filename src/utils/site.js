// Lumine runs at two addresses, on the same accounts and orders. This is the
// main one, and it opens on networks that block the other.
export const SITE_URL = "https://lumine-dms-frontend-vert.vercel.app";
const BACKUP_URL = "https://lumine-web-of44.onrender.com";

// For links we give to somebody else, like a reminder on WhatsApp. They go to
// the main address even when you're on the backup one. Anywhere else, such as
// a preview or a domain of our own, they stay where you are.
export const shareUrl = window.location.origin === BACKUP_URL ? SITE_URL : window.location.origin;
