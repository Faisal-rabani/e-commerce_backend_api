const pool = require( '../config/database' );

class OrderService {
    async createOrder( userId, items, shippingAddress ) {
        const client = await pool.connect();

        try {
            await client.query( 'BEGIN' );

            // Generate order number
            const orderNumber = `ORD-${Date.now()}-${Math.random().toString( 36 ).substr( 2, 9 )}`;

            // Calculate total and validate stock
            let totalAmount = 0;
            for ( const item of items ) {
                const productResult = await client.query(
                    'SELECT price, stock_quantity FROM products WHERE id = $1',
                    [item.product_id]
                );

                if ( !productResult.rows[0] ) {
                    throw new Error( `Product ${item.product_id} not found` );
                }

                const product = productResult.rows[0];
                if ( product.stock_quantity < item.quantity ) {
                    throw new Error( `Insufficient stock for product ${item.product_id}` );
                }

                totalAmount += product.price * item.quantity;
            }

            // Create order
            const orderResult = await client.query(
                `INSERT INTO orders (user_id, order_number, total_amount, shipping_address)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
                [userId, orderNumber, totalAmount, shippingAddress]
            );

            const order = orderResult.rows[0];

            // Add order items and update stock
            for ( const item of items ) {
                const productResult = await client.query(
                    'SELECT price FROM products WHERE id = $1',
                    [item.product_id]
                );

                await client.query(
                    `INSERT INTO order_items (order_id, product_id, quantity, unit_price)
           VALUES ($1, $2, $3, $4)`,
                    [order.id, item.product_id, item.quantity, productResult.rows[0].price]
                );

                // Decrease stock
                await client.query(
                    'UPDATE products SET stock_quantity = stock_quantity - $1 WHERE id = $2',
                    [item.quantity, item.product_id]
                );
            }

            // Log audit
            await client.query(
                `INSERT INTO audit_logs (user_id, action, resource_type, resource_id)
         VALUES ($1, $2, $3, $4)`,
                [userId, 'CREATE_ORDER', 'order', order.id]
            );

            await client.query( 'COMMIT' );
            return order;
        } catch ( err ) {
            await client.query( 'ROLLBACK' );
            throw err;
        } finally {
            client.release();
        }
    }

    async getOrderById( orderId, userId ) {
        const result = await pool.query(
            `SELECT o.*, json_agg(json_build_object('product_id', oi.product_id, 'quantity', oi.quantity, 'unit_price', oi.unit_price))
       FROM orders o
       LEFT JOIN order_items oi ON o.id = oi.order_id
       WHERE o.id = $1 AND o.user_id = $2
       GROUP BY o.id`,
            [orderId, userId]
        );

        return result.rows[0];
    }

    async getUserOrders( userId, page = 1, limit = 10 ) {
        const offset = ( page - 1 ) * limit;

        const result = await pool.query(
            `SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
            [userId, limit, offset]
        );

        return result.rows;
    }

    async updateOrderStatus( orderId, status ) {
        const result = await pool.query(
            'UPDATE orders SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
            [status, orderId]
        );

        return result.rows[0];
    }
}

module.exports = new OrderService();
