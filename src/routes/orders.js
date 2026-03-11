const express = require( 'express' );
const orderService = require( '../services/orderService' );
const { verifyToken, verifyAdmin } = require( '../middleware/auth' );
const { validate, schemas } = require( '../middleware/validation' );

const router = express.Router();

// Create order (authenticated users)
router.post( '/', verifyToken, validate( schemas.createOrder ), async ( req, res, next ) => {
    try {
        const { items, shipping_address } = req.validated;
        const order = await orderService.createOrder( req.user.id, items, shipping_address );
        res.status( 201 ).json( { order } );
    } catch ( err ) {
        if ( err.message.includes( 'Insufficient stock' ) ) {
            return res.status( 400 ).json( { error: err.message } );
        }
        next( err );
    }
} );

// Get user's orders
router.get( '/', verifyToken, async ( req, res, next ) => {
    try {
        const { page = 1, limit = 10 } = req.query;
        const orders = await orderService.getUserOrders(
            req.user.id,
            parseInt( page ),
            parseInt( limit )
        );
        res.json( { orders, page: parseInt( page ), limit: parseInt( limit ) } );
    } catch ( err ) {
        next( err );
    }
} );

// Get order by ID
router.get( '/:id', verifyToken, async ( req, res, next ) => {
    try {
        const order = await orderService.getOrderById( req.params.id, req.user.id );
        if ( !order ) {
            return res.status( 404 ).json( { error: 'Order not found' } );
        }
        res.json( { order } );
    } catch ( err ) {
        next( err );
    }
} );

// Update order status (admin only)
router.patch( '/:id/status', verifyToken, verifyAdmin, async ( req, res, next ) => {
    try {
        const { status } = req.body;
        const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

        if ( !validStatuses.includes( status ) ) {
            return res.status( 400 ).json( { error: 'Invalid status' } );
        }

        const order = await orderService.updateOrderStatus( req.params.id, status );
        res.json( { order } );
    } catch ( err ) {
        next( err );
    }
} );

module.exports = router;
