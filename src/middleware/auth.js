const jwt = require( 'jsonwebtoken' );
const pool = require( '../config/database' );

const verifyToken = ( req, res, next ) => {
    const token = req.headers.authorization?.split( ' ' )[1];

    if ( !token ) {
        return res.status( 401 ).json( { error: 'No token provided' } );
    }

    try {
        const decoded = jwt.verify( token, process.env.JWT_SECRET );
        req.user = decoded;
        next();
    } catch ( err ) {
        return res.status( 401 ).json( { error: 'Invalid token' } );
    }
};

const verifyAdmin = async ( req, res, next ) => {
    try {
        const result = await pool.query(
            'SELECT role FROM users WHERE id = $1',
            [req.user.id]
        );

        if ( !result.rows[0] || result.rows[0].role !== 'admin' ) {
            return res.status( 403 ).json( { error: 'Admin access required' } );
        }

        next();
    } catch ( err ) {
        res.status( 500 ).json( { error: 'Authorization check failed' } );
    }
};

module.exports = { verifyToken, verifyAdmin };
