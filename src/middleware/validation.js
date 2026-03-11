const Joi = require( 'joi' );

const schemas = {
    register: Joi.object( {
        email: Joi.string().email().required(),
        password: Joi.string().min( 8 ).required(),
        first_name: Joi.string().max( 100 ),
        last_name: Joi.string().max( 100 ),
    } ),

    login: Joi.object( {
        email: Joi.string().email().required(),
        password: Joi.string().required(),
    } ),

    createProduct: Joi.object( {
        sku: Joi.string().required(),
        name: Joi.string().max( 255 ).required(),
        description: Joi.string(),
        price: Joi.number().positive().required(),
        stock_quantity: Joi.number().integer().min( 0 ),
        category: Joi.string().max( 100 ),
    } ),

    createOrder: Joi.object( {
        items: Joi.array().items(
            Joi.object( {
                product_id: Joi.number().required(),
                quantity: Joi.number().integer().positive().required(),
            } )
        ).required(),
        shipping_address: Joi.string().required(),
    } ),
};

const validate = ( schema ) => ( req, res, next ) => {
    const { error, value } = schema.validate( req.body, { abortEarly: false } );

    if ( error ) {
        const messages = error.details.map( d => d.message );
        return res.status( 400 ).json( { errors: messages } );
    }

    req.validated = value;
    next();
};

module.exports = { validate, schemas };
