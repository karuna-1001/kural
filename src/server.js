const path = require('path');
const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const rateLimit = require('express-rate-limit');
const coupletRoutes = require('./routes/couplets');
const chapterRoutes = require('./routes/chapters');
const translatorRoutes = require('./routes/translators');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Render puts one proxy in front of the app. Without this every visitor has the
// proxy's address and they all share one rate limit
app.set('trust proxy', 1);

// Rate limiting. Someone reading and searching on the website makes a few hundred requests
const RATE_LIMIT = 1000;
const limiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: RATE_LIMIT, // per hour per IP
  message: {
    success: false,
    error: 'Too many requests from this IP, please try again later',
    retryAfter: '1 hour'
  },
  standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
  legacyHeaders: false // Disable the `X-RateLimit-*` headers
});

// Middleware
app.use(cors());
app.use(express.json());

// Apply rate limiting to all API routes
app.use('/api/', limiter);

// API Documentation
const swaggerDocument = require('./swagger.json');
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// Routes
app.use('/api/couplets', coupletRoutes);
app.use('/api/translators', translatorRoutes);
app.use('/api/chapters', chapterRoutes);

// Website. Its pages are drawn in the browser, so each address gets the same HTML
const WEB_DIR = path.join(__dirname, '../web');
app.use(express.static(WEB_DIR));
app.get(['/kural/:number', '/adhikaram/:number', '/search', '/wallpaper{/:number}', '/wallpaper/adhikaram/:number'], (req, res) => {
  res.sendFile('index.html', { root: WEB_DIR });
});

// 404 handler (must be after all routes)
app.use(notFound);

// Global error handler (must be last)
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log(`Rate limit: ${RATE_LIMIT} requests per hour per IP`);
  });
}

module.exports = app;