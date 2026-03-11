const express = require( 'express' );
const cors = require( 'cors' );
const helmet = require( 'helmet' );
const compression = require( 'compression' );
const morgan = require( 'morgan' );
const rateLimit = require( 'express-rate-limit' );
require( 'dotenv' ).config();

const authRoutes = require( './routes/auth' );
const productRoutes = require( './routes/products' );
const orderRoutes = require( './routes/orders' );
const errorHandler = require( './middleware/errorHandler' );

const app = express();

// Security middleware
app.use( helmet() );
app.use( cors( {
    origin: process.env.ALLOWED_ORIGINS?.split( ',' ) || '*',
    credentials: true,
} ) );

// Rate limiting
const limiter = rateLimit( {
    windowMs: parseInt( process.env.RATE_LIMIT_WINDOW_MS ),
    max: parseInt( process.env.RATE_LIMIT_MAX_REQUESTS ),
    message: 'Too many requests, please try again later',
} );
app.use( '/api/', limiter );

// Compression
app.use( compression() );

// Logging
app.use( morgan( 'combined' ) );

// Body parsing
app.use( express.json( { limit: '10mb' } ) );
app.use( express.urlencoded( { limit: '10mb', extended: true } ) );

// Health check
app.get( '/health', ( req, res ) => {
    res.json( { status: 'ok', timestamp: new Date().toISOString() } );
} );

// Routes
app.use( '/api/auth', authRoutes );
app.use( '/api/products', productRoutes );
app.use( '/api/orders', orderRoutes );

// 404 handler
app.use( ( req, res ) => {
    res.status( 404 ).json( { error: 'Route not found' } );
} );

// Error handler
app.use( errorHandler );

const PORT = process.env.PORT || 3000;
app.listen( PORT, () => {
    console.log( `Server running on port ${PORT}` );
} );

module.exports = app;
