import pg from 'pg';
export default new pg.Pool({connectionString:process.env.DATABASE_URL,ssl:process.env.DATABASE_URL?.includes('sslmode')?{rejectUnauthorized:false}:false});
