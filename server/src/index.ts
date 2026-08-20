import { createXeriServer } from './server';

const PORT = Number(process.env.PORT ?? 3000);

const { httpServer } = createXeriServer();

httpServer.listen(PORT, () => {
  console.log(`Xeri server listening on http://localhost:${PORT}`);
});
