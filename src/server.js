const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const rateLimit = require('express-rate-limit');
const coupletRoutes = require('./routes/couplets');
const chapterRoutes = require('./routes/chapters');
const translatorRoutes = require('./routes/translators');
const wallpaperRoutes = require('./routes/wallpaper');
const websiteRoutes = require('./routes/website');
const visitor = require('./middleware/visitor');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// The host's proxy says whether the visitor came by https, which shared links need
app.set('trust proxy', 1);

// Rate limiting. Someone reading and searching on the website makes a few hundred requests
const RATE_LIMIT = 1000;
const limiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: RATE_LIMIT, // per hour per IP
  keyGenerator: visitor,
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
app.use('/preview/', limiter); // drawing a picture is work too

// API Documentation
const swaggerDocument = require('./swagger.json');
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// Routes
app.use('/api/couplets', coupletRoutes);
app.use('/api/translators', translatorRoutes);
app.use('/api/chapters', chapterRoutes);
app.use('/api/wallpaper', wallpaperRoutes);

// Website
app.use('/', websiteRoutes);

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