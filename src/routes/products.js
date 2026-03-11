const express = require( 'express' );
const productService = require( '../services/productService' );
const { verifyToken, verifyAdmin } = require( '../middleware/auth' );
const { validate, schemas } = require( '../middleware/validation' );

const router = express.Router();

// Get all products (public)
router.get( '/', async ( req, res, next ) => {
    try {
        const { page = 1, limit = 20, category } = req.query;
        const products = await productService.getProducts(
            parseInt( page ),
            parseInt( limit ),
            category
        );
        res.json( { products, page: parseInt( page ), limit: parseInt( limit ) } );
    } catch ( err ) {
        next( err );
    }
} );

// Get product by ID (public)
router.get( '/:id', async ( req, res, next ) => {
    try {
        const product = await productService.getProductById( req.params.id );
        if ( !product ) {
            return res.status( 404 ).json( { error: 'Product not found' } );
        }
        res.json( { product } );
    } catch ( err ) {
        next( err );
    }
} );

// Create product (admin only)
router.post( '/', verifyToken, verifyAdmin, validate( schemas.createProduct ), async ( req, res, next ) => {
    try {
        const { sku, name, description, price, stock_quantity, category } = req.validated;
        const product = await productService.createProduct(
            sku,
            name,
            description,
            price,
            stock_quantity,
            category
        );
        res.status( 201 ).json( { product } );
    } catch ( err ) {
        next( err );
    }
} );

module.exports = router;
