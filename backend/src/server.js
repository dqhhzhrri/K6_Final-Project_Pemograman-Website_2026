import 'dotenv/config';
import app from './app.js';

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  console.log(`[KostKu Backend] Berjalan di http://localhost:${PORT}`);
});
