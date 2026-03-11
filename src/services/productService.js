const pool = require( '../config/database' );
const redis = require( '../config/redis' );

class ProductService {
    async getProducts( page = 1, limit = 20, category = null ) {
        const offset = ( page - 1 ) * limit;
        const cacheKey = `products:${page}:${limit}:${category || 'all'}`;

        // Try cache first
        const cached = await redis.get( cacheKey );
        if ( cached ) {
            return JSON.parse( cached );
        }

        let query = 'SELECT * FROM products WHERE is_active = true';
        const params = [];

        if ( category ) {
            query += ' AND category = $1';
            params.push( category );
        }

        query += ' ORDER BY created_at DESC LIMIT $' + ( params.length + 1 ) + ' OFFSET $' + ( params.length + 2 );
        params.push( limit, offset );

        const result = await pool.query( query, params );

        // Cache for 1 hour
        await redis.setex( cacheKey, 3600, JSON.stringify( result.rows ) );

        return result.rows;
    }

    async getProductById( id ) {
        const cacheKey = `product:${id}`;

        const cached = await redis.get( cacheKey );
        if ( cached ) {
            return JSON.parse( cached );
        }

        const result = await pool.query(
            'SELECT * FROM products WHERE id = $1 AND is_active = true',
            [id]
        );

        if ( result.rows[0] ) {
            await redis.setex( cacheKey, 3600, JSON.stringify( result.rows[0] ) );
        }

        return result.rows[0];
    }

    async createProduct( sku, name, description, price, stockQuantity, category ) {
        const result = await pool.query(
            `INSERT INTO products (sku, name, description, price, stock_quantity, category)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
            [sku, name, description, price, stockQuantity, category]
        );

        // Invalidate cache
        await redis.del( 'products:*' );

        return result.rows[0];
    }

    async updateStock( productId, quantity ) {
        const result = await pool.query(
            'UPDATE products SET stock_quantity = stock_quantity + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
            [quantity, productId]
        );

        // Invalidate cache
        await redis.del( `product:${productId}` );

        return result.rows[0];
    }
}

module.exports = new ProductService();
