const redis = require( 'redis' );
require( 'dotenv' ).config();

const client = redis.createClient( {
    host: process.env.REDIS_HOST,
    port: process.env.REDIS_PORT,
    password: process.env.REDIS_PASSWORD || undefined,
    retry_strategy: ( options ) => {
        if ( options.error && options.error.code === 'ECONNREFUSED' ) {
            return new Error( 'Redis connection refused' );
        }
        if ( options.total_retry_time > 1000 * 60 * 60 ) {
            return new Error( 'Redis retry time exhausted' );
        }
        if ( options.attempt > 10 ) {
            return undefined;
        }
        return Math.min( options.attempt * 100, 3000 );
    },
} );

client.on( 'error', ( err ) => {
    console.error( 'Redis error:', err );
} );

client.on( 'connect', () => {
    console.log( 'Redis connected' );
} );

module.exports = client;
