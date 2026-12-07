import 'dotenv/config';import express from 'express';import cors from 'cors';import swaggerUi from 'swagger-ui-express';import spec from './docs/openapi.js';import routes from './routes/index.js';
const app=express();app.use(cors({origin:process.env.CORS_ORIGIN?.split(',')||true}));app.use(express.json());
app.get('/health',(q,s)=>s.json({ok:true}));app.use('/api/v1',routes);app.use('/docs',swaggerUi.serve,swaggerUi.setup(spec));
app.use((e,q,s,n)=>{if(e.type==='entity.too.large')return s.status(413).json({message:'Foto terlalu besar (maksimal 2 MB).'});console.error(e);s.status(500).json({message:'Terjadi kesalahan di server.'});});
export default app;
