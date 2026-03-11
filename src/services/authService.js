const bcrypt = require( 'bcryptjs' );
const jwt = require( 'jsonwebtoken' );
const pool = require( '../config/database' );

class AuthService {
    async register( email, password, firstName, lastName ) {
        const hashedPassword = await bcrypt.hash( password, parseInt( process.env.BCRYPT_ROUNDS ) );

        const result = await pool.query(
            `INSERT INTO users (email, password_hash, first_name, last_name)
       VALUES ($1, $2, $3, $4)
       RETURNING id, email, first_name, last_name`,
            [email, hashedPassword, firstName, lastName]
        );

        return result.rows[0];
    }

    async login( email, password ) {
        const result = await pool.query(
            'SELECT id, email, password_hash, locked_until, failed_login_attempts FROM users WHERE email = $1',
            [email]
        );

        const user = result.rows[0];
        if ( !user ) {
            throw new Error( 'Invalid credentials' );
        }

        // Check if account is locked
        if ( user.locked_until && new Date( user.locked_until ) > new Date() ) {
            throw new Error( 'Account temporarily locked' );
        }

        const passwordMatch = await bcrypt.compare( password, user.password_hash );
        if ( !passwordMatch ) {
            // Increment failed attempts
            await pool.query(
                `UPDATE users SET failed_login_attempts = failed_login_attempts + 1 WHERE id = $1`,
                [user.id]
            );

            if ( user.failed_login_attempts >= parseInt( process.env.MAX_LOGIN_ATTEMPTS ) ) {
                const lockTime = new Date( Date.now() + 15 * 60 * 1000 );
                await pool.query(
                    'UPDATE users SET locked_until = $1 WHERE id = $2',
                    [lockTime, user.id]
                );
            }

            throw new Error( 'Invalid credentials' );
        }

        // Reset failed attempts on successful login
        await pool.query(
            'UPDATE users SET failed_login_attempts = 0, locked_until = NULL WHERE id = $1',
            [user.id]
        );

        const token = jwt.sign(
            { id: user.id, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRY }
        );

        return { token, user: { id: user.id, email: user.email } };
    }
}

module.exports = new AuthService();
