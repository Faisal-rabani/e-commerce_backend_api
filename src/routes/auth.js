const express = require( 'express' );
const authService = require( '../services/authService' );
const { validate, schemas } = require( '../middleware/validation' );

const router = express.Router();

router.post( '/register', validate( schemas.register ), async ( req, res, next ) => {
    try {
        const { email, password, first_name, last_name } = req.validated;
        const user = await authService.register( email, password, first_name, last_name );
        res.status( 201 ).json( { user } );
    } catch ( err ) {
        next( err );
    }
} );

router.post( '/login', validate( schemas.login ), async ( req, res, next ) => {
    try {
        const { email, password } = req.validated;
        const result = await authService.login( email, password );
        res.json( result );
    } catch ( err ) {
        res.status( 401 ).json( { error: err.message } );
    }
} );

module.exports = router;
