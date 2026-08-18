// Global API endpoint configuration.
// Default: same-origin ("" -> requests go to the same host that serves the page,
// which is how the app runs in Azure: Flask + gunicorn serve both frontend and API).
// Local cross-origin alternative: "http://localhost:5000"
// Azure deployment alternative: "http://<load-balancer-public-ip>"
window.API_URL = window.API_URL || "";
